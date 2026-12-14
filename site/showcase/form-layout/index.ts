import type { Showcase } from "#site/showcase.ts";

import { FormLayoutAddress } from "./examples/FormLayoutAddress.ts";
import formLayoutAddressCode from "./examples/FormLayoutAddress.ts?raw";
import { FormLayoutInventoryItem } from "./examples/FormLayoutInventoryItem.ts";
import formLayoutInventoryItemCode from "./examples/FormLayoutInventoryItem.ts?raw";
import { FormLayoutSettings } from "./examples/FormLayoutSettings.ts";
import formLayoutSettingsCode from "./examples/FormLayoutSettings.ts?raw";

export const showcase: Showcase = {
  slug: "form-layout",
  name: "FormLayout",
  description:
    "Arranges form fields stacked, side by side, or with each label beside its field.",
  examples: [
    {
      id: "inventory-item",
      title: "Inventory item",
      description:
        "A vertical form with a horizontal row of SKU, quantity and price nested inside it. defaultOptionality required makes every field required and marks only Notes, the optional one; the row's fields take the outer form's layout.",
      code: formLayoutInventoryItemCode,
      render: (h) => FormLayoutInventoryItem(h, {}),
    },
    {
      id: "address",
      title: "Paired fields",
      description:
        "direction horizontal gives each field an equal column, here inside a vertical layout.",
      code: formLayoutAddressCode,
      render: (h) => FormLayoutAddress(h, {}),
    },
    {
      id: "settings",
      title: "Labels beside fields",
      description:
        "direction horizontal-labels puts each label in a column of its own, for settings pages; at 480px and below the labels stack again.",
      code: formLayoutSettingsCode,
      render: (h) => FormLayoutSettings(h, {}),
    },
  ],
};
