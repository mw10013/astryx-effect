import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Link } from "astryx-effect/Link.ts";
import { Section } from "astryx-effect/Section.ts";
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
import { ShieldCheck as ShieldCheckSvg } from "lucide-static";

const ShieldCheck = svg(ShieldCheckSvg);

const styles = stylex.create({
  page: {
    backgroundImage:
      "url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E)",
    backgroundSize: "cover",
    backgroundPosition: "center",
  },
});

const SsoProvider = Schema.Struct({ name: Schema.String, abbr: Schema.String });

type SsoProvider = typeof SsoProvider.Type;

const SSO_PROVIDERS: Readonly<Record<string, SsoProvider>> = {
  "google.com": { name: "Google Workspace", abbr: "G" },
  "microsoft.com": { name: "Microsoft Entra ID", abbr: "M" },
  "okta.com": { name: "Okta", abbr: "O" },
  "meta.com": { name: "Meta SSO", abbr: "M" },
  "apple.com": { name: "Apple Business", abbr: "A" },
};

const findProvider = (email: string): SsoProvider | undefined => {
  const domain = email.split("@")[1]?.toLowerCase();
  return domain === undefined ? undefined : SSO_PROVIDERS[domain];
};

const isValidEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email);

/** Where the sign-in is: the email, then SSO or a password. */
const Step = Schema.Union([
  Schema.TaggedStruct("Email", {}),
  Schema.TaggedStruct("SsoConfirm", { provider: SsoProvider }),
  Schema.TaggedStruct("PasswordFallback", {}),
]);

const Secret = Schema.Redacted(Schema.String);
const Status = UiSchema.TaggedEnum({
  Idle: {},
  Submitting: {},
  Rejected: {},
});

const LoginSsoMessage = UiSchema.TaggedEnum({
  ChangedEmail: { value: Schema.String },
  ChangedPassword: { value: Secret },
  SubmittedEmail: {},
  PressedBack: {},
  PressedSsoContinue: {},
  PressedSignIn: {},
  RejectedSignIn: {},
});

// Stands in for the request a real page would send. The demo always rejects.
export const SignIn = Command.make("LoginSso.SignIn", {}, () =>
  Effect.as(
    Effect.sleep(Duration.seconds(2)),
    LoginSsoMessage.RejectedSignIn(),
  ),
);

