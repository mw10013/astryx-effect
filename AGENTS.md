# AGENTS.md

Use coder skill.

Write everything in Effect, scripts and CLIs included (`effect/cli`).

- `src/` holds the components, one file per Astryx component. Read `README.md` for how a port takes Astryx's props and the kit's behavior.
- `src/` imports only Astryx, StyleX, Effect, `d3-shape` and `d3-array`, and its own files. Glyphs come from any icon library's `.svg`, read with `svg` from `src/glyph.ts`.
- When you port a component, add its folder `parity/components/<Name>/`: `cases.ts` registers its node kinds and exports its `cases`, and `astryx.ts` and `effect.ts` draw those kinds (`NodeRegistry` in `parity/cases.ts` and `Renderers` in `parity/astryx.ts` and `parity/effect.ts` say how). It may import from `parity/shared/` and edits no shared file. For a prop, add its case to the folder's `cases.ts`. Then run `vp test run` and `vp run parity`.
- Read Astryx's props with `vp run astryx component <Name>`, and a kit component's behavior in the JSDoc of `node_modules/effect/src/ui/kit/<Name>.ts`.
- The docs site deploys to Cloudflare as rigging's deployed stages (the coder skill's `deployed-stages.md`); `README.md` "Deploy" has what is this repo's own.

## Inspect the running site

- `vp run inspect` reads and drives this checkout's running docs site (`vp run dev`) through Effect UI's message log. Run it with no arguments to list the tools, then `vp run inspect <tool> '<json-args>'`.
- Use it to see which messages fired and why (`list_entries`, `get_chain`), the state at any step (`get_state`, `diff_state`), or to send a message (`dispatch`).
- When an Effect UI page behaves wrong (a key does nothing, focus lands wrong, a popover or dialog acts up, state looks off), start the dev server and run `list_entries`, `get_chain` and `get_state` before changing code. Say in your report whether you used it and what it showed. It does not help with CSS or layout bugs; parity and browser tests cover those.
- It only reaches this checkout's dev server, whose DevTools server takes a port named by the checkout's path. The log lives in memory and is lost when the dev server restarts. Builds and the deployed site have no DevTools.
