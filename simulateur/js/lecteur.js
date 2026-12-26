// La lecture : file d'attente, position, volume, aléatoire, répétition et égaliseur.
// Les pistes d'exemple avancent en silence ; les vrais fichiers jouent dans le navigateur.
"use strict";
(() => {
  const L = (M.lecteur = {
    file: [], // pistes dans l'ordre de lecture
    ordre: [], // ordre réel (mélangé si aléatoire)
    i: 0,
    joue: false,
    position: 0,
    volume: 15, // 0 à 30, comme beaucoup de modules MP3
    piste: null,
  });

  const audio = new Audio();
  audio.preload = "auto";
  let url = null, contexte = null, filtres = null;

  // Égaliseur à 5 bandes, de -12 à +12 dB. « Perso » garde les réglages faits à la main.
  L.BANDES = [
    { f: 60, nom: "60", type: "lowshelf" },
    { f: 250, nom: "250", type: "peaking" },
    { f: 1000, nom: "1k", type: "peaking" },
    { f: 4000, nom: "4k", type: "peaking" },
    { f: 12000, nom: "12k", type: "highshelf" },
  ];
  L.PRESETS = {
    Plat: [0, 0, 0, 0, 0],
    Basses: [8, 5, 0, -1, -1],
    Rock: [5, 2, -2, 3, 5],
    "Électro": [6, 3, -1, 2, 5],
    Voix: [-3, -1, 4, 3, 0],
    Acoustique: [3, 1, 1, 2, 3],
    Aigus: [-2, -1, 0, 4, 7],
    Douce: [2, 1, -1, -2, -4],
    Perso: null,
  };
  L.egaliseurs = Object.keys(L.PRESETS);
  if (!L.PRESETS.hasOwnProperty(M.reglages.egaliseur)) M.reglages.egaliseur = "Plat";
  if (!Array.isArray(M.reglages.eqPerso) || M.reglages.eqPerso.length !== 5) M.reglages.eqPerso = [0, 0, 0, 0, 0];
  L.gains = () => (M.reglages.egaliseur === "Perso" ? M.reglages.eqPerso : L.PRESETS[M.reglages.egaliseur]);

  function brancherAudio() {
    if (contexte) return;
    try {
      contexte = new AudioContext();
      const src = contexte.createMediaElementSource(audio);
      filtres = L.BANDES.map((b) => {
        const f = contexte.createBiquadFilter();
        f.type = b.type; f.frequency.value = b.f;
        if (b.type === "peaking") f.Q.value = 1.1;
        return f;
      });
      filtres.reduce((av, f) => av.connect(f), src).connect(contexte.destination);
      L.appliquerEq();
    } catch (e) { contexte = null; }
  }
  L.appliquerEq = () => {
    if (!filtres) return;
    L.gains().forEach((g, k) => (filtres[k].gain.value = g));
  };
  L.appliquerVolume = () => { audio.volume = Math.pow(L.volume / 30, 2) * (M.reglages.volumeMax / 100); };

  const melanger = (n, premier) => {
    const o = [...Array(n).keys()].filter((k) => k !== premier);
    for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
    return [premier, ...o];
  };

  // Le navigateur peut refuser le son tant qu'on n'a pas touché la page : on se remet en pause.
  const lancer = () => audio.play().catch(() => { L.joue = false; M.bulle("Touche un bouton pour le son", 1.6); });

  function charger(position = 0) {
    L.piste = L.file[L.ordre[L.i]] || null;
    L.position = position;
    if (url) { URL.revokeObjectURL(url); url = null; }
    audio.pause();
    if (L.piste && L.piste.fichier) {
      url = URL.createObjectURL(L.piste.fichier);
      audio.src = url;
      audio.currentTime = position;
      L.appliquerVolume();
      if (L.joue) { brancherAudio(); lancer(); }
    } else audio.removeAttribute("src");
    sauver();
  }

  /** Joue une liste de pistes à partir de l'indice de départ. */
  L.jouer = (pistes, depart = 0, aleatoire = M.reglages.aleatoire) => {
    if (!pistes.length) return;
    L.file = pistes;
    L.ordre = aleatoire ? melanger(pistes.length, aleatoire && depart < 0 ? Math.floor(Math.random() * pistes.length) : depart) : [...pistes.keys()];
    L.i = aleatoire ? 0 : Math.max(0, depart);
    L.joue = true;
    if (contexte && contexte.state === "suspended") contexte.resume();
    charger(0);
  };

  L.basculer = () => {
    if (!L.piste) { L.jouer(M.biblio.pistes, 0); return; }
    L.joue = !L.joue;
    if (L.piste.fichier) {
      if (L.joue) { brancherAudio(); if (contexte && contexte.state === "suspended") contexte.resume(); lancer(); } else audio.pause();
    }
    sauver();
  };

  L.suivante = (auto = false) => {
    if (!L.file.length) return;
    if (auto && M.reglages.repeter === "une") { charger(0); return; }
    if (L.i + 1 < L.ordre.length) L.i++;
    else if (!auto || M.reglages.repeter === "album") L.i = 0;
    else { L.joue = false; L.i = 0; charger(0); return; }
    charger(0);
  };

  L.precedente = () => {
    if (!L.file.length) return;
    if (L.position > 3) { charger(0); return; }
    L.i = (L.i - 1 + L.ordre.length) % L.ordre.length;
    charger(0);
  };

  L.changerAleatoire = () => {
    if (!L.file.length) return;
    const actuelle = L.ordre[L.i];
    L.ordre = M.reglages.aleatoire ? melanger(L.file.length, actuelle) : [...L.file.keys()];
    L.i = L.ordre.indexOf(actuelle);
  };

  L.duree = () => {
    if (!L.piste) return 0;
    if (L.piste.fichier && isFinite(audio.duration)) return audio.duration;
    return L.piste.duree;
  };

  // ---------- statistiques d'écoute : temps total, par artiste, par album ----------
  // Sur la carte, elles iront dans un fichier stats.json sur la SD.
  const S = (M.stats = { total: 0, artistes: {}, albums: {} });
  try { Object.assign(S, JSON.parse(localStorage.getItem("mp3pp-stats") || "{}")); } catch (e) {}
  let aSauver = 0;
  M.sauverStats = () => { try { localStorage.setItem("mp3pp-stats", JSON.stringify(S)); } catch (e) {} aSauver = 0; };
  M.effacerStats = () => { S.total = 0; S.artistes = {}; S.albums = {}; M.sauverStats(); };
  const compter = (dt) => {
    const p = L.piste, al = p.album;
    S.total += dt;
    S.artistes[p.artiste] = (S.artistes[p.artiste] || 0) + dt;
    const cle = al.titre + "\u0000" + al.artiste;
    S.albums[cle] = (S.albums[cle] || 0) + dt;
    if ((aSauver += dt) > 5) M.sauverStats();
  };
  addEventListener("pagehide", () => M.sauverStats());

  L.avancer = (dt) => {
    if (!L.piste) return;
    const avant = L.position;
    L.avancerPosition(dt);
    // On ne compte que le temps vraiment écouté (pas les sauts ni les pauses).
    const d = L.position - avant;
    if (L.joue && d > 0 && d < 1) compter(d);
  };

  L.avancerPosition = (dt) => {
    if (L.piste.fichier) {
      L.position = audio.currentTime || 0;
      if (L.joue && audio.ended) L.suivante(true);
    } else if (L.joue) {
      L.position += dt;
      if (L.position >= L.piste.duree) L.suivante(true);
    }
  };

  L.changerVolume = (d) => {
    L.volume = M.borner(L.volume + d, 0, 30);
    L.appliquerVolume();
    sauver();
  };

  // La dernière piste écoutée est gardée, comme le firmware le fera dans la mémoire NVS.
  let derniere = 0;
  function sauver() {
    if (!M.biblio.estExemple || !L.piste) return;
    const now = performance.now();
    if (now - derniere < 1000) return;
    derniere = now;
    try { localStorage.setItem("mp3pp-lecture", JSON.stringify({ album: M.biblio.albums.indexOf(L.piste.album), no: L.piste.album.pistes.indexOf(L.piste), position: L.position, volume: L.volume })); } catch (e) {}
  }
  L.sauver = () => { derniere = 0; sauver(); };

  L.restaurer = () => {
    let s = null;
    try { s = JSON.parse(localStorage.getItem("mp3pp-lecture") || "null"); } catch (e) {}
    const albums = M.biblio.albums;
    const al = (s && albums[s.album]) || albums[2] || albums[0];
    if (!al) return;
    L.file = al.pistes;
    L.ordre = [...al.pistes.keys()];
    L.i = s && al.pistes[s.no] ? s.no : 0;
    L.volume = s && isFinite(s.volume) ? s.volume : 15;
    L.joue = false;
    charger(s ? Math.min(s.position || 0, al.pistes[L.i].duree - 5) : 72);
  };

  L.arreter = () => { L.joue = false; audio.pause(); L.piste = null; L.file = []; L.ordre = []; };
})();
