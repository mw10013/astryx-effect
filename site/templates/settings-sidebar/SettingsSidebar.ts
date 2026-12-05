import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { List } from "astryx-effect/List.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowLeft,
  Bell,
  Briefcase,
  ChevronRight,
  CreditCard,
  FileText,
  Globe,
  type IconNode,
  Lock,
  Monitor,
  Share2,
  ShieldCheck,
  SquarePen,
  User,
  Wrench,
} from "lucide";

const NARROW_QUERY = "(max-width: 768px)";
const CONTENT_WIDTH = "1200px";

const styles = stylex.create({
  // Anchors the page to the viewport height so the sidebar and content fill
  // the screen, as Astryx's template does.
  fillViewport: { minHeight: "100dvh" },
  // Astryx's Layout with a `start` panel and `contentWidth={1200}`: the panel
  // sits on the 1200px frame's start edge and the content runs to the far
  // edge, its children kept inside the frame. The repo's Layout has no side
  // panels yet, so the row is drawn here.
  middle: {
    display: "flex",
    height: "100%",
    boxSizing: "border-box",
    containerType: "inline-size",
    paddingInlineStart: `max(0px, calc((100% - ${CONTENT_WIDTH}) / 2))`,
  },
  // Astryx's `LayoutPanel hasDivider padding={0}`.
  panel: {
    boxSizing: "border-box",
    flexShrink: 0,
    overflow: "auto",
    borderInlineEndWidth: 1,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
  content: {
    paddingInlineEnd: `max(var(--container-padding-inline-end, 0px), calc(100cqi - ${CONTENT_WIDTH} + var(--container-padding-inline-end, 0px)))`,
  },
  iconBox: {
    borderRadius: radiusVars["--radius-container"],
    backgroundColor: colorVars["--color-background-surface"],
    flexShrink: 0,
  },
  row: { paddingBlock: spacingVars["--spacing-4"] },
  sideNav: {
    paddingBlock: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-3"],
  },
  sideNavHeading: { marginInline: spacingVars["--spacing-4"] },
  // Astryx's `rtlStyles.mirror`, which its package does not export alone.
  mirror: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
});

const NAV_ITEMS = [
  { label: "Personal information", icon: User },
  { label: "Login & security", icon: Lock },
  { label: "Privacy", icon: ShieldCheck },
  { label: "Notifications", icon: Bell },
  { label: "Taxes", icon: FileText },
  { label: "Payments", icon: CreditCard },
  { label: "Languages & currency", icon: Globe },
  { label: "Travel for work", icon: Briefcase },
] as const;

const NavLabel = Schema.Literals(NAV_ITEMS.map((item) => item.label));

// The nav items that open a section. Each title shows beside the phone
// view's back button, in place of the section's own heading.
const SECTION_TITLES = {
  "Personal information": "Personal info",
  "Login & security": "Login & security",
  Privacy: "Privacy",
  "Languages & currency": "Languages & currency",
} as const;

const Section = Schema.Literals([
  "Personal information",
  "Login & security",
  "Privacy",
  "Languages & currency",
]);
type Section = typeof Section.Type;
const isSection = Schema.is(Section);

const SecurityTab = Schema.Literals(["login", "shared"]);
const SecurityTabList = makeTabList({ value: SecurityTab });

const TextField = Schema.Literals([
  "legalName",
  "preferredName",
  "email",
  "phone",
  "address",
  "mailingAddress",
  "emergencyContact",
]);
type TextField = typeof TextField.Type;

const ChoiceField = Schema.Literals(["language", "currency", "timezone"]);
type ChoiceField = typeof ChoiceField.Type;

const Row = Schema.Union([TextField, ChoiceField]);

const Setting = Schema.Literals([
  "readReceipts",
  "searchEngines",
  "showCity",
  "showTripType",
  "showStayLength",
  "showServices",
  "aiFeatures",
]);
type Setting = typeof Setting.Type;

interface InfoRow {
  readonly label: string;
  readonly value: string;
  readonly action: string;
}

const LOGIN_ROWS: readonly InfoRow[] = [
  { label: "Password", value: "Not created", action: "Create" },
];

const SOCIAL_ROWS: readonly InfoRow[] = [
  { label: "Google", value: "Connected", action: "Disconnect" },
];

const DEVICE_ROWS: readonly {
  readonly label: string;
  readonly badge?: string;
  readonly location: string;
  readonly action?: string;
}[] = [
  {
    label: "OS X 10.15.7 · Chrome",
    badge: "CURRENT SESSION",
    location: "McKinney, Texas · March 30, 2026 at 19:31",
  },
  { label: "Session", location: "August 9, 2023 at 04:19", action: "Log out" },
  {
    label: "OS X 10.15.7 · unknown",
    location: "Sunnyvale, California · April 14, 2023 at 17:47",
    action: "Log out",
  },
];

const CHOICES: Record<
  ChoiceField,
  {
    readonly label: string;
    readonly options: readonly { label: string; value: string }[];
  }
> = {
  language: {
    label: "Language",
    options: [
      { label: "English (Canada)", value: "en-CA" },
      { label: "English (US)", value: "en-US" },
      { label: "French", value: "fr" },
      { label: "Spanish", value: "es" },
      { label: "German", value: "de" },
      { label: "Japanese", value: "ja" },
    ],
  },
  currency: {
    label: "Currency",
    options: [
      { label: "Canadian dollar (CAD)", value: "CAD" },
      { label: "US dollar (USD)", value: "USD" },
      { label: "Euro (EUR)", value: "EUR" },
      { label: "British pound (GBP)", value: "GBP" },
      { label: "Japanese yen (JPY)", value: "JPY" },
    ],
  },
  timezone: {
    label: "Time zone",
    options: [
      { label: "(GMT-05:00) Eastern Time (US & Canada)", value: "ET" },
      { label: "(GMT-06:00) Central Time (US & Canada)", value: "CT" },
      { label: "(GMT-07:00) Mountain Time (US & Canada)", value: "MT" },
      { label: "(GMT-08:00) Pacific Time (US & Canada)", value: "PT" },
      { label: "(GMT+00:00) UTC", value: "UTC" },
      { label: "(GMT+01:00) London", value: "GMT+1" },
    ],
  },
};

const SettingsSidebarMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  PressedNavItem: { label: NavLabel },
  PressedHostingTools: {},
  PressedBack: {},
  SelectedTab: { value: SecurityTab },
  PressedEdit: { row: Row },
  PressedCancel: {},
  PressedSave: {},
  ChangedText: { field: TextField, value: Schema.String },
  PickedOption: { field: ChoiceField, value: Select.SelectValue },
  Toggled: { setting: Setting, checked: Schema.Boolean },
});
const Message = SettingsSidebarMessage;

