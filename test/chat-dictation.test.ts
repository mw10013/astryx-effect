import { assert, it } from "@effect/vitest";
import type { BrowserContextOptions } from "playwright";

import { clientPages, overlapTests } from "./browser.ts";

overlapTests();
const newPage = clientPages("chat-dictation");

interface Recognizer {
  readonly calls: readonly string[];
  readonly say: (type: string, fields?: object) => void;
  readonly hear: (index: number, text: string, isFinal: boolean) => void;
}

declare global {
  var recognizers: readonly Recognizer[];
  var microphone: MediaStream;
  var meterAudio: AudioContext;
  var speak: () => void;
  var shout: (isLoud: boolean) => void;
}

const open = async (query = "", options?: BrowserContextOptions) => {
  const page = await newPage(options);
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await page.goto(`/?${query}`);
  await page.locator('[contenteditable="true"]').waitFor();
  const editor = page.getByRole("textbox", { name: "Message" });
  const start = page.getByRole("button", { name: "Start dictation" });
  const stop = page.getByRole("button", { name: "Stop dictation" });
  const drafted = (text: string) =>
    page
      .getByTestId("draft")
      .getByText(JSON.stringify(text), { exact: true })
      .waitFor({ timeout: 3000 })
      .catch(async () => {
        assert.strictEqual(
          await page.getByTestId("draft").textContent(),
          JSON.stringify(text),
        );
      });
  const logged = (line: string) =>
    page
      .getByTestId("log")
      .getByText(line, { exact: true })
      .last()
      .waitFor({ timeout: 3000 });
  const say = (type: string, fields: object = {}) =>
    page.evaluate(
      ([name, own]) => globalThis.recognizers.at(-1)?.say(name, own),
      [type, fields] as const,
    );
  const hear = (index: number, text: string, isFinal = false) =>
    page.evaluate(
      ([at, words, settled]) =>
        globalThis.recognizers.at(-1)?.hear(at, words, settled),
      [index, text, isFinal] as const,
    );
  const calls = () =>
    page.evaluate(() => globalThis.recognizers.map((one) => one.calls));
  const interim = () =>
    page.evaluate(() =>
      [...(CSS.highlights.get("astryx-chat-interim") ?? [])]
        .map(String)
        .join(","),
    );
  const pressStart = async () => {
    const { length } = await calls();
    await start.click();
    await page.waitForFunction(
      (before) => globalThis.recognizers.length > before,
      length,
    );
  };
  const listen = async () => {
    await pressStart();
    await say("start");
    await logged("started");
  };
  const close = async () => {
    assert.deepStrictEqual(errors, []);
    await page.close();
  };
  return {
    page,
    editor,
    start,
    stop,
    drafted,
    logged,
    say,
    hear,
    calls,
    interim,
    pressStart,
    listen,
    close,
  };
};

it("replaces the words it is unsure of, at the caret, and keeps the final ones", async () => {
  const { page, editor, stop, drafted, logged, say, hear, calls, ...rest } =
    await open("text=Ask about.");
  await editor.click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await rest.listen();
  assert.isTrue(
    await editor.evaluate((element) => element === document.activeElement),
  );
  await hear(0, "store for");
  await drafted("Ask about store for.");
  assert.strictEqual(await rest.interim(), " store for");
  await hear(0, "store 14");
  await drafted("Ask about store 14.");
  await hear(0, "store 14", true);
  await drafted("Ask about store 14 .");
  assert.strictEqual(await rest.interim(), "");
  await hear(1, " and nine");
  await drafted("Ask about store 14 and nine.");
  await stop.click();
  assert.deepStrictEqual(await calls(), [["start", "stop"]]);
  await hear(1, " and 9", true);
  await say("end");
  await logged("ended");
  await drafted("Ask about store 14 and 9 .");
  await page.keyboard.type("today");
  await drafted("Ask about store 14 and 9 today.");
  await rest.close();
}, 45_000);

it("undoes a whole utterance at once", async () => {
  const { page, editor, drafted, hear, listen, close } = await open();
  await editor.click();
  await page.keyboard.type("Hi");
  await listen();
  await hear(0, "the");
  await hear(0, "the store");
  await hear(0, "the store", true);
  await drafted("Hi the store ");
  await page.keyboard.press("ControlOrMeta+z");
  await drafted("Hi");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await drafted("Hi the store ");
  await close();
}, 45_000);

it("follows what someone types, and ignores the rest of words they edit", async () => {
  const { page, editor, drafted, hear, listen, interim, close } =
    await open("text=Ask");
  await listen();
  await hear(0, "store 14");
  await drafted("Ask store 14");
  await editor.click();
  await page.keyboard.press("Home");
  await page.keyboard.type("Oh ");
  await drafted("Oh Ask store 14");
  await hear(0, "store 14 sales");
  await drafted("Oh Ask store 14 sales");
  await page.keyboard.type("x");
  await drafted("Oh xAsk store 14 sales");
  await page.keyboard.press("End");
  await page.keyboard.press("Backspace");
  await drafted("Oh xAsk store 14 sale");
  assert.strictEqual(await interim(), "");
  await hear(0, "store 14 sales today", true);
  await hear(1, "please");
  await drafted("Oh xAsk store 14 sale please");
  await close();
}, 45_000);

