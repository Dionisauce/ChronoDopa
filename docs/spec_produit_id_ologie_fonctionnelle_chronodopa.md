# ChronoDopa — Spécification Produit, Idéologie & Vision Fonctionnelle

> **Nature du document** : Spécification non technique, idéologique et fonctionnelle.  
> **Usage** : Document de référence ("North Star") pour guider le design, les décisions produit et le développement assisté par agent IA.

---

## 1. Vision & Manifeste Anti-ADHD

### 1.1 Le problème fondamental
Les cerveaux à fonctionnement TDAH (ou facilement distraits) ne manquent pas de volonté : ils souffrent d'un **déficit de dopamine immédiate** face aux tâches à récompense différée (travail de fond, admin, sport, corvées) et d'une **cécité temporelle** (*time blindness* : incapacité à ressentir concrètement ce que représente une journée de 24h).

Les apps de productivité classiques échouent pour deux raisons opposées :
- Trop austères et complexes → elles génèrent de la friction et de la paralysie décisionnelle.
- Trop chargées et gamifiées à outrance → elles deviennent bruyantes, culpabilisantes ou distrayantes.

### 1.2 La thèse ChronoDopa
**Rendre le temps tangible et transformer l'effort ingrat en "farming" satisfaisant, dans un sanctuaire visuel ultra-calme.**

ChronoDopa repose sur **5 principes idéologiques non négociables** :
1. **Calme en surface, vie en profondeur** : L'interface est minimaliste, sombre, respirante (3 à 4 onglets discrets maximum). L'énergie visuelle est concentrée sur *une seule chose à la fois* : la tâche en cours.
2. **Micro-dopamine immédiate (Boucle de Farming)** : Ne jamais attendre la fin d'une journée pour être récompensé. Chaque minute de focus produit un feedback subtil, ludique et gratifiant (pièces `+🪙`, énergie `+⚡`, cristaux `+💎`, micro-animations et retours haptiques).
3. **Le temps comme ressource physique (Le Sablier 24h)** : Une journée n'est pas une liste infinie de cases à cocher. C'est un sablier fini de 24 heures, pré-calibré sur un socle réaliste (ex. `7h Sommeil` + `6h Travail`), dont on vient remplir visuellement le temps restant sans friction.
4. **Zéro friction d'entrée** : Lancer une session de focus ou remplir sa journée doit prendre moins de 5 secondes et 1 à 2 taps.
5. **Bienveillance radicale** : Aucune punition si une journée est incomplète, pas de "streak brisée" traumatisante. On valorise la constance sur l'année, pas la perfection absolue.

---

## 2. Direction Artistique & Identité Sensorielle

### 2.1 Esthétique globale
- **Toile de fond** : Mode sombre profond (obsidienne / ardoise nocturne), contrastes doux, typographie géométrique lisible pour l'UI et monospace précise pour les chiffres/timers.
- **Touches chromatiques fonctionnelles** : Chaque catégorie de vie possède sa couleur signature et son halo d'ambiance discret qui teinte l'écran de Focus.
- **Contraste maîtrisé "Minimaliste × Pixel RPG"** : L'habillage de l'application reste moderne, épuré et adulte, tandis que les éléments de récompense et, à terme, l'**avatar animé** adoptent un style **pixel-art soigné et expressif**, rappelant les boucles de farming apaisantes des jeux indépendants.

### 2.2 Signature sensorielle (Son & Haptique)
- **Sons synthétiques doux** (désactivables en 1 tap) : tintement cristallin de pièce lors d'un drop de farming, accord apaisant en début de pause, fanfare courte et propre en fin de mission.
- **Retours haptiques mobiles** : micro-vibration subtile sur chaque validation, pulse léger lors des récompenses et de la fin d'un bloc Pomodoro.

---

## 3. Architecture Fonctionnelle (Cœur de l'Application)

L'application mobile s'articule autour d'une navigation basse flottante, discrète et limitée à **3 onglets en V1** (extensible à **4 maximum** avec l'arrivée du mode Co-working).

