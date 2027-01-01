import { assert, it } from "@effect/vitest";
import {
  type BrowserContextOptions,
  type Locator,
  type Page,
  webkit,
} from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("chat-composer");
const newWebKitPage = clientPages("chat-composer", webkit);

// On a Mac, Home and End scroll a text box and leave its caret where it was.
const mac = process.platform === "darwin";
const LINE_START = mac ? "Meta+ArrowLeft" : "Home";
const LINE_END = mac ? "Meta+ArrowRight" : "End";
const TEXT_START = mac ? "Meta+ArrowUp" : "Control+Home";
const TEXT_END = mac ? "Meta+ArrowDown" : "Control+End";

const open = async (
  query = "",
  options?: BrowserContextOptions,
  pages = newPage,
) => {
  const page = await pages(options);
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
  await editor.filter({ hasText: /^abcde$/u }).waitFor({ timeout: 3000 });
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("X");
  await drafted("abcde");
  await editor.filter({ hasText: /^abcde$/u }).waitFor({ timeout: 3000 });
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
  await page.keyboard.press(LINE_START);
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
        option.getAttribute("aria-disabled") !== "true" &&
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
  await active("remind");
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
  assert.isFalse((await lines()).some((line) => line.startsWith("sent")));
  await click("Answer");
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
  await page.keyboard.press(LINE_END);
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

const compose = async (page: Page) => {
  const client = await page.context().newCDPSession(page);
  return {
    compose: (text: string) =>
      client.send("Input.imeSetComposition", {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      }),
    commit: (text: string) => client.send("Input.insertText", { text }),
  };
};

it("keeps an Enter until the answer, unless the text changes first", async () => {
  const { page, editor, drafted, logged, lines, close } = await open("async");
  const answer = () =>
    page
      .getByRole("button", { name: "Answer", exact: true })
      .dispatchEvent("click");
  await editor.click();
  await page.keyboard.type("@ben");
  await logged("asked @ben 4");
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Backspace");
  await logged("asked @be 5");
  await answer();
  await page.getByRole("option", { name: "Ben Cho" }).waitFor();
  await drafted("@be");
  await page.keyboard.type("n");
  await logged("asked @ben 6");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  await answer();
  await drafted("@Ben Cho ");
  await page.keyboard.type("/zzz");
  await logged("asked /zzz 10");
  await page.keyboard.press("Enter");
  await answer();
  await page.getByRole("status").getByText("No results").waitFor();
  assert.isFalse((await lines()).some((line) => line.startsWith("sent")));
  await close();
}, 45_000);

it("closes with Escape before there is anything to show", async () => {
  const { page, editor, logged, close } = await open("async");
  await editor.click();
  await page.keyboard.type("@");
  await logged("asked @ 1");
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Answer", exact: true })
    .dispatchEvent("click");
  await page.waitForTimeout(200);
  assert.strictEqual(await page.getByRole("listbox").count(), 0);
  await close();
}, 45_000);

it("copies nothing from the start of a line that begins with a token", async () => {
  const { page, editor, press, drafted, close } = await open("text=ab");
  await editor.click();
  await press("Mention");
  await drafted("ab@ana ");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+Enter");
  await drafted("ab\n@ana ");
  const selected = await editor.evaluate((node) => {
    const holder = [...node.childNodes].find(
      ({ textContent }) => textContent === "\uFEFF",
    );
    if (holder !== undefined)
      getSelection()?.setBaseAndExtent(holder, 0, holder, 1);
    return getSelection()?.toString();
  });
  assert.strictEqual(selected, "\uFEFF");
  const isNativeCopy = await editor.evaluate((node) =>
    node.dispatchEvent(
      new ClipboardEvent("copy", {
        clipboardData: new DataTransfer(),
        cancelable: true,
      }),
    ),
  );
  assert.isFalse(isNativeCopy);
  await close();
}, 45_000);

it("takes text at the start of a line that begins with a token", async () => {
  const { page, editor, press, drafted, close } = await open("text=ab");
  await editor.click();
  await page.keyboard.press(LINE_START);
  await page.keyboard.press("ArrowRight");
  await press("Mention");
  await drafted("a@ana b");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("QW");
  await drafted("a\nQW@ana b");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await drafted("a\n@ana b");
  const coalesced = await page.evaluateHandle(() => {
    document.dispatchEvent(new Event("selectionchange"));
    const controller = new AbortController();
    document.addEventListener(
      "selectionchange",
      (event) => {
        event.stopImmediatePropagation();
      },
      {
        capture: true,
        signal: controller.signal,
      },
    );
    return controller;
  });
  await page.keyboard.press(LINE_END);
  await page.keyboard.press(LINE_START);
  await coalesced.evaluate((controller) => {
    controller.abort();
    document.dispatchEvent(new Event("selectionchange"));
  });
  const { compose: write, commit } = await compose(page);
  await write("に");
  await commit("日");
  await drafted("a\n日@ana b");
  await page.keyboard.press("Backspace");
  await paste(page, "in");
  await drafted("a\nin@ana b");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await drafted("a@ana b");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("x");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Delete");
  await page.keyboard.type("y");
  await drafted("a\ny@ana b");
  for (let at = 0; at < 3; at += 1) await page.keyboard.press("Backspace");
  await drafted("@ana b");
  await page.keyboard.type("z");
  await drafted("z@ana b");
  await close();
}, 45_000);

it("crosses the start of such a line with one press each way", async () => {
  const { page, editor, press, drafted, close } = await open("text=ab");
  await editor.click();
  await page.keyboard.press(LINE_END);
  await page.keyboard.press("Shift+Enter");
  await press("Mention");
  await drafted("ab\n@ana ");
  await page.keyboard.press(LINE_START);
  await page.waitForTimeout(50);
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(50);
  await page.keyboard.type("1");
  await drafted("ab1\n@ana ");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(50);
  await page.keyboard.type("2");
  await drafted("ab1\n2@ana ");
  await close();
}, 45_000);

it("changes nothing while disabled, but copies", async () => {
  const { page, editor, press, drafted, close } = await open("text=draft");
  await editor.click();
  await page.keyboard.press(LINE_END);
  await page.keyboard.type("s");
  await drafted("drafts");
  await press("Toggle");
  await page.locator('[contenteditable="false"][role="textbox"]').waitFor();
  await editor.focus();
  await page.evaluate(() => {
    getSelection()?.selectAllChildren(
      document.querySelector('[role="textbox"]') ?? document.body,
    );
  });
  const clip = (type: string) =>
    editor.evaluate((node, name) => {
      const data = new DataTransfer();
      if (name === "paste") data.setData("text/plain", "CLIP");
      node.dispatchEvent(
        new ClipboardEvent(name, { clipboardData: data, cancelable: true }),
      );
      return data.getData("text/plain");
    }, type);
  assert.strictEqual(await clip("copy"), "drafts");
  await clip("paste");
  await clip("cut");
  for (const key of ["ControlOrMeta+z", "Shift+Enter", "Enter", "ArrowUp"])
    await page.keyboard.press(key);
  await press("Mention");
  await page.waitForTimeout(100);
  await drafted("drafts");
  assert.strictEqual(await editor.textContent(), "drafts");
  await close();
}, 45_000);

it("goes on after a write ends a composition", async () => {
  const { page, editor, press, drafted, logged, close } = await open();
  await editor.click();
  const input = await compose(page);
  await input.compose("hello");
  await press("Send");
  await logged('sent "hello"');
  await drafted("");
  await page.keyboard.type("next");
  await page.keyboard.press("Enter");
  await logged('sent "next"');
  await drafted("");
  await input.compose("@cle");
  await page.getByRole("option", { name: "Cleo Diaz" }).click();
  await drafted("@Cleo Diaz ");
  await press("Replace");
  await drafted("from app");
  assert.strictEqual(await editor.textContent(), "from app");
  await editor.click();
  await page.keyboard.press("Enter");
  await logged('sent "from app"');
  await close();
}, 45_000);

it("shows a draft of the app's at once while a word is composed", async () => {
  const { page, editor, drafted, close } = await open();
  await editor.click();
  const input = await compose(page);
  await input.compose("wor");
  await drafted("wor");
  await page.getByRole("button", { name: "Replace" }).dispatchEvent("click");
  await drafted("from app");
  assert.strictEqual(await editor.textContent(), "from app");
  await input.compose("d");
  await drafted("from appd");
  await close();
}, 45_000);

it("undoes a composed word at once", async () => {
  const { page, editor, drafted, close } = await open();
  await editor.click();
  await page.keyboard.type("a");
  const input = await compose(page);
  for (const text of ["n", "に", "にほん"]) {
    await input.compose(text);
    await page.waitForTimeout(600);
  }
  await input.commit("日本");
  await drafted("a日本");
  await page.keyboard.press("ControlOrMeta+z");
  await drafted("a");
  await close();
}, 45_000);

it("puts dropped text where it was dropped", async () => {
  const { page, editor, drafted, close } = await open("text=hello world");
  await editor.click();
  await page.keyboard.press(LINE_END);
  const at = await editor.evaluate((node) => {
    const range = document.createRange();
    const text = node.firstChild;
    if (text === null) throw new Error("no text");
    range.setStart(text, 3);
    const { x, y, height } = range.getBoundingClientRect();
    return { x, y: y + height / 2 };
  });
  const link = await page.getByRole("link", { name: "A link" }).boundingBox();
  if (link === null) throw new Error("no link");
  await page.mouse.move(link.x + 5, link.y + 5);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y, { steps: 8 });
  await page.mouse.up();
  await drafted("helhttps://example.com/lo world");
  await page.keyboard.type("!");
  await drafted("helhttps://example.com/!lo world");
  await close();
}, 45_000);

