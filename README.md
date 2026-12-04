# astryx-effect

An unofficial port of [Astryx](https://github.com/meta/astryx) (MIT, Meta Platforms) to Effect UI view functions. Each function carries the Astryx component's name, props and look, and returns an Effect UI builder: `HStack(h, { gap: 2, vAlign: "center" }).children(...)`.

The styles are Astryx's own: the functions call its exported StyleX modules, such as `stack()` and `Text/text.stylex`, and set the `astryx-<component>` class and `data-*` attributes the neutral theme targets. Code copied from Astryx keeps Meta's copyright header and names the Astryx file and version it came from. Astryx's license is in [LICENSE](LICENSE).

This folder imports nothing from the app. `props.test.ts` checks each function's prop names and values against `vp run astryx component <Name>`. Each port exports `<Name>OmittedProps`, the Astryx props it leaves out, each with a rule (`react-runtime`, `out-of-scope` or `kit-owns-it`) and a reason; the test fails on an Astryx prop the port neither takes nor lists, and on a listed prop the port takes or Astryx no longer prints. A difference with no prop, such as a behavior, is written in the port's header under "Left out".

`vp run parity` checks the look. It draws every case in `parity/cases.ts` twice, once with Astryx's React components and once with these functions, on two pages with the same CSS, then screenshots each case on both and compares the pixels. A modal dialog's case draws alone on its page, and its screenshot is the whole viewport. It writes the screenshots and `summary.md` to `.parity/`, and exits 1 when any case differs. Add a case to the table when you port a component or a prop.

One difference from Astryx: the app's StyleX sits in `@layer app`, below the theme's `@layer astryx-theme`. A property the theme sets on a component, such as `Text`'s color through `data-color`, beats the same property in `xstyle`. Use `xstyle` for layout, as Astryx's docs advise, and a component prop for color and type.
