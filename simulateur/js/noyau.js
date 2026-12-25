// Noyau du simulateur : l'écran 128 × 160, les couleurs, le texte et la navigation entre les écrans.
// Tout est dessiné à la taille réelle de l'écran (ST7735), puis agrandi pixel par pixel dans la page.
"use strict";
const M = (window.M = {});

M.L = 128;
M.H = 160;
// Les trois seules couleurs de l'écran.
M.C = { noir: "#000000", rouge: "#801616", bleu: "#161680" };
M.RGB = { rouge: [0x80, 0x16, 0x16], bleu: [0x16, 0x16, 0x80] };
M.P = { horloge: "TitreNoir", titre: "TitreGras", texte: "Texte", demi: "TexteDemi" };

// Le tampon où chaque écran dessine. Il est ensuite copié sur l'écran visible (transitions, veille, RGB565).
M.tampon = document.createElement("canvas");
M.tampon.width = M.L;
M.tampon.height = M.H;
M.x = M.tampon.getContext("2d");

M.reglages = {
  luminosite: 8, // 1 à 10
  volumeMax: 100, // en %
  aleatoire: false,
  repeter: "non", // non, album, une
  egaliseur: "Plat",
  veille: 60, // secondes, 0 = jamais
  animations: "vives", // vives ou calmes
  format24: true,
};
try { Object.assign(M.reglages, JSON.parse(localStorage.getItem("mp3pp-reglages") || "{}")); } catch (e) {}
M.sauverReglages = () => { try { localStorage.setItem("mp3pp-reglages", JSON.stringify(M.reglages)); } catch (e) {} };
M.calme = () => M.reglages.animations === "calmes";

