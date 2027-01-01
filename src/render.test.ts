import { assert, describe, it } from "@effect/vitest";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlScene from "effect/ui/html/testing/HtmlScene";
import * as KitNavigationLinks from "effect/ui/kit/NavigationLinks";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import { expectTypeOf } from "vite-plus/test";

import { renderView } from "#test/view.ts";

import { AvatarGroup, AvatarGroupOverflow } from "./AvatarGroup.ts";
import { Banner } from "./Banner.ts";
import { Breadcrumbs } from "./Breadcrumbs.ts";
import { Button } from "./Button.ts";
import { CheckboxList } from "./CheckboxList.ts";
import { CodeBlock } from "./CodeBlock.ts";
import { Collapsible } from "./Collapsible.ts";
import { ComposedTable } from "./ComposedTable.ts";
import { ContextMenu } from "./ContextMenu.ts";
import { Dialog } from "./Dialog.ts";
import { FileInput } from "./FileInput.ts";
import { FormLayout } from "./FormLayout.ts";
import { type Glyph, svg } from "./glyph.ts";
import { Grid } from "./Grid.ts";
import { HStack } from "./HStack.ts";
import { type BuiltInIconName, Icon, type IconProps } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import type { NamespacedIconName } from "./icons.ts";
import { InputGroup } from "./InputGroup.ts";
import { Item, type ItemProps } from "./Item.ts";
import { Layout } from "./Layout.ts";
import { List, type ListRowProps } from "./List.ts";
import { ListItem, type ListItemProps } from "./ListItem.ts";
import { Markdown } from "./Markdown.ts";
import { MetadataList } from "./MetadataList.ts";
import { MultiSelector } from "./MultiSelector.ts";
import { NumberInput } from "./NumberInput.ts";
import { Popover, type PopoverLookProps } from "./Popover.ts";
import { RadioList } from "./RadioList.ts";
import { Selector } from "./Selector.ts";
import { SideNav, type SideNavRenderMode } from "./SideNav.ts";
import { SideNavHeading } from "./SideNavHeading.ts";
import { SideNavItem } from "./SideNavItem.ts";
import { Slider } from "./Slider.ts";
import type { SortableRow } from "./SortableList.ts";
import { Spinner, type SpinnerProps } from "./Spinner.ts";
import { Stack } from "./Stack.ts";
import { sortTableData, Table, type TableSortState } from "./Table.ts";
import { Text } from "./Text.ts";
import { TextInput, type TextInputProps } from "./TextInput.ts";
import { Thumbnail } from "./Thumbnail.ts";
import { Toast } from "./Toast.ts";
import { Token } from "./Token.ts";
import { Tokenizer } from "./Tokenizer.ts";
import { Toolbar } from "./Toolbar.ts";
import { TopNav } from "./TopNav.ts";
import { TopNavHeading } from "./TopNavHeading.ts";
import { TopNavItem } from "./TopNavItem.ts";
import type { VirtualList } from "./VirtualList.ts";

// The components' `h`, outside a component.
const h = Html.tags as unknown as Html.H<never>;

describe("Stack", () => {
  it("carries Astryx's theme class and data attributes", () => {
    const { elementAttrs, tag } = HStack(h, { gap: 2, wrap: "wrap" });
    assert.strictEqual(tag, "div");
    assert.include(elementAttrs.class.split(" "), "astryx-stack");
    assert.strictEqual(elementAttrs["data-direction"], "horizontal");
    assert.strictEqual(elementAttrs["data-gap"], "2");
    assert.strictEqual(elementAttrs["data-wrap"], "wrap");
  });

  it("sets its sizes inline, numbers in pixels", () => {
    const stack = Stack(h, { width: 120, maxWidth: "50%", as: "section" });
    assert.strictEqual(stack.tag, "section");
    assert.strictEqual(stack.elementAttrs.style, "width:120px;max-width:50%");
  });
});

describe("Text", () => {
  it("defaults a supporting text to the secondary color", () => {
    const { elementAttrs, tag } = Text(h, { type: "supporting" });
    assert.strictEqual(tag, "span");
    assert.include(elementAttrs.class.split(" "), "astryx-text");
    assert.strictEqual(elementAttrs["data-type"], "supporting");
    assert.strictEqual(elementAttrs["data-color"], "secondary");
    assert.isUndefined(elementAttrs["data-size"]);
  });
});

