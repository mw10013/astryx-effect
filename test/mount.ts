import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Component from "effect/ui/Component";
import * as BrowserHost from "effect/ui/html/BrowserHost";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

export const mount = <Model, Msg, Events, V extends View.Elements>(
  component: Component.Members<
    string,
    object,
    Model,
    Msg,
    Events,
    Html.Host,
    V
  > &
    BrowserHost.HtmlRoot<V>,
  services: Layer.Layer<never> = Layer.empty,
) => {
  const container = document.querySelector("#mounted");
  if (container === null) throw new Error("no #mounted");
  BrowserHost.mount(component, {}, container, {
    head: false,
    key: "page",
  }).pipe(Layer.provide(services), Layer.launch, Effect.runFork);
};
