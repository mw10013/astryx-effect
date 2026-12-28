import { expect, it } from "@effect/vitest";

import { sortFiles } from "./chatFiles.ts";

const photo = new File(["12345"], "Photo.PNG", { type: "image/png" });
const sheet = new File(["1"], "sales.CSV", { type: "text/csv; charset=utf-8" });
const plain = new File(["1"], "notes");

it("takes every file without rules", () => {
  expect(sortFiles([photo, sheet, plain], {}).taken).toEqual([
    photo,
    sheet,
    plain,
  ]);
});

it("sorts by extension, type and size", () => {
  const files = [photo, sheet, plain];
  expect(sortFiles(files, { accept: [".csv"] }).taken).toEqual([sheet]);
  expect(sortFiles(files, { accept: ["text/csv"] }).taken).toEqual([sheet]);
  expect(sortFiles(files, { accept: ["image/*"], maxSize: 4n })).toEqual({
    taken: [],
    wrongType: [sheet, plain],
    tooLarge: [photo],
  });
  expect(sortFiles([photo], { maxSize: 5n }).taken).toEqual([photo]);
});
