import { Breadcrumbs } from "astryx-effect/Breadcrumbs.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const BreadcrumbsTrail = Html.component({
  name: "BreadcrumbsTrail",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 3 }).children(
      // The last item is the current page.
      Breadcrumbs(h, {}, [
        { children: "Home", href: "#/" },
        { children: "Projects", href: "#/projects" },
        { children: "Atlas" },
      ]),
      Breadcrumbs(h, { variant: "supporting", separator: "›" }, [
        { children: "Settings", href: "#/settings" },
        { children: "Billing", href: "#/settings/billing" },
        { children: "Invoices" },
      ]),
    ),
});
