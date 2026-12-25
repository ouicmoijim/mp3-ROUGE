// La boucle principale, les commandes (molette, boutons, clavier) et le panneau de simulation.
"use strict";
(() => {
  const ecran = document.getElementById("ecran");
  const x = ecran.getContext("2d", { willReadFrequently: true });
  ecran.width = M.L;
  ecran.height = M.H;

  const options = { rgb565: true, grille: false };
  const lu = new URLSearchParams(location.search);

  // ---------- veille de l'écran ----------
  let dernierGeste = 0, lumiere = 1;
  const eveiller = () => {
    const dormait = lumiere < 0.6;
    dernierGeste = M.maintenant;
    return dormait;
  };

  // ---------- commandes : un seul encodeur rotatif avec bouton-poussoir ----------
  // Tourner : naviguer (ou régler). Appui court : choisir. Appui long (0,6 s) : retour.
  // Appui très long (1,5 s) : l'accueil.
  const LONG = 0.6, TRES_LONG = 1.5;

  /** Une action de l'encodeur : tourner (+1 / -1), clic, retour, accueil. */
  M.entree = (type, sens = 1) => {
    if (eveiller()) return; // le premier geste ne fait que rallumer l'écran
    const c = M.courant;
    if (!c) return;
    const e = c.e;
    if (c.nom === "demarrage" && type !== "clic") return;
    switch (type) {
      case "tourner": e.tourner && e.tourner(c.etat, sens); break;
      case "clic": e.cliquer && e.cliquer(c.etat); break;
      case "retour": if (e.retour) e.retour(c.etat); else M.retour(); break;
      case "accueil": M.accueil(); break;
    }
  };

  const molette = document.getElementById("molette");
  const bague = document.getElementById("bague");
  const anneau = document.getElementById("anneau-appui");
  let angle = 0;
  const DENT = 18; // degrés par cran (20 crans par tour, comme un EC11)
  const montrerAngle = (a) => (bague.style.transform = `rotate(${a}deg)`);
  const cran = (s) => { angle += s * DENT; montrerAngle(angle); M.entree("tourner", s); };

  // L'appui : mesuré pendant qu'on tient, pour déclencher le retour et l'accueil sans attendre le relâchement.
  let appui = null; // { debut, niveau } niveau : 0 rien, 1 retour fait, 2 accueil fait
  const appuyer = () => {
    if (appui) return;
    appui = { debut: performance.now() / 1000, niveau: 0 };
    molette.classList.add("enfonce");
  };
  const relacher = (annule = false) => {
    if (!appui) return;
    if (!annule && appui.niveau === 0) M.entree("clic");
    appui = null;
    molette.classList.remove("enfonce");
    anneau.style.setProperty("--p", 0);
  };
  const suivreAppui = () => {
    if (!appui) return;
    const d = performance.now() / 1000 - appui.debut;
    if (appui.niveau === 0 && d >= LONG) { appui.niveau = 1; M.entree("retour"); }
    if (appui.niveau === 1 && d >= TRES_LONG) { appui.niveau = 2; M.entree("accueil"); }
    anneau.style.setProperty("--p", Math.min(1, d / TRES_LONG));
    anneau.dataset.niveau = appui.niveau;
  };

  // Souris ou doigt : un appui sans bouger = le bouton ; glisser en rond = tourner.
  let geste = null;
  molette.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    const r = molette.getBoundingClientRect();
    geste = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, x: ev.clientX, y: ev.clientY, a: null, reste: 0, tourne: false };
    geste.a = Math.atan2(ev.clientY - geste.cy, ev.clientX - geste.cx);
    molette.setPointerCapture(ev.pointerId);
    appuyer();
  });
  molette.addEventListener("pointermove", (ev) => {
    if (!geste) return;
    if (!geste.tourne && Math.hypot(ev.clientX - geste.x, ev.clientY - geste.y) > 7) {
      geste.tourne = true;
      if (appui && appui.niveau === 0) relacher(true); // on tourne : ce n'est pas un appui
      molette.classList.add("tient");
    }
    if (!geste.tourne) return;
    const a = Math.atan2(ev.clientY - geste.cy, ev.clientX - geste.cx);
    let d = ((a - geste.a) * 180) / Math.PI;
    if (d > 180) d -= 360; if (d < -180) d += 360;
    geste.a = a;
    geste.reste += d;
    montrerAngle(angle + geste.reste);
    while (Math.abs(geste.reste) >= DENT) {
      const s = Math.sign(geste.reste);
      geste.reste -= s * DENT; angle += s * DENT;
      M.entree("tourner", s);
    }
  });
  const finGeste = (annule) => {
    if (!geste) return;
    const tournait = geste.tourne;
    geste = null;
    montrerAngle(angle);
    molette.classList.remove("tient");
    relacher(annule || tournait);
  };
  molette.addEventListener("pointerup", () => finGeste(false));
  molette.addEventListener("pointercancel", () => finGeste(true));

  let rouletteReste = 0;
  const roulette = (ev) => {
    ev.preventDefault();
    rouletteReste += ev.deltaMode ? ev.deltaY * 40 : ev.deltaY;
    while (Math.abs(rouletteReste) >= 40) { const s = Math.sign(rouletteReste); rouletteReste -= s * 40; cran(s); }
  };
  molette.addEventListener("wheel", roulette, { passive: false });
  ecran.addEventListener("wheel", roulette, { passive: false });

  // Clavier : flèches = tourner ; Entrée ou Espace = le bouton (on peut le tenir) ; Échap = appui long ; H = très long.
  addEventListener("keydown", (ev) => {
    if (ev.target.closest("input, select, textarea")) return;
    const k = ev.key;
    if (k === "Enter" || k === " ") { if (ev.target.closest("button, label")) return; ev.preventDefault(); if (!ev.repeat) appuyer(); return; }
    const tour = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[k];
    if (tour) { ev.preventDefault(); cran(tour); return; }
    if (k === "Escape" || k === "Backspace") { ev.preventDefault(); if (!ev.repeat) M.entree("retour"); return; }
    if (k === "h" || k === "H") M.entree("accueil");
  });
  addEventListener("keyup", (ev) => { if (ev.key === "Enter" || ev.key === " ") relacher(false); });

  // ---------- panneau de simulation ----------
  const $ = (id) => document.getElementById(id);
  const niveau = $("niveau-batterie");
  niveau.value = Math.round(M.batterie.niveau * 100);
  niveau.addEventListener("input", () => { M.batterie.niveau = niveau.value / 100; $("niveau-texte").textContent = niveau.value + " %"; });
  $("niveau-texte").textContent = niveau.value + " %";
  $("en-charge").addEventListener("change", (ev) => (M.batterie.charge = ev.target.checked));
  $("rgb565").checked = options.rgb565;
  $("rgb565").addEventListener("change", (ev) => (options.rgb565 = ev.target.checked));
  $("grille").addEventListener("change", (ev) => { options.grille = ev.target.checked; document.body.classList.toggle("avec-grille", options.grille); });
  $("redemarrer").addEventListener("click", () => { M.pile = []; M.courant = { nom: "demarrage", e: M.ecrans.demarrage, params: {}, etat: {} }; M.ecrans.demarrage.entrer(M.courant.etat); M.transition = null; dernierGeste = M.maintenant; });
  $("capture").addEventListener("click", () => {
    const c = document.createElement("canvas"), k = 4;
    c.width = M.L * k; c.height = M.H * k;
    const cx = c.getContext("2d"); cx.imageSmoothingEnabled = false; cx.drawImage(ecran, 0, 0, c.width, c.height);
    const a = document.createElement("a"); a.download = "mp3-ROUGE-" + (M.courant ? M.courant.nom : "ecran") + ".png"; a.href = c.toDataURL(); a.click();
  });

  // Taille de l'écran : « Auto » prend le plus grand agrandissement entier qui tient dans la fenêtre.
  let zoomChoisi = "auto";
  const zoomAuto = () => {
    const large = innerWidth > 1100;
    const parH = Math.floor((innerHeight - 70) / M.H);
    const parL = Math.floor((innerWidth - (large ? 430 : 0) - 250) / M.L);
    return M.borner(Math.min(parH, parL), 2, 8);
  };
  const zoomer = (k) => {
    zoomChoisi = k;
    document.documentElement.style.setProperty("--zoom", k === "auto" ? zoomAuto() : k);
    document.querySelectorAll("[data-zoom]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zoom === String(k))));
  };
  document.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => zoomer(b.dataset.zoom === "auto" ? "auto" : +b.dataset.zoom)));
  addEventListener("resize", () => zoomChoisi === "auto" && zoomer("auto"));
  zoomer("auto");

  // Charger un vrai dossier de musique
  const etatMusique = $("etat-musique");
  const charger = async (fichiers) => {
    etatMusique.textContent = "Lecture des étiquettes…";
    const n = await M.biblio.charger(fichiers, (i, total) => (etatMusique.textContent = `Lecture des étiquettes… ${i} / ${total}`));
    if (!n) { etatMusique.textContent = "Aucun fichier audio trouvé dans ce dossier."; return; }
    M.lecteur.arreter();
    M.lecteur.file = M.biblio.albums[0].pistes; M.lecteur.ordre = [...M.lecteur.file.keys()]; M.lecteur.i = 0; M.lecteur.piste = M.lecteur.file[0]; M.lecteur.position = 0;
    etatMusique.textContent = `${M.pluriel(n, "fichier")}, ${M.pluriel(M.biblio.albums.length, "album")}, ${M.pluriel(M.biblio.artistes.length, "artiste")}. Tout reste sur ton ordi.`;
    M.accueil();
    if (M.courant) M.ecrans.accueil.entrer(M.courant.etat);
  };
  $("dossier-musique").addEventListener("change", (ev) => ev.target.files.length && charger(ev.target.files));
  $("fichiers-musique").addEventListener("change", (ev) => ev.target.files.length && charger(ev.target.files));
  $("exemple").addEventListener("click", () => {
    M.lecteur.arreter(); M.biblio.chargerExemple(); M.lecteur.restaurer(); M.accueil();
    if (M.courant) M.ecrans.accueil.entrer(M.courant.etat);
    etatMusique.textContent = "Bibliothèque d'exemple (muette).";
  });

  // ---------- conversion en RGB565, comme sur le vrai écran ----------
  const R5 = new Uint8Array(256), G6 = new Uint8Array(256);
  for (let v = 0; v < 256; v++) { const r = v >> 3, g = v >> 2; R5[v] = (r << 3) | (r >> 2); G6[v] = (g << 2) | (g >> 4); }
  const en565 = () => {
    const im = x.getImageData(0, 0, M.L, M.H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = R5[d[i]]; d[i + 1] = G6[d[i + 1]]; d[i + 2] = R5[d[i + 2]]; }
    x.putImageData(im, 0, 0);
  };

  // ---------- batterie qui se vide (ou se recharge) doucement ----------
  const batterie = (dt) => {
    const b = M.batterie;
    if (b.charge) b.niveau = Math.min(1, b.niveau + dt / 240);
    else b.niveau = Math.max(0, b.niveau - dt / (M.lecteur.joue ? 3600 : 7200));
    if (Math.abs(niveau.value - b.niveau * 100) >= 1) { niveau.value = Math.round(b.niveau * 100); $("niveau-texte").textContent = niveau.value + " %"; }
  };

  // ---------- boucle ----------
  let avant = performance.now(), cadres = 0, chrono = 0;
  const fps = $("fps");
  const image = (maintenant) => {
    const dt = Math.min(0.1, (maintenant - avant) / 1000);
    avant = maintenant;
    M.maintenant = maintenant / 1000;
    const t = M.maintenant;
    M.lecteur.avancer(dt);
    batterie(dt);
    suivreAppui();
    const c = M.courant;
    M.x.setTransform(1, 0, 0, 1, 0, 0);
    M.x.globalAlpha = 1;
    c.e.dessiner(M.x, c.etat, t, dt);
    M.dessinerBulle(M.x);

    // Composition : transition qui glisse, ou fondu au sortir du démarrage.
    x.fillStyle = "#000"; x.fillRect(0, 0, M.L, M.H);
    const tr = M.transition;
    if (tr && t - tr.debut < tr.duree) {
      const p = M.sortie((t - tr.debut) / tr.duree);
      if (tr.fondu) { x.globalAlpha = p; x.drawImage(M.tampon, 0, 0); x.globalAlpha = 1; }
      else {
        const dx = Math.round(p * M.L) * tr.sens;
        x.drawImage(tr.image, -dx, 0);
        x.drawImage(M.tampon, tr.sens * M.L - dx, 0);
      }
    } else { M.transition = null; x.drawImage(M.tampon, 0, 0); }
    // Rétroéclairage : luminosité, puis veille (atténué, puis éteint).
    const veille = M.reglages.veille;
    const inactif = t - dernierGeste;
    let cible = 1;
    if (veille && M.courant.nom !== "demarrage") { if (inactif > veille + 10) cible = 0; else if (inactif > veille) cible = 0.25; }
    lumiere = M.lisser(lumiere, cible, cible > lumiere ? 30 : 4, dt);
    const eclat = (0.25 + (0.75 * M.reglages.luminosite) / 10) * lumiere;
    if (eclat < 0.995) { x.fillStyle = `rgba(0,0,0,${1 - eclat})`; x.fillRect(0, 0, M.L, M.H); }
    if (options.rgb565) en565();
    $("veille-texte").textContent = lumiere < 0.05 ? "Écran éteint (veille) : appuie sur un bouton." : lumiere < 0.6 ? "Écran atténué (veille)." : "";

    cadres++; chrono += dt;
    if (chrono > 0.5) { fps.textContent = Math.round(cadres / chrono) + " images/s · écran : " + M.courant.nom; cadres = 0; chrono = 0; }
    requestAnimationFrame(image);
  };

  // ---------- départ ----------
  const depart = async () => {
    await Promise.all(Object.values(M.P).map((f) => document.fonts.load(`12px "${f}"`)));
    M.lecteur.restaurer();
    M.maintenant = performance.now() / 1000;
    dernierGeste = M.maintenant;
    const vers = lu.get("ecran");
    if (vers && M.ecrans[vers] && vers !== "demarrage") {
      M.courant = { nom: "accueil", e: M.ecrans.accueil, params: {}, etat: {} };
      M.ecrans.accueil.entrer(M.courant.etat);
      if (vers !== "accueil") { M.aller(vers, vers === "album" ? { album: M.biblio.albums[0] } : vers === "groupe" ? { titre: M.biblio.dossiers[0].nom, albums: M.biblio.dossiers[0].albums, artiste: true } : {}); M.transition = null; }
    } else {
      M.courant = { nom: "demarrage", e: M.ecrans.demarrage, params: {}, etat: {} };
      M.ecrans.demarrage.entrer(M.courant.etat);
    }
    document.body.classList.add("pret");
    requestAnimationFrame(image);
  };
  depart();
})();
