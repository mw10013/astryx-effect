// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `settings-dialog` template, ported from Astryx 0.7.35
 * `settings-dialog/page.tsx`: a settings dialog with navigation, search and a
 * phone layout, opened from the page underneath.
 */

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button, buttonWithContent } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { AlertDialog, Dialog, type DialogParts } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Item } from "astryx-effect/Item.ts";
import { Kbd } from "astryx-effect/Kbd.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Token, type TokenColor } from "astryx-effect/Token.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Rec from "effect/Record";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as Combobox from "effect/ui/kit/Combobox";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  AtSign,
  Bell,
  Briefcase,
  CalendarDays,
  ChevronRight as ChevronRightSvg,
  CircleQuestionMark,
  CircleUser,
  Clock,
  Code,
  CreditCard,
  Download,
  Eye,
  FileSearch,
  FileText,
  Fingerprint,
  FlaskConical,
  Folder,
  Globe,
  Hand,
  Keyboard,
  KeyRound,
  Languages,
  Link,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessagesSquare,
  Monitor,
  Moon,
  Package,
  Paintbrush,
  PanelLeft,
  Puzzle,
  ReceiptText,
  Save,
  Search as SearchSvg,
  Settings as SettingsSvg,
  ShieldCheck,
  Signal,
  Smartphone,
  Sparkles,
  SquarePen,
  Sun,
  SwatchBook,
  Tag,
  Trash2,
  Undo2 as Undo2Svg,
  User,
  Users,
  Volume2,
} from "lucide-static";

const ChevronRight = svg(ChevronRightSvg);
const Search = svg(SearchSvg);
const Undo2 = svg(Undo2Svg);

const NARROW_VIEWPORT = "(max-width: 640px)";

const ROW_STACK = "@container settings-panel (max-width: 480px)";

const CONTROL_WIDTH = 192;

const styles = stylex.create({
  shell: { height: "min(800px, calc(100dvh - 2rem))" },
  sideNav: { flexShrink: 0 },
  sideNavSection: { paddingBlock: spacingVars["--spacing-2"] },
  closeAnchor: {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 1,
    height: 0,
  },
  closeBacking: {
    display: "flex",
    backgroundColor: colorVars["--color-background-surface"],
    borderRadius: radiusVars["--radius-element"],
  },
  option: { cursor: "pointer" },
  // Astryx's `rtlStyles.mirror`, which its package does not export alone.
  mirror: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
});

const rowStyles = stylex.create({
  panel: { containerType: "inline-size", containerName: "settings-panel" },
  line: {
    display: "flex",
    flexDirection: { default: "row", [ROW_STACK]: "column" },
    alignItems: { default: "center", [ROW_STACK]: "stretch" },
    gap: {
      default: spacingVars["--spacing-3"],
      [ROW_STACK]: spacingVars["--spacing-2"],
    },
  },
  textColumn: { maxWidth: { default: 420, [ROW_STACK]: "none" } },
  control: { flexShrink: 0 },
});

const previewStyles = stylex.create({
  bar: {
    height: 4,
    width: "50%",
    borderRadius: 999,
    backgroundColor: colorVars["--color-border-emphasized"],
  },
  barWide: { width: "66%" },
  clip: { overflow: "hidden", borderRadius: radiusVars["--radius-element"] },
  mutedSurface: { backgroundColor: colorVars["--color-background-muted"] },
  contentSurface: { backgroundColor: colorVars["--color-background-surface"] },
  inert: { pointerEvents: "none" },
});

// Astryx's color tokens are `light-dark()` pairs, so they follow the
// `color-scheme` of the element that uses them.
const schemeStyles = stylex.create({
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
});

const TEXT_SETTINGS = {
  displayName: Schema.String,
  jobTitle: Schema.String,
  billingEmail: Schema.String,
  webhookUrl: Schema.String,
};
const CHOICE_SETTINGS = {
  pronouns: Schema.String,
  presence: Schema.String,
  theme: Schema.String,
  accent: Schema.String,
  font: Schema.String,
  density: Schema.String,
  quietHours: Schema.String,
  language: Schema.String,
  region: Schema.String,
  timezone: Schema.String,
  weekStart: Schema.String,
};
const TOGGLE_SETTINGS = {
  showLocalTime: Schema.Boolean,
  twoFactor: Schema.Boolean,
  emailInvoices: Schema.Boolean,
  reduceMotion: Schema.Boolean,
  emailMentions: Schema.Boolean,
  emailComments: Schema.Boolean,
  weeklyDigest: Schema.Boolean,
  desktopAlerts: Schema.Boolean,
  notificationSounds: Schema.Boolean,
  discoverable: Schema.Boolean,
  readReceipts: Schema.Boolean,
  activityStatus: Schema.Boolean,
  personalization: Schema.Boolean,
  apiAccess: Schema.Boolean,
  earlyAccess: Schema.Boolean,
  verboseLogging: Schema.Boolean,
};

const Settings = Schema.Struct({
  ...TEXT_SETTINGS,
  ...CHOICE_SETTINGS,
  ...TOGGLE_SETTINGS,
});

const TextSetting = Schema.Literals(Struct.keys(TEXT_SETTINGS));
type TextSetting = typeof TextSetting.Type;
const ChoiceSetting = Schema.Literals(Struct.keys(CHOICE_SETTINGS));
type ChoiceSetting = typeof ChoiceSetting.Type;
const ToggleSetting = Schema.Literals(Struct.keys(TOGGLE_SETTINGS));
type ToggleSetting = typeof ToggleSetting.Type;

const INITIAL_SETTINGS: typeof Settings.Type = {
  displayName: "Alex Johnson",
  jobTitle: "Product designer",
  pronouns: "they",
  showLocalTime: true,
  presence: "available",
  twoFactor: true,
  billingEmail: "billing@example.com",
  emailInvoices: true,
  theme: "system",
  accent: "blue",
  font: "system",
  density: "comfortable",
  reduceMotion: false,
  emailMentions: true,
  emailComments: false,
  weeklyDigest: true,
  desktopAlerts: true,
  notificationSounds: false,
  quietHours: "none",
  language: "en-US",
  region: "US",
  timezone: "PT",
  weekStart: "sun",
  discoverable: true,
  readReceipts: true,
  activityStatus: false,
  personalization: true,
  apiAccess: false,
  webhookUrl: "",
  earlyAccess: false,
  verboseLogging: false,
};

