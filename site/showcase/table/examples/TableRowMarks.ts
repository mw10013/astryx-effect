import {
  pixel,
  proportional,
  Table,
  type TableRowStatusMark,
} from "astryx-effect/Table.ts";
import type * as Html from "effect/ui/html/Html";

const JOBS = [
  { id: "lint", name: "Lint", state: "passed", duration: "41 s" },
  { id: "unit", name: "Unit tests", state: "passed", duration: "2 m 08 s" },
  { id: "e2e", name: "Browser tests", state: "failed", duration: "6 m 32 s" },
  { id: "size", name: "Bundle size", state: "flaky", duration: "55 s" },
  { id: "deploy", name: "Deploy preview", state: "queued", duration: "" },
] as const;

const MARKS: Readonly<
  Record<(typeof JOBS)[number]["state"], TableRowStatusMark>
> = {
  passed: { status: "success", label: "Passed" },
  failed: { status: "error", label: "Failed" },
  flaky: { status: "warning", label: "Passed on a retry" },
  queued: { color: "gray", label: "Queued" },
};

export const TableRowMarks = <M>(h: Html.H<M>) =>
  Table(h, {
    data: JOBS,
    idKey: "id",
    density: "compact",
    "aria-label": "Pipeline jobs",
    rowStatus: { getStatus: ({ state }) => MARKS[state] },
    rowIndex: {},
    columns: [
      { key: "name", header: "Job", width: proportional(1, { minWidth: 96 }) },
      { key: "duration", header: "Duration", width: pixel(96), align: "end" },
    ],
  });
