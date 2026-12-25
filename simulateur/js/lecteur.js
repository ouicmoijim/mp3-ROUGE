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

  const EQ = { Plat: [0, 0, 0], Basses: [7, 0, -1], Voix: [-2, 5, 1], Aigus: [-1, 0, 6], Rock: [5, -2, 4] };
  L.egaliseurs = Object.keys(EQ);

  function brancherAudio() {
    if (contexte) return;
    try {
      contexte = new AudioContext();
      const src = contexte.createMediaElementSource(audio);
      const bas = contexte.createBiquadFilter(); bas.type = "lowshelf"; bas.frequency.value = 180;
      const mil = contexte.createBiquadFilter(); mil.type = "peaking"; mil.frequency.value = 1800; mil.Q.value = 0.9;
      const haut = contexte.createBiquadFilter(); haut.type = "highshelf"; haut.frequency.value = 6000;
      src.connect(bas).connect(mil).connect(haut).connect(contexte.destination);
      filtres = [bas, mil, haut];
      L.appliquerEq();
    } catch (e) { contexte = null; }
  }
  L.appliquerEq = () => {
    if (!filtres) return;
    (EQ[M.reglages.egaliseur] || EQ.Plat).forEach((g, k) => (filtres[k].gain.value = g));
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

  L.avancer = (dt) => {
    if (!L.piste) return;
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
