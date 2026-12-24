import path from "node:path";

import { describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("ClickableCard and SelectableCard", () => {
  it("act on a click on the surface, and leave a nested control's click to it", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "card-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/cards"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const output = page.locator("output");
      await output.waitFor();

      const shows = async (text: string) => {
        await page.getByText(text, { exact: true }).waitFor();
      };
      const share = (index: number) =>
        page.getByRole("button", { name: "Share" }).nth(index);
      // `force`, since the card's control takes the click that lands on text.
      const surface = (id: string) =>
        page.getByTestId(id).click({ force: true });

      await surface("card-body");
      await shows("card=1 share=0 plan=false");
      await share(0).click();
      await shows("card=1 share=1 plan=false");
      await surface("plan-body");
      await shows("card=1 share=1 plan=true");
      await share(1).click();
      await shows("card=1 share=2 plan=true");
      await surface("disabled-body");
      await surface("locked-body");
      await surface("link-body");
      await page.waitForURL(/#settings$/u);
      await shows("card=1 share=2 plan=true");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