describe("Button", () => {
  it.effect("tells the theme the caller's `aria-pressed`", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        h.div.children(
          Button(h, { label: "Bold" }).attr("aria-pressed", "mixed"),
          Button(h, { label: "Save" }),
        ),
      );
      assert.deepStrictEqual(html.match(/data-is-pressed="[^"]*"/gu), [
        'data-is-pressed="mixed"',
      ]);
    }),
  );

  it.effect("carries Astryx's theme class and data attributes", () =>
    Effect.gen(function* () {
      const { elementAttrs, tag } = Button(h, {
        label: "Delete",
        variant: "destructive",
      });
      assert.strictEqual(tag, "button");
      assert.include(elementAttrs.class.split(" "), "astryx-button");
      assert.strictEqual(elementAttrs["data-variant"], "destructive");
      assert.strictEqual(elementAttrs["data-size"], "md");
      assert.isUndefined(elementAttrs["aria-label"]);
      const html = yield* renderView((h) => Button(h, { label: "Delete" }));
      assert.strictEqual(attrOf(html, "button", "type"), "button");
    }),
  );

  it("names an icon-only button with its label", () => {
    const { elementAttrs } = IconButton(h, {
      label: "Close",
      icon: "×",
      variant: "ghost",
      size: "sm",
    });
    assert.strictEqual(elementAttrs["aria-label"], "Close");
    assert.strictEqual(elementAttrs["data-astryx-edge-comp"], "");
  });

  it.effect(
    "is the kit's pending state while loading: busy, focusable, named by its label",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          Button(h, { label: "Save", isLoading: true }),
        );
        assert.strictEqual(attrOf(html, "button", "aria-busy"), "true");
        assert.strictEqual(attrOf(html, "button", "aria-disabled"), "true");
        assert.strictEqual(attrOf(html, "button", "aria-label"), "Save");
        assert.notMatch(html, /<button [^>]*\sdisabled[\s=>]/u);
        assert.notInclude(html, 'role="status"');
      }),
  );

  it.effect(
    "keeps the caller's disabled over loading, as Astryx's isDisabled wins",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          Button(h, {
            label: "Save",
            isLoading: true,
            props: { disabled: true },
          }),
        );
        assert.match(html, /<button [^>]*\sdisabled[\s=>]/u);
        assert.isUndefined(attrOf(html, "button", "aria-disabled"));
        assert.strictEqual(attrOf(html, "button", "aria-busy"), "true");
      }),
  );

  it.effect("keeps a kit part's own disabled state", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        HStack(h).children(
          Button(h, { label: "Menu", element: h.button.disabled(true) }),
          Button(h, {
            label: "Tab",
            element: h.button.attr("aria-disabled", "true"),
          }),
        ),
      );
      const [menu, tab] = html.split("</button>");
      assert.match(menu ?? "", /<button(?=[^>]*\sdisabled[\s=>])[^>]*>/u);
      assert.include(menu, "Menu");
      assert.match(tab ?? "", /<button(?=[^>]*\saria-disabled="true")[^>]*>/u);
      assert.include(tab, "Tab");
    }),
  );
});

describe("Breadcrumbs", () => {
  it.effect(
    "marks the last item current unless one is, and draws a menu item on the caller's button",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          Breadcrumbs(h, {}, [
            { children: "Home", href: "/" },
            {
              children: "Folders above",
              element: h.button.attr("data-drop-target", "root"),
              menu: {
                props: {
                  open: false,
                  items: [{ value: "root", label: "stash" }],
                },
              },
            },
            { children: "notes" },
          ]),
        );
        assert.include(html, 'aria-label="Breadcrumb"');
        const current = [...html.matchAll(/<[^>]*aria-current="page"[^>]*>/gu)];
        assert.strictEqual(current.length, 1);
        assert.match(current[0]?.[0] ?? "", /^<span/u);
        assert.match(html, /<span[^>]*aria-current="page"[^>]*>notes</u);
        const trigger = /<button[^>]*aria-haspopup="menu"[^>]*>/u.exec(
          html,
        )?.[0];
        assert.include(trigger, 'data-drop-target="root"');

        const explicit = yield* renderView((h) =>
          Breadcrumbs(h, {}, [
            { children: "Home", href: "/", isCurrent: true },
            { children: "notes", href: "/notes" },
          ]),
        );
        assert.match(explicit, /<span[^>]*aria-current="page"[^>]*>Home</u);
        assert.notMatch(explicit, /<a[^>]*aria-current/u);
      }),
  );
});

describe("Icon", () => {
  const ChevronDown = svg(`<svg
  class="lucide lucide-chevron-down"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m6 9 6 6 6-6" />
</svg>`);

  const svgOf = (icon: IconProps<Glyph>) =>
    Effect.map(
      renderView((h) => Icon(h, icon)),
      (html) => /<svg[^>]*>/u.exec(html)?.[0] ?? html,
    );
  const attr = (tag: string, name: string) =>
    new RegExp(`\\s${name}="(?<value>[^"]*)"`, "u").exec(tag)?.groups?.value;

  it.effect(
    "draws a glyph with Astryx's theme attributes, hidden unless named",
    () =>
      Effect.gen(function* () {
        const glyph = yield* svgOf({ icon: ChevronDown, size: "sm" });
        assert.include(attr(glyph, "class")?.split(" ") ?? [], "astryx-icon");
        assert.strictEqual(attr(glyph, "data-size"), "sm");
        assert.strictEqual(attr(glyph, "data-color"), "inherit");
        assert.strictEqual(attr(glyph, "aria-hidden"), "true");
        assert.strictEqual(attr(glyph, "stroke"), "currentColor");
        const named = yield* svgOf({ icon: ChevronDown, label: "More" });
        assert.strictEqual(attr(named, "role"), "img");
        assert.strictEqual(attr(named, "aria-label"), "More");
        assert.isUndefined(attr(named, "aria-hidden"));
      }),
  );

  it.effect(
    "always draws a glyph or a built-in name, so IconButton takes it",
    () =>
      Effect.gen(function* () {
        const pick = (h: Html.H<never>, icon: Glyph | BuiltInIconName) => {
          const drawn = Icon(h, { icon, size: "sm" });
          expectTypeOf(drawn).not.toBeNullable();
          return IconButton(h, { label: "Close", icon: drawn });
        };
        assert.include(yield* renderView((h) => pick(h, ChevronDown)), "<svg");
        assert.include(yield* renderView((h) => pick(h, "close")), "<svg");
      }),
  );

  it("may draw nothing for a name outside the built-ins", () => {
    const drawn = (icon: NamespacedIconName) => Icon(h, { icon });
    expectTypeOf(drawn).returns.toBeNullable();
    assert.isNull(drawn("nothing:holds"));
  });
});