interface Option {
  readonly value: string;
  readonly label: string;
}

const THEMES = [
  { value: "light", label: "Light", icon: svg(Sun), schemes: ["light"] },
  { value: "dark", label: "Dark", icon: svg(Moon), schemes: ["dark"] },
  {
    value: "system",
    label: "System",
    icon: svg(Monitor),
    schemes: ["light", "dark"],
  },
] as const;

const FONTS = [
  {
    value: "system",
    label: "System",
    stack: undefined,
  },
  {
    value: "serif",
    label: "Serif",
    stack: 'Georgia, "Times New Roman", serif',
  },
  {
    value: "mono",
    label: "Monospace",
    stack: typographyVars["--font-family-code"],
  },
];

type Control =
  | {
      readonly kind: "switch";
      readonly setting: ToggleSetting;
      readonly label?: string;
    }
  | {
      readonly kind: "text";
      readonly setting: TextSetting;
      readonly type?: "email";
      readonly placeholder?: string;
      readonly needs?: ToggleSetting;
    }
  | {
      readonly kind: "selector" | "segments";
      readonly setting: ChoiceSetting;
      readonly options: readonly Option[];
    }
  | {
      readonly kind: "button";
      readonly label: string;
      readonly variant: "primary" | "secondary" | "ghost";
      readonly demo: string;
    }
  | { readonly kind: "deleteAccount" };

interface Row {
  readonly title: string;
  readonly icon: Glyph;
  readonly description?: string;
  readonly chip?: { readonly label: string; readonly color?: TokenColor };
  readonly control?: Control;
  readonly detail?: "themes" | "font";
}

interface SettingsCard {
  readonly title?: string;
  readonly rows: readonly Row[];
}

const PanelId = Schema.Literals([
  "profile",
  "security",
  "billing",
  "appearance",
  "notifications",
  "shortcuts",
  "language",
  "privacy",
  "integrations",
  "developer",
]);
type PanelId = typeof PanelId.Type;

const PanelTabs = makeTabList({ value: PanelId });

const PANEL_GROUPS: readonly {
  readonly label: string;
  readonly panels: readonly PanelId[];
}[] = [
  { label: "Account", panels: ["profile", "security", "billing"] },
  {
    label: "Workspace",
    panels: ["appearance", "notifications", "shortcuts", "language"],
  },
  { label: "Advanced", panels: ["privacy", "integrations", "developer"] },
];

interface Panel {
  readonly label: string;
  readonly description: string;
  readonly icon: Glyph;
  readonly body: readonly SettingsCard[] | "shortcuts";
}

