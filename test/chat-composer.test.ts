import { assert, it } from "@effect/vitest";
import type { BrowserContextOptions, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("chat-composer");

const open = async (query = "", options?: BrowserContextOptions) => {
  const page = await newPage(options);
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await page.goto(`/?${query}`);
  const editor = page.getByRole("textbox", { name: "Message" });
  await page.locator('[contenteditable="true"]').waitFor();
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const drafted = async (text: string) => {
    await page
      .getByTestId("draft")
      .getByText(JSON.stringify(text), { exact: true })
      .waitFor({ timeout: 3000 })
      .catch(async () => {
        assert.strictEqual(
          await page.getByTestId("draft").textContent(),
          JSON.stringify(text),
        );
      });
  };
  const logged = (line: string) =>
    page
      .getByTestId("log")
      .getByText(line, { exact: true })
      .waitFor({ timeout: 3000 });
  const lines = () =>
    page.getByTestId("log").getByRole("listitem").allInnerTexts();
  const close = async () => {
    assert.deepStrictEqual(errors, []);
    await page.close();
  };
  return { page, editor, press, drafted, logged, lines, close };
};

const paste = (page: Page, text: string, files: readonly string[] = []) =>
  page.evaluate(
    ([pasted, names]) => {
      const data = new DataTransfer();
      if (pasted !== "") data.setData("text/plain", pasted);
      for (const name of names) data.items.add(new File(["x"], name));
      document.activeElement?.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    [text, files] as const,
  );

const LONG = "Store 14 sold 32 units on Friday.\n".repeat(10).trim();

it("keeps the caret and the text as someone types in the middle", async () => {
  const { page, editor, drafted, close } = await open();
  await page.getByText("Ask about sales").waitFor();
  await editor.click();
  await page.keyboard.type("hello world");
  assert.isFalse(await page.getByText("Ask about sales").isVisible());
  for (let at = 0; at < 5; at += 1) await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("big ");
  await drafted("hello big world");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("new ");
  await drafted("hello big \nnew world");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await drafted("");
  await page.getByText("Ask about sales").waitFor();
  await close();
}, 45_000);

it("reads new lines at the end, and what is typed and removed after them", async () => {
  const { page, editor, drafted, close } = await open();
  await editor.click();
  await page.keyboard.type("a");
  await page.keyboard.press("Shift+Enter");
  await drafted("a\n");
  await page.keyboard.press("Shift+Enter");
  await drafted("a\n\n");
  await page.keyboard.type("b");
  await drafted("a\n\nb");
  await page.keyboard.press("Backspace");
  await drafted("a\n\n");
  await page.keyboard.press("Backspace");
  await drafted("a\n");
  await page.keyboard.press("Backspace");
  await drafted("a");
  await page.keyboard.type("c");
  await drafted("ac");
  await close();
}, 45_000);

it("puts back what the app refuses, and takes what the app writes", async () => {
  const { page, editor, press, drafted, close } = await open("limit=5");
  await editor.click();
  await page.keyboard.type("abcdefg");
  await drafted("abcde");
  assert.strictEqual(await editor.textContent(), "abcde");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("X");
  await drafted("abcde");
  await page.waitForTimeout(100);
  assert.strictEqual(await editor.textContent(), "abcde");
  await page.keyboard.press("Backspace");
  await drafted("abce");
  await press("Replace");
  await drafted("from app");
  assert.strictEqual(await editor.textContent(), "from app");
  await close();
}, 45_000);

it("undoes typing, tokens and new lines, and nothing from before a sent message", async () => {
  const { page, editor, press, drafted, logged, close } = await open();
  await editor.click();
  await page.keyboard.type("hi ");
  await page.waitForTimeout(600);
  await press("Mention");
  await drafted("hi @ana ");
  await page.keyboard.type("there");
  await drafted("hi @ana there");
  await page.keyboard.press("ControlOrMeta+z");
  await drafted("hi @ana ");
  await page.keyboard.press("ControlOrMeta+z");
  await drafted("hi ");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await drafted("hi @ana ");
  await page.keyboard.type("you");
  await drafted("hi @ana you");
  await page.keyboard.press("Enter");
  await logged('sent "hi @ana you"');
  await drafted("");
  await page.keyboard.press("ControlOrMeta+z");
  await page.waitForTimeout(100);
  await drafted("");
  await close();
}, 45_000);

it("removes a token with one key, and copies its text", async () => {
  const { page, editor, press, drafted, close } = await open();
  await editor.click();
  await page.keyboard.type("ask ");
  await press("Mention");
  await drafted("ask @ana ");
  const copied = await page.evaluate(() => {
    getSelection()?.selectAllChildren(
      document.querySelector("[contenteditable]") ?? document.body,
    );
    const data = new DataTransfer();
    document.activeElement?.dispatchEvent(
      new ClipboardEvent("copy", { clipboardData: data, cancelable: true }),
    );
    return data.getData("text/plain");
  });
  assert.strictEqual(copied, "ask @ana ");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Backspace");
  await drafted("ask @ana");
  await page.keyboard.press("Backspace");
  await drafted("ask ");
  await page.keyboard.type("me");
  await drafted("ask me");
  await close();
}, 45_000);

it("reports text as an input method composes it, and waits to write", async () => {
  const { page, editor, drafted, lines, close } = await open("limit=2");
  await editor.click();
  const client = await page.context().newCDPSession(page);
  const compose = (text: string) =>
    client.send("Input.imeSetComposition", {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
  await compose("に");
  await drafted("に");
  await compose("にほん");
  await page.waitForTimeout(100);
  assert.strictEqual(await editor.textContent(), "にほん");
  await client.send("Input.insertText", { text: "日本" });
  await drafted("日本");
  assert.strictEqual(await editor.textContent(), "日本");
  await compose("ごがつ");
  await client.send("Input.insertText", { text: "五月" });
  await page.waitForTimeout(100);
  await drafted("日本");
  assert.strictEqual(await editor.textContent(), "日本");
  assert.deepStrictEqual(await lines(), []);
  await close();
}, 45_000);

it("sends a word still being composed, and starts empty after it", async () => {
  const { page, editor, press, drafted, logged, close } = await open();
  await editor.click();
  const client = await page.context().newCDPSession(page);
  await client.send("Input.imeSetComposition", {
    text: "hello",
    selectionStart: 5,
    selectionEnd: 5,
  });
  await drafted("hello");
  await press("Send");
  await logged('sent "hello"');
  await drafted("");
  await page.waitForTimeout(100);
  assert.strictEqual((await editor.textContent())?.trim(), "");
  await page.keyboard.type("next");
  await drafted("next");
  await close();
}, 45_000);

it("sends with Enter, not with nothing to send, and recalls what was sent", async () => {
  const { page, editor, drafted, logged, lines, close } = await open();
  await editor.click();
  await page.keyboard.type("  ");
  await page.keyboard.press("Enter");
  await page.keyboard.type("first");
  await page.keyboard.press("Enter");
  await logged('sent "first"');
  await page.keyboard.type("second");
  await page.keyboard.press("Enter");
  await logged('sent "second"');
  assert.strictEqual((await lines()).length, 2);
  await page.keyboard.type("half");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowUp");
  await drafted("second");
  await page.keyboard.press("ArrowUp");
  await drafted("  first");
  await page.keyboard.press("ArrowUp");
  await drafted("  first");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await drafted("second");
  await page.keyboard.press("ArrowDown");
  await drafted("half");
  await close();
}, 45_000);

it("makes a new line with Enter where that is asked, and sends with the button", async () => {
  const { page, editor, press, drafted, logged, close } = await open("touch");
  await editor.click();
  await page.keyboard.type("a");
  await page.keyboard.press("Enter");
  await page.keyboard.type("b");
  await drafted("a\nb");
  await press("Send");
  await logged(String.raw`sent "a\nb"`);
  await drafted("");
  await page.keyboard.type("still here");
  await drafted("still here");
  await page.keyboard.press("ControlOrMeta+Enter");
  await logged('sent "still here"');
  await close();
}, 45_000);

it("suggests at a trigger, and puts in a token by keyboard", async () => {
  const { page, editor, drafted, logged, lines, close } = await open();
  await editor.click();
  await page.keyboard.type("ask @");
  const list = page.getByRole("listbox", { name: "People" });
  await list.waitFor();
  await list.getByRole("group", { name: "Design" }).waitFor();
  assert.strictEqual(await editor.getAttribute("aria-multiline"), "true");
  const active = (name: string) =>
    page.waitForFunction((label) => {
      const id = document.activeElement?.getAttribute("aria-activedescendant");
      const option = document.querySelector(`[id="${id ?? ""}"]`);
      return (
        option?.textContent === label &&
        option.getAttribute("aria-selected") === "true"
      );
    }, name);
  await active("Ana Ruiz");
  await page.keyboard.press("ArrowUp");
  await active("Jun Park");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await active("Ben Cho");
  await page.keyboard.type("ana r");
  await page.keyboard.press("Enter");
  await drafted("ask @Ana Ruiz ");
  await logged("accepted @ Ana Ruiz");
  await list.waitFor({ state: "detached" });
  assert.isNull(await editor.getAttribute("aria-activedescendant"));
  await page.keyboard.type("/rem");
  await page.getByRole("option", { name: "remind" }).waitFor();
  await page.keyboard.press("Tab");
  await drafted("ask @Ana Ruiz /remind ");
  assert.isFalse((await lines()).some((line) => line.startsWith("sent")));
  await close();
}, 45_000);

it("closes the suggestions with Escape until the trigger is typed anew", async () => {
  const { page, editor, logged, close } = await open();
  await editor.click();
  await page.keyboard.type("@a");
  const list = page.getByRole("listbox");
  await list.waitFor();
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "detached" });
  await page.keyboard.type("n");
  await page.waitForTimeout(100);
  assert.strictEqual(await list.count(), 0);
  await page.keyboard.press("Enter");
  await logged('sent "@an"');
  await page.keyboard.type("@");
  await list.waitFor();
  await page.getByTestId("draft").click();
  await list.waitFor({ state: "detached" });
  await close();
}, 45_000);

it("waits for the app's answer, and ignores an answer to an older query", async () => {
  const { page, editor, drafted, lines, close } = await open("async");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).dispatchEvent("click");
  await editor.click();
  await page.keyboard.type("@");
  await page.getByRole("status").getByText("Searching…").waitFor();
  await page.keyboard.press("Enter");
  assert.isFalse((await lines()).some((line) => line.startsWith("sent")));
  await click("Answer");
  await page.getByRole("option", { name: "Ben Cho" }).waitFor();
  await page.keyboard.type("be");
  await page.waitForTimeout(200);
  await page.keyboard.press("Enter");
  await drafted("@be");
  await click("Late answer");
  await page.waitForTimeout(100);
  await page.keyboard.press("Enter");
  await drafted("@be");
  await click("Answer");
  await page.getByRole("option", { name: "Ana Ruiz" }).waitFor({
    state: "detached",
  });
  await page.keyboard.press("Enter");
  await drafted("@Ben Cho ");
  await page.keyboard.type("/zzz");
  await page.getByTestId("log").getByText("asked /zzz").waitFor();
  await click("Answer");
  await page.getByRole("status").getByText("No results").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  await click("Late answer");
  await page.waitForTimeout(100);
  assert.strictEqual(await page.getByRole("listbox").count(), 0);
  await close();
}, 45_000);

it("sends prose after a name no one has, without waiting for each answer", async () => {
  const { page, editor, logged, close } = await open("async");
  await editor.click();
  await page.keyboard.type("@zed");
  await page.getByTestId("log").getByText("asked @zed").waitFor();
  await page
    .getByRole("button", { name: "Answer", exact: true })
    .dispatchEvent("click");
  await page.waitForTimeout(100);
  await page.keyboard.type(" is out");
  await page.waitForTimeout(300);
  assert.isFalse(await page.getByText("Searching…").first().isVisible());
  await page.keyboard.press("Enter");
  await logged('sent "@zed is out"');
  await close();
}, 45_000);

it("accepts a suggestion pressed with the mouse and keeps the caret", async () => {
  const { page, editor, drafted, close } = await open();
  await editor.click();
  await page.keyboard.type("@");
  await page.getByRole("option", { name: "Cleo Diaz" }).hover();
  await page
    .locator('[role="option"][aria-selected="true"]', { hasText: "Cleo" })
    .waitFor();
  await page.getByRole("option", { name: "Cleo Diaz" }).click();
  await page.keyboard.type("hi");
  await drafted("@Cleo Diaz hi");
  await close();
}, 45_000);

it("scrolls the suggestions under a finger and accepts on a tap", async () => {
  const { page, editor, drafted, lines, close } = await open("", {
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await editor.tap();
  await page.keyboard.type("@");
  const list = page.getByRole("listbox");
  await list.waitFor();
  const box = await list.boundingBox();
  if (box === null) throw new Error("no list");
  const client = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: box.x + 40, y }],
    });
  const from = box.y + box.height - 20;
  await touch("touchStart", from);
  for (let step = 1; step <= 10; step += 1)
    await touch("touchMove", from - step * 15);
  await touch("touchEnd", 0);
  await page.waitForTimeout(300);
  assert.isAbove(await list.evaluate((node) => node.scrollTop), 50);
  assert.isFalse((await lines()).some((line) => line.startsWith("accepted")));
  await page.getByRole("option", { name: "Jun Park" }).tap();
  await drafted("@Jun Park ");
  assert.isTrue(
    await editor.evaluate((node) => node === document.activeElement),
  );
  await close();
}, 45_000);

