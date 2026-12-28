import * as stylex from "@stylexjs/stylex";
import { Card } from "astryx-effect/Card.ts";
import { CodeBlock, CopyCode } from "astryx-effect/CodeBlock.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import * as UiStruct from "effect/ui/UiStruct";

import { findShowcase } from "./showcase.ts";
import { findTemplate } from "./templates.ts";

const ExampleTab = Schema.Literals(["preview", "code"]);

const ExampleTabList = makeTabList({ value: ExampleTab });

const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

const ExampleMessage = UiSchema.TaggedEnum({
  SelectedTab: { value: ExampleTab },
  PressedCopy: {},
  ChangedCopyStatus: { status: CopyStatus },
});

const styles = stylex.create({
  templateFrame: {
    height: 720,
    "--layout-padding-outer-x": "initial",
    "--layout-padding-outer-y": "initial",
    "--layout-padding-inner-x": "initial",
    "--layout-padding-inner-y": "initial",
  },
  // A stack's own `display` beats the `hidden` attribute.
  hidden: { display: "none" },
});

/** What an `Example` shows: one showcase example, or a whole template. */
const ExampleSource = Schema.Union([
  Schema.TaggedStruct("ShowcaseExample", {
    slug: Schema.String,
    id: Schema.String,
  }),
  Schema.TaggedStruct("Template", { slug: Schema.String }),
]);

export type ExampleSource = typeof ExampleSource.Type;

const findSource = (source: ExampleSource) => {
  switch (source._tag) {
    case "ShowcaseExample": {
      const example = findShowcase(source.slug)?.examples.find(
        (candidate) => candidate.id === source.id,
      );
      if (example === undefined) {
        throw new Error(`No example ${source.slug}/${source.id}`);
      }
      return { label: example.title, ...example };
    }
    case "Template": {
      const template = findTemplate(source.slug);
      if (template === undefined) {
        throw new Error(`No template ${source.slug}`);
      }
      return { label: template.name, ...template };
    }
  }
};

/**
 * One example of a showcase, or a template, in a Preview and a Code tab. The
 * preview stays mounted under Code, so the example keeps its state. A
 * template's preview is a frame as tall as a page, which scrolls inside.
 */
export const Example = Html.component({
  name: "Example",
  props: Schema.Struct({ source: ExampleSource }),
  model: Schema.Struct({ tab: ExampleTab, copyStatus: CopyStatus }),
  message: ExampleMessage,
  restore: (model) => UiStruct.evolve(model, { copyStatus: "idle" }),
}).make({
  init: () => ({ tab: "preview" as const, copyStatus: "idle" as const }),
  update: ($, message) => {
    switch (message._tag) {
      case "SelectedTab": {
        return $.evolve({ tab: message.value });
      }
      case "PressedCopy": {
        const example = findSource($.props.source);
        return $.run(
          CopyCode.make({ code: example.code }).pipe(
            Command.map((status) =>
              ExampleMessage.ChangedCopyStatus({ status }),
            ),
          ),
        );
      }
      case "ChangedCopyStatus": {
        return $.evolve({ copyStatus: message.status });
      }
    }
  },
  view: (h, model) => {
    const example = findSource(h.props.source);
    const previewXstyle = model.tab === "preview" ? undefined : styles.hidden;
    return VStack(h, { gap: 2 }).children(
      ExampleTabList(
        h,
        {
          "aria-label": example.label,
          props: { value: model.tab },
          onEmit: {
            Selected: ({ value }) => ExampleMessage.SelectedTab({ value }),
          },
        },
        [
          { value: "preview", label: "Preview" },
          { value: "code", label: "Code" },
        ],
      ),
      Card(h, { padding: 0 }).children(
        (h.props.source._tag === "Template"
          ? VStack(h, {
              isScrollable: true,
              xstyle: [styles.templateFrame, previewXstyle],
            })
          : HStack(h, {
              hAlign: "center",
              vAlign: "center",
              wrap: "wrap",
              padding: 6,
              minHeight: 160,
              xstyle: previewXstyle,
            })
        )
          .attr("role", "tabpanel")
          .attr("aria-label", "Preview")
          .attr("hidden", model.tab === "preview" ? undefined : "")
          .children(example.render(h)),
        CodeBlock(h, {
          code: example.code,
          language: "typescript",
          hasLanguageLabel: false,
          width: "100%",
          container: "section",
          onCopyPress: ExampleMessage.PressedCopy(),
          copyStatus: model.copyStatus,
          xstyle: model.tab === "code" ? undefined : styles.hidden,
        })
          .attr("role", "tabpanel")
          .attr("aria-label", "Code")
          .attr("hidden", model.tab === "code" ? undefined : ""),
      ),
    );
  },
});
