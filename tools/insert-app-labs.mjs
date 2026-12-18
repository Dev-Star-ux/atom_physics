import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const enPath = path.join(root, 'lang', 'en.json');

const mods = {
  xray_image: {
    navTitle: 'X-ray Image',
    title: 'X-ray Image',
    desc: 'A chest radiograph. Bone stops more of the beam than soft tissue because the photoelectric effect grows with Z cubed.',
    hint: 'Drag to orbit. Raise the tube energy and watch the bones fade on the film.',
    principle: {
      desc: 'An X-ray tube sends a beam through the body onto a detector. Each layer removes some of the beam, so the transmission is an exponential. Soft tissue and bone do not remove the beam equally. At diagnostic energies the photoelectric part of the absorption grows as Z cubed over E cubed. Calcium in bone has a higher Z than the light atoms in tissue, so bone casts a white shadow. Raise the energy and that extra absorption fades, so the picture loses contrast.',
      equation: 'T = e^{-\\mu x};;\\mu = \\mu_C + C\\,\\rho Z^{3}/E^{3}',
      observe: 'The gold cone is the beam. The pale ribs and spine are bone. The screen on the right is the radiograph: white means the beam was stopped. At about 60 keV the spine is bright and the lung region is gray. Near 120 keV both are gray.',
    },
    legend: { beam: 'X-ray beam', tissue: 'soft tissue', bone: 'bone', film: 'radiograph' },
    controls: {
      title: 'Tube',
      lead: 'Transmission through a fixed chest: 16 cm of soft tissue, or 12 cm of tissue plus 4 cm of bone. $T = e^{-\\mu x}$.',
      energy: 'Photon energy',
      energyHelp: 'A real tube is set in kilovolts. Higher energy means the beam punches through bone as well as tissue.',
    },
    info: { soft: 'Through tissue', bone: 'Through bone', contrast: 'Bone contrast' },
    learn: {
      h: 'X-ray Image',
      p: 'Hospitals make a radiograph by sending X-rays through the body. The detector records how many photons get through.',
      s1: 'The fraction that survives a thickness x is an exponential in the linear attenuation coefficient.',
      s2: 'Bone contains calcium, so its atomic number is higher than soft tissue. The photoelectric piece of the attenuation grows as Z cubed and falls as the cube of the photon energy.',
      formula: 'T = e^{-\\mu x},\\quad \\mu = \\mu_C + C\\rho Z^3/E^3',
    },
  },
  mri_scanner: {
    navTitle: 'MRI Scanner',
    title: 'MRI Scanner',
    desc: 'A hospital magnet tips hydrogen nuclei only when the radio wave matches their precession frequency.',
    hint: 'Match the radio frequency to 42.58 times B. Drag to look into the bore.',
    principle: {
      desc: 'The body is mostly water, and each hydrogen nucleus is a tiny magnet. In the scanner field B those nuclei precess at a frequency set by the proton gyromagnetic ratio. A radio pulse tips them, and the scanner listens to the signal they send back, only when the radio is on that frequency. The picture on the monitor is one slice. Off resonance, the spins stay along the field and the slice stays dark. This is the same resonance as the NMR lab, built as a scanner.',
      equation: 'f = 42.58\\,\\mathrm{MHz/T}\\times B',
      observe: 'The ring is the magnet. Blue arrows are hydrogen nuclei. On resonance they tip over and the slice on the monitor lights. Change B and the matching frequency moves with it.',
    },
    legend: { magnet: 'scanner magnet', proton: 'hydrogen nucleus', slice: 'image slice' },
    controls: {
      title: 'Scanner',
      lead: 'Resonance is $f = 42.58\\,\\mathrm{MHz/T}\\times B$. The signal is strong only when the radio sits on that frequency.',
      field: 'Magnetic field',
      fieldHelp: 'Clinical scanners are often 1.5 T or 3 T.',
      rf: 'Radio frequency',
      rfHelp: 'Slide this onto the resonance readout. A few megahertz off, and the signal collapses.',
    },
    info: { resonance: 'Resonance', rf: 'Radio set to', signal: 'Signal', match: 'Match', on: 'on resonance', near: 'close', off: 'off resonance' },
    learn: {
      h: 'MRI Scanner',
      p: 'Magnetic resonance imaging reads hydrogen nuclei in water and fat. It does not use ionizing radiation.',
      s1: 'In a field B the protons precess at 42.58 MHz for every tesla.',
      s2: 'The radio coil must be tuned to that frequency or the nuclei do not tip and there is no signal.',
      formula: 'f = 42.58\\,\\mathrm{MHz/T}\\times B',
    },
  },
  pet_scan: {
    navTitle: 'PET Scan',
    title: 'PET Scan',
    desc: 'A tracer emits a positron. Each annihilation makes two 511 keV photons that leave back to back, and the ring finds where they started.',
    hint: 'Move the tracer. Pairs of yellow lines cross at the source.',
    principle: {
      desc: 'A PET tracer such as a sugar labeled with fluorine-18 is taken up where cells are busy. The nucleus emits a positron. The positron meets an electron and both vanish. Their rest energy becomes two gamma photons of 511 keV each, flying in opposite directions so momentum is conserved. The ring records the two detectors that fired together. That pair is one line. Many lines cross at the organ that held the tracer.',
      equation: 'e^{+}+e^{-}\\rightarrow 2\\gamma;;E_{\\gamma}=511\\,\\mathrm{keV},\\quad \\theta=180^{\\circ}',
      observe: 'The red spot is the tracer. Each flash marks two detectors hit by one annihilation. The yellow lines are lines of response. Slide the source and the crossing point moves with it.',
    },
    legend: { tracer: 'tracer', gamma: '511 keV photon', ring: 'detector ring' },
    controls: {
      title: 'Tracer',
      lead: 'Every annihilation gives two photons of $511\\,\\mathrm{keV}$, $180^{\\circ}$ apart. The ring does not need to know the direction in advance. The crossing of many lines locates the source.',
      source: 'Source position',
      sourceHelp: 'Left and right in the body. The lines always pass through the red spot.',
    },
    info: { photon: 'Each photon', angle: 'Opening angle', place: 'Tracer sits', left: 'left side', right: 'right side', center: 'on the midline' },
    learn: {
      h: 'PET Scan',
      p: 'Positron emission tomography locates a tracer from pairs of gamma rays.',
      s1: 'A positron and an electron annihilate. The two photon energies add to twice the electron rest energy.',
      s2: 'The photons leave back to back. Two detectors that click together define one line through the body.',
      formula: 'e^{+}+e^{-}\\rightarrow 2\\gamma,\\quad E_{\\gamma}=511\\,\\mathrm{keV}',
    },
  },
  isotope_id: {
    navTitle: 'Isotope Identification',
    title: 'Isotope Identification',
    desc: 'A mass spectrometer names neon because the beam lands in three places, at masses 20, 21, and 22.',
    hint: 'Drag to see the three arcs. A stronger field pulls every landing closer to the source.',
    principle: {
      desc: 'The ions leave with the same kinetic energy and the same charge. In the magnetic field the radius of the semicircle is proportional to the square root of the mass. Neon has three stable isotopes, so one element draws three lines. Neon-20 is about 90.5 percent, neon-22 about 9.3 percent, and neon-21 only 0.27 percent. The picture spreads those landings so the eye can separate them. The ratios in the table are the true square roots of the masses. This is the same separation as the mass-spectrometer lab, read as a name for the sample.',
      equation: 'r = \\sqrt{2mV}/(qB) \\propto \\sqrt{m}',
      observe: 'Cyan is neon-20, the thick beam. Amber is the rare neon-21. Violet is neon-22. Raise B and all three radii shrink together. The magnet poles are the blue and red blocks.',
    },
    legend: { ne20: 'Ne-20, about 90.5%', ne21: 'Ne-21, 0.27%', ne22: 'Ne-22, about 9.3%', magnet: 'magnet pole' },
    controls: {
      title: 'Spectrometer',
      lead: 'Same energy and charge, so $r \\propto \\sqrt{m}/B$. The gaps on the detector are drawn wider than a real instrument so the three isotopes stay visible.',
      field: 'Magnetic field',
      fieldHelp: 'A stronger field bends every ion harder. The mass ratios do not change.',
    },
    info: { field: 'Field' },
    learn: {
      h: 'Isotope Identification',
      p: 'Aston’s neon spectrum showed three masses. One chemical element can be several isotopes.',
      s1: 'Ions of equal energy and charge separate by mass in a magnetic field. Heavier ions take a wider arc.',
      s2: 'Neon’s three peaks, and their heights, are its fingerprint: mostly 20, a little 22, and a trace of 21.',
      formula: 'r \\propto \\sqrt{m}/B',
    },
  },
  carbon_dating: {
    navTitle: 'Carbon Dating',
    title: 'Carbon Dating',
    desc: 'Carbon-14 in a dead sample falls by half every 5730 years. The fraction left is the time since death.',
    hint: 'The sample opens at one half-life. Slide the age and count the green nuclei.',
    principle: {
      desc: 'Living things take in carbon, including a trace of carbon-14 made by cosmic rays. After death, no new carbon-14 arrives, and the nuclei that remain decay with a half-life of 5730 years. Measure the fraction still there and the age follows from the decay law. One half-life leaves half. Two half-lives leave a quarter. The green dots are the carbon-14 still in the sample. The dark dots have already decayed.',
      equation: 'N = N_0 e^{-\\lambda t};;t_{1/2} = 5730\\,\\mathrm{y};;t = t_{1/2}\\,\\ln(N_0/N)/\\ln 2',
      observe: 'The log is the sample. At 5730 years, 18 of the 36 dots are still green. At 11460 years only about a quarter remain. Drag the age back to zero and every dot is green.',
    },
    legend: { sample: 'sample', c14: 'C-14 remaining', gone: 'already decayed' },
    controls: {
      title: 'Age',
      lead: 'Half-life $t_{1/2} = 5730$ years. Remaining fraction $N/N_0 = (1/2)^{t/t_{1/2}}$.',
      years: 'Years since death',
      yearsHelp: 'The lab sets the age so you can see the fraction. A real measurement does the reverse: the fraction gives the age.',
    },
    info: { half: 'Half-life', lives: 'Half-lives elapsed', left: 'C-14 remaining' },
    learn: {
      h: 'Carbon Dating',
      p: 'The age of wood, charcoal, or bone is read from how much carbon-14 is left.',
      s1: 'Carbon-14 decays with a half-life of 5730 years. After death the supply stops.',
      s2: 'The time is the half-life times the log of the starting amount over the amount left.',
      formula: 't = 5730\\,\\mathrm{y}\\times \\ln(N_0/N)/\\ln 2',
    },
  },
  solar_cell: {
    navTitle: 'Solar Cell',
    title: 'Solar Cell',
    desc: 'A photon frees an electron in silicon only when its energy clears the 1.12 eV gap. That current lights the lamp.',
    hint: 'Green light works. Slide into the infrared, past about 1100 nm, and the lamp goes out.',
    principle: {
      desc: 'A solar cell is a photoelectric device in a solid. Silicon’s band gap is 1.12 eV. The photon energy is 1240 eV·nm divided by the wavelength. If the photon is below the gap, it cannot lift an electron into the conduction band, and the current is zero. If it is above the gap, each absorbed photon can free one electron, and the current follows the brightness. The lamp is the load. This is the photoelectric threshold, used as a panel.',
      equation: 'E = 1240\\,\\mathrm{eV\\cdot nm}/\\lambda;;E > 1.12\\,\\mathrm{eV}',
      observe: 'Photons fall from the sun onto the blue panel. Above the gap, blue electrons run along the wire and the lamp glows. Past about 1100 nm the photons still arrive, but the lamp stays dark.',
    },
    legend: { photon: 'photon', cell: 'silicon cell', electron: 'freed electron', lamp: 'load lamp' },
    controls: {
      title: 'Sunlight',
      lead: 'Photon energy $E = 1240/\\lambda$ with $\\lambda$ in nanometres and $E$ in electronvolts. Silicon conducts only for $E > 1.12\\,\\mathrm{eV}$.',
      wavelength: 'Wavelength',
      wavelengthHelp: 'Visible light is about 400 to 700 nm. The silicon threshold is near 1100 nm.',
      intensity: 'Brightness',
      intensityHelp: 'More photons mean more current, but only after the wavelength has cleared the gap.',
    },
    info: { energy: 'Photon energy', gap: 'Silicon gap', current: 'Current', state: 'Cell', conducting: 'making current', dark: 'below the gap' },
    learn: {
      h: 'Solar Cell',
      p: 'A panel turns light into current only for photons above the band gap.',
      s1: 'The energy of a photon is inversely proportional to its wavelength.',
      s2: 'Silicon needs 1.12 eV. Redder than about 1100 nm, the photon is too weak.',
      formula: 'E = 1240\\,\\mathrm{eV\\cdot nm}/\\lambda',
    },
  },
  power_plant: {
    navTitle: 'Nuclear Power Plant',
    title: 'Nuclear Power Plant',
    desc: 'Control rods hold the chain reaction at k = 1. The heat turns a turbine. This is a power station, not a weapon.',
    hint: 'Rods halfway keep the power steady. Pull them out and the power climbs. Push them in and it falls.',
    principle: {
      desc: 'In the core, each fission can cause another. k is the number of neutrons in the next generation divided by the number now. Control rods absorb neutrons. With the rods halfway in, k is 1 and the power stays put. Rods out, k is a little above 1 and the power rises slowly. Rods in, k is below 1 and the power falls. The heat boils water, the steam turns the turbine, and the tower dumps waste heat. The model is a slow teaching step, not a reactor design.',
      equation: 'k = \\text{neutrons next}/\\text{neutrons now};;dP/dt = (k-1)P/\\tau',
      observe: 'Orange rods are fuel. Dark rods are the control rods. The blades are the turbine. At 50 percent insertion the power holds. At 0 percent it climbs and the turbine speeds up. At 100 percent it settles down.',
    },
    legend: { fuel: 'fuel', rods: 'control rod', turbine: 'turbine', tower: 'cooling tower' },
    controls: {
      title: 'Control room',
      lead: 'Rods set $k$. At $k = 1$ the power is steady. The power moves as $dP/dt = (k-1)P/\\tau$.',
      rod: 'Rods inserted',
      rodHelp: '0 percent is rods out. 50 percent is the steady setting. 100 percent is rods fully in.',
    },
    info: { k: 'Multiplication k', power: 'Power', status: 'Core', steady: 'steady', rising: 'rising', falling: 'falling' },
    learn: {
      h: 'Nuclear Power Plant',
      p: 'A power reactor keeps the chain reaction at k = 1 and turns the heat into electricity.',
      s1: 'k below 1, the reaction dies away. k above 1, it grows. Rods are the control.',
      s2: 'The station is built to sit at k = 1. The turbine speed follows the thermal power.',
      formula: 'dP/dt = (k-1)P/\\tau',
    },
  },
  smoke_detector: {
    navTitle: 'Smoke Detector',
    title: 'Smoke Detector',
    desc: 'A tiny alpha source ionizes the air in a chamber. Smoke grabs those ions, the current drops, and the alarm sounds.',
    hint: 'With clear air the lamp is green. Add smoke and the alpha tracks shorten, the current falls, and the lamp turns red.',
    principle: {
      desc: 'A household ionization alarm holds a speck of americium-241. Its alpha particles knock electrons off air molecules between two plates, and that ion current is the normal signal. Smoke particles are large compared with an ion. They catch the ions, so fewer charges reach the plates. The current falls as 1 over 1 plus a constant times the smoke. Below about 45 percent of the clear-air current, the lamp turns red. The same alpha particle that Rutherford scattered is here doing a job in a ceiling.',
      equation: 'I = I_0/(1+c\\,n)',
      observe: 'The gold dot is the source. Yellow streaks are alpha tracks. Blue dots are ions drifting to the red plate. Gray puffs are smoke. The lamp on the housing is green until the current collapses.',
    },
    legend: { source: 'Am-241 source', alpha: 'alpha track', ion: 'ion', alarm: 'alarm lamp' },
    controls: {
      title: 'Chamber',
      lead: 'Clear-air current is $I_0$. With smoke, $I = I_0/(1+c n)$. The alarm trips when the current falls below 45 percent.',
      smoke: 'Smoke',
      smokeHelp: '0 is clean air. A full chamber is 100. Watch the current percentage in the table.',
    },
    info: { current: 'Ion current', alarm: 'Alarm', yes: 'sounding', no: 'quiet' },
    learn: {
      h: 'Smoke Detector',
      p: 'An ionization alarm uses alpha particles to make a small current in air. Smoke interrupts that current.',
      s1: 'Americium-241 emits alpha particles. Each one leaves a trail of ions between two plates.',
      s2: 'Smoke captures the ions. The current drops, and the circuit sounds the alarm.',
      formula: 'I = I_0/(1+cn)',
    },
  },
};

