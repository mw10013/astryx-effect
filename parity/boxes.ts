import { type Case, CASES } from "./cases.ts";
import { ICONS } from "./shared/icons.ts";

/**
 * A case that draws a modal dialog, in the top layer over the whole page,
 * which a box can't hold. `scripts/parity.ts` opens each on a page of its
 * own and screenshots the viewport.
 */
export const isModal = (item: Case) =>
  item.node.component === "Dialog" && item.node.props.isModal === true;

/**
 * Appends one box per case to `#cases`, the element `scripts/parity.ts`
 * screenshots, and pairs each with its case. A case's state rides on its box
 * as `data-state`, its JSON, for the script to apply, and the expected
 * difference of the page's icon pass as `data-expected-diff`, its JSON. Both pages build the
 * boxes with this same DOM code, so only the case inside differs between them.
 *
 * With `?case=<id>`, the page draws that case alone; without, it draws every
 * case but the modal ones, whose ids it lists in `<html data-modal-cases>`.
 */
export const boxes = (): readonly (readonly [Case, HTMLElement])[] => {
  const main = document.querySelector("#cases");
  if (main === null) throw new Error("the page has no #cases");
  const only = new URLSearchParams(location.search).get("case");
  document.documentElement.dataset.modalCases = CASES.filter(isModal)
    .map(({ id }) => id)
    .join(" ");
  return CASES.filter((item) =>
    only === null ? !isModal(item) : item.id === only,
  ).map((item) => {
    const box = document.createElement("div");
    box.dataset.case = item.id;
    if (item.state !== undefined)
      box.dataset.state = JSON.stringify(item.state);
    const expectedDiff =
      ICONS === "marker"
        ? (item.markerDiff ?? item.expectedDiff)
        : item.expectedDiff;
    if (expectedDiff !== undefined)
      box.dataset.expectedDiff = JSON.stringify(expectedDiff);
    box.style.width = `${String(item.width)}px`;
    main.append(box);
    return [item, box] as const;
  });
};

/** How one side draws a case: as the table has it, or live. */
export interface Renderer {
  readonly draw: (item: Case, box: HTMLElement) => void;
  /**
   * Draws a case whose component owns state (an input's or a control's value,
   * a modal dialog's open state) in a component that keeps it, so it works
   * as in an app, and any other case as `draw` does.
   */
  readonly drawLive: (item: Case, box: HTMLElement) => void;
}

export const page = ({ draw }: Renderer) => {
  for (const [item, box] of boxes()) draw(item, box);
};
