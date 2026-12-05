# AGENTS.md

Use coder skill.

Write everything in Effect, scripts and CLIs included (`effect/cli`).

- `src/` holds the components, one file per Astryx component. Read `README.md` for how a port takes Astryx's props and the kit's behavior.
- `src/` imports only Astryx, StyleX, Effect, Lucide and its own files.
- When you port a component or a prop, add its case to `parity/cases.ts`, then run `vp test run` and `vp run parity`.
- Read Astryx's props with `vp run astryx component <Name>`, and a kit component's behavior in the JSDoc of `node_modules/effect/src/ui/kit/<Name>.ts`.
- The docs site deploys to Cloudflare as rigging's deployed stages (the coder skill's `deployed-stages.md`); `README.md` "Deploy" has what is this repo's own.
