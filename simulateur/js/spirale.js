// La spirale rouge du fond, comme celle du site : un trait irrégulier, tracé « à la main », qui s'efface vers les bords.
// Pensée pour l'ESP32 : tout le calcul lourd (angle, rayon, bruit) est fait une seule fois dans une table.
// À chaque image, il ne reste qu'une soustraction et deux lectures de table par pixel : faire tourner
// la spirale revient à décaler sa phase.
"use strict";
(() => {
  const L = M.L, H = M.H, N = L * H;
  const PHASE = new Uint16Array(N); // phase du pixel, 0..65535 = un tour de bande
  const NET = new Uint8Array(N); // largeur du flou d'arête, 0..255
  const FORCE = new Uint8Array(N); // intensité (s'efface vers les bords), 0..255
  const COS = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) COS[i] = Math.cos((i / 1024) * Math.PI * 2);

  // Bruit doux, le même que celui du site (fond.js), pour le trait irrégulier.
  const hasard = (x, y) => {
    let px = (x * 123.34) % 1, py = (y * 456.21) % 1;
    if (px < 0) px += 1; if (py < 0) py += 1;
    const d = px * (px + 45.32) + py * (py + 45.32);
    px += d; py += d;
    const v = (px * py) % 1;
    return v < 0 ? v + 1 : v;
  };
  const bruit = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hasard(ix, iy), b = hasard(ix + 1, iy), c = hasard(ix, iy + 1), d = hasard(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };

  const DENSITE = 6.2; // nombre de tours de bande par unité de rayon
  const brut = new Float32Array(N);
  function construire(cx, cy) {
    const m = Math.min(L, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < L; x++) {
        const px = (x + 0.5 - cx) / m, py = (cy - y - 0.5) / m;
        const r = Math.hypot(px, py), a = Math.atan2(py, px);
        const main = (bruit(px * 7, py * 7) - 0.5) * 0.5 + (bruit(px * 23, py * 23) - 0.5) * 0.2;
        brut[y * L + x] = Math.pow(r, 0.74) * DENSITE + a / (Math.PI * 2) + main * 0.55;
        const champ = Math.exp(-Math.pow(r / 0.78, 2.4)) * M.borner(r / 0.05, 0, 1);
        FORCE[y * L + x] = Math.round(M.borner(champ * 1.15, 0, 1) * 255);
      }
    }
    // Pente de la phase d'un pixel à l'autre, pour adoucir les arêtes (sans sauter là où l'angle passe de pi à -pi).
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x, v = brut[i];
        const dx = x + 1 < L ? brut[i + 1] - v : v - brut[i - 1];
        const dy = y + 1 < H ? brut[i + L] - v : v - brut[i - L];
        const f = (d) => Math.abs(d - Math.round(d));
        NET[i] = Math.round(M.borner((f(dx) + f(dy)) * 255, 0, 255));
        let ph = v % 1; if (ph < 0) ph += 1;
        PHASE[i] = Math.floor(ph * 65536) & 0xffff;
      }
    }
  }
  construire(64, 78);

  const image = new ImageData(L, H);
  const [R, G, B] = M.RGB.rouge;
  M.spirale = {
    phase: 0,
    construire,
    /** Dessine la spirale sur tout l'écran. force : 0..1 pour l'atténuer. */
    dessiner(x, dt, force = 1) {
      if (!M.calme()) this.phase += dt * 0.07; // un tour de bande en 14 s environ
      const dec = Math.floor((this.phase % 1) * 65536);
      const d = image.data;
      for (let i = 0, o = 0; i < N; i++, o += 4) {
        const ph = (PHASE[i] - dec) & 0xffff;
        const v = COS[ph >> 6];
        const net = (NET[i] / 255) * 6.5 + 0.02;
        let k = (v + net) / (2 * net);
        k = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
        const p = NET[i] * 2 / 255; // évite le scintillement au centre
        if (p > 0.55) k += (0.5 - k) * M.borner((p - 0.55) / 1.05, 0, 1);
        const f = k * (FORCE[i] / 255) * force;
        d[o] = R * f; d[o + 1] = G * f; d[o + 2] = B * f; d[o + 3] = 255;
      }
      x.putImageData(image, 0, 0);
    },
  };
})();