const PANELS: Readonly<Record<PanelId, Panel>> = {
  profile: {
    label: "Profile",
    description: "How you appear to everyone else in the workspace.",
    icon: svg(CircleUser),
    body: [
      {
        title: "Identity",
        rows: [
          {
            title: "Display name",
            icon: svg(User),
            description: "Shown on your posts, comments, and mentions.",
            control: { kind: "text", setting: "displayName" },
          },
          {
            title: "Job title",
            icon: svg(Briefcase),
            description: "Appears under your name on your profile card.",
            control: { kind: "text", setting: "jobTitle" },
          },
          {
            title: "Pronouns",
            icon: svg(Tag),
            control: {
              kind: "selector",
              setting: "pronouns",
              options: [
                { value: "none", label: "Not specified" },
                { value: "they", label: "they/them" },
                { value: "she", label: "she/her" },
                { value: "he", label: "he/him" },
              ],
            },
          },
        ],
      },
      {
        title: "Availability",
        rows: [
          {
            title: "Show my local time",
            icon: svg(Clock),
            description: "Helps people across time zones pick a sane hour.",
            control: { kind: "switch", setting: "showLocalTime" },
          },
          {
            title: "Presence",
            icon: svg(Signal),
            control: {
              kind: "selector",
              setting: "presence",
              options: [
                { value: "available", label: "Available" },
                { value: "busy", label: "Busy" },
                { value: "away", label: "Away" },
              ],
            },
          },
        ],
      },
    ],
  },
  security: {
    label: "Login & security",
    description: "Sign-in methods and the devices signed in right now.",
    icon: svg(Lock),
    body: [
      {
        title: "Sign-in",
        rows: [
          {
            title: "Password",
            icon: svg(KeyRound),
            description: "Last changed 4 months ago.",
            control: {
              kind: "button",
              label: "Change",
              variant: "secondary",
              demo: "changing the password would start here",
            },
          },
          {
            title: "Two-factor authentication",
            icon: svg(ShieldCheck),
            description:
              "Ask for a code from your authenticator app at sign-in.",
            chip: { label: "Recommended", color: "green" },
            control: { kind: "switch", setting: "twoFactor" },
          },
          {
            title: "Passkeys",
            icon: svg(Fingerprint),
            description: "No passkeys yet.",
            control: {
              kind: "button",
              label: "Add passkey",
              variant: "secondary",
              demo: "adding a passkey would start here",
            },
          },
        ],
      },
      {
        title: "Active sessions",
        rows: [
          {
            title: "MacBook Pro · Chrome",
            icon: svg(Monitor),
            description: "San Francisco, California · Active now",
            chip: { label: "This device" },
          },
          {
            title: "iPhone 15 · Safari",
            icon: svg(Smartphone),
            description: "San Francisco, California · 2 hours ago",
            control: {
              kind: "button",
              label: "Sign out",
              variant: "ghost",
              demo: "iPhone 15 · Safari would be signed out here",
            },
          },
          {
            title: "Windows · Edge",
            icon: svg(Monitor),
            description: "Austin, Texas · March 30 at 19:31",
            control: {
              kind: "button",
              label: "Sign out",
              variant: "ghost",
              demo: "Windows · Edge would be signed out here",
            },
          },
        ],
      },
    ],
  },
  billing: {
    label: "Billing",
    description: "Your plan, seats, and where invoices are sent.",
    icon: svg(CreditCard),
    body: [
      {
        title: "Plan",
        rows: [
          {
            title: "Current plan",
            icon: svg(Package),
            description: "$12 per seat, per month. Renews on April 1.",
            chip: { label: "Team", color: "blue" },
            control: {
              kind: "button",
              label: "Upgrade",
              variant: "primary",
              demo: "the plan upgrade would start here",
            },
          },
          {
            title: "Seats",
            icon: svg(Users),
            description: "18 of 25 seats in use.",
            control: {
              kind: "button",
              label: "Manage seats",
              variant: "secondary",
              demo: "seat management would open here",
            },
          },
        ],
      },
      {
        title: "Invoices",
        rows: [
          {
            title: "Billing email",
            icon: svg(Mail),
            description: "Where receipts and payment failures are sent.",
            control: { kind: "text", setting: "billingEmail", type: "email" },
          },
          {
            title: "Email invoices",
            icon: svg(ReceiptText),
            description: "Send a PDF copy every time we charge the card.",
            control: { kind: "switch", setting: "emailInvoices" },
          },
          {
            title: "Payment method",
            icon: svg(CreditCard),
            description: "Visa ending 4242 · Expires 09/28",
            control: {
              kind: "button",
              label: "Update",
              variant: "secondary",
              demo: "updating the payment method would start here",
            },
          },
        ],
      },
    ],
  },
  appearance: {
    label: "Appearance",
    description: "Theme and density for this browser.",
    icon: svg(Paintbrush),
    body: [
      {
        rows: [
          {
            title: "Color theme",
            icon: svg(Paintbrush),
            description: "Applies to this browser only.",
            detail: "themes",
          },
          {
            title: "Accent color",
            icon: svg(SwatchBook),
            description: "Used for links, selection, and primary buttons.",
            control: {
              kind: "selector",
              setting: "accent",
              options: [
                { value: "blue", label: "Blue" },
                { value: "teal", label: "Teal" },
                { value: "purple", label: "Purple" },
                { value: "orange", label: "Orange" },
              ],
            },
          },
        ],
      },
      {
        title: "Typography",
        rows: [
          {
            title: "Interface font",
            icon: svg(FileText),
            description: "Menus, labels, and message text.",
            control: { kind: "selector", setting: "font", options: FONTS },
            detail: "font",
          },
        ],
      },
      {
        title: "Layout",
        rows: [
          {
            title: "Interface density",
            icon: svg(Menu),
            description: "How much breathing room rows and lists get.",
            control: {
              kind: "segments",
              setting: "density",
              options: [
                { value: "comfortable", label: "Comfortable" },
                { value: "compact", label: "Compact" },
              ],
            },
          },
          {
            title: "Reduce motion",
            icon: svg(Hand),
            description: "Skip transitions and animated transforms.",
            control: { kind: "switch", setting: "reduceMotion" },
          },
        ],
      },
    ],
  },
  notifications: {
    label: "Notifications",
    description: "What reaches you, and where it arrives.",
    icon: svg(Bell),
    body: [
      {
        title: "Email",
        rows: [
          {
            title: "Mentions",
            icon: svg(AtSign),
            description: "Someone types your name.",
            control: {
              kind: "switch",
              setting: "emailMentions",
              label: "Email me about mentions",
            },
          },
          {
            title: "Comments",
            icon: svg(MessagesSquare),
            description: "Replies on threads you are part of.",
            control: {
              kind: "switch",
              setting: "emailComments",
              label: "Email me about comments",
            },
          },
          {
            title: "Weekly digest",
            icon: svg(Mail),
            description: "One summary every Monday morning.",
            control: {
              kind: "switch",
              setting: "weeklyDigest",
              label: "Send the weekly digest",
            },
          },
        ],
      },
      {
        title: "Desktop",
        rows: [
          {
            title: "Desktop notifications",
            icon: svg(Monitor),
            description: "Requires permission from your browser.",
            control: { kind: "switch", setting: "desktopAlerts" },
          },
          {
            title: "Play a sound",
            icon: svg(Volume2),
            control: { kind: "switch", setting: "notificationSounds" },
          },
          {
            title: "Quiet hours",
            icon: svg(Clock),
            description: "Hold notifications and deliver them in the morning.",
            control: {
              kind: "selector",
              setting: "quietHours",
              options: [
                { value: "none", label: "Off" },
                { value: "evening", label: "18:00 – 09:00" },
                { value: "night", label: "22:00 – 07:00" },
              ],
            },
          },
        ],
      },
    ],
  },
  shortcuts: {
    label: "Keyboard shortcuts",
    description: "Rebind or switch off any shortcut on this surface.",
    icon: svg(Keyboard),
    body: "shortcuts",
  },
  language: {
    label: "Language & region",
    description: "Language, formats, and time zone.",
    icon: svg(Globe),
    body: [
      {
        title: "Language & region",
        rows: [
          {
            title: "Language",
            icon: svg(Languages),
            description: "Used across menus, buttons, and email.",
            control: {
              kind: "selector",
              setting: "language",
              options: [
                { value: "en-US", label: "English (US)" },
                { value: "en-GB", label: "English (UK)" },
                { value: "fr", label: "Français" },
                { value: "de", label: "Deutsch" },
                { value: "ja", label: "日本語" },
              ],
            },
          },
          {
            title: "Region format",
            icon: svg(MapPin),
            description: "Dates, numbers, and currency.",
            control: {
              kind: "selector",
              setting: "region",
              options: [
                { value: "US", label: "United States" },
                { value: "GB", label: "United Kingdom" },
                { value: "DE", label: "Germany" },
                { value: "JP", label: "Japan" },
              ],
            },
          },
          {
            title: "Time zone",
            icon: svg(Globe),
            description: "Used for scheduling and every timestamp you see.",
            control: {
              kind: "selector",
              setting: "timezone",
              options: [
                { value: "PT", label: "Pacific (GMT-08:00)" },
                { value: "MT", label: "Mountain (GMT-07:00)" },
                { value: "CT", label: "Central (GMT-06:00)" },
                { value: "ET", label: "Eastern (GMT-05:00)" },
                { value: "UTC", label: "UTC (GMT+00:00)" },
              ],
            },
          },
          {
            title: "Start the week on",
            icon: svg(CalendarDays),
            control: {
              kind: "segments",
              setting: "weekStart",
              options: [
                { value: "sun", label: "Sunday" },
                { value: "mon", label: "Monday" },
              ],
            },
          },
        ],
      },
    ],
  },
  privacy: {
    label: "Privacy",
    description: "What you share, and what we keep.",
    icon: svg(ShieldCheck),
    body: [
      {
        title: "Visibility",
        rows: [
          {
            title: "Discoverable by email",
            icon: Search,
            description:
              "Let people find your profile by searching your address.",
            control: { kind: "switch", setting: "discoverable" },
          },
          {
            title: "Read receipts",
            icon: svg(Eye),
            description: "Show people when you have read their message.",
            control: { kind: "switch", setting: "readReceipts" },
          },
          {
            title: "Activity status",
            icon: svg(Signal),
            description: "Show a green dot while you are online.",
            control: { kind: "switch", setting: "activityStatus" },
          },
        ],
      },
      {
        title: "Your data",
        rows: [
          {
            title: "Personalized suggestions",
            icon: svg(Sparkles),
            description: "Use your activity to rank what you see first.",
            control: { kind: "switch", setting: "personalization" },
          },
          {
            title: "Export my data",
            icon: svg(Download),
            description: "We will email a download link within 24 hours.",
            control: {
              kind: "button",
              label: "Request export",
              variant: "secondary",
              demo: "a data export request would be sent here",
            },
          },
          {
            title: "Delete my account",
            icon: svg(Trash2),
            description: "Permanent, and it takes the workspace with it.",
            control: { kind: "deleteAccount" },
          },
        ],
      },
    ],
  },
  integrations: {
    label: "Connected apps",
    description: "Services with access to this workspace.",
    icon: svg(Puzzle),
    body: [
      {
        title: "Connected apps",
        rows: [
          {
            title: "Calendar",
            icon: svg(CalendarDays),
            description: "Connected as alex@example.com",
            control: {
              kind: "button",
              label: "Disconnect",
              variant: "ghost",
              demo: "Calendar would be disconnected here",
            },
          },
          {
            title: "File storage",
            icon: svg(Folder),
            description: "Attach files straight from your drive.",
            control: {
              kind: "button",
              label: "Connect",
              variant: "secondary",
              demo: "File storage would be connected here",
            },
          },
          {
            title: "Chat",
            icon: svg(MessagesSquare),
            description: "Post updates to a channel when work ships.",
            control: {
              kind: "button",
              label: "Connect",
              variant: "secondary",
              demo: "Chat would be connected here",
            },
          },
        ],
      },
    ],
  },
  developer: {
    label: "Developer",
    description: "API access and pre-release features.",
    icon: svg(Code),
    body: [
      {
        title: "API",
        rows: [
          {
            title: "API access",
            icon: svg(Code),
            description: "Issue tokens that act on your behalf.",
            control: { kind: "switch", setting: "apiAccess" },
          },
          {
            title: "Webhook URL",
            icon: svg(Link),
            description: "We POST an event here whenever something changes.",
            control: {
              kind: "text",
              setting: "webhookUrl",
              placeholder: "https://example.com/hooks",
              needs: "apiAccess",
            },
          },
        ],
      },
      {
        title: "Pre-release",
        rows: [
          {
            title: "Early access features",
            icon: svg(FlaskConical),
            description: "Unfinished work, turned on for your account only.",
            chip: { label: "Beta", color: "purple" },
            control: { kind: "switch", setting: "earlyAccess" },
          },
          {
            title: "Verbose logging",
            icon: svg(FileSearch),
            description: "Write a detailed trace to the browser console.",
            control: { kind: "switch", setting: "verboseLogging" },
          },
        ],
      },
    ],
  },
};

