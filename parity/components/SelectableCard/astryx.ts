import { RadioIndicator } from "@astryxdesign/core/Indicator";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

const INDICATORS = {
  radio: (props: Record<string, unknown>) =>
    createElement(loose(RadioIndicator), props),
  none: () => null,
};

export const renderers: Renderers = {
  SelectableCard: (
    { props: { isRequired: _, indicator, ...props }, children },
    render,
  ) =>
    createElement(
      loose(SelectableCard),
      {
        ...props,
        ...(indicator && { renderIndicator: INDICATORS[indicator] }),
        onChange: () => undefined,
      },
      ...children.map(render),
    ),
};