function learnHtml(id, mod) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${mod.learn.h} — Learn</title>
  <style>
    body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; color: #1e293b; background: #fff; line-height: 1.6; }
    .learn-doc { padding: 8px 6px 28px; max-width: 700px; }
    h1 { font-size: 1.4rem; margin: 0 0 10px; color: #0f172a; }
    h2 { font-size: 0.95rem; margin: 22px 0 8px; color: #0369a1; }
    p { margin: 0 0 10px; color: #475569; }
    .formula { margin: 10px 0 14px; padding: 14px 16px; border-radius: 12px; background: #f0f9ff; border: 1px solid #bae6fd; color: #0c4a6e; }
    .step { padding: 12px 14px; margin: 8px 0; border-left: 3px solid #38bdf8; background: #f8fafc; border-radius: 0 12px 12px 0; color: #334155; }
    .tag { display: inline-block; font-size: 10px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #0369a1; background: #e0f2fe; padding: 4px 10px; border-radius: 999px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <article class="learn-doc" data-module="${id}">
    <div class="tag">Application</div>
    <h1>${mod.learn.h}</h1>
    <p>${mod.learn.p}</p>
    <h2>1. Principle</h2>
    <div class="step">${mod.learn.s1}</div>
    <div class="step">${mod.learn.s2}</div>
    <h2>2. Key formula</h2>
    <div class="formula">$$${mod.learn.formula}$$</div>
  </article>
</body>
</html>
`;
}

function indentBlock(obj) {
  return JSON.stringify(obj, null, 2).split('\n').map(function (line, i) {
    return i === 0 ? line : '    ' + line;
  }).join('\n');
}

let chunk = '';
for (const id of Object.keys(mods)) {
  const mod = mods[id];
  const learn = mod.learn;
  const rest = Object.assign({}, mod);
  delete rest.learn;
  chunk += ',\n    "' + id + '": ' + indentBlock(rest);
  fs.writeFileSync(path.join(root, 'learn', id + '.html'), learnHtml(id, mod), 'utf8');
}

let text = fs.readFileSync(enPath, 'utf8');
const marker = '\n  "controls": {\n    "title": "Orbital"';
const at = text.indexOf(marker);
if (at < 0) throw new Error('marker missing');
const closeAt = text.lastIndexOf('\n  },', at);
if (closeAt < 0) throw new Error('modules close missing');
text = text.slice(0, closeAt) + chunk + text.slice(closeAt);
fs.writeFileSync(enPath, text, 'utf8');
JSON.parse(text);
console.log('modules', Object.keys(mods).length, 'json ok');
