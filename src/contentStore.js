// Learn guides and exercise packs.
// On http(s) the files are read from learn/ and exercises/ (any static server).
// Opening index.html directly (file://) cannot fetch those files, so the build
// embeds them and this module reads the copy. Exercise edits made without the
// Node server are kept in localStorage for this browser.
import { LEARN, EXERCISES } from 'virtual:content-catalog';

const OVERRIDE_KEY = 'atomic.exerciseOverrides.v1';

function isFilePage() {
  try { return typeof location !== 'undefined' && location.protocol === 'file:'; }
  catch (e) { return false; }
}

function clone(value) {
  if (value == null) return value;
  return JSON.parse(JSON.stringify(value));
}

function readOverrides() {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : {};
  } catch (e) {
    return {};
  }
}

function writeOverride(pack) {
  const all = readOverrides();
  all[pack.moduleId] = clone(pack);
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
  return all[pack.moduleId];
}

function packFor(id) {
  const over = readOverrides()[id];
  if (over && typeof over === 'object') return over;
  return EXERCISES[id] || null;
}

export function isFileProtocol() {
  return isFilePage();
}

export function peekLearnHtml(id) {
  return LEARN[id] || '';
}

export function peekExercisePack(id) {
  const pack = packFor(id);
  return pack ? clone(pack) : null;
}

export function loadLearnHtml(id) {
  const embedded = peekLearnHtml(id);
  if (isFilePage()) return Promise.resolve(embedded);
  return fetch('learn/' + id + '.html')
    .then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.text();
    })
    .catch(function () { return embedded; });
}

export function loadExercisePack(id) {
  const embedded = peekExercisePack(id);
  if (isFilePage()) return Promise.resolve(embedded);
  return fetch('exercises/' + id + '.json')
    .then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.json();
    })
    .catch(function () { return embedded; });
}

// Writes through the local server when it is running. Otherwise keeps the pack
// in this browser so Exercises still works from a plain index.html.
export function saveExercisePack(pack) {
  const body = JSON.stringify(pack || {});
  function keepLocal() {
    try {
      const saved = writeOverride(JSON.parse(body));
      return { ok: true, local: true, pack: saved };
    } catch (e) {
      return { ok: false, local: true, error: (e && e.message) || 'save failed' };
    }
  }
  if (isFilePage()) return Promise.resolve(keepLocal());
  return fetch('/api/exercises', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body,
  })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.ok) {
        try { writeOverride(res.pack || JSON.parse(body)); } catch (e) { /* server copy is enough */ }
        return res;
      }
      const local = keepLocal();
      return local.ok ? local : (res || local);
    })
    .catch(function () { return keepLocal(); });
}