it("writes words heard while a word is composed once it is", async () => {
  const { page, editor, drafted, hear, listen, close } = await open();
  await editor.click();
  await listen();
  const client = await page.context().newCDPSession(page);
  await client.send("Input.imeSetComposition", {
    text: "ごがつ",
    selectionStart: 3,
    selectionEnd: 3,
  });
  await hear(0, "店", true);
  await hear(1, "売上");
  await page.waitForTimeout(100);
  assert.strictEqual(await editor.textContent(), "ごがつ");
  await client.send("Input.insertText", { text: "五月" });
  await drafted("五月店売上");
  await close();
}, 45_000);

it("ignores late words after a send, another draft and another conversation", async () => {
  const { page, editor, drafted, logged, hear, calls, listen, close } =
    await open();
  await editor.click();
  await listen();
  await hear(0, "how did");
  await drafted("how did");
  await page.keyboard.press("Enter");
  await logged('sent "how did"');
  await drafted("");
  await hear(0, "how did store 14 do", true);
  await hear(1, "and");
  await drafted("and");
  await page.getByRole("button", { name: "Replace" }).click();
  await drafted("other");
  await hear(1, "and store 9");
  await page.waitForTimeout(100);
  await drafted("other");
  await page.getByRole("button", { name: "Leave" }).click();
  await drafted("");
  await page.getByRole("button", { name: "Start dictation" }).waitFor();
  assert.deepStrictEqual(await calls(), [["start", "abort"]]);
  await hear(2, "too late", true);
  await page.waitForTimeout(100);
  await drafted("");
  await close();
}, 45_000);

it("cancels, and tells why it failed", async () => {
  const {
    page,
    start,
    stop,
    drafted,
    logged,
    say,
    hear,
    listen,
    pressStart,
    ...rest
  } = await open("text=Ask");
  await listen();
  await hear(0, "store 14");
  await drafted("Ask store 14");
  await page.getByRole("button", { name: "Cancel" }).click();
  await logged("ended");
  await drafted("Ask");
  await pressStart();
  await stop.click();
  await start.waitFor();
  await pressStart();
  await say("error", { error: "not-allowed", message: "" });
  await say("end");
  await logged("not-allowed: This page may not use the microphone.");
  await start.waitFor();
  assert.deepStrictEqual(await rest.calls(), [
    ["start", "abort"],
    ["start", "abort"],
    ["start", "abort"],
  ]);
  await rest.close();
}, 45_000);

it("shows how loud the voice is, and lets the microphone go at the end", async () => {
  const { page, stop, say, logged, listen, close } = await open();
  await listen();
  const bars = page.locator('[style*="--_dictation-volume"]');
  await bars.waitFor({ state: "attached" });
  const heightOf = () =>
    bars
      .locator("span")
      .nth(1)
      .evaluate((bar) => bar.getBoundingClientRect().height);
  assert.isBelow(await heightOf(), 3);
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    globalThis.speak();
  });
  await page.waitForTimeout(500);
  assert.isAbove(await heightOf(), 8);
  await stop.focus();
  await page.keyboard.press("Enter");
  await say("end");
  await logged("ended");
  assert.deepStrictEqual(
    await page.evaluate(() =>
      globalThis.microphone.getTracks().map(({ readyState }) => readyState),
    ),
    ["ended"],
  );
  await close();
}, 45_000);

it("is hidden without speech recognition, or a disabled button", async () => {
  const hidden = await open("unsupported");
  assert.strictEqual(await hidden.start.count(), 0);
  await hidden.close();
  const shown = await open("unsupported&shown");
  assert.isTrue(await shown.start.isDisabled());
  await shown.close();
}, 45_000);