describe("TopNavItem", () => {
  it("draws the current page selected and keeps a disabled item's tab stop", () => {
    const current = TopNavItem(h, {
      label: "Stash",
      href: "/stash",
      isSelected: true,
    });
    assert.strictEqual(current.tag, "a");
    assert.strictEqual(current.elementAttrs.href, "/stash");
    assert.strictEqual(current.elementAttrs["data-selected"], "selected");
    assert.strictEqual(current.elementAttrs["aria-current"], "page");
    assert.isUndefined(
      TopNavItem(h, { label: "Stash", href: "/stash" }).elementAttrs[
        "aria-current"
      ],
    );
    const disabled = TopNavItem(h, {
      label: "Stash",
      href: "/stash",
      isDisabled: true,
    });
    assert.isUndefined(disabled.elementAttrs.href);
    assert.strictEqual(disabled.elementAttrs.role, "link");
    assert.strictEqual(disabled.elementAttrs.tabindex, "0");
  });
});

describe("TopNavItem under NavigationLinks", () => {
  it.effect("marks only the active link current, once", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        KitNavigationLinks.NavigationLinks(h, {
          view: (links) =>
            links.root(h.nav).children(
              links.list(h.ul).children(
                ["Stash", "Inbox"].map((label) =>
                  links.item(h.li.key(label)).children(
                    links.link({
                      element: TopNavItem(h, {
                        label,
                        href: `/${label}`,
                        isSelected: label === "Stash",
                      }),
                      active: label === "Stash",
                    }),
                  ),
                ),
              ),
            ),
        }),
      );
      assert.match(html, /<a [^>]*aria-current="page"[^>]*>Stash</u);
      assert.lengthOf(html.match(/aria-current=/gu) ?? [], 1);
    }),
  );
});

describe("SideNavHeading", () => {
  it.effect("opens its menu of links from the whole heading", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        SideNavHeading(h, {
          heading: "Acme",
          subheading: "Owner",
          menu: {
            items: [
              { label: "Globex", description: "Member", href: "/globex" },
              { type: "divider" },
              { label: "Billing", href: "/billing", isDisabled: true },
            ],
          },
        }),
      );
      const trigger = /<button[^>]*aria-haspopup="menu"[^>]*>/u.exec(html)?.[0];
      assert.include(trigger, 'aria-label="Acme, Open menu"');
      const rows = [...html.matchAll(/<a[^>]*role="menuitem"[^>]*>/gu)].map(
        ([row]) => row,
      );
      assert.strictEqual(rows.length, 2);
      assert.include(rows[0], 'href="/globex"');
      assert.notInclude(rows[1], "href=");
      assert.include(rows[1], 'aria-disabled="true"');
      assert.include(html, 'role="separator"');
    }),
  );
});

describe("SideNavHeading siblings", () => {
  const Logo = svg(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 12h20" /></svg>',
  );
  const menu = { items: [{ label: "Globex", href: "/globex" }] };
  const headingCount = (html: string) =>
    (html.match(/aria-label="Acme(?:, Open menu)?"/gu) ?? []).length;

  it.effect(
    "draws two menu headings with the same text, each under its own key",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          h.div.children(
            SideNavHeading(h, { key: "first", heading: "Acme", menu }),
            SideNavHeading(h, { key: "second", heading: "Acme", menu }),
          ),
        );
        assert.strictEqual(headingCount(html), 2);
      }),
  );

  it.effect(
    "draws two rail headings with the same text, each under its own key",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          h.div.children(
            ...["first", "second"].map((key) =>
              SideNavHeading(h, {
                key,
                heading: "Acme",
                headingHref: "#home",
                icon: Icon(h, { icon: Logo }),
                isNavCollapsed: true,
              }),
            ),
          ),
        );
        assert.lengthOf(html.match(/<a [^>]*href="#home"/gu) ?? [], 2);
      }),
  );

  it.effect("draws two menu headings with different text and no keys", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        h.div.children(
          SideNavHeading(h, { heading: "Acme", menu }),
          SideNavHeading(h, { heading: "Globex", menu }),
        ),
      );
      assert.include(html, 'aria-label="Acme, Open menu"');
      assert.include(html, 'aria-label="Globex, Open menu"');
    }),
  );
});

describe("SideNavItem", () => {
  it.effect(
    "draws two rail rows with the same label and href, each under its own key",
    () =>
      Effect.gen(function* () {
        const Inbox = svg(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 12h20" /></svg>',
        );
        const row = (h: Html.H<never>, key: string) =>
          SideNavItem(h, {
            key,
            label: "Inbox",
            href: "#inbox",
            icon: Inbox,
            isNavCollapsed: true,
          });
        const html = yield* renderView((h) =>
          SideNav(h, {
            collapsible: {
              isCollapsed: true,
              onCollapsedChange: () => undefined as never,
            },
            children: [row(h, "first"), row(h, "second")],
          }),
        );
        assert.lengthOf(html.match(/<a [^>]*href="#inbox"/gu) ?? [], 2);
      }),
  );
});

describe("SideNav", () => {
  const PIECES = {
    landmark: 'aria-label="Side navigation"',
    header: "Acme",
    topContent: "New note",
    items: 'href="#inbox"',
    footer: "v1.0",
    footerIcons: 'aria-label="Settings"',
  };

  // The pieces an AppShell draws below its breakpoint, as Astryx's render
  // modes draw them.
  it.effect.each<[SideNavRenderMode, (keyof typeof PIECES)[]]>([
    [
      "default",
      ["landmark", "header", "topContent", "items", "footer", "footerIcons"],
    ],
    ["topbar", ["header", "footerIcons"]],
    ["drawer-header", ["header"]],
    ["drawer-content", ["topContent", "items", "footer", "footerIcons"]],
  ])("in %s mode draws %s", ([renderMode, drawn]) =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        SideNav(h, {
          renderMode,
          header: "Acme",
          topContent: "New note",
          footer: "v1.0",
          footerIcons: IconButton(h, { label: "Settings", icon: "⋯" }),
          children: SideNavItem(h, { label: "Inbox", href: "#inbox" }),
        }),
      );
      assert.deepStrictEqual(
        Object.entries(PIECES).flatMap(([name, mark]) =>
          html.includes(mark) ? [name] : [],
        ),
        drawn,
      );
    }),
  );
});

