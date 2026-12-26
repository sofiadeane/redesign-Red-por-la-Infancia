import { defineConfig } from "@playwright/test";

// Un puerto propio, para no probar por error otro sitio que esté abierto.
const url = "http://127.0.0.1:4340/";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: {
    channel: "chrome", // el Chrome ya instalado: no hay que descargar otro navegador
    baseURL: url,
    // Las animaciones dependen de la velocidad de la máquina: sin ellas, el resultado es siempre el mismo.
    contextOptions: { reducedMotion: "reduce" },
  },
  // Sirve la carpeta tal cual está, igual que GitHub Pages.
  // Python anota cada pedido en stderr: se ignora para que se lean los resultados.
  webServer: { command: "python3 -m http.server 4340 --bind 127.0.0.1", url, stderr: "ignore" },
});
