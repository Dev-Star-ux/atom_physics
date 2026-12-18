// Teaching radiograph. Compton term is almost flat; the photoelectric term
// grows as Z^3 / E^3, so bone (calcium) blocks more than soft tissue, and a
// higher tube energy washes that difference out.

const Z_SOFT = 7.4;
const Z_BONE = 13.8;

export function muPerCm(Z, density, keV) {
  const e = Math.max(15, keV);
  const compton = 0.09 * density;
  const photo = 0.12 * density * Math.pow(Z / Z_SOFT, 3) * Math.pow(40 / e, 3);
  return compton + photo;
}

export function transmission(mu, cm) {
  return Math.exp(-mu * Math.max(0, cm));
}

export function report(keV) {
  const muS = muPerCm(Z_SOFT, 1, keV);
  const muB = muPerCm(Z_BONE, 1.85, keV);
  const soft = transmission(muS, 16);
  const bone = transmission(muS, 12) * transmission(muB, 4);
  const contrast = soft > 1e-6 ? (soft - bone) / soft : 0;
  return { soft: soft, bone: bone, contrast: contrast, muS: muS, muB: muB };
}

export function paintRadiograph(ctx, w, h, keV) {
  const img = ctx.createImageData(w, h);
  const muS = muPerCm(Z_SOFT, 1, keV);
  const muB = muPerCm(Z_BONE, 1.85, keV);
  const data = img.data;
  for (let y = 0; y < h; y++) {
    const v = (y / h - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const u = (x / w - 0.5) * 2;
      const ell = (u / 0.72) * (u / 0.72) + (v / 0.9) * (v / 0.9);
      let Ls = 0;
      let Lb = 0;
      if (ell < 1) {
        Ls = 18 * Math.sqrt(1 - ell);
        const spine = (u * u) / (0.075 * 0.075) + (v * v) / (0.62 * 0.62);
        if (spine < 1 && Math.abs(v) < 0.72) Lb += 3.4;
        const rib = Math.abs(Math.sin(v * 13));
        if (rib > 0.78 && Math.abs(u) > 0.14 && Math.abs(u) < 0.6 && Math.abs(v) < 0.5) Lb += 1.5;
      }
      const T = Math.exp(-muS * Ls - muB * Lb);
      const film = Math.max(0, Math.min(255, Math.round(255 * (1 - Math.pow(T, 0.5)))));
      const i = (y * w + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = film;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function explain(state, T) {
  const r = report(state.energy);
  return T('explain', {
    energy: String(Math.round(state.energy)),
    soft: (r.soft * 100).toFixed(0),
    bone: (r.bone * 100).toFixed(0),
  });
}

export function rows(state, T) {
  const r = report(state.energy);
  return [
    [T('info.soft'), (r.soft * 100).toFixed(1) + '%'],
    [T('info.bone'), (r.bone * 100).toFixed(1) + '%'],
    [T('info.contrast'), (r.contrast * 100).toFixed(0) + '%'],
  ];
}
