import { dracula } from "@astryxdesign/core/theme/syntax";
import { assert, describe, it } from "@effect/vitest";

import { scopeOf, withScope } from "./scope.ts";
import { defineTheme } from "./themeDefinition.ts";

describe("withScope", () => {
  it("gives equal scopes one object, whatever order they were set in", () => {
    const theme = defineTheme({ name: "scoped" });
    const themeFirst = withScope(withScope({}, { theme }), {
      syntaxTheme: dracula,
    });
    const syntaxFirst = withScope(withScope({}, { syntaxTheme: dracula }), {
      theme,
    });
    assert.strictEqual(scopeOf(themeFirst), scopeOf(syntaxFirst));
    assert.strictEqual(
      scopeOf(withScope(themeFirst, { theme: undefined })),
      scopeOf(withScope({}, { syntaxTheme: dracula })),
    );
  });
});
