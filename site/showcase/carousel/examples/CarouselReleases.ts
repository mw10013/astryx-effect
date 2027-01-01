import { Card } from "astryx-effect/Card.ts";
import { Carousel } from "astryx-effect/Carousel.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const releases = [
  ["September", "Publish the preview"],
  ["October", "Gather workspace feedback"],
  ["November", "Roll out permissions"],
  ["December", "Update the migration guide"],
] as const;

export const CarouselReleases = <M>(h: Html.H<M>) =>
  VStack(h, { width: "100%", maxWidth: 480 }).children(
    Carousel(h, {
      label: "Release milestones",
      gap: 2,
      padding: 1,
      hasSnap: { pages: "item" },
      children: releases.map(([month, title]) => ({
        key: month,
        content: Card(h, { width: 175, height: 95, padding: 3 }).children(
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "label" }).children(month),
            Text(h, { type: "supporting" }).children(title),
          ),
        ),
      })),
    }),
  );
