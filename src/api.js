// Browser data layer. When the Node server is running, config is read and
// written through /api. Opening index.html directly cannot use those routes,
// so the same config is kept in localStorage and the app still boots.
// Chrome 70+ friendly (no AbortController required).
const CONFIG_KEY = 'atomic.config.v1';

const DEFAULT_CONFIG = {
  language: 'en',
  fontFamily: '',
  fontSize: 16,
  hiddenModules: {},
  sidebarCollapsed: true,
  exercisesEnabled: true,
  problemEditorEnabled: false,
  showPrinciple: false,
  showAiPanel: false,
  showKeyIdeas: false,
  aiAssistEnabled: true,
  exportEnabled: true,
  childProject: false,
  sidebarTitle: 'Atomic Physics',
  groupTitles: {},
  customGroups: [{ id: 'atomic_physics', title: 'Atomic Physics' }],
  moduleGroups: {},
};

function readLocalConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch (e) {
    return null;
  }
}

function writeLocalConfig(cfg) {
  try { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); }
  catch (e) { /* private mode / file origin quota */ }
}

export const browserApi = {
  async getConfig() {
    try {
      const res = await fetch('/api/config');
      if (res.ok) return await res.json();
    } catch (e) { /* file:// or no server */ }
    return readLocalConfig() || Object.assign({}, DEFAULT_CONFIG);
  },
  async saveConfig(cfg) {
    writeLocalConfig(cfg);
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg),
      });
      return true;
    } catch (e) { return true; }
  },
  async listLanguages() {
    try { return await (await fetch('/api/langs')).json(); }
    catch { return [{ code: 'en', name: 'English' }]; }
  },
  async readLanguage(code) {
    try { return await (await fetch('/lang/' + code + '.json')).json(); }
    catch { return null; }
  },
  async listFonts() {
    try { return await (await fetch('/api/fonts')).json(); }
    catch { return []; }
  },
  async listExportFolders() {
    try { return await (await fetch('/api/export/folders')).json(); }
    catch { return { ok: false, folders: [] }; }
  },
  async exportProject(payload) {
    try {
      return await (await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      })).json();
    } catch (e) {
      return { ok: false, error: 'Export failed — is the local server running (run.bat)?' };
    }
  },
};
