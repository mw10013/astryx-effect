import { Button } from "#astryx-effect/Button.ts";
import { InputGroup, InputGroupText } from "#astryx-effect/InputGroup.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  InputGroup: (h, { props: { members, ...props } }) =>
    InputGroup(h, props, (group) =>
      members.map((node) =>
        node.kind === "text"
          ? InputGroupText(h, { children: node.text })
          : node.kind === "input"
            ? TextInput(h, {
                label: node.label,
                placeholder: node.placeholder,
                props: { value: node.value },
                inputGroup: group,
              })
            : Button(h, {
                label: node.label,
                variant: node.variant,
                inputGroup: group,
              }),
      ),
    ),
};
