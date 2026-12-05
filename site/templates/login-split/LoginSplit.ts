import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Link } from "astryx-effect/Link.ts";
import { Section } from "astryx-effect/Section.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { CircleCheck, Grid2x2Plus } from "lucide";

const COVER_IMAGE_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
const APPLE_LOGO_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
const GOOGLE_LOGO_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

// Grid's minimum is a hard floor, so it plus the grid inset and page padding
// must fit the narrowest phone: 320 - 2 * 24 (page) - 2 * 16 (inset) = 240.
const COLUMN_MIN_WIDTH = 240;

// `repeat: "fit"` collapses the two columns to one below 2 * 240 + 32 (gap) =
// 512px. The container query moves the picture first and tightens the inset
// at that same width, keyed to the card's width, not the window's.
const NARROW = "@container login-split (max-width: 511px)";

const styles = stylex.create({
  // A standalone auth page paints its own body background: no host shell.
  page: {
    position: "relative",
    backgroundColor: colorVars["--color-background-body"],
  },
  cardWrap: { width: "100%", maxWidth: 1000, marginInline: "auto" },
  // Pads the grid, not the card: the form's Section escapes Card's padding.
  grid: {
    containerType: "inline-size",
    containerName: "login-split",
    padding: {
      default: spacingVars["--spacing-8"],
      [NARROW]: spacingVars["--spacing-4"],
    },
  },
  image: { width: "100%", order: { default: 0, [NARROW]: -1 } },
  coverImage: { width: "100%", height: "100%", objectFit: "cover" },
  // Stands in for Astryx's toast: the repo has no Toast port yet.
  toast: {
    position: "absolute",
    insetBlockEnd: spacingVars["--spacing-6"],
    insetInline: spacingVars["--spacing-6"],
    marginInline: "auto",
    maxWidth: 360,
  },
});

const Provider = Schema.Literals(["Apple", "Google"]);

const LoginSplitMessage = UiSchema.TaggedEnum({
  ChangedEmail: { value: Schema.String },
  ChangedPassword: { value: Schema.String },
  PressedLogin: {},
  SucceededLogin: {},
  PressedProviderLogin: { provider: Provider },
  ExpiredToast: { id: Schema.Number },
});

// Stands in for the request a real page would send. The demo always succeeds.
const LogIn = Command.make("LoginSplit.LogIn", {}, () =>
  Effect.as(
    Effect.sleep(Duration.seconds(2)),
    LoginSplitMessage.SucceededLogin(),
  ),
);

const ExpireToast = Command.make(
  "LoginSplit.ExpireToast",
  { args: { id: Schema.Number } },
  ({ id }) =>
    Effect.as(
      Effect.sleep(Duration.seconds(4)),
      LoginSplitMessage.ExpiredToast({ id }),
    ),
);

const logo = <M>(h: Html.H<M>, src: string) =>
  h.img.attrs({ src, alt: "", width: "16", height: "16" });

