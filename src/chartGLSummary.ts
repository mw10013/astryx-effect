import { chartCategory, heatmapCategories } from "./chartGLGeometry.ts";
import type { ChartRow } from "./chartLayout.ts";
import type { PrimaryMark } from "./chartMarks.ts";
import { LOCALE } from "./locale.ts";

const number = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 8 });

export const chartGLSummary = (
  data: readonly ChartRow[],
  mark: PrimaryMark,
  xKey: string,
  categorical: boolean,
) => {
  let count = 0;
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  const categories = new Set<string>();
  for (const row of data) {
    const x = row[xKey];
    const category = categorical ? chartCategory(x) : undefined;
    if (categorical && category === undefined) continue;
    if (
      mark._tag === "heatmapGL" &&
      heatmapCategories(row, xKey, mark.yKey) === undefined
    )
      continue;
    const raw = row[mark.key];
    const y =
      typeof raw === "number" && Number.isFinite(raw)
        ? raw
        : mark._tag === "heatmapGL"
          ? 0
          : undefined;
    if (y === undefined) continue;
    const numeric = typeof x === "string" && x.trim() !== "" ? Number(x) : x;
    if (
      !categorical &&
      (typeof numeric !== "number" || !Number.isFinite(numeric))
    )
      continue;
    count++;
    yMin = Math.min(yMin, y);
    yMax = Math.max(yMax, y);
    if (!categorical && typeof numeric === "number") {
      xMin = Math.min(xMin, numeric);
      xMax = Math.max(xMax, numeric);
    } else if (category !== undefined) {
      categories.add(category);
    }
  }
  const label = mark.label ?? mark.key;
  const intro = `${label} cannot be drawn because WebGL is unavailable.`;
  if (count === 0) return `${intro} No finite values.`;
  const range = `${number.format(yMin)} to ${number.format(yMax)}`;
  if (mark._tag === "heatmapGL")
    return `${intro} ${number.format(count)} cells. Values range from ${range}.`;
  const extent =
    categories.size > 0
      ? `${number.format(categories.size)} categories`
      : `${number.format(xMin)} to ${number.format(xMax)}`;
  return `${intro} ${number.format(count)} points. ${xKey}: ${extent}. ${label}: ${range}.`;
};
