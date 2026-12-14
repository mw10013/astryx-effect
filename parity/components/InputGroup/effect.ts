import * as DateTime from "effect/DateTime";
import type * as Html from "effect/ui/html/Html";

import { Button } from "#astryx-effect/Button.ts";
import { DateInput } from "#astryx-effect/DateInput.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import {
  InputGroup,
  type InputGroupMember,
  InputGroupText,
} from "#astryx-effect/InputGroup.ts";
import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import { NumberInput } from "#astryx-effect/NumberInput.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";
import { TimeInput } from "#astryx-effect/TimeInput.ts";
import { Typeahead } from "#astryx-effect/Typeahead.ts";
import type { Renderers } from "#parity/effect.ts";

import type { InputGroupMemberNode } from "./cases.ts";

const member = <M>(
  h: Html.H<M>,
  group: InputGroupMember,
  node: InputGroupMemberNode,
) => {
  switch (node.kind) {
    case "text": {
      return InputGroupText(h, { children: node.text });
    }
    case "icon": {
      return InputGroupText(h, {
        children: Icon(h, { icon: node.icon, size: "sm", color: "secondary" }),
      });
    }
    case "input": {
      return TextInput(h, {
        label: node.label,
        placeholder: node.placeholder,
        props: { value: node.value },
        inputGroup: group,
      });
    }
    case "number": {
      return NumberInput(h, {
        label: node.label,
        props: { value: node.value },
        inputGroup: group,
      });
    }
    case "selector": {
      return Selector(h, {
        label: node.label,
        props: { items: node.options, value: node.value },
        inputGroup: group,
      });
    }
    case "multi-selector": {
      return MultiSelector(h, {
        label: node.label,
        options: node.options,
        props: { value: node.value },
        inputGroup: group,
      });
    }
    case "typeahead": {
      return Typeahead(h, {
        label: node.label,
        props: {
          items: node.options,
          value: null,
          placeholder: node.placeholder,
        },
        inputGroup: group,
      });
    }
    case "date": {
      return DateInput(h, {
        label: node.label,
        props: {
          value: null,
          today: DateTime.makeUnsafe("2026-01-01T00:00:00Z"),
        },
        inputGroup: group,
      });
    }
    case "time": {
      return TimeInput(h, {
        label: node.label,
        props: { value: null },
        inputGroup: group,
      });
    }
    case "button": {
      return Button(h, {
        label: node.label,
        variant: node.variant,
        inputGroup: group,
      });
    }
  }
};

export const renderers: Renderers = {
  InputGroup: (h, { props: { members, ...props } }) =>
    InputGroup(h, props, (group) =>
      members.map((node) => member(h, group, node)),
    ),
};
