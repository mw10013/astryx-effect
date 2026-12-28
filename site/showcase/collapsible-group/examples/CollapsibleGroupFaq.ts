import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "astryx-effect/CollapsibleGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const QUESTIONS = [
  {
    value: "shipping",
    question: "How long does shipping take?",
    answer: "Three to five days, and tracking arrives by email.",
  },
  {
    value: "returns",
    question: "Can I return an item?",
    answer: "Yes, within 30 days, in its original packaging.",
  },
  {
    value: "gifts",
    question: "Do gift cards expire?",
    answer: "No. A gift card keeps its balance until it is spent.",
  },
];

const CollapsibleGroupFaqMessage = UiSchema.TaggedEnum({
  Toggled: { open: Schema.Array(Schema.String) },
});

export const CollapsibleGroupFaq = Html.component({
  name: "CollapsibleGroupFaq",
  model: Schema.Struct({ open: Schema.Array(Schema.String) }),
  message: CollapsibleGroupFaqMessage,
}).make({
  init: () => ({ open: ["shipping"] }),
  update: ($, { open }) => $.evolve({ open: () => open }),
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      CollapsibleGroup(
        h,
        {
          hasDividers: true,
          props: { value: model.open },
          onEmit: {
            Toggled: ({ value }) =>
              CollapsibleGroupFaqMessage.Toggled({ open: value }),
          },
        },
        (group) =>
          QUESTIONS.map(({ value, question, answer }) =>
            CollapsibleGroupItem(h, {
              key: value,
              group,
              props: { value },
              trigger: question,
              children: answer,
            }),
          ),
      ),
    ),
});