const Model = Schema.Struct({
  isNarrow: Schema.Boolean,
  // On a phone the page drills down: `nav` shows the menu, `detail` the
  // selected section with a back button. Wider, both show side by side.
  mobileView: Schema.Literals(["nav", "detail"]),
  activeNav: Section,
  activeTab: SecurityTab,
  expandedRow: Schema.NullOr(Row),
  readReceipts: Schema.Boolean,
  searchEngines: Schema.Boolean,
  showCity: Schema.Boolean,
  showTripType: Schema.Boolean,
  showStayLength: Schema.Boolean,
  showServices: Schema.Boolean,
  aiFeatures: Schema.Boolean,
  language: Schema.String,
  currency: Schema.String,
  timezone: Schema.String,
  legalName: Schema.String,
  preferredName: Schema.String,
  email: Schema.String,
  phone: Schema.String,
  address: Schema.String,
  mailingAddress: Schema.String,
  emergencyContact: Schema.String,
});
type Model = typeof Model.Type;

const labelAndValue = <M>(h: Html.H<M>, label: string, value: string) =>
  VStack(h, { gap: 0 }).children(
    Text(h, { type: "body", weight: "semibold", display: "block" }).children(
      label,
    ),
    Text(h, {
      type: "supporting",
      color: "secondary",
      display: "block",
    }).children(value),
  );

const infoRow = <M>(h: Html.H<M>, { label, value, action }: InfoRow) => [
  HStack(h, {
    hAlign: "between",
    vAlign: "start",
    xstyle: styles.row,
  }).children(
    labelAndValue(h, label, value),
    action === "" ? null : Link(h, { href: "#" }, action),
  ),
  Divider(h, {}),
];

