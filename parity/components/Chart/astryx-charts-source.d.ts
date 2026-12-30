/**
 * Astryx's charts source, which `parity/vite.config.ts` aliases from the
 * charts canary package. Typed loosely, as `loose` types core's components,
 * so the type check never reads the charts source.
 */
declare module "astryx-charts-source" {
  import type { ComponentType } from "react";

  type Loose = ComponentType<Record<string, unknown>>;
  type MarkFactory = (key: string, options?: object) => unknown;
  type UtilityMarkFactory = (options: object) => unknown;
  type ValueFormat = (
    value: unknown,
    locale?: string,
    calendar?: string,
  ) => string | undefined;

  export const Chart: Loose;
  export const ChartTooltip: Loose;
  export const ChartAxis: Loose;
  export const ChartGrid: Loose;
  export const line: MarkFactory;
  export const area: MarkFactory;
  export const bar: MarkFactory;
  export const dot: MarkFactory;
  export const dotGL: MarkFactory;
  export const dotGLInteractive: MarkFactory;
  export const heatmapGL: UtilityMarkFactory;
  export const streamGL: UtilityMarkFactory;
  export const referenceLine: UtilityMarkFactory;
  export const errorBar: UtilityMarkFactory;
  export const band: UtilityMarkFactory;
  export const candlestick: UtilityMarkFactory;
  export const trendLine: MarkFactory;
  export const follow: (series: unknown) => unknown;
  export const ChartLegend: Loose;
  export const ChartSwatch: Loose;
  export const currency: (symbol?: string, options?: object) => ValueFormat;
  export const percent: ValueFormat;
  export const compactNumber: ValueFormat;
  export const shortDate: ValueFormat;
  export const monthYear: ValueFormat;
}
