<h1 align="center">mp3-ROUGE</h1>

<p align="center">
  Mon lecteur MP3 fait maison, sur <b>ESP32-WROOM-32</b>, avec un petit écran <b>ST7735 de 128 × 160</b>.<br>
  Noir, rouge, un peu de bleu, et un chat aux yeux en spirale.
</p>

<p align="center">
  <img src="docs/demarrage.gif" width="256" alt="Démarrage : le chat rouge, ses yeux en spirale tournent, puis « Coucou chaton »">
  &nbsp;&nbsp;
  <img src="docs/accueil.gif" width="256" alt="Accueil : la spirale tourne, quatre cubes fil de fer flottent">
  &nbsp;&nbsp;
  <img src="docs/navigation.gif" width="256" alt="Navigation à la molette : accueil, albums, lecture">
</p>

<p align="center">
  <img alt="ESP32-WROOM-32" src="https://img.shields.io/badge/ESP32--WROOM--32-801616?style=flat-square">
  <img alt="ST7735 128 × 160" src="https://img.shields.io/badge/ST7735-128%C3%97160-801616?style=flat-square">
  <img alt="Une seule commande : encodeur rotatif" src="https://img.shields.io/badge/commande-encodeur%20rotatif-161680?style=flat-square">
  <img alt="État : interface faite, firmware à venir" src="https://img.shields.io/badge/%C3%A9tat-interface%20faite-161680?style=flat-square">
</p>

---

## Où en est le projet

- [x] **L'interface au complet**, simulée dans une page HTML, pixel pour pixel.
- [ ] Le firmware de l'ESP32 (écran, carte SD, décodage MP3, encodeur).
- [ ] Le boîtier.