it("keeps the caret on the line a token goes at the end of", async () => {
  const { page, editor, press, drafted, close } = await open();
  await press("Lines");
  await drafted("ask \nthanks");
  await editor.click();
  await page.keyboard.press(TEXT_START);
  await page.keyboard.press(LINE_END);
  await page.keyboard.type("@ana");
  await page.getByRole("option", { name: "Ana Ruiz" }).click();
  await drafted("ask @Ana Ruiz \nthanks");
  await page.keyboard.type("for help");
  await drafted("ask @Ana Ruiz for help\nthanks");
  await close();
}, 45_000);

// WebKit puts the caret at the end of the line above the empty one.
it.each([
  ["Chromium", newPage],
  ["WebKit", newWebKitPage],
] as const)(
  "scrolls to the empty line a new line makes in a full box in %s",
  async (_, pages) => {
    const { page, editor, drafted, close } = await open("", undefined, pages);
    await editor.click();
    await paste(page, "1\n2\n3\n4");
    await page.keyboard.press("Shift+Enter");
    await drafted("1\n2\n3\n4\n");
    const hidden = () =>
      editor.evaluate(
        (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
      );
    assert.isBelow(await hidden(), 5);
    await page.keyboard.press("ControlOrMeta+a");
    await paste(page, "1\n2\n3\n4\n5\n");
    assert.isBelow(await hidden(), 5);
    await close();
  },
  45_000,
);

it("draws a token again when the app changes it, and keeps undo", async () => {
  const { page, editor, press, drafted, close } = await open();
  await press("Uploading");
  await editor.getByText("uploading").waitFor();
  await editor.click();
  await page.keyboard.press(LINE_END);
  await page.keyboard.type("!");
  await drafted("see sales.csv now!");
  await page
    .getByRole("button", { name: "Done", exact: true })
    .dispatchEvent("click");
  await editor.getByText("done").waitFor();
  assert.strictEqual(await editor.getByText("uploading").count(), 0);
  await editor.click();
  await page.keyboard.press("ControlOrMeta+z");
  await drafted("see sales.csv now");
  assert.strictEqual(await editor.textContent(), "see done now");
  await close();
}, 45_000);

it("sends once for two presses, and again for a retry", async () => {
  const busy = await open();
  await busy.editor.click();
  await busy.page.keyboard.type("once");
  await busy.drafted("once");
  await busy.editor.evaluate((node) => {
    for (let press = 0; press < 2; press += 1)
      node.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", cancelable: true }),
      );
  });
  await busy.logged('sent "once"');
  await busy.drafted("");
  await busy.page.waitForTimeout(100);
  assert.deepStrictEqual(await busy.lines(), ['sent "once"']);
  await busy.close();
  const kept = await open("keep");
  await kept.editor.click();
  await kept.page.keyboard.type("again");
  await kept.page.keyboard.press("Enter");
  await kept.logged('sent "again"');
  await kept.page.keyboard.press("Enter");
  await kept.page.waitForTimeout(200);
  assert.deepStrictEqual(await kept.lines(), ['sent "again"', 'sent "again"']);
  await kept.close();
}, 45_000);

