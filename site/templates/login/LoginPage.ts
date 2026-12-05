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
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Package as PackageSvg } from "lucide-static";

const Package = svg(PackageSvg);

const LoginPageMessage = UiSchema.TaggedEnum({
  ChangedEmail: { value: Schema.String },
  ChangedPassword: { value: Schema.String },
  PressedSignIn: {},
  FinishedSignIn: {},
});

// Stands in for the request a real page would send.
const SignIn = Command.make("LoginPage.SignIn", {}, () =>
  Effect.as(
    Effect.sleep(Duration.seconds(2)),
    LoginPageMessage.FinishedSignIn(),
  ),
);

// A standalone auth page paints its own body background: no host shell.
const styles = stylex.create({
  page: { backgroundColor: colorVars["--color-background-body"] },
});

export const LoginPage = Html.component({
  name: "LoginPage",
  model: Schema.Struct({
    email: Schema.String,
    password: Schema.String,
    isLoading: Schema.Boolean,
    error: Schema.NullOr(Schema.String),
  }),
  message: LoginPageMessage,
}).make({
  init: () => ({ email: "", password: "", isLoading: false, error: null }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedEmail": {
        return $.evolve({ email: () => message.value });
      }
      case "ChangedPassword": {
        return $.evolve({ password: () => message.value });
      }
      case "PressedSignIn": {
        if ($.model.email === "" || $.model.password === "") {
          return $.evolve({
            error: () => "Please enter both email and password.",
          });
        }
        return $.evolve({ error: () => null, isLoading: () => true }).run(
          SignIn.make(),
        );
      }
      case "FinishedSignIn": {
        return $.evolve({ isLoading: () => false });
      }
    }
  },
  view: (h, model) =>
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
          Card(h, { padding: 8, width: "100%" }).children(
            VStack(h, { gap: 4, hAlign: "stretch" }).children(
              VStack(h, { gap: 1, hAlign: "center" }).children(
                Heading(h, { level: 2, accessibilityLevel: 1 }).children(
                  "Sign in",
                ),
                Text(h, {
                  type: "body",
                  color: "secondary",
                  size: "sm",
                }).children("Enter your credentials to continue"),
              ),
              model.error === null
                ? null
                : Banner(h, {
                    status: "error",
                    title: model.error,
                    container: "card",
                  }),
              TextInput(h, {
                key: "email",
                label: "Email",
                placeholder: "you@example.com",
                type: "email",
                size: "lg",
                props: { value: model.email },
                onUpdate: ({ value }) =>
                  LoginPageMessage.ChangedEmail({ value }),
              }),
              TextInput(h, {
                key: "password",
                label: "Password",
                placeholder: "Enter your password",
                type: "password",
                size: "lg",
                props: { value: model.password },
                onUpdate: ({ value }) =>
                  LoginPageMessage.ChangedPassword({ value }),
              }),
              Button(h, {
                label: "Sign in",
                variant: "primary",
                size: "lg",
                isLoading: model.isLoading,
                onPress: LoginPageMessage.PressedSignIn(),
              }),
            ),
          ),
        ),
      ),
});
