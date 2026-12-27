import * as Cloudflare from "@alchemy.run/cloudflare";
import {
  deployedSecrets,
  requireStageEnv,
  stageProviders,
  stageState,
} from "@mw10013/rigging/cloudflare/deployed-stack";
import { workerNameOf } from "@mw10013/rigging/cloudflare/stage";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

import StageEnv from "./stacks/stage-env.ts";

/**
 * The docs site, prerendered by `vp run site:build` to `site/dist/` and served
 * by Cloudflare's asset layer alone: no Worker script runs.
 * `auto-trailing-slash` serves `/components/button` from
 * `components/button.html`, and a path no file matches gets `404.html` with
 * status 404.
 */
export class Website extends Cloudflare.Website.StaticSite<Website>()(
  "Website",
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const name = workerNameOf("astryx-effect", stage, "website");
    // Under exactOptionalPropertyTypes `name` takes no `undefined`, so it is
    // left out where it has none, and Alchemy names the Worker itself.
    return {
      ...(name === undefined ? {} : { name }),
      ...(stage === "staging"
        ? { domain: "astryx-effect.mw10013.com", workersDev: false }
        : {}),
      compatibility: { date: "2026-07-01" },
      command: "vp run site:build",
      outdir: "site/dist",
      assets: {
        htmlHandling: "auto-trailing-slash",
        notFoundHandling: "404-page",
      },
    };
  }),
) {}

/**
 * Providers, state store and `secrets` are rigging's, so a deployed stage runs
 * only from GitHub Actions or `rigging stage`.
 */
export default Alchemy.Stack(
  "astryx-effect",
  { providers: stageProviders, state: stageState, secrets: deployedSecrets },
  Effect.gen(function* () {
    yield* requireStageEnv(StageEnv);
    const website = yield* Website;
    return { websiteUrl: website.url.as<string>() };
  }),
);
