import { baseRestrictions, lint } from "@mw10013/rigging/core/lint/rules";
import stylex from "@stylexjs/unplugin";
import { defineConfig, type PluginOption } from "vite-plus";

/** `src/` ships to apps, so a component file reaches only the port's own deps. */
const componentImports = {
  ...baseRestrictions,
  paths: [
    ...baseRestrictions.paths,
    {
      name: "@astryxdesign/core/Layer/layerViewportInset.stylex",
      message:
        "Astryx ships its `defineConsts` compiled away, so StyleX leaves a `var()` nothing defines. Import ./layerViewportInset.stylex.ts, the copy.",
    },
  ],
  patterns: [
    ...baseRestrictions.patterns,
    {
      group: [
        "*",
        "!effect/**",
        "!@astryxdesign/core",
        "!@astryxdesign/core/**",
        "!@stylexjs/stylex",
        "!d3-shape",
        "!d3-array",
        "!./*",
      ],
      message:
        "A component in src/ imports only Astryx (@astryxdesign/core), StyleX (@stylexjs/stylex), Effect (effect/*), d3-shape, d3-array and its own files (./). A glyph is an icon library's .svg read with `svg` from src/glyph.ts by the app, not imported here.",
    },
  ],
};

/** A parity folder is one component's; what folders share is `parity/shared/`. */
const parityFolderImports = {
  ...baseRestrictions,
  patterns: [
    ...baseRestrictions.patterns,
    {
      regex: "^#parity/components/",
      message:
        "A parity folder imports from parity/shared/ and the root parity files, never another component's folder. Move what two folders share into parity/shared/.",
    },
  ],
};

/**
 * The docs site draws Astryx's components through the ports. From Astryx itself
 * it takes only theme tokens and Stack's `stackItem`, which lay out a page.
 */
const siteImports = {
  ...baseRestrictions,
  patterns: [
    ...baseRestrictions.patterns,
    {
      group: [
        "@astryxdesign/core",
        "@astryxdesign/core/**",
        "!@astryxdesign/core/theme/**",
        "!@astryxdesign/core/Stack/stackItem.stylex",
      ],
      message:
        "The site draws an Astryx component with its port, astryx-effect/<Name>.ts, never from Astryx's own styles. If the component has no port yet, port it in src/ first (README.md), then draw it here. Only theme tokens (@astryxdesign/core/theme/*) and Stack's stackItem may come from Astryx.",
    },
  ],
};

const BEHAVIOR_TEST = "test/behavior.test.ts";

export default defineConfig({
  fmt: { printWidth: 80, sortImports: true },
  lint: {
    ...lint,
    jsPlugins: [
      ...lint.jsPlugins,
      { name: "astryx", specifier: "./scripts/lint/astryx.ts" },
    ],
    ignorePatterns: [
      "node_modules/",
      ".behavior/",
      ".parity/",
      ".cache/",
      "site/dist/",
    ],
    overrides: [
      ...lint.overrides,
      {
        files: ["src/**"],
        rules: {
          "no-restricted-imports": ["error", componentImports],
          "astryx/locale": "error",
        },
      },
      // The Vite plugin and the tests run in Node, not in an app.
      {
        files: ["src/*.test.ts", "src/vite.js", "src/vite.d.ts"],
        rules: {
          "no-restricted-imports": ["error", baseRestrictions],
          "astryx/locale": "off",
        },
      },
      {
        files: ["site/**"],
        rules: { "no-restricted-imports": ["error", siteImports] },
      },
      {
        files: ["parity/components/**"],
        rules: { "no-restricted-imports": ["error", parityFolderImports] },
      },
    ],
  },
  // The components style with StyleX, whose `create` throws unless compiled.
  plugins: [stylex.vite({ dev: true, classNamePrefix: "app" }) as PluginOption],
  test: {
    clearMocks: false,
    environment: "node",
    testTimeout: 15_000,
    projects: [
      {
        extends: true,
        test: {
          name: "suite",
          include: ["src/**/*.test.ts", "test/**/*.test.ts"],
          exclude: [BEHAVIOR_TEST],
          sequence: { groupOrder: 0 },
        },
      },
      {
        // It fills every CPU with browser pages, so it waits for the others.
        extends: true,
        test: {
          name: "behavior",
          include: [BEHAVIOR_TEST],
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