Le même écran que celui de [Buddy in a Bubble](https://github.com/ouicmoijim/Buddy-in-a-bubble) : un TFT 1,8 po, en portrait.

## Essayer la simulation

```
git clone https://github.com/ouicmoijim/mp3-ROUGE.git
```

Ensuite, double-clique sur **`simulateur/index.html`**. Il n'y a rien à installer : pas de serveur, pas d'Internet, les polices sont intégrées à la page.

Chaque pixel est dessiné à la vraie taille de l'écran (128 × 160), puis agrandi. En mode « Auto », l'écran prend le plus grand agrandissement qui tient dans la fenêtre (×5 sur un écran 1080p) ; on peut aussi choisir de ×3 à ×6. Les couleurs passent en 16 bits (RGB565), comme sur le vrai écran.

<p align="center"><img src="docs/simulation.png" width="900" alt="La page de simulation : le boîtier avec son écran et sa molette, et le panneau de réglages"></p>

## Une seule commande

Tout le lecteur se contrôle avec **un encodeur rotatif avec bouton-poussoir** : une molette qui tourne sans fin, par crans, et qu'on peut enfoncer (par exemple un EC11, ou un module KY-040).

| Geste | Effet | Dans la simulation | Au clavier |
| --- | --- | --- | --- |
| Tourner | Naviguer, régler | Glisser en rond sur la molette, ou la roulette | Flèches |
| Appui court | Choisir | Cliquer la molette sans bouger | Entrée, Espace |
| Appui long (0,6 s) | Retour | Tenir le clic | Échap, ou tenir Entrée |
| Appui très long (1,5 s) | Accueil, d'où qu'on soit | Tenir plus longtemps | H |

Pendant qu'on tient, un anneau se remplit autour de la molette : rouge jusqu'au retour, puis bleu jusqu'à l'accueil.

En lecture, la molette passe d'une case à l'autre (⏮, lecture/pause, ⏭, volume) et l'appui lance la commande. Sur le volume, l'appui entre dans le réglage, la molette règle de 0 à 30, puis un autre appui en ressort.

## Les écrans

<p align="center"><img src="docs/ecrans.png" alt="Albums, la lecture, le karaoké, l'égaliseur, les statistiques d'écoute"></p>

Trois couleurs seulement : **noir parfait**, **rouge `#801616`** et **bleu `#161680`**. Le style vient de mon site : Roboto Serif très étroite et très grasse pour les titres et l'heure, Instrument Sans pour le texte, l'encadré rouge des titres et la spirale tracée « à la main ».

| Écran | Ce qu'il montre |
| --- | --- |
| **Démarrage** | Mon logo de chat, vectorisé et en rouge. Ses yeux en spirale tournent sur eux-mêmes, puis « Coucou chaton » s'affiche une demi-seconde. Un appui passe l'animation. |
| **Accueil** | La spirale qui tourne lentement. L'heure en rouge, la batterie et son pourcentage. Quatre cubes fil de fer qui flottent, arêtes cachées en bleu : un album au hasard qui se retourne toutes les 5 s, les dossiers, les artistes et la roue dentée 3D des réglages. Chaque icône flotte aussi, indépendamment de son cube. En bas, tout en rouge, ce qui joue : titre, artiste, temps et progression. Choisie à la molette, seul son ▶ devient bleu ; un appui ouvre l'écran de lecture. |
| **Albums** | Un carrousel de cubes, avec la pochette qui flotte dans chacun. |
| **Album** | La pochette, les infos, « Tout jouer », « Aléatoire » et les pistes. |
| **Dossiers, artistes** | Des listes, puis les albums du dossier ou de l'artiste. |
| **Lecture** | La pochette seule, qui flotte quand ça joue et se pose en pause. Titre, artiste, album, rang dans la file, temps écoulé et durée totale, aléatoire, répétition, et la rangée de commandes : ⏮, lecture/pause, ⏭, volume et le micro du karaoké. |
| **Karaoké** | Les paroles de la chanson. Synchronisées, la ligne en cours se remplit de rouge au rythme de la chanson ; les lignes à venir sont bleues, les lignes passées rouge pâle. En texte simple, la molette fait défiler. |
| **Réglages** | Luminosité, volume maximum, aléatoire, répétition, égaliseur, statistiques, veille de l'écran, animations vives ou calmes, format de l'heure, batterie, mémoire, à propos, rejouer le démarrage. |
| **Égaliseur** | 5 bandes (60 Hz, 250 Hz, 1 kHz, 4 kHz, 12 kHz) de -12 à +12 dB, reliées par une courbe. Préréglages : Plat, Basses, Rock, Électro, Voix, Acoustique, Aigus, Douce. Toucher une bande crée un réglage « Perso », gardé en mémoire. Avec de vrais fichiers, il s'entend vraiment. |
| **Statistiques** | Le temps total écouté, puis le temps par artiste et par album, du plus écouté au moins écouté, avec une barre pour comparer. Seul le temps vraiment joué compte (pas les pauses ni les sauts). « Remettre à zéro » demande un deuxième appui. |

Toutes les animations ont une version calme (Réglages → Animations).

<p align="center"><img src="docs/karaoke.gif" width="256" alt="Le karaoké : la ligne chantée se remplit de rouge"></p>

## Avec ta vraie musique

Au départ, la bibliothèque est un exemple, muet, aux noms inventés. Le bouton **Choisir un dossier** lit un vrai dossier de musique : les étiquettes ID3 (titre, artiste, album, année, numéro, pochette) sont lues dans le navigateur, et les fichiers jouent pour vrai. Rien n'est envoyé nulle part.

Le dossier se range comme la future carte SD :

```
Musique/            ← le dossier choisi
  Rock/             ← un « dossier » du lecteur
    Vertige/        ← un album (nom tiré de l'étiquette ID3, sinon du dossier)
      01 Tourne encore.mp3
      01 Tourne encore.lrc   ← les paroles (facultatif)
```

**Paroles du karaoké** : un fichier `.lrc` au même nom que la chanson donne des paroles synchronisées (`[01:23.45]` devant chaque ligne). Un `.txt` au même nom, ou les paroles rangées dans le MP3 (étiquette `USLT`, ou `TXXX:LYRICS`), donnent du texte simple. Deux chansons de l'exemple ont des paroles : « Coucou chaton » et « Douze arêtes ».

## Pour le firmware

Le simulateur est pensé pour passer tel quel sur l'ESP32-WROOM-32.

| | |
| --- | --- |
| **Mémoire** | 520 Ko de SRAM (environ 300 Ko de tas), **pas de PSRAM**, 4 Mo de flash. Un tampon d'écran complet (128 × 160 × 2 octets = **40 Ko**) entre sans problème : on dessine tout dedans, puis on l'envoie d'un coup par SPI, sans scintillement. |
| **Spirale** | La phase de chaque pixel est précalculée (`PHASE`, `NET`, `FORCE` dans `spirale.js`, environ 80 Ko en flash). La faire tourner ne coûte qu'une soustraction et une lecture de table par pixel. |
| **3D** | L'ESP32-WROOM-32 calcule en virgule flottante (contrairement à l'ESP32-C3 de Buddy) : quelques dizaines de sommets par image, c'est négligeable. |
| **Chat** | Les yeux se précalculent en une vingtaine de vues tournées (quelques Ko). Le tracé est dans `simulateur/firmware-donnees/chat-vectorise.svg`. |
| **Pochettes** | Réduites à 64 × 64 en RGB565 (8 Ko chacune), avec une petite cache ; décodage JPEG avec TJpg_Decoder. |
| **Polices** | Les `.ttf` de `simulateur/polices/` se convertissent en polices lissées pour TFT_eSPI. |
| **Encodeur** | CLK et DT sur deux broches avec interruption (quadrature, anti-rebond), SW sur une troisième avec pull-up. Seuils d'appui : `LONG` et `TRES_LONG` dans `simulateur.js`. |
| **Reprise** | La dernière piste, la position et le volume sont gardés (`localStorage` dans le simulateur, NVS sur la carte). |
| **Égaliseur** | 5 filtres biquad (plateau grave, 3 en cloche, plateau aigu), comme dans la simulation (`lecteur.js`) ; sur l'ESP32, ils se calculent sur les échantillons avant l'I2S. |
| **Statistiques** | Gardées dans un `stats.json` sur la carte SD, écrit toutes les quelques secondes d'écoute (comme dans la simulation). |
| **Paroles** | Le `.lrc` se lit depuis la SD à l'ouverture du karaoké, ligne par ligne : pas besoin de tout garder en mémoire. |

