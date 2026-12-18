import katex from 'katex';
import { allEntries } from '../src/modules/atomic_nuclear_formulas/formulas.js';

const entries = allEntries();
let fail = 0;
for (const entry of entries) {
  for (const tex of entry.equations) {
    try {
      const html = katex.renderToString(tex, { throwOnError: true, displayMode: true });
      if (html.includes('katex-error')) {
        fail += 1;
        console.log('error class', entry.id, tex);
      }
    } catch (err) {
      fail += 1;
      console.log('FAIL', entry.id, tex, err.message);
    }
  }
}
console.log('entries', entries.length, 'fail', fail);
