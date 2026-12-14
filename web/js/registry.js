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
import { loadSurvivors, saveSurvivors, STORAGE_KEY } from "./storage.js";

let survivors = [];
let storage = null;
let blocked = false; // true while saved data is damaged or unreadable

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

/* ---------- Saving (Activity 11) ---------- */
function showStorage(message, isError) {
  showStatus($("#storage-status"), message, isError);
}

function persist() {
  const result = saveSurvivors(storage, survivors);
  if (result.ok) {
    showStorage("All changes saved in this browser.", false);
  } else {
    showStorage("Unsaved changes: " + result.error + " Your latest changes exist only on this page.", true);
  }
}

// Called only after a successful user action.
function commitChange() {
  refresh();
  persist();
}

function setBlocked(isBlocked) {
  blocked = isBlocked;
  $("#registry-content").hidden = isBlocked;
}

function loadFromStorage() {
  const result = loadSurvivors(storage, createInitialSurvivors);
  if (result.status === "ok") {
    survivors = result.survivors;
    setBlocked(false);
    refresh();
    showStorage("Loaded " + survivors.length + " saved survivor record(s).", false);
  } else if (result.status === "missing") {
    survivors = result.survivors;
    setBlocked(false);
    refresh();
    persist(); // explicit first-time initialization
  } else {
    // Damaged or unreadable: do NOT reseed and do NOT overwrite.
    survivors = [];
    setBlocked(true);
    showStorage(
      "Saved data could not be used. " + result.error +
      " It has not been changed. Use \"Reset fictional exercise data\" to replace it.",
      true
    );
  }
}

function setupResetButton() {
  $("#reset-data").addEventListener("click", () => {
    const confirmed = window.confirm(
      "Reset fictional exercise data?\n\nThis replaces ALL saved survivors with the original ECHO, ROOK and WREN records."
    );
    if (!confirmed) {
      showStorage("Reset cancelled. Nothing was changed.", blocked);
      return;
    }
    survivors = createInitialSurvivors();
    setBlocked(false);
    refresh();
    persist();
    document.querySelectorAll(".form-status").forEach((element) => {
      if (element.id !== "storage-status") element.textContent = "";
    });
  });
}

function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch (error) {
    return null; // loadSurvivors/saveSurvivors will report the failure
  }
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
    commitChange();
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
    commitChange();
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
    commitChange();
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
    commitChange();
    showStatus(status, survivor.callsign + " is now marked: " + statusWord(survivor) + ".", false);
  });
}

export function startRegistry() {
  storage = getBrowserStorage();
  $("#storage-key").textContent = STORAGE_KEY;
  loadFromStorage();
  setupResetButton();
  setupRegistrationForm();
  setupMoveForm();
  setupTransferForm();
  setupInfectionForm();
}
