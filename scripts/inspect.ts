#!/usr/bin/env vpx
import { execFile } from "node:child_process";
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { app } from "@mw10013/rigging/core/app";
import * as McpClient from "effect/ai/McpClient";
import * as McpProtocol from "effect/ai/McpProtocol";
import * as Argument from "effect/cli/Argument";
import * as Command from "effect/cli/Command";
import * as Console from "effect/Console";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import { devtoolsUrlOf } from "#scripts/lib/dev-serve.ts";

class InspectUnavailableError extends Data.TaggedError(
  "InspectUnavailableError",
)<{ readonly message: string }> {}

class InspectUsageError extends Data.TaggedError("InspectUsageError")<{
  readonly message: string;
}> {}

const Status = Schema.fromJsonString(
  Schema.Struct({ state: Schema.String, url: Schema.NullOr(Schema.String) }),
);

/** This checkout's dev server URL, from `rigging server status dev`, which exits 3 unless it runs. */
const devServerUrl = Effect.callback<string, InspectUnavailableError>(
  (resume) => {
    execFile(
      path.join(app().root, "node_modules/.bin/rigging"),
      ["server", "status", "dev"],
      (_error, stdout) => {
        const status = Schema.decodeUnknownOption(Status)(stdout);
        resume(
          Option.isSome(status) &&
            status.value.state === "running" &&
            status.value.url !== null
            ? Effect.succeed(status.value.url)
            : Effect.fail(
                new InspectUnavailableError({
                  message:
                    "This checkout's dev server is not running: start it with vp run dev.",
                }),
              ),
        );
      },
    );
  },
);

const pageDevtoolsUrl = Effect.fn("Inspect.pageDevtoolsUrl")(function* () {
  const page = yield* devServerUrl;
  const html = yield* HttpClient.get(page).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap((response) => response.text),
    Effect.mapError(
      () =>
        new InspectUnavailableError({
          message: `${page} did not answer: see vp run dev:logs, then vp run dev:stop and vp run dev.`,
        }),
    ),
  );
  const url = devtoolsUrlOf(html);
  if (url === undefined)
    return yield* new InspectUnavailableError({
      message: `${page} has no effect-ui-devtools tag: DevTools did not start. See vp run dev:logs, then vp run dev:stop and vp run dev.`,
    });
  return url;
});

const Arguments = Schema.fromJsonString(
  Schema.Record(Schema.String, Schema.Unknown),
);

const run = Effect.fn("Inspect.run")(function* (
  name: Option.Option<string>,
  json: Option.Option<string>,
) {
  const url = yield* pageDevtoolsUrl();
  const call = Effect.gen(function* () {
    const client = yield* McpClient.McpClient;
    const tools = yield* client.listTools();
    if (Option.isNone(name) || name.value === "list") {
      for (const tool of tools)
        yield* Console.log(
          `${tool.name}  ${tool.description?.split("\n")[0] ?? ""}`,
        );
      return;
    }
    const tool = tools.find((candidate) => candidate.name === name.value);
    if (tool === undefined)
      return yield* new InspectUsageError({
        message: `No tool ${name.value}. vp run inspect list names them.`,
      });
    const args = yield* Option.match(json, {
      onNone: () => Effect.succeed({}),
      onSome: (raw) =>
        Schema.decodeUnknownEffect(Arguments)(raw).pipe(
          Effect.mapError(
            () =>
              new InspectUsageError({
                message: `The arguments are not a JSON object: ${raw}`,
              }),
          ),
        ),
    });
    const result = yield* client.callTool({ tool, arguments: args });
    const text = result.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("\n");
    if (result.isError === true) {
      yield* Console.error(text);
      yield* Effect.sync(() => {
        process.exitCode = 1;
      });
      return;
    }
    yield* Console.log(
      result.structuredContent === undefined
        ? text
        : JSON.stringify(result.structuredContent, null, 2),
    );
  });
  yield* call.pipe(
    Effect.provide(
      McpClient.layerHttp({
        name: "astryx-effect-inspect",
        version: "1.0.0",
        protocol: McpProtocol.v2025_11_25,
        url: `${url}/mcp`,
      }),
    ),
  );
});

Command.make(
  "inspect",
  {
    tool: Argument.String("tool").pipe(
      Argument.withDescription(
        "The tool to call; list (the default) lists them",
      ),
      Argument.optional,
    ),
    args: Argument.String("args").pipe(
      Argument.withDescription(
        "The tool's arguments as a JSON object, such as '{\"limit\":5}'",
      ),
      Argument.optional,
    ),
  },
  ({ tool, args }) => run(tool, args),
).pipe(
  Command.withDescription(
    "Inspect or drive this checkout's running page through its Effect UI DevTools server, found from the page",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(
    ["InspectUnavailableError", "InspectUsageError", "McpClientError"],
    (error) =>
      Console.error(error.message).pipe(
        Effect.andThen(
          Effect.sync(() => {
            process.exitCode = 1;
          }),
        ),
      ),
  ),
  Effect.provide([NodeServices.layer, FetchHttpClient.layer]),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
