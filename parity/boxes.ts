import { behaviorOf } from "./behavior.ts";
import { type Case, CASES } from "./cases.ts";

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
 * as `data-state`, its JSON, for the script to apply, and an expected
 * difference's reason as `data-expected-diff`. Both pages build the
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
    if (item.expectedDiff !== undefined)
      box.dataset.expectedDiff = item.expectedDiff.reason;
    box.style.width = `${String(item.width)}px`;
    main.append(box);
    return [item, box] as const;
  });
};

/** How one side draws a case: as the table has it, or live in its harness. */
export interface Renderer {
  readonly draw: (item: Case, box: HTMLElement) => void;
  readonly drawLive: (caseId: string, box: HTMLElement) => void;
}

/**
 * Draws one side's parity page: the case `?behavior=<id>` names in its
 * harness, or else the boxes.
 */
export const page = ({ draw, drawLive }: Renderer) => {
  const behavior = behaviorOf();
  if (behavior === undefined) {
    for (const [item, box] of boxes()) draw(item, box);
  } else {
    drawLive(behavior.case, behavior.box);
  }
};