### 3.1 Onglet 1 (Écran par défaut) : `Focus`
C'est le cœur de l'application. À l'ouverture, l'utilisateur est immédiatement plongé dans son action actuelle, sans bruit parasite.

- **Aperçu discret de la journée (en haut)** :
  - Une barre fine de 24h indiquant le remplissage global du jour.
  - Des pilules horizontales discrètes représentant les autres sabliers/tâches du jour pour basculer d'une tâche à l'autre en un tap.
- **Scène centrale de Focus & Farming** :
  - Sélecteur discret de rythme : **Pomodoro classique (25 min Focus / 5 min Pause)** avec indicateur visuel des étapes (cycles), ou **Mode Continu** (durée complète du bloc).
  - Sablier animé et anneau de progression fluides.
  - **Mécanique de Farming active** : Pendant que le timer tourne, des récompenses propres à la catégorie s'accumulent périodiquement avec animations flottantes (`+🪙` Travail, `+⚡` Sport, `+💎` Apprentissage, `+⭐` Corvées, `+❤️` Perso, `+🌿` Pause/Détente).
  - *Évolution V2 (Avatar Pixel-Art)* : Le centre de la scène accueille l'avatar personnalisable pixelisé en train d'exécuter l'action correspondante (taper sur un clavier, courir, soulever des poids, lire, faire le ménage, se reposer au coin du feu pendant la pause).
- **Contrôles minimalistes (en bas)** :
  - Un seul bouton dominant : **Lancer / Pause**.
  - Deux actions secondaires discrètes : **Passer à l'étape suivante** (Focus ↔ Pause 5m) et **Valider la mission** (déclenche le coffre de récompense de fin de tâche).

### 3.2 Onglet 2 : `Journée` (Calendrier & Sablier 24h)
L'atelier rapide pour structurer sa journée et combattre la cécité temporelle.