describe("TopNav", () => {
  it("is a navigation landmark named Top navigation unless labelled", () => {
    const bar = TopNav(h, { startContent: "Home" });
    assert.strictEqual(bar.tag, "nav");
    assert.strictEqual(bar.elementAttrs.role, "navigation");
    assert.strictEqual(bar.elementAttrs["aria-label"], "Top navigation");
    const named = TopNav(h, { label: "Main navigation" });
    assert.strictEqual(named.elementAttrs["aria-label"], "Main navigation");
  });
});

describe("TopNavHeading", () => {
  it("links the whole heading, and names a linked logo alone", () => {
    const linked = TopNavHeading(h, { heading: "Saas", headingHref: "/" });
    assert.strictEqual(linked.tag, "a");
    assert.strictEqual(linked.elementAttrs.href, "/");
    const logo = TopNavHeading(h, {
      logo: "S",
      logoLabel: "Saas home",
      headingHref: "/",
    });
    assert.strictEqual(logo.tag, "a");
    assert.strictEqual(logo.elementAttrs["aria-label"], "Saas home");
    assert.strictEqual(TopNavHeading(h, { heading: "Saas" }).tag, "div");
  });

  it.effect("opens its menu of links from the whole heading", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        TopNavHeading(h, {
          heading: "Saas",
          menu: { items: [{ label: "Dashboard", href: "/dashboard" }] },
        }),
      );
      const trigger = /<button[^>]*aria-haspopup="menu"[^>]*>/u.exec(html)?.[0];
      assert.include(trigger, 'aria-label="Saas, Open menu"');
      assert.match(html, /<a[^>]*role="menuitem"[^>]*href="\/dashboard"/u);
    }),
  );
});

describe("Banner", () => {
  it.effect(
    "puts an alert's role and name on its message, not its actions",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          Banner(h, {
            status: "error",
            title: "Action failed",
            description: "Locked",
            role: "alert",
            "aria-label": "Action failed",
            endContent: Button(h, { label: "Dismiss" }),
          }),
        );
        const alert =
          /<div [^>]*role="alert" aria-label="Action failed"><div [^>]*>Action failed<\/div> <div [^>]*>Locked<\/div><\/div>/u.exec(
            html,
          );
        assert.isNotNull(alert);
        assert.include(
          html.slice((alert?.index ?? 0) + (alert?.[0].length ?? 0)),
          "Dismiss",
        );
        assert.notMatch(
          html,
          /<div data-container="card" data-elevation="none" [^>]*role=/u,
        );
      }),
  );
});

describe("CodeBlock", () => {
  it.effect("draws a diff's marker and tint, and Copy's status", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        CodeBlock(h, {
          code: "@@ -1 +1 @@\n-a\n+b",
          isDiff: true,
          hasCopyButton: true,
          copyStatus: "copied",
        }),
      );
      assert.include(html, ">diff<");
      assert.match(
        html,
        /data-diff="removed"[^>]*>.*?data-diff-marker[^>]*>-</u,
      );
      assert.match(html, /data-diff="added"/u);
      assert.include(html, 'aria-label="Copied"');
    }),
  );
});

describe("Spinner", () => {
  it("is a progressbar named Loading, or by its label", () => {
    const ring = Spinner(h, { size: "lg" });
    assert.strictEqual(ring.elementAttrs.role, "progressbar");
    assert.strictEqual(ring.elementAttrs["aria-label"], "Loading");
    assert.strictEqual(ring.elementAttrs["data-size"], "lg");
    assert.strictEqual(
      ring.elementAttrs.style,
      "width:var(--_spinner-box-size, 24px);height:var(--_spinner-box-size, 24px)",
    );
    const labelled = Spinner(h, { label: "Loading images" });
    assert.strictEqual(labelled.tag, "div");
    assert.include(labelled.elementAttrs.class.split(" "), "astryx-spinner");
    assert.strictEqual(labelled.elementAttrs.role, "progressbar");
    assert.strictEqual(labelled.elementAttrs["aria-label"], "Loading images");
    assert.strictEqual(Spinner(h, { label: " " }).tag, "span");
  });

  it.effect(
    "is named by its aria-label over its label, unless it is blank",
    () =>
      Effect.gen(function* () {
        const nameOf = (props: SpinnerProps) =>
          Effect.map(
            renderView((h) => Spinner(h, props)),
            (html) =>
              attrOf(
                html,
                props.label === undefined ? "span" : "div",
                "aria-label",
              ),
          );
        assert.strictEqual(
          yield* nameOf({ "aria-label": "Loading data" }),
          "Loading data",
        );
        assert.strictEqual(
          yield* nameOf({ "aria-label": "Loading data", label: "Images" }),
          "Loading data",
        );
        assert.strictEqual(yield* nameOf({ "aria-label": " " }), "Loading");
      }),
  );
});

const renderTextInput = (props: TextInputProps<never>) =>
  renderView((h) => TextInput(h, props));

const attrOf = (html: string, tag: string, name: string) =>
  new RegExp(`<${tag}[^>]*\\s${name}="(?<value>[^"]*)"`, "u").exec(html)?.groups
    ?.value;