const expandableRow = (
  h: Html.H<typeof Message.Type>,
  model: Model,
  row: typeof Row.Type,
  label: string,
  value: string,
  field: View.Input<typeof Message.Type>,
) => [
  model.expandedRow === row
    ? VStack(h, { gap: 4, xstyle: styles.row }).children(
        Text(h, {
          type: "body",
          weight: "semibold",
          display: "block",
        }).children(label),
        field,
        HStack(h, { gap: 2 }).children(
          Button(h, {
            label: "Save",
            variant: "primary",
            onPress: Message.PressedSave(),
          }),
          Button(h, {
            label: "Cancel",
            variant: "ghost",
            onPress: Message.PressedCancel(),
          }),
        ),
      )
    : HStack(h, {
        hAlign: "between",
        vAlign: "start",
        xstyle: styles.row,
      }).children(
        labelAndValue(h, label, value),
        Link(h, { href: "#" }, "Edit").on(
          "click",
          Message.PressedEdit({ row }),
          { preventDefault: true },
        ),
      ),
  Divider(h, {}),
];

const textRow = (
  h: Html.H<typeof Message.Type>,
  model: Model,
  field: TextField,
  label: string,
) =>
  expandableRow(
    h,
    model,
    field,
    label,
    model[field] === "" ? "Not provided" : model[field],
    TextInput(h, {
      key: field,
      label,
      isLabelHidden: true,
      props: { value: model[field] },
      onUpdate: ({ value }) => Message.ChangedText({ field, value }),
    }),
  );

const choiceRow = (
  h: Html.H<typeof Message.Type>,
  model: Model,
  field: ChoiceField,
  label: string,
) => {
  const choice = CHOICES[field];
  return expandableRow(
    h,
    model,
    field,
    label,
    choice.options.find((option) => option.value === model[field])?.label ??
      model[field],
    Selector(h, {
      key: field,
      label: choice.label,
      isLabelHidden: true,
      size: "lg",
      props: { items: choice.options, value: model[field] },
      onEmit: { Picked: ({ value }) => Message.PickedOption({ field, value }) },
    }),
  );
};

const iconBox = <M>(h: Html.H<M>, icon: IconNode) =>
  Center(h, { width: 48, height: 48, xstyle: styles.iconBox }).children(
    Icon(h, { icon }),
  );

