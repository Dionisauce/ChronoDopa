# ChronoDopa — Spécification de Build (Prête pour IDE Agentic)

> **Objectif** : Fournir à un IDE agentic un cahier des charges clair, structuré et modulaire pour concevoir et bâtir l'application mobile **ChronoDopa** de manière itérative, en commençant par un MVP V1 solide tout en préparant proprement les extensions V2 (Avatar Pixel), V3 (Intégrations Strava/Santé) et V4 (Co-working).

---

## 1. Principes d'Ingénierie & Choix Recommandés

- **Approche Mobile-First & Local-First** :
  - L'application doit fonctionner à 100 % hors ligne pour toute la V1 et V2 (aucun compte requis pour démarrer, latence zéro).
  - La persistance locale doit être rapide, structurée et prête pour une future synchronisation cloud optionnelle (Phase 4).
- **Stack Mobile Suggérée** *(à confirmer au démarrage avec l'utilisateur)* :
  - **React Native (Expo)** + TypeScript + animations fluides 60fps (Reanimated / Skia ou SVG animé) + haptique native (`expo-haptics`) + audio léger + stockage local (`SQLite` ou `MMKV`).
  - *Alternative* : Flutter (Dart) avec CustomPainter/Flame pour l'intégration future fluide de l'avatar pixel-art.
- **Architecture Découplée par Domaines** :
  - Séparer strictement : `UI / Présentation`, `Moteurs Métier` (Sablier 24h, Machine à états Focus/Pomodoro, Moteur de Loot, Agrégateur de Stats), et `Couche Données / Adaptateurs` (Stockage local, puis connecteurs externes V3 et présence temps réel V4).

---

## 2. Système de Design & Règles UI Strictes

### 2.1 Contraintes visuelles impératives
- **Budget cognitif par écran** : Maximum 3 blocs d'information visibles simultanément sans scroll sur l'écran `Focus`.
- **Navigation** : Barre inférieure flottante, 3 onglets en V1 (`Focus`, `Journée`, `Stats`). Le 4e onglet (`Co-work`) est caché derrière un *feature flag* jusqu'à la Phase 4.
- **Palette** :
  - Fond principal : `#0B0E14` (Obsidienne)
  - Surfaces cartes : `#121620` (opacité translucide + bordure `rgba(255,255,255,0.06)`)
  - Couleurs sémantiques par catégorie :
    - `work` : `#38BDF8` (Bleu ciel) · Loot : `🪙` (Pièces)
    - `learning` : `#A78BFA` (Lavande) · Loot : `💎` (Cristaux)
    - `sport` : `#34D399` (Émeraude) · Loot : `⚡` (Énergie)
    - `chores` : `#FBBF24` (Ambre) · Loot : `⭐` (Étoiles)
    - `personal` : `#F472B6` (Rose doux) · Loot : `❤️` (Vitalité)
    - `fun` : `#C084FC` (Violet doux) · Loot : `🌿` (Mana)
    - `sleep` : `#6366F1` (Indigo) · Loot : `🌙` (Repos)
- **Typographie** : Sans-serif géométrique propre (`Inter`) pour les libellés ; Monospace (`JetBrains Mono`) obligatoire pour tous les compteurs, durées et timers afin d'éviter tout saut de largeur lors du décompte.

### 2.2 Animations & Micro-interactions requises
- **Sablier** : Écoulement fluide du sable dans l'ampoule supérieure vers l'ampoule inférieure, filet de sable animé uniquement en état `RUNNING`.
- **Farming Loot** : Particules légères + badge flottant (`+1 🪙`) qui monte et disparaît en fondu au-dessus de la scène centrale, accompagné d'un micro-rebond du compteur de portefeuille en haut d'écran et d'un léger retour haptique.
- **Transitions d'écrans** : Douces, sans rechargement brutal. L'état du timer Focus doit survivre aux changements d'onglets et au passage de l'app en arrière-plan (calcul basé sur les timestamps réels, jamais uniquement sur un compteur `setInterval`).

---

## 3. Modèle de Données Conceptuel (Évolutif V1 → V4)

Concevoir les entités dès la V1 avec des identifiants UUID et des champs d'extension propres pour éviter toute migration destructrice.

### 3.1 Entités V1 (Obligatoires)
- **`UserSettings`** :
  - `defaultSleepHours` (défaut: `7`)
  - `defaultWorkHours` (défaut: `6`)
  - `pomodoroWorkMinutes` (défaut: `25`)
  - `pomodoroBreakMinutes` (défaut: `5`)
  - `soundEnabled` (bool)
  - `hapticsEnabled` (bool)
- **`Category`** :
  - `id`, `label`, `icon`, `colorHex`, `lootType`, `lootIcon`, `isFoundation` (bool)
- **`DayPlan`** (clé unique : `YYYY-MM-DD`) :
  - `dateKey`
  - `tasks`: liste ordonnée de `TaskBlock`
  - *Note* : Un `DayPlan` non encore visité s'initialise paresseusement avec les socles configurés (`Sommeil` + `Travail`).
- **`TaskBlock`** :
  - `id`, `dateKey`, `title`, `categoryId`, `plannedMinutes` (multiples de 15 min), `loggedFocusMinutes`, `status` (`pending` | `in_progress` | `completed`), `isFoundation` (`sleep` | `work` | `null`), `source` (`manual` | `strava` | `health` | `calendar` — prêt pour V3), `externalId` (nullable, V3).
- **`FocusSession`** :
  - `id`, `taskId`, `mode` (`pomodoro` | `flow`), `startedAt`, `endedAt`, `effectiveFocusSeconds`, `completedPomodoros`, `lootEarned`, `lootType`.
- **`LootWallet`** :
  - `balancesByLootType` (map `lootType -> integer`), `totalLifetimeLoot`.

### 3.2 Entités Réservées (Contrats prêts pour V2 / V3 / V4)
- **`AvatarProfile` (V2)** : `spritePackId`, `equippedItems[]`, `unlockedItems[]`, `currentActivityAnimation` (mappé automatiquement sur `categoryId` + état `break`/`idle`).
- **`ExternalConnection` (V3)** : `provider` (`strava` | `apple_health` | `health_connect` | `google_calendar`), `status`, `lastSyncedAt`, `categoryMapping`.
- **`CoworkRoom` & `FriendPresence` (V4)** : `userId`, `displayName`, `avatarSnapshot`, `currentCategoryId`, `sessionStartedAt`, `isInBreak`, `visibilityMode` (`friends` | `private`).

---

## 4. Spécification Détaillée des Moteurs Métier

### 4.1 Moteur Sablier 24h (`DayBudgetEngine`)
- **Capacité de référence** : `1440 minutes` (24h).
- **Calculs** :
  - `allocatedMinutes = sum(task.plannedMinutes)`
  - `freeMinutes = max(0, 1440 - allocatedMinutes)`
  - `overflowMinutes = max(0, allocatedMinutes - 1440)` (si l'utilisateur dépasse 24h, l'UI l'indique calmement sans bloquer la saisie).
- **Règle d'affichage** :
  - Ampoule haute = proportion de `freeMinutes / 1440`.
  - Ampoule basse = couches empilées par catégorie dans un ordre visuel stable (`sleep` à la base, puis `work`, `sport`, `chores`, `learning`, `personal`, `fun`).

### 4.2 Machine à États Focus & Pomodoro (`FocusEngine`)
- **États** : `IDLE` → `RUNNING_WORK` ↔ `PAUSED_WORK` → `STAGE_COMPLETE` → `RUNNING_BREAK` ↔ `PAUSED_BREAK` → `NEXT_CYCLE`.
- **Gestion Arrière-plan Mobile (CRITIQUE)** :
  - À chaque `start()`, stocker `targetEndTimestamp = now + remainingSeconds * 1000`.
  - Au retour au premier plan (*AppState active*), recalculer `remainingSeconds` à partir de l'horloge système, créditer le loot accumulé pendant l'absence en un mini-récapitulatif satisfaisant ("+12 🪙 récoltés pendant ton focus !"), et programmer une notification locale pour `targetEndTimestamp`.
- **Cycles Pomodoro** :
  - Nombre de cycles suggéré automatiquement à partir de la durée de la tâche : `clamp(1, 6, round(plannedMinutes / 30))`.
  - Fin d'un bloc Focus 25m → Coffre bonus (`+15 loot`) + passage automatique en état prêt pour Pause 5m.
  - Fin de Pause 5m → Accord doux + incrémentation du cycle.
- **Moteur de Farming (`LootEngine`)** :
  - En état actif, déclenche un micro-drop visuel/sonore régulier (ex. toutes les 4 à 10 secondes lorsque l'écran est actif, ou en continu en arrière-plan avec un taux fixe par minute pour garantir l'équité).
  - *Anti-spam* : Le tap manuel sur le sablier reste optionnel et borné (micro-bonus ludique plafonné par minute pour ne pas transformer l'app en *clicker* distrayant).

### 4.3 Moteur de Statistiques (`StatsAggregator`)
- **Vue Jour** : Agrégation des durées par catégorie + taux de remplissage sur 24h + ratio de tâches validées.
- **Vue Semaine (Lun → Dim)** :
  - 7 colonnes empilées sur base 24h.
  - Moyenne journalière remplie + taux global de complétion de la semaine.
- **Vue Année (365 / 366 jours)** :
  - Grille calendrier 52–53 semaines × 7 jours.
  - Filtrage dynamique par `all` ou par `categoryId`.
  - Calcul de l'intensité (4 niveaux de couleur) basé sur le volume horaire et la complétion.
  - Agrégation mensuelle (12 barres) pour la lecture macro.

---

## 5. Plan d'Exécution par Jalons (Pour l'IDE Agentic)

Chaque jalon doit aboutir à une version compilable, testable sur émulateur/téléphone et validée visuellement avant de passer au suivant.

### Jalon 1 — Fondation, Design System & Navigation
- Initialiser le projet mobile, la palette Obsidienne, les polices (`Inter` + `JetBrains Mono`), le système de thèmes/couleurs de catégories et le stockage local.
- Mettre en place la barre de navigation flottante discrète à 3 onglets (`Focus`, `Journée`, `Stats`) + top bar épurée (Date, Compteur Loot, Toggle Son).
- **Critère d'acceptation** : Navigation fluide à 60fps entre les 3 écrans vides stylisés, respect strict de la sobriété visuelle.

### Jalon 2 — Onglet `Journée` & Sablier 24h Interactif
- Implémenter `DayBudgetEngine`, l'initialisation automatique (`7h Sommeil` + `6h Travail`) et les ajustements rapides (+/- 30m).
- Construire le composant SVG/Skia du Sablier 24h avec remplissage animé par couches.
- Ajouter le ruban de 7 jours, les raccourcis "Fill-up rapide" (1 tap), la liste aérée des missions et la *bottom sheet* d'ajout/édition/suppression.
- **Critère d'acceptation** : On peut planifier toute sa journée en moins de 15 secondes, fermer l'app, la rouvrir et retrouver ses données intactes.

### Jalon 3 — Onglet `Focus` (Cœur Pomodoro + Farming RPG)
- Construire l'overview discret des sabliers du jour en haut de page (barre 24h fine + pilules de switch rapide).
- Implémenter `FocusEngine` (modes `Pomodoro 25·5` et `Continu`, résistance à l'arrière-plan via timestamps, notifications locales de fin de cycle).
- Intégrer le sablier animé central, l'anneau de progression, les pastilles de cycles, le moteur visuel de drops (`+🪙`, `+⚡`, `+💎`...), les sons synthétisés et l'haptique.
- **Critère d'acceptation** : Démarrer un focus déclenche immédiatement une sensation ludique et apaisante ; verrouiller le téléphone puis revenir conserve un décompte exact et crédite le loot gagné.

### Jalon 4 — Onglet `Stats` (Jour, Semaine & Année 365j)
- Implémenter `StatsAggregator` et le sélecteur `Semaine | Année 365j`.
- Créer les barres empilées interactives sur 7 jours, la répartition par catégories du jour, la heatmap 365j filtrable par catégorie et le mini-graphe mensuel.
- Ajouter un mode "données de démonstration" optionnel en dev pour tester l'affichage annuel instantanément.
- **Critère d'acceptation** : Toucher un jour dans la semaine ou la heatmap affiche le détail et permet de sauter directement sur cette journée.

### Jalon 5 (V2) — Avatar Pixel-Art Animé & Boutique Cosmétique
- Remplacer ou enrichir le cœur de la scène Focus par un composant `PixelAvatarStage` (spritesheets pixel-art 32×32 ou 64×64 rendus sans flou / *nearest-neighbor*).
- Mapper chaque `categoryId` + état `break`/`idle` à une boucle d'animation dédiée (bureau, course, lecture, rangement, détente).
- Ajouter un tiroir discret de personnalisation accessible depuis le portefeuille de loot (déblocage de tenues/accessoires/décors avec les ressources farmées).

### Jalon 6 (V3) — Connecteurs Externes (Strava, Santé, Calendriers)
- Créer une interface générique `ActivityImportAdapter`.
- Implémenter le premier connecteur (ex. **Strava OAuth** pour importer automatiquement les séances en `TaskBlock` catégorie `sport` avec `source: 'strava'`, puis Apple Health / Health Connect pour le sommeil réel).
- Déclencher une carte de récompense discrète ("Séance Strava importée · +45 ⚡") à l'ouverture de l'app.

### Jalon 7 (V4) — Co-working & Cercle d'Amis (Optionnel)
- Ajouter l'authentification légère optionnelle et la synchro cloud (uniquement si l'utilisateur active le mode Amis).
- Activer le 4e onglet discret `Co-work` : liste visuelle des amis actifs (leur avatar pixel-art animé + catégorie en cours + durée), envoi de micro-encouragements silencieux, et générateur de cartes de stats partageables.