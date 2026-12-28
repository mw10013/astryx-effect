import { Button } from "@astryxdesign/core/Button";
import { ButtonGroup } from "@astryxdesign/core/ButtonGroup";
import { IconButton } from "@astryxdesign/core/IconButton";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ButtonGroup: ({ props: { members, ...props } }) =>
    createElement(
      loose(ButtonGroup),
      { label: "Actions", ...props },
      ...members.map((member) =>
        createElement(loose(member.icon === undefined ? Button : IconButton), {
          ...member,
          key: member.label,
        }),
      ),
    ),
};