const SEARCHABLE_SETTINGS: readonly {
  readonly title: string;
  readonly description: string;
  readonly panel: PanelId;
  readonly icon: Glyph;
}[] = [
  {
    title: "Display name",
    description: "The name shown on your posts and comments",
    panel: "profile",
    icon: svg(CircleUser),
  },
  {
    title: "Two-factor authentication",
    description: "Require a second step when signing in",
    panel: "security",
    icon: svg(KeyRound),
  },
  {
    title: "Active sessions",
    description: "Devices currently signed in to this account",
    panel: "security",
    icon: svg(Monitor),
  },
  {
    title: "Plan",
    description: "Your current subscription and seat count",
    panel: "billing",
    icon: svg(CreditCard),
  },
  {
    title: "Color theme",
    description: "Light, dark, or follow the system",
    panel: "appearance",
    icon: svg(Paintbrush),
  },
  {
    title: "Interface density",
    description: "How much breathing room rows and lists get",
    panel: "appearance",
    icon: svg(Paintbrush),
  },
  {
    title: "Email notifications",
    description: "Mentions, comments, and the weekly digest",
    panel: "notifications",
    icon: svg(Mail),
  },
  {
    title: "Quiet hours",
    description: "Hold desktop notifications until the morning",
    panel: "notifications",
    icon: svg(Clock),
  },
  {
    title: "Keyboard shortcuts",
    description: "Rebind a shortcut, or switch one off",
    panel: "shortcuts",
    icon: svg(Keyboard),
  },
  {
    title: "Time zone",
    description: "Used for scheduling and timestamps",
    panel: "language",
    icon: svg(Globe),
  },
  {
    title: "Read receipts",
    description: "Let people see when you have read a message",
    panel: "privacy",
    icon: svg(ShieldCheck),
  },
  {
    title: "Export my data",
    description: "Download everything this account holds",
    panel: "privacy",
    icon: svg(Download),
  },
  {
    title: "Connected apps",
    description: "Calendar, storage, and chat integrations",
    panel: "integrations",
    icon: svg(Puzzle),
  },
  {
    title: "API access",
    description: "Personal access tokens and webhooks",
    panel: "developer",
    icon: svg(Code),
  },
];

const searchSettings = (query: string) => {
  const text = query.trim().toLowerCase();
  return text === ""
    ? []
    : SEARCHABLE_SETTINGS.filter(({ title, description, panel }) =>
        [title, description, PANELS[panel].label].some((words) =>
          words.toLowerCase().includes(text),
        ),
      );
};

const ShortcutId = Schema.Literals([
  "search",
  "new",
  "save",
  "settings",
  "sidebar",
  "help",
]);
type ShortcutId = typeof ShortcutId.Type;

const SHORTCUTS: Readonly<
  Record<
    ShortcutId,
    { readonly label: string; readonly icon: Glyph; readonly keys: string }
  >
> = {
  search: { label: "Search everything", icon: Search, keys: "mod+k" },
  new: { label: "New item", icon: svg(SquarePen), keys: "mod+n" },
  save: { label: "Save", icon: svg(Save), keys: "mod+s" },
  settings: { label: "Open settings", icon: svg(SettingsSvg), keys: "mod+," },
  sidebar: {
    label: "Toggle the sidebar",
    icon: svg(PanelLeft),
    keys: "mod+shift+b",
  },
  help: {
    label: "Shortcut cheat sheet",
    icon: svg(CircleQuestionMark),
    keys: "shift+?",
  },
};

