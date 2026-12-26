// La bibliothèque : dossiers → albums → pistes, et les artistes.
// Au départ, une bibliothèque d'exemple (noms inventés, muette). On peut charger un vrai dossier de MP3 :
// les étiquettes ID3 donnent le titre, l'artiste, l'album et la pochette, comme le firmware le fera sur la carte SD.
"use strict";
(() => {
  const B = (M.biblio = { albums: [], dossiers: [], artistes: [], pistes: [], estExemple: true });

  // ---------- pochettes d'exemple, dessinées en 64 × 64 (la taille gardée en mémoire sur l'ESP32) ----------
  const motifs = {
    anneaux(x, a, b) { x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.strokeStyle = b; x.lineWidth = 3; for (let r = 4; r < 46; r += 7) { x.beginPath(); x.arc(42, 22, r, 0, 7); x.stroke(); } },
    spirale(x, a, b) { x.fillStyle = "#000"; x.fillRect(0, 0, 64, 64); x.strokeStyle = a; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 400; i++) { const t = i / 30, r = t * 3.2; x.lineTo(32 + Math.cos(t) * r, 32 + Math.sin(t) * r); } x.stroke(); x.fillStyle = b; x.fillRect(0, 54, 64, 10); },
    rayures(x, a, b) { x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.fillStyle = b; for (let i = -64; i < 64; i += 10) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 5, 64); x.lineTo(i + 69, 0); x.lineTo(i + 64, 0); x.fill(); } },
    soleil(x, a, b) { x.fillStyle = b; x.fillRect(0, 0, 64, 64); x.fillStyle = a; x.beginPath(); x.arc(32, 40, 20, Math.PI, 0); x.fill(); for (let y = 42; y < 64; y += 5) x.fillRect(0, y, 64, 2); },
    grille(x, a, b) { x.fillStyle = "#000"; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 3 ? a : b; x.beginPath(); x.arc(7 + i * 10, 7 + j * 10, 3.2, 0, 7); x.fill(); } },
    chat(x, a, b) { x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.strokeStyle = "#000"; x.lineWidth = 3; x.lineCap = "round"; for (const cx of [21, 43]) { x.beginPath(); for (let i = 0; i < 60; i++) { const t = i / 6, r = t * 0.9; x.lineTo(cx + Math.cos(t) * r, 30 + Math.sin(t) * r); } x.stroke(); } x.beginPath(); x.moveTo(26, 44); x.quadraticCurveTo(29, 50, 32, 44); x.quadraticCurveTo(35, 50, 38, 44); x.stroke(); x.fillStyle = b; x.fillRect(0, 58, 64, 6); },
    vagues(x, a, b) { x.fillStyle = b; x.fillRect(0, 0, 64, 64); x.strokeStyle = a; x.lineWidth = 3; for (let y = 8; y < 64; y += 9) { x.beginPath(); for (let i = 0; i <= 64; i += 2) x.lineTo(i, y + Math.sin(i / 6 + y) * 3); x.stroke(); } },
    cube(x, a, b) { x.fillStyle = "#000"; x.fillRect(0, 0, 64, 64); x.strokeStyle = a; x.lineWidth = 2.5; x.strokeRect(14, 22, 28, 28); x.strokeRect(24, 12, 28, 28); x.beginPath(); for (const [u, v] of [[14, 22], [42, 22], [14, 50], [42, 50]]) { x.moveTo(u, v); x.lineTo(u + 10, v - 10); } x.stroke(); x.strokeStyle = b; x.strokeRect(5, 5, 54, 54); },
    batterie(x, a, b) { x.fillStyle = "#000"; x.fillRect(0, 0, 64, 64); x.strokeStyle = a; x.lineWidth = 3; x.strokeRect(12, 22, 36, 20); x.fillStyle = a; x.fillRect(49, 28, 4, 8); x.fillStyle = b; x.fillRect(16, 26, 8, 12); },
  };
  const pochette = (motif, a, b) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    motifs[motif](c.getContext("2d"), a, b);
    return c;
  };

  const R = M.C.rouge, BL = M.C.bleu;
  const EXEMPLE = [
    ["Rock", "Les Spirales", "Vertige", 2023, "spirale", R, BL, ["Tourne encore", "Le centre", "Mal de mer", "Hypnose douce", "Fin de bande"]],
    ["Rock", "Les Spirales", "Hypnose", 2025, "anneaux", BL, R, ["Ouverture", "Cercles", "Regarde-moi", "Les yeux", "Noyau", "Écho rouge"]],
    ["Chill", "Monsieur Le Chat", "Ronrons", 2026, "chat", R, BL, ["Coucou chaton", "Sieste au soleil", "Croquettes", "Moustaches", "Ronron final"]],
    ["Électro", "Néon Bleu", "Fréquences", 2024, "grille", BL, R, ["440 Hz", "Signal faible", "Bande passante", "Modulation", "Bruit blanc", "Retour"]],
    ["Électro", "Cube Rouge", "Arêtes", 2025, "cube", R, BL, ["Douze arêtes", "Fil de fer", "Flotter", "Perspective", "Point de fuite"]],
    ["Chill", "Brume", "Lac gelé", 2021, "vagues", R, "#000000", ["Matin", "Glace mince", "Patins", "Chalet", "Nuit longue"]],
    ["Trajets", "Ligne 2", "Terminus", 2024, "rayures", "#000000", R, ["Prochaine station", "Heure de pointe", "Correspondance", "Terminus"]],
    ["Rock", "La Veille", "Batterie faible", 2023, "batterie", R, BL, ["15 %", "Branche-moi", "En charge", "Pleine"]],
    ["Trajets", "Néon Bleu", "Signal", 2022, "soleil", R, BL, ["Départ", "Autoroute", "Tunnel", "Arrivée"]],
  ];

  // Durées pseudo-aléatoires mais fixes (même graine à chaque fois).
  let graine = 7;
  const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);

  // ---------- paroles ----------
  /** Lit des paroles : un fichier .lrc ([mm:ss.xx] devant chaque ligne) donne des paroles synchronisées ;
   *  sinon, c'est du texte simple. Rend { sync, lignes: [{ t, texte }] } ou null. */
  B.lireParoles = (texte) => {
    texte = (texte || "").replace(/\u0000/g, "").replace(/^\ufeff/, "");
    if (!texte.trim()) return null;
    const lignes = [];
    let sync = false;
    for (const brute of texte.replace(/\r/g, "").split("\n")) {
      const temps = [...brute.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
      const reste = brute.replace(/\[[^\]]*\]/g, "").trim();
      if (temps.length) {
        sync = true;
        for (const m of temps) lignes.push({ t: +m[1] * 60 + parseFloat(m[2].replace(":", ".")), texte: reste });
      } else if (!/^\[[a-z]+:.*\]$/i.test(brute.trim())) lignes.push({ t: NaN, texte: reste });
    }
    if (sync) return { sync, lignes: lignes.filter((l) => isFinite(l.t)).sort((a, b) => a.t - b.t) };
    while (lignes.length && !lignes[0].texte) lignes.shift();
    return lignes.length ? { sync: false, lignes } : null;
  };

  // Paroles inventées pour deux chansons d'exemple, réparties sur la durée de la chanson.
  const PAROLES = {
    "Coucou chaton": ["Coucou chaton, t'es réveillé ?", "Le soleil tape sur le plancher", "Tes yeux qui tournent, tournent encore", "Une spirale, un peu d'or", "", "Coucou chaton, viens ici", "On fait la sieste, on fait la nuit", "Tes moustaches sur l'oreiller", "Coucou chaton, t'es réveillé ?"],
    "Douze arêtes": ["Douze arêtes et pas de face", "Je flotte au centre de l'espace", "Fil de fer rouge, contour bleu", "Je tourne un peu, je tourne un peu", "", "Huit coins, six côtés vides", "Dans le noir, je reste lucide", "Douze arêtes et pas de face", "Je flotte, je flotte, je passe"],
  };
  const parolesExemple = (piste) => {
    const vers = PAROLES[piste.titre];
    if (!vers) return null;
    const debut = 6, pas = (piste.duree - debut - 12) / vers.length;
    return { sync: true, lignes: vers.map((texte, i) => ({ t: debut + i * pas, texte })) };
  };

  B.chargerExemple = () => {
    graine = 7;
    const albums = EXEMPLE.map(([dossier, artiste, titre, annee, motif, a, b, pistes]) => {
      const al = { titre, artiste, annee, dossier, pochette: pochette(motif, a, b), pistes: [] };
      al.pistes = pistes.map((t, i) => ({ titre: t, artiste, album: al, no: i + 1, duree: Math.round(140 + hasard() * 160) }));
      al.pistes.forEach((p) => (p.paroles = parolesExemple(p)));
      return al;
    });
    B.remplir(albums, true);
  };

  B.remplir = (albums, exemple) => {
    B.estExemple = exemple;
    albums.sort((a, b) => a.dossier.localeCompare(b.dossier, "fr") || a.artiste.localeCompare(b.artiste, "fr") || (a.annee || 0) - (b.annee || 0) || a.titre.localeCompare(b.titre, "fr"));
    B.albums = albums;
    const par = (cle) => {
      const m = new Map();
      for (const al of albums) { if (!m.has(al[cle])) m.set(al[cle], []); m.get(al[cle]).push(al); }
      return [...m].map(([nom, albums]) => ({ nom, albums })).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    };
    B.dossiers = par("dossier");
    B.artistes = par("artiste");
    B.pistes = albums.flatMap((a) => a.pistes);
  };

  // ---------- lecture des étiquettes ID3 ----------
  const decodeur = (enc) => new TextDecoder(enc === 0 ? "latin1" : enc === 1 ? "utf-16" : enc === 2 ? "utf-16be" : "utf-8");
  const texte = (o, enc) => decodeur(enc).decode(o).replace(/\0[\s\S]*$/, "").trim();
  const synchro = (o, i) => (o[i] << 21) | (o[i + 1] << 14) | (o[i + 2] << 7) | o[i + 3];

  async function lireId3(fichier) {
    const tete = new Uint8Array(await fichier.slice(0, 10).arrayBuffer());
    const tags = {};
    if (tete[0] !== 0x49 || tete[1] !== 0x44 || tete[2] !== 0x33) return tags; // « ID3 »
    const version = tete[3], taille = synchro(tete, 6);
    const o = new Uint8Array(await fichier.slice(10, 10 + taille).arrayBuffer());
    let i = 0;
    if (tete[5] & 0x40 && version >= 3) i += version === 4 ? synchro(o, 0) : ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) + 4;
    const v2 = version === 2, lgId = v2 ? 3 : 4, lgTete = v2 ? 6 : 10;
    const noms = v2 ? { TT2: "titre", TP1: "artiste", TAL: "album", TRK: "no", TYE: "annee", PIC: "image", ULT: "paroles" } : { TIT2: "titre", TPE1: "artiste", TPE2: "artisteAlbum", TALB: "album", TRCK: "no", TYER: "annee", TDRC: "annee", APIC: "image", USLT: "paroles" };
    while (i + lgTete < o.length) {
      const id = String.fromCharCode(...o.subarray(i, i + lgId));
      if (!/^[A-Z0-9]+$/.test(id)) break;
      const t = v2 ? (o[i + 3] << 16) | (o[i + 4] << 8) | o[i + 5] : version === 4 ? synchro(o, i + 4) : ((o[i + 4] << 24) | (o[i + 5] << 16) | (o[i + 6] << 8) | o[i + 7]) >>> 0;
      const d = o.subarray(i + lgTete, i + lgTete + t);
      const cle = noms[id];
      if (cle === "image" && !tags.image) {
        const enc = d[0];
        let j = 1, mime = "image/jpeg";
        if (v2) { j = 4; } else { const f = d.indexOf(0, 1); mime = texte(d.subarray(1, f), 0) || mime; j = f + 1; }
        j += 1; // type d'image
        // description, terminée par 0 (ou 00 en UTF-16)
        if (enc === 1 || enc === 2) { while (j + 1 < d.length && (d[j] || d[j + 1])) j += 2; j += 2; } else { while (j < d.length && d[j]) j++; j++; }
        if (mime.indexOf("/") < 0) mime = "image/" + mime.toLowerCase().replace("jpg", "jpeg");
        tags.image = new Blob([d.subarray(j)], { type: mime });
      } else if (id === "TXXX" && !tags.paroles) {
        // Certains logiciels rangent les paroles dans TXXX:LYRICS (ou UNSYNCEDLYRICS)
        const enc = d[0]; let j = 1;
        if (enc === 1 || enc === 2) { while (j + 1 < d.length && (d[j] || d[j + 1])) j += 2; } else { while (j < d.length && d[j]) j++; }
        const desc = texte(d.subarray(1, j), enc).toUpperCase();
        j += enc === 1 || enc === 2 ? 2 : 1;
        if (/^(UNSYNCED)?LYRICS$|^USLT$/.test(desc)) tags.paroles = decodeur(enc).decode(d.subarray(j));
      } else if (cle === "paroles" && !tags.paroles) {
        // langue (3 octets), description terminée par 0, puis le texte
        const enc = d[0]; let j = 4;
        if (enc === 1 || enc === 2) { while (j + 1 < d.length && (d[j] || d[j + 1])) j += 2; j += 2; } else { while (j < d.length && d[j]) j++; j++; }
        tags.paroles = decodeur(enc).decode(d.subarray(j));
      } else if (cle && !tags[cle]) tags[cle] = texte(d.subarray(1), d[0]);
      i += lgTete + t;
    }
    return tags;
  }

  /** Réduit la pochette à 64 × 64, comme elle sera gardée en mémoire sur l'ESP32. */
  async function reduire(blob) {
    try {
      const im = await createImageBitmap(blob);
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      const k = Math.min(im.width, im.height);
      x.imageSmoothingQuality = "high";
      x.drawImage(im, (im.width - k) / 2, (im.height - k) / 2, k, k, 0, 0, 64, 64);
      return c;
    } catch (e) { return null; }
  }

  const pochetteVide = (nom) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = M.C.rouge; x.lineWidth = 3;
    let h = 0; for (const ch of nom) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const n = 3 + (h % 4);
    for (let r = 6; r < 40; r += 34 / n) { x.beginPath(); x.arc(32, 32, r, 0, 7); x.stroke(); }
    x.fillStyle = M.C.bleu; x.beginPath(); x.arc(32, 32, 4, 0, 7); x.fill();
    return c;
  };

  /** Charge une liste de fichiers (choisis avec un sélecteur de dossier). avancer(n, total) montre le progrès. */
  B.charger = async (fichiers, avancer) => {
    fichiers = [...fichiers];
    const sansExt = (f) => (f.webkitRelativePath || f.name).replace(/\.[^./]+$/, "").toLowerCase();
    const fichiersParoles = new Map(fichiers.filter((f) => /\.(lrc|txt)$/i.test(f.name)).map((f) => [sansExt(f), f]));
    fichiers = fichiers.filter((f) => /\.(mp3|m4a|ogg|opus|flac|wav)$/i.test(f.name));
    if (!fichiers.length) return 0;
    const albums = new Map();
    let n = 0;
    for (const f of fichiers) {
      const chemin = (f.webkitRelativePath || f.name).split("/");
      const segs = chemin.slice(1, -1); // sans la racine choisie ni le nom du fichier
      const dossier = segs.length >= 2 ? segs[0] : segs.length === 1 ? chemin[0] : "Musique";
      let tags = {};
      try { tags = await lireId3(f); } catch (e) {}
      const nomAlbum = tags.album || segs[segs.length - 1] || "Sans album";
      const artisteAlbum = tags.artisteAlbum || tags.artiste || "Artiste inconnu";
      const cle = dossier + "\u0000" + nomAlbum;
      if (!albums.has(cle)) albums.set(cle, { titre: nomAlbum, artiste: artisteAlbum, annee: parseInt(tags.annee) || 0, dossier, pochette: null, image: null, pistes: [] });
      const al = albums.get(cle);
      if (!al.image && tags.image) al.image = tags.image;
      let paroles = null;
      const fp = fichiersParoles.get(sansExt(f));
      if (fp) { try { paroles = B.lireParoles(await fp.text()); } catch (e) {} }
      if (!paroles && tags.paroles) paroles = B.lireParoles(tags.paroles);
      al.pistes.push({ titre: tags.titre || f.name.replace(/\.[^.]+$/, "").replace(/^\d+[\s._-]*/, ""), artiste: tags.artiste || artisteAlbum, album: al, no: parseInt(tags.no) || 0, duree: NaN, fichier: f, nomFichier: f.name, paroles });
      if (++n % 5 === 0 && avancer) avancer(n, fichiers.length);
    }
    const liste = [...albums.values()];
    for (const al of liste) {
      al.pistes.sort((a, b) => a.no - b.no || a.nomFichier.localeCompare(b.nomFichier, "fr", { numeric: true }));
      al.pistes.forEach((p, i) => (p.no = p.no || i + 1));
      al.pochette = (al.image && (await reduire(al.image))) || pochetteVide(al.titre);
      delete al.image;
    }
    B.remplir(liste, false);
    mesurerDurees();
    return fichiers.length;
  };

  // Les durées se lisent en arrière-plan, deux fichiers à la fois.
  function mesurerDurees() {
    const file = B.pistes.filter((p) => p.fichier && !isFinite(p.duree));
    const lot = B.pistes;
    const suivant = () => {
      if (B.pistes !== lot) return; // une autre bibliothèque a été chargée
      const p = file.shift();
      if (!p) return;
      const a = new Audio(), url = URL.createObjectURL(p.fichier);
      a.preload = "metadata";
      const fin = () => { URL.revokeObjectURL(url); a.src = ""; suivant(); };
      a.onloadedmetadata = () => { p.duree = a.duration; fin(); };
      a.onerror = fin;
      a.src = url;
    };
    suivant(); suivant();
  }

  B.chargerExemple();
})();
