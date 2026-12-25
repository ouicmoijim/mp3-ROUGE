// Petit moteur 3D fil de fer : cubes, formes plates qui flottent, roue dentée et pochettes.
// Une « pose » : centre à l'écran (cx, cy), échelle s (pixels par unité), angles rx, ry, rz, distance de caméra d.
"use strict";
(() => {
  const T = (M.T = {});

  T.tourner = (v, rx, ry, rz) => {
    let [x, y, z] = v;
    let c = Math.cos(rx), s = Math.sin(rx);
    [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ry); s = Math.sin(ry);
    [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(rz); s = Math.sin(rz);
    [x, y] = [x * c - y * s, x * s + y * c];
    return [x, y, z];
  };

  /** Projette un point du modèle (y vers le bas). Rend [x écran, y écran, profondeur]. */
  T.projeter = (v, p) => {
    const r = T.tourner(v, p.rx, p.ry, p.rz);
    const z = r[2] + p.d;
    const k = (p.s * p.d) / z;
    return [p.cx + r[0] * k, p.cy + r[1] * k, z];
  };

  T.pose = (o) => ({ cx: 64, cy: 80, s: 20, rx: 0, ry: 0, rz: 0, d: 6, ...o });

  // ---------- cube ----------
  const SOMMETS = [];
  for (let i = 0; i < 8; i++) SOMMETS.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
  const FACES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  const NORMALES = [[0, 0, -1], [0, 0, 1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]];
  const ARETES = [];
  FACES.forEach((f, n) => f.forEach((a, i) => {
    const b = f[(i + 1) % 4], cle = Math.min(a, b) * 8 + Math.max(a, b);
    let e = ARETES.find((e) => e.cle === cle);
    if (!e) ARETES.push((e = { cle, a, b, faces: [] }));
    e.faces.push(n);
  }));

  /** Cube fil de fer. Le dedans est noir (cache la spirale), les arêtes cachées sont bleues, les autres rouges.
   *  contenu(x) est dessiné entre les arêtes du fond et celles de devant. */
  T.cube = (x, p, o = {}) => {
    const pts = SOMMETS.map((v) => T.projeter(v, p));
    const visible = NORMALES.map((n, i) => {
      const nn = T.tourner(n, p.rx, p.ry, p.rz);
      // Le centre de la face vaut sa normale (cube de côté 2) ; la caméra est à -d sur z.
      return nn[0] * nn[0] + nn[1] * nn[1] + nn[2] * (nn[2] + p.d) < 0;
    });
    // Silhouette noire, avec un halo noir pour la détacher de la spirale.
    x.fillStyle = M.C.noir;
    x.strokeStyle = M.C.noir;
    x.lineWidth = o.halo ?? 3;
    x.lineJoin = "round";
    for (const f of FACES) {
      x.beginPath();
      f.forEach((i, k) => (k ? x.lineTo(pts[i][0], pts[i][1]) : x.moveTo(pts[i][0], pts[i][1])));
      x.closePath();
      x.fill();
      if (x.lineWidth > 0) x.stroke();
    }
    const trait = (e) => { x.beginPath(); x.moveTo(pts[e.a][0], pts[e.a][1]); x.lineTo(pts[e.b][0], pts[e.b][1]); x.stroke(); };
    x.lineCap = "round";
    x.lineWidth = o.epais || 1;
    x.strokeStyle = o.dos || M.C.bleu;
    ARETES.filter((e) => !e.faces.some((f) => visible[f])).forEach(trait);
    if (o.contenu) o.contenu(x);
    x.lineWidth = o.epais || 1;
    x.strokeStyle = o.couleur || M.C.rouge;
    x.lineCap = "round";
    ARETES.filter((e) => e.faces.some((f) => visible[f])).forEach(trait);
    return pts;
  };

  /** Lignes brisées en 3D (formes plates qui flottent dans le cube). */
  T.traits = (x, p, lignes, couleur = M.C.rouge, epais = 1) => {
    x.strokeStyle = couleur;
    x.lineWidth = epais;
    x.lineJoin = "round";
    x.lineCap = "round";
    for (const l of lignes) {
      x.beginPath();
      l.pts.forEach((v, i) => { const q = T.projeter(v, p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); });
      if (l.ferme) x.closePath();
      x.stroke();
    }
  };

  const cercle = (cx, cy, r, n = 24, ry = r, a0 = 0, a1 = Math.PI * 2) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry, 0]); }
    return pts;
  };

  // ---------- icônes ----------
  T.DOSSIER = [
    { ferme: true, pts: [[-0.62, 0.42, 0], [-0.62, -0.42, 0], [-0.2, -0.42, 0], [-0.08, -0.28, 0], [0.62, -0.28, 0], [0.62, 0.42, 0]] },
    { pts: [[-0.62, -0.14, 0], [0.62, -0.14, 0]] },
  ];
  T.PERSONNE = [
    { ferme: true, pts: cercle(0, -0.3, 0.21, 22) },
    { ferme: true, pts: [...cercle(0, 0.5, 0.48, 18, 0.46, Math.PI, Math.PI * 2)] },
  ];
  T.cercle = cercle;

  // ---------- roue dentée en 3D (faces cachées enlevées par l'ordre de dessin) ----------
  const roue = (() => {
    const n = 6, R = 0.7, r = 0.46, h = 0.15, trou = 0.2; // 6 dents : lisible même à 20 pixels
    const contour = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, pas = (Math.PI * 2) / n;
      contour.push([Math.cos(a) * r, Math.sin(a) * r]);
      contour.push([Math.cos(a + pas * 0.12) * R, Math.sin(a + pas * 0.12) * R]);
      contour.push([Math.cos(a + pas * 0.42) * R, Math.sin(a + pas * 0.42) * R]);
      contour.push([Math.cos(a + pas * 0.56) * r, Math.sin(a + pas * 0.56) * r]);
    }
    const anneau = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; anneau.push([Math.cos(a) * trou, Math.sin(a) * trou]); }
    return { contour, anneau, h };
  })();

  T.roue = (x, p, tourne) => {
    const { contour, anneau, h } = roue;
    const tour = (pt) => { const c = Math.cos(tourne), s = Math.sin(tourne); return [pt[0] * c - pt[1] * s, pt[0] * s + pt[1] * c]; };
    const av = contour.map((q) => { const t = tour(q); return T.projeter([t[0], t[1], -h], p); });
    const ar = contour.map((q) => { const t = tour(q); return T.projeter([t[0], t[1], h], p); });
    const tav = anneau.map((q) => T.projeter([q[0], q[1], -h], p));
    const tar = anneau.map((q) => T.projeter([q[0], q[1], h], p));
    const polys = [];
    const face = (ext, int) => ({ ext, int, z: ext.reduce((s, q) => s + q[2], 0) / ext.length });
    polys.push(face(av, tav), face(ar, tar));
    for (let i = 0; i < contour.length; i++) {
      const j = (i + 1) % contour.length;
      const q = [av[i], av[j], ar[j], ar[i]];
      polys.push({ ext: q, z: q.reduce((s, v) => s + v[2], 0) / 4 });
    }
    for (let i = 0; i < anneau.length; i++) {
      const j = (i + 1) % anneau.length;
      const q = [tav[i], tav[j], tar[j], tar[i]];
      polys.push({ ext: q, z: q.reduce((s, v) => s + v[2], 0) / 4 + 0.001 });
    }
    polys.sort((a, b) => b.z - a.z);
    x.lineWidth = 1;
    x.lineJoin = "round";
    for (const pl of polys) {
      x.beginPath();
      pl.ext.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
      x.closePath();
      if (pl.int) { pl.int.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); }
      x.fillStyle = M.C.noir;
      x.fill("evenodd");
      x.strokeStyle = M.C.rouge;
      x.stroke();
    }
  };

  /** Une image (pochette) posée à plat dans l'espace, à z = 0, de demi-côté a. retourne : angle de retournement. */
  T.image = (x, p, img, a, cadre = true) => {
    const p0 = T.projeter([-a, -a, 0], p), p1 = T.projeter([a, -a, 0], p), p2 = T.projeter([-a, a, 0], p), p3 = T.projeter([a, a, 0], p);
    const w = img.width, h = img.height;
    x.save();
    x.beginPath();
    x.moveTo(p0[0], p0[1]); x.lineTo(p1[0], p1[1]); x.lineTo(p3[0], p3[1]); x.lineTo(p2[0], p2[1]); x.closePath();
    x.clip();
    // Transformation affine (la perspective est faible à cette taille) : pas de couture visible.
    x.transform((p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w, (p2[0] - p0[0]) / h, (p2[1] - p0[1]) / h, p0[0], p0[1]);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.drawImage(img, 0, 0, w, h);
    x.restore();
    if (cadre) {
      x.strokeStyle = M.C.rouge;
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(p0[0], p0[1]); x.lineTo(p1[0], p1[1]); x.lineTo(p3[0], p3[1]); x.lineTo(p2[0], p2[1]); x.closePath();
      x.stroke();
    }
  };

  /** Flottement : petites oscillations lentes, différentes pour chaque objet (graine). */
  T.flotter = (t, graine, ampl = 1) => {
    if (M.calme()) return { dx: 0, dy: 0, rx: 0, ry: 0, rz: 0 };
    const g = graine * 12.9898;
    return {
      dx: Math.sin(t * 0.61 + g) * 0.6 * ampl,
      dy: Math.sin(t * 0.93 + g * 1.7) * 1.6 * ampl,
      rx: Math.sin(t * 0.47 + g * 2.3) * 0.12 * ampl,
      ry: Math.sin(t * 0.39 + g * 3.1) * 0.18 * ampl,
      rz: Math.sin(t * 0.53 + g * 0.7) * 0.05 * ampl,
    };
  };
})();
