---
name: verify-astryx-effect
description: Prove astryx-effect behavior on the real surfaces. Covers the running docs site, driven by a Playwright CLI browser and read through `vp run inspect`, browser regression tests under `vp test run`, and look parity with `vp run parity`. Use it to reproduce a component bug (keyboard, focus, popup, state, look), to prove a fix holds, or to check a port before a PR.
---

# Verify astryx-effect

Every command runs from the checkout root. `vp run inspect <tool> '<json>'` and `vpx scripts/inspect.ts <tool> '<json>'` are the same tool. The commands below use the second, which prints no task banner. `features/README.md` is the map of user journeys. Open the matching feature file before you drive anything.

## Which check proves what

| Claim                                                           | Proof                                                                                                                                                                            |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A key, press, focus move or popup does the wrong thing          | Live site: drive it in the browser, then read the message log with `vp run inspect`. Then add a failing browser test, as in "Regression test" below.                             |
| A fix holds                                                     | The regression test fails before the fix and passes after it. The live journey shows the right messages and state. `vp test run` and `vp run parity --only <prefix>` still pass. |
| Something looks wrong: a token, spacing, color, glyph or layout | `vp run parity --only <case prefix>`. Parity can't type keys. It only forces `hover`, `focus-visible` and `active`.                                                              |
| Prop names match Astryx                                         | `vp test run src/props.test.ts`                                                                                                                                                  |

## Launch

```sh
vp run dev                                    # starts or adopts this checkout's server, prints JSON, exits
URL=$(node_modules/.bin/rigging server status dev | jq -r .url)   # e.g. http://localhost:5173/
RUN=repro-$(date +%Y%m%dT%H%M%S); mkdir -p .verify/$RUN; echo $RUN   # evidence folder, gitignored
B="vp exec playwright cli -s=verify"          # this checkout's browser session, from .playwright/
$B open "${URL}components/typeahead"          # starts a headless Chromium of its own
```

Shell variables don't survive between separate tool calls. Name `RUN` once, then set `URL`, `RUN`, `B` and `S` with their literal values at the top of every later call. `.verify/` is gitignored, so it is never committed.

The server is ready when `vp run dev` prints `"state": "running"` with a `url`. Never assume port 5173: each checkout's port is its own. Start the dev server with `vp run dev` only, because a raw `vp dev` is refused. If the server was already running when you started, note that, and leave it running at cleanup.

Pages are at `${URL}components/<slug>`, where the slug is the folder name under `site/showcase/`. A template is at `${URL}templates/<slug>/full`, from `site/templates/`. Each example on a page is one file under `site/showcase/<slug>/examples/`.

## Doctor

Run this first, and again whenever anything looks off:

```sh
node_modules/.bin/rigging server status dev | jq '{state, url, log}'   # state must be "running"
vpx scripts/inspect.ts list_sessions                                   # your page: "connected": true, "controllable": true
jq -r .version node_modules/effect/package.json; jq -r .dependencies.effect package.json   # the two must match
```

- `This checkout's dev server is not running` means you should run `vp run dev`.
- Two different Effect versions mean the install is stale, usually after a pull. Run `vp install`, then `vp run dev:stop` and `vp run dev`. A stale kit fails without an error: a prop the newer kit added is ignored, so journeys and browser tests disagree with the map.
- `has no effect-ui-devtools tag` or `did not answer` means you should read the `log` file from status, then run `vp run dev:stop` and `vp run dev`.
- No session, or `"connected": false`, means you should run `$B reload`. The log lives in memory, so a dev-server restart empties it, and so does each page load, which starts a new session.
- Each reload leaves the old sessions listed as `"connected": false`. Take the one that is connected. If more than one is connected, someone else has a tab open on this server too, so take the one whose `last` grows when you act.

## Drive the live site

First run the feature file's journey once as a baseline, before you change anything, and save what it returns. If it already disagrees with the feature file, that is your first finding.

Drive the page with Playwright `run-code`, using role locators with `exact: true`. Press keys through `page.keyboard`, so the real `keydown` handlers run:

```sh
$B --raw run-code 'async (page) => {
  const field = page.getByRole("combobox", { name: "City", exact: true });
  await field.click();
  await field.pressSequentially("a");
  await page.getByRole("listbox").waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  return [await field.inputValue(), await page.getByText(/^Picked:/).first().textContent()];
}'
```

- `$B snapshot` writes the ARIA tree to `.playwright-cli/` and prints its path. Grep it for `combobox "`, `button "` and similar to find handles.
- `run-code` has no imports, `require` or `process`. Return plain values, and wait on a locator or a `waitForFunction` rather than a fixed sleep.
- The kit moves focus on an animation frame, not synchronously. Right after a dialog or popover appears, `document.activeElement` is still `body` for about 40 ms. Wait for focus with `waitForFunction(() => document.activeElement?.<test>)` before you report a focus bug.
- `$B goto <url>`, `$B reload` and `$B press <key>` also exist. `vp exec playwright cli --help` lists the rest.

Then read what happened, with `S` set to the session from `list_sessions`:

```sh
vpx scripts/inspect.ts list_entries '{"session":"'$S'","filter":"messages","limit":20}'   # newest rows: seq, instance, path, label (message tag), causedBy
vpx scripts/inspect.ts get_entry   '{"session":"'$S'","seq":66}'      # the message (e.g. PressedInputKey key=ArrowDown), its source DOM event, and the props and Model it saw
vpx scripts/inspect.ts get_chain   '{"session":"'$S'","seq":67}'      # what led to it: its source event and the message that sent it
vpx scripts/inspect.ts get_state   '{"session":"'$S'","instance":7}'  # the Model now; add "at":<seq> for then
vpx scripts/inspect.ts diff_state  '{"session":"'$S'","seq":68}'      # what one update changed
vpx scripts/inspect.ts find_instances '{"session":"'$S'","selector":"[role=combobox]"}'  # which instance drew an element
```

- What a message caused shows in `list_entries`, as the rows whose `causedBy` is its seq.
- A key that logs no `Update` row either never reached a handler or was dropped by the handler for the current state. A kit handler drops a key when its props or Model say there is nothing to act on. To tell the two apart, `get_entry` the last row on that instance before the key, and read its `props` and `model` (for example `autoHighlight`, `active`, `open`). A row whose `changed` is `false` reached `update`, but the update did nothing.
- A port draws a kit component and passes it props. When the key dies inside the kit's instance, first check the props the port passed, in that `get_entry`, before you blame the kit.
- `dispatch` (on in this server) sends a message as if the app had. Use `get_message_schema` for its shape. A dispatched message proves what `update` does, never what a key press does. A user-path proof drives the browser.
- In an Effect UI behavior bug, run `list_entries`, `get_chain` and `get_state` before you change code, and say what they showed. Inspect can't see CSS or layout. Use parity for those.

## Regression test

Run the test file once before you add a case, so you know which cases already fail.

A keyboard or focus fix is proved by a browser test that fails before the fix. Copy the shape of `test/typeahead.test.ts` and its page `test/typeahead-client/index.html`. The page mounts the component with `mount` from `test/mount.ts` and writes the observable result to an `<output>`. The test opens that page with `clientPages` from `test/browser.ts`, drives it with Playwright, and asserts on roles, the input's value and the `<output>`. Add a new case to the existing test file, or a new `test/<name>.test.ts` and `test/<name>-client/`.

```sh
vp check                                                                                  # lint and types on the new test first, so the logged runs use its final text
vp test run test/typeahead.test.ts > .verify/$RUN/test-before.log 2>&1; echo "exit $?"   # before the fix: must fail, on your assertion
# fix the source
vp test run test/typeahead.test.ts > .verify/$RUN/test-after.log 2>&1; echo "exit $?"    # after: must pass
vp run test > .verify/$RUN/test-all.log 2>&1; echo "exit $?"                              # the tests whose files changed; `--all` is the whole suite, about 3 min
```

- A failure from a timeout or from a wrong locator is not a repro. Read the log, and make sure the failing line is the behavior assertion. If the bug leaves the UI open, don't wait for it to close. Assert the `<output>` once a pick had time to land, with `waitForFunction` on its text and a short timeout, and let a timeout fall through to that assertion.
- If you change the test after the before and after runs, run both again: revert the fix, run, restore it, run. The kept logs must come from the final test text.
- Assert what the user sees: roles, names, values and `<output>` text. Don't assert the component's internal Model.
- The banner `Astryx is not set up in this project yet` printed by `vp test run` is noise. Ignore it.
- There is no `.test-results/` here, so the log you redirect is the only record. Save it before you rerun.

## Parity

```sh
vp run parity --only typeahead > .verify/$RUN/parity.log 2>&1; echo "exit $?"   # about 20 s for one component; every case, 9 to 11 minutes on a 12-core Mac
cp .parity/summary.md .verify/$RUN/parity-summary.md
```

- Exit 0 means every case matched or differed only as its `expectedDiff` lists. The summary lists the declared differences with their reasons, and for each failing case what differs and the keys to declare if the port keeps it.
- `.parity/` is overwritten by each run. Only failing cases leave screenshots, as `.parity/<neutral|marker>/<case>.<astryx|effect>.png`. Copy out the ones you cite.
- Cases live in `parity/components/<Name>/cases.ts`. `--only` takes a component (`FormLayout`) or the start of a case id (`form-layout-`), in any case, or a comma-separated list of them, and fails listing the components when a name matches none. Check several components in one run (`--only Typeahead,Tokenizer`), not one run each. With no flag, `vp run parity` draws the cases the branch's changes reach, and `--all` draws every case. `vp run parity:gallery` shows every case live.

## Evidence

Everything you cite goes in `.verify/$RUN/`:

- the `run-code` script and its returned values, saved to a `.txt` file,
- the inspect output: `list_entries`, the `get_entry` of the key that matters (or of the last row before a key that logged none, which shows its props and Model), and `get_state`, with `"at"` for the moment before the key, saved as JSON with `> .verify/$RUN/<name>.json`,
- a screenshot of the end state: `$B screenshot --filename .verify/$RUN/<name>.png`,
- the test and parity logs.

A repro shows the key press and the wrong resulting state. A fix shows the same journey reaching the right state. The browser test must fail before the fix and pass after it, with both logs kept.

## Cleanup

```sh
$B close                  # this run's browser
vp run dev:stop           # only if this run started the server
```

Never kill processes by name, and never stop another checkout's server. Cleanup leaves `.verify/` alone.