it("turns a long paste into a token whose card puts the text back", async () => {
  const { page, editor, drafted, close } = await open();
  await editor.click();
  await paste(page, "two\r\nlines ");
  await drafted("two\nlines ");
  await paste(page, LONG);
  await drafted(`two\nlines ${LONG} `);
  const chip = editor.getByText(`10 lines, ${String(LONG.length)} chars`);
  await chip.click();
  const card = page.getByRole("dialog");
  await card.waitFor();
  await page.keyboard.press("Escape");
  await card.waitFor({ state: "detached" });
  await page.waitForTimeout(50);
  assert.isTrue(
    await editor.evaluate((node) => node === document.activeElement),
  );
  await page.keyboard.press("Alt+ArrowDown");
  await card.waitFor();
  await page.keyboard.press("Enter");
  await card.waitFor({ state: "detached" });
  await chip.waitFor({ state: "detached" });
  await drafted(`two\nlines ${LONG} `);
  await page.keyboard.type("!");
  await drafted(`two\nlines ${LONG}! `);
  await close();
}, 45_000);

it("hands over pasted and dropped files and, when asked, a long paste", async () => {
  const { page, editor, logged, drafted, close } = await open("paste=event");
  await editor.click();
  await paste(page, "", ["photo.png"]);
  await logged("files photo.png");
  await paste(page, LONG);
  await logged(`pasted ${String(LONG.length)}`);
  await drafted("");
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(["x"], "sales.csv"));
    return data;
  });
  for (const type of ["dragenter", "dragover", "drop"])
    await page
      .getByRole("button", { name: "sales.csv" })
      .dispatchEvent(type, { dataTransfer: transfer });
  await logged("files sales.csv");
  await close();
}, 45_000);