describe("TextInput", () => {
  it.effect("names the input by its label and describes it", () =>
    Effect.gen(function* () {
      const html = yield* renderTextInput({
        label: "Name",
        props: { value: "Ada", invalid: true },
        description: "Shown on your profile",
        isRequired: true,
      });
      const id = attrOf(html, "input", "id");
      assert.isDefined(id);
      assert.strictEqual(attrOf(html, "label", "for"), id);
      assert.strictEqual(attrOf(html, "input", "aria-invalid"), "true");
      assert.match(html, /<input [^>]*\srequired/u);
      assert.include(html, 'value="Ada"');
      const describedBy = attrOf(html, "input", "aria-describedby") ?? "";
      const [description, error] = describedBy.split(" ");
      assert.include(html, `id="${description}"`);
      assert.match(html, new RegExp(`id="${error}"[^>]*>Invalid value<`, "u"));
      assert.include(html, "Required");
    }),
  );

  it.effect("describes the input by its status message", () =>
    Effect.gen(function* () {
      for (const [message, props] of [
        ["Taken", { props: { value: "Ada", invalid: true }, error: "Taken" }],
        [
          "Already used once",
          {
            props: { value: "Ada" },
            status: { type: "warning", message: "Already used once" },
          },
        ],
      ] as const) {
        const html = yield* renderTextInput({ label: "Name", ...props });
        const id = attrOf(html, "input", "aria-describedby");
        assert.isDefined(id);
        assert.match(
          html,
          new RegExp(
            `id="${id}"[^>]*><span [^>]*dir="ltr"[^>]*>${message}<`,
            "u",
          ),
        );
        assert.notInclude(html, "Invalid value");
      }
    }),
  );
});

it.effect("InputGroup draws two keyed NumberInputs", () =>
  Effect.gen(function* () {
    const html = yield* renderView((h) =>
      InputGroup(h, { label: "Range", props: {} }, (inputGroup) =>
        ["From", "To"].map((label) =>
          NumberInput(h, {
            key: label,
            label,
            props: { value: 1 },
            inputGroup,
          }),
        ),
      ),
    );
    assert.include(html, 'aria-label="Range From"');
    assert.include(html, 'aria-label="Range To"');
  }),
);

it.effect("Slider names a range by its label, and each thumb by its end", () =>
  Effect.gen(function* () {
    const html = yield* renderView((h) =>
      Slider(h, { label: "Price", props: { value: [20, 80] } }),
    );
    const legend = attrOf(html, "div", "aria-labelledby");
    assert.match(html, new RegExp(`id="${legend ?? ""}"[^>]*>Price<`, "u"));
    assert.include(html, 'aria-label="Minimum value"');
    assert.include(html, 'aria-label="Maximum value"');
  }),
);

it.effect("AvatarGroupOverflow is a button only when it can be pressed", () =>
  Effect.gen(function* () {
    const MoreMessage = UiSchema.TaggedEnum({ Pressed: {} });
    const More = Html.component({
      name: "More",
      model: Schema.Struct({}),
      message: MoreMessage,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        AvatarGroup(h, {}, (avatarGroup) => [
          AvatarGroupOverflow(h, { avatarGroup, count: 1234 }),
          AvatarGroupOverflow(h, {
            avatarGroup,
            count: -1,
            onPress: MoreMessage.Pressed(),
          }),
        ]),
    });
    const { html } = yield* HtmlServer.renderToHtml(More, {});
    assert.match(html, /<span [^>]*aria-label="1,234 more"/u);
    assert.match(html, /<button [^>]*aria-label="0 more"/u);
  }),
);

it.effect("Token disables its press and remove buttons with it", () =>
  Effect.gen(function* () {
    const TagMessage = UiSchema.TaggedEnum({ Pressed: {}, Removed: {} });
    const Tag = Html.component({
      name: "Tag",
      model: Schema.Struct({}),
      message: TagMessage,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        Token(h, {
          label: "Design",
          isDisabled: true,
          onPress: TagMessage.Pressed(),
          onRemove: TagMessage.Removed(),
        }),
    });
    const { html } = yield* HtmlServer.renderToHtml(Tag, {});
    assert.lengthOf(html.match(/<button [^>]*\sdisabled[\s=>]/gu) ?? [], 2);
  }),
);

it.effect("keeps radio labels and descriptions local to each keyed list", () =>
  Effect.gen(function* () {
    const html = yield* renderView((h) =>
      h.div.children(
        ["first", "second"].map((key) =>
          RadioList(h, { key, label: "Plan", props: { value: "pro" } }, [
            { value: "pro", label: "Pro", description: key },
          ]),
        ),
      ),
    );
    const ids = html.match(/ id="[^"]+"/gu) ?? [];
    assert.lengthOf(html.match(/role="radio"/gu) ?? [], 2);
    assert.strictEqual(new Set(ids).size, ids.length);
  }),
);

it.effect("names two lists with the same string header without an ID", () =>
  Effect.gen(function* () {
    const html = yield* renderView((h) =>
      h.div.children(
        ["first", "second"].map((label) =>
          List(h, { header: "Recent" }, [{ label }]),
        ),
      ),
    );
    assert.lengthOf(html.match(/<ul[^>]* aria-label="Recent"/gu) ?? [], 2);
    assert.notInclude(html, ' id="');
  }),
);

