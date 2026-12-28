// Lo interactivo de js/, usado solo con el teclado.
// `control.press("Enter")` pone el foco en el control y aprieta la tecla, sin mouse.
import { expect, test } from "@playwright/test";

for (const path of ["index.html", "proceso.html"]) {
  test(`${path}: con Tab se llega a todos los controles y se ve el foco`, async ({ page }) => {
    await page.goto(path);
    const controls = page.locator("a[href], button, input, summary, [tabindex='0']");

    for (const control of await controls.filter({ visible: true }).all()) {
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
      // El aro puede estar en el control o, como en el comparador, en el marco que lo contiene.
      const hasFocusRing = await control.evaluate((element) => {
        for (let e = element; e; e = e.parentElement) {
          if (getComputedStyle(e).outlineStyle !== "none") return true;
        }
        return false;
      });
      expect(hasFocusRing, await control.innerText()).toBe(true);
    }
  });
}

test.describe("index.html", () => {
  test.beforeEach(({ page }) => page.goto("index.html"));

  test("el slider lleva a la otra página", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" }); // se desliza y recién después navega
    await page.getByRole("link", { name: "Proceso", exact: true }).press("Enter");
    await expect(page).toHaveURL(/proceso\.html$/);
  });

  test("el comparador se mueve con las flechas y con sus botones", async ({ page }) => {
    const comparison = page.locator("[data-ba]");
    const range = page.getByRole("slider");
    const showsBefore = (percent) =>
      expect(comparison).toHaveAttribute("style", new RegExp(`--pos: ${percent}%`));

    await range.press("ArrowRight");
    await showsBefore(51);
    await page.getByRole("button", { name: "Hoy" }).press("Enter");
    await showsBefore(100);
    await page.getByRole("button", { name: "Concepto" }).press("Enter");
    await showsBefore(0);
    await expect(range).toHaveValue("0");
  });

  test("el botón de copiar avisa que copió el mail", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-write"]);
    const button = page.locator("[data-copy]");
    await button.press("Enter");
    await expect(button).toHaveText("¡Copiado!");
  });
});

test.describe("proceso.html", () => {
  test.beforeEach(({ page }) => page.goto("proceso.html"));

  test("una etapa bloqueada lleva a lo que viene", async ({ page }) => {
    await page.locator(".stage-link.is-locked").press("Enter");
    // Cruza toda la página con un desplazamiento suave: puede tardar.
    await expect(page.locator("#lo-que-viene")).toBeInViewport({ timeout: 15_000 });
  });

  test("la auditoría se abre, se recorre y se cierra", async ({ page }) => {
    const folder = page.locator(".folder").first();
    await folder.press("Enter");
    await expect(folder).toHaveAttribute("aria-expanded", "true");

    const shot = page.locator(".shot").first();
    const viewer = page.locator("#imgModal");
    const position = viewer.locator(".modal__count");
    await shot.press("Enter");
    await expect(position).toHaveText(/^1 /);

    // Dos veces cada una: la primera no alcanza para saber si el foco sigue en el visor.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(position).toHaveText(/^3 /);
    await viewer.getByRole("button", { name: "Siguiente" }).press("Enter");
    await page.keyboard.press("Enter");
    await expect(position).toHaveText(/^5 /);

    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(shot).toBeFocused();
  });

  test("la ficha de una persona se abre, se cierra y lleva a su recorrido", async ({ page }) => {
    const card = page.locator('.persona[data-persona="silvia"]');
    const sheet = page.locator("#personaModal");
    await card.press("Enter");
    await expect(sheet.getByRole("heading", { name: "Silvia" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(card).toBeFocused();

    await card.press("Enter");
    await sheet.getByRole("link", { name: "mapa de recorrido" }).press("Enter");
    await expect(sheet).toBeHidden();
    await expect(page.locator("#journey")).toContainText("Persona: Silvia");
    await expect(page.locator("#journeys")).toBeInViewport();
  });

  test("el mapa de empatía se recorre parte por parte", async ({ page }) => {
    await page.locator("#empathyTabs").getByRole("tab", { name: "Silvia" }).press("Enter");
    const map = page.locator("#empathyMap");
    await expect(map.getByRole("heading")).toContainText("Silvia");

    await map.getByRole("button", { name: "Dice" }).press("Enter");
    await expect(map.locator(".emap__nav")).toContainText("1 / 6");
    await map.getByRole("button", { name: "Piensa →" }).press("Enter");
    await page.keyboard.press("Enter"); // el foco sigue en el botón de avanzar
    await expect(map.locator(".emap__nav")).toContainText("3 / 6");
  });

  test("las hipótesis cambian con cada persona", async ({ page }) => {
    const hypothesis = page.locator("#ifthen");
    const before = await hypothesis.innerText();
    const tab = page.locator("#ifTabs").getByRole("tab").nth(1);
    await tab.press("Enter");
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(hypothesis).not.toHaveText(before, { useInnerText: true });
  });

  for (const [name, button, results, expected] of [
    ["puntos de dolor", '[data-pain="financiero"]', ".problem", "Financiero"],
    ["personas", '[data-pfilter="primary"]', ".persona", "Primaria"],
    ["historias por prioridad", '[data-sprio="Podría"]', ".story", "Podría"],
    ["historias por persona", '[data-sper="silvia"]', ".story", "Silvia"],
    ["competidores", '[data-rfilter="indirect"]', ".rival", "Indirecto"],
  ]) {
    test(`el filtro de ${name} deja solo lo elegido`, async ({ page }) => {
      const visibleResults = page.locator(results).filter({ visible: true });
      const otherResults = visibleResults.filter({ hasNotText: expected });
      await expect(otherResults).not.toHaveCount(0);

      await page.locator(button).press("Enter");
      await expect(otherResults).toHaveCount(0);
      await expect(visibleResults).not.toHaveCount(0);
    });
  }

  test("los problem statements y los criterios se despliegan", async ({ page }) => {
    const statements = page.locator(".statement").filter({ visible: true });
    const before = await statements.count();
    const more = page.locator("#statementsMore");
    await more.press("Enter");
    await expect(more).toHaveAttribute("aria-expanded", "true");
    expect(await statements.count()).toBeGreaterThan(before);

    const story = page.locator(".story").first();
    await story.locator("summary").press("Enter");
    await expect(story.locator("details li").first()).toBeVisible();
  });

  test("el objetivo y la matriz explican lo que se elige", async ({ page }) => {
    for (const [button, explanation] of [
      ["#goalChips button", "#goalWhy"],
      ["#matrix button", "#matrixEvidence"],
    ]) {
      const chosen = page.locator(button).nth(1);
      const before = await page.locator(explanation).innerText();
      await chosen.press("Enter");
      await expect(chosen).toHaveClass(/is-on/);
      await expect(page.locator(explanation)).not.toHaveText(before);
    }
  });
});