it("starts with a tap and keeps the keyboard's focus", async () => {
  const { page, editor, start, stop, close } = await open("", {
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await editor.tap();
  await start.tap();
  await stop.waitFor();
  assert.isTrue(
    await editor.evaluate((element) => element === document.activeElement),
  );
  const box = await page
    .getByRole("button", { name: "Stop dictation" })
    .boundingBox();
  assert.isAtLeast(box?.width ?? 0, 24);
  await close();
}, 45_000);

it("writes what is said loudly for a while in capitals", async () => {
  const { page, drafted, hear, listen, close } = await open();
  const shout = (isLoud: boolean) =>
    page.evaluate((loud) => {
      globalThis.shout(loud);
    }, isLoud);
  await listen();
  await page.waitForTimeout(2000);
  await hear(0, "good morning", true);
  await drafted("good morning ");
  await shout(true);
  await page.waitForTimeout(1000);
  await hear(1, "stop it", true);
  await drafted("good morning STOP IT ");
  await shout(false);
  await page.waitForTimeout(1500);
  await hear(2, "sorry", true);
  await drafted("good morning STOP IT sorry ");
  await close();
}, 45_000);

for (const query of ["early", "early&shown", "early&slow", "early&slow&shown"])
  it(`starts for a command from before it can (${query})`, async () => {
    const { stop, calls, close } = await open(query);
    await stop.waitFor({ timeout: 3000 });
    assert.deepStrictEqual(await calls(), [["start"]]);
    await close();
  }, 45_000);

it("leaves the caret where it was put before the words", async () => {
  const { page, editor, drafted, hear, listen, close } = await open();
  await editor.click();
  await listen();
  await hear(0, "store");
  await drafted("store");
  await page.keyboard.press("Home");
  await hear(0, "store 14", true);
  await drafted("store 14 ");
  await page.keyboard.type("Hi ");
  await drafted("Hi store 14 ");
  await close();
}, 45_000);

it("ignores the rest of words sent while they are still heard", async () => {
  const { page, editor, drafted, logged, hear, listen, close } =
    await open("keep");
  await editor.click();
  await listen();
  await hear(0, "how did");
  await drafted("how did");
  await page.keyboard.press("Enter");
  await logged('sent "how did"');
  await hear(0, "how did store 14 do", true);
  await page.waitForTimeout(100);
  await drafted("how did");
  await close();
}, 45_000);

it("drops words heard while composing once the app writes a draft", async () => {
  const { page, editor, drafted, hear, listen, close } = await open();
  await editor.click();
  await listen();
  const client = await page.context().newCDPSession(page);
  await client.send("Input.imeSetComposition", {
    text: "ごがつ",
    selectionStart: 3,
    selectionEnd: 3,
  });
  await drafted("ごがつ");
  await hear(0, "store");
  await page.getByRole("button", { name: "Replace" }).dispatchEvent("click");
  await drafted("other");
  await hear(0, "store 14", true);
  await hear(1, "sales");
  await drafted("other sales");
  await close();
}, 45_000);
for (const action of ["cancel", "withdraw"])
  it(`restores selected text on ${action}`, async () => {
    const { page, editor, listen, hear, drafted, say, close } =
      await open("text=original");
    await editor.selectText();
    await listen();
    await hear(0, "new");
    await drafted("new");
    if (action === "cancel")
      await page.getByRole("button", { name: "Cancel" }).click();
    else {
      await say("result", { results: [] });
      await say("end");
    }
    await drafted("original");
    await close();
  }, 45_000);

for (const before of [true, false])
  it(`separates speech from typing ${before ? "before" : "after"} it`, async () => {
    const { page, editor, listen, hear, drafted, interim, close } =
      await open();
    await editor.click();
    await listen();
    await hear(0, "cat");
    await drafted("cat");
    await page.keyboard.press(before ? "Home" : "End");
    await page.keyboard.type("!");
    await drafted(before ? "!cat" : "cat!");
    assert.strictEqual(await interim(), "cat");
    await hear(0, "cats", true);
    await drafted(before ? "! cats " : "cats !");
    await page.keyboard.press("ControlOrMeta+z");
    await drafted("!");
    await page.keyboard.press("ControlOrMeta+z");
    await drafted("");
    await close();
  }, 45_000);

it("keeps focus and interim words on a repeated stop", async () => {
  const { stop, listen, hear, drafted, say, close } = await open();
  await listen();
  await hear(0, "hello");
  await drafted("hello");
  await stop.press("Enter");
  await stop.press("Enter");
  assert.strictEqual(await stop.count(), 1);
  assert.isTrue(await stop.isDisabled());
  assert.isTrue(await stop.evaluate((e) => e === document.activeElement));
  await say("end");
  await drafted("hello");
  await close();
}, 45_000);

it("keeps the meter still with reduced motion", async () => {
  const { page, listen, close } = await open("", { reducedMotion: "reduce" });
  await listen();
  const bars = page.locator('[style*="--_dictation-volume"]');
  await bars.waitFor();
  const style = () =>
    bars
      .locator("span")
      .first()
      .evaluate((e) => [
        getComputedStyle(e).transform,
        getComputedStyle(e).backgroundColor,
      ]);
  const quiet = await style();
  await bars
    .locator("span")
    .first()
    .evaluate((e) => {
      e.style.setProperty("--_dictation-band-0", "1");
      e.style.setProperty("--_dictation-volume", "1");
    });
  assert.deepStrictEqual(await style(), quiet);
  await close();
}, 45_000);

it("closes the meter audio context when listening ends", async () => {
  const { page, listen, say, logged, close } = await open();
  await listen();
  await page.waitForFunction(() => globalThis.meterAudio?.state === "running");
  await say("end");
  await logged("ended");
  assert.strictEqual(
    await page.evaluate(() => globalThis.meterAudio.state),
    "closed",
  );
  await close();
}, 45_000);

it("ends the previous listener when another button starts", async () => {
  const { page, listen, logged, start, calls, close } = await open("second");
  await listen();
  await page.getByRole("button", { name: "Other microphone" }).click();
  await page.waitForFunction(() => globalThis.recognizers.length === 2);
  assert.deepStrictEqual(await calls(), [["start", "abort"], ["start"]]);
  await logged("ended");
  await start.waitFor();
  await close();
}, 45_000);
