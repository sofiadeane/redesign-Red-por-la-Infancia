// Lo que tienen que cumplir las dos páginas por igual.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function openAtWidth(page, path, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(path, { waitUntil: "networkidle" });
}

for (const path of ["index.html", "proceso.html"]) {
  test.describe(path, () => {
    test("abre sin errores de consola y con todas sus imágenes", async ({ page }) => {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
      });

      // La recorre entera y con animaciones: hay código e imágenes que arrancan recién al aparecer.
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(path);
      await page.evaluate(async () => {
        for (let top = 0; top < document.body.scrollHeight; top += innerHeight / 2) {
          scrollTo({ top, behavior: "instant" });
          await new Promise(requestAnimationFrame);
        }
      });
      const pendingImages = () => [...document.images].filter((image) => !image.complete).length;
      await expect.poll(() => page.evaluate(pendingImages)).toBe(0);

      expect(errors).toEqual([]);
    });

    for (const width of [360, 1280]) {
      test(`no tiene errores de accesibilidad a ${width} px`, async ({ page }) => {
        await openAtWidth(page, path, width);
        // Despliega lo que está cerrado, para que axe también lo revise.
        await page.evaluate(() => {
          const closed = '.folder:first-child, [data-sprio="all"], #statementsMore';
          document.querySelectorAll(closed).forEach((button) => button.click());
          document.querySelectorAll("details").forEach((details) => (details.open = true));
        });

        const { violations } = await new AxeBuilder({ page }).analyze();
        const summary = violations.map(
          ({ id, help, nodes }) => `${id}: ${help} (${nodes.length}), por ejemplo ${nodes[0].target}`,
        );
        expect(summary).toEqual([]);
      });
    }

    for (const width of [360, 768, 1280, 1920, 2560]) {
      test(`a ${width} px no se desplaza hacia los costados`, async ({ page }) => {
        await openAtWidth(page, path, width);

        // Mira también los textos: un estilo que esconde el sobrante no los salva.
        const cutTexts = await page.evaluate(() => {
          const scrollers = ".stages, .tabs, .filters, .timeline, .journey__scroll, .mx__scroll"; // se deslizan a propósito
          return [...document.querySelectorAll("main :is(h1, h2, h3, p, li, dt, dd, a, button)")]
            .filter((element) => {
              const { left, right } = element.getBoundingClientRect();
              return (left < 0 || right > innerWidth) && !element.closest(scrollers);
            })
            .map((element) => element.textContent.trim());
        });
        expect(cutTexts).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });
    }

    test("los enlaces internos llevan a algo que existe", async ({ page }) => {
      await page.goto(path);
      const hrefs = await page
        .locator("a")
        .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      const internalHrefs = new Set(hrefs.filter((href) => !/^(https?|mailto):/.test(href)));
      expect(internalHrefs.size).toBeGreaterThan(0);

      for (const href of internalHrefs) {
        // El sitio se publica en una subcarpeta: un enlace que empieza con "/" se iría afuera.
        expect(href).not.toMatch(/^\//);

        const { hash, href: url } = new URL(href, new URL(path, page.url()));
        expect((await page.request.get(url)).status(), href).toBe(200);
        if (!hash) continue;
        await page.goto(url);
        await expect(page.locator(hash), href).toBeInViewport();
      }
    });
  });
}
