import { Button } from "#astryx-effect/Button.ts";
import { ButtonGroup } from "#astryx-effect/ButtonGroup.ts";
import { IconButton } from "#astryx-effect/IconButton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ButtonGroup: (h, node) => {
    const { members, orientation, isDisabled, ...look } = node.props;
    return ButtonGroup(
      h,
      {
        ...look,
        label: "Actions",
        props: {
          orientation,
          disabled: isDisabled,
          items: members.map((member) => ({
            value: member.label,
            disabled: member.isDisabled,
          })),
        },
      },
      (group) =>
        members.map(({ isDisabled: _, icon, ...member }) =>
          icon === undefined
            ? Button(h, { ...member, buttonGroup: group(member.label) })
            : IconButton(h, {
                ...member,
                icon,
                buttonGroup: group(member.label),
              }),
        ),
    );
  },
};