## Fichiers

```
mp3-ROUGE/
├── logo_cat.png                 mon dessin d'origine
├── docs/                        images de ce README
└── simulateur/
    ├── index.html               la page : le boîtier, l'encodeur, le panneau
    ├── css/                     style de la page et polices intégrées
    ├── js/
    │   ├── noyau.js             écran 128 × 160, couleurs, texte, batterie, navigation
    │   ├── spirale.js           la spirale du fond, en tables
    │   ├── trois-d.js           moteur 3D fil de fer : cubes, icônes, roue dentée, pochettes
    │   ├── ecrans.js            tous les écrans
    │   ├── bibliotheque.js      dossiers, albums, artistes, étiquettes ID3, paroles
    │   ├── lecteur.js           lecture, file d'attente, volume, égaliseur, statistiques
    │   ├── simulateur.js        boucle d'affichage, encodeur, veille, RGB565
    │   └── chat-vecteur.js      le chat vectorisé, les yeux à part
    ├── polices/                 polices figées (.ttf, .woff2) et leurs licences
    └── firmware-donnees/        le chat en SVG
```

## Crédits

Logo du chat, design et projet : Jim Trépanier Martel. Polices [Roboto Serif](https://github.com/googlefonts/RobotoSerif) et [Instrument Sans](https://github.com/Instrument/instrument-sans), sous licence SIL Open Font License 1.1 (voir `simulateur/polices/`).

## Mon site

Mes autres projets sont sur [mon site](https://jimtrepaniermartel.ocmj.workers.dev).
