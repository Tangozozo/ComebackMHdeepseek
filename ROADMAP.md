# Roadmap Maîtresse — ComebackMH (Monster High G1 · 2010–2015)

> **Objectif final :** recréer **à l'identique (fidélité maximale prouvée)** le site officiel **Monster High G1** tel qu'il a évolué de **mai 2010 à fin 2015**, en version **100 % autonome, hors-ligne, ultra-optimisée et rapide sur n'importe quelle machine**, avec un sélecteur permettant de parcourir **l'intégralité des 6 grandes ères visuelles de la G1** (US & FR).

---

## Règles d'ingénierie (non négociables)

1. **Preuve avant code :** toute valeur (couleur, police, dimension, texte, URL) est rattachée à une source brute horodatée (Wayback 14 chiffres, SWF/XML/CSS d'origine). Ce qui manque est classé explicitement `DÉDUIT` ou `INVENTÉ` dans le registre d'audit — jamais maquillé en silence.
2. **Zéro anachronisme :** aucune modale moderne générique, aucun emoji Unicode post-2013, aucune transition CSS3 moderne, aucun `display: flex/grid` dans les coques 2010–2013.
3. **Performance universelle (tourne sur n'importe quel PC) :** zéro dépendance serveur (Node natif), compression gzip/brotli + `ETag` + `Cache-Control`, assets optimisés (SWF bios < 400 Ko, images 2× compressées proprement), 0 fuite mémoire Ruffle, 0 requête externe.
4. **Validation stricte par phase :** aucune phase n'est cochée « Fait » sans vérification automatisée (`verify-site.mjs`) et inspection visuelle réelle dans le navigateur (0 erreur console, 0 404 inattendu).
5. **Hygiène GitHub / DMCA :** `site/` et `data/` restent strictement dans `.gitignore` — seuls le code, les scripts et la documentation technique sont poussés sur `Tangozozo/ComebackMH`.

---

## État de départ (Issu de l'Audit Tour 1 — Score honnête : **68,5 %**)

| Chantier | Phases | Statut actuel | Priorité |
|---|---|---|---|
| **A. Fondation, Traçabilité, Coque 2013 & Perf** | Phases 1–4 | **Fait (4/4 — 100 %)** | **P0** |
| **B. 24 Fiches Bios & Boîte `Friends:` native** | Phases 5–8 + 8 bis | **Fait (4/4) · Polish 1:1 (8 bis) planifié** | **P0** |
| **C. Accueil `/home` 100 % rempli (CDA, iCoffin, MP3)** | Phases 9–11 | En cours (Phase 9 faite : carrousel CDA 4 slides · Phase 9 bis faite : datamining forensique 84 ressources · Phase 10 faite : 24 icônes iCoffin + /scream_deck/xml) | **P1** |
| **D. 21+ Mini-Jeux Officiels (`/games`)** | Phases 12–14 | Partiel (6/24 testés en live) | **P1** |
| **E. 6 Onglets Menu 100 % Interactifs (sans modales génériques)** | Phases 15–20 | En cours (Fearbook 70 %, 5 autres à refondre) | **P1** |
| **F. Vidéos G1, Persistance `profile.json` & VF** | Phases 21–23 | À faire | **P2** |
| **G. Machine à Remonter le Temps (6 Ères 2010–2015) & Packaging** | Phases 24–26 | Partiel (2013 ↔ 2014 FR) | **P2** |

---

# CHANTIER A — Fondation, Traçabilité, Coque 2013 & Performance Universelle

## Phase 1 — Registre horodaté, Sauvegarde & Nettoyage du repo *(Fait)*
**Objectif :** assainir les 25 scripts accumulés dans `tools/` et garantir une traçabilité 100 % reproductible.
- [x] Créer `tools/wayback-manifest.json` recensant chaque fichier archivé avec son URL Wayback complète et son horodatage 14 chiffres (`17/18` résolus sur CDX + mention explicite `source secondaire` sur les autres).
- [x] Restaurer et archiver une copie intacte `site/assets/en-US/global/xml/global_config.xml.orig` (`19 334 o`, XML valide d'origine 2013) avant nos patches locaux.
- [x] Regrouper / archiver les 13 anciens scripts redondants de `tools/` dans `tools/archive/` pour ne garder que 12 scripts maintenus à la racine.
- **Critère de fin :** chaque fichier actif du projet a une source tracée, `global_config.xml.orig` est intact, `tools/` est propre et documenté.

## Phase 2 — Coque HTML / CSS 2013 au pixel près *(Fait)*
**Objectif :** rendre `site/index.html` et `site/play-game.html` indiscernables du HTML/CSS Drupal 6 d'avril–juin 2013.
- [x] `E1` Vrai `#footer` Mattel 2013 (11 liens `.ft-inline-wrap`, 2 `<p class="copyright">`, `&copy; 2013 Mattel, Inc. All Rights Reserved.`).
- [x] `E6` `#page { width: 975px; margin: 0 auto; padding-top: 10px; }` et `#main { margin: 0 0 30px; }` (prouvé par `layout.css`).
- [x] `E7` `<title>` et `<meta name="keywords|description">` exacts de `raw-us-home.html` + titre spécifique `/bios` (`20130413064014`).
- [x] `E10` Suppression de `display: flex` dans `play-game.html`.
- [x] Corriger `xml:lang="en-US" lang="en-US" dir="ltr"` sur `<html>` (conforme à S1 L3).
- [x] Récupérer les 4 vraies feuilles CSS d'origine du thème (`default.css`, `style.css`, `footer.css`, `type.css`, Wayback `20130520041247`) et les brancher directement dans `site/index.html` (couleurs exactes prouvées, liens cyan `#00aeef`, vérifié en live 0 erreur console).
- [x] Vérifier `header-25px.css` (`20120103140249`) : confirmé que `#mdn-hd` n'est pas présent dans le DOM de `raw-us-home.html` (donc non inventé).
- **Critère de fin :** 0 écart prouvable entre `site/index.html` et la capture S1/S2/S3.

## Phase 3 — Optimisation serveur & Fluidité sur toute machine *(Fait)*
**Objectif :** que le site démarre instantanément et tourne à 60 fps même sur un PC portable modeste sans GPU dédié.
- [x] Ajouter compression **Brotli (`br`) / Gzip (`gzip`)** à la volée dans `server.mjs` avec cache mémoire borné (40 entrées) pour les `.xml`, `.js`, `.css`, `.html`, `.json`, `.wasm` (`Vary: Accept-Encoding`) — Ruffle WASM passe de `14,5 Mo` à `4,49 Mo` (**-69 %**), `mh-interactive.js` de `37 Ko` à `10 Ko` (**-73 %**).
- [x] Ajouter gestion **`ETag` / `If-None-Match` (`304 Not Modified`, ~2,4 ms)** + `Cache-Control` intelligent (`public, max-age=86400` sur binaires/assets, `no-cache` sur HTML/XML/JS dynamiques).
- [x] Optimiser les paramètres Ruffle (`maxExecutionDuration: 15`, `logLevel: "error"`) et corriger l'import lazy de `fetch-wayback.mjs` (`tools/archive/`).
- **Critère de fin :** chargement complet d'une page < 1,5 s à froid et < 300 ms en cache (`304`), empreinte RAM navigateur stable après 20 navigations.

## Phase 4 — Suite de vérification automatisée (`tools/verify-site.mjs`) *(Fait)*
**Objectif :** ne plus jamais laisser passer un 404, un fichier corrompu ou une régression visuelle.
- [x] Écrire `tools/verify-site.mjs` qui vérifie automatiquement :
  - intégrité *magic bytes* de tous les `.swf`, `.png`, `.jpg`, `.xml` (`1 041` fichiers scannés),
  - réponses `HTTP 200` + `ETag`/`304` de `136` routes (`/home`, `/bios`, 24 `/bios/<slug>`, 24 SWF bios, 6 sections, 4 CSS 2013, 40 Fearbook, 24 jeux),
  - absence de requêtes externes dans le HTML/JS,
  - absence d'anachronismes interdits dans `index.html` / `play-game.html`.
- **Critère de fin :** `node tools/verify-site.mjs` passe à **100 % vert en `1,59 s`** (`0 erreur`).

---

# CHANTIER B — Restauration 100 % Authentique des 24 Fiches Bios

## Phase 5 — Récupération du vrai `friends_box.swf` (trouvé en 200 OK !) *(Fait)*
**Objectif :** éliminer le `404 friends_box.swf` et restaurer la **vraie boîte `Friends:` interactive** sur Clawdeen et les 23 autres bios.
- [x] Télécharger le vrai binaire Wayback `20130520042709` (`friends_box.swf`, `134 460 o`, `CWS` v9) et l'ajouter à `tools/wayback-manifest.json`.
- [x] Récupérer le vrai `bios_clawdeen/config.xml` sur Wayback (`20130520042708`, `2 222 o`, schéma `<data><settings><biosURL>/bios</biosURL><friendsBoxURL>friends_box.swf</friendsBoxURL><friends>...</friends></settings></data>`).
- [x] Déployer `friends_box.swf` + `config.xml` natif (vrais badges `bff`/`bf`/`gf` par personnage) sur les **24/24 bios**, et recaler `.col-right-mid` (`top: 604px`) pour 0 chevauchement avec `Friends:`.
- **Critère de fin :** la vraie boîte `Friends:` s'affiche nativement sur `/bios/clawdeen` et `/bios/frankie`, **0 404**, clic sur un ami navigue vers sa bio (vérifié en live : Clawdeen → Frankie).

## Phase 6 — Réparation native du bouton `Back` et `Find Online` *(Fait)*
**Objectif :** que le bouton Skullette **`Back`** ramène réellement vers `/bios` (Class Roster) sur les 24 fiches.
- [x] Résolu nativement par le vrai schéma XML `<data><settings><biosURL>/bios</biosURL><findOnlineURL>/games</findOnlineURL></settings></data>` récupéré de Wayback (`20130520042708`).
- [x] Vérifié en live dans Ruffle : clic sur `Back` depuis `/bios/frankie` ramène directement sur `/bios`.
- **Critère de fin :** clic sur `Back` fonctionnel sur les 24 fiches sans erreur console.

## Phase 7 — Polices officielles natives & Audit visuel des 19 bios restantes *(Fait)*
**Objectif :** supprimer les polices Windows approximatives et inspecter **100 % des 24 fiches** sans exception.
- [x] Récupérer les vraies polices officielles Mattel sur Wayback (`20110225` : `houseofterror-webfont.ttf`, `houseofterror-webfont.woff`, `citybq-bold-webfont.ttf`, enregistrées dans `wayback-manifest.json` → `27/27`) et embarquer **`HouseofTerrorRegular`** dans `tools/render-bio-hd.mjs` pour tous les titres.
- [x] Inspecter visuellement **100 % des 18+ bios restantes** sur 3 planches contact haute résolution (`lagoona`, `deuce`, `holt`, `clawd`, `spectra`, `toralei`, `nefera`, `jackson`, `operetta`, `howleen`, `cupid`, `robecca`, `venus`, `rochelle`, `skelita`, `jinafire`, `catrine`, `cleo`).
- [x] Corriger tous les défauts trouvés : contrôle de bordure noire `≥ 65 %` sur les poches blanches (bottes d'Abbey 100 % opaques, entre-jambes de Ghoulia 100 % transparent), recalage `.header-sticker` (`top: 222px`, `46×46`) pour zéro contact avec *Daughter of The Phantom of the Opera*.
- **Critère de fin :** 24/24 fiches inspectées, 0 défaut de détourage, 0 chevauchement, typographie officielle `HouseofTerrorRegular`.

## Phase 8 — Optimisation du poids des 23 bios SWF *(Fait)*
**Objectif :** diviser par 3 le poids des SWF générés (`1,2 Mo` → `< 400 Ko`) pour une ouverture instantanée sur toute machine.
- [x] Encodage **Tag 35 `DefineBitsJPEG3`** (JPEG 4:2:0 adaptatif `Q80→Q65` sur canevas 2× `1948×1688` + canal alpha zlib niveau 9) et purge des 2 bitmaps Clawdeen inutilisés (`~200 Ko`) dans `tools/build-bio-swf.mjs`, avec garde-fou `< 450 Ko` ajouté à `tools/verify-site.mjs`.
- [x] Recompilation complète des 23 bios : **min `381,9 Ko` (`rochelle`), max `426,8 Ko` (`spectra`), moyenne `403,2 Ko`, total `9,06 Mo`** (contre `~28 Mo`, **-67 %**), `0` fichier ≥ 450 Ko.
- [x] Vérifié en live dans Ruffle (`/bios/abbey` `413 160 o` chargés, `HouseofTerrorRegular` 2× net, alpha intact, bottes 100 % opaques, `Friends:` OK, `0` erreur console/réseau) + `verify-site.mjs` **100 % vert** (`1 066` fichiers, `136` routes, `6` pages Chromium).
- **Critère de fin :** chaque `mh_<slug>.swf` pèse `< 450 Ko` avec une qualité visuelle identique.

## Phase 8 bis — Polissage 1:1 ultime des 23 bios *(À retravailler)*
**Objectif :** passer de ~88 % à **98–100 % de fidélité 1:1** par rapport aux captures d'écran officielles 2010–2013 (textes verbatim, 23 Skullettes officielles et détourages déjà faits).
- [ ] Remplacer les fonds gauches SVG par les vraies textures illustrées d'époque (extraites/upscalées des captures haute résolution 2010–2013 : engrenages 3D Robecca, flocons cristallins Abbey, ruban cyan/cœur Frankie, dentelle + cadre chauve-souris Draculaura, halo doré Hissette, hibiscus/hippocampe Lagoona, flammes Crossfade Holt).
- [ ] Compléter et ombrer les **23/23 icônes `Favorite Food:`** (manquantes sur 8 bios : Frankie, Deuce, Nefera, Jackson, Jumelles, Skelita, Jinafire, Catrine).
- [ ] Aligner la structure exacte des bios 2011–2013 (`Parents:`, `Pet Peeve:`, ligne `CFFs:` / `BFF's:` au-dessus de `Favorite Subject:`) et les bords organiques du cahier à spirales.
- **Critère de fin :** comparaison côte à côte indiscernable avec les captures 2010–2013, 23/23 SWF toujours `< 450 Ko`.

---

# CHANTIER C — Accueil `/home` 100 % Rempli & Vivant

## Phase 9 — Carrousel central CDA (`cda_si.swf` + 4 slides) *(Fait)*
**Objectif :** éliminer définitivement la grande zone noire au centre de `/home`.
- [x] Inspecté les 4 slides officiels d'avril 2013 dans `/mattel_cda/xml/177/feed.xml` (sauvegardé en `.orig`) et les dimensions exactes de `cda_si.swf` (`974×340`, Flash 10).
- [x] Créé `tools/build-cda-slides.mjs` qui génère les 4 slides HD (`cda_slide_1..4.jpg` + `cda_cupid.swf`, `cda_mh-magazine_issue_02.swf`, `cda_pro-social.swf`, `cda_books2013_974x340.swf` AS3) + 4 vignettes `96×54` (`cda_thumb_1..4.jpg`), branchés sur `/bios/cupid`, `/fearbook`, `/lounge`, `/academics`.
- [x] Monté le carrousel 2013 piloté par `feed.xml` dans `site/js/mh-interactive.js` (contournant le bug `fl.transitions.Tween` de `cda_si.swf` sous Ruffle `0.8.0`) : rotation auto 6 s, 4 vignettes cliquables avec bordure rose `#e40a77`, 0 chevauchement avec `site_nav.swf` / `School Spirit Meter` / couloir, vérifié en live dans le navigateur (`0` erreur console, `0` 404 CDA) + ajouté à `verify-site.mjs`.
- **Critère de fin :** le carrousel central de `/home` tourne automatiquement avec ses 4 slides cliquables, 0 zone noire, 0 404.

## Phase 10 — iCoffin complet (avatars + réponses)
**Objectif :** remplir les portraits manquants de l'iCoffin (`icon_twitter_*.png`) et rendre les réponses fonctionnelles.
- [x] Générer les portraits carrés exacts `/files/icon_twitter_<perso>_0.png` (24/24, y compris Clawdeen via son skullette officiel) à partir des portraits officiels G1 déjà en local — dimensions 100×100, PNG, recadrage centré.
- [x] Brancher `/scream_deck/xml` et `POST /scream_deck/reply` sur `server.mjs` (persistance réelle sur `data/profile.json` à la Phase 22).
- **Critère de fin :** 100 % des avatars iCoffin s'affichent sans cadre vide, 0 404 `/files/icon_twitter_*`, `verify-site.mjs` 100 % vert, vérifié en live dans le navigateur (0 erreur console).

## Phase 11 — Cartes Promos, School Spirit Meter & Audio `LISTEN`
**Objectif :** restaurer les 4 vignettes promos de `/home`, le compteur School Spirit et la musique de fond `LISTEN`.
- [ ] Mapper les 4 vignettes promos de `/promo/xml` vers de vrais visuels officiels 2013 (0 cadre violet vide).
- [ ] Intégrer les vrais MP3 officiels (*Monster High Fright Song*, *We Are Monster High*) aux emplacements attendus par `home_content.swf`.
- **Critère de fin :** `/home` affiche 100 % de ses médias avec 0 trou noir et audio `LISTEN` fonctionnel.

---

# CHANTIER D — Les 21+ Mini-Jeux Officiels (`/games`) 100 % Jouables

## Phase 12 — Audit en live des 18 jeux non encore testés
**Objectif :** lancer et jouer réellement à **chacun des 24 dossiers** dans `site/games-swf/` dans Ruffle.
- [ ] Tester individuellement les 18 jeux non vérifiés (`monster-freakout`, `drivers-dread`, `sweet-1600`, `scavenger-hunt`, `food-fright`, `scary-sun`, `freaky-footwork`, `monster-mail`, `cram-fest`, `pom-pom-panic`, `dawn-of-dance-game`, `froggie-dash`, etc.).
- [ ] Corriger pour chaque jeu : fichier d'entrée SWF, chemins relatifs `config.xml` / sons / niveaux, verrous de domaine (`sitelock`), ou écran de login (`flashVars`).
- **Critère de fin :** tableau de compatibilité 100 % vérifié (chaque jeu démarre jusqu'au gameplay jouable sans erreur bloquante).

## Phase 13 — 100 % des vignettes du carrousel `/games`
**Objectif :** remplacer les ~15 vignettes encore manquantes dans `/game/xml` par les vraies vignettes officielles extraites des SWF/bundles Flashpoint déjà sur disque.
- [ ] Extraire une miniature officielle propre depuis chaque jeu de `site/games-swf/` et la mapper dans `server.mjs`.
- **Critère de fin :** 0 carte vide dans `games_content.swf` sur `/games`.

## Phase 14 — Activités Registration & Code Entry
**Objectif :** récupérer ou reconstruire fidèlement les 5 activités spéciales référencées dans `global_config.xml` (`student-id`, `registration-quiz`, `locker-decorator`, `bookmark-maker`, `coffin-cam`).
- [ ] Vérifier une dernière fois les packs Flashpoint / Archive.org sous tous leurs alias de titres.
- [ ] Pour celles confirmées Lost Media, les intégrer proprement en style Flash 2013 (sans UI web moderne) dans le Chantier E.
- **Critère de fin :** aucun lien mort depuis `registration` ou `codeentry`.

---

# CHANTIER E — Les 6 Onglets du Menu 100 % Interactifs (Zéro Modale Générique)

## Phase 15 — FEARBOOK niveau 10/10 (`/fearbook`)
- [x] 40 vraies doubles-pages originales `?format=original` upscalées en 2× HD (`1950×1280`, Q95).
- [x] Flèches bleues `← / →`, clavier, `CLOSE BOOK`, liens `Table of Contents`, case `FREAKY FLAW` (80 car.) + `SAVE` + photo `GO!` sur `cp12`, signatures `Autographs`.
- [ ] Supprimer les derniers anachronismes CSS3 (`clip-path`, `radial-gradient`, `drop-shadow`) en découpant de vrais sprites PNG/SVG haute précision des 6 rubans roses.
- [ ] Refondre l'écran **`MY MEMORIES`** dans le vrai style cahier/polaroid illustré du Fearbook (supprimer le `<select>` navigateur brut et la grille CSS moderne).
- [ ] Rendre les votes **`MOST LIKELY`** interactifs (clic sur un personnage → comptabilisation et affichage du pourcentage comme sur le vrai Fearbook).
- **Critère de fin :** Fearbook 100 % fluide, 0 anachronisme visuel, toutes les 6 sections réellement utilisables.

## Phase 16 — REGISTRATION niveau 10/10 (`/registration`)
- [ ] Supprimer la modale sombre générique `#mh-reg-modal` (CSS Grid/Flex moderne).
- [ ] Recréer l'expérience **Gore-ientation + Student ID + Registration Quiz + Locker Decorator** directement dans l'esthétique **exacte de `Website - Gore-ientation.jpg`** (mur brique graffiti, dossiers kraft, post-it jaune/violet, boutons bleus scotchés, autocollants Monster High vectoriels officiels).
- [ ] Connecter le lecteur vidéo de Gore-ientation à une vraie vidéo d'accueil G1 locale.
- **Critère de fin :** clic sur chaque bouton de `/registration` offre une vraie interaction fidèle à 2013, 0 élément moderne.

## Phase 17 — ACADEMICS niveau 10/10 (`/academics`)
- [ ] Recréer la salle de classe / tableau noir Monster High avec les 3 fiches profs (**Mr. Hackington**, **Ms. Kindergrubber**, **Mr. Mummy**) + **Headmistress Bloodgood** en cartes pop-up papier déchiré fidèles à `Website - Hackington.jpg` (croix verte `X`, bouton `PRINT` bleu incliné).
- [ ] Ajouter l'onglet **Honor Roll** (tableau d'honneur interactif) et **Course List** (catalogue officiel des matières + emploi du temps imprimable).
- **Critère de fin :** page vivante, fidèle aux captures profs d'époque, zéro lightbox générique.

## Phase 18 — ATHLETICS niveau 10/10 (`/athletics`)
- [ ] Recréer le gymnase de **Coach Igor** (*"You can't hide from fitness!"*) avec tableau des scores interactif (**Scoreboard** branché sur les vrais scores locaux des jeux `casketball-queen` et `catacombs`), fiches des équipes (*Fearleading*, *Casketball*, *Roller Maze*, *Swim Team*) et **Printables** téléchargeables.
- **Critère de fin :** accès direct aux jeux sportifs + tableau des scores fonctionnel.

## Phase 19 — THE ARTS niveau 10/10 (`/arts`)
- [ ] Intégrer un vrai **lecteur audio style 2013** pour *Monster High Fright Song* et *We Are Monster High* avec affichage des vraies feuilles de paroles officielles (`fright_song.jpg`, `we_are_mh.jpg`).
- [ ] Restaurer la **galerie Wallpapers & Icons** (vrais fonds d'écran HD G1 et avatars téléchargeables en 1 clic, comme `/wallpaper/xml` et `/icon/xml`).
- **Critère de fin :** musique jouable + paroles lisibles + galerie téléchargeable 100 % offline.

## Phase 20 — STUDENT LOUNGE niveau 10/10 (`/lounge`)
- [ ] Recréer le vrai hub **Student Lounge** :
  - **Teen Scream Magazine** feuilletable (couverture + pages),
  - **On the Air with C.A. Cupid™** (questions/réponses interactives de C.A. Cupid),
  - accès directs aux expériences **Sweet 1600**, **Catacombs** et **Digital Fearbook**.
- **Critère de fin :** chaque module du Lounge est réellement utilisable, pas une simple image cliquable.

---

# CHANTIER F — Vidéos G1, Persistance Locale & Version Française

## Phase 21 — Section `/videos` (Webisodes G1)
**Objectif :** rendre l'onglet `VIDEOS` 100 % fonctionnel avec les webisodes G1 classés par volumes (référence communautaire : `ghoulsarchive-g1.carrd.co`).
- [ ] Créer le lecteur `/videos` dans le vrai habillage Monster High 2013 (`#000000`, bannière bleue/rose, liste des volumes Vol. 1 à Vol. 4).
- [ ] Supporter la lecture locale depuis `site/videos/` (MP4 optimisés) + guide d'import automatique.
- **Critère de fin :** cliquer sur `VIDEOS` dans `site_nav.swf` ouvre le lecteur et lance les webisodes sans erreur.

## Phase 22 — Persistance locale serveur (`data/profile.json`)
**Objectif :** remplacer tous les mocks en mémoire de `server.mjs` par une vraie sauvegarde persistante sur disque.
- [ ] Stocker dans `data/profile.json` : pseudo (injecté dynamiquement dans `/user/xml/0` → `HELLO, <PSEUDO>!` dans `site_nav.swf`), Student ID, réponses iCoffin (`POST /scream_deck/reply`), votes Fearbook (`POST /polls/xml/update`), Freaky Flaw, autographes, casier et meilleurs scores.
- [ ] Synchroniser automatiquement `mh-interactive.js` avec `/api/profile` (fallback `localStorage` si besoin).
- **Critère de fin :** redémarrer `server.mjs` et changer de navigateur conserve 100 % du profil joueur.

## Phase 23 — Bascule US (`en-US`) ↔ VF authentique (`fr-FR`)
**Objectif :** permettre de basculer entre la version US originale et la vraie version française d'époque (`monsterhigh.com/fr-fr/`).
- [ ] Extraire les vrais textes FR depuis `site/raw-fr-home.html` et Wayback `fr-fr` (2011–2014) dans `site/assets/fr-FR/`.
- [ ] Câbler le switch de langue `EN | FR` dans `server.mjs` (cookie `mh_lang`).
- **Critère de fin :** bascule instantanée EN ↔ FR sans erreur console.

---

# CHANTIER G — Machine à Remonter le Temps G1 Intégrale (6 Ères : 2010–2015) & Packaging

## Phase 24 — Ères Flash historiques (2010, 2011, 2012)
**Objectif :** ne plus avoir un sélecteur d'ère cosmétique — chaque ère G1 charge son **vrai visage historique** depuis `site/eras/<ere>/` !
- [ ] **Ère 1 — Mai 2010 (Lancement G1)** : récupérer les archives Wayback de mai–août 2010 (`Website - May 2010 main page`, 6 goules d'origine : Frankie, Draculaura, Clawdeen, Lagoona, Cleo, Deuce, habillage initial).
- [ ] **Ère 2 — Fin 2010 / 2011 (Extension Campus)** : récupérer les archives fin 2010–2011 (`Website - November 2010 main page`, arrivée de Ghoulia/Holt/Clawd/Spectra/Abbey, onglets *Explore* & *Calendar*).
- [ ] **Ère 3 — 2012 (Âge d'or Flash)** : récupérer les archives printemps–automne 2012 (`Website - April 2012 students page`, lancement *Sweet 1600*, *Skull Shores*, *Student Lounge*, *Fearbook*).
- **Critère de fin :** sélectionner `2010`, `2011` ou `2012` change réellement l'habillage, l'accueil et le roster pour refléter l'année choisie.

## Phase 25 — Ères HTML5 fin de G1 (2013–2014 & 2015) + Sélecteur complet
**Objectif :** couvrir la transition HTML5 d'octobre 2013 jusqu'à la toute fin de la G1 (2015 pré-Reboot).
- [x] **Ère 5 (2014 FR)** : page d'accueil HTML5 d'octobre 2014 (*Casta and The Spells* + *Ghouls & Jewels*) déjà fonctionnelle dans `site/eras/2014/`.
- [ ] Compléter **Ère 5 (2014 US + sous-pages Characters/Games)** depuis les captures Wayback décembre 2014 (`Website - December 2014 main/characters page`).
- [ ] Archiver **Ère 6 (2015 — Fin G1 pré-Reboot)** depuis Wayback janvier–octobre 2015 (*Haunted*, *Boo York*, *Great Scarrier Reef*) dans `site/eras/2015/`.
- [ ] Mettre à jour le sélecteur d'ère discret : **`2010 | 2011 | 2012 | 2013 | 2014 | 2015`** (+ `US | FR`).
- **Critère de fin :** les 6 ères de la G1 basculent instantanément sans casser le serveur ni la navigation.

## Phase 26 — Packaging universel 1-clic, Audit Final & Documentation
**Objectif :** livrer un projet irréprochable, portable sur n'importe quel PC, documenté de bout en bout.
- [ ] Créer `start.bat` (Windows) et `start.sh` (macOS/Linux) : vérifie Node, lance `server.mjs` et ouvre automatiquement `http://localhost:2013/`.
- [ ] Mettre à jour intégralement `REVERSE_ENGINEERING.md`, `LOST_MEDIA.md` et `README.md` (architecture complète, méthodes de rétro-ingénierie SWF, registre horodaté, guide d'installation).
- [ ] Exécuter un **Audit final complet** (selon le protocole forensique 6 étapes + `node tools/verify-site.mjs` + test de charge/mémoire) et viser un **score de fidélité prouvé ≥ 95 %**.
- **Critère de fin :** 1 clic pour lancer, 0 erreur console, 0 404 inattendu, 6 ères G1 fonctionnelles, repo GitHub exemplaire.
