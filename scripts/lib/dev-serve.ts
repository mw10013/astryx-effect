import { NodeSocketServer } from "@effect/platform-node";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

/** A free port for this checkout's DevTools server, whose plugin needs it up front. */
export const devtoolsPort = NodeSocketServer.make({
  port: 0,
  host: "127.0.0.1",
}).pipe(
  Effect.map(({ address }) => ("port" in address ? address.port : undefined)),
  Effect.scoped,
);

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
