import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Link } from "astryx-effect/Link.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Package } from "lucide";

// Brand sign-in marks: Lucide has neither.
const AppleIcon = <M>(h: Html.H<M>) =>
  h.svg
    .attrs({
      viewBox: "0 0 24 24",
      fill: "currentColor",
      width: "16",
      height: "16",
      "aria-hidden": "true",
    })
    .children(
      h.path.attr(
        "d",
        "M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z",
      ),
    );

const GOOGLE_PATHS = [
  {
    d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z",
    fill: "#4285F4",
  },
  {
    d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z",
    fill: "#34A853",
  },
  {
    d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z",
    fill: "#FBBC05",
  },
  {
    d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z",
    fill: "#EA4335",
  },
];

const GoogleIcon = <M>(h: Html.H<M>) =>
  h.svg
    .attrs({
      viewBox: "0 0 24 24",
      fill: "currentColor",
      width: "16",
      height: "16",
      "aria-hidden": "true",
    })
    .children(GOOGLE_PATHS.map(({ d, fill }) => h.path.attrs({ d, fill })));

const Provider = Schema.Literals(["Apple", "Google"]);

const LoginCardMessage = UiSchema.TaggedEnum({
  ChangedEmail: { value: Schema.String },
  ChangedPassword: { value: Schema.String },
  PressedLogin: {},
  RejectedLogin: {},
  PressedProviderLogin: { provider: Provider },
  ExpiredToast: { id: Schema.Number },
});

// Stands in for the request a real page would send. The demo always rejects.
const LogIn = Command.make("LoginCard.LogIn", {}, () =>
  Effect.as(
    Effect.sleep(Duration.seconds(2)),
    LoginCardMessage.RejectedLogin(),
  ),
);

const TOAST_DURATION = Duration.seconds(4);

const ExpireToast = Command.make(
  "LoginCard.ExpireToast",
  { args: { id: Schema.Number } },
  ({ id }) =>
    Effect.as(
      Effect.sleep(TOAST_DURATION),
      LoginCardMessage.ExpiredToast({ id }),
    ),
);

const styles = stylex.create({
  // A standalone auth page paints its own body background: no host shell.
  page: {
    position: "relative",
    backgroundColor: colorVars["--color-background-body"],
  },
  // Stands in for Astryx's toast: the repo has no Toast port yet.
  toast: {
    position: "absolute",
    insetBlockEnd: spacingVars["--spacing-6"],
    insetInline: spacingVars["--spacing-6"],
    marginInline: "auto",
    maxWidth: 360,
  },
});

export const LoginCard = Html.component({
  name: "LoginCard",
  model: Schema.Struct({
    email: Schema.String,
    password: Schema.String,
    loginFailed: Schema.Boolean,
    isLoading: Schema.Boolean,
    toast: Schema.NullOr(
      Schema.Struct({ id: Schema.Number, body: Schema.String }),
    ),
  }),
  message: LoginCardMessage,
}).make({
  init: () => ({
    email: "",
    password: "",
    loginFailed: false,
    isLoading: false,
    toast: null,
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedEmail": {
        return $.evolve({ email: () => message.value });
      }
      case "ChangedPassword": {
        return $.evolve({
          password: () => message.value,
          loginFailed: () => false,
        });
      }
      case "PressedLogin": {
        if ($.model.email === "" || $.model.password === "") {
          return $.evolve({ loginFailed: () => true });
        }
        return $.evolve({
          isLoading: () => true,
          loginFailed: () => false,
        }).run(LogIn.make());
      }
      case "RejectedLogin": {
        return $.evolve({ isLoading: () => false, loginFailed: () => true });
      }
      case "PressedProviderLogin": {
        // Demo only: replace this toast with the call that starts sign-in.
        const id = ($.model.toast?.id ?? 0) + 1;
        return $.evolve({
          toast: () => ({
            id,
            body: `Demo: ${message.provider} sign-in would start here`,
          }),
        }).run(ExpireToast.make({ id }));
      }
      case "ExpiredToast": {
        return $.model.toast?.id === message.id
          ? $.evolve({ toast: () => null })
          : $.model;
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
                  "Welcome back",
                ),
                Text(h, {
                  type: "body",
                  color: "secondary",
                  size: "sm",
                }).children("Sign in to your account"),
              ),
              VStack(h, { gap: 2 }).children(
                TextInput(h, {
                  key: "email",
                  label: "Email",
                  isLabelHidden: true,
                  type: "email",
                  placeholder: "name@company.com",
                  size: "lg",
                  props: { value: model.email },
                  onUpdate: ({ value }) =>
                    LoginCardMessage.ChangedEmail({ value }),
                }),
                VStack(h, { gap: 1 }).children(
                  TextInput(h, {
                    key: "password",
                    label: "Password",
                    isLabelHidden: true,
                    placeholder: "Enter your password",
                    type: "password",
                    size: "lg",
                    props: {
                      value: model.password,
                      invalid: model.loginFailed,
                    },
                    error: "Incorrect password. Try again.",
                    onUpdate: ({ value }) =>
                      LoginCardMessage.ChangedPassword({ value }),
                  }),
                  model.loginFailed
                    ? VStack(h, { hAlign: "end" }).children(
                        Link(
                          h,
                          {
                            href: "#",
                            size: "sm",
                            color: "secondary",
                            type: "supporting",
                          },
                          "Forgot password?",
                        ),
                      )
                    : null,
                ),
              ),
              Button(h, {
                label: "Login",
                variant: "primary",
                size: "lg",
                isLoading: model.isLoading,
                onPress: LoginCardMessage.PressedLogin(),
              }),
              Divider(h, { label: "Or continue with" }),
              VStack(h, { gap: 3, hAlign: "stretch" }).children(
                Button(h, {
                  label: "Login with Apple",
                  variant: "secondary",
                  icon: AppleIcon(h),
                  size: "lg",
                  onPress: LoginCardMessage.PressedProviderLogin({
                    provider: "Apple",
                  }),
                }),
                Button(h, {
                  label: "Login with Google",
                  variant: "secondary",
                  icon: GoogleIcon(h),
                  size: "lg",
                  onPress: LoginCardMessage.PressedProviderLogin({
                    provider: "Google",
                  }),
                }),
              ),
              VStack(h, { hAlign: "center" }).children(
                Text(h, { type: "supporting", color: "secondary" }).children(
                  "Don't have an account? ",
                  Link(h, { href: "#", type: "supporting" }, "Sign up"),
                ),
              ),
            ),
          ),
          VStack(h, { hAlign: "center", width: "100%" }).children(
            Text(h, {
              type: "supporting",
              color: "secondary",
              justify: "center",
            }).children(
              "By clicking continue, you agree to our ",
              Link(h, { href: "#", type: "supporting" }, "Terms of Service"),
              " and ",
              Link(h, { href: "#", type: "supporting" }, "Privacy Policy"),
              ".",
            ),
          ),
        ),
        // Always in the tree, so a screen reader hears the toast appear.
        h.div.attr("role", "status").children(
          model.toast === null
            ? null
            : Banner(h, {
                status: "info",
                title: model.toast.body,
                elevation: "high",
                xstyle: styles.toast,
              }),
        ),
      ),
});
