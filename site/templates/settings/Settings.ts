import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Typeahead } from "astryx-effect/Typeahead.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

const NavItem = Schema.Literals([
  "Profile",
  "Account",
  "Members",
  "Billing",
  "Invoices",
  "API",
]);

type NavItem = typeof NavItem.Type;

// This page is the Profile section; the other items stand for sections an app
// adds, so they demo instead of selecting an empty page.
const CURRENT_NAV: NavItem = "Profile";

const NavTabList = makeTabList({ value: NavItem });

const SETTINGS_ITEMS = [
  { value: "1", label: "Username" },
  { value: "2", label: "First name" },
  { value: "3", label: "Last name" },
  { value: "4", label: "Email address" },
  { value: "5", label: "Change password" },
  { value: "6", label: "Data Export Access" },
  { value: "7", label: "Allow Admin to Add Members" },
  { value: "8", label: "Two-Factor Authentication" },
];

/** The text fields, by their Model key. */
const TextField = Schema.Literals([
  "username",
  "firstName",
  "lastName",
  "email",
  "currentPassword",
  "newPassword",
  "confirmPassword",
]);

type TextField = typeof TextField.Type;

/** The checkboxes, by their Model key. */
const Toggle = Schema.Literals(["dataExport", "adminMembers", "twoFactor"]);

type Toggle = typeof Toggle.Type;

// Below Astryx's 768px breakpoint the side nav gives way to a tab bar; a
// container query reads the page's width, not the window's.
const NARROW = "@container settings (max-width: 768px)";

const styles = stylex.create({
  page: { containerType: "inline-size", containerName: "settings" },
  title: { minWidth: 0 },
  sideNav: { display: { default: null, [NARROW]: "none" } },
  tabNav: { display: { default: "none", [NARROW]: "flex" } },
});

const SaveGroup = Schema.Literals(["basic", "password", "advanced"]);

type SaveGroup = typeof SaveGroup.Type;

const SAVED: Record<SaveGroup, string> = {
  basic: "your basic information",
  password: "your new password",
  advanced: "your advanced settings",
};

const SettingsMessage = UiSchema.TaggedEnum({
  ChangedText: { field: TextField, value: Schema.String },
  ToggledSetting: { setting: Toggle, checked: Schema.Boolean },
  PressedNavItem: { item: NavItem },
  PressedSave: { group: SaveGroup },
  PickedSearchResult: { value: Combobox.ComboboxValue },
});

