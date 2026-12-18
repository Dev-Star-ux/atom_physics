// Fit a study topic to every experiment, then group the best fits by category.
// BM25 is the ranking used by search engines: rare words count more, and a
// long document is not rewarded just for being long. No network.

const STOP = {
  the: 1, a: 1, an: 1, of: 1, and: 1, to: 1, in: 1, is: 1, it: 1, or: 1,
  what: 1, how: 1, does: 1, why: 1, this: 1, for: 1, on: 1, with: 1,
  from: 1, that: 1, are: 1, be: 1, by: 1, as: 1, at: 1, its: 1, into: 1,
  your: 1, you: 1, about: 1, when: 1, which: 1, can: 1, do: 1, want: 1,
  study: 1, learn: 1, please: 1, show: 1, me: 1, i: 1,
};

function variants(word) {
  const out = [word];
  if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) out.push(word.slice(0, -1));
  else if (word.length > 3) out.push(word + 's');
  return out;
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/\b\d*\s*\/\s*n\s*\^?\s*2\b/g, ' n2 ')
    .replace(/\bn\s*\^\s*-?\s*2\b/g, ' n2 ');
}

export function studyTokens(text) {
  const words = normalize(text).replace(/[^a-z0-9]+/g, ' ').split(/\s+/);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!w || w.length < 2 || STOP[w]) continue;
    out.push(w);
  }
  return out;
}

function addCounts(bag, text, weight) {
  const words = studyTokens(text);
  for (let i = 0; i < words.length; i++) {
    const alts = variants(words[i]);
    for (let j = 0; j < alts.length; j++) {
      bag[alts[j]] = (bag[alts[j]] || 0) + weight;
    }
  }
}

function docLength(bag) {
  let n = 0;
  const keys = Object.keys(bag);
  for (let i = 0; i < keys.length; i++) n += bag[keys[i]];
  return n;
}

function termHits(text, terms) {
  const words = studyTokens(text);
  const bag = {};
  for (let i = 0; i < words.length; i++) {
    const alts = variants(words[i]);
    for (let j = 0; j < alts.length; j++) bag[alts[j]] = 1;
  }
  let n = 0;
  for (let i = 0; i < terms.length; i++) {
    const alts = variants(terms[i]);
    for (let j = 0; j < alts.length; j++) {
      if (bag[alts[j]]) { n += 1; break; }
    }
  }
  return n;
}

// The sentence in a principle that actually mentions the topic, so the
// student sees why a lab was offered.
export function matchSentence(text, query) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim();
  const terms = queryTerms(query);
  if (!raw || !terms.length) return '';
  const parts = raw.split(/(?<=[.!?])\s+/);
  let best = '';
  let hits = 0;
  for (let i = 0; i < parts.length; i++) {
    const n = termHits(parts[i], terms);
    if (n > hits) { hits = n; best = parts[i]; }
  }
  if (!hits) return '';
  if (best.length > 180) return best.slice(0, 177) + '…';
  return best;
}

function queryTerms(query) {
  const words = studyTokens(query);
  const seen = {};
  const terms = [];
  for (let i = 0; i < words.length; i++) {
    if (seen[words[i]]) continue;
    seen[words[i]] = 1;
    terms.push(words[i]);
  }
  return terms;
}

function freq(bag, word) {
  const alts = variants(word);
  let f = 0;
  for (let i = 0; i < alts.length; i++) f += bag[alts[i]] || 0;
  return f;
}

/**
 * docs: { id, categoryId, category, title, icon, parts: [{ text, weight }] }
 * Returns categories, best fit first. Each item carries a 0–100 fit against
 * the best experiment in the whole result.
 */
export function fitCategories(docs, query) {
  const list = docs || [];
  const terms = queryTerms(query);
  if (!list.length || !terms.length) return [];

  const bags = new Array(list.length);
  const lengths = new Array(list.length);
  let avg = 0;
  const df = {};
  for (let i = 0; i < list.length; i++) {
    const bag = {};
    const parts = list[i].parts || [];
    for (let p = 0; p < parts.length; p++) {
      addCounts(bag, parts[p].text, parts[p].weight > 0 ? parts[p].weight : 1);
    }
    bags[i] = bag;
    lengths[i] = docLength(bag);
    avg += lengths[i];
    const keys = Object.keys(bag);
    for (let k = 0; k < keys.length; k++) df[keys[k]] = (df[keys[k]] || 0) + 1;
  }
  avg = avg / list.length || 1;

  const N = list.length;
  const k1 = 1.2;
  const b = 0.65;
  let rareTerm = terms[0];
  let rareIdf = -1;
  for (let t = 0; t < terms.length; t++) {
    const dft = df[terms[t]] || df[variants(terms[t])[1]] || 0;
    const idf = Math.log(1 + (N - dft + 0.5) / (dft + 0.5));
    if (idf > rareIdf) {
      rareIdf = idf;
      rareTerm = terms[t];
    }
  }
  const scored = [];
  for (let i = 0; i < list.length; i++) {
    let score = 0;
    const bag = bags[i];
    if (!freq(bag, rareTerm)) continue;
    const norm = k1 * (1 - b + b * (lengths[i] / avg));
    for (let t = 0; t < terms.length; t++) {
      const term = terms[t];
      const f = freq(bag, term);
      if (!f) continue;
      const idf = Math.log(1 + (N - (df[term] || 0) + 0.5) / ((df[term] || 0) + 0.5));
      score += idf * (f * (k1 + 1)) / (f + norm);
    }
    if (score > 0.8) scored.push({ index: i, score: score });
  }
  if (!scored.length) return [];
  scored.sort(function (a, c) { return c.score - a.score; });

  const best = scored[0].score;
  const byCat = {};
  const order = [];
  for (let i = 0; i < scored.length && i < 24; i++) {
    const doc = list[scored[i].index];
    const key = doc.categoryId || doc.category || '';
    let cat = byCat[key];
    if (!cat) {
      cat = { id: key, name: doc.category || '', score: 0, items: [] };
      byCat[key] = cat;
      order.push(cat);
    }
    const fit = Math.max(1, Math.min(100, Math.round(100 * scored[i].score / best)));
    if (scored[i].score > cat.score) cat.score = scored[i].score;
    if (cat.items.length < 5) {
      cat.items.push({
        id: doc.id,
        title: doc.title || doc.id,
        icon: doc.icon || '',
        fit: fit,
      });
    }
  }
  order.sort(function (a, c) { return c.score - a.score; });
  const out = [];
  for (let i = 0; i < order.length && i < 4; i++) {
    const cat = order[i];
    out.push({
      id: cat.id,
      name: cat.name,
      fit: Math.max(1, Math.min(100, Math.round(100 * cat.score / best))),
      items: cat.items,
    });
  }
  return out;
}
