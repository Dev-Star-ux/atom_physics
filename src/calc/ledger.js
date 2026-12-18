(function () {
  const KEY = "ledger-v2";
  const OLD_KEY = "ledger-v1";
  const MAX_CENTS = 100000000;
  const MAX_COUNT = 1000000;
  const COLORS = ["#e6a322", "#d98978", "#8fbf9f", "#8eacc4", "#c6b39a", "#6f6a60"];
  let page = "dashboard";

  const state = { items: [], history: [], currency: "$", moneys: ["$"] };
  const ui = {
    openDay: null, confirmId: null, editingId: null, sort: "name",
    tradeDay: "", tradeParty: "", tradeNote: "",
    rangeFrom: "", rangeTo: "", histQuery: "", chartMoney: ""
  };
  const COL_KEY = "ledger-cols";
  const VIEW_KEY = "ledger-view-cols";
  const SORT_KEY = "ledger-sort";
  const RANGE_KEY = "ledger-range";
  let toastTimer = 0;

  function load() {
    const saved = readStore(KEY);
    if (saved && Array.isArray(saved.items)) {
      state.moneys = normalizeMoneys(saved.moneys, currencyOf(saved));
      state.currency = state.moneys[0];
      state.items = saved.items.filter(validItem).map(tidyItem);
      state.history = Array.isArray(saved.history) ? saved.history.filter(validEvent) : [];
      return;
    }
    const old = readStore(OLD_KEY);
    if (!old || !Array.isArray(old.items)) return;
    state.moneys = normalizeMoneys(old.moneys, currencyOf(old));
    state.currency = state.moneys[0];
    state.items = old.items.map(migrateItem).filter(validItem).map(tidyItem);
    if (state.items.length) persist();
  }

  function readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function currencyOf(data) {
    return data && typeof data.currency === "string" && data.currency.trim() ? data.currency.trim().slice(0, 6) : "$";
  }

  function cleanMoney(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, 6);
  }

  function normalizeMoneys(list, fallback) {
    const out = [];
    (Array.isArray(list) ? list : []).forEach(function (symbol) {
      const clean = cleanMoney(symbol);
      if (clean && out.indexOf(clean) === -1) out.push(clean);
    });
    if (!out.length) out.push(cleanMoney(fallback) || "$");
    return out.slice(0, 8);
  }

  function moneyList() {
    if (!state.moneys || !state.moneys.length) state.moneys = normalizeMoneys(null, state.currency);
    return state.moneys;
  }

  function itemMoney(item) {
    const symbol = cleanMoney(item && item.money);
    return symbol || moneyList()[0];
  }

  function eventMoney(event) {
    const symbol = cleanMoney(event && event.money);
    return symbol || moneyList()[0];
  }

  function activeChartMoney() {
    const list = moneyList();
    return list.indexOf(ui.chartMoney) === -1 ? list[0] : ui.chartMoney;
  }

  function moneyOptions(selected) {
    const list = moneyList().slice();
    if (selected && list.indexOf(selected) === -1) list.push(selected);
    return list.map(function (symbol) {
      return '<option value="' + escapeHtml(symbol) + '"' + (symbol === selected ? " selected" : "") + ">" + escapeHtml(symbol) + "</option>";
    }).join("");
  }

  function migrateItem(item) {
    if (!item || typeof item.name !== "string" || typeof item.id !== "string") return null;
    const cost = Number.isInteger(item.costCents) ? item.costCents : (Number.isInteger(item.priceCents) ? item.priceCents : null);
    const sell = Number.isInteger(item.sellCents) ? item.sellCents : (Number.isInteger(item.priceCents) ? item.priceCents : null);
    if (cost === null || sell === null || !Number.isInteger(item.count)) return null;
    return {
      id: item.id,
      name: item.name,
      costCents: cost,
      sellCents: sell,
      count: item.count,
      costPoolCents: Number.isInteger(item.costPoolCents) ? item.costPoolCents : cost * item.count,
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt || new Date().toISOString()
    };
  }

  function cleanText(value, max) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
  }

  function tidyItem(item) {
    delete item.code;
    item.category = cleanText(item.category, 40);
    delete item.wholesaleCents;
    delete item.lowAt;
    if (typeof item.image !== "string" || !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(item.image) || item.image.length > 280000) delete item.image;
    item.money = itemMoney(item);
    return item;
  }

  function validDay(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value || "") ? value : "";
  }

  function validItem(item) {
    return item && typeof item.id === "string" && typeof item.name === "string"
      && Number.isInteger(item.costCents) && item.costCents >= 0 && item.costCents <= MAX_CENTS
      && Number.isInteger(item.sellCents) && item.sellCents >= 0 && item.sellCents <= MAX_CENTS
      && Number.isInteger(item.count) && item.count >= 0 && item.count <= MAX_COUNT;
  }

  function validEvent(event) {
    return event && typeof event.id === "string" && typeof event.day === "string"
      && typeof event.itemName === "string" && typeof event.ts === "string"
      && typeof event.type === "string"
      && Number.isInteger(event.qty) && Number.isInteger(event.profitCents);
  }

  function persist() {
    const payload = {
      items: state.items,
      history: state.history,
      currency: moneyList()[0],
      moneys: moneyList()
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(payload));
    } catch (err) {
      try {
        payload.items.forEach(function (item) { delete item.image; });
        state.items.forEach(function (item) { delete item.image; });
        localStorage.setItem(KEY, JSON.stringify(payload));
        toast("Saved the books. A picture was too big to keep.");
      } catch (err2) {
        toast("Could not save in this browser.");
      }
    }
  }

  function adoptMigrated() {
    if (!window.name || window.name.indexOf("ledger-migrate:") !== 0) return;
    const raw = window.name.slice("ledger-migrate:".length);
    window.name = "";
    const current = readStore(KEY);
    const hasCurrent = current && ((Array.isArray(current.items) && current.items.length) || (Array.isArray(current.history) && current.history.length));
    if (hasCurrent) return;
    try {
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.items)) return;
      localStorage.setItem(KEY, raw);
    } catch (err) {}
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }

  function dayKey(date) {
    const dt = date instanceof Date ? date : new Date();
    return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  }

  function lastNDays(count) {
    const keys = [];
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    for (let i = count - 1; i >= 0; i -= 1) {
      const dt = new Date(base);
      dt.setDate(base.getDate() - i);
      keys.push(dayKey(dt));
    }
    return keys;
  }

  function dayLabel(key, long) {
    const parts = key.split("-").map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return dt.toLocaleDateString(undefined, long
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric" }
      : { weekday: "short", month: "short", day: "numeric" });
  }

  function timeLabel(ts) {
    return new Date(ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }

  function money(cents, symbol) {
    const body = (Math.abs(Number(cents) || 0) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (symbol || moneyList()[0]) + body;
  }

  function signedMoney(cents, symbol) {
    const n = Number(cents) || 0;
    if (n > 0) return "+" + money(n, symbol);
    if (n < 0) return "−" + money(n, symbol);
    return money(0, symbol);
  }

  function htmlMoney(cents, symbol) { return escapeHtml(money(cents, symbol)); }
  function htmlSigned(cents, symbol) { return escapeHtml(signedMoney(cents, symbol)); }

  function parseMoney(raw) {
    const source = String(raw == null ? "" : raw);
    if (source.indexOf("-") !== -1) return null;
    let text = source.trim().replace(/\s/g, "").replace(/[^0-9.,]/g, "");
    if (!text) return null;
    const lastComma = text.lastIndexOf(",");
    const lastDot = text.lastIndexOf(".");
    if (lastComma !== -1 && lastDot !== -1) {
      text = lastComma > lastDot ? text.replace(/\./g, "").replace(",", ".") : text.replace(/,/g, "");
    } else if (lastComma !== -1) {
      const frac = text.length - lastComma - 1;
      text = frac > 0 && frac <= 2 ? text.replace(",", ".") : text.replace(/,/g, "");
    }
    if (!/^\d+(\.\d+)?$/.test(text)) return null;
    const cents = Math.round(Number(text) * 100);
    if (!Number.isSafeInteger(cents) || cents < 0 || cents > MAX_CENTS) return null;
    return cents;
  }

  function parseCount(raw) {
    const text = String(raw == null ? "" : raw).trim();
    if (!/^\d+$/.test(text)) return null;
    const count = Number(text);
    if (!Number.isSafeInteger(count) || count > MAX_COUNT) return null;
    return count;
  }

  function priceInput(cents) { return (cents / 100).toFixed(2); }

  function toast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function costUnit(item) {
    if (item.count > 0 && Number.isInteger(item.costPoolCents)) return Math.round(item.costPoolCents / item.count);
    return item.costCents;
  }

  function syncCost(item) {
    if (item.count > 0) item.costCents = Math.round(item.costPoolCents / item.count);
  }

  function findItem(id) {
    return state.items.find(function (item) { return item.id === id; });
  }

  function sortedItems() {
    const mode = ui.sort || "name";
    return state.items.slice().sort(function (a, b) {
      if (mode === "count") return b.count - a.count || a.name.localeCompare(b.name);
      if (mode === "profit") return (b.sellCents - costUnit(b)) - (a.sellCents - costUnit(a)) || a.name.localeCompare(b.name);
      const cat = (a.category || "\uffff").localeCompare(b.category || "\uffff");
      return cat || a.name.localeCompare(b.name);
    });
  }

  function eventsOn(day) {
    return state.history.filter(function (event) { return event.day === day; });
  }

  function rollup(events) {
    return events.reduce(function (sum, event) {
      if (event.type === "buy") {
        sum.boughtQty += event.qty;
        sum.boughtCents += event.valueCents;
      } else if (event.type === "sell") {
        sum.soldQty += event.qty;
        sum.soldCents += event.valueCents;
        sum.profitCents += event.profitCents;
      } else if (event.type === "return") {
        sum.returnQty += event.qty;
        sum.returnCents += event.valueCents;
        sum.profitCents += event.profitCents;
      }
      return sum;
    }, { boughtQty: 0, boughtCents: 0, soldQty: 0, soldCents: 0, profitCents: 0, returnQty: 0, returnCents: 0 });
  }

  function stockTotals(symbol) {
    return state.items.reduce(function (sum, item) {
      if (symbol && itemMoney(item) !== symbol) return sum;
      const cost = costUnit(item);
      sum.cost += cost * item.count;
      sum.sell += item.sellCents * item.count;
      sum.units += item.count;
      return sum;
    }, { cost: 0, sell: 0, units: 0, items: 0 });
  }

  function pushHistory(entry) {
    state.history.push({
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      day: validDay(entry.day) || dayKey(),
      type: entry.type,
      itemId: entry.itemId,
      itemName: entry.itemName,
      itemCode: cleanText(entry.itemCode, 40),
      qty: entry.qty || 0,
      unitCents: entry.unitCents || 0,
      costCents: entry.costCents || 0,
      valueCents: entry.valueCents || 0,
      profitCents: entry.profitCents || 0,
      party: cleanText(entry.party, 80),
      note: cleanText(entry.note, 160),
      sourceId: entry.sourceId || "",
      money: cleanMoney(entry.money) || moneyList()[0],
      detail: entry.detail || ""
    });
  }

  function tradeMeta(dayField) {
    const day = dayField || document.getElementById("trade-day");
    return {
      day: validDay(day && day.value) || validDay(ui.tradeDay) || dayKey(),
      party: cleanText(ui.tradeParty, 80),
      note: cleanText(ui.tradeNote, 160)
    };
  }

  function applyOptional(item, fields) {
    delete item.code;
    item.category = fields.category || "";
    delete item.wholesaleCents;
    delete item.lowAt;
    if (fields.image === "") delete item.image;
    else if (fields.image) item.image = fields.image;
    if (fields.money) item.money = cleanMoney(fields.money);
    tidyItem(item);
  }

  function addItem(fields) {
    const item = {
      id: crypto.randomUUID(),
      name: fields.name,
      costCents: fields.costCents,
      sellCents: fields.sellCents,
      count: fields.count,
      costPoolCents: fields.costCents * fields.count,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    applyOptional(item, fields);
    state.items.push(item);
    pushHistory({
      type: "create",
      itemId: item.id,
      itemName: item.name,
      itemCode: item.code,
      money: itemMoney(item),
      detail: "Added to stock · " + fields.count + " on hand"
    });
    persist();
  }

  function buy(item, qty, unitCents, meta) {
    const extra = meta || {};
    item.costPoolCents = (Number.isInteger(item.costPoolCents) ? item.costPoolCents : item.costCents * item.count) + unitCents * qty;
    item.count += qty;
    syncCost(item);
    item.updatedAt = new Date().toISOString();
    pushHistory({
      type: "buy",
      day: extra.day,
      itemId: item.id,
      itemName: item.name,
      itemCode: item.code,
      qty: qty,
      unitCents: unitCents,
      costCents: unitCents,
      valueCents: unitCents * qty,
      profitCents: 0,
      party: extra.party,
      note: extra.note,
      money: itemMoney(item),
      detail: "Bought " + qty + " at " + money(unitCents, itemMoney(item))
    });
    persist();
  }

  function sell(item, qty, unitCents, meta) {
    const extra = meta || {};
    const unitCost = costUnit(item);
    item.costPoolCents = Math.max(0, (Number.isInteger(item.costPoolCents) ? item.costPoolCents : unitCost * item.count) - unitCost * qty);
    item.count -= qty;
    if (item.count === 0) item.costPoolCents = 0;
    else syncCost(item);
    item.sellCents = unitCents;
    item.updatedAt = new Date().toISOString();
    const profit = (unitCents - unitCost) * qty;
    pushHistory({
      type: "sell",
      day: extra.day,
      itemId: item.id,
      itemName: item.name,
      itemCode: item.code,
      qty: qty,
      unitCents: unitCents,
      costCents: unitCost,
      valueCents: unitCents * qty,
      profitCents: profit,
      party: extra.party,
      note: extra.note,
      money: itemMoney(item),
      detail: "Sold " + qty + " at " + money(unitCents, itemMoney(item)) + " · cost " + money(unitCost, itemMoney(item))
    });
    persist();
    return profit;
  }

  function saveEdit(item, fields) {
    const before = item.count;
    item.name = fields.name;
    item.sellCents = fields.sellCents;
    item.costCents = fields.costCents;
    item.count = fields.count;
    item.costPoolCents = fields.costCents * fields.count;
    item.updatedAt = new Date().toISOString();
    applyOptional(item, fields);
    pushHistory({
      type: "edit",
      itemId: item.id,
      itemName: item.name,
      itemCode: item.code,
      qty: fields.count - before,
      money: itemMoney(item),
      detail: "Updated item · count " + before + " → " + fields.count
    });
    persist();
  }

  function removeItem(id) {
    const index = state.items.findIndex(function (item) { return item.id === id; });
    if (index < 0) return;
    const item = state.items[index];
    pushHistory({
      type: "delete",
      itemId: item.id,
      itemName: item.name,
      qty: item.count,
      money: itemMoney(item),
      detail: "Removed from stock · " + item.count + " on hand"
    });
    state.items.splice(index, 1);
    ui.confirmId = null;
    persist();
  }

  function returnedOf(sellId) {
    return state.history.reduce(function (sum, event) {
      return event.type === "return" && event.sourceId === sellId ? sum + event.qty : sum;
    }, 0);
  }

  function recordReturn(sell, qty, day, note) {
    const item = findItem(sell.itemId);
    if (!item) { toast("That item is no longer in stock."); return false; }
    const left = sell.qty - returnedOf(sell.id);
    if (qty < 1 || qty > left) { toast("You can return up to " + left + "."); return false; }
    if (item.count + qty > MAX_COUNT) { toast("That count is too large."); return false; }
    item.costPoolCents = (Number.isInteger(item.costPoolCents) ? item.costPoolCents : item.costCents * item.count) + sell.costCents * qty;
    item.count += qty;
    syncCost(item);
    item.updatedAt = new Date().toISOString();
    pushHistory({
      type: "return",
      day: day,
      itemId: item.id,
      itemName: item.name,
      itemCode: item.code,
      qty: qty,
      unitCents: sell.unitCents,
      costCents: sell.costCents,
      valueCents: sell.unitCents * qty,
      profitCents: -((sell.unitCents - sell.costCents) * qty),
      party: sell.party || "",
      note: note,
      sourceId: sell.id,
      money: eventMoney(sell),
      detail: "Returned " + qty
    });
    persist();
    return true;
  }

  function lastTrade() {
    for (let i = state.history.length - 1; i >= 0; i -= 1) {
      const event = state.history[i];
      if (event.type === "buy" || event.type === "sell" || event.type === "return") return event;
    }
    return null;
  }

  function undoLast() {
    const event = lastTrade();
    if (!event) { toast("Nothing to undo."); return; }
    const item = findItem(event.itemId);
    if (!item) { toast("That item is no longer in stock."); return; }
    if (event.type === "sell") {
      if (item.count + event.qty > MAX_COUNT) { toast("That count is too large."); return; }
      item.costPoolCents = (Number.isInteger(item.costPoolCents) ? item.costPoolCents : 0) + event.costCents * event.qty;
      item.count += event.qty;
      syncCost(item);
    } else {
      const unit = event.type === "buy" ? event.unitCents : event.costCents;
      if (item.count < event.qty) { toast("Stock changed after that, so it cannot be undone."); return; }
      item.costPoolCents = Math.max(0, (Number.isInteger(item.costPoolCents) ? item.costPoolCents : 0) - unit * event.qty);
      item.count -= event.qty;
      if (item.count === 0) item.costPoolCents = 0;
      else syncCost(item);
    }
    state.history = state.history.filter(function (row) { return row.id !== event.id; });
    persist();
    const returnDialog = document.getElementById("return-dialog");
    if (returnDialog && returnDialog.open) returnDialog.close();
    renderPage();
    toast("Undid the last " + event.type + ".");
  }

  function backupFile() {
    const payload = {
      kind: "ledger-backup",
      version: 2,
      currency: moneyList()[0],
      moneys: moneyList(),
      items: state.items,
      history: state.history
    };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "ledger-backup-" + dayKey() + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    toast("Backup downloaded.");
  }

  function restoreFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(String(reader.result || ""));
        const items = Array.isArray(data.items) ? data.items.filter(validItem).map(tidyItem) : [];
        const history = Array.isArray(data.history) ? data.history.filter(validEvent) : [];
        if (!items.length && !history.length) { toast("That file has no ledger."); return; }
        if (!window.confirm("Replace the ledger in this browser with this backup?")) return;
        state.items = items;
        state.history = history;
        state.moneys = normalizeMoneys(data.moneys, currencyOf(data));
        state.currency = state.moneys[0];
        persist();
        renderPage();
        toast("Backup loaded.");
      } catch (err) {
        toast("Could not read that file.");
      }
    };
    reader.readAsText(file);
  }

  function readImageFile(file, done) {
    if (!file) { done(""); return; }
    if (!/^image\//.test(file.type)) { toast("Choose an image file."); done(undefined); return; }
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const maxEdge = 480;
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        let url = canvas.toDataURL("image/jpeg", 0.82);
        if (url.length > 280000) url = canvas.toDataURL("image/jpeg", 0.6);
        if (!/^data:image\/jpeg;base64,/.test(url) || url.length > 280000) {
          toast("That image is too large.");
          done(undefined);
          return;
        }
        done(url);
      };
      img.onerror = function () { toast("Could not read that image."); done(undefined); };
      img.src = String(reader.result || "");
    };
    reader.onerror = function () { toast("Could not read that image."); done(undefined); };
    reader.readAsDataURL(file);
  }

  function itemProfitRows() {
    const map = {};
    state.history.forEach(function (event) {
      if (event.type !== "sell" && event.type !== "return") return;
      const symbol = eventMoney(event);
      const key = (event.itemId || event.itemName) + "\n" + symbol;
      if (!map[key]) map[key] = { id: event.itemId || "", name: event.itemName, money: symbol, profit: 0, qty: 0 };
      map[key].profit += event.profitCents;
      map[key].qty += event.type === "sell" ? event.qty : -event.qty;
    });
    return Object.keys(map).map(function (key) { return map[key]; }).sort(function (a, b) { return b.profit - a.profit; });
  }

  function chartProfit(activeDay, tall, symbol) {
    const rows = lastNDays(14).map(function (day) {
      return { day: day, profit: rollOf(eventsOn(day), symbol).profitCents };
    });
    const maxAbs = Math.max.apply(null, rows.map(function (row) { return Math.abs(row.profit); }).concat([1]));
    const hasNeg = rows.some(function (row) { return row.profit < 0; });
    const width = 560;
    const height = tall ? 280 : 180;
    const padT = 12;
    const padB = 24;
    const padL = 4;
    const padR = 4;
    const innerH = height - padT - padB;
    const base = hasNeg ? padT + innerH / 2 : padT + innerH;
    const maxH = hasNeg ? innerH / 2 - 6 : innerH - 8;
    const slot = (width - padL - padR) / rows.length;
    const barW = Math.min(tall ? 18 : 12, slot * 0.46);
    let body = '<line x1="' + padL + '" y1="' + base + '" x2="' + (width - padR) + '" y2="' + base + '" stroke="rgba(244,239,230,0.2)" stroke-width="1"></line>';
    rows.forEach(function (row, index) {
      const cx = padL + slot * index + slot / 2;
      const active = row.day === activeDay;
      const h = row.profit ? Math.max(3, (Math.abs(row.profit) / maxAbs) * maxH) : 0;
      const y = row.profit >= 0 ? base - h : base;
      const fill = row.profit > 0 ? (active ? "#b7dcc8" : "#6fa88a") : row.profit < 0 ? (active ? "#f0c2b8" : "#b77768") : "#6f6a60";
      const label = dayLabel(row.day, false) + ". Profit " + signedMoney(row.profit, symbol) + ".";
      body += '<g class="bar-hit" data-action="pick-day" data-day="' + row.day + '" tabindex="0" role="button" aria-label="' + escapeHtml(label) + '">';
      if (active) body += '<rect x="' + (padL + slot * index + 2) + '" y="2" width="' + (slot - 4) + '" height="' + (height - padB) + '" rx="6" fill="rgba(230,163,34,0.08)"></rect>';
      if (h) body += '<rect x="' + (cx - barW / 2) + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="3" fill="' + fill + '"></rect>';
      else body += '<rect x="' + (cx - 1) + '" y="' + (base - 1) + '" width="2" height="2" fill="#6f6a60"></rect>';
      body += '<text x="' + cx + '" y="' + (height - 6) + '" text-anchor="middle" class="' + (active ? "is-on" : "") + '">' + Number(row.day.slice(8)) + "</text>";
      body += '<rect x="' + (padL + slot * index) + '" y="0" width="' + slot + '" height="' + height + '" fill="transparent"><title>' + escapeHtml(label) + "</title></rect></g>";
    });
    return '<svg class="chart" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Profit for the last 14 days">' + body + "</svg>";
  }

  function chartKey() {
    return '<p class="chart-key"><span><i class="swatch profit"></i> Profit</span><span><i class="swatch loss"></i> Loss</span></p>';
  }

  function mixMarkup() {
    const symbol = activeChartMoney();
    const valued = state.items
      .filter(function (item) { return itemMoney(item) === symbol; })
      .map(function (item) { return { name: item.name, value: item.sellCents * item.count }; })
      .filter(function (item) { return item.value > 0; })
      .sort(function (a, b) { return b.value - a.value; });
    const total = valued.reduce(function (sum, item) { return sum + item.value; }, 0);
    const onHandCount = state.items.filter(function (item) { return item.count > 0 && itemMoney(item) === symbol; }).length;
    const hole = '<div class="donut-hole"><strong>' + onHandCount + '</strong><span>items</span></div>';
    if (!total) {
      return '<div class="mix-body"><div class="donut">' + hole + '</div><p class="empty-mix">Stock value shows here after items have a sell price and a count.</p></div>';
    }
    const rows = valued.slice(0, 5).map(function (item) { return { name: item.name, value: item.value }; });
    const rest = valued.slice(5).reduce(function (sum, item) { return sum + item.value; }, 0);
    if (rest > 0) rows.push({ name: "Other", value: rest });
    let cursor = 0;
    const stops = [];
    const legend = rows.map(function (row, index) {
      const pct = row.value / total * 100;
      const start = cursor;
      cursor += pct;
      const color = COLORS[index];
      stops.push(color + " " + start.toFixed(2) + "% " + cursor.toFixed(2) + "%");
      return '<div class="mix-row"><i class="dot" style="background:' + color + '"></i><span class="mix-name">' + escapeHtml(row.name) + '</span><span class="mix-pct">' + (pct >= 10 ? Math.round(pct) : pct.toFixed(1)) + '%</span><span class="mix-val">' + htmlMoney(row.value, symbol) + "</span></div>";
    }).join("");
    return '<div class="mix-body"><div class="donut" style="background:conic-gradient(' + stops.join(",") + ')">' + hole + '</div><div class="mix-legend">' + legend + "</div></div>";
  }

  function symbolsIn(events) {
    const found = [];
    (events || []).forEach(function (event) {
      if (event.type !== "buy" && event.type !== "sell" && event.type !== "return") return;
      const symbol = eventMoney(event);
      if (found.indexOf(symbol) === -1) found.push(symbol);
    });
    if (!found.length) found.push(moneyList()[0]);
    return found;
  }

  function rollOf(events, symbol) {
    return rollup((events || []).filter(function (event) { return eventMoney(event) === symbol; }));
  }

  function moneyStat(events, label, key, signed) {
    const symbols = symbolsIn(events);
    return symbols.map(function (symbol) {
      const roll = rollOf(events, symbol);
      const n = roll[key];
      const cls = signed ? (n < 0 ? "neg" : n > 0 ? "pos" : "") : "";
      const text = signed ? htmlSigned(n, symbol) : htmlMoney(n, symbol);
      const tag = symbols.length > 1 ? " " + escapeHtml(symbol) : "";
      return "<div><span>" + label + tag + "</span><strong class=\"" + cls + "\">" + text + "</strong></div>";
    }).join("");
  }

  function profitHeadline(events, className) {
    const symbols = symbolsIn(events);
    const blocks = symbols.map(function (symbol) {
      const n = rollOf(events, symbol).profitCents;
      const cls = n < 0 ? "neg" : n > 0 ? "pos" : "";
      return '<p class="' + className + " " + cls + '">' + htmlSigned(n, symbol) + "</p>";
    }).join("");
    return symbols.length > 1 ? '<div class="money-lines">' + blocks + "</div>" : blocks;
  }

  function chartMoneyPicker() {
    const list = moneyList();
    if (list.length < 2) return "";
    const active = activeChartMoney();
    return '<div class="chart-moneys">' + list.map(function (symbol) {
      return '<button type="button" class="chart-chip' + (symbol === active ? " is-on" : "") + '" data-action="chart-money" data-money="' + escapeHtml(symbol) + '">' + escapeHtml(symbol) + "</button>";
    }).join("") + "</div>";
  }

  function dayStats(events) {
    return symbolsIn(events).map(function (symbol) {
      const roll = rollOf(events, symbol);
      const netClass = roll.profitCents < 0 ? "neg" : roll.profitCents > 0 ? "pos" : "";
      const many = symbolsIn(events).length > 1;
      const tag = many ? " " + escapeHtml(symbol) : "";
      const returned = roll.returnQty
        ? "<div><span>Returned" + tag + "</span><strong>" + roll.returnQty + " · " + htmlMoney(roll.returnCents, symbol) + "</strong></div>"
        : "";
      return '<div class="day-stats">' +
        "<div><span>Bought" + tag + "</span><strong>" + roll.boughtQty + " · " + htmlMoney(roll.boughtCents, symbol) + "</strong></div>" +
        "<div><span>Sold" + tag + "</span><strong>" + roll.soldQty + " · " + htmlMoney(roll.soldCents, symbol) + "</strong></div>" +
        returned +
        '<div><span>Profit' + tag + '</span><strong class="' + netClass + '">' + htmlSigned(roll.profitCents, symbol) + "</strong></div>" +
        "</div>";
    }).join("");
  }

  function stockCards() {
    const present = [];
    state.items.forEach(function (item) {
      if (item.count < 1) return;
      const symbol = itemMoney(item);
      if (present.indexOf(symbol) === -1) present.push(symbol);
    });
    const symbols = present.length ? present : [moneyList()[0]];
    return symbols.map(function (symbol) {
      const stock = stockTotals(symbol);
      const tag = symbols.length > 1 ? " " + escapeHtml(symbol) : "";
      return '<div class="stat-grid" style="margin-top:0">' +
        "<div><span>At buy price" + tag + "</span><strong>" + htmlMoney(stock.cost, symbol) + "</strong></div>" +
        "<div><span>At sell price" + tag + "</span><strong>" + htmlMoney(stock.sell, symbol) + "</strong></div>" +
        "<div><span>On hand" + tag + "</span><strong>" + stock.units + " units</strong></div>" +
      "</div>";
    }).join("");
  }

  function renderDashboard() {
    const todayEvents = eventsOn(dayKey());
    document.getElementById("page").innerHTML =
      '<section class="hero">' +
        '<section class="card card-lead"><p class="kicker">Today’s profit</p>' +
          profitHeadline(todayEvents, "total-num") +
          '<p class="sub">Sell price minus buy price, kept separate for each money type.</p>' +
          dayStats(todayEvents) +
          '<div class="chart-head" style="margin-top:22px"><span class="kicker">Last 14 days</span>' + chartMoneyPicker() + "</div>" +
          chartProfit(dayKey(), false, activeChartMoney()) + chartKey() +
        "</section>" +
        '<section class="card"><p class="kicker">Stock</p><div style="height:12px"></div>' +
          stockCards() +
          '<div class="actions-row">' +
            '<a class="action-link action-buy" href="#buy">Buy</a>' +
            '<a class="action-link action-sell" href="#sell">Sell</a>' +
            '<a class="action-link action-stock" href="#stock">Edit items</a>' +
          "</div>" +
          '<div style="height:18px"></div>' + mixMarkup() +
        "</section>" +
      "</section>" + profitByItemCard();
  }

  function profitByItemCard() {
    const rows = itemProfitRows();
    if (!rows.length) return "";
    const body = rows.map(function (row) {
      const cls = row.profit < 0 ? "neg" : row.profit > 0 ? "pos" : "";
      const name = row.id
        ? '<button type="button" class="item-open" data-action="detail" data-id="' + escapeHtml(row.id) + '"><span class="item-name">' + escapeHtml(row.name) + "</span></button>"
        : escapeHtml(row.name);
      return "<tr><td>" + name + '</td><td class="num">' + row.qty + '</td><td class="num ' + cls + '">' + htmlSigned(row.profit, row.money) + "</td></tr>";
    }).join("");
    return '<section class="card"><p class="kicker">Profit by item</p><div class="table-scroll"><table class="tx"><thead><tr><th>Item</th><th class="num">Net sold</th><th class="num">Profit</th></tr></thead><tbody>' + body + "</tbody></table></div></section>";
  }

  function photoCell(item) {
    if (!item.image) return '<div class="photo"></div>';
    const id = escapeHtml(item.id);
    return '<div class="photo"><button type="button" class="photo-open" data-action="photo" data-id="' + id + '" aria-label="View photo of ' + escapeHtml(item.name) + '" title="View photo"><img class="thumb" alt="" src="' + item.image + '"></button></div>';
  }

  function addFormHtml() {
    return '<form class="card add-card" id="add-form"><p class="kicker">Add an item</p><div class="form-line">' +
      '<label class="field name-field">Item<input name="name" maxlength="80" required placeholder="Item name" autocomplete="off"></label>' +
      '<label class="field">Buy price<input name="cost" inputmode="decimal" required placeholder="0.00" autocomplete="off"></label>' +
      '<label class="field">Sell price<input name="sell" inputmode="decimal" required placeholder="0.00" autocomplete="off"></label>' +
        '<label class="field count-field">On hand<input name="count" inputmode="numeric" required value="0" autocomplete="off"></label>' +
        '<label class="field money-field">Money<select name="money">' + moneyOptions(moneyList()[0]) + "</select></label>" +
        '<label class="field">Category<input name="category" maxlength="40" placeholder="Optional" autocomplete="off"></label>' +
      '<label class="field file-field">Image<span class="file-pick"><input name="image" type="file" accept="image/*"><span class="file-face">Choose</span></span></label>' +
      '<button class="btn-gold" type="submit">Add item</button>' +
    '</div><p class="form-error" id="form-error" role="alert"></p>' +
    '<p class="hint">Name, buy price, and sell price are required. A count of zero stays off Stock and Sell until you buy some.</p></form>';
  }

  function bindAddForm() {
    const form = document.getElementById("add-form");
    if (!form) return;
    form.addEventListener("submit", onAdd);
    form.addEventListener("input", function () {
      const error = document.getElementById("form-error");
      if (error) error.textContent = "";
    });
  }

  function renderStock() {
    document.getElementById("page").innerHTML =
      addFormHtml() +
      '<section class="card"><div class="panel-head"><h2>Items</h2><div class="panel-tools"><label class="field">Sort<select id="sort-stock" aria-label="Sort items"><option value="name">Name</option><option value="count">On hand</option><option value="profit">Profit</option></select></label><input class="search" id="find" type="search" placeholder="Search items" aria-label="Search items"></div></div><div id="list"></div></section>';
    bindAddForm();
    document.getElementById("find").addEventListener("input", renderStockList);
    const sort = document.getElementById("sort-stock");
    sort.value = ui.sort || "name";
    sort.addEventListener("change", function () {
      ui.sort = sort.value;
      try { localStorage.setItem(SORT_KEY, ui.sort); } catch (err) {}
      renderStockList();
    });
    renderStockList();
  }

  function renderStockList() {
    const query = (document.getElementById("find").value || "").trim().toLowerCase();
    const items = sortedItems().filter(function (item) {
      return item.count > 0 && (!query || item.name.toLowerCase().indexOf(query) !== -1);
    });
    const list = document.getElementById("list");
    if (!state.items.some(function (item) { return item.count > 0; })) {
      list.innerHTML = '<div class="empty"><strong>Nothing on hand</strong><span>Add an item with a count, or buy more. Items at zero stay off this list.</span></div>';
      return;
    }
    if (!items.length) {
      list.innerHTML = '<div class="empty"><strong>No matching items</strong></div>';
      return;
    }
    const head = '<div class="list-head stock-grid"><span class="photo-h">Photo</span><span class="name">Item</span><span>Buy</span><span>Sell</span><span>On hand</span><span>Stock value</span><span></span></div>';
    const glyph = function (name) {
      const pen = ' fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
      const shapes = {
        edit: '<path' + pen + ' d="M4 20h4.2L19.2 9a2.1 2.1 0 0 0-3-3L5.2 16.8V20z"/><path' + pen + ' d="M13.2 7.2l3.6 3.6"/>',
        remove: '<path' + pen + ' d="M4.5 7h15M9 7V5h6v2M8 7l.7 12h6.6L16 7"/>',
        cancel: '<path' + pen + ' d="M7 7l10 10M17 7 7 17"/>',
        yes: '<path' + pen + ' d="M5 12.5 9.5 17 19 7.5"/>',
        back: '<path' + pen + ' d="M9 7 5 11l4 4M5 11h9a5 5 0 1 1 0 10h-2"/>'
      };
      return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + shapes[name] + "</svg>";
    };
    const iconButton = function (action, itemId, label, name, cls) {
      return '<button type="button" class="icon-btn ' + (cls || "btn-quiet") + '" data-action="' + action + '" data-id="' + itemId + '" aria-label="' + label + '" title="' + label + '">' + glyph(name) + "</button>";
    };
    const grouped = ui.sort === "name" && items.some(function (item) { return item.category; });
    let lastCat = null;
    const rows = items.map(function (item) {
      const id = escapeHtml(item.id);
      const actions = ui.confirmId === item.id
        ? iconButton("cancel-remove", id, "Cancel", "cancel") + iconButton("confirm-remove", id, "Remove", "yes", "btn-danger")
        : iconButton("edit", id, "Edit", "edit") + iconButton("ask-remove", id, "Remove", "remove", "btn-danger");
      const meta = item.category ? escapeHtml(item.category) : "";
      const group = grouped && item.category !== lastCat
        ? '<div class="group-label">' + escapeHtml(item.category || "No category") + "</div>"
        : "";
      if (grouped) lastCat = item.category || "";
      return group + '<div class="row stock-grid">' +
        photoCell(item) +
        '<div class="name"><button type="button" class="item-open" data-action="detail" data-id="' + id + '" title="View details"><span class="item-name">' + escapeHtml(item.name) + "</span>" +
          (meta ? '<span class="meta">' + meta + "</span>" : "") + "</button></div>" +
        '<div class="num">' + htmlMoney(costUnit(item), itemMoney(item)) + "</div>" +
        '<div class="num">' + htmlMoney(item.sellCents, itemMoney(item)) + "</div>" +
        '<div class="num">' + item.count + "</div>" +
        '<div class="num">' + htmlMoney(item.sellCents * item.count, itemMoney(item)) + "</div>" +
        '<div class="actions">' + actions + "</div></div>";
    }).join("");
    list.innerHTML = '<div class="table-scroll">' + head + rows + "</div>";
  }

  function readItemFields(form, image) {
    const name = form.name.value.replace(/\s+/g, " ").trim();
    const cost = parseMoney(form.cost.value);
    const sell = parseMoney(form.sell.value);
    const count = parseCount(form.count.value);
    if (!name) return { error: "Give the item a name." };
    if (cost === null || sell === null) return { error: "Enter buy and sell prices from 0 to 1,000,000." };
    if (count === null) return { error: "On hand is a whole number, 0 or more." };
    if (moneyList().indexOf(cleanMoney(form.money && form.money.value)) === -1) return { error: "Choose a money type." };
    return {
      name: name,
      costCents: cost,
      sellCents: sell,
      count: count,
      category: cleanText(form.category.value, 40),
      money: cleanMoney(form.money && form.money.value),
      image: image
    };
  }

  function onAdd(event) {
    event.preventDefault();
    const form = event.target;
    const error = document.getElementById("form-error");
    const file = form.image.files && form.image.files[0];
    const save = function (image) {
      if (image === undefined) return;
      const fields = readItemFields(form, image);
      if (fields.error) { error.textContent = fields.error; return; }
      error.textContent = "";
      addItem(fields);
      toast("Item added.");
      renderPage();
    };
    if (file) readImageFile(file, save);
    else save("");
  }

  function captureTradeMeta() {
    const day = document.getElementById("trade-day");
    const party = document.getElementById("trade-party");
    const note = document.getElementById("trade-note");
    if (day) ui.tradeDay = day.value;
    if (party) ui.tradeParty = party.value;
    if (note) ui.tradeNote = note.value;
  }

  function renderTrade() {
    captureTradeMeta();
    const buying = page === "buy";
    const chosen = validDay(ui.tradeDay) || dayKey();
    const tradeEvents = eventsOn(chosen);
    const roll = rollup(tradeEvents);
    const query = document.getElementById("find") ? document.getElementById("find").value : "";
    const title = buying ? "Buy" : "Sell";
    const when = chosen === dayKey() ? "today" : dayLabel(chosen, false);
    const lead = buying
      ? "Record stock you paid for. Buying does not change profit. Day, who, and note are optional."
      : "The buy price on the left stays fixed. Type the sell price beside it. Day, customer, and note are optional.";
    const summary = buying
      ? moneyStat(tradeEvents, "Spent " + escapeHtml(when), "boughtCents", false) + "<div><span>Units bought</span><strong>" + roll.boughtQty + "</strong></div>"
      : moneyStat(tradeEvents, "Profit " + escapeHtml(when), "profitCents", true) + moneyStat(tradeEvents, "Sold", "soldCents", false) + "<div><span>Units sold</span><strong>" + roll.soldQty + "</strong></div>";
    document.getElementById("page").innerHTML =
      '<section class="card"><p class="kicker">' + title + "</p>" +
        '<div class="form-line">' +
          '<label class="field day-field">Day<input id="trade-day" type="date" value="' + chosen + '"></label>' +
          '<label class="field who-field">' + (buying ? "From" : "Customer") + '<input id="trade-party" maxlength="80" placeholder="Optional" value="' + escapeHtml(ui.tradeParty) + '"></label>' +
          '<label class="field note-field">Note<input id="trade-note" maxlength="160" placeholder="Optional" value="' + escapeHtml(ui.tradeNote) + '"></label>' +
        "</div>" +
        '<div class="stat-grid">' + summary + "</div>" +
        '<p class="hint">' + lead + "</p></section>" +
      '<section class="card"><div class="panel-head"><h2>Items</h2><input class="search" id="find" type="search" placeholder="Search items" aria-label="Search items"></div><div id="list"></div></section>';
    const find = document.getElementById("find");
    find.value = query;
    find.addEventListener("input", renderTradeList);
    renderTradeList();
  }

  function renderTradeList() {
    const buying = page === "buy";
    const query = (document.getElementById("find").value || "").trim().toLowerCase();
    const items = sortedItems().filter(function (item) {
      if (!buying && item.count < 1) return false;
      return !query || item.name.toLowerCase().indexOf(query) !== -1;
    });
    const list = document.getElementById("list");
    if (!buying && !state.items.some(function (item) { return item.count > 0; })) {
      list.innerHTML = '<div class="empty"><strong>Nothing to sell</strong><span>Buy stock first. Items at zero stay off this page.</span></div>';
      return;
    }
    if (!state.items.length) {
      list.innerHTML = '<div class="empty"><strong>No items yet</strong><span><a href="#stock">Add an item</a> on Stock, then buy it here.</span></div>';
      return;
    }
    if (!items.length) {
      list.innerHTML = '<div class="empty"><strong>No matching items</strong></div>';
      return;
    }
    const grid = buying ? "buy-grid" : "sell-grid";
    const head = buying
      ? '<div class="list-head buy-grid"><span class="photo-h">Photo</span><span class="name">Item</span><span>On hand</span><span>Buy price</span><span>Qty</span><span></span></div>'
      : '<div class="list-head sell-grid"><span class="photo-h">Photo</span><span class="name">Item</span><span class="hand">On hand</span><span class="buy-static">Buy price</span><span class="sell-field">Sell price</span><span class="qty-field">Qty</span><span class="profit-cell">Profit</span><span class="actions"></span></div>';
    const rows = items.map(function (item) {
      const id = escapeHtml(item.id);
      const cost = costUnit(item);
      const price = buying ? cost : item.sellCents;
      const qtyDisabled = !buying && item.count === 0;
      const profit = item.sellCents - cost;
      let cells = photoCell(item) +
        '<div class="name"><button type="button" class="item-open" data-action="detail" data-id="' + id + '" title="View details"><span class="item-name">' + escapeHtml(item.name) + "</span></button></div>" +
        '<div class="num' + (buying ? "" : " hand") + '">' + item.count + "</div>";
      if (!buying) cells += '<div class="num buy-static" data-label="Buy price">' + htmlMoney(cost, itemMoney(item)) + "</div>";
      cells += '<div class="field-cell' + (buying ? "" : " sell-field") + '" data-label="' + (buying ? "Buy price" : "Sell price") + '"><input class="mini" data-price data-id="' + id + '" inputmode="decimal" value="' + priceInput(price) + '" aria-label="' + (buying ? "Buy" : "Sell") + " price for " + escapeHtml(item.name) + '"></div>' +
        '<div class="field-cell qty-field" data-label="Qty"><input class="mini" data-qty data-id="' + id + '" inputmode="numeric" value="1" aria-label="Quantity for ' + escapeHtml(item.name) + '"' + (qtyDisabled ? " disabled" : "") + "></div>";
      if (!buying) {
        const cls = profit < 0 ? "neg" : profit > 0 ? "pos" : "";
        cells += '<div class="num profit-cell ' + cls + '" data-profit data-id="' + id + '" data-label="Profit">' + htmlSigned(profit, itemMoney(item)) + "</div>";
      }
      const label = buying ? "Buy" : "Sell";
      const btnClass = buying ? "btn-gold" : "btn-sell";
      cells += '<div class="actions"><button type="button" class="' + btnClass + '" data-action="commit" data-id="' + id + '"' + (qtyDisabled ? " disabled" : "") + ">" + label + "</button></div>";
      return '<div class="row ' + grid + '" data-row="' + id + '">' + cells + "</div>";
    }).join("");
    list.innerHTML = '<div class="table-scroll">' + head + rows + "</div>";
  }

  function commitTrade(id) {
    const item = findItem(id);
    if (!item) return;
    const row = document.querySelector('[data-row="' + CSS.escape(id) + '"]');
    if (!row) return;
    const unit = parseMoney(row.querySelector("[data-price]").value);
    const qty = parseCount(row.querySelector("[data-qty]").value);
    if (unit === null) { toast("Enter a price from 0 to 1,000,000."); return; }
    if (qty === null || qty < 1) { toast("Quantity starts at 1."); return; }
    captureTradeMeta();
    const meta = tradeMeta();
    ui.tradeNote = "";
    const noteEl = document.getElementById("trade-note");
    if (noteEl) noteEl.value = "";
    if (page === "buy") {
      if (item.count + qty > MAX_COUNT) { toast("That count is too large."); return; }
      buy(item, qty, unit, meta);
      toast("Bought " + qty + " · " + money(unit * qty, itemMoney(item)));
    } else {
      if (qty > item.count) { toast("Only " + item.count + " in stock."); return; }
      const profit = sell(item, qty, unit, meta);
      toast("Sold " + qty + " · profit " + signedMoney(profit, itemMoney(item)));
    }
    renderTrade();
  }

  function byTime(events) {
    return events.slice().sort(function (a, b) {
      return a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0;
    });
  }

  const VIEW_COLS = [
    { id: "time", label: "Time", on: true },
    { id: "item", label: "Item", on: true },
    { id: "qty", label: "Qty", on: true, num: true },
    { id: "price", label: "Price", on: true, num: true },
    { id: "cost", label: "Buy price", on: false, num: true, sell: true },
    { id: "total", label: "Total", on: true, num: true },
    { id: "profit", label: "Profit", on: true, num: true, sell: true },
    { id: "party", label: "Who", on: true },
    { id: "note", label: "Note", on: true }
  ];

  function readView() {
    try {
      const raw = JSON.parse(localStorage.getItem(VIEW_KEY) || "null");
      return raw && typeof raw === "object" ? raw : {};
    } catch (err) {
      return {};
    }
  }

  function viewOn(id) {
    const saved = readView();
    if (Object.prototype.hasOwnProperty.call(saved, id)) return !!saved[id];
    const col = VIEW_COLS.find(function (item) { return item.id === id; });
    return !col || col.on;
  }

  function tradeTable(title, events, kind) {
    if (!events.length) {
      return "<div><h3>" + title + '</h3><p class="hint">Nothing ' + title.toLowerCase() + " in this view.</p></div>";
    }
    const cols = VIEW_COLS.filter(function (col) {
      if (kind === "buy" && col.sell) return false;
      return viewOn(col.id);
    });
    const head = "<tr>" + cols.map(function (col) {
      return '<th' + (col.num ? ' class="num"' : "") + ">" + col.label + "</th>";
    }).join("") + (kind === "sell" ? "<th></th>" : "") + "</tr>";
    const body = events.map(function (event) {
      const cells = cols.map(function (col) {
        if (col.id === "time") return "<td>" + escapeHtml(timeLabel(event.ts)) + "</td>";
        if (col.id === "item") {
          const label = '<span class="item-name">' + escapeHtml(event.itemName) + "</span>";
          return event.itemId
            ? '<td><button type="button" class="item-open" data-action="detail" data-id="' + escapeHtml(event.itemId) + '" title="View details">' + label + "</button></td>"
            : "<td>" + label + "</td>";
        }
        if (col.id === "qty") return '<td class="num">' + event.qty + "</td>";
        if (col.id === "price") return '<td class="num">' + htmlMoney(event.unitCents, eventMoney(event)) + "</td>";
        if (col.id === "cost") return '<td class="num">' + htmlMoney(event.costCents, eventMoney(event)) + "</td>";
        if (col.id === "total") return '<td class="num">' + htmlMoney(event.valueCents, eventMoney(event)) + "</td>";
        if (col.id === "profit") {
          const cls = event.profitCents < 0 ? "neg" : event.profitCents > 0 ? "pos" : "";
          return '<td class="num ' + cls + '">' + htmlSigned(event.profitCents, eventMoney(event)) + "</td>";
        }
        if (col.id === "party") return "<td>" + escapeHtml(event.party || "") + "</td>";
        return "<td>" + escapeHtml(event.note || "") + "</td>";
      }).join("");
      let action = "";
      if (kind === "sell") {
        const left = event.qty - returnedOf(event.id);
        action = left > 0
          ? '<td><button type="button" class="icon-btn btn-quiet" data-action="return" data-id="' + escapeHtml(event.id) + '" aria-label="Return" title="Return"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M9 7 5 11l4 4M5 11h9a5 5 0 1 1 0 10h-2"/></svg></button></td>'
          : "<td></td>";
      }
      return "<tr>" + cells + action + "</tr>";
    }).join("");
    return "<div><h3>" + title + '</h3><div class="table-scroll"><table class="tx"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div></div>";
  }

  function historyMatch(event) {
    const query = ui.histQuery.trim().toLowerCase();
    if (query) {
      const name = (event.itemName || "").toLowerCase();
      const code = (event.itemCode || "").toLowerCase();
      if (name.indexOf(query) === -1 && code.indexOf(query) === -1) return false;
    }
    if (ui.rangeFrom && event.day < ui.rangeFrom) return false;
    if (ui.rangeTo && event.day > ui.rangeTo) return false;
    return true;
  }

  function saveRange() {
    try {
      sessionStorage.setItem(RANGE_KEY, JSON.stringify({
        from: ui.rangeFrom, to: ui.rangeTo, q: ui.histQuery
      }));
    } catch (err) {}
  }

  function renderHistory() {
    const fromEl = document.getElementById("hist-from");
    const toEl = document.getElementById("hist-to");
    const findEl = document.getElementById("hist-find");
    if (fromEl) ui.rangeFrom = validDay(fromEl.value);
    if (toEl) ui.rangeTo = validDay(toEl.value);
    if (findEl) ui.histQuery = findEl.value;
    const today = dayKey();
    const open = ui.openDay || today;
    const filtered = !!(ui.rangeFrom || ui.rangeTo || ui.histQuery.trim());
    const pool = state.history.filter(function (event) {
      if (event.type !== "buy" && event.type !== "sell" && event.type !== "return") return false;
      if (filtered) return historyMatch(event);
      return event.day === open;
    });
    const keys = [];
    const seen = {};
    state.history.forEach(function (event) {
      if ((event.type === "buy" || event.type === "sell" || event.type === "return") && !seen[event.day]) {
        seen[event.day] = true;
        keys.push(event.day);
      }
    });
    if (!seen[today]) keys.push(today);
    keys.sort(function (a, b) { return b.localeCompare(a); });
    const title = filtered ? "Matching rows" : dayLabel(open, true);
    let html = '<section class="card hist-top">' +
      '<div class="hist-filters"><div class="form-line">' +
        '<label class="field day-field">From<input id="hist-from" type="date" value="' + escapeHtml(ui.rangeFrom) + '"></label>' +
        '<label class="field day-field">To<input id="hist-to" type="date" value="' + escapeHtml(ui.rangeTo) + '"></label>' +
        '<label class="field find-field">Item<input id="hist-find" type="search" placeholder="Item name" value="' + escapeHtml(ui.histQuery) + '"></label>' +
        '<button type="button" class="btn-quiet" id="hist-cols">Columns</button>' +
      '</div><p class="hint">Leave the dates empty to stay on one day. A range limits this page and the Excel download.</p></div>' +
      '<div class="hist-chart"><div class="chart-head"><span class="kicker">Profit, last 14 days</span>' + chartMoneyPicker() + "</div>" +
        chartProfit(open, false, activeChartMoney()) + chartKey() + "</div></section>";
    const bought = byTime(pool.filter(function (event) { return event.type === "buy"; }));
    const sold = byTime(pool.filter(function (event) { return event.type === "sell"; }));
    const returned = byTime(pool.filter(function (event) { return event.type === "return"; }));
    html += '<section class="card" id="open-day"><p class="kicker">' + escapeHtml(title) + "</p>" +
      profitHeadline(pool, "day-net") +
      dayStats(pool) +
      '<div class="tx-wrap">' + tradeTable("Bought", bought, "buy") + tradeTable("Sold", sold, "sell") + tradeTable("Returned", returned, "return") + "</div>" +
      '<p class="hint">Each row keeps the exact price. Use Return on a sale to put the stock back and remove that profit.</p></section>';
    const others = keys.filter(function (day) { return day !== open; });
    if (others.length) {
      html += '<h2 class="other-head">Other days</h2><div class="day-list">';
      html += others.map(function (day) {
        const dayEvents = eventsOn(day);
        return '<button type="button" class="day-row" data-action="pick-day" data-day="' + day + '">' +
          "<span>" + escapeHtml(dayLabel(day, false)) + "</span>" +
          "<span><small>Bought</small>" + symbolsIn(dayEvents).map(function (symbol) { return htmlMoney(rollOf(dayEvents, symbol).boughtCents, symbol); }).join(" · ") + "</span>" +
          "<span><small>Sold</small>" + symbolsIn(dayEvents).map(function (symbol) { return htmlMoney(rollOf(dayEvents, symbol).soldCents, symbol); }).join(" · ") + "</span>" +
          "<strong>" + symbolsIn(dayEvents).map(function (symbol) {
            const n = rollOf(dayEvents, symbol).profitCents;
            const cls = n < 0 ? "neg" : n > 0 ? "pos" : "";
            return '<span class="' + cls + '">' + htmlSigned(n, symbol) + "</span>";
          }).join(" · ") + "</strong></button>";
      }).join("");
      html += "</div>";
    }
    document.getElementById("page").innerHTML = html;
    ["hist-from", "hist-to", "hist-find"].forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        const caret = el.selectionStart;
        ui.rangeFrom = validDay(document.getElementById("hist-from").value);
        ui.rangeTo = validDay(document.getElementById("hist-to").value);
        ui.histQuery = document.getElementById("hist-find").value;
        saveRange();
        renderHistory();
        const next = document.getElementById(id);
        if (next) {
          next.focus();
          if (typeof caret === "number" && next.setSelectionRange) next.setSelectionRange(caret, caret);
        }
      });
    });
    const cols = document.getElementById("hist-cols");
    if (cols) cols.addEventListener("click", openViewDialog);
  }

  function renderPage() {
    if (page === "dashboard") renderDashboard();
    else if (page === "stock") renderStock();
    else if (page === "buy" || page === "sell") renderTrade();
    else renderHistory();
  }

  function xml(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function xmlMoney(cents) {
    const n = Number.isInteger(cents) ? cents : 0;
    const abs = Math.abs(n);
    return (n < 0 ? "-" : "") + Math.floor(abs / 100) + "." + String(abs % 100).padStart(2, "0");
  }

  function cell(type, value, style) {
    const styleAttr = style ? ' ss:StyleID="' + style + '"' : "";
    return "<Cell" + styleAttr + '><Data ss:Type="' + type + '">' + value + "</Data></Cell>";
  }

  function xrow(cells) { return "<Row>" + cells.join("") + "</Row>"; }

  function sheet(name, rows) {
    return '<Worksheet ss:Name="' + xml(name) + '"><Table>' + rows.join("") + "</Table>" +
      '<WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane><ActivePane>2</ActivePane></WorksheetOptions></Worksheet>';
  }

  function readExportChoice() {
    try {
      const raw = JSON.parse(localStorage.getItem(COL_KEY) || "null");
      return raw && typeof raw === "object" ? raw : {};
    } catch (err) {
      return {};
    }
  }

  function columnOn(saved, sheetId, colId) {
    const sheet = saved[sheetId];
    if (!sheet || typeof sheet !== "object" || !Object.prototype.hasOwnProperty.call(sheet, colId)) return true;
    return !!sheet[colId];
  }

  function exportCatalog() {
    const names = { buy: "Buy", sell: "Sell", return: "Return", create: "Item", edit: "Edit", delete: "Remove" };
    const blank = function () { return cell("String", "", "hdr"); };
    return [
      {
        id: "stock",
        title: "Stock",
        columns: [
          { id: "item", label: "Item", cell: function (item) { return cell("String", xml(item.name)); }, total: function () { return cell("String", "Total", "hdr"); } },
          { id: "money", label: "Money", cell: function (item) { return cell("String", xml(itemMoney(item))); }, total: blank },
          { id: "category", label: "Category", cell: function (item) { return cell("String", xml(item.category || "")); }, total: blank },
          { id: "buy", label: "Buy price", cell: function (item) { return cell("Number", xmlMoney(costUnit(item)), "money"); }, total: blank },
          { id: "sell", label: "Sell price", cell: function (item) { return cell("Number", xmlMoney(item.sellCents), "money"); }, total: blank },
          { id: "hand", label: "On hand", cell: function (item) { return cell("Number", String(item.count), "int"); }, total: function (totals) { return cell("Number", String(totals.units), "intBold"); } },
          { id: "atCost", label: "Stock at cost", cell: function (item) { return cell("Number", xmlMoney(costUnit(item) * item.count), "money"); }, total: function (totals) { return cell("Number", xmlMoney(totals.cost), "moneyBold"); } },
          { id: "atSell", label: "Stock at sell price", cell: function (item) { return cell("Number", xmlMoney(item.sellCents * item.count), "money"); }, total: function (totals) { return cell("Number", xmlMoney(totals.sell), "moneyBold"); } }
        ]
      },
      {
        id: "daily",
        title: "Daily",
        columns: [
          { id: "date", label: "Date", cell: function (row) { return cell("String", row.day); } },
          { id: "money", label: "Money", cell: function (row) { return cell("String", xml(row.money)); } },
          { id: "boughtQty", label: "Units bought", cell: function (row) { return cell("Number", String(row.roll.boughtQty), "int"); } },
          { id: "spent", label: "Spent", cell: function (row) { return cell("Number", xmlMoney(row.roll.boughtCents), "money"); } },
          { id: "soldQty", label: "Units sold", cell: function (row) { return cell("Number", String(row.roll.soldQty), "int"); } },
          { id: "received", label: "Received", cell: function (row) { return cell("Number", xmlMoney(row.roll.soldCents), "money"); } },
          { id: "returned", label: "Units returned", cell: function (row) { return cell("Number", String(row.roll.returnQty || 0), "int"); } },
          { id: "profit", label: "Profit", cell: function (row) { return cell("Number", xmlMoney(row.roll.profitCents), "money"); } }
        ]
      },
      {
        id: "history",
        title: "History",
        columns: [
          { id: "date", label: "Date", cell: function (event) { return cell("String", event.day); } },
          { id: "time", label: "Time", cell: function (event) { return cell("String", xml(timeLabel(event.ts))); } },
          { id: "type", label: "Type", cell: function (event) { return cell("String", names[event.type] || "Change"); } },
          { id: "item", label: "Item", cell: function (event) { return cell("String", xml(event.itemName)); } },
          { id: "money", label: "Money", cell: function (event) { return cell("String", xml(eventMoney(event))); } },
          { id: "qty", label: "Qty", cell: function (event) { return cell("Number", String(event.qty || 0), "int"); } },
          { id: "unit", label: "Unit price", cell: function (event) { return cell("Number", xmlMoney(event.unitCents || 0), "money"); } },
          { id: "cost", label: "Unit cost", cell: function (event) { return cell("Number", xmlMoney(event.costCents || 0), "money"); } },
          { id: "amount", label: "Amount", cell: function (event) { return cell("Number", xmlMoney(event.valueCents || 0), "money"); } },
          { id: "profit", label: "Profit", cell: function (event) { return cell("Number", xmlMoney(event.profitCents || 0), "money"); } },
          { id: "party", label: "Who", cell: function (event) { return cell("String", xml(event.party || "")); } },
          { id: "note", label: "Note", cell: function (event) { return cell("String", xml(event.note || "")); } }
        ]
      }
    ];
  }

  function activeColumns(group, choice) {
    return group.columns.filter(function (col) { return columnOn(choice, group.id, col.id); });
  }

  function dataSheet(name, columns, records, totalRecord) {
    if (!columns.length) return "";
    const rows = [xrow(columns.map(function (col) { return cell("String", xml(col.label), "hdr"); }))];
    records.forEach(function (record) {
      rows.push(xrow(columns.map(function (col) { return col.cell(record); })));
    });
    if (totalRecord) rows.push(xrow(columns.map(function (col) { return col.total(totalRecord); })));
    return sheet(name, rows);
  }

  function dayInRange(day, range) {
    if (!range) return true;
    if (range.from && day < range.from) return false;
    if (range.to && day > range.to) return false;
    return true;
  }

  function exportExcel(choice, range) {
    const catalog = exportCatalog();
    const query = range && range.query ? range.query.trim().toLowerCase() : "";
    const byDay = {};
    state.history.forEach(function (event) {
      if (event.type !== "buy" && event.type !== "sell" && event.type !== "return") return;
      if (!dayInRange(event.day, range)) return;
      if (!byDay[event.day]) byDay[event.day] = [];
      byDay[event.day].push(event);
    });
    const daily = [];
    Object.keys(byDay).sort().forEach(function (day) {
      symbolsIn(byDay[day]).forEach(function (symbol) {
        daily.push({ day: day, money: symbol, roll: rollOf(byDay[day], symbol) });
      });
    });
    const history = state.history.slice().sort(function (a, b) { return a.ts.localeCompare(b.ts); }).filter(function (event) {
      if (!dayInRange(event.day, range)) return false;
      if (!query) return true;
      const name = (event.itemName || "").toLowerCase();
      const code = (event.itemCode || "").toLowerCase();
      return name.indexOf(query) !== -1 || code.indexOf(query) !== -1;
    });
    const stockRows = sortedItems().filter(function (item) { return item.count > 0; });
    const stockSymbols = [];
    stockRows.forEach(function (item) {
      const symbol = itemMoney(item);
      if (stockSymbols.indexOf(symbol) === -1) stockSymbols.push(symbol);
    });
    const records = { stock: stockRows, daily: daily, history: history };
    const totals = { stock: stockSymbols.length === 1 ? stockTotals(stockSymbols[0]) : null };
    const body = catalog.map(function (group) {
      return dataSheet(group.title, activeColumns(group, choice), records[group.id], totals[group.id]);
    }).join("");
    const workbook = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<?mso-application progid="Excel.Sheet"?>' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      "<Styles>" +
      '<Style ss:ID="hdr"><Font ss:Bold="1"/><Interior ss:Color="#F4EFE6" ss:Pattern="Solid"/></Style>' +
      '<Style ss:ID="money"><NumberFormat ss:Format="#,##0.00"/></Style>' +
      '<Style ss:ID="moneyBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0.00"/></Style>' +
      '<Style ss:ID="int"><NumberFormat ss:Format="#,##0"/></Style>' +
      '<Style ss:ID="intBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0"/></Style>' +
      "</Styles>" + body + "</Workbook>";
    const blob = new Blob(["\uFEFF" + workbook], { type: "application/vnd.ms-excel" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "ledger-" + dayKey() + ".xls";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }

  function exportDialogHtml() {
    const saved = readExportChoice();
    const groups = exportCatalog().map(function (group) {
      const boxes = group.columns.map(function (col) {
        const on = columnOn(saved, group.id, col.id);
        return '<label><input type="checkbox" name="col" data-sheet="' + group.id + '" value="' + col.id + '"' + (on ? " checked" : "") + "><span>" + escapeHtml(col.label) + "</span></label>";
      }).join("");
      const allOn = group.columns.every(function (col) { return columnOn(saved, group.id, col.id); });
      return '<fieldset class="sheet-block"><div class="sheet-head"><span class="sheet-title">' + group.title + '</span><label class="sheet-all"><input type="checkbox" data-sheet-all="' + group.id + '"' + (allOn ? " checked" : "") + "><span>All</span></label></div><div class=\"col-grid\">" + boxes + "</div></fieldset>";
    }).join("");
    return '<form id="export-form"><h3>Choose columns</h3><p class="hint">Only the columns you tick are written into the Excel file. Leave the dates empty to include every day. Stock is always the current list.</p><div class="form-line"><label class="field day-field">From<input type="date" name="from" value="' + escapeHtml(ui.rangeFrom) + '"></label><label class="field day-field">To<input type="date" name="to" value="' + escapeHtml(ui.rangeTo) + '"></label></div><div class="sheet-list">' + groups + '</div><p class="form-error" id="export-error" role="alert"></p><div class="dialog-actions"><button type="button" class="btn-quiet" id="export-cancel">Cancel</button><button type="submit" class="btn-gold">Download</button></div></form>';
  }

  function syncExportMasters(dialog) {
    dialog.querySelectorAll("[data-sheet-all]").forEach(function (all) {
      const boxes = dialog.querySelectorAll('input[name="col"][data-sheet="' + all.dataset.sheetAll + '"]');
      let on = 0;
      Array.prototype.forEach.call(boxes, function (box) { if (box.checked) on += 1; });
      all.checked = boxes.length > 0 && on === boxes.length;
      all.indeterminate = on > 0 && on < boxes.length;
    });
  }

  function openExportDialog() {
    let dialog = document.getElementById("export-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "export-dialog";
      dialog.className = "export-dialog";
      document.body.appendChild(dialog);
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.id === "export-cancel") dialog.close();
      });
      dialog.addEventListener("change", function (event) {
        const input = event.target;
        if (input.matches("[data-sheet-all]")) {
          dialog.querySelectorAll('input[name="col"][data-sheet="' + input.dataset.sheetAll + '"]').forEach(function (box) {
            box.checked = input.checked;
          });
        }
        syncExportMasters(dialog);
        const error = document.getElementById("export-error");
        if (error) error.textContent = "";
      });
      dialog.addEventListener("submit", function (event) {
        event.preventDefault();
        const form = event.target;
        const choice = {};
        let count = 0;
        form.querySelectorAll('input[name="col"]').forEach(function (box) {
          if (!choice[box.dataset.sheet]) choice[box.dataset.sheet] = {};
          choice[box.dataset.sheet][box.value] = box.checked;
          if (box.checked) count += 1;
        });
        const error = document.getElementById("export-error");
        if (!count) {
          error.textContent = "Tick at least one column.";
          return;
        }
        try {
          localStorage.setItem(COL_KEY, JSON.stringify(choice));
          const from = validDay(form.querySelector('[name="from"]').value);
          const to = validDay(form.querySelector('[name="to"]').value);
          ui.rangeFrom = from;
          ui.rangeTo = to;
          saveRange();
          exportExcel(choice, { from: from, to: to, query: ui.histQuery });
          dialog.close();
          toast("Excel file downloaded.");
        } catch (err) {
          error.textContent = "Could not create the Excel file.";
        }
      });
    }
    dialog.innerHTML = exportDialogHtml();
    syncExportMasters(dialog);
    dialog.showModal();
  }

  function openViewDialog() {
    let dialog = document.getElementById("view-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "view-dialog";
      dialog.className = "export-dialog";
      document.body.appendChild(dialog);
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.id === "view-cancel") dialog.close();
      });
      dialog.addEventListener("submit", function (event) {
        event.preventDefault();
        const choice = {};
        dialog.querySelectorAll('input[name="view"]').forEach(function (box) {
          choice[box.value] = box.checked;
        });
        try { localStorage.setItem(VIEW_KEY, JSON.stringify(choice)); } catch (err) {}
        dialog.close();
        if (page === "history") renderHistory();
      });
    }
    const boxes = VIEW_COLS.map(function (col) {
      return '<label><input type="checkbox" name="view" value="' + col.id + '"' + (viewOn(col.id) ? " checked" : "") + "><span>" + escapeHtml(col.label) + "</span></label>";
    }).join("");
    dialog.innerHTML = '<form><h3>History columns</h3><p class="hint">Tick the columns to show. Price is the exact buy or sell price.</p><div class="col-grid">' + boxes + '</div><div class="dialog-actions"><button type="button" class="btn-quiet" id="view-cancel">Cancel</button><button type="submit" class="btn-gold">Show</button></div></form>';
    dialog.showModal();
  }

  function openReturn(id) {
    const sell = state.history.find(function (event) { return event.id === id && event.type === "sell"; });
    if (!sell) return;
    const left = sell.qty - returnedOf(sell.id);
    if (left < 1) { toast("That sale is already returned."); return; }
    let dialog = document.getElementById("return-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "return-dialog";
      document.body.appendChild(dialog);
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.id === "return-cancel") dialog.close();
      });
      dialog.addEventListener("submit", function (event) {
        event.preventDefault();
        const form = event.target;
        const sellEvent = state.history.find(function (row) { return row.id === form.getAttribute("data-sell"); });
        const qty = parseCount(form.qty.value);
        const day = validDay(form.day.value) || dayKey();
        const error = form.querySelector(".form-error");
        if (!sellEvent) { dialog.close(); return; }
        if (qty === null || qty < 1) { error.textContent = "Quantity starts at 1."; return; }
        if (recordReturn(sellEvent, qty, day, form.note.value)) {
          dialog.close();
          toast("Return recorded. Profit for that day is reduced.");
          renderPage();
        }
      });
    }
    dialog.innerHTML = '<form data-sell="' + escapeHtml(sell.id) + '"><h3>Return ' + escapeHtml(sell.itemName) + '</h3><p class="hint">Up to ' + left + " at " + htmlMoney(sell.unitCents, eventMoney(sell)) + '. Stock comes back and the profit is removed on the day you pick.</p><div class="form-line"><label class="field count-field">Qty<input name="qty" inputmode="numeric" required value="' + left + '"></label><label class="field day-field">Day<input name="day" type="date" required value="' + dayKey() + '"></label><label class="field note-field">Note<input name="note" maxlength="160" placeholder="Optional"></label></div><p class="form-error" role="alert"></p><div class="dialog-actions"><button type="button" class="btn-quiet" id="return-cancel">Cancel</button><button type="submit" class="btn-gold">Record return</button></div></form>';
    dialog.showModal();
  }

  function dropMoney(symbol) {
    const clean = cleanMoney(symbol);
    if (moneyList().length < 2 || moneyList().indexOf(clean) === -1) return;
    const used = state.items.some(function (item) { return itemMoney(item) === clean; })
      || state.history.some(function (event) { return eventMoney(event) === clean; });
    if (used) { toast(clean + " is still used by an item or by history."); return; }
    state.moneys = moneyList().filter(function (item) { return item !== clean; });
    state.currency = state.moneys[0];
    if (ui.chartMoney === clean) ui.chartMoney = "";
    persist();
    renderNav();
    renderPage();
  }

  function renderNav() {
    const links = [
      ["dashboard", "#dashboard", "Dashboard"],
      ["stock", "#stock", "Stock"],
      ["buy", "#buy", "Buy"],
      ["sell", "#sell", "Sell"],
      ["history", "#history", "History"]
    ];
    document.getElementById("nav").innerHTML =
      '<div class="top"><a class="brand" href="#dashboard">' +
        '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#e6a322"/><path d="M8 11h16M8 16h16M8 21h10" stroke="#1a1408" stroke-width="2" fill="none"/></svg>' +
        "<div><h1>Ledger</h1><p>Buy, sell, and the day’s profit</p></div></a>" +
        '<div class="top-actions"><div class="money-bar"><span class="money-label">Money</span>' +
          moneyList().map(function (symbol) {
            const drop = moneyList().length > 1
              ? '<button type="button" class="chip-x" data-action="drop-money" data-money="' + escapeHtml(symbol) + '" aria-label="Remove ' + escapeHtml(symbol) + '" title="Remove">×</button>'
              : "";
            return '<span class="money-chip">' + escapeHtml(symbol) + drop + "</span>";
          }).join("") +
          '<form id="money-add" class="money-add"><input id="money-new" maxlength="6" placeholder="€" aria-label="New money type" autocomplete="off"><button type="submit" class="btn-quiet">Add</button></form></div>' +
        '<button type="button" class="btn-quiet" id="undo">Undo</button>' +
        '<button type="button" class="btn-quiet" id="backup">Backup</button>' +
        '<label class="btn-quiet file-btn">Restore<input id="restore" type="file" accept="application/json,.json"></label>' +
        '<button type="button" class="btn-gold" id="export">Export Excel</button></div></div>' +
      '<nav class="nav" aria-label="Pages">' + links.map(function (link) {
        return '<a href="' + link[1] + '"' + (link[0] === page ? ' class="is-on" aria-current="page"' : "") + ">" + link[2] + "</a>";
      }).join("") + "</nav>";
    document.getElementById("money-add").addEventListener("submit", function (event) {
      event.preventDefault();
      const input = document.getElementById("money-new");
      const symbol = cleanMoney(input.value);
      if (!symbol) { toast("Type a symbol, like € or USD."); return; }
      if (moneyList().indexOf(symbol) !== -1) { toast(symbol + " is already a money type."); return; }
      if (moneyList().length >= 8) { toast("Eight money types is the limit."); return; }
      state.moneys.push(symbol);
      state.currency = state.moneys[0];
      persist();
      renderNav();
      renderPage();
      toast("Added " + symbol + ".");
    });
    document.getElementById("export").addEventListener("click", openExportDialog);
    document.getElementById("undo").addEventListener("click", undoLast);
    document.getElementById("backup").addEventListener("click", backupFile);
    document.getElementById("restore").addEventListener("change", function (event) {
      const file = event.target.files && event.target.files[0];
      event.target.value = "";
      if (file) restoreFile(file);
    });
  }

  function openItem(id) {
    const item = findItem(id);
    const trades = state.history.filter(function (event) {
      return event.itemId === id && (event.type === "buy" || event.type === "sell" || event.type === "return");
    }).sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });
    if (!item && !trades.length) return;
    const name = item ? item.name : trades[0].itemName;
    const category = item ? item.category : "";
    const kinds = { buy: "Buy", sell: "Sell", return: "Return" };
    const symbol = item ? itemMoney(item) : (trades[0] ? eventMoney(trades[0]) : moneyList()[0]);
    let dialog = document.getElementById("item-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "item-dialog";
      dialog.className = "item-dialog";
      document.body.appendChild(dialog);
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.id === "item-close") dialog.close();
      });
    }
    const photo = item && item.image ? '<img class="detail-photo" alt="" src="' + item.image + '">' : "";
    const stockBits = item
      ? '<p class="kicker">Stock</p><div class="stat-grid">' +
          "<div><span>Buy price</span><strong>" + htmlMoney(costUnit(item), symbol) + "</strong></div>" +
          "<div><span>Sell price</span><strong>" + htmlMoney(item.sellCents, symbol) + "</strong></div>" +
          "<div><span>On hand</span><strong>" + item.count + "</strong></div>" +
          "<div><span>Stock value</span><strong>" + htmlMoney(item.sellCents * item.count, symbol) + "</strong></div>" +
        "</div>"
      : '<p class="hint">This item is no longer in stock.</p>';
    const rows = trades.slice(0, 20).map(function (event) {
      return "<tr><td>" + escapeHtml(dayLabel(event.day, false)) + "</td><td>" + kinds[event.type] + '</td><td class="num">' + event.qty + '</td><td class="num">' + htmlMoney(event.unitCents, eventMoney(event)) + "</td><td>" + escapeHtml(event.party || "") + "</td><td>" + escapeHtml(event.note || "") + "</td></tr>";
    }).join("");
    const activity = trades.length
      ? '<div class="detail-activity"><p class="kicker">Activity</p><div class="table-scroll"><table class="tx"><thead><tr><th>Date</th><th>Type</th><th class="num">Qty</th><th class="num">Price</th><th>Who</th><th>Note</th></tr></thead><tbody>' + rows + "</tbody></table></div></div>"
      : '<p class="hint">No buys or sales yet.</p>';
    const editBtn = item && document.getElementById("edit-form")
      ? '<button type="button" class="btn-quiet" data-action="edit" data-id="' + escapeHtml(item.id) + '">Edit</button>'
      : "";
    dialog.innerHTML =
      photo + '<div class="detail-top">' +
        "<div><p class=\"kicker\">" + escapeHtml(category || "Item") + "</p><h3>" + escapeHtml(name) + "</h3></div></div>" +
      stockBits +
      '<p class="kicker detail-next">Trades</p>' + dayStats(trades) + activity +
      '<div class="dialog-actions">' + editBtn + '<button type="button" class="btn-gold" id="item-close">Close</button></div>';
    dialog.showModal();
  }

  let editPreviewUrl = "";

  function showEditPhoto(src) {
    if (editPreviewUrl) {
      URL.revokeObjectURL(editPreviewUrl);
      editPreviewUrl = "";
    }
    if (src && src.indexOf("blob:") === 0) editPreviewUrl = src;
    const thumb = document.getElementById("edit-thumb");
    const empty = document.getElementById("edit-empty");
    const clear = document.getElementById("edit-clear");
    const has = !!src;
    if (thumb) {
      thumb.hidden = !has;
      thumb.src = src || "";
    }
    if (empty) empty.hidden = has;
    if (clear) clear.disabled = !has;
  }

  function openPhoto(id) {
    const item = findItem(id);
    if (!item || !item.image) return;
    let dialog = document.getElementById("photo-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "photo-dialog";
      dialog.className = "photo-dialog";
      dialog.innerHTML = '<img id="photo-full" alt=""><button type="button" class="btn-quiet" id="photo-close">Close</button>';
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.id === "photo-close") dialog.close();
      });
      document.body.appendChild(dialog);
    }
    const img = document.getElementById("photo-full");
    img.src = item.image;
    img.alt = item.name;
    dialog.showModal();
  }

  function openEdit(id) {
    const item = findItem(id);
    const dialog = document.getElementById("edit-dialog");
    const form = document.getElementById("edit-form");
    if (!item || !dialog || !form) return;
    ui.editingId = id;
    form.name.value = item.name;
    form.cost.value = priceInput(costUnit(item));
    form.sell.value = priceInput(item.sellCents);
    form.count.value = String(item.count);
    form.money.innerHTML = moneyOptions(itemMoney(item));
    form.category.value = item.category || "";
    form.image.value = "";
    form.clearImage.checked = false;
    showEditPhoto(item.image || "");
    document.getElementById("edit-error").textContent = "";
    dialog.showModal();
    form.name.focus();
  }

  function onEditSubmit(event) {
    event.preventDefault();
    const item = findItem(ui.editingId);
    const form = event.target;
    const error = document.getElementById("edit-error");
    if (!item) { document.getElementById("edit-dialog").close(); return; }
    const file = form.image.files && form.image.files[0];
    const save = function (image) {
      if (image === undefined && file) return;
      const fields = readItemFields(form, form.clearImage.checked ? "" : (file ? image : undefined));
      if (fields.error) { error.textContent = fields.error; return; }
      saveEdit(item, fields);
      document.getElementById("edit-dialog").close();
      toast("Item updated.");
      renderStockList();
    };
    if (file) readImageFile(file, save);
    else save(undefined);
  }

  document.addEventListener("click", function (event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) {
      if (ui.confirmId) {
        ui.confirmId = null;
        if (page === "stock") renderStockList();
      }
      return;
    }
    const action = actionEl.dataset.action;
    const id = actionEl.dataset.id;
    if (action === "pick-day") {
      ui.openDay = actionEl.dataset.day;
      const next = "#history/" + actionEl.dataset.day;
      if (location.hash !== next) location.hash = next.slice(1);
      else renderHistory();
      return;
    }
    if (action === "detail") { openItem(id); return; }
    if (action === "chart-money") {
      ui.chartMoney = actionEl.dataset.money || "";
      renderPage();
      return;
    }
    if (action === "drop-money") { dropMoney(actionEl.dataset.money || ""); return; }
    if (action === "photo") { openPhoto(id); return; }
    if (action === "commit") { commitTrade(id); return; }
    if (action === "return") { openReturn(id); return; }
    if (action === "edit") {
      const itemDialog = document.getElementById("item-dialog");
      if (itemDialog && itemDialog.open) itemDialog.close();
      openEdit(id);
      return;
    }
    if (action === "ask-remove") { ui.confirmId = id; renderStockList(); return; }
    if (action === "cancel-remove") { ui.confirmId = null; renderStockList(); return; }
    if (action === "confirm-remove") {
      removeItem(id);
      toast("Item removed.");
      renderStockList();
    }
  });

  document.addEventListener("keydown", function (event) {
    const pick = event.target.closest && event.target.closest('[data-action="pick-day"]');
    if (pick && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      pick.click();
      return;
    }
    if (event.key === "Enter" && event.target.matches && event.target.matches("[data-price], [data-qty]")) {
      event.preventDefault();
      commitTrade(event.target.dataset.id);
    }
  });

  document.addEventListener("change", function (event) {
    if (!event.target.matches || !event.target.matches('input[type="file"]')) return;
    const file = event.target.files && event.target.files[0];
    const face = event.target.parentElement && event.target.parentElement.querySelector(".file-face");
    if (face) face.textContent = file ? "Image set" : "Choose";
    if (file && event.target.form && event.target.form.id === "edit-form") {
      event.target.form.clearImage.checked = false;
      showEditPhoto(URL.createObjectURL(file));
    }
  });

  document.addEventListener("input", function (event) {
    if (page !== "sell") return;
    const row = event.target.closest && event.target.closest("[data-row]");
    if (!row || !event.target.matches("[data-price], [data-qty]")) return;
    const item = findItem(row.getAttribute("data-row"));
    const out = row.querySelector("[data-profit]");
    if (!item || !out) return;
    const unit = parseMoney(row.querySelector("[data-price]").value);
    const qty = parseCount(row.querySelector("[data-qty]").value);
    if (unit === null || qty === null) {
      out.textContent = "—";
      out.classList.remove("pos", "neg");
      return;
    }
    const profit = (unit - costUnit(item)) * qty;
    out.textContent = signedMoney(profit, itemMoney(item));
    out.classList.toggle("pos", profit > 0);
    out.classList.toggle("neg", profit < 0);
  });

  const TITLES = {
    dashboard: "Ledger — Dashboard",
    stock: "Ledger — Stock",
    buy: "Ledger — Buy",
    sell: "Ledger — Sell",
    history: "Ledger — History"
  };
  const FEET = {
    dashboard: "Saved in this browser. Open this file again and the same items and history are here. Profit is the sell price minus the buy price of items sold that day.",
    stock: "Saved in this browser. Open this file again and the same items and history are here. Set a buy price and a sell price here. Record payments on Buy, and sales on Sell.",
    buy: "Saved in this browser. Open this file again and the same items and history are here. A buy adds stock and records what you paid. It is not profit.",
    sell: "Saved in this browser. Open this file again and the same items and history are here. The buy price is fixed on the left. Change only the sell price.",
    history: "Saved in this browser. Open this file again and the same items and history are here. Each row keeps the exact buy or sell price."
  };

  function pageFromHash() {
    const name = (location.hash || "").replace(/^#/, "").split("/")[0];
    if (name === "stock" || name === "buy" || name === "sell" || name === "history" || name === "dashboard") return name;
    return "dashboard";
  }

  function dayFromHash() {
    const parts = (location.hash || "").replace(/^#/, "").split("/");
    return parts[0] === "history" && /^\d{4}-\d{2}-\d{2}$/.test(parts[1] || "") ? parts[1] : "";
  }

  function applyPage() {
    page = pageFromHash();
    const day = dayFromHash();
    if (day) ui.openDay = day;
    document.title = TITLES[page];
    document.body.dataset.page = page;
    const foot = document.querySelector(".foot");
    if (foot) foot.textContent = FEET[page];
    renderNav();
    renderPage();
  }

  adoptMigrated();
  load();
  try {
    const savedSort = localStorage.getItem(SORT_KEY);
    if (savedSort === "count" || savedSort === "profit" || savedSort === "name") ui.sort = savedSort;
  } catch (err) {}
  try {
    const range = JSON.parse(sessionStorage.getItem(RANGE_KEY) || "null");
    if (range && typeof range === "object") {
      ui.rangeFrom = validDay(range.from);
      ui.rangeTo = validDay(range.to);
      ui.histQuery = cleanText(range.q, 80);
    }
  } catch (err) {}
  ui.openDay = dayFromHash() || dayKey();
  applyPage();
  window.addEventListener("hashchange", applyPage);
  const editForm = document.getElementById("edit-form");
  if (editForm) {
    editForm.addEventListener("submit", onEditSubmit);
    document.getElementById("edit-cancel").addEventListener("click", function () {
      document.getElementById("edit-dialog").close();
    });
    document.getElementById("edit-clear").addEventListener("click", function () {
      editForm.image.value = "";
      editForm.clearImage.checked = true;
      showEditPhoto("");
    });
  }
})();
