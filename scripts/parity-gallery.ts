#!/usr/bin/env vpx
/**
 * Serves parity/gallery.html, which draws every parity case
 * live with Astryx and with the port side by side, and prints its URL. It
 * runs until stopped, on its own Vite server.
 *
 *   vp run parity:gallery
 */
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";

import { parityServer } from "./lib/parity-server.ts";

const run = Effect.fn("ParityGallery.run")(function* () {
  const base = yield* parityServer;
  yield* Console.log(`Parity gallery: ${new URL("gallery.html", base).href}`);
  return yield* Effect.never;
}, Effect.scoped);

Command.make("parity-gallery", {}, () => run()).pipe(
  Command.withDescription(
    "Serve the parity gallery, every case live with Astryx and the port side by side",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag("ParityServerError", (error) =>
    Console.error(error.message).pipe(
      Effect.andThen(
        Effect.sync(() => {
          process.exitCode = 1;
        }),
      ),
    ),
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
