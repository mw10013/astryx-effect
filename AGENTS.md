# AGENTS.md

Use coder skill.

Write everything in Effect.

- Read `README.md` for how a port takes Astryx's props and the kit's behavior. A kit component's behavior is in the JSDoc of `node_modules/effect/src/ui/kit/<Name>.ts`.
- Each port gets its parity folder, `parity/components/<Name>/` (`parity/cases.ts` says how), and touches no shared parity file. A prop gets a case in that folder's `cases.ts`. Then run `vp test run` and `vp run parity`.
- The docs site deploys to Cloudflare as rigging's deployed stages (the coder skill's `deployed-stages.md`); `README.md` "Deploy" has what is this repo's own.

## Inspect the running site

- `vp run inspect` reads and drives this checkout's running docs site (`vp run dev`) through Effect UI's message log. Run it with no arguments to list its tools, then `vp run inspect <tool> '<json-args>'`.
- When an Effect UI page behaves wrong (a key does nothing, focus lands wrong, a popover or dialog acts up, state looks off), start the dev server and run `list_entries`, `get_chain` and `get_state` before changing code. Say in your report whether you used it and what it showed. It does not help with CSS or layout bugs; parity and browser tests cover those.
- The log lives in memory and is lost when the dev server restarts. Builds and the deployed site have no DevTools.