const KBD_KEY_NAMES: Readonly<Record<string, string>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  "+": "plus",
  " ": "space",
};

const keysOf = (event: Html.KeyPayload) =>
  [
    (event.meta || event.ctrl) && "mod",
    event.shift && "shift",
    event.alt && "alt",
    KBD_KEY_NAMES[event.key] ?? event.key.toLowerCase(),
  ]
    .filter((part) => part !== false)
    .join("+");

const spokenKeys = (keys: string) =>
  keys
    .split("+")
    .map((key) => key.charAt(0).toUpperCase() + key.slice(1))
    .join(" + ");

const SettingsDialogMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  RequestedOpen: {},
  RequestedClose: {},
  SelectedPanel: { panel: PanelId },
  ChangedQuery: { query: Schema.String },
  ChangedText: { setting: TextSetting, value: Schema.String },
  PickedChoice: { setting: ChoiceSetting, value: Schema.String },
  Toggled: { setting: ToggleSetting, checked: Schema.Boolean },
  PressedDemo: { body: Schema.String },
  PressedChord: { id: ShortcutId },
  RecordedChord: { id: ShortcutId, keys: Schema.String },
  CancelledRecording: { id: ShortcutId },
  BlurredRecorder: {},
  ToggledShortcut: { id: ShortcutId, checked: Schema.Boolean },
  PressedReset: { id: ShortcutId },
  PressedResetAll: {},
  PressedDelete: {},
  RequestedConfirmClose: {},
  PressedConfirmDelete: {},
});
const Message = SettingsDialogMessage;
type Message = typeof Message.Type;

const Model = Schema.Struct({
  isNarrow: Schema.Boolean,
  open: Schema.Boolean,
  activePanel: PanelId,
  query: Schema.String,
  settings: Settings,
  // By shortcut: its other keys, or null while it is switched off.
  overrides: Schema.Record(Schema.String, Schema.NullOr(Schema.String)),
  recording: Schema.NullOr(ShortcutId),
  confirmingDelete: Schema.Boolean,
});
type Model = typeof Model.Type;

type H = Html.H<Message>;

const ChordButton = Html.ref("ChordButton", "button");
const Recorder = Html.ref("Recorder", "input");
const focusChord = (id: ShortcutId) =>
  HtmlCommand.focus(ChordButton.at(id), () => Component.noop);

const settingsCard = (
  h: H,
  title: string | undefined,
  rows: readonly View.Input<Message>[],
) =>
  VStack(h, { gap: 1.5 }).children(
    title !== undefined &&
      Text(h, {
        type: "supporting",
        weight: "semibold",
        color: "secondary",
      }).children(title),
    Card(h, { padding: 0, width: "100%", variant: "muted" }).children(
      VStack(h, { as: "ul", gap: 0 })
        .attr("role", "list")
        .children(
          rows.map((row, index) =>
            VStack(h, { as: "li", gap: 0 }).children(
              index > 0 && Divider(h, { variant: "subtle" }),
              row,
            ),
          ),
        ),
    ),
  );

const settingsRow = (
  h: H,
  { title, icon, description, chip }: Omit<Row, "control" | "detail">,
  control?: View.Input<Message>,
  detail?: View.Input<Message>,
) => {
  const name = Text(h, { type: "label" }).children(title);
  return VStack(h, { padding: 4, gap: 2 }).children(
    Stack(h, { xstyle: rowStyles.line }).children(
      HStack(h, {
        gap: 2,
        align: "start",
        xstyle: stackItem({ size: "fill" }),
      }).children(
        VStack(h, { paddingBlockStart: 0.5 }).children(
          Icon(h, { icon, size: "sm", color: "secondary" }),
        ),
        VStack(h, { gap: 0.5, xstyle: rowStyles.textColumn }).children(
          chip === undefined
            ? name
            : HStack(h, { gap: 1.5, align: "center" }).children(
                name,
                Token(h, { ...chip, size: "sm" }),
              ),
          description !== undefined &&
            Text(h, { type: "supporting", color: "secondary" }).children(
              description,
            ),
        ),
      ),
      control !== undefined &&
        VStack(h, { xstyle: rowStyles.control }).children(control),
    ),
    detail,
  );
};

const controlOf = (h: H, model: Model, title: string, control: Control) => {
  const { settings } = model;
  switch (control.kind) {
    case "switch": {
      const { setting, label } = control;
      return Switch(h, {
        key: setting,
        label: label ?? title,
        isLabelHidden: true,
        props: { checked: settings[setting] },
        onToggle: ({ checked }) => Message.Toggled({ setting, checked }),
      });
    }
    case "text": {
      const { setting, type, placeholder, needs } = control;
      return TextInput(h, {
        key: setting,
        label: title,
        isLabelHidden: true,
        size: "sm",
        width: CONTROL_WIDTH,
        type,
        placeholder,
        props: {
          value: settings[setting],
          disabled: needs !== undefined && !settings[needs],
        },
        onUpdate: ({ value }) => Message.ChangedText({ setting, value }),
      });
    }
    case "selector": {
      const { setting, options } = control;
      return Selector(h, {
        key: setting,
        label: title,
        isLabelHidden: true,
        size: "sm",
        width: CONTROL_WIDTH,
        props: {
          items: options.map(({ value, label }) => ({ value, label })),
          value: settings[setting],
        },
        onEmit: {
          Picked: ({ value }) =>
            typeof value === "string"
              ? Message.PickedChoice({ setting, value })
              : undefined,
        },
      });
    }
    case "segments": {
      const { setting, options } = control;
      return SegmentedControl(
        h,
        {
          key: setting,
          label: title,
          size: "sm",
          props: { value: settings[setting] },
          onEmit: {
            Picked: ({ value }) => Message.PickedChoice({ setting, value }),
          },
        },
        options,
      );
    }
    case "button": {
      return Button(h, {
        label: control.label,
        variant: control.variant,
        size: "sm",
        onPress: Message.PressedDemo({ body: `Demo: ${control.demo}` }),
      });
    }
    case "deleteAccount": {
      return Button(h, {
        label: "Delete",
        variant: "destructive",
        size: "sm",
        element: KitDialog.DialogTrigger(h, {
          props: { open: model.confirmingDelete, popupId: "delete-account" },
          onPress: Message.PressedDelete(),
        }),
      });
    }
  }
};

