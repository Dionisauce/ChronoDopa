# ChronoDopa

> **Rendre le temps tangible et transformer l'effort ingrat en "farming" satisfaisant, dans un sanctuaire visuel ultra-calme.**

Application mobile anti-TDAH construite en **React Native (Expo SDK 58 + TypeScript)**, locale-first (**SQLite**), pensée pour le calme en surface et la micro-dopamine immédiate.

## Spécifications

- [Spécification Produit & Idéologie](docs/spec_produit_id_ologie_fonctionnelle_chronodopa.md)
- [Spécification de Build & Architecture](docs/spec_de_build_architecture_agentic_chronodopa_mobile.md)

## Architecture

```text
src/
  app/          # Expo Router screens (Focus, Journée, Stats)
  components/   # TopBar, FloatingTabBar, ObsidianCard, ScreenShell
  theme/        # Palette Obsidienne (#0B0E14), polices Inter & JetBrains Mono
  domain/       # Entités V1 -> V4, catégories sémantiques, feature flags
  engines/      # Moteurs métier purs (DayBudgetEngine, ...)
  data/         # Couche SQLite locale & repositories
  state/        # AppContext réactif
```

## Développement Local (Android + Émulateur)

### Prérequis
- Node.js 24+
- JDK 17 (`JAVA_HOME`)
- Google `android` CLI & Android SDK (`ANDROID_HOME`)

### Démarrer l'émulateur smartphone
```bash
android emulator start medium_phone
```

### Lancer en mode développement (Fast Refresh)
```bash
npm install
npm run android
```

### Compiler un APK autonome localement
```bash
npm run build:apk:local
# Sortie : android/app/build/outputs/apk/release/app-release.apk
```

### Installer l'APK sur l'émulateur ou un téléphone USB
```bash
android install --apks=android/app/build/outputs/apk/release/app-release.apk
```

## Qualité & CI/CD

- `npm run typecheck` — Vérification TypeScript stricte
- `npm run lint` — ESLint (`eslint-config-expo`)
- `npm test` — Tests unitaires Jest
- **GitHub Actions** compile automatiquement un `.apk` autonome téléchargeable à chaque push sur `main`, et publie une GitHub Release sur chaque tag `v*`.
