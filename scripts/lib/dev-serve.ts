import { NodeSocketServer } from "@effect/platform-node";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

class DevtoolsPortError extends Data.TaggedError("DevtoolsPortError")<{
  readonly message: string;
}> {}

/**
 * Where a checkout's DevTools port search starts: a port from 20000 to 29999 named by the
 * checkout's root, below macOS's ephemeral range, so two checkouts, or the OS, rarely share one.
 */
const devtoolsPortFrom = (root: string) => {
  let hash = 0;
  for (const char of root)
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return 20_000 + (hash % 10_000);
};

const isFree = (port: number) =>
  NodeSocketServer.make({ port, host: "127.0.0.1" }).pipe(
    Effect.scoped,
    Effect.isSuccess,
  );

/** The first free port from the one `root` names, for this checkout's DevTools server. */
export const devtoolsPort = Effect.fn("DevServe.devtoolsPort")(function* (
  root: string,
) {
  const start = devtoolsPortFrom(root);
  for (let port = start; port < start + 100; port++)
    if (yield* isFree(port)) return port;
  return yield* new DevtoolsPortError({
    message: `no free DevTools port from ${String(start)}`,
  });
});

const DevtoolsMeta = Schema.fromJsonString(
  Schema.Struct({ url: Schema.String }),
);

/**
 * The DevTools server URL in a page's `<meta name="effect-ui-devtools">` tag,
 * which `DevToolsVite` adds only once its server holds the port, or `undefined`.
 */
export const devtoolsUrlOf = (html: string) => {
  const content =
    /<meta name="effect-ui-devtools" content="(?<content>[^"]*)"/u.exec(html)
      ?.groups?.content;
  if (content === undefined) return undefined;
  return Option.getOrUndefined(
    Schema.decodeUnknownOption(DevtoolsMeta)(
      content.replaceAll("&quot;", '"').replaceAll("&amp;", "&"),
    ),
  )?.url;
};
