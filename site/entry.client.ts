import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as BrowserRouter from "effect/ui/html/BrowserRouter";
import * as HtmlHydrate from "effect/ui/html/HtmlHydrate";
import type * as Renderer from "effect/ui/Renderer";
import * as Router from "effect/ui/Router";

import { App } from "./App.ts";
import { AppRoute } from "./routes.ts";

// HtmlServer.serializeState wrote it. Hydration decodes each path with its
// own Schemas and builds a path fresh when it fails, so the parse needs no
// Schema of its own.
const state = JSON.parse(
  document.querySelector("#state")?.textContent ?? "{}",
) as Renderer.State;

const container = document.querySelector("#app");
if (container === null) throw new Error("index.html has no #app");

const Main = HtmlHydrate.hydrate(
  App,
  Router.props(AppRoute),
  container,
  state,
).pipe(
  Layer.provide(
    BrowserRouter.layer({ routes: AppRoute, base: import.meta.env.BASE_URL }),
  ),
);

Layer.launch(Main).pipe(Effect.runFork);
