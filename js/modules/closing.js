/**
 * Cierre del proceso: la etapa en curso y las que faltan, desde los datos de etapas.
 */
import { $, escapeHtml } from "../utils/dom.js";
import { stages } from "../data/stages.js";

export function initClosing() {
  $("#aheadList").innerHTML = stages
    .filter((stage) => stage.state !== "done")
    .map(
      (stage) => `
        <li class="ahead__item" style="--c:${stage.color}">
          <span>${stage.num}</span>
          <b>${escapeHtml(stage.name)}</b>
          <small>${stage.items.map(escapeHtml).join(" · ")}</small>
        </li>`,
    )
    .join("");
}
