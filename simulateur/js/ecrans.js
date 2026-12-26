// Les écrans du lecteur. Chacun a : entrer(etat, params), dessiner(x, etat, t, dt), et ses réactions
// tourner(etat, sens), cliquer(etat), retour(etat) (facultatif : sinon on revient à l'écran précédent).
"use strict";
(() => {
  const E = M.ecrans, T = M.T, C = M.C, P = M.P;
  const fond = (x) => { x.fillStyle = C.noir; x.fillRect(0, 0, M.L, M.H); };

  // ---------- petites icônes au pixel près ----------
  const I = (M.icones = {
    lecture(x, px, py, joue, c = C.rouge) {
      x.fillStyle = c;
      if (joue) { x.fillRect(px, py, 2, 7); x.fillRect(px + 4, py, 2, 7); }
      else { x.beginPath(); x.moveTo(px, py); x.lineTo(px + 6, py + 3.5); x.lineTo(px, py + 7); x.closePath(); x.fill(); }
    },
    dossier(x, px, py, c = C.rouge) {
      x.strokeStyle = c; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px + 0.5, py + 7.5); x.lineTo(px + 0.5, py + 0.5); x.lineTo(px + 3.5, py + 0.5); x.lineTo(px + 4.5, py + 1.5);
      x.lineTo(px + 9.5, py + 1.5); x.lineTo(px + 9.5, py + 7.5); x.closePath(); x.stroke();
    },
    personne(x, px, py, c = C.rouge) {
      x.strokeStyle = c; x.lineWidth = 1;
      x.beginPath(); x.arc(px + 4.5, py + 2.5, 2, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(px + 0.5, py + 8.5); x.quadraticCurveTo(px + 0.5, py + 5, px + 4.5, py + 5); x.quadraticCurveTo(px + 8.5, py + 5, px + 8.5, py + 8.5); x.stroke();
    },
    aleatoire(x, px, py, c = C.bleu) {
      x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px, py + 1.5); x.lineTo(px + 2, py + 1.5); x.lineTo(px + 6, py + 5.5); x.lineTo(px + 8, py + 5.5);
      x.moveTo(px, py + 5.5); x.lineTo(px + 2, py + 5.5); x.lineTo(px + 6, py + 1.5); x.lineTo(px + 8, py + 1.5); x.stroke();
      x.fillRect(px + 8, py, 1, 3); x.fillRect(px + 8, py + 4, 1, 3);
    },
    repeter(x, px, py, une, c = C.bleu) {
      x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 1;
      x.strokeRect(px + 0.5, py + 1.5, 8, 5);
      x.fillStyle = C.noir; x.fillRect(px + 5, py + 1, 2, 1);
      x.fillStyle = c; x.beginPath(); x.moveTo(px + 4, py - 0.5); x.lineTo(px + 6.5, py + 2); x.lineTo(px + 4, py + 4.5); x.closePath(); x.fill();
      if (une) M.ecrire(x, "1", px + 11, py + 7, { taille: 7, police: P.demi, couleur: c });
    },
    precedente(x, px, py, c) { x.fillStyle = c; x.fillRect(px, py, 1, 7); x.beginPath(); x.moveTo(px + 7, py); x.lineTo(px + 1, py + 3.5); x.lineTo(px + 7, py + 7); x.fill(); },
    volume(x, px, py, c, niveau = 15) {
      x.fillStyle = c;
      x.fillRect(px, py + 2, 2, 3);
      x.beginPath(); x.moveTo(px + 2, py + 2); x.lineTo(px + 5, py); x.lineTo(px + 5, py + 7); x.lineTo(px + 2, py + 5); x.fill();
      x.strokeStyle = c; x.lineWidth = 1;
      if (niveau > 0) { x.beginPath(); x.arc(px + 5, py + 3.5, 3, -0.9, 0.9); x.stroke(); }
      if (niveau > 15) { x.beginPath(); x.arc(px + 5, py + 3.5, 5.5, -0.9, 0.9); x.stroke(); }
    },
    micro(x, px, py, c) {
      x.fillStyle = c; x.strokeStyle = c; x.lineWidth = 1;
      x.beginPath(); x.roundRect(px + 1, py, 4, 6, 2); x.fill();
      x.beginPath(); x.arc(px + 3, py + 4, 3.2, 0.15, Math.PI - 0.15); x.stroke();
      x.fillRect(px + 2.5, py + 7, 1, 2); x.fillRect(px + 1, py + 9, 4, 1);
    },
    suivante(x, px, py, c) { x.fillStyle = c; x.fillRect(px + 7, py, 1, 7); x.beginPath(); x.moveTo(px + 1, py); x.lineTo(px + 7, py + 3.5); x.lineTo(px + 1, py + 7); x.fill(); },
  });

  const cadreImage = (x, img, px, py, k) => {
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(img, px, py, k, k);
    x.strokeStyle = C.rouge; x.lineWidth = 1; x.strokeRect(px - 0.5, py - 0.5, k + 1, k + 1);
  };

  // ---------- barre de progression ----------
  const progression = (x, gx, dx, y, f, epais = 2, piste = C.bleu) => {
    x.fillStyle = piste; x.fillRect(gx, y, dx - gx, 1);
    const w = Math.round((dx - gx) * M.borner(f, 0, 1));
    x.fillStyle = C.rouge; x.fillRect(gx, y - (epais - 1), w, epais);
    x.fillRect(gx + w - 1, y - 2, 3, 5);
  };

  // ---------- listes ----------
  /** Liste qui défile. lignes : [{ texte, detail, icone(x, px, py, couleur), image, sous, action }] */
  const L = (M.liste = {
    dessiner(x, e, lignes, t, dt, o = {}) {
      const haut = o.haut ?? 22, h = o.h || 15, vue = Math.floor((M.H - haut) / h);
      e.sel = M.borner(e.sel || 0, 0, Math.max(0, lignes.length - 1));
      // Garde la ligne choisie visible, avec une ligne d'avance.
      const cible = M.borner(e.sel - Math.floor(vue / 2), 0, Math.max(0, lignes.length - vue));
      e.defil = e.defil === undefined ? cible : M.lisser(e.defil, cible, M.calme() ? 60 : 16, dt);
      x.save();
      x.beginPath(); x.rect(0, haut, M.L, M.H - haut); x.clip();
      lignes.forEach((l, i) => {
        const y = Math.round(haut + (i - e.defil) * h);
        if (y < haut - h || y > M.H) return;
        if (l.entete) { M.ecrire(x, l.texte, 4, y + h - 4, { taille: 10, police: P.titre }); x.fillStyle = C.bleu; x.fillRect(4, y + h - 2, 116, 1); return; }
        const sel = i === e.sel;
        const couleur = sel ? C.noir : C.rouge, couleur2 = sel ? C.noir : C.bleu;
        if (sel) { x.fillStyle = C.rouge; x.fillRect(0, y, 125, h - 1); }
        let gx = 4;
        if (l.icone) { l.icone(x, gx, y + Math.round((h - 9) / 2), couleur); gx += 13; }
        if (l.image) { const k = h - 4; cadreImage(x, l.image, gx, y + 2, k); gx += k + 5; }
        const det = l.detail ? M.largeur(x, l.detail, 8, P.texte) + 6 : 0;
        const ty = l.sous || l.barre !== undefined ? y + 10 : y + Math.round(h / 2) + 3;
        if (sel && !e.edition) M.defilant(x, l.texte, gx, ty, 121 - gx - det, { taille: 9, couleur }, t);
        else M.defilant(x, l.texte, gx, ty, 121 - gx - det, { taille: 9, couleur }, 0);
        if (l.sous) M.defilant(x, l.sous, gx, y + 19, 121 - gx, { taille: 7, police: P.texte, couleur: couleur2 }, 0);
        if (l.detail) M.ecrire(x, l.detail, 121, ty, { taille: 8, police: P.texte, couleur: couleur2, align: "right" });
        if (l.dessinDetail) l.dessinDetail(x, 121, ty, sel, t);
        if (l.barre !== undefined) {
          x.fillStyle = sel ? C.noir : C.bleu; x.fillRect(gx, y + h - 4, 121 - gx, 1);
          x.fillStyle = sel ? C.noir : C.rouge; x.fillRect(gx, y + h - 5, Math.max(1, Math.round((121 - gx) * l.barre)), 2);
        }
      });
      x.restore();
      // ascenseur
      if (lignes.length > vue) {
        const zone = M.H - haut - 4, k = vue / lignes.length;
        x.fillStyle = C.bleu; x.fillRect(126, haut + 2, 1, zone);
        x.fillStyle = C.rouge; x.fillRect(126, Math.round(haut + 2 + (e.defil / lignes.length) * zone), 2, Math.max(4, Math.round(zone * k)));
      }
    },
    tourner(e, n, s) { e.sel = M.borner((e.sel || 0) + s, 0, n - 1); },
  });

  // =====================================================================
  // DÉMARRAGE : le chat rouge, ses yeux en spirale tournent, puis « Coucou chaton ».
  // =====================================================================
  const chemins = {};
  for (const k of ["oreilleG", "oreilleD", "oeilG", "oeilD", "bouche"]) chemins[k] = new Path2D(window.CHAT[k].d);
  const DUREE_CHAT = 2.9, DUREE_MOT = 0.5;

  /** Dessine le chat vectorisé. tour : rotation des yeux (radians). */
  M.dessinerChat = (x, cx, cy, largeur, tour, alpha = 1) => {
    const k = largeur / window.CHAT.largeur;
    x.save();
    x.globalAlpha = alpha;
    x.translate(cx - (window.CHAT.largeur * k) / 2, cy - (window.CHAT.hauteur * k) / 2);
    x.scale(k, k);
    x.fillStyle = C.rouge;
    for (const k2 of ["oreilleG", "oreilleD", "bouche"]) x.fill(chemins[k2]);
    for (const k2 of ["oeilG", "oeilD"]) {
      const b = window.CHAT[k2].boite, ox = (b[0] + b[2]) / 2, oy = (b[1] + b[3]) / 2;
      x.save();
      x.translate(ox, oy); x.rotate(tour); x.translate(-ox, -oy);
      x.fill(chemins[k2]);
      x.restore();
    }
    x.restore();
  };

  E.demarrage = {
    entrer(e) { e.debut = M.maintenant; },
    dessiner(x, e, t) {
      fond(x);
      const s = t - e.debut;
      if (s < DUREE_CHAT) {
        const apparition = M.sortie((s - 0.15) / 0.6);
        const fin = 1 - M.borner((s - (DUREE_CHAT - 0.35)) / 0.35, 0, 1);
        // Les yeux accélèrent, tournent, puis ralentissent : la position est l'intégrale d'une vitesse en cloche.
        const u = M.borner(s / DUREE_CHAT, 0, 1);
        const tour = -(u - Math.sin(u * Math.PI * 2) / (Math.PI * 2)) * Math.PI * 2 * 2.5;
        const gonfle = 0.92 + 0.08 * apparition;
        M.dessinerChat(x, 64, 78, 110 * gonfle, M.calme() ? 0 : tour, apparition * fin);
      } else if (s < DUREE_CHAT + DUREE_MOT) {
        // Le mot apparaît d'un coup et grossit à peine pendant sa demi-seconde.
        const u = (s - DUREE_CHAT) / DUREE_MOT, taille = M.calme() ? 24 : 23 + u * 2;
        const w = M.largeur(x, "Coucou chaton", taille, P.horloge), k = Math.min(1, 118 / w);
        M.ecrire(x, "Coucou chaton", 64, 86, { taille: taille * k, police: P.horloge, align: "center" });
      } else {
        M.pile = [];
        M.courant = { nom: "accueil", e: E.accueil, params: {}, etat: {} };
        E.accueil.entrer(M.courant.etat, {});
        M.transition = { fondu: true, debut: M.maintenant, duree: M.calme() ? 0.1 : 0.5 };
        E.accueil.dessiner(x, M.courant.etat, t, 0);
      }
    },
    tourner() {}, cliquer(e) { e.debut = M.maintenant - DUREE_CHAT - DUREE_MOT; }, retour() {},
  };

  // =====================================================================
  // ACCUEIL : spirale, heure, batterie, quatre cubes qui flottent, barre de lecture.
  // =====================================================================
  const CUBES = [
    { nom: "Albums", cx: 33, cy: 51, ry: 0.55, graine: 1 },
    { nom: "Dossiers", cx: 95, cy: 51, ry: -0.55, graine: 2 },
    { nom: "Artistes", cx: 33, cy: 98, ry: 0.55, graine: 3 },
    { nom: "Réglages", cx: 95, cy: 98, ry: -0.55, graine: 4 },
  ];
  const ALLER = ["albums", "dossiers", "artistes", "reglages", "lecture"];
  const albumAuHasard = (sauf) => {
    const n = M.biblio.albums.length;
    if (n < 2) return 0;
    let i; do i = Math.floor(Math.random() * n); while (i === sauf);
    return i;
  };

  E.accueil = {
    entrer(e) {
      e.sel = e.sel || 0;
      e.album = albumAuHasard(-1);
      e.ancien = e.album;
      e.change = M.maintenant + 5;
      e.retourne = -1;
      e.zoom = [1, 1, 1, 1, 1];
      e.tour = [0, 0, 0, 0];
    },
    revenir(e) { if (e.album >= M.biblio.albums.length) this.entrer(e); },
    dessiner(x, e, t, dt) {
      M.spirale.dessiner(x, dt);
      const albums = M.biblio.albums;
      // Un nouvel album toutes les 5 secondes, en retournant la pochette.
      if (t >= e.change && albums.length) {
        e.ancien = e.album; e.album = albumAuHasard(e.album); e.retourne = t; e.change = t + 5;
      }
      CUBES.forEach((c, i) => {
        const choisi = e.sel === i;
        e.zoom[i] = M.lisser(e.zoom[i], choisi ? 1.2 : 1, 12, dt);
        // Le cube choisi fait lentement le tour sur lui-même ; les autres reviennent doucement à leur angle.
        e.tour[i] = choisi && !M.calme() ? e.tour[i] + dt * 0.9 : M.lisser(e.tour[i], Math.round(e.tour[i] / (Math.PI / 2)) * (Math.PI / 2), 5, dt);
        const f = T.flotter(t, c.graine);
        const p = T.pose({ cx: c.cx + f.dx, cy: c.cy + f.dy, s: 12.5 * e.zoom[i], rx: -0.38 + f.rx, ry: c.ry + f.ry + e.tour[i], rz: f.rz, d: 9 });
        const g = T.flotter(t + 3, c.graine + 10, 1.4);
        const q = T.pose({ cx: p.cx + g.dx * 1.2, cy: p.cy + g.dy * 0.9, s: p.s * 1.3, rx: -0.19 + g.rx, ry: c.ry * 0.45 + g.ry, rz: g.rz, d: 9 });
        T.cube(x, p, {
          epais: choisi ? 1.8 : 1,
          contenu: (x) => {
            if (i === 0 && albums.length) {
              let ang = 0, img = albums[e.album % albums.length].pochette;
              if (e.retourne >= 0 && !M.calme()) {
                const u = M.borner((t - e.retourne) / 0.6, 0, 1), v = M.sortie(u) * Math.PI;
                if (v < Math.PI / 2) { ang = v; img = albums[e.ancien % albums.length].pochette; } else ang = v - Math.PI;
              }
              T.image(x, { ...q, ry: q.ry + ang }, img, 0.62);
            } else if (i === 1) T.traits(x, q, T.DOSSIER);
            else if (i === 2) T.traits(x, q, T.PERSONNE);
            else if (i === 3) T.roue(x, { ...q, rx: q.rx - 0.5, ry: q.ry + 0.25 }, M.calme() ? 0 : t * 0.5);
          },
        });
      });
      // L'heure, tout en rouge.
      const [h, m] = M.heure();
      M.ecrire(x, h + ":" + m, 3, 19, { taille: 20, police: P.horloge, contour: 3 });
      M.dessinerBatterie(x, 126, 3, t);
      this.barre(x, e, t);
    },
    /** La barre de lecture du bas, dans le style du site : titre dans un encadré rouge. */
    barre(x, e, t) {
      const Lc = M.lecteur, p = Lc.piste;
      x.fillStyle = C.noir; x.fillRect(0, 124, M.L, 36);
      x.fillStyle = C.rouge; x.fillRect(0, 124, M.L, 1);
      const choisie = e.sel === 4;
      if (!p) { M.ecrire(x, "Rien en lecture", 4, 145, { taille: 9 }); I.lecture(x, 118, 129, false, choisie ? C.bleu : C.rouge); return; }
      M.defilant(x, p.titre, 3, 136, 108, { taille: 9, police: P.titre }, t);
      I.lecture(x, 118, 129, Lc.joue, choisie ? C.bleu : C.rouge);
      M.defilant(x, p.artiste, 3, 148, 122, { taille: 8 }, t);
      const d = Lc.duree();
      M.ecrire(x, M.temps(Lc.position), 3, 158, { taille: 7, police: P.texte });
      M.ecrire(x, M.temps(d), 125, 158, { taille: 7, police: P.texte, align: "right" });
      progression(x, 24, 104, 155, Lc.position / d, 2, C.rouge);
    },
    tourner(e, s) { e.sel = (e.sel + s + 5) % 5; },
    cliquer(e) {
      if (e.sel === 0) M.aller("albums", { album: e.album });
      else M.aller(ALLER[e.sel]);
    },
    retour(e) { e.sel = 0; },
  };

  // =====================================================================
  // ALBUMS : un carrousel de cubes, la pochette flotte dedans.
  // =====================================================================
  E.albums = {
    entrer(e, p) { e.sel = p.album || 0; e.pos = e.sel; },
    dessiner(x, e, t, dt) {
      M.spirale.dessiner(x, dt, 0.35);
      const albums = M.biblio.albums, n = albums.length;
      M.entete(x, "Albums", t);
      if (!n) { M.ecrire(x, "Aucun album", 64, 80, { taille: 9, align: "center" }); return; }
      e.pos = M.lisser(e.pos, e.sel, M.calme() ? 60 : 10, dt);
      const visibles = [];
      for (let i = Math.max(0, Math.floor(e.pos) - 3); i <= Math.min(n - 1, Math.ceil(e.pos) + 3); i++) visibles.push(i);
      visibles.sort((a, b) => Math.abs(b - e.pos) - Math.abs(a - e.pos));
      for (const i of visibles) {
        const o = i - e.pos, ao = Math.abs(o), sg = Math.sign(o);
        if (ao > 2.6) continue;
        const px = 64 + sg * (ao < 1 ? ao * 46 : 46 + (ao - 1) * 22);
        const k = 1 - Math.min(ao, 2) * 0.27;
        const f = T.flotter(t, i + 1, ao < 0.5 ? 1 : 0.6);
        const p = T.pose({ cx: px + f.dx, cy: 60 + f.dy, s: 23 * k, rx: -0.3 + f.rx, ry: -o * 0.55 + f.ry, rz: f.rz, d: 9 });
        const g = T.flotter(t + 2, i + 20, 1.2);
        T.cube(x, p, {
          contenu: (x) => T.image(x, T.pose({ cx: p.cx + g.dx, cy: p.cy + g.dy * 0.8, s: p.s, rx: p.rx * 0.5 + g.rx, ry: p.ry * 0.5 + g.ry, rz: g.rz, d: 9 }), albums[i].pochette, 0.72),
        });
      }
      const al = albums[e.sel];
      x.fillStyle = C.noir; x.fillRect(0, 98, M.L, 62);
      M.encadre(x, al.titre, 64, 111, { taille: 11, align: "center", lmax: 122, t });
      M.defilant(x, al.artiste, 3, 125, 122, { taille: 9, align: "center" }, t);
      M.ecrire(x, (al.annee ? al.annee + " · " : "") + M.pluriel(al.pistes.length, "piste"), 64, 137, { taille: 8, police: P.texte, couleur: C.bleu, align: "center" });
      progression(x, 20, 108, 151, n > 1 ? e.pos / (n - 1) : 1, 1);
      M.ecrire(x, e.sel + 1 + " / " + n, 64, 159, { taille: 7, police: P.texte, couleur: C.bleu, align: "center" });
    },
    tourner(e, s) { e.sel = M.borner(e.sel + s, 0, M.biblio.albums.length - 1); },
    cliquer(e) { if (M.biblio.albums[e.sel]) M.aller("album", { album: M.biblio.albums[e.sel] }); },
  };

  // =====================================================================
  // UN ALBUM : pochette, infos et liste des pistes.
  // =====================================================================
  const minutes = (pistes) => {
    const s = pistes.reduce((a, p) => a + (isFinite(p.duree) ? p.duree : 0), 0);
    return s ? Math.round(s / 60) + " min" : "";
  };
  const joueCelleCi = (p) => M.lecteur.piste === p;
  const barresJoue = (x, px, py, c, t) => {
    x.fillStyle = c;
    for (let i = 0; i < 3; i++) { const h = M.lecteur.joue && !M.calme() ? 2 + Math.round(3 * (0.5 + 0.5 * Math.sin(t * (6 + i * 2.1) + i))) : 3; x.fillRect(px + i * 3, py - h, 2, h); }
  };

  E.album = {
    entrer(e) { e.sel = 0; },
    dessiner(x, e, t, dt) {
      fond(x);
      const al = this.al(e);
      if (!al) return;
      cadreImage(x, al.pochette, 4, 4, 34);
      M.defilant(x, al.titre, 43, 14, 82, { taille: 11, police: P.titre }, t);
      M.defilant(x, al.artiste, 43, 25, 82, { taille: 8 }, 0);
      M.ecrire(x, [al.annee || "", minutes(al.pistes)].filter(Boolean).join(" · "), 43, 35, { taille: 7, police: P.texte, couleur: C.bleu });
      const lignes = [
        { texte: "Tout jouer", icone: (x, px, py, c) => I.lecture(x, px + 1, py + 1, false, c) },
        { texte: "Aléatoire", icone: (x, px, py, c) => I.aleatoire(x, px, py + 1, c === C.noir ? c : C.bleu) },
        ...al.pistes.map((p) => ({
          texte: p.titre,
          detail: M.temps(p.duree),
          icone: (x, px, py, c) => (joueCelleCi(p) ? barresJoue(x, px, py + 8, c === C.noir ? c : C.bleu, t) : M.ecrire(x, String(p.no), px + 8, py + 7, { taille: 7, police: P.texte, couleur: c === C.noir ? c : C.bleu, align: "right" })),
        })),
      ];
      L.dessiner(x, e, lignes, t, dt, { haut: 43 });
    },
    al(e) { return M.courant.params.album; },
    tourner(e, s) { L.tourner(e, this.al(e).pistes.length + 2, s); },
    cliquer(e) {
      const al = this.al(e);
      if (e.sel === 0) M.lecteur.jouer(al.pistes, 0, false);
      else if (e.sel === 1) M.lecteur.jouer(al.pistes, -1, true);
      else M.lecteur.jouer(al.pistes, e.sel - 2);
      M.aller("lecture");
    },
  };

  // =====================================================================
  // DOSSIERS, ARTISTES et leurs listes d'albums.
  // =====================================================================
  const listeAlbums = (albums, avecArtiste) => albums.map((al) => ({ texte: al.titre, sous: avecArtiste ? al.artiste : (al.annee || "") + (al.annee ? " · " : "") + M.pluriel(al.pistes.length, "piste"), image: al.pochette }));

  E.dossiers = {
    entrer(e) { e.sel = 0; },
    dessiner(x, e, t, dt) {
      fond(x);
      M.entete(x, "Dossiers", t);
      L.dessiner(x, e, M.biblio.dossiers.map((d) => ({ texte: d.nom, detail: String(d.albums.length), icone: I.dossier })), t, dt);
    },
    tourner(e, s) { L.tourner(e, M.biblio.dossiers.length, s); },
    cliquer(e) { const d = M.biblio.dossiers[e.sel]; if (d) M.aller("groupe", { titre: d.nom, albums: d.albums, artiste: true }); },
  };

  E.artistes = {
    entrer(e) { e.sel = 0; },
    dessiner(x, e, t, dt) {
      fond(x);
      M.entete(x, "Artistes", t);
      L.dessiner(x, e, M.biblio.artistes.map((a) => ({ texte: a.nom, detail: String(a.albums.length), icone: I.personne })), t, dt);
    },
    tourner(e, s) { L.tourner(e, M.biblio.artistes.length, s); },
    cliquer(e) { const a = M.biblio.artistes[e.sel]; if (a) M.aller("groupe", { titre: a.nom, albums: a.albums, artiste: false, toutJouer: true }); },
  };

  /** Les albums d'un dossier ou d'un artiste. */
  E.groupe = {
    entrer(e) { e.sel = 0; },
    dessiner(x, e, t, dt) {
      fond(x);
      const p = M.courant.params;
      M.defilant(x, p.titre, 4, 15, 70, { taille: 15, police: P.horloge }, t);
      M.egaliseurMini(x, 78, 10, t);
      M.dessinerBatterie(x, 126, 3, t);
      const lignes = listeAlbums(p.albums, p.artiste);
      if (p.toutJouer) lignes.unshift({ texte: "Tout jouer", icone: (x, px, py, c) => I.lecture(x, px + 1, py + 1, false, c), sous: M.pluriel(p.albums.reduce((s, a) => s + a.pistes.length, 0), "piste") });
      L.dessiner(x, e, lignes, t, dt, { h: 24 });
    },
    tourner(e, s) { const p = M.courant.params; L.tourner(e, p.albums.length + (p.toutJouer ? 1 : 0), s); },
    cliquer(e) {
      const p = M.courant.params;
      let i = e.sel;
      if (p.toutJouer) { if (i === 0) { M.lecteur.jouer(p.albums.flatMap((a) => a.pistes), 0); M.aller("lecture"); return; } i--; }
      M.aller("album", { album: p.albums[i] });
    },
  };

  // =====================================================================
  // RÉGLAGES
  // =====================================================================
  const VEILLES = [15, 30, 60, 300, 0];
  /** 3 h 12 min, 34 min, 45 s */
  const dureeCourte = (sec) => {
    sec = Math.floor(sec || 0);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h ? h + " h " + String(m).padStart(2, "0") : m ? m + " min" : sec + " s";
  };
  M.dureeCourte = dureeCourte;
  const nomVeille = (s) => (s === 0 ? "Jamais" : s < 60 ? s + " s" : s / 60 + " min");
  const cycle = (liste, v, s = 1) => liste[(liste.indexOf(v) + s + liste.length) % liste.length];
  const barresLum = (x, droite, y, sel) => {
    for (let i = 0; i < 10; i++) {
      x.fillStyle = i < M.reglages.luminosite ? (sel ? C.noir : C.rouge) : sel ? "rgba(0,0,0,.35)" : C.bleu;
      x.fillRect(droite - 30 + i * 3, y - 6, 2, 6);
    }
  };

  const REGLAGES = [
    { nom: "Luminosité", edition: true, valeur: () => "", dessin: barresLum, changer: (s) => (M.reglages.luminosite = M.borner(M.reglages.luminosite + s, 1, 10)) },
    { nom: "Volume max", edition: true, valeur: () => M.reglages.volumeMax + " %", changer: (s) => { M.reglages.volumeMax = M.borner(M.reglages.volumeMax + s * 10, 30, 100); M.lecteur.appliquerVolume(); } },
    { nom: "Aléatoire", valeur: () => (M.reglages.aleatoire ? "Oui" : "Non"), changer: () => { M.reglages.aleatoire = !M.reglages.aleatoire; M.lecteur.changerAleatoire(); } },
    { nom: "Répéter", valeur: () => ({ non: "Non", album: "Album", une: "Une" })[M.reglages.repeter], changer: (s) => (M.reglages.repeter = cycle(["non", "album", "une"], M.reglages.repeter, s)) },
    { nom: "Égaliseur", valeur: () => M.reglages.egaliseur + " ›", ouvrir: "egaliseur" },
    { nom: "Statistiques", valeur: () => dureeCourte(M.stats.total) + " ›", ouvrir: "statistiques" },
    { nom: "Veille de l'écran", valeur: () => nomVeille(M.reglages.veille), changer: (s) => (M.reglages.veille = cycle(VEILLES, M.reglages.veille, s)) },
    { nom: "Animations", valeur: () => (M.calme() ? "Calmes" : "Vives"), changer: () => (M.reglages.animations = M.calme() ? "vives" : "calmes") },
    { nom: "Heure", valeur: () => (M.reglages.format24 ? "24 h" : "12 h"), changer: () => (M.reglages.format24 = !M.reglages.format24) },
    { nom: "Batterie", valeur: () => Math.round(M.batterie.niveau * 100) + " %", ouvrir: "batterie" },
    { nom: "Mémoire", valeur: () => "", ouvrir: "memoire" },
    { nom: "À propos", valeur: () => "", ouvrir: "apropos" },
    { nom: "Rejouer le démarrage", valeur: () => "", action: () => { M.pile = []; M.courant = { nom: "demarrage", e: E.demarrage, params: {}, etat: {} }; E.demarrage.entrer(M.courant.etat); } },
  ];

  E.reglages = {
    entrer(e) { e.sel = 0; e.edition = false; },
    dessiner(x, e, t, dt) {
      fond(x);
      M.entete(x, "Réglages", t);
      const lignes = REGLAGES.map((r, i) => {
        const sel = i === e.sel, edite = sel && e.edition;
        let v = r.valeur();
        if (edite && v) v = "‹ " + v + " ›";
        return {
          texte: r.nom,
          detail: v || (r.ouvrir || r.action ? "›" : ""),
          dessinDetail: r.dessin ? (x, d, y, s) => { r.dessin(x, d, y, s); if (edite && Math.floor(t * 3) % 2) { x.fillStyle = C.noir; x.fillRect(d - 36, y - 7, 3, 8); } } : null,
        };
      });
      L.dessiner(x, e, lignes, t, dt);
      if (e.edition) {
        x.fillStyle = C.noir; x.fillRect(0, 147, M.L, 13);
        x.fillStyle = C.bleu; x.fillRect(0, 147, M.L, 1);
        M.ecrire(x, "Tourne pour régler, clique pour finir", 64, 157, { taille: 7, police: P.texte, couleur: C.bleu, align: "center" });
      }
    },
    tourner(e, s) {
      const r = REGLAGES[e.sel];
      if (e.edition) { r.changer(s); M.sauverReglages(); return; }
      L.tourner(e, REGLAGES.length, s);
    },
    cliquer(e) {
      const r = REGLAGES[e.sel];
      if (r.edition) { e.edition = !e.edition; M.sauverReglages(); }
      else if (r.ouvrir) M.aller(r.ouvrir);
      else if (r.action) r.action();
      else { r.changer(1); M.sauverReglages(); M.bulle(r.nom + " : " + r.valeur()); }
    },
    retour(e) { if (e.edition) { e.edition = false; return; } M.retour(); },
  };

  /** Écran de texte qui défile (mémoire, à propos, batterie). */
  const ecranTexte = (titre, lignes) => ({
    entrer(e) { e.sel = 0; e.y = 0; },
    dessiner(x, e, t, dt) {
      fond(x);
      M.entete(x, titre, t);
      const ls = typeof lignes === "function" ? lignes() : lignes;
      const cible = e.sel * 11;
      e.y = M.lisser(e.y, cible, 14, dt);
      x.save(); x.beginPath(); x.rect(0, 22, M.L, M.H - 22); x.clip();
      ls.forEach((l, i) => {
        const y = 33 + i * 11 - e.y;
        if (l[0] === "#") M.ecrire(x, l.slice(1), 4, y, { taille: 9, police: P.titre });
        else if (l.includes("|")) { const [a, b] = l.split("|"); M.ecrire(x, a, 4, y, { taille: 8, police: P.texte }); M.ecrire(x, b, 124, y, { taille: 8, police: P.texte, couleur: C.bleu, align: "right" }); }
        else M.ecrire(x, l, 4, y, { taille: 8, police: P.texte });
      });
      x.restore();
      this.n = ls.length;
    },
    tourner(e, s) { e.sel = M.borner(e.sel + s, 0, Math.max(0, (this.n || 0) - 11)); },
    cliquer() { M.retour(); },
  });

  E.memoire = ecranTexte("Mémoire", [
    "#ESP32-WROOM-32",
    "SRAM totale|520 Ko",
    "Tas libre|~ 300 Ko",
    "PSRAM|aucune",
    "Flash|4 Mo",
    "#L'écran",
    "Tampon d'écran|40 Ko",
    "Spirale (table)|80 Ko",
    "Une pochette|8 Ko",
    "6 pochettes|48 Ko",
    "Polices|~ 60 Ko",
    "Chat animé|~ 6 Ko",
    "#Audio",
    "Tampon MP3|16 Ko",
    "Décodeur (Helix)|~ 30 Ko",
    "Tampon I2S|8 Ko",
  ]);

  E.apropos = ecranTexte("À propos", () => [
    "#mp3-ROUGE",
    "Version|0.1 (simulation)",
    "Carte|ESP32-WROOM-32",
    "Écran|ST7735 1,8 po",
    "Résolution|128 × 160",
    "Couleurs|RGB565",
    "#Bibliothèque",
    "Albums|" + M.biblio.albums.length,
    "Artistes|" + M.biblio.artistes.length,
    "Dossiers|" + M.biblio.dossiers.length,
    "Pistes|" + M.biblio.pistes.length,
    "",
    "Coucou chaton.",
  ]);

  E.batterie = ecranTexte("Batterie", () => {
    const n = Math.round(M.batterie.niveau * 100);
    const h = (n / 100) * 11; // environ 11 h pour une pile pleine
    return [
      "#" + n + " %" + (M.batterie.charge ? " · en charge" : ""),
      "Autonomie restante|~ " + Math.floor(h) + " h " + String(Math.round((h % 1) * 60)).padStart(2, "0"),
      "Pile|Li-Po 1000 mAh",
      "Tension|" + (3.3 + 0.9 * M.batterie.niveau).toFixed(2) + " V",
      "",
      "Pour durer plus longtemps :",
      "baisse la luminosité",
      "ou la veille de l'écran.",
    ];
  });

  /** Coupe un texte en lignes qui tiennent dans la largeur l. */
  const couper = (x, texte, l, taille, police) => {
    const mots = texte.split(/\s+/).filter(Boolean), lignes = [];
    let cour = "";
    for (const m of mots) {
      const essai = cour ? cour + " " + m : m;
      if (cour && M.largeur(x, essai, taille, police) > l) { lignes.push(cour); cour = m; } else cour = essai;
    }
    if (cour) lignes.push(cour);
    return lignes.length ? lignes : [""];
  };

  /** Le volume, quand on le règle (lecture et karaoké). */
  const boiteVolume = (x, y, fort, actif) => {
    const Lc = M.lecteur;
    x.globalAlpha = fort;
    x.fillStyle = C.noir; x.fillRect(14, y, 100, 16);
    x.strokeStyle = actif ? C.bleu : C.rouge; x.lineWidth = 1; x.strokeRect(14.5, y + 0.5, 99, 15);
    M.ecrire(x, "Vol", 18, y + 11, { taille: 8, police: P.titre });
    for (let i = 0; i < 30; i++) { x.fillStyle = i < Lc.volume ? C.rouge : C.bleu; x.fillRect(35 + i * 2, y + 4, 1, 8); }
    M.ecrire(x, String(Lc.volume), 110, y + 11, { taille: 8, police: P.texte, align: "right" });
    x.globalAlpha = 1;
  };

  // =====================================================================
  // LECTURE EN COURS : seulement la pochette, qui flotte.
  // =====================================================================
  E.lecture = {
    // La molette choisit une commande de la rangée du bas ; un appui la lance.
    // Sur « Volume », un appui fait entrer dans le réglage : la molette règle, un appui ressort.
    COMMANDES: ["precedente", "lecture", "suivante", "volume", "karaoke"],
    entrer(e) { e.choix = 1; e.volume = false; e.vol = -10; e.calme = 1; },
    dessiner(x, e, t, dt) {
      M.spirale.dessiner(x, dt, 0.35);
      const Lc = M.lecteur, p = Lc.piste;
      const [h, m] = M.heure();
      M.ecrire(x, h + ":" + m, 4, 12, { taille: 12, police: P.horloge, contour: 3 });
      M.dessinerBatterie(x, 126, 3, t);
      if (!p) { M.ecrire(x, "Rien en lecture", 64, 80, { taille: 9, align: "center", contour: 3 }); M.ecrire(x, "Choisis un album", 64, 92, { taille: 8, police: P.texte, couleur: C.bleu, align: "center", contour: 3 }); return; }
      // La pochette flotte : elle monte et descend, se balance et s'incline. En pause, elle ralentit.
      e.calme = M.lisser(e.calme, Lc.joue ? 1 : 0.35, 2, dt);
      e.t = (e.t || 0) + dt * e.calme;
      const tt = e.t, bouge = M.calme() ? 0 : 1;
      const haut = Math.sin(tt * 1.25) * 3.5 * bouge; // -3,5 à +3,5 pixels
      const pose = T.pose({
        cx: 64 + Math.sin(tt * 0.7) * 2 * bouge, cy: 50 + haut, s: 28, d: 9,
        rx: (Math.sin(tt * 0.9 + 1) * 0.22) * bouge, ry: Math.sin(tt * 0.6) * 0.3 * bouge, rz: Math.sin(tt * 0.8 + 2) * 0.05 * bouge,
      });
      // L'ombre bleue sous la pochette : plus petite quand la pochette monte.
      const lo = 22 + haut * 1.6;
      x.fillStyle = C.bleu;
      x.beginPath(); x.ellipse(pose.cx, 85, Math.max(8, lo), 1.6, 0, 0, Math.PI * 2); x.fill();
      // un fond noir sous la pochette, pour la détacher de la spirale
      x.fillStyle = C.noir; x.fillRect(pose.cx - 30, pose.cy - 30, 60, 60);
      T.image(x, pose, p.album.pochette, 1);
      x.fillStyle = C.noir; x.fillRect(0, 88, M.L, 72);
      M.encadre(x, p.titre, 3, 100, { taille: 11, lmax: 122, t });
      // Aléatoire et répétition, en bleu, au bout de la ligne de l'artiste.
      let fin = 125;
      if (M.reglages.repeter !== "non") { fin -= M.reglages.repeter === "une" ? 15 : 10; I.repeter(x, fin, 107, M.reglages.repeter === "une"); fin -= 3; }
      if (M.reglages.aleatoire) { fin -= 10; I.aleatoire(x, fin, 107); fin -= 3; }
      M.defilant(x, p.artiste, 3, 113, fin - 5, { taille: 9 }, t);
      const rang = Lc.i + 1 + " / " + Lc.ordre.length, lr = M.largeur(x, rang, 7, P.texte);
      M.defilant(x, p.album.titre, 3, 124, 116 - lr, { taille: 8, police: P.texte, couleur: C.bleu }, t);
      M.ecrire(x, rang, 125, 124, { taille: 7, police: P.texte, couleur: C.bleu, align: "right" });
      const d = Lc.duree();
      progression(x, 3, 125, 132, Lc.position / d);
      M.ecrire(x, M.temps(Lc.position), 3, 142, { taille: 7, police: P.texte });
      M.ecrire(x, M.temps(d), 125, 142, { taille: 7, police: P.texte, align: "right" });
      // La rangée de commandes : la case choisie est pleine (rouge), les autres en contour.
      const lc = 22, x0 = 64 - (lc * 5 + 4 * 3) / 2;
      this.COMMANDES.forEach((c, i) => {
        const gx = Math.round(x0 + i * (lc + 3)), gy = 146, choisi = e.choix === i, actif = choisi && e.volume;
        x.fillStyle = choisi ? (actif ? C.bleu : C.rouge) : C.noir;
        x.fillRect(gx, gy, lc, 13);
        if (!choisi) { x.strokeStyle = C.bleu; x.lineWidth = 1; x.strokeRect(gx + 0.5, gy + 0.5, lc - 1, 12); }
        const coul = choisi ? (actif ? C.rouge : C.noir) : C.rouge, cx = gx + lc / 2;
        if (c === "precedente") I.precedente(x, cx - 4, gy + 3, coul);
        else if (c === "suivante") I.suivante(x, cx - 4, gy + 3, coul);
        else if (c === "lecture") I.lecture(x, cx - 3, gy + 3, Lc.joue, coul);
        else if (c === "volume") I.volume(x, cx - 6, gy + 3, coul, Lc.volume);
        else I.micro(x, cx - 3, gy + 2, coul);
      });
      const v = e.volume ? 1 : M.borner((e.vol + 1.2 - t) / 0.25, 0, 1);
      if (v > 0) boiteVolume(x, 70, v, e.volume);
    },
    tourner(e, s) {
      if (e.volume) { M.lecteur.changerVolume(s); e.vol = M.maintenant; return; }
      e.choix = M.borner(e.choix + s, 0, this.COMMANDES.length - 1);
    },
    cliquer(e) {
      const c = this.COMMANDES[e.choix];
      if (c === "volume") { e.volume = !e.volume; e.vol = M.maintenant; }
      else if (c === "karaoke") M.aller("karaoke");
      else if (c === "lecture") M.lecteur.basculer();
      else if (c === "suivante") M.lecteur.suivante();
      else M.lecteur.precedente();
    },
    retour(e) { if (e.volume) { e.volume = false; e.vol = M.maintenant; return; } M.retour(); },
  };

  // =====================================================================
  // KARAOKÉ : les paroles de la chanson. Synchronisées (.lrc), la ligne chantée
  // se remplit de rouge ; en texte simple, la molette fait défiler.
  // =====================================================================
  const TK = 10, HL = 12; // taille et hauteur de ligne des paroles
  E.karaoke = {
    entrer(e) { e.defil = null; e.vol = -10; e.lu = 0; e.piste = null; },
    /** Prépare les lignes coupées pour la piste (gardées tant qu'elle ne change pas). */
    preparer(x, e, p) {
      if (e.piste === p) return;
      e.piste = p; e.blocs = []; e.defil = null; e.lu = 0;
      if (!p.paroles) return;
      let y = 0;
      for (const l of p.paroles.lignes) {
        const lignes = l.texte ? couper(x, l.texte, 118, TK, P.titre) : ["· · ·"];
        e.blocs.push({ t: l.t, lignes, y, h: lignes.length * HL + 4, vide: !l.texte });
        y += lignes.length * HL + 4;
      }
      e.hauteur = y;
    },
    dessiner(x, e, t, dt) {
      fond(x);
      const Lc = M.lecteur, p = Lc.piste;
      M.dessinerBatterie(x, 126, 3, t);
      I.micro(x, 4, 2, C.bleu);
      if (!p) { M.ecrire(x, "Rien en lecture", 64, 80, { taille: 9, align: "center" }); return; }
      M.encadre(x, p.titre, 13, 11, { taille: 9, lmax: 84, t });
      M.defilant(x, p.artiste, 4, 22, 120, { taille: 7, police: P.texte, couleur: C.bleu }, t);
      this.preparer(x, e, p);
      const haut = 27, bas = 143;
      x.save(); x.beginPath(); x.rect(0, haut, M.L, bas - haut); x.clip();
      if (!p.paroles) {
        M.ecrire(x, "Pas de paroles", 64, 74, { taille: 11, police: P.titre, align: "center" });
        M.ecrire(x, "pour cette chanson.", 64, 86, { taille: 8, police: P.texte, align: "center" });
        M.ecrire(x, "Mets un fichier .lrc au même", 64, 104, { taille: 7, police: P.texte, couleur: C.bleu, align: "center" });
        M.ecrire(x, "nom que la chanson, à côté.", 64, 113, { taille: 7, police: P.texte, couleur: C.bleu, align: "center" });
      } else if (p.paroles.sync) {
        // La ligne en cours : la dernière dont le temps est passé.
        const pos = Lc.position;
        let i = -1;
        e.blocs.forEach((b, k) => { if (b.t <= pos) i = k; });
        const cour = e.blocs[Math.max(0, i)];
        const cible = cour.y + cour.h / 2 - (haut + bas) / 2 + haut;
        e.defil = e.defil === null ? cible : M.lisser(e.defil, cible, M.calme() ? 60 : 7, dt);
        e.blocs.forEach((b, k) => {
          const y0 = b.y - e.defil;
          if (y0 > bas || y0 + b.h < haut) return;
          const suiv = e.blocs[k + 1];
          // Durée de la ligne : jusqu'à la suivante, sans traîner si la pause est longue.
          const lettres = b.lignes.join(" ").length;
          const duree = Math.min((suiv ? suiv.t : Lc.duree()) - b.t, 1.2 + lettres * 0.11);
          const fait = k < i ? 1 : k > i ? 0 : M.borner((pos - b.t) / Math.max(0.3, duree), 0, 1);
          const total = b.lignes.reduce((s, l) => s + M.largeur(x, l, TK, P.titre), 0);
          let reste = fait * total;
          b.lignes.forEach((l, j) => {
            const y = Math.round(y0 + (j + 1) * HL);
            const w = M.largeur(x, l, TK, P.titre), gx = Math.round(64 - w / 2);
            if (k !== i) {
              // déjà chantée : rouge pâle ; à venir : bleu
              x.globalAlpha = k < i ? 0.45 : 1;
              M.ecrire(x, l, gx, y, { taille: TK, police: P.titre, couleur: k < i ? C.rouge : C.bleu });
              x.globalAlpha = 1;
              return;
            }
            M.ecrire(x, l, gx, y, { taille: TK, police: P.titre, couleur: C.bleu });
            const part = M.borner(reste, 0, w);
            reste -= w;
            if (part > 0) {
              x.save(); x.beginPath(); x.rect(gx - 1, y - HL, part + 1, HL + 4); x.clip();
              M.ecrire(x, l, gx, y, { taille: TK, police: P.titre });
              x.restore();
            }
          });
        });
      } else {
        // Texte simple : tout en rouge, la molette fait défiler.
        const max = Math.max(0, e.hauteur - (bas - haut - 8));
        e.lu = M.borner(e.lu, 0, max);
        e.defil = e.defil === null ? 0 : M.lisser(e.defil, e.lu, 14, dt);
        e.blocs.forEach((b) => b.lignes.forEach((l, j) => {
          const y = Math.round(haut + 2 + b.y + (j + 1) * HL - e.defil);
          if (y > haut - 2 && y < bas + HL) M.ecrire(x, b.vide ? "" : l, 64, y, { taille: TK, police: P.titre, align: "center" });
        }));
      }
      x.restore();
      // Le bas : progression, temps, lecture.
      const d = Lc.duree();
      progression(x, 3, 125, 148, Lc.position / d);
      M.ecrire(x, M.temps(Lc.position), 3, 158, { taille: 7, police: P.texte });
      M.ecrire(x, M.temps(d), 125, 158, { taille: 7, police: P.texte, align: "right" });
      I.lecture(x, 61, 151, Lc.joue);
      const v = M.borner((e.vol + 1.2 - t) / 0.25, 0, 1);
      if (v > 0) boiteVolume(x, 72, v, false);
    },
    tourner(e, s) {
      const p = M.lecteur.piste;
      if (p && p.paroles && !p.paroles.sync) { e.lu += s * HL * 2; return; }
      M.lecteur.changerVolume(s); e.vol = M.maintenant;
    },
    cliquer() { M.lecteur.basculer(); },
  };

  // =====================================================================
  // ÉGALISEUR : 5 bandes de -12 à +12 dB, et des préréglages.
  // =====================================================================
  E.egaliseur = {
    entrer(e) { e.sel = 0; e.edition = false; e.aff = M.lecteur.gains().slice(); },
    dessiner(x, e, t, dt) {
      fond(x);
      M.entete(x, "Égaliseur", t);
      const Lc = M.lecteur, gains = Lc.gains();
      // Préréglage
      const choisi0 = e.sel === 0, edite0 = choisi0 && e.edition;
      if (choisi0) { x.fillStyle = edite0 ? C.bleu : C.rouge; x.fillRect(0, 22, 125, 14); }
      const c0 = choisi0 ? (edite0 ? C.rouge : C.noir) : C.rouge;
      M.ecrire(x, "Préréglage", 4, 32, { taille: 9, couleur: c0 });
      M.ecrire(x, edite0 ? "‹ " + M.reglages.egaliseur + " ›" : M.reglages.egaliseur, 121, 32, { taille: 9, police: P.titre, couleur: choisi0 ? c0 : C.bleu, align: "right" });
      // Les curseurs : 0 dB au milieu, ±12 dB aux bouts.
      const y0 = 46, y1 = 124, mil = (y0 + y1) / 2, k = (y1 - y0) / 24;
      const col = (i) => 16 + i * 24;
      x.fillStyle = C.bleu;
      for (let gx = 4; gx < 124; gx += 3) x.fillRect(gx, Math.round(mil), 1, 1); // ligne du 0 dB, en pointillé
      M.ecrire(x, "+12", 3, y0 + 3, { taille: 6, police: P.texte, couleur: C.bleu });
      M.ecrire(x, "-12", 3, y1 + 2, { taille: 6, police: P.texte, couleur: C.bleu });
      e.aff = e.aff.map((v, i) => M.lisser(v, gains[i], M.calme() ? 60 : 14, dt));
      // La courbe qui relie les curseurs.
      const pts = e.aff.map((g, i) => [col(i), mil - g * k]);
      x.strokeStyle = C.rouge; x.lineWidth = 1; x.lineJoin = "round";
      x.beginPath(); x.moveTo(4, pts[0][1]); x.lineTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; x.bezierCurveTo((ax + bx) / 2, ay, (ax + bx) / 2, by, bx, by); }
      x.lineTo(124, pts[4][1]); x.stroke();
      Lc.BANDES.forEach((b, i) => {
        const cx = col(i), choisi = e.sel === i + 1, edite = choisi && e.edition;
        x.fillStyle = choisi ? C.rouge : C.bleu; x.fillRect(cx, y0, 1, y1 - y0);
        const ky = Math.round(pts[i][1]);
        x.fillStyle = C.noir; x.fillRect(cx - 6, ky - 4, 13, 9);
        x.fillStyle = edite ? C.bleu : C.rouge;
        if (choisi) x.fillRect(cx - 5, ky - 3, 11, 7);
        else { x.strokeStyle = C.rouge; x.strokeRect(cx - 4.5, ky - 2.5, 10, 6); }
        const g = gains[i], txt = (g > 0 ? "+" : "") + g;
        M.ecrire(x, txt, cx + 0.5, 137, { taille: 7, police: P.texte, couleur: choisi ? C.rouge : C.bleu, align: "center" });
        if (choisi) { const w = M.largeur(x, b.nom, 7, P.demi) + 4; x.fillStyle = C.rouge; x.fillRect(Math.round(cx - w / 2), 140, w, 9); }
        M.ecrire(x, b.nom, cx + 0.5, 147, { taille: 7, police: P.demi, couleur: choisi ? C.noir : C.rouge, align: "center" });
      });
      M.ecrire(x, e.edition ? "Tourne pour régler, appuie pour finir" : "Appuie pour régler", 64, 158, { taille: 7, police: P.texte, couleur: C.bleu, align: "center" });
    },
    tourner(e, s) {
      const Lc = M.lecteur;
      if (!e.edition) { e.sel = M.borner(e.sel + s, 0, 5); return; }
      if (e.sel === 0) {
        const n = Lc.egaliseurs, i = n.indexOf(M.reglages.egaliseur);
        M.reglages.egaliseur = n[(i + s + n.length) % n.length];
      } else {
        // Toucher une bande fait passer en « Perso », à partir des réglages actuels.
        if (M.reglages.egaliseur !== "Perso") M.reglages.eqPerso = Lc.gains().slice();
        M.reglages.egaliseur = "Perso";
        M.reglages.eqPerso[e.sel - 1] = M.borner(M.reglages.eqPerso[e.sel - 1] + s, -12, 12);
      }
      Lc.appliquerEq();
      M.sauverReglages();
    },
    cliquer(e) { e.edition = !e.edition; },
    retour(e) { if (e.edition) { e.edition = false; return; } M.retour(); },
  };

  // =====================================================================
  // STATISTIQUES D'ÉCOUTE : le total, par artiste et par album.
  // =====================================================================
  E.statistiques = {
    entrer(e) { e.sel = 1; e.confirmer = 0; },
    lignes() {
      const S = M.stats;
      const trier = (o) => Object.entries(o).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
      const art = trier(S.artistes), alb = trier(S.albums);
      const max = (l) => (l.length ? l[0][1] : 1);
      const L = [{ entete: true, texte: "Artistes" }];
      if (!art.length) L.push({ texte: "Rien encore", detail: "" });
      art.forEach(([n, v]) => L.push({ texte: n, detail: dureeCourte(v), barre: v / max(art) }));
      L.push({ entete: true, texte: "Albums" });
      if (!alb.length) L.push({ texte: "Rien encore", detail: "" });
      alb.forEach(([n, v]) => { const [titre, artiste] = n.split("\u0000"); L.push({ texte: titre + " · " + artiste, detail: dureeCourte(v), barre: v / max(alb) }); });
      L.push({ entete: true, texte: "" });
      L.push({ texte: "Remettre à zéro", icone: (x, px, py, c) => { x.strokeStyle = c; x.lineWidth = 1; x.beginPath(); x.arc(px + 4.5, py + 4.5, 3.5, 0.6, 5.6); x.stroke(); } });
      return L;
    },
    dessiner(x, e, t, dt) {
      fond(x);
      M.entete(x, "Écoute", t);
      // Le total, en gros.
      M.ecrire(x, dureeCourte(M.stats.total), 4, 42, { taille: 20, police: P.horloge });
      M.ecrire(x, "écoutées en tout", 4, 51, { taille: 7, police: P.texte, couleur: C.bleu });
      const lignes = this.lignes();
      if (e.confirmer > M.maintenant) lignes[lignes.length - 1].texte = "Appuie encore pour effacer";
      L.dessiner(x, e, lignes, t, dt, { haut: 56, h: 18 });
    },
    tourner(e, s) {
      const l = this.lignes();
      let i = e.sel;
      do i += s; while (i > 0 && i < l.length - 1 && l[i].entete);
      e.sel = M.borner(i, 1, l.length - 1);
      if (l[e.sel].entete) e.sel -= s;
    },
    cliquer(e) {
      const l = this.lignes();
      if (e.sel !== l.length - 1) return;
      if (e.confirmer > M.maintenant) { M.effacerStats(); e.confirmer = 0; e.sel = 1; M.bulle("Statistiques effacées"); }
      else e.confirmer = M.maintenant + 3;
    },
  };
})();