it("focuses the text at a press on a blank part, and shows the ring to the keyboard alone", async () => {
  const { page, editor, press, drafted, close } = await open("text=draft");
  const isFocused = () =>
    editor.evaluate((node) => node === document.activeElement);
  const ring = () =>
    page
      .locator(".astryx-chat-composer")
      .evaluate((root) =>
        [...root.querySelectorAll("*")].some(
          (node) =>
            node.contains(document.activeElement) &&
            getComputedStyle(node).outlineStyle === "solid",
        ),
      );
  const send = await page.getByRole("button", { name: "Send" }).boundingBox();
  if (send === null) throw new Error("no send button");
  await page.mouse.click(send.x - 60, send.y + 10);
  assert.isTrue(await isFocused());
  await page.waitForTimeout(100);
  assert.isFalse(await ring());
  await page.keyboard.type("ed");
  await drafted("drafted");
  await page.keyboard.press("Shift+Tab");
  assert.isFalse(await isFocused());
  await page.keyboard.press("Tab");
  assert.isTrue(await isFocused());
  await page.waitForTimeout(100);
  assert.isTrue(await ring());
  await press("Attach");
  assert.isFalse(await isFocused());
  await press("Focus");
  await page.waitForTimeout(100);
  assert.isTrue(await isFocused());
  await close();
}, 45_000);

it("takes no text while disabled, and still stops an answer", async () => {
  const { page, editor, press, drafted, logged, close } =
    await open("stop&text=draft");
  await press("Toggle");
  await page.locator('[contenteditable="false"][role="textbox"]').waitFor();
  await editor.focus();
  await page.keyboard.type("no");
  await drafted("draft");
  assert.strictEqual(await editor.getAttribute("aria-disabled"), "true");
  await press("Stop");
  await logged("stopped");
  await press("Toggle");
  await page.locator('[contenteditable="true"]').waitFor();
  await editor.click();
  await page.keyboard.press("End");
  await page.keyboard.type("ed");
  await drafted("drafted");
  await close();
}, 45_000);

it("folds the drawer and takes its files out of reach", async () => {
  const { page, close } = await open();
  await page.getByRole("button", { name: "Collapse Attachments" }).click();
  await page.getByRole("button", { name: "Expand Attachments" }).waitFor();
  await page
    .getByRole("button", { name: "sales.csv" })
    .waitFor({ state: "hidden" });
  await close();
}, 45_000);