describe("FileInput", () => {
  it.effect(
    "keeps the status and required hints distinct for fields with the same label",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          h.div.children(
            ["first", "second"].map((key) =>
              FileInput(h, {
                key,
                label: "Resume",
                isRequired: true,
                status: { type: "warning", message: key },
                props: {},
              }),
            ),
          ),
        );
        const ids = [
          ...html.matchAll(/aria-describedby="(?<ids>[^"]+)"/gu),
        ].flatMap(([, value]) => value.split(" "));
        assert.strictEqual(new Set(ids).size, 4);
      }),
  );

  const describedByOf = (html: string) =>
    (attrOf(html, "button", "aria-describedby") ?? "").split(" ");

  it.effect("describes a required trigger by a visually hidden Required", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        FileInput(h, { label: "Resume", isRequired: true, props: {} }),
      );
      const [id] = describedByOf(html);
      assert.match(
        html,
        new RegExp(`<span [^>]*id="${id}"[^>]*>Required<`, "u"),
      );
    }),
  );

  it.effect(
    "describes a required trigger by its status message and Required",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          FileInput(h, {
            label: "Resume",
            isRequired: true,
            status: { type: "warning", message: "Over 2 MB" },
            props: {},
          }),
        );
        const [status, required] = describedByOf(html);
        assert.match(
          html,
          new RegExp(
            `id="${status}"[^>]*><span [^>]*dir="ltr"[^>]*>Over 2 MB<`,
            "u",
          ),
        );
        assert.match(html, new RegExp(`id="${required}"[^>]*>Required<`, "u"));
      }),
  );

  it.effect("leaves an optional trigger undescribed", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        FileInput(h, { label: "Resume", props: {} }),
      );
      assert.isUndefined(attrOf(html, "button", "aria-describedby"));
    }),
  );
});

describe("Selector and MultiSelector", () => {
  const options = [{ value: "ada", label: "Ada" }];
  const look = {
    label: "Owner",
    status: { type: "warning", message: "On leave" },
  } as const;

  it.effect("describe their trigger by a warning's message", () =>
    Effect.gen(function* () {
      for (const view of [
        (h: Html.H<never>) =>
          Selector(h, { ...look, props: { items: options, value: "ada" } }),
        (h: Html.H<never>) =>
          MultiSelector(h, { ...look, options, props: { value: ["ada"] } }),
      ]) {
        const html = yield* renderView(view);
        const id = attrOf(html, "button", "aria-describedby");
        assert.isDefined(id);
        assert.match(
          html,
          new RegExp(
            `id="${id}"[^>]*><span [^>]*dir="ltr"[^>]*>On leave<`,
            "u",
          ),
        );
      }
    }),
  );
});

const dynamicStyles = stylex.create({
  width: (width: string) => ({ width }),
});

describe("Tokenizer", () => {
  it.effect("keeps a dynamic `controlXstyle` beside its own inline style", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        Tokenizer(h, {
          label: "Tags",
          props: { items: [{ value: "a", label: "A" }], value: ["a"] },
          controlXstyle: dynamicStyles.width("123px"),
        }),
      );
      assert.match(
        html,
        /style="[^"]*123px[^"]*--_tokenizer-end-lane-reserve/u,
      );
    }),
  );
});

