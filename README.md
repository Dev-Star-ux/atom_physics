# Atomic Visual AI

An **offline** atomic-physics visualizer with real **3D** and in-browser **AI**,
built to run in **Google Chrome** — no Electron, no cloud, no GPU required.
Designed as a **multi-module** platform: more sub-projects plug into the same
shell (header + sidebar menu) over time.

**Module 1 — 3D Orbital Explorer:** real hydrogen orbitals rendered as GPU/CPU
3D point clouds, plus a neural network (TensorFlow.js) that *learns* the
orbital's radial wavefunction live and converges to the exact quantum solution.

---

## Requirements
- **Node.js 18+** (runs the tiny local server; also used to build)
- **Google Chrome**

That's it. Everything else is bundled and offline.

## Run it
```bat
setup.bat      REM once, needs internet: installs build tools + builds the app
run.bat        REM launches the local server and opens Chrome
```
`run.bat` starts a tiny local server (`serve.cjs`) and opens Chrome at
`http://127.0.0.1:8123`. Leave that console window open while using the app;
close it to stop. Everything is served from `localhost` — **no internet is ever
used**.

## Why a local server (and still fully offline)
Browsers block loading the TensorFlow.js **WASM** files and the external
`lang/` + `fonts/` files over `file://`. A tiny **zero-dependency** Node server
(built-ins only) serves them from `localhost`, which keeps the app 100% offline
while enabling the fast CPU AI backend and no-rebuild language/font switching.

## GPU optional — runs on CPU
- **3D**: one point-cloud draw call; Chrome falls back to software WebGL when
  there's no GPU. Use the **Detail (points)** slider to trade quality for speed.
- **AI**: defaults to the **WASM** backend (fast, pure-CPU) with a plain-CPU
  fallback. The neural net is small so it trains in seconds on a laptop.

---

## Size & moving to another computer
The app itself is tiny — the whole shippable folder is **under 4 MB** (excluding
`node_modules`, which is only needed to *build*).

**To copy to another Windows PC:**
1. Build once here (`setup.bat`).
2. Copy the folder **without `node_modules`** — you only need:
   `index.html`, `styles.css`, `config.json`, `serve.cjs`, `dist/`, `lang/`,
   `fonts/`, `learn/`, `exercises/`, `run.bat`.
3. On the other PC (needs **Node + Chrome**): run `run.bat`.

No rebuild, no internet, no install.

---

## Language & font (switchable, English only for now)
- UI strings live in `lang/<code>.json`. Add a language by copying
  `lang/en.json` to e.g. `lang/ko.json`, translating the values, and setting
  `"_meta": {"name": "..."}` — it appears in **Settings → Language**
  automatically (no rebuild).
- Drop font files (`.ttf/.otf/.woff/.woff2`) into `fonts/` to make them
  selectable in **Settings → Font**.
- Choices are saved to `config.json`.

### Export a subset project
**Settings → Export experiments** opens a modal to pick experiments, a parent
folder, and a project name. Confirm builds a **new standalone folder** (source +
`dist/` + `run.bat`) that only includes those modules. Run the copy with
`run.bat` like the main app.

---

## Architecture (how to add a sub-project)
```
serve.cjs            tiny local static server + /api (config, langs, fonts)
build.cjs            esbuild bundler (src -> dist/bundle.js, copies wasm)
index.html           loads dist/bundle.js
styles.css
config.json          saved language / font
lang/en.json         UI strings
fonts/               custom fonts
learn/               per-experiment HTML guides (Learn button)
exercises/           per-experiment practice JSON (Exercises button)
src/
  renderer.js        entry: boots i18n + fonts, builds the shell
  shell.js           header + sidebar menu + module switching + settings
  learnExercises.js  Learn / Exercises modals
  i18n.js  fonts.js  api.js
  wavefunction.js    hydrogen math (shared, verified)
  modules/
    registry.js      list of sub-projects  <-- add new modules here
    orbital/
      module.js      the 3D Orbital Explorer (controls + 3D + AI)
      orbital3d.js   Three.js point-cloud renderer
      pinn.js        TensorFlow.js neural network
```

**Learn & Exercises:** every experiment gets **Learn** and **Exercises** in the top-right header.
- Guides live in `learn/<moduleId>.html` (principle, formulas, steps).
- Problems live in `exercises/<moduleId>.json` (selection, blank, calculation; Show answer available).
- Turn Exercises on/off in **Settings → Exercises**.
- Regenerate stubs: `node tools/genLearnExercises.cjs`.

**Add a new sub-project:** create `src/modules/<name>/module.js` that
default-exports the module interface:
```js
export default {
  id: 'myModule',
  icon: '🔬',
  navKey: 'modules.myModule.navTitle',
  titleKey: 'modules.myModule.title',
  descKey: 'modules.myModule.desc',
  create(ctx) {                 // ctx.t(key) for i18n
    return {
      mount(root) { /* build your UI into root */ },
      unmount() { /* stop loops, dispose */ },
    };
  },
};
```
Then add it to `MODULES` in `src/modules/registry.js`, add strings under
`modules.<name>` in `lang/en.json`, and add `learn/<name>.html` + `exercises/<name>.json`
(or re-run `node tools/genLearnExercises.cjs` after extending that script). It appears in the sidebar automatically.

---

## The AI, briefly
The network is a small multilayer perceptron. It is trained by gradient descent
to reproduce the selected orbital's radial probability P(r) = r²·R(r)², and you
watch its predicted curve (magenta) converge onto the exact curve (cyan) while
the loss drops. It runs entirely in the browser on CPU — no server, no cloud.

## Develop
```bat
npm run watch     REM rebuild dist/bundle.js on change
npm run serve     REM serve without rebuilding
npm test          REM node checks: wavefunction math + that the net converges
```

## Verified
- `test/test_math.mjs` — hydrogen wavefunction normalization & nodes ✔
- `test/test_pinn.mjs` — the neural network converges (loss 1.5e-1 → ~1e-5) ✔
- Boots in Chrome, 3D renders on software WebGL (CPU-only) ✔