export const SettingsSidebar = Html.component({
  name: "SettingsSidebar",
  model: Model,
  message: SettingsSidebarMessage,
}).make({
  init: () => ({
    isNarrow: false,
    mobileView: "nav" as const,
    activeNav: "Personal information" as const,
    activeTab: "login" as const,
    expandedRow: null,
    readReceipts: true,
    searchEngines: true,
    showCity: true,
    showTripType: true,
    showStayLength: true,
    showServices: true,
    aiFeatures: true,
    language: "en-CA",
    currency: "CAD",
    timezone: "ET",
    legalName: "Alex Johnson",
    preferredName: "",
    email: "a***n@example.com",
    phone: "+1 ***-***-0123",
    address: "",
    mailingAddress: "",
    emergencyContact: "Provided",
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedViewport": {
        return $.evolve({ isNarrow: () => message.isNarrow });
      }
      case "PressedNavItem": {
        const { label } = message;
        if (!isSection(label)) {
          // Demo only: replace this toast with navigation to the section.
          return $.send(
            ToastProvider,
            showToast({
              body: `Demo: ${label} settings would open here`,
              uniqueID: `nav-${label}`,
            }),
          );
        }
        return $.evolve({
          activeNav: () => label,
          mobileView: () => "detail" as const,
        });
      }
      case "PressedHostingTools": {
        // Demo only: replace this toast with the call that performs the action.
        return $.send(
          ToastProvider,
          showToast({
            body: "Demo: professional hosting tools would open here",
            uniqueID: "hosting-tools",
          }),
        );
      }
      case "PressedBack": {
        return $.evolve({ mobileView: () => "nav" as const });
      }
      case "SelectedTab": {
        return $.evolve({ activeTab: () => message.value });
      }
      case "PressedEdit": {
        return $.evolve({ expandedRow: () => message.row });
      }
      case "PressedCancel":
      case "PressedSave": {
        return $.evolve({ expandedRow: () => null });
      }
      case "ChangedText": {
        return { ...$.model, [message.field]: message.value };
      }
      case "PickedOption": {
        return typeof message.value === "string"
          ? { ...$.model, [message.field]: message.value }
          : $.model;
      }
      case "Toggled": {
        return { ...$.model, [message.setting]: message.checked };
      }
    }
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      Message.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const { isNarrow, activeNav } = model;
    const sectionHeadingLevel = isNarrow ? 2 : 3;
    const sectionHeading = (title: string) =>
      Heading(h, {
        level: 3,
        accessibilityLevel: sectionHeadingLevel,
      }).children(title);
    const toggle = (setting: Setting, label: string, description?: string) =>
      Switch(h, {
        key: setting,
        label,
        description,
        labelPosition: "start",
        labelSpacing: "spread",
        props: { checked: model[setting] },
        onToggle: ({ checked }) => Message.Toggled({ setting, checked }),
      });
    const isCurrent = (label: string) => !isNarrow && activeNav === label;

    const navList = VStack(h, { gap: 4, xstyle: styles.sideNav }).children(
      Heading(h, {
        level: 2,
        accessibilityLevel: 1,
        xstyle: styles.sideNavHeading,
      }).children("Account settings"),
      List(
        h,
        { density: "spacious" },
        NAV_ITEMS.map((item) => ({
          label: item.label,
          startContent: Icon(h, { icon: item.icon }),
          endContent: isNarrow
            ? Icon(h, {
                icon: ChevronRight,
                size: "sm",
                color: "secondary",
                xstyle: styles.mirror,
              })
            : undefined,
          isSelected: isCurrent(item.label),
          onPress: Message.PressedNavItem({ label: item.label }),
        })),
      ),
      Divider(h, {}),
      List(h, { density: "spacious" }, [
        {
          label: "Professional hosting tools",
          startContent: Icon(h, { icon: Wrench }),
          onPress: Message.PressedHostingTools(),
        },
      ]),
    );

    if (isNarrow && model.mobileView === "nav") {
      return Layout(h, {
        height: "fill",
        xstyle: styles.fillViewport,
        content: LayoutContent(h, { role: "main", padding: 2 }).children(
          navList,
        ),
      });
    }

    const loginAndSecurity = VStack(h, { gap: 6 }).children(
      isNarrow ? null : Heading(h, { level: 2 }).children("Login & security"),
      SecurityTabList(
        h,
        {
          hasDivider: true,
          props: { value: model.activeTab },
          onEmit: {
            Selected: ({ value }) => Message.SelectedTab({ value }),
          },
        },
        [
          { value: "login", label: "Login" },
          { value: "shared", label: "Shared access" },
        ],
      ),
      model.activeTab === "login"
        ? VStack(h, { gap: 8 }).children(
            VStack(h, { gap: 0 }).children(
              sectionHeading("Login"),
              Divider(h, {}),
              ...LOGIN_ROWS.flatMap((row) => infoRow(h, row)),
            ),
            VStack(h, { gap: 0 }).children(
              sectionHeading("Social accounts"),
              Divider(h, {}),
              ...SOCIAL_ROWS.flatMap((row) => infoRow(h, row)),
            ),
            VStack(h, { gap: 0 }).children(
              sectionHeading("Device history"),
              Divider(h, {}),
              ...DEVICE_ROWS.map((device) =>
                HStack(h, {
                  gap: 3,
                  vAlign: "start",
                  xstyle: styles.row,
                }).children(
                  Icon(h, { icon: Monitor }),
                  h.div
                    .class(
                      stylex.props(...stackItem({ size: "fill" })).className ??
                        "",
                    )
                    .children(
                      VStack(h, { gap: 0 }).children(
                        HStack(h, { gap: 2, vAlign: "center" }).children(
                          Text(h, {
                            type: "body",
                            weight: "semibold",
                          }).children(device.label),
                          device.badge === undefined
                            ? null
                            : Badge(h, { label: device.badge }),
                        ),
                        Text(h, {
                          type: "supporting",
                          color: "secondary",
                          display: "block",
                        }).children(device.location),
                      ),
                    ),
                  device.action === undefined
                    ? null
                    : Link(h, { href: "#" }, device.action),
                ),
              ),
              Divider(h, {}),
            ),
            VStack(h, { gap: 0 }).children(
              sectionHeading("Account"),
              Divider(h, {}),
              ...infoRow(h, {
                label: "Deactivate your account",
                value: "This action cannot be undone",
                action: "Deactivate",
              }),
            ),
          )
        : VStack(h, { gap: 8 }).children(
            VStack(h, { gap: 2 }).children(
              sectionHeading("Shared access"),
              Divider(h, {}),
              Text(h, { type: "body", color: "secondary" }).children(
                "Review each request carefully before approving access. We'll email your employee or co-worker a 4-digit code that lets them log into your account with their trusted device.",
              ),
            ),
            Card(h, { variant: "muted" }).children(
              HStack(h, { gap: 4, vAlign: "start" }).children(
                iconBox(h, Lock),
                VStack(h, { gap: 1 }).children(
                  Text(h, { type: "body", weight: "bold" }).children(
                    "Adding devices from people you trust",
                  ),
                  Text(h, { type: "body", color: "secondary" }).children(
                    "When you approve a request, you grant someone full access to your account. They'll be able to change reservations and send messages on your behalf.",
                  ),
                ),
              ),
            ),
          ),
    );

    const languagesAndCurrency = VStack(h, { gap: 6 }).children(
      isNarrow
        ? null
        : Heading(h, { level: 2 }).children("Languages & currency"),
      VStack(h, { gap: 0 }).children(
        ...choiceRow(h, model, "language", "Preferred language"),
        ...choiceRow(h, model, "currency", "Preferred currency"),
        ...choiceRow(h, model, "timezone", "Time zone"),
      ),
    );

    const faq = (icon: IconNode, title: string, body: string) =>
      HStack(h, { gap: 3, vAlign: "start" }).children(
        iconBox(h, icon),
        labelAndValue(h, title, body),
      );

    const personalInfo = VStack(h, { gap: 6 }).children(
      isNarrow ? null : Heading(h, { level: 2 }).children("Personal info"),
      VStack(h, { gap: 0 }).children(
        ...textRow(h, model, "legalName", "Legal name"),
        ...textRow(h, model, "preferredName", "Preferred first name"),
        ...textRow(h, model, "email", "Email address"),
        ...textRow(h, model, "phone", "Phone number"),
        ...infoRow(h, {
          label: "Identity verification",
          value: "Verified",
          action: "",
        }),
        ...textRow(h, model, "address", "Residential address"),
        ...textRow(h, model, "mailingAddress", "Mailing address"),
        ...textRow(h, model, "emergencyContact", "Emergency contact"),
      ),
      Card(h, { padding: 4 }).children(
        VStack(h, { gap: 4 }).children(
          faq(
            Lock,
            "Why isn't my info shown here?",
            "We're hiding some account details to protect your identity.",
          ),
          Divider(h, {}),
          faq(
            SquarePen,
            "Which details can be edited?",
            "Contact info and personal details can be edited. If this info was used to verify your identity, you'll need to get verified again the next time you book—or to continue hosting.",
          ),
          Divider(h, {}),
          faq(
            Share2,
            "What info is shared with others?",
            "We only release contact information after a reservation is confirmed.",
          ),
        ),
      ),
    );

    const linkCard = (label: string, action: string) =>
      Card(h, {}).children(
        HStack(h, { hAlign: "between", vAlign: "center" }).children(
          Text(h, { type: "body" }).children(label),
          Link(h, { href: "#" }, action),
        ),
      );

    const privacy = VStack(h, { gap: 6 }).children(
      isNarrow ? null : Heading(h, { level: 2 }).children("Privacy"),
      VStack(h, { gap: 8 }).children(
        VStack(h, { gap: 0 }).children(
          sectionHeading("Messages"),
          VStack(h, { xstyle: styles.row }).children(
            toggle(
              "readReceipts",
              "Show people when I've read their messages.",
            ),
          ),
          HStack(h, {
            hAlign: "between",
            vAlign: "center",
            xstyle: styles.row,
          }).children(
            Text(h, { type: "body", weight: "semibold" }).children(
              "Blocked people",
            ),
            Link(h, { href: "#" }, "View"),
          ),
          Divider(h, {}),
        ),
        VStack(h, { gap: 0 }).children(
          sectionHeading("Listings"),
          VStack(h, { xstyle: styles.row }).children(
            toggle(
              "searchEngines",
              "Include my listing(s) in search engines",
              "Turning this on means search engines, like Google, will display your listing page(s) in search results.",
            ),
          ),
          Divider(h, {}),
        ),
        VStack(h, { gap: 4 }).children(
          sectionHeading("Reviews"),
          Text(h, { type: "supporting", color: "secondary" }).children(
            "Choose what's shared when you write a review. ",
            Link(h, { href: "#", type: "supporting" }, "Learn more"),
          ),
          VStack(h, { gap: 4 }).children(
            toggle(
              "showCity",
              "Show my home city and country",
              "Ex: City and country",
            ),
            toggle(
              "showTripType",
              "Show my trip type",
              "Ex: Stayed with kids or pets",
            ),
            toggle(
              "showStayLength",
              "Show my length of stay",
              "Ex: A few nights, about a week, etc.",
            ),
            toggle(
              "showServices",
              "Show my booked services",
              "Ex: Gourmet brunch or tasting menu",
            ),
          ),
          Divider(h, {}),
        ),
        VStack(h, { gap: 4 }).children(
          sectionHeading("Data privacy"),
          linkCard("Request my personal data", "Request"),
          toggle(
            "aiFeatures",
            "Help improve AI-powered features",
            "When this is on, we use your data to develop and improve AI models.",
          ),
          linkCard("Delete my account", "Delete"),
          Card(h, { variant: "muted" }).children(
            HStack(h, { gap: 4, vAlign: "start" }).children(
              iconBox(h, ShieldCheck),
              VStack(h, { gap: 1 }).children(
                Text(h, { type: "body", weight: "bold" }).children(
                  "Committed to privacy",
                ),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  "We're committed to keeping your data protected. See details in our ",
                  Link(h, { href: "#", type: "supporting" }, "Privacy Policy"),
                  ".",
                ),
              ),
            ),
          ),
        ),
      ),
    );

    const sections: Record<Section, View.Input<typeof Message.Type>> = {
      "Personal information": personalInfo,
      "Login & security": loginAndSecurity,
      Privacy: privacy,
      "Languages & currency": languagesAndCurrency,
    };
    const title = SECTION_TITLES[activeNav];

    const content = LayoutContent(h, {
      role: "main",
      padding: 4,
      xstyle: isNarrow ? undefined : styles.content,
    }).children(
      VStack(h, { gap: 0 }).children(
        isNarrow
          ? Toolbar(h, {
              label: `Back to Account settings — ${title}`,
              gap: 2,
              props: { items: [{ value: "back" }] },
              startContent: (toolbar) => [
                Button(h, {
                  label: "Back to Account settings",
                  variant: "ghost",
                  size: "sm",
                  isIconOnly: true,
                  icon: Icon(h, {
                    icon: ArrowLeft,
                    size: "sm",
                    xstyle: styles.mirror,
                  }),
                  element: toolbar.button({
                    element: h.button.on("click", Message.PressedBack()),
                    value: "back",
                  }),
                }),
                // The phone detail view's title is its level-1 heading: the
                // nav that carries the page title is not shown.
                Heading(h, { level: 2, accessibilityLevel: 1 }).children(title),
              ],
            })
          : null,
        sections[activeNav],
      ),
    );

    return Layout(h, {
      height: "fill",
      xstyle: styles.fillViewport,
      content: isNarrow
        ? content
        : h.div
            .class(stylex.props(styles.middle).className ?? "")
            .children(
              h.div
                .class(stylex.props(styles.panel).className ?? "")
                .children(navList),
              h.div
                .class(
                  stylex.props(...stackItem({ size: "fill" })).className ?? "",
                )
                .children(content),
            ),
    });
  },
});
