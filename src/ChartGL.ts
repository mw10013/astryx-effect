/** A scoped WebGL canvas in the chart's SVG mark layer. */

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";

import { GLGeometry, packVertices, type RGBA } from "./chartGLGeometry.ts";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./chartGLShaders.ts";
import { themeOf } from "./Theme.ts";

const Surface = Schema.Struct({
  geometry: GLGeometry,
  width: Schema.Number,
  height: Schema.Number,
  colors: Schema.Array(Schema.String),
  themeColors: Schema.Array(Schema.String),
  opacity: Schema.Number,
});
type Surface = typeof Surface.Type;
type SurfaceProps = Omit<Surface, "themeColors">;

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true) return shader;
  gl.deleteShader(shader);
  return null;
};

const createResources = (gl: WebGLRenderingContext) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (program !== null && vertex !== null && fragment !== null) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const buffer = gl.createBuffer();
  if (
    program === null ||
    buffer === null ||
    gl.getProgramParameter(program, gl.LINK_STATUS) !== true
  ) {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    return null;
  }
  return {
    program,
    buffer,
    position: gl.getAttribLocation(program, "a_position"),
    color: gl.getAttribLocation(program, "a_color"),
    resolution: gl.getUniformLocation(program, "u_resolution"),
    size: gl.getUniformLocation(program, "u_size"),
    opacity: gl.getUniformLocation(program, "u_opacity"),
  };
};

const customProperty = (color: string) =>
  /^var\(\s*(?<token>--[\w-]+)\s*\)$/u.exec(color)?.groups?.token;

const mountCanvas = (canvas: HTMLCanvasElement, initial: Surface) => {
  const fallback = canvas.nextElementSibling;
  const ready = (available: boolean) => {
    if (fallback instanceof HTMLElement) fallback.hidden = available;
    canvas.dataset.webgl = available ? "ready" : "unavailable";
  };
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true });
  if (gl === null) {
    ready(false);
    return undefined;
  }

  const probe = canvas.ownerDocument.createElement("span");
  canvas.append(probe);
  const pixel = canvas.ownerDocument.createElement("canvas");
  pixel.width = 1;
  pixel.height = 1;
  const context = pixel.getContext("2d", { willReadFrequently: true });
  const resolveColor = (color: string, themeColor: string): RGBA => {
    if (context === null) return [0, 0, 0, 1];
    // Resolve CSS on the canvas so local custom properties and color-scheme win.
    const token = customProperty(color);
    probe.style.color = "";
    probe.style.color =
      token === undefined || themeColor === ""
        ? color
        : `var(${token}, ${themeColor})`;
    context.fillStyle = "#000";
    context.fillStyle = getComputedStyle(probe).color;
    context.clearRect(0, 0, 1, 1);
    context.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 255] = context.getImageData(
      0,
      0,
      1,
      1,
    ).data;
    return [r / 255, g / 255, b / 255, a / 255];
  };

  let surface = initial;
  let resources = createResources(gl);
  let frame = 0;
  let resolution: MediaQueryList | undefined;
  const draw = () => {
    frame = 0;
    if (resources === null || gl.isContextLost()) {
      ready(false);
      return;
    }
    const { width, height, colors, themeColors, geometry, opacity } = surface;
    if (!(width > 0 && height > 0)) return;
    const bounds = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio;
    const pixelWidth = Math.max(1, Math.round(bounds.width * dpr));
    const pixelHeight = Math.max(1, Math.round(bounds.height * dpr));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    const palette = colors.map((color, i) =>
      resolveColor(color, themeColors[i] ?? ""),
    );
    const vertices = packVertices(geometry, palette);
    const size =
      geometry._tag === "dots"
        ? (geometry.diameter * canvas.height) / height
        : 0;

    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(resources.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, resources.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(resources.position);
    gl.vertexAttribPointer(resources.position, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(resources.color);
    gl.vertexAttribPointer(resources.color, 4, gl.FLOAT, false, 24, 8);
    gl.uniform2f(resources.resolution, width, height);
    gl.uniform1f(resources.size, size);
    gl.uniform1f(resources.opacity, opacity);
    if (geometry._tag !== "dots" || size > 0)
      gl.drawArrays(
        geometry._tag === "dots" ? gl.POINTS : gl.TRIANGLES,
        0,
        vertices.length / 6,
      );
    ready(true);
  };

  const redraw = () => {
    if (frame === 0) frame = requestAnimationFrame(draw);
  };
  const watchResolution = () => {
    resolution?.removeEventListener("change", watchResolution);
    resolution = window.matchMedia(
      `(resolution: ${String(window.devicePixelRatio)}dppx)`,
    );
    resolution.addEventListener("change", watchResolution);
    redraw();
  };
  const lost = (event: Event) => {
    event.preventDefault();
    resources = null;
    ready(false);
  };
  const restored = () => {
    resources = createResources(gl);
    redraw();
  };
  const size = new ResizeObserver(redraw);
  size.observe(canvas);
  const theme = new MutationObserver(redraw);
  for (
    let node = canvas.parentElement;
    node !== null;
    node = node.parentElement
  )
    theme.observe(node, {
      attributeFilter: ["class", "style", "data-theme", "data-astryx-theme"],
    });
  const systemMode = window.matchMedia("(prefers-color-scheme: dark)");
  systemMode.addEventListener("change", redraw);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  watchResolution();

  return {
    update: (next: Surface) => {
      surface = next;
      redraw();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      theme.disconnect();
      resolution?.removeEventListener("change", watchResolution);
      systemMode.removeEventListener("change", redraw);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      if (resources !== null) {
        gl.deleteBuffer(resources.buffer);
        gl.deleteProgram(resources.program);
      }
      if (!gl.isContextLost())
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      probe.remove();
    },
  };
};

const DrawChartGL = Mount.make(
  "DrawChartGL",
  { args: Surface },
  (canvas: HTMLCanvasElement, args, changes) =>
    Effect.acquireUseRelease(
      Effect.sync(() => mountCanvas(canvas, args)),
      (mounted) =>
        mounted === undefined
          ? Effect.void
          : Stream.runForEach(changes, (next) =>
              Effect.sync(() => {
                mounted.update(next);
              }),
            ),
      (mounted) =>
        Effect.sync(() => {
          mounted?.dispose();
        }),
    ).pipe(Effect.as(Component.noop)),
);

export const ChartGL = <M>(
  h: Html.H<M>,
  surface: SurfaceProps,
  label: string,
) => {
  const theme = themeOf(h);
  const themeColors = surface.colors.map((color) => {
    const token = customProperty(color);
    return token === undefined ? "" : theme.token(token);
  });
  return h.foreignObject
    .attrs({
      width: String(surface.width),
      height: String(surface.height),
      "pointer-events": "none",
    })
    .children(
      h.canvas
        .attr("xmlns", "http://www.w3.org/1999/xhtml")
        .attr("aria-hidden", "true")
        .style({
          width: "100%",
          height: "100%",
          display: "block",
          position: "absolute",
          inset: "0",
        })
        .onMount(DrawChartGL({ ...surface, themeColors })),
      h.div
        .attr("xmlns", "http://www.w3.org/1999/xhtml")
        .attr("hidden", "")
        .style({
          position: "relative",
          padding: "4px",
          color: "var(--color-text-primary)",
          backgroundColor: "var(--color-background-surface)",
        })
        .children(`${label} cannot be drawn because WebGL is unavailable.`),
    );
};