describe("Table", () => {
  const rows = [
    { id: "a", name: "Grace", age: 85 },
    { id: "b", name: "ada", age: 36 },
    { id: "c", name: "Alan", age: undefined },
  ];

  const renderSorted = (sort: TableSortState) => {
    const Message = Schema.Struct({ sort: Schema.Array(Schema.Any) });
    return Effect.map(
      HtmlServer.renderToHtml(
        Html.component({
          name: "Sorted",
          model: Schema.Struct({}),
          message: Message,
        }).make({
          init: () => ({}),
          update: ($) => $.model,
          view: (h) =>
            Table(h, {
              data: rows,
              columns: [
                { key: "name", header: "Name", sortable: true },
                { key: "age", header: "Age", sortable: { sortKey: "age" } },
                { key: "id", header: "Id" },
              ],
              idKey: "id",
              sortable: { sort, onSortChange: (next) => ({ sort: next }) },
            }),
        }),
        {},
      ),
      ({ html }) => html,
    );
  };

  it.effect(
    "makes a sortable heading a button and marks the sorted column",
    () =>
      Effect.gen(function* () {
        const html = yield* renderSorted([
          { sortKey: "age", direction: "descending" },
        ]);
        const headings = html.match(/<th [^>]*>/gu) ?? [];
        assert.lengthOf(headings, 3);
        assert.notMatch(headings[0] ?? "", /aria-sort/u);
        assert.match(headings[1] ?? "", /aria-sort="descending"/u);
        assert.lengthOf(html.match(/<button /gu) ?? [], 2);
        // A sort control's heading carries no title, as in Astryx.
        assert.deepStrictEqual(html.match(/title="[^"]*"/gu), ['title="Id"']);
      }),
  );

  it("orders rows like useTableSortableState, missing values last", () => {
    const names = (sort: TableSortState) =>
      sortTableData(rows, sort).map(({ name }) => name);
    assert.deepStrictEqual(names([]), ["Grace", "ada", "Alan"]);
    assert.deepStrictEqual(
      names([{ sortKey: "age", direction: "ascending" }]),
      ["ada", "Grace", "Alan"],
    );
    assert.deepStrictEqual(
      names([{ sortKey: "name", direction: "descending" }]),
      ["Grace", "Alan", "ada"],
    );
    assert.deepStrictEqual(
      sortTableData(rows, [{ sortKey: "name", direction: "ascending" }], {
        name: (a, b) => a.name.length - b.name.length,
      }).map(({ name }) => name),
      ["ada", "Alan", "Grace"],
    );
  });

  it.effect("draws a table by hand in ComposedTable", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(
        Html.component({
          name: "Invoice",
          model: Schema.Struct({}),
          message: Schema.Struct({}),
        }).make({
          init: () => ({}),
          update: ($) => $.model,
          view: (h) =>
            ComposedTable(h, {
              "aria-label": "Invoice",
              isStriped: true,
              view: (table) => [
                table
                  .header()
                  .children(
                    table
                      .row({ isHeaderRow: true })
                      .children(table.headerCell().attr("scope", "col")),
                  ),
                table.body().children(table.row().children(table.cell())),
                table
                  .footer()
                  .children(
                    table
                      .row()
                      .children(
                        table.cell().attr("colspan", "2").children("Total"),
                      ),
                  ),
              ],
            }),
        }),
        {},
      );
      assert.match(html, /<table[^>]*aria-label="Invoice"/u);
      assert.match(html, /<thead[^>]*>.*<\/thead><tbody[^>]*>/su);
      assert.match(
        html,
        /<tfoot[^>]*><tr[^>]*><td[^>]*colspan="2"[^>]*>Total/u,
      );
      assert.lengthOf(html.match(/data-striped="striped"/gu) ?? [], 2);
    }),
  );

  describe("a cell that needs a service", () => {
    class SaveCount extends Command.Service<SaveCount>()("app/SaveCount", {
      args: { id: Schema.String },
    }) {}
    const CountMessage = UiSchema.TaggedEnum({ ClickedSave: {} });
    const CountCell = Html.component({
      name: "CountCell",
      props: Schema.Struct({ id: Schema.String }),
      model: Schema.Struct({}),
      message: CountMessage,
    }).make({
      init: () => ({}),
      update: ($) => $.run(SaveCount.make({ id: $.props.id })),
      view: (h) =>
        h.button
          .on("click", CountMessage.ClickedSave())
          .children(`Save ${h.props.id}`),
    });
    class ClearCounts extends Command.Service<ClearCounts>()(
      "app/ClearCounts",
      { args: {} },
    ) {}
    const ClearHeader = Html.component({
      name: "ClearHeader",
      model: Schema.Struct({}),
      message: CountMessage,
    }).make({
      init: () => ({}),
      update: ($) => $.run(ClearCounts.make({})),
      view: (h) =>
        h.button.on("click", CountMessage.ClickedSave()).children("Clear"),
    });
    const counted = (h: Html.H<never>) =>
      Table(h, {
        data: [{ id: "a" }],
        idKey: "id",
        columns: [
          {
            key: "id",
            renderCell: (item) => CountCell(h, { key: item.id, props: item }),
          },
        ],
      });

    it("carries the cell's service in the table's requirement", () => {
      expectTypeOf<
        View.Requirements<ReturnType<typeof counted>>
      >().toEqualTypeOf<SaveCount>();
    });

    it("keeps a button's service when nested in a navigation slot", () => {
      const nav = (h: Html.H<never>) =>
        TopNav(h, { endContent: CountCell(h, { props: { id: "a" } }) });
      expectTypeOf<
        View.Requirements<ReturnType<typeof nav>>
      >().toEqualTypeOf<SaveCount>();
    });

    it("keeps the table's service when a dialog draws it", () => {
      const dialog = (h: Html.H<never>) =>
        Dialog(h, { props: { open: true } }, () => counted(h));
      expectTypeOf<
        View.Requirements<ReturnType<typeof dialog>>
      >().toEqualTypeOf<SaveCount>();
    });

    it("asks a form layout for only its fields' services", () => {
      const none = (h: Html.H<never>) => FormLayout(h);
      const passive = (h: Html.H<never>) =>
        FormLayout(h, {}, () => [
          TextInput(h, { label: "Name", props: { value: "" } }),
          RadioList(h, { label: "Plan", props: { value: "pro" } }, [
            { value: "pro", label: "Pro" },
          ]),
          CheckboxList(h, { label: "Extras", props: { value: [] } }, []),
          Banner(h, { status: "info", title: "Saved" }),
          "Text",
        ]);
      const one = (h: Html.H<never>) =>
        FormLayout(h, {}, () => [
          Banner(h, { status: "info", title: "Saved" }),
          CountCell(h, { props: { id: "a" } }),
        ]);
      const two = (h: Html.H<never>) =>
        FormLayout<never, SaveCount | ClearCounts>(h, {}, () => [
          CountCell(h, { props: { id: "a" } }),
          ClearHeader(h, { key: "clear" }),
        ]);
      expectTypeOf<
        View.Requirements<ReturnType<typeof none>>
      >().toEqualTypeOf<never>();
      expectTypeOf<
        View.Requirements<ReturnType<typeof passive>>
      >().toEqualTypeOf<never>();
      expectTypeOf<
        View.Requirements<ReturnType<typeof one>>
      >().toEqualTypeOf<SaveCount>();
      expectTypeOf<View.Requirements<ReturnType<typeof two>>>().toEqualTypeOf<
        SaveCount | ClearCounts
      >();
    });

    it("adds no service for ports without one in an array of children", () => {
      const page = (h: Html.H<never>) =>
        h.main.children([
          Banner(h, { status: "info", title: "Saved" }),
          Breadcrumbs(h, {}, [{ children: "Home" }]),
          CheckboxList(h, { label: "Extras", props: { value: [] } }, []),
          Collapsible(h, {
            trigger: "More",
            children: "Text",
            props: { open: true },
          }),
          ContextMenu(h, {
            children: "Row",
            props: { open: false, items: [] },
          }),
          Dialog(h, { props: { open: true } }, () =>
            Layout(h, { content: "Text" }),
          ),
          InputGroup(h, { label: "Price", props: {} }, () => ["USD"]),
          List(h, {}, [{ label: "One" }]),
          MetadataList(h, {}, [{ label: "Name", children: "Ada" }]),
          RadioList(h, { label: "Plan", props: { value: "pro" } }, [
            { value: "pro", label: "Pro" },
          ]),
          SideNavItem(h, {
            label: "Settings",
            children: "Account",
            collapsible: { props: { open: true }, onEmit: undefined },
          }),
          Toast(h, { body: "Saved" }),
          Toolbar(h, { label: "Tools", props: { items: [] } }),
          CountCell(h, { props: { id: "a" } }),
        ]);
      expectTypeOf<
        View.Requirements<ReturnType<typeof page>>
      >().toEqualTypeOf<SaveCount>();
    });

    it("carries services of different views when given as R", () => {
      const mixed = (h: Html.H<never>) =>
        Table<never, { readonly id: string }, SaveCount | ClearCounts>(h, {
          data: [{ id: "a" }],
          idKey: "id",
          columns: [
            {
              key: "id",
              header: ClearHeader(h, { key: "clear" }),
              renderCell: (item) => CountCell(h, { key: item.id, props: item }),
            },
          ],
        });
      expectTypeOf<View.Requirements<ReturnType<typeof mixed>>>().toEqualTypeOf<
        SaveCount | ClearCounts
      >();
    });

    it.effect("draws the cell once the service is provided", () =>
      Effect.gen(function* () {
        const { html } = yield* HtmlServer.renderToHtml(
          Html.component({
            name: "Counted",
            model: Schema.Struct({}),
            message: Schema.Never,
          }).make({
            init: () => ({}),
            update: ($) => $.model,
            view: counted,
          }),
          {},
        ).pipe(Effect.provide(SaveCount.toLayer(() => Effect.void)));
        assert.include(html, "Save a");
      }),
    );
  });
});

