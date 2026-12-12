import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Story from "effect/ui/testing/Story";

import { LoginCardForm } from "#site/templates/login-card/LoginCard.ts";
import { LoginSplitForm } from "#site/templates/login-split/LoginSplit.ts";
import {
  LoginSsoForm,
  SignIn as SsoSignIn,
} from "#site/templates/login-sso/LoginSso.ts";
import { LoginPageForm, SignIn } from "#site/templates/login/LoginPage.ts";

it.effect(
  "validates the form, ignores a duplicate submission and clears the password on success",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(LoginPageForm, {});
      story.send({ _tag: "PressedSignIn" });
      assert.strictEqual(story.model.status._tag, "Rejected");
      story
        .send({ _tag: "ChangedEmail", value: "ada@example.org" })
        .send({ _tag: "ChangedPassword", value: Redacted.make("test-only") })
        .send({ _tag: "PressedSignIn" })
        .keepPending(SignIn)
        .send({ _tag: "PressedSignIn" })
        .expectExact(SignIn);
      assert.strictEqual(story.model.status._tag, "Submitting");
      story.resolve(SignIn, { _tag: "FinishedSignIn" });
      assert.strictEqual(story.model.status._tag, "Idle");
      assert.strictEqual(Redacted.value(story.model.password), "");
    }),
);

it.effect(
  "clears a rejected login on the next password edit in both card layouts",
  () =>
    Effect.gen(function* () {
      const card = yield* Story.make(LoginCardForm, {});
      const split = yield* Story.make(LoginSplitForm, {});
      for (const story of [card, split]) {
        story.send({ _tag: "PressedLogin" });
        assert.strictEqual(story.model.status._tag, "Rejected");
        story.send({
          _tag: "ChangedPassword",
          value: Redacted.make("test-only"),
        });
        assert.strictEqual(story.model.status._tag, "Idle");
      }
    }),
);

it.effect(
  "returning to email cancels a pending fallback login and forgets the password",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(LoginSsoForm, {});
      story
        .send({ _tag: "ChangedEmail", value: "ada@example.org" })
        .send({ _tag: "SubmittedEmail" });
      assert.strictEqual(story.model.step._tag, "PasswordFallback");
      story
        .send({ _tag: "ChangedPassword", value: Redacted.make("test-only") })
        .send({ _tag: "PressedSignIn" });
      assert.lengthOf(story.pending, 1);
      story.keepPending(SsoSignIn).send({ _tag: "PressedBack" });
      assert.isEmpty(story.pending);
      assert.strictEqual(story.model.step._tag, "Email");
      assert.strictEqual(Redacted.value(story.model.password), "");
    }),
);
