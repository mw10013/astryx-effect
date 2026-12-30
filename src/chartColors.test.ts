import { assert, it } from "@effect/vitest";

import { getChartColors, sequentialChartColors } from "./chartColors.ts";
import { defineTheme } from "./themeDefinition.ts";

const theme = defineTheme({
  name: "chart-color-test",
  tokens: {
    "--color-data-blue-5": ["#102030", "#405060"],
  },
});

it("samples exact sequential tokens and keeps interpolated CSS colors theme-sensitive", () => {
  assert.deepEqual(sequentialChartColors("blue", 1), [
    "var(--color-data-blue-3)",
  ]);
  assert.deepEqual(sequentialChartColors("blue", 3), [
    "var(--color-data-blue-5)",
    "var(--color-data-blue-3)",
    "var(--color-data-blue-1)",
  ]);
  const interpolated = sequentialChartColors("blue", 7);
  assert.lengthOf(interpolated, 7);
  assert.match(
    interpolated[1] ?? "",
    /^color-mix\(in srgb, var\(--color-data-blue-5\), var\(--color-data-blue-4\)/u,
  );
  assert.equal(interpolated[6], "var(--color-data-blue-1)");
  assert.deepEqual(sequentialChartColors("blue", Number.MAX_SAFE_INTEGER), []);
});

it("resolves tokens and interpolation in the requested mode", () => {
  const light = getChartColors(theme);
  const dark = getChartColors(theme, "dark");
  const colors = light.sequential.blue(7);
  assert.lengthOf(colors, 7);
  assert.match(colors[1] ?? "", /^#[\da-f]{6}$/iu);
  assert.equal(colors[0], "#102030");
  assert.equal(dark.sequential.blue(7)[0], "#405060");
  assert.equal(light.categorical(11)[0], light.categorical(11)[10]);
  assert.lengthOf(light.diverging.coldHot(7), 7);
  assert.deepEqual(light.diverging.coldHot(Number.POSITIVE_INFINITY), []);
});