- **Ruban hebdomadaire compact** : Navigation rapide sur les 7 jours de la semaine (avec indicateur discret d'avancement par jour) + retour instantané à "Aujourd'hui".
- **Le Sablier 24h interactif** :
  - Pré-rempli automatiquement chaque jour avec les socles configurables par l'utilisateur (par défaut : **7h de Sommeil**, **6h de Travail**), ajustables par paliers rapides (+/- 30 min).
  - L'ampoule supérieure matérialise le **temps libre restant à allouer** ; l'ampoule inférieure s'empile en couches colorées par catégorie.
- **Fill-up zéro friction** :
  - Bulles d'ajout rapide en 1 tap pour combler le temps restant (`Sport 1h`, `Corvées 30m`, `Apprendre 1h`, `Perso 1h`, `Détente 1h30`, etc.).
  - Édition rapide via panneau coulissant (*bottom sheet*) : titre, catégorie, durée par curseur ou raccourcis.
- **Liste aérée des missions du jour** : Validation directe en 1 tap, édition au tap, ou bouton lecture direct pour basculer la tâche sur l'écran `Focus`.

### 3.3 Onglet 3 : `Stats` (Visualisation du Temps & Constance)
Donner un sentiment de fierté tangible sur le temps investi, sans transformer l'écran en tableau Excel.

- **Sous-vue Semaine & Jour** :
  - Indicateurs clés épurés : temps moyen rempli par jour, taux de complétion de la semaine.
  - Graphique en barres empilées sur 7 jours (échelle 24h) colorées par catégorie, interactif au toucher pour inspecter ou ouvrir un jour précis.
  - Répartition visuelle du temps par catégorie sur la journée sélectionnée.
- **Sous-vue Année (365 jours)** :
  - Carte de chaleur (*heatmap*) annuelle filtrable par catégorie (Tout, Travail, Sport, Apprentissage, Corvées, etc.).
  - Évolution mensuelle synthétique sur les 12 mois pour visualiser la régularité long terme.

---

## 4. Roadmap Produit (Évolution Progressive)

L'application doit d'abord être irréprochable en **solo**. Les briques supplémentaires viennent enrichir l'expérience sans jamais alourdir le socle.

### Phase 1 — Core Solo Anti-ADHD (MVP)
- Écrans `Focus` (Pomodoro 25/5 + Continu + animations de farming), `Journée` (Sablier 24h socle 7h/6h + fill-up rapide), `Stats` (Jour, Catégories, Semaine, Année 365j).
- Stockage local fluide (*offline-first*), notifications de fin de cycle, haptique et sons doux.
- Paramétrage des durées par défaut (sommeil, travail, durées Pomodoro).

### Phase 2 — L'Avatar Pixel-Art & Économie de Loot
- **Avatar personnalisable pixelisé** intégré directement dans la DA sombre et épurée de l'écran Focus.
- **États animés contextuels** : L'avatar change automatiquement d'animation et de décor miniature selon la catégorie active (bureau/écran pour le Travail, tapis/course pour le Sport, livres pour l'Apprentissage, balai/boîte pour les Corvées, café/hamac pour la Pause 5 min).
- **Utilité des ressources récoltées** : Les `+🪙`, `+⚡`, `+💎`, `+⭐` accumulés servent à débloquer des cosmétiques pixel-art (tenues, accessoires, familiers de bureau, thèmes de décor minimalistes) — jamais de pay-to-win, uniquement de la récompense intrinsèque liée à l'effort réel.

### Phase 3 — Écosystème Connecté (Intégrations Self-Improvement)
Réduire encore la saisie manuelle en synchronisant automatiquement les efforts déjà suivis ailleurs :
- **Sport & Santé** : Strava (courses, vélo, séances), Apple Health / Health Connect (sommeil réel pour calibrer automatiquement le sablier `7h Sommeil`, pas/sport).
- **Travail & Organisation** : Calendriers (Google Calendar / Apple Calendar) en lecture légère pour pré-remplir les blocs incontournables.
- **Effet dans l'app** : Une sortie Strava de 45 min s'injecte automatiquement dans le sablier du jour en catégorie `Sport`, valide le bloc et crédite les `+⚡` associés avec une animation de récompense à l'ouverture de l'app.

### Phase 4 — Co-working & Cercle d'Amis (Dernière priorité)
> **Positionnement** : Ce n'est PAS un réseau social classique. Pas de feed infini, pas de likes toxiques, pas de messagerie envahissante. C'est un **salon de co-working silencieux** (*body doubling* digital, très efficace pour le TDAH).

- **Onglet 4 optionnel (`Amis` / `Co-work`)** : Activé uniquement si l'utilisateur le souhaite.
- **Présence en direct (Body Doubling)** : Voir un petit cercle d'amis proches sous forme de leurs **avatars pixel-art** en train d'agir en temps réel ("Alex · Travaille depuis 18 min", "Sam · Fait du sport", "Léa · En pause").
- **Micro-encouragements discrets** : Envoyer une étincelle / un *high-five* silencieux qui déclenche une petite animation positive sur l'écran de son ami sans interrompre son focus.
- **Partage de stats choisies** : Partage de cartes visuelles épurées (résumé de semaine, heatmap annuelle, sablier d'une belle journée, séance Strava synchronisée) au sein du cercle ou vers l'extérieur.

---

## 5. Garde-fous Produit (Ce que ChronoDopa NE sera JAMAIS)

- **Jamais surchargé** : Aucun écran ne doit demander un effort d'analyse supérieur à 2 secondes.
- **Jamais culpabilisant** : Pas de messages passifs-agressifs, pas de compteurs rouges punitifs en cas d'oubli.
- **Jamais chronophage** : Le succès de l'app se mesure au temps passé *en Focus*, jamais au temps passé à scroller dans les menus ou les profils d'amis.
- **Jamais intrusif** : Le social reste strictement optionnel et isolé de l'écran Focus (hormis une présence passive ultra-discrète si l'utilisateur rejoint une session de co-working).