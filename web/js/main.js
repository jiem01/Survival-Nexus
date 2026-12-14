import { daysOfSupplies, findSurvivor } from "./domain.js";
import { createInitialSurvivors } from "./fixtures.js";
import { startRegistry } from "./registry.js";
/* =========================================================
   SURVIVAL NEXUS – MAIN SCRIPT (Step 2: homepage)
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  /* ---------------- DATA (fictional) ---------------- */
  const announcements = [
    { tag: "CRITICAL", cls: "critical", text: "C-Virus vaccine stock critically low." },
    { tag: "WARNING", cls: "warn", text: "Remote relay offline. Use local channels only." },
    { tag: "INFO", cls: "info", text: "Supply convoy scheduled for 0600 tomorrow." },
  ];

  const outbreakUpdates = [
    { tag: "ALERT", cls: "critical", text: "New infection cluster reported in the eastern sector." },
    { tag: "WARNING", cls: "warn", text: "Infected movement increasing near the old highway." },
    { tag: "INFO", cls: "info", text: "Sector 3 declared clear after patrol sweep." },
  ];

  const shelter = {
    population: 142,
    capacity: 200,
    meters: [
      { name: "Power Supply", value: 82 },
      { name: "Water Supply", value: 32 },
      { name: "Shelter Security", value: 74 },
    ],
  };

  const supplies = [
    { icon: "💧", name: "Water", value: 32 },
    { icon: "🥫", name: "Food", value: 78 },
    { icon: "💊", name: "Medical Supplies", value: 21 },
    { icon: "🔫", name: "Ammunition", value: 54 },
    { icon: "⛽", name: "Fuel", value: 41 },
    { icon: "💉", name: "C-Virus Vaccine", value: 6 },
  ];

  const messages = [
    { time: "05:42", chan: "SHELTER-BRAVO", text: "Patrol returned. No contact.", kind: "in" },
    { time: "05:58", chan: "EMERGENCY", text: "Unknown movement near north fence.", kind: "emerg" },
    { time: "06:10", chan: "SHELTER-ALPHA", text: "Generator running at 82%.", kind: "in" },
  ];

  const incomingPool = [
    { chan: "SHELTER-BRAVO", text: "Requesting medical supplies.", kind: "in" },
    { chan: "SHELTER-ALPHA", text: "Water rationing in effect.", kind: "in" },
    { chan: "EMERGENCY", text: "Infected spotted near east gate.", kind: "emerg" },
    { chan: "SHELTER-BRAVO", text: "Scout team reports clear road.", kind: "in" },
  ];

  /* ---------------- HELPERS ---------------- */
  function levelOf(v) {
    if (v < 15) return { cls: "critical", label: "CRITICAL" };
    if (v < 40) return { cls: "warn", label: v < 30 ? "LOW" : "LIMITED" };
    if (v < 60) return { cls: "ok", label: "MODERATE" };
    return { cls: "ok", label: "AVAILABLE" };
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function makeMeter(icon, name, value) {
    const lv = levelOf(value);
    const wrap = document.createElement("div");
    wrap.className = "meter";

    const top = document.createElement("div");
    top.className = "meter-top";

    const left = document.createElement("span");
    left.textContent = (icon ? icon + " " : "") + name;

    const right = document.createElement("span");
    right.className = "label label-" + lv.cls;
    right.textContent = lv.label + " · " + value + "%";

    top.append(left, right);

    const bar = document.createElement("div");
    bar.className = "bar" + (lv.cls === "ok" ? "" : " " + lv.cls);
    const fill = document.createElement("span");
    bar.appendChild(fill);

    wrap.append(top, bar);
    // animate after paint
    requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = value + "%")));
    return wrap;
  }

  function renderFeed(listEl, items) {
    items.forEach((it) => {
      const li = document.createElement("li");
      const tag = document.createElement("span");
      tag.className = "tag " + it.cls;
      tag.textContent = "[" + it.tag + "]";
      li.append(tag, document.createTextNode(it.text));
      listEl.appendChild(li);
    });
  }

  /* ---------------- RENDER ---------------- */
  function renderAll() {
    renderFeed($("#announcements"), announcements);
    renderFeed($("#outbreak-updates"), outbreakUpdates);

    // Shelter
    $("#sh-pop").textContent = shelter.population + " / " + shelter.capacity;
    $("#sh-beds").textContent = shelter.capacity - shelter.population;
    const sm = $("#shelter-meters");
    shelter.meters.forEach((m) => sm.appendChild(makeMeter("", m.name, m.value)));

    // Supplies
    const sl = $("#supply-list");
    supplies.forEach((s) => sl.appendChild(makeMeter(s.icon, s.name, s.value)));

    const criticalCount = supplies.filter((s) => s.value < 15).length;
    const badge = $("#supply-badge");
    if (criticalCount > 0) {
      badge.textContent = criticalCount + " CRITICAL";
      badge.className = "badge critical";
    } else {
      badge.textContent = "STABLE";
      badge.className = "badge ok";
    }

    messages.forEach((m) => addMessage(m, false));
  }

  /* ---------------- MESSAGES ---------------- */
  function addMessage(msg, scroll = true) {
    const list = $("#messages");
    const li = document.createElement("li");

    const time = document.createElement("span");
    time.className = "time";
    time.textContent = "[" + msg.time + "] ";

    const chan = document.createElement("span");
    chan.className = msg.kind === "out" ? "out" : msg.kind === "emerg" ? "emerg" : "chan";
    chan.textContent = (msg.kind === "out" ? "TX " : "RX ") + msg.chan + ": ";

    li.append(time, chan, document.createTextNode(msg.text));
    list.appendChild(li);

    while (list.children.length > 40) list.removeChild(list.firstChild);
    if (scroll) list.scrollTop = list.scrollHeight;
  }

  function nowHM() {
    const d = new Date();
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function setupRadioForm() {
    const form = $("#radio-form");
    const input = $("#radio-msg");
    const error = $("#radio-error");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();

      if (text.length === 0) { error.textContent = "Message cannot be empty."; return; }
      if (text.length < 3)   { error.textContent = "Message too short (min 3 characters)."; return; }

      error.textContent = "";
      addMessage({ time: nowHM(), chan: $("#radio-channel").value, text, kind: "out" });
      input.value = "";
    });
  }

  function startIncomingMessages() {
    setInterval(() => {
      const pick = incomingPool[Math.floor(Math.random() * incomingPool.length)];
      addMessage({ time: nowHM(), chan: pick.chan, text: pick.text, kind: pick.kind });
    }, 12000);
  }

  /* ---------------- CLOCK ---------------- */
  function startClock() {
    const dateEl = $("#clock-date");
    const timeEl = $("#clock-time");
    function tick() {
      const d = new Date();
      dateEl.textContent = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
      timeEl.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------- NAV HIGHLIGHT ---------------- */
  function setupNav() {
    const links = document.querySelectorAll("#nav a");
    const sections = ["#home", "#supplies", "#comms"].map((id) => document.querySelector(id));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
          }
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((s) => s && observer.observe(s));
  }

  /* ---------------- ONLINE / OFFLINE INDICATOR ---------------- */
  function setupConnectionIndicator() {
    const dot = $("#sys-dot");
    const text = $("#sys-text");
    function update() {
      const on = navigator.onLine;
      text.textContent = on ? "SYSTEM ONLINE" : "SYSTEM OFFLINE";
      dot.className = "dot " + (on ? "ok" : "critical");
    }
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
  }

  /* ---------------- LOADING SCREEN ---------------- */
  function runLoader() {
    const bar = $("#loader-bar");
    const text = $("#loader-text");
    const steps = [
      "INITIALIZING TERMINAL...",
      "CONNECTING TO RADIO NETWORK...",
      "LOADING SHELTER DATA...",
      "SYSTEM READY",
    ];
    let i = 0;
    const timer = setInterval(() => {
      i++;
      bar.style.width = (i / steps.length) * 100 + "%";
      text.textContent = steps[Math.min(i, steps.length - 1)];
      if (i >= steps.length) {
        clearInterval(timer);
        setTimeout(() => $("#loader").classList.add("hide"), 400);
      }
    }, 450);
    bar.style.width = "10%";
  }
  /* ---------------- SUPPLY CALCULATIONS (Activity 03-06) ---------------- */
  function logSupplyCalculations() {
    const checks = [
      { label: "WATER", units: 18, survivors: 6, perDay: 2 },
      { label: "FOOD", units: 25, survivors: 4, perDay: 2 },
    ];
    checks.forEach((c) => {
      const dailyDemand = c.survivors * c.perDay;
      const completeDays = daysOfSupplies(c.units, dailyDemand);
      const leftover = c.units - completeDays * dailyDemand;
      console.log("=== " + c.label + " ===");
      console.log("Starting units:", c.units);
      console.log("Daily demand:", dailyDemand);
      console.log("Complete days:", completeDays);
      console.log("Leftover:", leftover);
    });
  }
  /* ---------------- SURVIVOR RECORDS (Activity 07) ---------------- */
  const survivors = createInitialSurvivors();

  function logSurvivorRecords() {
    console.log("=== SURVIVOR RECORDS ===");
    for (const survivor of survivors) {
      console.log(survivor.callsign, "| sector", survivor.sector, "| water", survivor.inventory.water);
    }
    const rook = findSurvivor(survivors, "rook");
    console.log("ROOK food:", rook ? rook.inventory.food : "not found");
  }

  /* ---------------- START ---------------- */
  document.addEventListener("DOMContentLoaded", () => {
    runLoader();
    logSupplyCalculations();
    logSurvivorRecords();
    renderAll();
    startRegistry();
    startClock();
    setupNav();
    setupConnectionIndicator();
    setupRadioForm();
    startIncomingMessages();
  });
})();