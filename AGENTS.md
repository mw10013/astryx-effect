# AGENTS.md

Use coder skill.

Write everything in Effect.

- Read `README.md` for how a port takes Astryx's props and the kit's behavior. A kit component's behavior is in the JSDoc of `node_modules/effect/src/ui/kit/<Name>.ts`.
- Each port gets its parity folder, `parity/components/<Name>/` (`parity/cases.ts` says how), and touches no shared parity file. A parity case covers what the port's own styles draw: a look prop's values and states. A prop the port passes through to the kit gets no parity case; when it needs proof, use a DOM or geometry test under `test/`. Then run `vp test run` and `vp run parity`.
- When a PR touches a port a user can act on, run `vp run behavior --only <Name>`. `behavior/README.md` says how a port is registered and what a failure means.
- The docs site deploys to Cloudflare as rigging's deployed stages (the coder skill's `deployed-stages.md`); `README.md` "Deploy" has what is this repo's own.

## Inspect the running site

- `vp run inspect` reads and drives this checkout's running docs site (`vp run dev`) through Effect UI's message log. Run it with no arguments to list its tools, then `vp run inspect <tool> '<json-args>'`.
- When an Effect UI page behaves wrong (a key does nothing, focus lands wrong, a popover or dialog acts up, state looks off), start the dev server and run `list_entries`, `get_chain` and `get_state` before changing code. Say in your report whether you used it and what it showed. It does not help with CSS or layout bugs; parity and browser tests cover those.
- The log lives in memory and is lost when the dev server restarts. Builds and the deployed site have no DevTools.

## Rules and what enforces them

A rule a check enforces needs no prose above; the check's message names the fix. When an agent repeats a mistake, add its rule here with the highest check that can catch it.

| Rule                                                                                 | Enforced by                                                                                                         |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `src/` imports only Astryx, StyleX, Effect, `d3-shape`, `d3-array` and its own files | `no-restricted-imports` override in `vite.config.ts` (`vp lint`)                                                    |
| `src/` formats and collates text in `LOCALE` from `src/locale.ts`                    | `astryx/locale` in `scripts/lint/astryx.ts` (`vp lint`)                                                             |
| The site draws an Astryx component through its port, never Astryx's own styles       | `no-restricted-imports` override for `site/**` (`vp lint`)                                                          |
| A parity folder imports no other component's folder                                  | `no-restricted-imports` override (`vp lint`)                                                                        |
| Each parity folder has `cases.ts`, `astryx.ts` and `effect.ts`                       | `test/repo-layout.test.ts`                                                                                          |
| An element that holds a control has a `.key` when a sibling can come or go           | `test/focus-siblings.test.ts`; add a new port's siblings to its page                                                |
| Each script is an `effect/cli` Command run by `NodeRuntime`                          | `test/repo-layout.test.ts`                                                                                          |
| A port takes each Astryx prop or lists it in `<Name>OmittedProps`                    | `src/props.test.ts`                                                                                                 |
| A port a user can act on is a behavior subject, exempt or pending                    | `test/behavior.test.ts`                                                                                             |
| An `expectedDiff` names only a difference a user sees on every machine               | Nothing: `vp run parity` notes a declared case that matches. Drop the declaration once it matches on every platform |
| Use `vp run inspect` before changing code for an Effect UI behavior bug              | Nothing: a judgment call; say in the report whether you used it                                                     |