export const LoginSplit = Html.component({
  name: "LoginSplit",
  model: Schema.Struct({
    email: Schema.String,
    password: Schema.String,
    loginFailed: Schema.Boolean,
    isLoading: Schema.Boolean,
    isSuccess: Schema.Boolean,
    toast: Schema.NullOr(
      Schema.Struct({ id: Schema.Number, body: Schema.String }),
    ),
  }),
  message: LoginSplitMessage,
}).make({
  init: () => ({
    email: "",
    password: "",
    loginFailed: false,
    isLoading: false,
    isSuccess: false,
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
      case "SucceededLogin": {
        return $.evolve({ isLoading: () => false, isSuccess: () => true });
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
  view: (h, model) => {
    const form = VStack(h, {
      gap: 4,
      hAlign: "stretch",
      width: "100%",
    }).children(
      VStack(h, { gap: 1 }).children(
        Text(h, { type: "display-1", as: "h1" }).children("Welcome back"),
        Text(h, { type: "body", color: "secondary", size: "sm" }).children(
          "Login to your Product Inc. account",
        ),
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
          onUpdate: ({ value }) => LoginSplitMessage.ChangedEmail({ value }),
        }),
        VStack(h, { gap: 1 }).children(
          TextInput(h, {
            key: "password",
            label: "Password",
            isLabelHidden: true,
            placeholder: "Enter your password",
            type: "password",
            size: "lg",
            props: { value: model.password, invalid: model.loginFailed },
            error: "Incorrect password. Try again.",
            onUpdate: ({ value }) =>
              LoginSplitMessage.ChangedPassword({ value }),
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
                  "Forgot your password?",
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
        onPress: LoginSplitMessage.PressedLogin(),
      }),
      Divider(h, { label: "Or continue with" }),
      Grid(h, { columns: 2, gap: 3, justify: "stretch" }).children(
        Button(h, {
          label: "Apple",
          variant: "secondary",
          icon: logo(h, APPLE_LOGO_URL),
          size: "lg",
          onPress: LoginSplitMessage.PressedProviderLogin({
            provider: "Apple",
          }),
        }),
        Button(h, {
          label: "Google",
          variant: "secondary",
          icon: logo(h, GOOGLE_LOGO_URL),
          size: "lg",
          onPress: LoginSplitMessage.PressedProviderLogin({
            provider: "Google",
          }),
        }),
      ),
    );
    return Center(h, {
      axis: "both",
      padding: 6,
      minHeight: "100%",
      xstyle: styles.page,
    })
      .attr("role", "main")
      .children(
        VStack(h, { gap: 4, width: "100%" }).children(
          h.div.class(stylex.props(styles.cardWrap).className ?? "").children(
            Card(h, { padding: 0, width: "100%" }).children(
              Grid(h, {
                columns: { minWidth: COLUMN_MIN_WIDTH, repeat: "fit" },
                gap: 8,
                align: "stretch",
                xstyle: styles.grid,
              }).children(
                Section(
                  h,
                  { variant: "transparent", padding: 0, height: "100%" },
                  VStack(h, { gap: 4, height: "100%" }).children(
                    HStack(h, { gap: 2, vAlign: "center" }).children(
                      Icon(h, { icon: Grid2x2Plus }),
                      Text(h, { type: "body", weight: "bold" }).children(
                        "Product Inc.",
                      ),
                    ),
                    // Astryx's `StackItem size="fill"`: the repo has no
                    // StackItem port, so Astryx's own `stackItem` styles.
                    h.div
                      .class(
                        stylex.props(...stackItem({ size: "fill" }))
                          .className ?? "",
                      )
                      .children(
                        Center(h, {
                          axis: "vertical",
                          height: "100%",
                        }).children(
                          model.isSuccess
                            ? EmptyState(h, {
                                headingLevel: 1,
                                title: "You're signed in",
                                description: "Redirecting to your dashboard…",
                                icon: Icon(h, {
                                  icon: CircleCheck,
                                  size: "lg",
                                }),
                              })
                            : form,
                        ),
                      ),
                    model.isSuccess
                      ? null
                      : Text(h, {
                          type: "supporting",
                          color: "secondary",
                        }).children(
                          "Don't have an account? ",
                          Link(h, { href: "#", type: "supporting" }, "Sign up"),
                        ),
                  ),
                ),
                // The transparent Card clips the picture to its rounded
                // corners, so the picture needs no radius.
                h.div
                  .class(stylex.props(styles.image).className ?? "")
                  .children(
                    Card(h, {
                      variant: "transparent",
                      padding: 0,
                      width: "100%",
                      height: "100%",
                    }).children(
                      h.img
                        .attr("src", COVER_IMAGE_URL)
                        .attr("alt", "Two people working at a desk")
                        .class(stylex.props(styles.coverImage).className ?? ""),
                    ),
                  ),
              ),
            ),
          ),
          VStack(h, { hAlign: "center" }).children(
            Text(h, { type: "supporting", color: "secondary" }).children(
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
      );
  },
});
