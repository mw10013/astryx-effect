import { svg } from "astryx-effect/glyph.ts";
import { Text } from "astryx-effect/Text.ts";
import { Typeahead } from "astryx-effect/Typeahead.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";
import { Users as UsersSvg, User as UserSvg } from "lucide-static";

const User = svg(UserSvg);

const ASSIGNEES = [
  {
    value: "triage",
    label: "Triage queue",
    icon: svg(UsersSvg),
    description: "Whoever is on call this week",
  },
  {
    value: "ines",
    label: "Ines Duarte",
    group: "Payments",
    icon: User,
    description: "2 open tickets",
  },
  {
    value: "omar",
    label: "Omar Haddad",
    group: "Payments",
    icon: User,
    description: "Away until Monday",
    disabled: true,
  },
  {
    value: "yuki",
    label: "Yuki Tanaka",
    group: "Shipping",
    icon: User,
    description: "5 open tickets",
  },
];

const TypeaheadPeopleMessage = UiSchema.TaggedEnum({
  PickedAssignee: { value: Combobox.ComboboxValue },
  ChangedList: { open: Schema.Boolean },
});

export const TypeaheadPeople = Html.component({
  name: "TypeaheadPeople",
  model: Schema.Struct({
    assignee: Combobox.ComboboxValue,
    isListOpen: Schema.Boolean,
  }),
  message: TypeaheadPeopleMessage,
}).make({
  init: () => ({ assignee: null, isListOpen: false }),
  update: {
    PickedAssignee: ($, { value }) => $.evolve({ assignee: () => value }),
    ChangedList: ($, { open }) => $.evolve({ isListOpen: open }),
  },
  view: (h, { assignee, isListOpen }) =>
    VStack(h, { gap: 2, width: 320 }).children(
      Typeahead(h, {
        label: "Assignee",
        menu: {
          header: VStack(h, { paddingInline: 3, paddingBlock: 2 }).children(
            Text(h, { type: "supporting", color: "secondary" }).children(
              "Ticket #4182, refund not received",
            ),
          ),
        },
        props: {
          items: ASSIGNEES,
          value: assignee,
          placeholder: "Find a person",
        },
        onEmit: {
          Picked: ({ value }) =>
            TypeaheadPeopleMessage.PickedAssignee({ value }),
          ChangedOpen: ({ open }) =>
            TypeaheadPeopleMessage.ChangedList({ open }),
        },
      }),
      Text(h, { type: "supporting", color: "secondary" }).children(
        isListOpen ? "Choosing an assignee" : "Not choosing",
      ),
    ),
});