export const LoginSsoForm = Html.component({
  name: "LoginSsoForm",
  model: Schema.Struct({
    step: Step,
    email: Schema.String,
    password: Secret,
    status: Status,
  }),
  message: LoginSsoMessage,
}).make({
  init: () => ({
    step: { _tag: "Email" as const },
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
        return $.evolve({
          password: () => message.value,
          status: Status.Idle(),
        });
      }
      case "SubmittedEmail": {
        if (!isValidEmail($.model.email)) {
          return $.model;
        }
        const provider = findProvider($.model.email);
        return $.evolve({
          step: () =>
            provider === undefined
              ? { _tag: "PasswordFallback" as const }
              : { _tag: "SsoConfirm" as const, provider },
        });
      }
      case "PressedBack": {
        return $.evolve({
          step: () => ({ _tag: "Email" as const }),
          status: Status.Idle(),
          password: Redacted.make(""),
        }).run(Command.interrupt(SignIn));
      }
      case "PressedSsoContinue": {
        if ($.model.status._tag === "Submitting") return $.model;
        return $.evolve({ status: Status.Submitting() });
      }
      case "PressedSignIn": {
        if ($.model.status._tag === "Submitting") return $.model;
        if (Redacted.value($.model.password) === "") {
          return $.evolve({ status: Status.Rejected() });
        }
        return $.evolve({
          status: Status.Submitting(),
        }).run(SignIn.make());
      }
      case "RejectedSignIn": {
        return $.evolve({ status: Status.Rejected() });
      }
    }
  },
  view: (h, model) => {
    const isEmailValid = isValidEmail(model.email);
    const backButton = Button(h, {
      label: "Use a different email",
      variant: "ghost",
      size: "lg",
      onPress: LoginSsoMessage.PressedBack(),
    });
    const stepContent = () => {
      switch (model.step._tag) {
        case "Email": {
          return [
            VStack(h, { gap: 1, hAlign: "center" }).children(
              Text(h, { type: "display-1", as: "h1" }).children("Welcome back"),
              Text(h, {
                type: "body",
                color: "secondary",
                size: "sm",
              }).children("Enter your details to sign in to your account"),
            ),
            VStack(h, { gap: 2 }).children(
              TextInput(h, {
                key: "email",
                label: "Work email",
                isLabelHidden: true,
                type: "email",
                placeholder: "you@company.com",
                size: "lg",
                props: {
                  value: model.email,
                  disabled: model.status._tag === "Submitting",
                },
                onUpdate: ({ value }) =>
                  LoginSsoMessage.ChangedEmail({ value }),
                element: h.input.on("keydown", ({ key }) =>
                  key === "Enter"
                    ? LoginSsoMessage.SubmittedEmail()
                    : undefined,
                ),
              }),
              TextInput(h, {
                key: "password",
                label: "Password",
                isLabelHidden: true,
                type: "password",
                placeholder: "Password",
                size: "lg",
                props: {
                  disabled: model.status._tag === "Submitting",
                  value: Redacted.value(model.password),
                },
                onUpdate: ({ value }) =>
                  LoginSsoMessage.ChangedPassword({
                    value: Redacted.make(value),
                  }),
              }),
            ),
            Link(
              h,
              { href: "#", size: "sm", color: "secondary", type: "supporting" },
              "Having trouble signing in?",
            ),
            Button(h, {
              label: "Sign in",
              variant: "primary",
              size: "lg",
              props: { disabled: !isEmailValid },
              onPress: LoginSsoMessage.SubmittedEmail(),
            }),
            Divider(h, { label: "Or sign in with" }),
            Button(h, {
              label: "Continue with SSO",
              variant: "secondary",
              size: "lg",
              props: { disabled: !isEmailValid },
              onPress: LoginSsoMessage.SubmittedEmail(),
            }),
            VStack(h, { hAlign: "center" }).children(
              Text(h, { type: "supporting", color: "secondary" }).children(
                "Don't have an account? ",
                Link(h, { href: "#", type: "supporting" }, "Request access"),
              ),
            ),
          ];
        }
        case "SsoConfirm": {
          const { provider } = model.step;
          return [
            VStack(h, { gap: 2, hAlign: "center" }).children(
              Avatar(h, { name: provider.name, size: 48 }),
              Text(h, { type: "display-3", as: "h1" }).children(
                `Sign in with ${provider.name}`,
              ),
              Text(h, {
                type: "body",
                color: "secondary",
                size: "sm",
              }).children("You will be redirected back after signing in."),
            ),
            Card(h, { padding: 0 }).children(
              Section(
                h,
                { variant: "muted", padding: 4 },
                HStack(h, { gap: 2, vAlign: "center" }).children(
                  Icon(h, { icon: ShieldCheck, color: "secondary" }),
                  VStack(h, { gap: 0 }).children(
                    Text(h, { type: "label" }).children(provider.name),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children(model.email),
                  ),
                ),
              ),
            ),
            VStack(h, { gap: 3 }).children(
              Button(h, {
                label: `Continue with ${provider.name}`,
                variant: "primary",
                size: "lg",
                isLoading: model.status._tag === "Submitting",
                onPress: LoginSsoMessage.PressedSsoContinue(),
              }),
              backButton,
            ),
          ];
        }
        case "PasswordFallback": {
          return [
            VStack(h, { gap: 1, hAlign: "center" }).children(
              Text(h, { type: "display-1", as: "h1" }).children("Welcome back"),
              Text(h, {
                type: "body",
                color: "secondary",
                size: "sm",
              }).children(model.email),
            ),
            VStack(h, { gap: 4 }).children(
              VStack(h, { gap: 1 }).children(
                TextInput(h, {
                  key: "fallback-password",
                  label: "Password",
                  type: "password",
                  size: "lg",
                  props: {
                    disabled: model.status._tag === "Submitting",
                    value: Redacted.value(model.password),
                    invalid: model.status._tag === "Rejected",
                  },
                  error: "Incorrect password. Try again.",
                  onUpdate: ({ value }) =>
                    LoginSsoMessage.ChangedPassword({
                      value: Redacted.make(value),
                    }),
                }),
                model.status._tag === "Rejected"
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
              Button(h, {
                label: "Sign in",
                variant: "primary",
                size: "lg",
                isLoading: model.status._tag === "Submitting",
                onPress: LoginSsoMessage.PressedSignIn(),
              }),
              backButton,
            ),
          ];
        }
      }
    };
    return VStack(h, { gap: 4, hAlign: "stretch" }).children(stepContent());
  },
});

// Only the form holds a secret, so the surrounding page can render on the server.
export const LoginSso = <M>(h: Html.H<M>) =>
  Center(h, {
    axis: "both",
    padding: 6,
    minHeight: "100%",
    xstyle: styles.page,
  })
    .attr("role", "main")
    .children(
      Card(h, { padding: 8, width: "100%", maxWidth: 400 }).children(
        LoginSsoForm(h, {}),
      ),
    );