it("starts undo anew after a send, and keeps it over refusals", async () => {
  const sent = await open();
  await sent.editor.click();
  await sent.page.keyboard.type("secret");
  await sent.page.keyboard.press("ControlOrMeta+a");
  await sent.page.keyboard.press("Backspace");
  await sent.drafted("");
  await paste(sent.page, "hello");
  await sent.page.keyboard.press("Enter");
  await sent.logged('sent "hello"');
  await sent.page.keyboard.press("ControlOrMeta+z");
  await sent.page.waitForTimeout(100);
  await sent.drafted("");
  await sent.close();
  const refused = await open("limit=2");
  await refused.editor.click();
  await refused.page.keyboard.type("ab");
  await refused.page.evaluate(() => {
    for (const text of ["c", "d"]) {
      const data = new DataTransfer();
      data.setData("text/plain", text);
      document.activeElement?.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
      );
    }
  });
  await refused.page.waitForTimeout(100);
  assert.strictEqual(await refused.editor.textContent(), "ab");
  await refused.page.keyboard.press("ControlOrMeta+z");
  await refused.drafted("");
  await refused.close();
}, 45_000);

it("takes files before text, but the text of copied cells", async () => {
  const { page, editor, drafted, logged, close } = await open("accept");
  await editor.click();
  await paste(page, "sales.csv", ["sales.csv"]);
  await logged("files sales.csv");
  await drafted("");
  await paste(page, "photo.png", ["photo.png"]);
  await logged("invalid-type photo.png");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "14\t32");
    data.setData("text/html", "<table><td>14<td>32</table>");
    data.items.add(new File(["x"], "image.png", { type: "image/png" }));
    document.activeElement?.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
    );
  });
  await drafted("14\t32");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "report.csv");
    data.setData("text/html", "<a href='/report.csv'>report.csv</a>");
    data.items.add(new File(["x"], "report.csv", { type: "text/csv" }));
    document.activeElement?.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
    );
  });
  await logged("files report.csv");
  await drafted("14\t32");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Attach", exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: "week.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("1"),
  });
  await logged("files week.csv");
  await close();
}, 45_000);