export const Settings = Html.component({
  name: "Settings",
  model: Schema.Struct({
    username: Schema.String,
    firstName: Schema.String,
    lastName: Schema.String,
    email: Schema.String,
    currentPassword: Schema.String,
    newPassword: Schema.String,
    confirmPassword: Schema.String,
    dataExport: Schema.Boolean,
    adminMembers: Schema.Boolean,
    twoFactor: Schema.Boolean,
    searchValue: Combobox.ComboboxValue,
  }),
  message: SettingsMessage,
}).make({
  init: () => ({
    username: "nicol43",
    firstName: "Stephanie",
    lastName: "Nicol",
    email: "stephanie_nicol@mail.com",
    currentPassword: "password123",
    newPassword: "password123",
    confirmPassword: "password123",
    dataExport: false,
    adminMembers: false,
    twoFactor: false,
    searchValue: null,
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedText": {
        return { ...$.model, [message.field]: message.value };
      }
      case "ToggledSetting": {
        return { ...$.model, [message.setting]: message.checked };
      }
      case "PressedNavItem": {
        if (message.item === CURRENT_NAV) {
          return $.model;
        }
        // Demo only: replace this toast with navigation to the section's page.
        return $.send(
          ToastProvider,
          showToast({
            body: `Demo: ${message.item} settings would open here`,
            uniqueID: `nav-${message.item}`,
          }),
        );
      }
      case "PressedSave": {
        // Demo only: replace this toast with the call that performs the action.
        return $.send(
          ToastProvider,
          showToast({
            body: `Demo: ${SAVED[message.group]} would be saved here`,
            uniqueID: `save-${message.group}`,
          }),
        );
      }
      case "PickedSearchResult": {
        return $.evolve({ searchValue: () => message.value });
      }
    }
  },
  view: (h, model) => {
    const input = (field: TextField, label: string, type?: "password") =>
      TextInput(h, {
        key: field,
        label,
        type,
        props: { value: model[field] },
        onUpdate: ({ value }) => SettingsMessage.ChangedText({ field, value }),
      });
    const checkbox = (setting: Toggle, label: string, description: string) =>
      CheckboxInput(h, {
        key: setting,
        label,
        description,
        props: { checked: model[setting] },
        onEmit: {
          Toggled: ({ checked }) =>
            SettingsMessage.ToggledSetting({ setting, checked }),
        },
      });
    const section = (
      group: SaveGroup,
      title: string,
      description: string,
      gap: 4 | 5,
      fields: readonly ReturnType<typeof input>[],
    ) =>
      Grid(h, { columns: { minWidth: 320, max: 3 }, gap: 10 }).children(
        VStack(h, { gap: 1 }).children(
          Heading(h, { level: 3, accessibilityLevel: 2 }).children(title),
          Text(h, { type: "supporting", color: "secondary" }).children(
            description,
          ),
        ),
        VStack(h, { gap }).children(
          ...fields,
          HStack(h).children(
            Button(h, {
              label: "Save",
              variant: "primary",
              onPress: SettingsMessage.PressedSave({ group }),
            }),
          ),
        ),
      );
    const search = Typeahead(h, {
      key: "search",
      label: "Search",
      isLabelHidden: true,
      hasEntriesOnFocus: true,
      startIcon: Search,
      props: {
        items: SETTINGS_ITEMS,
        value: model.searchValue,
        placeholder: "Search settings...",
      },
      onEmit: {
        Picked: ({ value }) => SettingsMessage.PickedSearchResult({ value }),
      },
    });
    return Layout(h, {
      height: "fill",
      contentWidth: 1440,
      xstyle: styles.page,
      header: LayoutHeader(
        h,
        { hasDivider: true },
        // On a narrow screen the search moves under the title instead of squeezing it.
        HStack(h, { vAlign: "center", wrap: "wrap", gap: 2 }).children(
          Heading(h, {
            level: 1,
            xstyle: [stackItem({ size: "fill" }), styles.title],
          }).children("Settings"),
          search,
        ),
      ),
      start: LayoutPanel(h, {
        hasDivider: false,
        width: 260,
        padding: 2,
        xstyle: styles.sideNav,
      }).children(
        List(
          h,
          { density: "balanced" },
          NavItem.literals.map((item) => ({
            label: item,
            isSelected: item === CURRENT_NAV,
            onPress: SettingsMessage.PressedNavItem({ item }),
          })),
        ),
      ),
      content: LayoutContent(h, { role: "main", padding: 4 }).children(
        VStack(h, { gap: 4 }).children(
          // Mobile: the sidebar nav collapses to a horizontal, centered
          // tab bar above the content.
          VStack(h, { hAlign: "center", xstyle: styles.tabNav }).children(
            NavTabList(
              h,
              {
                "aria-label": "Settings",
                props: { value: CURRENT_NAV },
                onEmit: {
                  Selected: ({ value }) =>
                    SettingsMessage.PressedNavItem({ item: value }),
                },
              },
              NavItem.literals.map((item) => ({ value: item, label: item })),
            ),
          ),
          section(
            "basic",
            "Basic information",
            "View and update your personal details and account information.",
            4,
            [
              input("username", "Username"),
              input("firstName", "First name"),
              input("lastName", "Last name"),
              input("email", "Email address"),
            ],
          ),
          Divider(h),
          section(
            "password",
            "Change password",
            "Update your password to keep your account secure.",
            4,
            [
              input("currentPassword", "Verify current password", "password"),
              input("newPassword", "New password", "password"),
              input("confirmPassword", "Confirm password", "password"),
            ],
          ),
          Divider(h),
          section(
            "advanced",
            "Advanced settings",
            "Configure detailed account preferences and security options.",
            5,
            [
              checkbox(
                "dataExport",
                "Data Export Access",
                "Allow export of personal data and backups.",
              ),
              checkbox(
                "adminMembers",
                "Allow Admin to Add Members",
                "Admins can invite and manage members.",
              ),
              checkbox(
                "twoFactor",
                "Enable Two-Factor Authentication",
                "Require 2FA for added account security.",
              ),
            ],
          ),
        ),
      ),
    });
  },
});
