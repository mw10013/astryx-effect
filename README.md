# astryx-effect

An unofficial port of [Astryx](https://github.com/meta/astryx) (MIT, Meta Platforms) to Effect UI view functions. Each function carries the Astryx component's name, props and look, and returns an Effect UI builder: `HStack(h, { gap: 2, vAlign: "center" }).children(...)`.

The styles are Astryx's own: the functions call its exported StyleX modules, such as `stack()` and `Text/text.stylex`, and set the `astryx-<component>` class and `data-*` attributes the neutral theme targets. Code copied from Astryx keeps Meta's copyright header and names the Astryx file and version it came from. Astryx's license is in [LICENSE](LICENSE).

This folder imports nothing from the app. `props.test.ts` checks each function's prop names and values against `vp run astryx component <Name>`.

One difference from Astryx: the app's StyleX sits in `@layer app`, below the theme's `@layer astryx-theme`. A property the theme sets on a component, such as `Text`'s color through `data-color`, beats the same property in `xstyle`. Use `xstyle` for layout, as Astryx's docs advise, and a component prop for color and type.