it("shows that a file can be dropped", async () => {
  const { page, close } = await open();
  const drag = async (type: string) => {
    const transfer = await page.evaluateHandle(() => {
      const data = new DataTransfer();
      data.items.add(new File(["x"], "sales.csv"));
      return data;
    });
    await page
      .locator(".astryx-chat-composer")
      .dispatchEvent(type, { dataTransfer: transfer });
  };
  const over = page.locator(".astryx-chat-composer[data-drag-over]");
  await drag("dragenter");
  await over.waitFor();
  await drag("dragleave");
  await over.waitFor({ state: "detached" });
  await close();
}, 45_000);

it("runs an insert from before the editor is there", async () => {
  const { drafted, close } = await open("early");
  await drafted("early");
  await close();
}, 45_000);

it("tells a screen reader that a pasted text opens, and with which key", async () => {
  const { page, editor, close } = await open();
  await editor.click();
  await paste(page, LONG);
  const chip = editor.getByRole("button", {
    name: /Alt\+Down Arrow opens it/u,
  });
  await chip.waitFor();
  assert.strictEqual(
    await chip.getAttribute("aria-keyshortcuts"),
    "Alt+ArrowDown",
  );
  await close();
}, 45_000);

for (const [name, options] of [
  ["a desktop", { viewport: { width: 1280, height: 720 } }],
  [
    "a phone",
    {
      viewport: { width: 390, height: 700 },
      hasTouch: true,
      isMobile: true,
    },
  ],
] as const)
  it(`keeps the last message and itself in view in a layout on ${name}`, async () => {
    const { page, editor, drafted, close } = await open("layout", options);
    const last = page.getByText("Message 29", { exact: true });
    const composer = page.locator(".astryx-chat-composer");
    const boxOf = async (locator: Locator) => {
      const box = await locator.boundingBox();
      if (box === null) throw new Error("not drawn");
      return box;
    };
    const isInView = async (visible: number) => {
      await page.waitForTimeout(300);
      const message = await boxOf(last);
      const frame = await boxOf(composer);
      assert.isAtMost(message.y + message.height, frame.y);
      assert.isAtMost(frame.y + frame.height, visible);
      assert.isAtLeast(frame.x, 0);
      assert.isAtMost(frame.x + frame.width, options.viewport.width);
    };
    const { height } = options.viewport;
    await isInView(height);
    const { height: small } = await boxOf(composer);
    await editor.click();
    await paste(page, "1\n2\n3\n4\n5\n6");
    await drafted("1\n2\n3\n4\n5\n6");
    await isInView(height);
    assert.isAbove((await boxOf(composer)).height, small + 60);
    await page.getByRole("button", { name: "Collapse Attachments" }).click();
    await isInView(height);
    await page.getByRole("button", { name: "Expand Attachments" }).click();
    await isInView(height);
    await editor.click();
    await page.keyboard.press(TEXT_END);
    await page.keyboard.type(" @");
    const list = page.getByRole("listbox");
    await list.waitFor();
    const isListInView = async (visible: number) => {
      await page.waitForTimeout(300);
      const box = await boxOf(list);
      assert.isAtLeast(box.y, 0);
      assert.isAtLeast(box.x, 0);
      assert.isAtMost(box.x + box.width, options.viewport.width);
      assert.isAtMost(box.y + box.height, visible);
    };
    await isListInView(height);
    if (name === "a phone") {
      const visible = 420;
      await page.evaluate((shown) => {
        const viewport = window.visualViewport;
        if (viewport === null) throw new Error("no visual viewport");
        Object.defineProperty(viewport, "height", {
          configurable: true,
          get: () => shown,
        });
        viewport.dispatchEvent(new Event("resize"));
      }, visible);
      await isInView(visible);
      await isListInView(visible);
    }
    await page.getByRole("option", { name: "Ana Ruiz" }).click();
    await drafted("1\n2\n3\n4\n5\n6 @Ana Ruiz ");
    await close();
  }, 45_000);
