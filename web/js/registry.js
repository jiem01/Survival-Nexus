// Survivor registry page logic (DOM only; rules live in domain.js).
import { createInitialSurvivors } from "./fixtures.js";
import {
  registerSurvivor,
  moveSurvivor,
  findSurvivor,
  transferSupplies,
  setInfectionStatus,
  buildReports,
  INVENTORY_ITEMS,
} from "./domain.js";

let survivors = createInitialSurvivors();

const $ = (selector) => document.querySelector(selector);

function showStatus(element, message, isError) {
  element.textContent = message;
  element.classList.toggle("status-error", isError);
  element.classList.toggle("status-ok", !isError);
}

function statusWord(survivor) {
  return survivor.infected ? "Infected" : "Not infected";
}

function renderSurvivorList() {
  const list = $("#survivor-list");
  list.replaceChildren();
  if (survivors.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No survivors registered.";
    list.append(empty);
    return;
  }
  for (const survivor of survivors) {
    const item = document.createElement("li");
    item.className = survivor.infected ? "survivor infected" : "survivor";

    const name = document.createElement("strong");
    name.textContent = survivor.callsign;

    const details = document.createElement("span");
    details.textContent = " · Sector " + survivor.sector + " · Status: " + statusWord(survivor);

    const stock = document.createElement("span");
    stock.className = "survivor-stock";
    stock.textContent = INVENTORY_ITEMS.map((item) => item + " " + survivor.inventory[item]).join(" · ");

    item.append(name, details, stock);
    list.append(item);
  }
}

function fillSurvivorSelect(select) {
  const previous = select.value;
  select.replaceChildren();
  for (const survivor of survivors) {
    const option = document.createElement("option");
    option.value = survivor.id;
    option.textContent = survivor.callsign + " (" + statusWord(survivor) + ")";
    select.append(option);
  }
  if (findSurvivor(survivors, previous) !== null) {
    select.value = previous;
  }
  select.disabled = survivors.length === 0;
}

function addReportRow(list, label, value) {
  const row = document.createElement("div");
  const term = document.createElement("dt");
  term.textContent = label;
  const detail = document.createElement("dd");
  detail.textContent = value;
  row.append(term, detail);
  list.append(row);
}

function renderReport() {
  const list = $("#report-list");
  const empty = $("#report-empty");
  list.replaceChildren();
  const report = buildReports(survivors);
  empty.hidden = report.survivorCount !== 0;

  addReportRow(list, "Registered survivors", String(report.survivorCount));
  addReportRow(list, "Infected", report.infectedCount + " (" + report.infectedPercent.toFixed(2) + "%)");
  addReportRow(list, "Not infected", report.nonInfectedCount + " (" + report.nonInfectedPercent.toFixed(2) + "%)");
  for (const item of INVENTORY_ITEMS) {
    addReportRow(
      list,
      "Average " + item + " per survivor",
      report.averageResources[item].toFixed(2) + " (total " + report.totalResources[item] + ")"
    );
  }
}

function refresh() {
  renderSurvivorList();
  renderReport();
  document.querySelectorAll("select[data-survivor-select]").forEach(fillSurvivorSelect);
}

function setupRegistrationForm() {
  const form = $("#register-form");
  const status = $("#register-status");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = registerSurvivor(survivors, {
      callsign: $("#register-callsign").value,
      sector: $("#register-sector").value,
    });
    if (!result.ok) {
      showStatus(status, "Not registered: " + result.error, true);
      return;
    }
    form.reset();
    refresh();
    showStatus(status, "Registered " + result.survivor.callsign + " in sector " + result.survivor.sector + ".", false);
    $("#register-callsign").focus();
  });
}

function setupMoveForm() {
  const form = $("#move-form");
  const status = $("#move-status");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = $("#move-survivor").value;
    const sector = $("#move-sector").value;
    const result = moveSurvivor(survivors, id, sector);
    if (!result.ok) {
      showStatus(status, "Not moved: " + result.error, true);
      return;
    }
    const survivor = findSurvivor(survivors, id);
    $("#move-sector").value = "";
    refresh();
    showStatus(status, survivor.callsign + " moved to sector " + survivor.sector + ".", false);
  });
}

// Reads the quantity box without rounding or truncating it.
// "1.5" stays 1.5 so the domain rule can reject it.
function readQuantity(input) {
  if (input.value.trim() === "") return NaN;
  return Number(input.value);
}

function setupTransferForm() {
  const form = $("#transfer-form");
  const status = $("#transfer-status");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const request = {
      fromId: $("#transfer-from").value,
      toId: $("#transfer-to").value,
      item: $("#transfer-item").value,
      quantity: readQuantity($("#transfer-quantity")),
    };
    const result = transferSupplies(survivors, request);
    if (!result.ok) {
      showStatus(status, "Transfer rejected (" + result.code + "): " + result.error, true);
      return;
    }
    const from = findSurvivor(survivors, request.fromId);
    const to = findSurvivor(survivors, request.toId);
    refresh();
    showStatus(status, "Transferred " + request.quantity + " " + request.item + " from " + from.callsign + " to " + to.callsign + ".", false);
  });
}

function setupInfectionForm() {
  const form = $("#infection-form");
  const status = $("#infection-status");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = $("#infection-survivor").value;
    const infected = $("#infection-value").value === "infected"; // always a real Boolean
    const result = setInfectionStatus(survivors, id, infected);
    if (!result.ok) {
      showStatus(status, "Not updated (" + result.code + "): " + result.error, true);
      return;
    }
    const survivor = findSurvivor(survivors, id);
    refresh();
    showStatus(status, survivor.callsign + " is now marked: " + statusWord(survivor) + ".", false);
  });
}

export function startRegistry() {
  refresh();
  setupRegistrationForm();
  setupMoveForm();
  setupTransferForm();
  setupInfectionForm();
}