// ---------- outils ----------
M.borner = (v, a, b) => Math.max(a, Math.min(b, v));
M.lisser = (v, cible, vitesse, dt) => cible + (v - cible) * Math.exp(-vitesse * dt);
M.sortie = (p) => 1 - Math.pow(1 - M.borner(p, 0, 1), 3);
M.temps = (s) => {
  if (!isFinite(s) || s < 0) return "--:--";
  s = Math.floor(s);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
M.pluriel = (n, mot) => n + " " + mot + (n > 1 ? "s" : "");

// ---------- texte ----------
M.police = (taille, famille) => `${taille}px "${famille}"`;
M.largeur = (x, txt, taille, famille) => { x.font = M.police(taille, famille); return x.measureText(txt).width; };

/** Écrit du texte. o : { taille, police, couleur, align, contour (halo noir), espace } */
M.ecrire = (x, txt, px, py, o = {}) => {
  x.font = M.police(o.taille || 9, o.police || M.P.demi);
  x.textAlign = o.align || "left";
  x.textBaseline = "alphabetic";
  x.letterSpacing = (o.espace || 0) + "px";
  if (o.contour) {
    x.lineJoin = "round";
    x.strokeStyle = M.C.noir;
    x.lineWidth = o.contour;
    x.strokeText(txt, px, py);
  }
  x.fillStyle = o.couleur || M.C.rouge;
  x.fillText(txt, px, py);
  x.letterSpacing = "0px";
};

/** Texte qui défile s'il est trop long pour la largeur l. */
M.defilant = (x, txt, px, py, l, o, t) => {
  const w = M.largeur(x, txt, o.taille || 9, o.police || M.P.demi);
  x.save();
  x.beginPath();
  x.rect(px, py - (o.taille || 9) - 3, l, (o.taille || 9) + 7);
  x.clip();
  let dx = 0;
  if (w > l && !M.calme()) {
    const ecart = 24, cycle = (w + ecart) / 18; // 18 px par seconde
    const pause = 1.4, tt = (t % (cycle + pause)) - pause;
    dx = tt > 0 ? -tt * 18 : 0;
    M.ecrire(x, txt, px + dx, py, { ...o, align: "left" });
    M.ecrire(x, txt, px + dx + w + ecart, py, { ...o, align: "left" });
  } else {
    let ax = px;
    if (o.align === "center") ax = px + l / 2;
    if (o.align === "right") ax = px + l;
    M.ecrire(x, w > l ? txt : txt, ax, py, o);
  }
  x.restore();
  return w;
};

/** L'encadré rouge des titres du site : fond rouge, texte noir. */
M.encadre = (x, txt, px, py, o = {}) => {
  const taille = o.taille || 10, police = o.police || M.P.titre;
  const lmax = o.lmax || 120, marge = 3;
  const w = Math.min(lmax, Math.ceil(M.largeur(x, txt, taille, police)) + marge * 2);
  let gx = px;
  if (o.align === "center") gx = Math.round(px - w / 2);
  x.fillStyle = o.fond || M.C.rouge;
  x.fillRect(gx, py - taille + 1, w, taille + 3);
  M.defilant(x, txt, gx + marge, py, w - marge * 2, { taille, police, couleur: o.couleur || M.C.noir }, o.t || 0);
  return w;
};

// ---------- batterie et état ----------
M.batterie = { niveau: 0.87, charge: false };

M.dessinerBatterie = (x, droite, haut, t) => {
  const b = M.batterie, n = Math.round(b.niveau * 100);
  const bas = n <= 15 && !b.charge;
  if (bas && Math.floor(t * 2) % 2 === 0) return; // clignote quand elle est presque vide
  const w = 13, h = 7, gx = droite - w - 2;
  x.strokeStyle = M.C.rouge;
  x.lineWidth = 1;
  x.strokeRect(gx + 0.5, haut + 0.5, w, h);
  x.fillStyle = M.C.rouge;
  x.fillRect(gx + w + 1, haut + 2, 2, h - 3); // la borne
  const plein = Math.round((w - 2) * b.niveau);
  x.fillRect(gx + 2, haut + 2, plein, h - 3);
  if (b.charge) { // éclair noir
    x.fillStyle = M.C.noir;
    x.beginPath();
    x.moveTo(gx + 8, haut + 1); x.lineTo(gx + 4.5, haut + 4.2); x.lineTo(gx + 6.8, haut + 4.2);
    x.lineTo(gx + 5.5, haut + 7); x.lineTo(gx + 9.5, haut + 3.5); x.lineTo(gx + 7.2, haut + 3.5);
    x.closePath(); x.fill();
  }
  M.ecrire(x, n + "%", gx - 2, haut + 7, { taille: 8, police: M.P.demi, align: "right", contour: 2 });
};

/** Petites barres bleues qui bougent quand la musique joue. */
M.egaliseurMini = (x, px, py, t) => {
  const joue = M.lecteur && M.lecteur.joue;
  x.fillStyle = M.C.bleu;
  for (let i = 0; i < 3; i++) {
    const h = joue && !M.calme() ? 2 + Math.round(3 * (0.5 + 0.5 * Math.sin(t * (7 + i * 2.3) + i * 1.7))) : 2;
    x.fillRect(px + i * 3, py - h, 2, h);
  }
};

M.heure = () => {
  const d = new Date();
  let h = d.getHours();
  if (!M.reglages.format24) h = h % 12 || 12;
  return [String(h).padStart(M.reglages.format24 ? 2 : 1, "0"), String(d.getMinutes()).padStart(2, "0")];
};

/** En-tête des écrans secondaires : titre à gauche, égaliseur et batterie à droite. */
M.entete = (x, titre, t) => {
  M.ecrire(x, titre, 4, 15, { taille: 15, police: M.P.horloge });
  M.egaliseurMini(x, 78, 10, t);
  M.dessinerBatterie(x, 126, 3, t);
};

// ---------- petite bulle de message ----------
M.message = { texte: "", fin: 0 };
M.bulle = (texte, duree = 1.2) => { M.message = { texte, fin: M.maintenant + duree }; };
M.dessinerBulle = (x) => {
  if (M.maintenant > M.message.fin) return;
  const a = M.borner((M.message.fin - M.maintenant) / 0.15, 0, 1);
  x.globalAlpha = a;
  const w = Math.min(120, M.largeur(x, M.message.texte, 9, M.P.demi) + 10);
  x.fillStyle = M.C.noir;
  x.fillRect(64 - w / 2 - 1, 69, w + 2, 18);
  x.fillStyle = M.C.rouge;
  x.fillRect(64 - w / 2, 70, w, 16);
  M.ecrire(x, M.message.texte, 64, 81, { taille: 9, couleur: M.C.noir, align: "center" });
  x.globalAlpha = 1;
};

// ---------- navigation ----------
M.ecrans = {};
M.pile = [];
M.courant = null;
M.transition = null; // { image, sens, debut }
M.maintenant = 0;

M.aller = (nom, params = {}, sens = 1) => {
  const e = M.ecrans[nom];
  if (!e) return;
  M.figer(sens);
  if (M.courant && sens > 0) M.pile.push(M.courant);
  M.courant = { nom, e, params, etat: {} };
  if (e.entrer) e.entrer(M.courant.etat, params);
};

M.retour = () => {
  if (!M.pile.length) return false;
  M.figer(-1);
  M.courant = M.pile.pop();
  if (M.courant.e.revenir) M.courant.e.revenir(M.courant.etat, M.courant.params);
  return true;
};

M.accueil = () => {
  if (M.courant && M.courant.nom === "accueil") return;
  M.figer(-1);
  const bas = M.pile[0] && M.pile[0].nom === "accueil" ? M.pile[0] : null;
  M.pile = [];
  if (bas) M.courant = bas;
  else { M.courant = { nom: "accueil", e: M.ecrans.accueil, params: {}, etat: {} }; M.ecrans.accueil.entrer(M.courant.etat, {}); }
};

/** Garde une copie de l'écran actuel pour la glisser pendant la transition. */
M.figer = (sens) => {
  if (!M.courant) return;
  const c = document.createElement("canvas");
  c.width = M.L; c.height = M.H;
  c.getContext("2d").drawImage(M.tampon, 0, 0);
  M.transition = { image: c, sens, debut: M.maintenant, duree: M.calme() ? 0.12 : 0.24 };
};
