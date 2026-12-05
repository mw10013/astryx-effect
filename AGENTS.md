# AGENTS.md

Use coder skill.

Write everything in Effect, scripts and CLIs included (`effect/cli`).

- `src/` holds the components, one file per Astryx component. Read `README.md` for how a port takes Astryx's props and the kit's behavior.
- `src/` imports only Astryx, StyleX, Effect, Lucide and its own files.
- When you port a component, add its folder `parity/components/<Name>/`: `cases.ts` registers its node kinds and exports its `cases`, and `astryx.ts` and `effect.ts` draw those kinds (`NodeRegistry` in `parity/cases.ts` and `Renderers` in `parity/astryx.ts` and `parity/effect.ts` say how). It may import from `parity/shared/` and edits no shared file. For a prop, add its case to the folder's `cases.ts`. Then run `vp test run` and `vp run parity`.
- Read Astryx's props with `vp run astryx component <Name>`, and a kit component's behavior in the JSDoc of `node_modules/effect/src/ui/kit/<Name>.ts`.
- The docs site deploys to Cloudflare as rigging's deployed stages (the coder skill's `deployed-stages.md`); `README.md` "Deploy" has what is this repo's own.