const bar = (h: H, isWide = false) =>
  VStack(h, {
    xstyle: [previewStyles.bar, isWide && previewStyles.barWide],
  });

const themePreview = (h: H, scheme: "light" | "dark") =>
  VStack(h, {
    padding: 2,
    gap: 1.5,
    height: "100%",
    xstyle: [
      stackItem({ size: "fill" }),
      schemeStyles[scheme],
      previewStyles.mutedSurface,
    ],
  }).children(
    VStack(h, { gap: 1, align: "center" }).children(bar(h, true), bar(h)),
    VStack(h, {
      padding: 2,
      gap: 1,
      justify: "center",
      xstyle: [stackItem({ size: "fill" }), previewStyles.contentSurface],
    }).children(bar(h), bar(h), bar(h)),
  );

const themeCards = (h: H, theme: string) =>
  Grid(h, { columns: { minWidth: 96, max: 3 }, gap: 2, maxWidth: 480 })
    // Astryx's cards are checkboxes, which a `radiogroup` can't hold.
    .attrs({ role: "group", "aria-label": "Color theme" })
    .children(
      THEMES.map(({ value, label, icon, schemes }) => {
        const isSelected = value === theme;
        return SelectableCard(
          h,
          {
            key: value,
            label,
            padding: 2,
            props: { checked: isSelected },
            onEmit: {
              Toggled: () => Message.PickedChoice({ setting: "theme", value }),
            },
          },
          VStack(h, { gap: 1.5 }).children(
            AspectRatio(
              h,
              { ratio: 3 / 2, xstyle: previewStyles.inert },
              HStack(h, {
                gap: 0,
                height: "100%",
                xstyle: previewStyles.clip,
              })
                .attr("aria-hidden", "true")
                .children(schemes.map((scheme) => themePreview(h, scheme))),
            ),
            HStack(h, { gap: 1, align: "center", justify: "center" }).children(
              Icon(h, { icon, size: "sm", color: "secondary" }),
              Text(h, {
                type: "supporting",
                weight: isSelected ? "semibold" : undefined,
              }).children(label),
            ),
          ),
        );
      }),
    );

const fontPreview = (h: H, font: string) =>
  Card(h, { padding: 3, width: "100%" })
    // `Text` reads the token, so a `font-family` would not reach it.
    .style({
      "--font-family-body": FONTS.find(({ value }) => value === font)?.stack,
    })
    .children(
      VStack(h, { gap: 1 }).children(
        Text(h, { type: "label" }).children("Weekly digest"),
        Text(h, { type: "supporting", color: "secondary" }).children(
          "Eight threads moved while you were away, and three are waiting on you.",
        ),
      ),
    );

/**
 * Captures the next keys pressed, in place of typing them.
 */
const shortcutRecorder = (h: H, id: ShortcutId) =>
  TextInput(h, {
    key: "recorder",
    label: "Type a shortcut",
    isLabelHidden: true,
    placeholder: "Type it",
    size: "sm",
    width: 96,
    props: { value: "" },
    element: h.input
      .ref(Recorder)
      .on(
        "keydown",
        (event) => {
          if (event.key === "Escape") return Message.CancelledRecording({ id });
          return ["Control", "Meta", "Alt", "Shift"].includes(event.key)
            ? undefined
            : Message.RecordedChord({ id, keys: keysOf(event) });
        },
        { preventDefault: "always" },
      )
      .on("focusout", Message.BlurredRecorder()),
  });

const shortcutRow = (h: H, model: Model, id: ShortcutId) => {
  const { label, icon, keys: defaultKeys } = SHORTCUTS[id];
  const override = model.overrides[id];
  const keys = override === undefined ? defaultKeys : override;
  const isEnabled = keys !== null;
  return settingsRow(
    h,
    { title: label, icon },
    HStack(h, { gap: 2, align: "center" }).children(
      typeof override === "string" &&
        IconButton(h, {
          label: `Reset ${label} to its default`,
          icon: Icon(h, { icon: Undo2, size: "sm", xstyle: styles.mirror }),
          variant: "ghost",
          size: "sm",
          onPress: Message.PressedReset({ id }),
        }).key("reset"),
      model.recording === id
        ? shortcutRecorder(h, id)
        : Tooltip(h, {
            key: `chord-${id}`,
            content: isEnabled
              ? "Click to change"
              : "Switch it on to rebind it",
            view: (tooltip) =>
              buttonWithContent(
                h,
                {
                  label: isEnabled ? spokenKeys(keys) : "No shortcut",
                  variant: "ghost",
                  size: "sm",
                  tooltip: tooltip.trigger,
                  props: { disabled: !isEnabled, focusableWhenDisabled: true },
                  onPress: Message.PressedChord({ id }),
                },
                isEnabled ? Kbd(h, { key: id, keys }) : undefined,
              ).ref(ChordButton.at(id)),
          }),
      Tooltip(h, {
        key: `switch-${id}`,
        content: isEnabled ? "Disable" : "Enable",
        view: (tooltip) =>
          Switch(h, {
            key: id,
            size: "sm",
            label: `${label} shortcut`,
            isLabelHidden: true,
            tooltip: tooltip.trigger,
            props: { checked: isEnabled },
            onToggle: ({ checked }) => Message.ToggledShortcut({ id, checked }),
          }),
      }),
    ),
  );
};

const shortcutsCard = (h: H, model: Model) =>
  settingsCard(h, "Shortcuts", [
    ...ShortcutId.literals.map((id) => shortcutRow(h, model, id)),
    ...(Rec.isEmptyRecord(model.overrides)
      ? []
      : [
          HStack(h, { padding: 4 }).children(
            Button(h, {
              label: "Reset all to defaults",
              variant: "ghost",
              size: "sm",
              icon: Icon(h, { icon: Undo2, size: "sm", xstyle: styles.mirror }),
              onPress: Message.PressedResetAll(),
            }),
          ),
        ]),
  ]);

const detailOf = (h: H, model: Model, detail: Row["detail"]) => {
  switch (detail) {
    case "themes": {
      return themeCards(h, model.settings.theme);
    }
    case "font": {
      return fontPreview(h, model.settings.font);
    }
    case undefined: {
      return undefined;
    }
  }
};

