import * as Effect from "effect/Effect";
import * as Mount from "effect/ui/Mount";

/** Animate rows locally, or include following siblings up to this ancestor. */
export type AnimatedLayout = true | { readonly containerId: string };

export const layoutScope = (layout: AnimatedLayout | undefined) =>
  typeof layout === "object" ? layout.containerId : layout ? "" : undefined;

const track = (root: HTMLElement, tree: boolean) => {
  const document = root.ownerDocument;
  const window = document.defaultView;
  if (!window) return () => undefined;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)");
  const enabled = () =>
    !reduced.matches &&
    (!tree || root.dataset.layoutContainer !== undefined || coarse.matches);
  const playing = new Map<HTMLElement, Animation>();
  const exits = new Set<HTMLElement>();
  const clearExits = () => {
    for (const exit of exits) exit.remove();
    exits.clear();
  };
  const stop = () => {
    clearExits();
    for (const animation of playing.values()) animation.cancel();
    playing.clear();
  };

  const measure = () => {
    const rows = new Map<
      string | HTMLElement,
      {
        node: HTMLElement;
        top: number;
        left: number;
        width: number;
        height: number;
      }
    >();
    if (!enabled()) return rows;
    // Content coordinates ignore both page scroll and the list's own scroll.
    const origin = root.getBoundingClientRect();
    const add = (key: string | HTMLElement, node: HTMLElement) => {
      const box = node.getBoundingClientRect();
      rows.set(key, {
        node,
        top:
          box.top - origin.top + (typeof key === "string" ? root.scrollTop : 0),
        left: box.left - origin.left,
        width: box.width,
        height: box.height,
      });
    };
    for (const row of root.querySelectorAll<HTMLElement>(
      tree ? "li[role=treeitem]" : ":scope > li[data-astryx-item-key]",
    )) {
      if (tree && row.closest("[role=tree]")?.parentElement !== root) continue;
      const node = tree ? row.firstElementChild : row;
      const key = row.dataset.astryxItemKey;
      if (node instanceof HTMLElement && key !== undefined) add(key, node);
    }
    const id = root.dataset.layoutContainer;
    const container = id ? document.querySelector(`#${CSS.escape(id)}`) : null;
    if (container?.contains(root)) {
      for (
        let parent: HTMLElement | null = root;
        parent && parent !== container;
        parent = parent.parentElement
      ) {
        for (
          let sibling = parent.nextElementSibling;
          sibling;
          sibling = sibling.nextElementSibling
        ) {
          if (sibling instanceof HTMLElement) add(sibling, sibling);
        }
      }
    }
    return rows;
  };

  let before = measure();
  const update = () => {
    if (!root.isConnected) return;
    const offsets = new Map<HTMLElement, number>();
    for (const node of playing.keys())
      offsets.set(node, node.getBoundingClientRect().top);
    stop();
    const after = measure();
    const previous = before;
    before = after;
    if (!enabled()) return;
    const style = window.getComputedStyle(root);
    const time = style.getPropertyValue("--duration-medium").trim();
    const duration =
      Number(time.replace(/ms$|s$/u, "")) * (time.endsWith("ms") ? 1 : 1000);
    const easing = style.getPropertyValue("--ease-move").trim();
    if (!(duration > 0) || !CSS.supports("animation-timing-function", easing))
      return;
    const play = (node: HTMLElement, frames: Keyframe[]) => {
      const animation = node.animate(frames, { duration, easing });
      playing.set(node, animation);
      const done = () => {
        if (playing.get(node) === animation) playing.delete(node);
        if (exits.delete(node)) node.remove();
      };
      animation.addEventListener("finish", done);
      animation.addEventListener("cancel", done);
    };
    const origin = root.getBoundingClientRect();
    for (const [key, { node, top }] of after) {
      const old = previous.get(key);
      if (!old) {
        if (typeof key === "string")
          play(node, [{ opacity: 0 }, { opacity: 1 }]);
        continue;
      }
      const offset = offsets.get(node);
      const distance =
        old.top -
        top +
        (offset === undefined ? 0 : offset - node.getBoundingClientRect().top);
      if (distance)
        play(node, [
          { translate: `0 ${String(distance)}px` },
          { translate: "0 0" },
        ]);
    }
    for (const [key, old] of previous) {
      if (typeof key !== "string" || after.has(key) || !old.height) continue;
      const top = origin.top + old.top - root.scrollTop;
      if (top + old.height <= 0 || top >= window.innerHeight) continue;
      if (
        root.scrollHeight > root.clientHeight &&
        (top < origin.top || top + old.height > origin.bottom)
      )
        continue;
      // A departing row has already left the tab order and the renderer.
      const copy = old.node.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.removeAttribute("id");
      for (const child of copy.querySelectorAll("[id]"))
        child.removeAttribute("id");
      Object.assign(copy.style, {
        position: "fixed",
        margin: "0",
        pointerEvents: "none",
        top: `${String(top)}px`,
        left: `${String(origin.left + old.left)}px`,
        width: `${String(old.width)}px`,
        height: `${String(old.height)}px`,
      });
      if (tree) {
        for (const name of ["--tree-list-indent", "--tree-list-row-gap"])
          copy.style.setProperty(name, style.getPropertyValue(name));
      }
      document.body.append(copy);
      exits.add(copy);
      play(copy, [
        { opacity: 1, clipPath: "inset(0)" },
        { opacity: 0, clipPath: "inset(0 0 100%)" },
      ]);
    }
  };
  const observer = new MutationObserver((records) => {
    if (
      records.some(({ target }) =>
        tree
          ? target instanceof HTMLElement &&
            target.matches("li[role=treeitem], [role=group], [role=tree]")
          : target === root,
      )
    )
      update();
  });
  observer.observe(root, { childList: true, subtree: tree });
  const resize = new ResizeObserver(() => {
    if (playing.size === 0) before = measure();
  });
  resize.observe(root);
  const reset = () => {
    stop();
    before = measure();
  };
  reduced.addEventListener("change", reset);
  coarse.addEventListener("change", reset);
  document.addEventListener("scroll", clearExits, true);
  return () => {
    observer.disconnect();
    resize.disconnect();
    reduced.removeEventListener("change", reset);
    coarse.removeEventListener("change", reset);
    document.removeEventListener("scroll", clearExits, true);
    stop();
  };
};

export const ListLayout = Mount.make(
  "Astryx.ListLayout",
  {},
  (root: HTMLElement) =>
    Effect.acquireUseRelease(
      Effect.sync(() =>
        track(root, root.classList.contains("astryx-tree-list")),
      ),
      () => Effect.never,
      (stop) => Effect.sync(stop),
    ),
);
