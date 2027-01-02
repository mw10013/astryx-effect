# astryx-effect

An unofficial port of [Astryx](https://github.com/meta/astryx) (MIT, Meta Platforms) to Effect UI view functions. Each function carries the Astryx component's name, props and look, and returns an Effect UI builder: `HStack(h, { gap: 2, vAlign: "center" }).children(...)`.

The docs site, with a live example of each component, is <https://astryx-effect.mw10013.com>.

Start a page from a template, not from a blank file. Ours are in `site/templates/`, each a folder to copy, and the docs site draws each at `/templates/<slug>`. For a page we have no template for, find Astryx's closest one and print it:

```sh
vp run astryx build "checkout page"                  # suggests templates and components for an idea
vp run astryx template checkout-wizard --skeleton    # a template's layout alone
vp run astryx template checkout-wizard               # its whole source
```

What they print is React, so keep its frame, spacing and component names and write it with this repo's components. Skip the `astryx init` and `pnpm add` steps they suggest, and give `template` no path, since a path writes the React file.

The styles are Astryx's own: the functions call its exported StyleX modules, such as `stack()` and `Text/text.stylex`, and set the `astryx-<component>` class and `data-*` attributes the neutral theme targets. Code copied from Astryx keeps Meta's copyright header and names the Astryx file and version it came from. Astryx's license is in [LICENSE](LICENSE).

Layout and presentational components (Stack, Text, Card, Banner, Spinner, Icon, CodeBlock) port Astryx's API, but for the props each lists in its `<Name>OmittedProps`. An interactive component is the Effect UI kit's component with Astryx's look: its behavior is the kit's, taken as it is, so its behavior props, events and parts come straight from the kit module (`effect/ui/kit/Button`'s `props` and `onPress`), and only its look props (`label`, `variant`, `size`, `isLoading`) keep Astryx's names and values. A disabled `Button` is natively disabled and leaves the tab order unless `props.focusableWhenDisabled` keeps it; `isLoading` is the kit's pending state, disabled and focusable. There is no behavior parity: the kit owns behavior. Before writing or changing a port, read [docs/effect-ui.md](docs/effect-ui.md), which says how to use the kit and what is left to fix.

The components live in `src/`. `src/props.test.ts` checks each function's prop names and values against `vp run astryx component <Name>`, an interactive component's look props only; the kit's own props are listed as omitted with rule `kit-owns-it`. Each port exports `<Name>OmittedProps`, the Astryx props it leaves out, each with a rule (`react-runtime`, `out-of-scope` or `kit-owns-it`) and a reason; the test fails on an Astryx prop the port neither takes nor lists, and on a listed prop the port takes or Astryx no longer prints. A difference with no prop, such as a behavior, is written in the port's header under "Left out".

`vp run parity` checks the look. It draws every case twice, once with Astryx's React components and once with these functions, on two pages with the same CSS, and compares what each paints: the text, boxes, lines, borders, rings, shadows and icon outlines that Chromium's layout reports. A failure is a difference you can put in one sentence: this thing is drawn on one side only, or both sides draw it but its place, size, text, color, border, corner, shadow, ring or icon shape differs by more than a set limit. Where the check can't read a thing, such as a photo or a chart on a canvas, a visible patch that differs is the failure. The limits are in [scripts/lib/parity-facts/limits.ts](scripts/lib/parity-facts/limits.ts): a thing may stand three quarters of a pixel off, and a color may differ by about one just-noticeable step. Both pages draw on the same machine, so its fonts and rasterizer are the same on both sides.

Each case loads on its own page, so its result does not hang on the cases before it, and draws with two sets of icons: the neutral theme's and one marker glyph, so a port that draws a glyph some other way than through the icon registry differs. After each dark capture, the check switches the same page to light, waits for animations to settle and compares fresh layout facts and pictures. Charts load again in light because an open Astryx tooltip can retain the previous palette. The light result adds `.light` to the case id. A modal dialog's case draws alone on its page. A case with a `state` (`hover`, `focus-visible` or `active`) gets it on the control its `target` names: hover and active are forced through CDP, focus is real keyboard focus, so each side's focus handlers run. A state that opens a popover can then focus a control inside it, `focusInside`, by its name. A case that names a `viewport` width, such as `AppShell`'s phone layout below 768px, draws on pages loaded at that width; every other case draws at 1280. By default the check draws only the cases the branch's changes reach: the build's module graph traces each file the branch changes under `src/` and `parity/components/` to the component folders that import it, and a change it can't trace, such as the harness, `parity/shared` or a dependency, draws every case. `--all` takes every case, for a dependency upgrade or a release. Either way a case that passed before with the same files isn't drawn again ([What a run leaves out](#what-a-run-leaves-out)); `--fresh` draws it. A case that shows no glyph on either side draws once, since its marker drawing would be the same.

It writes `summary.md`, `facts.json` (how many things each case compared) and the two pictures of each failing case to `.parity/`, and exits 1 when a case fails. A case passes when each of its differences is one its `expectedDiff` lists. An `expectedDiff` gives the reason for what the port keeps, such as the kit's behavior, and the key of each difference, one entry for each time it occurs; `summary.md` prints the keys of a failing case ready to copy. When the same behavior has different color keys in light, `lightDifferences` gives its complete light list. Each theme is judged separately. A difference it doesn't list fails, and so does a listed one that no longer occurs. A `pictures differ` entry also sets `maxPatchPixels`, the measured patch pixels times 1.5, rounded up to a multiple of 10, and the case fails above it. `on: "darwin"` or `on: "linux"` keeps a declaration to one system, for a difference only its fonts show. Where one kept behavior has other keys in each system's fonts, `differences` is `{ darwin: [...], linux: [...] }`, and a run reads its own system's list. A case that draws nothing on either side says `drawsNothing: true`. No declaration covers a page error, a color the check can't read, a state a page never reaches or an error in the check itself.

The check doesn't catch:

- A change of 1px or less, or only a faint one, in what only the pictures judge: photos, canvases, masks, filters, CSS highlights, and what covers what. A photo dimmed by less than about 15% passes. So does a change in one of these at most 2px thick inside a text.
- A piece of an icon that moves by less than a pixel, or the round ends of a stroke up to 3px wide.
- A border, outline or shadow that one side alone draws, when it is at most 8 levels of 255 from what the other side shows there.
- The underline, letter spacing or `-webkit-text-fill-color` of an input's text.
- A different font whose text has the same width.
- Motion.
- Text smoothing, on purpose.
- In a declared case: a listed thing that moves further or grows, more things that join a listed move, anything new inside a box that is listed as drawn by one side only, and any change that only the pictures judge, inside a listed thing or within 4px of it. Keys carry no sizes and no counts.
- Anything no case draws.

A component's cases live in its own folder, `parity/components/<Name>/` (`parity/cases.ts` says how), which the pages gather, so a port touches no shared file. Astryx's charts draw from the source that the `@astryxdesign/charts` canary package ships, since charts is published only as a canary, whose peer is the matching core canary.

One difference from Astryx: the consuming app's StyleX sits in `@layer app`, below the theme's `@layer astryx-theme`. A property the theme sets on a component, such as `Text`'s color through `data-color`, beats the same property in `xstyle`. Use `xstyle` for layout, as Astryx's docs advise, and a component prop for color and type. StyleX's `debug` stays off in dev: its keys (`color-k<hash>`) differ from those Astryx was built with, so `stylex.props` would keep a port's rule beside the Astryx rule that should replace it, and `@layer app` would win.

## Setup

An app installs this repo from GitHub beside `effect`, `@stylexjs/stylex` and `@stylexjs/unplugin`, and adds `astryxEffect()` to its Vite plugins:

```ts
import { astryxEffect } from "astryx-effect/vite";

export default defineConfig({
  plugins: [astryxEffect()],
});
```

It compiles the components with StyleX as Astryx was built: `debug` off, class names prefixed `app` so they never share a name with `astryx.css`'s `x<hash>` classes, and every rule in `@layer app.priorityN`. The app's stylesheet orders that layer below the theme, `@layer reset, astryx-base, app, astryx-theme;`, so the theme's rules win. StyleX's `dev` follows Vite's command, on when serving and off in a build. In a build, StyleX writes its rules into the client's stylesheet alone, after Vite's own CSS step, though a server environment compiles the components too.

In dev, `astryxEffect()` serves StyleX's stylesheet, `/virtual:stylex.css`, ahead of StyleX's own middleware, which rebuilds it from every rule on each request. It rebuilds only when StyleX's rule store's `version` moves, as it does with each transform that adds or drops rules, and it builds with `Error.stackTraceLimit` at 0: StyleX's media query parser creates an `Error` for each alternative that fails, and `@babel/core` raises the limit to 50 for the whole process. A request then takes about a millisecond, and a rebuild about 30 ms, where StyleX's takes over half a second.

`astryxEffect()` also sets every Vite environment's dependency optimization, the browser's and each server's, such as a Cloudflare Worker's dev render, whatever its name:

- It excludes this package, so StyleX compiles the components. StyleX excludes it itself only in the `client` and `ssr` environments.
- It includes the components' `effect/*` imports. Vite never optimizes an import made from inside `node_modules`, so they would load raw beside the app's optimized `effect`: two Effects, whose states don't encode for each other.
- It includes React. Astryx exports CodeBlock's `tokenize` only beside its React `CodeBlock`, and React is CommonJS, which a Worker's runner can't load raw. It names React through Astryx, `astryx-effect > @astryxdesign/core > react`, since React is Astryx's peer and an app that renders no React of its own can't resolve it from its root. A build drops React, but warns that it ignores React's `"use client"` directives.
- With Effect UI DevTools among the plugins, it includes `@effect/ui-devtools` in the client. DevTools adds its overlay to the page's head, where Vite finds its dependency only on the first page, and reloads it.

### A server that renders its own pages

`effect/ui/html/HtmlServerVite` serves pages from the app's `index.html`, so Vite builds the client from it and adds its tags. A server that writes its own page, such as a Cloudflare Worker under Alchemy's or Cloudflare's Vite plugin, names its client instead:

```ts
astryxEffect({
  client: { entry: "src/entry.client.ts", styles: "src/styles.css" },
});
```

The server imports the page's files from `virtual:astryx-effect/client` and adds `astryx-effect/vite-client` to `compilerOptions.types`:

```ts
import { head, script, styles } from "virtual:astryx-effect/client";

const page = (html: string) => `<!doctype html>
<html>
  <head>
    ${head}
    ${styles.map((href) => `<link rel="stylesheet" href="${href}" />`).join("")}
  </head>
  <body>
    <div id="app">${html}</div>
    <script type="module" src="${script}"></script>
  </body>
</html>`;
```

- A build builds the client first, its entry and stylesheet as inputs, then hands the server their built URLs. The host's own build then builds the server and skips the client it finds built. `head` is empty.
- In dev, `script` and `styles` are the sources, and `head` is what Vite's HTML transforms add to a page: Vite's client, StyleX's dev stylesheet and runtime, and the DevTools tags when its plugin runs. DevTools adds its tag only once it has started its server, when Vite opens its WebSocket, and Cloudflare's plugin loads the Worker, and with it `head`, before that, in its own `configureServer`. Once the dev server listens, `astryxEffect()` reads the head again and reloads the Worker's modules if it changed. A stylesheet edit swaps in place. An edit to a module only the server loads reloads the page, since the browser's HMR never hears of it.
- The client's stylesheet holds the StyleX rules of the modules the client imports. A view only the server draws has none, so the client imports every view it hydrates.

## Icons

`Icon` takes a glyph from any icon library, or a meaning by name, as Astryx's `Icon` does.

A glyph is the library's own `.svg` file, read with `svg(source)` from `src/glyph.ts` into a `Glyph`. It keeps the `<svg>`'s own paint, so a fill set draws solid and a stroke set keeps its stroke width. Read each glyph once, at module level:

```ts
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { X as XSvg } from "lucide-static";

const X = svg(XSvg);

Icon(h, { icon: X, size: "sm" });
```

For a recoverable parse failure, use `parseSvg(source)` from the same module. It returns `Result.Result<Glyph, UnreadableSvgError>`. The `svg` helper throws the same error for invalid static glyphs. Both expect trusted SVG sources.

A name, such as `close`, `chevronDown` or `numberInput:stepperDown`, draws the glyph the registry holds for it, else Astryx's built-in fallback, in Astryx's sized `<span>`. Every port draws its chevrons, checks, status and close glyphs this way, so a theme's glyphs reach every component. A name nothing holds draws nothing, as in Astryx.

An app applies a theme's glyphs once, with `registerIcons`, in a module that both its server entry and its client entry import. The site's is `site/icons.ts`, imported by `site/App.ts`:

```ts
import { registerIcons } from "astryx-effect/icons.ts";
import { neutralIcons } from "astryx-effect/neutralIcons.ts";

registerIcons(neutralIcons);
```

`src/neutralIcons.ts` and `src/fallbackIcons.ts` are generated from Astryx by `vp run icons`, and `test/icons.test.ts` fails when they drift. A table registered later overrides an earlier one name by name.

`registerIcons` sets one table for every view the process draws, so an entry that registers a different table from the other entry mismatches at hydration. For two themes' glyphs on one page, give each `Theme` its own.

Both parity pages apply the neutral theme: the Astryx page imports `@astryxdesign/theme-neutral`, and the port's page registers `neutralIcons`. `vp run parity` also draws every case with each page registering one marker glyph for every name instead, so a port that draws a glyph some other way than through the registry differs.

The site and the parity pages take Lucide's glyphs from `lucide-static`, pinned to the version the Astryx side's `lucide-react` draws.

## Themes

The page's own theme is a stylesheet import and the `data-astryx-theme` and `data-theme` the app writes on `<html>`. `Theme` draws a part of a page in another one:

```ts
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { neutralIcons } from "astryx-effect/neutralIcons.ts";
import { builtTheme, defineTheme, Theme } from "astryx-effect/Theme.ts";

const neutral = builtTheme(neutralTheme, { icons: neutralIcons });
const canvas = defineTheme({ name: "canvas", color: { accent: "#7C3AED" } });

Theme(h, {
  theme: neutral,
  mode: appearance,
  view: (h) =>
    Theme(h, { theme: canvas, mode: "light", view: (h) => editor(h) }),
});
```

- Content is `view: (h) => …`, drawn with the `h` it is given. That `h` carries the theme's glyphs and indicators, and `themeOf(h)`, `themeNameOf(h)` and `syntaxThemeOf(h)` read it. Content built with the outer `h` gets the colors only.
- Your own component inside a `Theme` starts from its own `h`. To draw the theme's glyphs there, list `reads: scopeReads` and draw with `scoped(h)`, both from `astryx-effect/scope.ts`.
- `defineTheme` puts its stylesheet in the page's `<head>`, on the server too. An app that mounts with `head: false` adds `theme.css()` itself. A built theme's stylesheet is the app's to import.
- A text type, text color, icon variant or indicator a theme adds is declared as in Astryx, by augmenting `CustomTextTypes`, `TextColorMap`, `IconVariantMap` or `IndicatorMap`.
- `MediaTheme` draws content over a photo or a colored surface, and `SyntaxTheme` sets the colors of the code inside it. Both take `view` too.

## Bars over the viewport's edges

An app that floats a bar over an edge of the viewport says so once, and popups and toasts keep clear of it:

```ts
LayerProvider(h, {
  inset: { blockEnd: "var(--player-height)" },
  view: (h) => ToastViewport(h, { view: () => page(h) }),
});
```

Numbers are pixels and strings are CSS lengths. As in a `Theme`, content is drawn with the `h` it is given, and your own component inside draws its popups with `scoped(h)`.

## Internationalization

`InternationalizationProvider` sets a region's BCP 47 locale and reading direction. Draw the region's components with the `h` passed to its `view`. Calendar, DateInput, DateRangeInput, DateTimeInput and TimeInput use that locale for formatting. Their translated picker labels cover Arabic, French and Spanish, with English defaults. Other ports keep their English defaults and their existing per-string props, such as `closeButtonLabel` and `emptySearchText`. The default locale outside a provider is `en` on both server and browser.

## Testing an app's view

`HtmlScene.make` fails on a mount the test never names, and many ports put one on their elements. Import the mount from the port's file and acknowledge it with `expectMount`, which matches its name and args:

```ts
import { TouchPress } from "astryx-effect/Button.ts";
import { AimEntrance } from "astryx-effect/Dialog.ts";

scene.expectMount(AimEntrance()).expectMount(TouchPress());
```

When several elements have the same mount, pass a locator for one of them first: `expectMount(locator, TouchPress())`.

## What a run leaves out

`vp run test` and `vp run parity` leave out what passed before with the same inputs, and say how much that was. A test file's inputs are the modules it imports, the browser page it opens with that page's modules, and the files it names through [test/inputs.ts](test/inputs.ts). A parity case's are its component folders, what they and the two pages import, and the harness. Both add `package.json`, `tsconfig.json`, what is installed, the Node version and the machine. Passes are kept by content in the main checkout's `.cache/passes/`, which every worktree shares, so a new worktree starts with them. A failure is never kept, nor a pass whose files changed during the run, and a pass is used for 14 days.

What is installed counts by pnpm's lockfile, so a file edited by hand in `node_modules` goes unseen. To try such an edit use `vp test run` and `vp run parity --only <name>`, which always run and store nothing.

A test that reads a file without importing it must name it with `recordInputs` or `recordFolders`, or a change to that file won't run it. `test/repo-layout.test.ts` fails when one doesn't.

A slow test file can call `overlapTests` from [test/browser.ts](test/browser.ts), which runs its tests five at a time. Its tests then can't share state they change, hang on how fast a pointer moves, or use the global `expect`: wait with `vi.waitFor`.

## Commands

```sh
vp install
vp check                                  # format, lint and types
vp run test                               # the tests whose files changed since they passed
vp run test --all                         # every test, as `vp test run` does
vp test run <file>                        # one test file, whatever has changed
vp run parity                             # look parity against Astryx's React components, for the cases the branch's changes reach
vp run parity --all                       # every case, for a dependency upgrade or a release
vp run parity --all --fresh               # and draws the ones that passed before too
vp run parity --only <name>[,<name>]      # each a component (`FormLayout`) or a case id prefix (`chart-bar`), in any case; fails when one matches none
vp run parity:gallery                     # every parity case live, side by side
vp run astryx:style-diff <from> <to>      # Astryx StyleX changes the ports copy
vp run astryx component <Name>            # an Astryx component's props
vp run icons                              # src/fallbackIcons.ts and src/neutralIcons.ts, from Astryx
vp run dev                                # the docs site (dev:status, dev:logs, dev:stop)
vp run inspect                            # the running docs site's Effect UI message log
vp run site:build                         # the docs site, prerendered to site/dist/
```

The docs site in `site/` draws one page per component with this repo's components. A page is a folder, `site/showcase/<slug>/`: its `index.ts` exports `showcase`, whose examples each name a file, `examples/<Component><Variant>.ts`, shown verbatim under Code. An example is a view function of `h`, or an `Html.component` with no props when it has state. The site finds the folders itself; `test/site.test.ts` renders every example on the server.

## Deploy

The docs site is <https://astryx-effect.mw10013.com>. It has one deployed stage, rigging's `staging`: a push to `main` deploys it to Cloudflare through GitHub Actions. Alchemy (`alchemy.run.ts`) deploys an assets-only Worker, `astryx-effect-website-staging`: Cloudflare's asset layer serves `site/dist/` and answers a missing page with `404.html`. The domain is the site's only address: `workersDev: false` turns off the Worker's `workers.dev` and preview URLs.

```sh
vp run stage up staging     # write the stage's token and repository secret from .env.staging, then deploy
vp run stage check staging  # read only: the plan, the CI stack, the last deploy run
vp run stage wait staging   # wait for the deploy run of main's head
```

`vp run stage --help` lists the rest, and `src/cloudflare/deployed-stage.ts` in [rigging](https://github.com/mw10013/rigging) has the source. The site reads no issued values, so `stacks/stage-env.ts` declares no fields, but `up` and `check` still read `.env.staging`: keep an empty one in the main checkout. It is gitignored.

Steps only the owner can take: set `CLOUDFLARE_API_TOKEN` with Account API Tokens Edit and `CLOUDFLARE_ACCOUNT_ID` on the laptop, and sign `gh` in with the `repo` scope, because `up` makes the stage's account-owned deploy token, `rigging astryx-effect staging`, and writes the repository secret `RIGGING_STAGING` with them. Run `vp run stage up staging` from a clean checkout of `main` at `origin/main`; it starts the deploy in Actions and follows it. `vp run stage workflow` writes `.github/workflows/rigging-deploy.yml`: never edit it by hand. That file also names a `production` branch, which this repo does not have.

The history before this repo's first commit comes from the `astryx-effect/` folder of xnotes, split out with `git subtree split`.
