import { type Case, CASES } from "./cases.ts";

/**
 * Appends one box per case to `#cases`, the element `scripts/parity.ts`
 * screenshots, and pairs each with its case. Both pages build the boxes with
 * this same DOM code, so only the case inside differs between them.
 */
export const boxes = (): readonly (readonly [Case, HTMLElement])[] => {
  const main = document.querySelector("#cases");
  if (main === null) throw new Error("the page has no #cases");
  return CASES.map((item) => {
    const box = document.createElement("div");
    box.dataset.case = item.id;
    box.style.width = `${String(item.width)}px`;
    main.append(box);
    return [item, box] as const;
  });
};