describe("Popover", () => {
  it.effect("is named by its label, or by the title its content draws", () =>
    Effect.gen(function* () {
      const drawn = (look: PopoverLookProps<never>) =>
        HtmlScene.make(
          Html.component({
            name: "Opened",
            model: Schema.Struct({}),
            message: UiSchema.TaggedEnum({ Pressed: {} }),
          }).make({
            init: () => ({}),
            update: ($) => $.model,
            view: (h) =>
              Popover(h, {
                ...look,
                props: { open: true },
                onEmit: () => undefined,
                view: ({ trigger }) =>
                  trigger({ element: h.button }).children("Open"),
              }),
          }),
          {},
        );
      const named = (name: string) => HtmlLocator.role("dialog", { name });
      (yield* drawn({ label: "Hint", content: "Saved prompts" }))
        .expect(named("Hint"))
        .toExist();
      (yield* drawn({
        label: "Hint",
        content: ({ title }) => title(h.h2).children("Share folder"),
      }))
        .expect(named("Share folder"))
        .toExist();
    }),
  );
});

describe("Grid", () => {
  const styles = stylex.create({
    columns: { gridTemplateColumns: "2fr 1fr", gridAutoRows: "auto" },
  });

  it.effect("leaves its tracks to an `xstyle` that sets them", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        Grid(h, { columns: 3, rowHeight: 72, xstyle: styles.columns }),
      );
      assert.notMatch(html, /grid-(?:template-columns|auto-rows)\s*:/u);
      for (const name of (stylex.props(styles.columns).className ?? "").split(
        " ",
      )) {
        assert.include(attrOf(html, "div", "class"), name);
      }
    }),
  );
});

describe("Thumbnail", () => {
  it.effect("draws its picture in the server's HTML", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        Thumbnail(h, { src: "/ada.png", alt: "Ada", label: "ada.png" }),
      );
      assert.strictEqual(attrOf(html, "img", "src"), "/ada.png");
      assert.strictEqual(attrOf(html, "img", "alt"), "Ada");
    }),
  );

  it.effect("draws siblings with different pictures and no keys", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        h.div.children(
          Thumbnail(h, { src: "/ada.png" }),
          Thumbnail(h, { src: "/grace.png" }),
        ),
      );
      assert.include(html, 'src="/ada.png"');
      assert.include(html, 'src="/grace.png"');
    }),
  );

  it.effect("hides a picture without alt text", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) => Thumbnail(h, { src: "/ada.png" }));
      assert.strictEqual(attrOf(html, "img", "role"), "presentation");
      assert.strictEqual(attrOf(html, "img", "aria-hidden"), "true");
    }),
  );
});

describe("Markdown", () => {
  it.effect("draws an image without a URL as its text", () =>
    Effect.gen(function* () {
      const html = yield* renderView((h) =>
        Markdown(h, { children: "See ![the chart]() here." }),
      );
      assert.include(html, "[the chart]");
      assert.notInclude(html, "<img");
    }),
  );
});

describe("a row that may swipe", () => {
  it("is a builder for props that name no swipe", () => {
    const rows = (h: Html.H<never>, props: ItemProps<never>) =>
      Item(h, props).attr("data-row", "");
    const listRows = (h: Html.H<never>, props: ListItemProps<never>) =>
      ListItem(h, props).attr("data-row", "");
    expectTypeOf<ReturnType<typeof Item<never>>>().toEqualTypeOf<
      ReturnType<typeof rows>
    >();
    expectTypeOf<ReturnType<typeof ListItem<never>>>().toEqualTypeOf<
      ReturnType<typeof listRows>
    >();
  });

  it("takes no row that may swipe where a builder is drawn", () => {
    type May = ListRowProps<never>;
    expectTypeOf<May>().not.toExtend<
      ReturnType<Parameters<typeof VirtualList<never>>[2]>
    >();
    expectTypeOf<
      May & { readonly id: string; readonly label: string }
    >().not.toExtend<SortableRow<never>>();
    const rows = (
      h: Html.H<never>,
      item: ItemProps<never> & Pick<May, "swipe">,
    ) => [
      // @ts-expect-error It would be a component when the row has a swipe.
      () => ListItem(h, item),
      // @ts-expect-error It would be a component when the row has a swipe.
      () => Item(h, item),
    ];
    assert.isFunction(rows);
  });

  it("is a component with a swipe", () => {
    const row = (h: Html.H<never>) =>
      Item(h, { label: "Mail", swipe: { key: "mail" } });
    expectTypeOf<ReturnType<typeof row>>().not.toHaveProperty("attr");
  });
});
