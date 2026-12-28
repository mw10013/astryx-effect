import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Item } from "astryx-effect/Item.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Section } from "astryx-effect/Section.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Html from "effect/ui/html/Html";

import {
  formatDate,
  formatMoney,
  formatScheduledInFull,
  type Job,
  JOBS,
  type JobStatus,
  NEXT_ACTION,
  type Priority,
  PRIORITY_LABEL,
  STATUS_LABEL,
} from "./jobs.ts";
import { Message } from "./model.ts";

const STATUS_BADGE = {
  scheduled: "blue",
  in_progress: "teal",
  on_hold: "neutral",
  overdue: "red",
  completed: "green",
} as const satisfies Record<JobStatus, string>;

const PRIORITY_DOT = {
  urgent: "error",
  high: "warning",
  normal: "neutral",
} as const satisfies Record<Priority, string>;

export const statusBadge = (h: Html.H<Message>, status: JobStatus) =>
  Badge(h, { variant: STATUS_BADGE[status], label: STATUS_LABEL[status] });

export const priorityDot = (h: Html.H<Message>, priority: Priority) =>
  StatusDot(h, {
    variant: PRIORITY_DOT[priority],
    label: `${PRIORITY_LABEL[priority]} priority`,
    isPulsing: priority === "urgent",
  });

const styles = stylex.create({
  title: { outlineStyle: "none" },
});

export const DetailsTitle = Html.ref("TableFilter.details", "h2");

export const jobDetails = (
  h: Html.H<Message>,
  job: Job,
  { isSheet }: { readonly isSheet: boolean },
) => {
  const history = JOBS.filter(
    ({ customer, id }) => customer === job.customer && id !== job.id,
  ).toSorted((a, b) => b.scheduledAt - a.scheduledAt);
  const next = NEXT_ACTION[job.status];
  const fact = (label: string, value: string) => ({
    label,
    children: Text(h, { type: "body" }).children(value),
  });
  return VStack(h).children(
    Section(
      h,
      {
        variant: "transparent",
        padding: 4,
        paddingBlockStart: isSheet ? 0 : 4,
      },
      VStack(h, { gap: 4 }).children(
        HStack(h, { gap: 2 }).children(
          VStack(h, {
            gap: 2,
            xstyle: stackItem({ size: "fill" }),
          }).children(
            HStack(h, { gap: 2, vAlign: "center" }).children(
              statusBadge(h, job.status),
              priorityDot(h, job.priority),
              Text(h, { type: "supporting", color: "secondary" }).children(
                `${PRIORITY_LABEL[job.priority]} · ${job.id}`,
              ),
            ),
            Heading(h, { level: 2, xstyle: styles.title })
              .ref(DetailsTitle.at(isSheet ? "sheet" : "panel"))
              .attr("tabindex", "-1")
              .children(job.summary),
          ),
          IconButton(h, {
            label: "Close details",
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon: "close", size: "sm" }),
            onPress: Message.ClosedJob(),
          }),
        ),
        HStack(h, { gap: 2 }).children(
          Button(h, {
            label: next,
            size: "sm",
            width: "100%",
            onPress: Message.PressedDemo({
              id: `next-${job.id}`,
              body: `Demo: “${next}” would start for ${job.id} here`,
            }),
          }),
          Button(h, {
            label: "Edit job",
            variant: "secondary",
            size: "sm",
            width: "100%",
            onPress: Message.PressedDemo({
              id: `edit-${job.id}`,
              body: `Demo: editing ${job.id} would open here`,
            }),
          }),
        ),
      ),
    ),
    Divider(h),
    Section(
      h,
      { variant: "transparent", padding: 4 },
      MetadataList(
        h,
        { columns: "single", label: { position: "start", width: 104 } },
        [
          fact("Customer", job.customer),
          fact("Site address", job.address),
          fact("Technician", job.technician),
          fact("Scheduled", formatScheduledInFull(job.scheduledAt)),
          fact("Equipment", job.equipment),
          fact("Quote", formatMoney(job.quoted)),
        ],
      ),
    ),
    Divider(h),
    Section(
      h,
      { variant: "transparent", padding: 4 },
      VStack(h, { gap: 2 }).children(
        Heading(h, { level: 3 }).children("Site history"),
        VStack(h).children(
          history.length === 0
            ? Text(h, { type: "supporting", color: "secondary" }).children(
                "No other visits on file for this site.",
              )
            : history.map((visit) =>
                Item(h, {
                  align: "center",
                  label: visit.summary,
                  labelLines: 2,
                  description: `${formatDate(visit.scheduledAt)} · ${visit.technician}`,
                  endContent: statusBadge(h, visit.status),
                  onPress: Message.PickedVisit({ id: visit.id }),
                }).key(visit.id),
              ),
        ),
      ),
    ),
  );
};
