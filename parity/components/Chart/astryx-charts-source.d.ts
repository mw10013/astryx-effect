/**
 * Astryx's charts source, which `parity/vite.config.ts` aliases from
 * `refs/`. Typed loosely, as `loose` types core's components, so the type
 * check never reads `refs/`.
 */
declare module "astryx-charts-source" {
  import type { ComponentType } from "react";

  type Loose = ComponentType<Record<string, unknown>>;
  type MarkFactory = (key: string, options?: object) => unknown;

  export const Chart: Loose;
  export const ChartAxis: Loose;
  export const ChartGrid: Loose;
  export const line: MarkFactory;
  export const area: MarkFactory;
  export const bar: MarkFactory;
  export const dot: MarkFactory;
}