const panelBody = (h: H, model: Model) => {
  const { body } = PANELS[model.activePanel];
  return body === "shortcuts"
    ? shortcutsCard(h, model)
    : VStack(h, { gap: 5 }).children(
        body.map(({ title, rows }) =>
          settingsCard(
            h,
            title,
            rows.map((row) =>
              settingsRow(
                h,
                row,
                row.control && controlOf(h, model, row.title, row.control),
                detailOf(h, model, row.detail),
              ),
            ),
          ),
        ),
      );
};

const panelHeading = (h: H, { activePanel }: Model) => {
  const { label, description } = PANELS[activePanel];
  return VStack(h, { gap: 0.5 }).children(
    Heading(h, { level: 2, accessibilityLevel: 3 }).children(label),
    Text(h, { type: "supporting", color: "secondary" }).children(description),
  );
};

type SearchParts = Parameters<
  NonNullable<Parameters<typeof Combobox.Combobox<Message>>[1]["view"]>
>[0];

const isSearching = (model: Model) => model.query.trim() !== "";

const searchInput = (h: H, model: Model, search: SearchParts) => {
  const input = search.input(h.input);
  return TextInput(h, {
    key: "search",
    label: "Search settings",
    isLabelHidden: true,
    placeholder: "Search settings",
    size: "sm",
    width: "100%",
    startIcon: Search,
    hasClear: true,
    props: { value: model.query },
    // The kit's inline list counts as always shown; here an empty search
    // shows the navigation in its place.
    element: isSearching(model)
      ? input
      : input.attr("aria-expanded", "false").attr("aria-controls", undefined),
    clearElement: search.clear({ element: h.button, keepMounted: true }),
  });
};

const searchResults = (h: H, model: Model, search: SearchParts) =>
  VStack(h, { gap: 0, isScrollable: true }).children(
    search
      .list(VStack(h, { gap: 0 }))
      .attr("aria-label", "Search results")
      .children(
        searchSettings(model.query).map(({ title, description, panel, icon }) =>
          search.item({
            element: Item(h, {
              label: title,
              description: `${PANELS[panel].label} · ${description}`,
              startContent: Icon(h, { icon, size: "sm", color: "secondary" }),
              endContent: Icon(h, {
                icon: ChevronRight,
                size: "sm",
                color: "secondary",
                xstyle: styles.mirror,
              }),
              isSelected: search.highlighted === title,
              xstyle: styles.option,
            }),
            value: title,
          }),
        ),
      ),
    search
      .empty(VStack(h, { gap: 0.5, padding: search.listEmpty ? 2 : 0 }))
      .children(
        Text(h, { type: "label" }).children("No settings found"),
        Text(h, { type: "supporting", color: "secondary" }).children(
          "Try theme, notifications, or sessions.",
        ),
      ),
  );

interface ShellParts {
  readonly title: View.Input<Message>;
  readonly close: View.Input<Message>;
}

const wideShell = (
  h: H,
  model: Model,
  { title, close }: ShellParts,
  search: SearchParts,
) =>
  Layout(h, {
    start: SideNav(h, {
      xstyle: styles.sideNav,
      header: HStack(h, {
        gap: 2,
        align: "center",
        paddingInline: 2,
        minHeight: 32,
      }).children(title),
      topContent: searchInput(h, model, search),
      children: isSearching(model)
        ? searchResults(h, model, search)
        : PANEL_GROUPS.map(({ label, panels }) =>
            SideNavSection(h, {
              title: label,
              xstyle: styles.sideNavSection,
              children: panels.map((panel) =>
                SideNavItem(h, {
                  label: PANELS[panel].label,
                  icon: PANELS[panel].icon,
                  isSelected: panel === model.activePanel,
                }).on("click", Message.SelectedPanel({ panel })),
              ),
            }),
          ),
    }).attr("aria-label", "Settings sections"),
    content: LayoutContent(h, { isScrollable: true, padding: 4 })
      .key(model.activePanel)
      .children(
        HStack(h, {
          width: "100%",
          justify: "end",
          xstyle: styles.closeAnchor,
        }).children(HStack(h, { xstyle: styles.closeBacking }).children(close)),
        VStack(h, { gap: 4, xstyle: rowStyles.panel }).children(
          VStack(h, { paddingInlineEnd: 10 }).children(panelHeading(h, model)),
          panelBody(h, model),
        ),
      ),
  });

const narrowShell = (
  h: H,
  model: Model,
  { title, close }: ShellParts,
  search: SearchParts,
) =>
  VStack(h, { gap: 0, height: "100%" }).children(
    HStack(h, {
      gap: 2,
      align: "center",
      justify: "between",
      padding: 3,
    }).children(title, close),
    Divider(h),
    VStack(h, { paddingInline: 3, paddingBlock: 2 }).children(
      searchInput(h, model, search),
    ),
    isSearching(model)
      ? VStack(h, { paddingInline: 3, isScrollable: true })
          .key("results")
          .children(searchResults(h, model, search))
      : [
          VStack(h, { paddingInline: 3, paddingBlock: 2 })
            .key("tabs")
            .children(
              PanelTabs(
                h,
                {
                  key: "panels",
                  "aria-label": "Settings sections",
                  size: "sm",
                  props: { value: model.activePanel },
                  onEmit: {
                    Selected: ({ value }) =>
                      Message.SelectedPanel({ panel: value }),
                  },
                },
                PanelId.literals.map((panel) => ({
                  value: panel,
                  label: PANELS[panel].label,
                  icon: Icon(h, { icon: PANELS[panel].icon, size: "sm" }),
                })),
              ),
            ),
          Divider(h),
          VStack(h, {
            gap: 4,
            padding: 4,
            isScrollable: true,
            xstyle: [stackItem({ size: "fill" }), rowStyles.panel],
          })
            .key(model.activePanel)
            .children(panelHeading(h, model), panelBody(h, model)),
        ],
  );

