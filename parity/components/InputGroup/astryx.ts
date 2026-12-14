import { Button } from "@astryxdesign/core/Button";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Icon } from "@astryxdesign/core/Icon";
import { InputGroup, InputGroupText } from "@astryxdesign/core/InputGroup";
import { MultiSelector } from "@astryxdesign/core/MultiSelector";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TimeInput } from "@astryxdesign/core/TimeInput";
import { createStaticSource, Typeahead } from "@astryxdesign/core/Typeahead";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { InputGroupMemberNode } from "./cases.ts";

const onChange = () => undefined;

const member = (node: InputGroupMemberNode, key: number) => {
  switch (node.kind) {
    case "text": {
      return createElement(loose(InputGroupText), { key }, node.text);
    }
    case "icon": {
      return createElement(
        loose(InputGroupText),
        { key },
        createElement(loose(Icon), {
          icon: node.icon,
          size: "sm",
          color: "secondary",
        }),
      );
    }
    case "input": {
      return createElement(loose(TextInput), {
        key,
        label: node.label,
        value: node.value,
        placeholder: node.placeholder,
        onChange,
      });
    }
    case "number": {
      return createElement(loose(NumberInput), {
        key,
        label: node.label,
        value: node.value,
        onChange,
      });
    }
    case "selector": {
      return createElement(loose(Selector), {
        key,
        label: node.label,
        options: node.options,
        value: node.value,
        onChange,
      });
    }
    case "multi-selector": {
      return createElement(loose(MultiSelector), {
        key,
        label: node.label,
        options: node.options,
        value: node.value,
        onChange,
      });
    }
    case "typeahead": {
      return createElement(loose(Typeahead), {
        key,
        label: node.label,
        searchSource: createStaticSource(
          node.options.map(({ value, label }) => ({ id: value, label })),
        ),
        value: null,
        placeholder: node.placeholder,
        debounceMs: 0,
        onChange,
      });
    }
    case "date": {
      return createElement(loose(DateInput), {
        key,
        label: node.label,
        presentation: "popover",
        onChange,
      });
    }
    case "time": {
      return createElement(loose(TimeInput), {
        key,
        label: node.label,
        presentation: "text-input",
        onChange,
      });
    }
    case "button": {
      return createElement(loose(Button), {
        key,
        label: node.label,
        variant: node.variant,
      });
    }
  }
};

export const renderers: Renderers = {
  InputGroup: ({ props: { props, error, members, ...look } }) =>
    createElement(
      loose(InputGroup),
      {
        ...look,
        isDisabled: props.disabled,
        status:
          props.invalid === true
            ? { type: "error", message: error }
            : look.status,
      },
      ...members.map(member),
    ),
};
