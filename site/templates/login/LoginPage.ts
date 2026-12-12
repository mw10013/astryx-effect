import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Package as PackageSvg } from "lucide-static";

const Package = svg(PackageSvg);

const Secret = Schema.Redacted(Schema.String);
const Status = UiSchema.TaggedEnum({
  Idle: {},
  Submitting: {},
  Rejected: {},
});

const LoginPageMessage = UiSchema.TaggedEnum({
  ChangedEmail: { value: Schema.String },
  ChangedPassword: { value: Secret },
  PressedSignIn: {},
  FinishedSignIn: {},
});

// Stands in for the request a real page would send.
export const SignIn = Command.make("LoginPage.SignIn", {}, () =>
  Effect.as(
    Effect.sleep(Duration.seconds(2)),
    LoginPageMessage.FinishedSignIn(),
  ),
);

// A standalone auth page paints its own body background: no host shell.
const styles = stylex.create({
  page: { backgroundColor: colorVars["--color-background-body"] },
});

export const LoginPageForm = Html.component({
  name: "LoginPageForm",
  model: Schema.Struct({
    email: Schema.String,
    password: Secret,
    status: Status,
  }),
  message: LoginPageMessage,
}).make({
  init: () => ({
    email: "",
    password: Redacted.make(""),
    status: Status.Idle(),
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedEmail": {
        if ($.model.status._tag === "Submitting") return $.model;
        return $.evolve({ email: () => message.value });
      }
      case "ChangedPassword": {
        if ($.model.status._tag === "Submitting") return $.model;
        return $.evolve({ password: () => message.value });
      }
      case "PressedSignIn": {
        if ($.model.status._tag === "Submitting") return $.model;
        if ($.model.email === "" || Redacted.value($.model.password) === "") {
          return $.evolve({
            status: Status.Rejected(),
          });
        }
        return $.evolve({ status: Status.Submitting() }).run(SignIn.make());
      }
      case "FinishedSignIn": {
        return $.evolve({ status: Status.Idle(), password: Redacted.make("") });
      }
    }
  },
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "stretch" }).children(
      VStack(h, { gap: 1, hAlign: "center" }).children(
        Heading(h, { level: 2, accessibilityLevel: 1 }).children("Sign in"),
        Text(h, {
          type: "body",
          color: "secondary",
          size: "sm",
        }).children("Enter your credentials to continue"),
      ),
      model.status._tag === "Rejected"
        ? Banner(h, {
            status: "error",
            title: "Please enter both email and password.",
            container: "card",
          })
        : null,
      TextInput(h, {
        key: "email",
        label: "Email",
        placeholder: "you@example.com",
        type: "email",
        size: "lg",
        props: {
          value: model.email,
          disabled: model.status._tag === "Submitting",
        },
        onUpdate: ({ value }) => LoginPageMessage.ChangedEmail({ value }),
      }),
      TextInput(h, {
        key: "password",
        label: "Password",
        placeholder: "Enter your password",
        type: "password",
        size: "lg",
        props: {
          disabled: model.status._tag === "Submitting",
          value: Redacted.value(model.password),
        },
        onUpdate: ({ value }) =>
          LoginPageMessage.ChangedPassword({ value: Redacted.make(value) }),
      }),
      Button(h, {
        label: "Sign in",
        variant: "primary",
        size: "lg",
        isLoading: model.status._tag === "Submitting",
        onPress: LoginPageMessage.PressedSignIn(),
      }),
    ),
});

// Only the form holds a secret, so the surrounding page can render on the server.
export const LoginPage = <M>(h: Html.H<M>) =>
  Center(h, {
    axis: "both",
    padding: 6,
    minHeight: "100%",
    xstyle: styles.page,
  })
    .attr("role", "main")
    .children(
      // Caps the column at 400px and lets it shrink on narrow screens.
      VStack(h, {
        gap: 4,
        hAlign: "center",
        width: "100%",
        maxWidth: 400,
      }).children(
        VStack(h, { gap: 2, hAlign: "center" }).children(
          Icon(h, { icon: Package, size: "lg" }),
          Text(h, { type: "body", weight: "bold", size: "lg" }).children(
            "Product Inc.",
          ),
        ),
        Card(h, { padding: 8, width: "100%" }).children(LoginPageForm(h, {})),
      ),
    );