const confirmDelete = (h: H, model: Model) =>
  AlertDialog(
    h,
    {
      key: "delete-account",
      props: { open: model.confirmingDelete, id: "delete-account" },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.RequestedConfirmClose(),
        Settled: () => undefined,
      },
    },
    (dialog) =>
      Layout(h, {
        content: LayoutContent(h).children(
          dialog
            .title(Heading(h, { level: 2 }))
            .children("Delete your account?"),
          dialog
            .description(Text(h, { as: "p", color: "secondary" }))
            .children(
              "This demo won't delete anything. In your app, this would permanently delete your account and the workspace with it.",
            ),
        ),
        footer: LayoutFooter(
          h,
          {},
          HStack(h, { gap: 2, hAlign: "end", wrap: "wrap" }).children(
            Button(h, {
              label: "Cancel",
              variant: "ghost",
              element: dialog.initialFocus(dialog.close(h.button)),
            }),
            Button(h, {
              label: "Delete account",
              variant: "destructive",
              onPress: Message.PressedConfirmDelete(),
            }),
          ),
        ),
      }),
  );

const settingsShell = (h: H, model: Model, dialog: DialogParts) => {
  // Drawn here because the kit names the dialog by a title drawn before its
  // own `view` returns, and the search draws the shell after.
  const parts: ShellParts = {
    title: dialog
      .title(
        model.isNarrow
          ? Text(h, { type: "label", as: "h2" })
          : Heading(h, { level: 4, accessibilityLevel: 2 }),
      )
      .children("Settings"),
    close: IconButton(h, {
      label: "Close",
      variant: "ghost",
      size: "sm",
      icon: Icon(h, { icon: "close", size: "sm" }),
      element: dialog.close(h.button),
    }),
  };
  return VStack(h, { xstyle: styles.shell }).children(
    Combobox.Combobox(h, {
      key: "search",
      props: {
        inline: true,
        // While open, Escape clears the search and leaves the dialog open.
        open: isSearching(model),
        inputValue: model.query,
        items: searchSettings(model.query).map(({ title }) => ({
          value: title,
          label: title,
        })),
        filter: "none",
        autoHighlight: true,
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: ({ reason }) =>
          reason === "escape-key"
            ? Message.ChangedQuery({ query: "" })
            : undefined,
        Picked: ({ value }) => {
          const found = SEARCHABLE_SETTINGS.find(
            ({ title }) => title === value,
          );
          return found && Message.SelectedPanel({ panel: found.panel });
        },
        // A pick also asks to show its label; the search empties instead.
        RequestedInputValue: ({ inputValue, reason }) =>
          reason === "item-press"
            ? undefined
            : Message.ChangedQuery({ query: inputValue }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      view: (search) =>
        (model.isNarrow ? narrowShell : wideShell)(h, model, parts, search),
    }),
    confirmDelete(h, model),
  );
};

export const SettingsDialog = Html.component({
  name: "SettingsDialog",
  model: Model,
  message: SettingsDialogMessage,
}).make({
  init: () => ({
    isNarrow: false,
    open: false,
    activePanel: "profile" as const,
    query: "",
    settings: INITIAL_SETTINGS,
    overrides: {},
    recording: null,
    confirmingDelete: false,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false, query: "" }),
    SelectedPanel: ($, { panel }) =>
      $.evolve({ activePanel: () => panel, query: "" }),
    ChangedQuery: ($, { query }) => $.evolve({ query }),
    ChangedText: ($, { setting, value }) =>
      $.evolve({ settings: (all) => ({ ...all, [setting]: value }) }),
    PickedChoice: ($, { setting, value }) =>
      $.evolve({ settings: (all) => ({ ...all, [setting]: value }) }),
    Toggled: ($, { setting, checked }) =>
      $.evolve({ settings: (all) => ({ ...all, [setting]: checked }) }),
    PressedDemo: ($, { body }) =>
      $.send(ToastProvider, showToast({ body, uniqueID: body })),
    PressedChord: ($, { id }) =>
      $.evolve({ recording: () => id }).run(
        HtmlCommand.focus(Recorder, () => Component.noop),
      ),
    RecordedChord: ($, { id, keys }) =>
      $.evolve({
        recording: () => null,
        overrides: (all) => ({ ...all, [id]: keys }),
      }).run(focusChord(id)),
    CancelledRecording: ($, { id }) =>
      $.evolve({ recording: () => null }).run(focusChord(id)),
    BlurredRecorder: ($) => $.evolve({ recording: () => null }),
    ToggledShortcut: ($, { id, checked }) =>
      $.evolve({
        overrides: (all) =>
          checked ? Rec.remove(all, id) : { ...all, [id]: null },
      }),
    PressedReset: ($, { id }) =>
      $.evolve({ overrides: (all) => Rec.remove(all, id) }).run(focusChord(id)),
    PressedResetAll: ($) =>
      $.evolve({ overrides: () => ({}) }).run(
        focusChord(ShortcutId.literals[0]),
      ),
    PressedDelete: ($) => $.evolve({ confirmingDelete: true }),
    RequestedConfirmClose: ($) => $.evolve({ confirmingDelete: false }),
    // Demo only: replace this toast with the call that deletes the account.
    PressedConfirmDelete: ($) =>
      $.evolve({ confirmingDelete: false }).send(
        ToastProvider,
        showToast({
          body: "Demo: your account would be deleted here",
          uniqueID: "delete-account",
        }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_VIEWPORT, (isNarrow) =>
      Message.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) =>
    Center(h, { axis: "horizontal" })
      .attr("role", "main")
      .children(
        VStack(h, {
          gap: 5,
          padding: 6,
          width: "100%",
          maxWidth: 720,
        }).children(
          HStack(h, {
            wrap: "wrap",
            gap: 3,
            vAlign: "center",
            hAlign: "between",
          }).children(
            Heading(h, { level: 1 }).children("Account"),
            Button(h, {
              label: "Open settings",
              variant: "primary",
              element: KitDialog.DialogTrigger(h, {
                props: { open: model.open, popupId: "settings" },
                onPress: Message.RequestedOpen(),
              }),
            }),
          ),
          List(h, { hasDividers: true }, [
            {
              label: model.settings.displayName,
              description: model.settings.jobTitle,
            },
            { label: "Team plan", description: "18 of 25 seats in use." },
          ]),
          Dialog(
            h,
            {
              width: 1120,
              maxHeight: "min(800px, calc(100dvh - 2rem))",
              padding: 0,
              props: {
                open: model.open,
                id: "settings",
                disablePointerDismissal: true,
              },
              onEmit: {
                RequestedOpen: () => Message.RequestedOpen(),
                RequestedClose: () => Message.RequestedClose(),
                Settled: () => undefined,
              },
            },
            (dialog) => settingsShell(h, model, dialog),
          ),
        ),
      ),
});
