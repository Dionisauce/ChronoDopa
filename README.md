# ChronoDopa

> **Rendre le temps tangible et transformer l'effort ingrat en "farming" satisfaisant, dans un sanctuaire visuel ultra-calme.**

Application mobile anti-TDAH construite en **React Native (Expo SDK 58 + TypeScript)**, 100 % **local-first (SQLite)**, intégrant les 7 jalons de la roadmap : **Focus Pomodoro/Continu & Farming RPG**, **Sablier 24h**, **Stats 7j & Heatmap 365j**, **Avatar Pixel-Art 24×24 & Boutique Cosmétique**, **Connecteurs externes (Strava, Santé, Agenda)**, et **Salon Co-work silencieux opt-in**.

## Documentation & Roadmap

- [Suivi des Jalons (1 → 7)](docs/ROADMAP.md)
- [Spécification Produit & Idéologie](docs/spec_produit_id_ologie_fonctionnelle_chronodopa.md)
- [Spécification de Build & Architecture](docs/spec_de_build_architecture_agentic_chronodopa_mobile.md)

## Architecture

```text
src/
  app/(tabs)/     # Expo Router screens: Focus, Journée, Stats, Co-work (opt-in)
  components/     # TopBar, FloatingTabBar, SettingsSheet, day/, focus/, stats/, avatar/, integrations/, cowork/
  theme/          # Palette Obsidienne (#0B0E14), Inter & JetBrains Mono
  domain/         # Entités V1 -> V4, catégories sémantiques, catalogue cosmétique, feature flags
  engines/        # Moteurs métier purs (DayBudgetEngine, FocusEngine, StatsAggregator)
  data/           # SQLite local-first & repositories
  integrations/   # ActivityImportAdapter (Strava, Health Connect, Calendar) & syncEngine
  cowork/         # Présence silencieuse & cartes de stats partageables
  services/       # Sons synthétisés (expo-audio) & notifications locales (expo-notifications)
  state/          # AppContext & FocusContext (résistant à l'arrière-plan)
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

### Compiler un APK autonome localement
```bash
npm run build:apk:local
# Sortie : android/app/build/outputs/apk/release/app-release.apk
```

### Installer l'APK sur l'émulateur ou un téléphone USB
```bash
android install --apks=android/app/build/outputs/apk/release/app-release.apk
```

## Configuration des Connecteurs Live (Optionnel)

L'application fonctionne **100 % hors ligne** avec des modes démo locaux pour les connecteurs et le salon Co-work. Pour activer les intégrations externes réelles, renseigner ces variables dans un fichier `.env` local (ou GitHub Secrets) :

| Variable | Usage |
| :--- | :--- |
| `EXPO_PUBLIC_STRAVA_CLIENT_ID` | ID client de votre Strava Developer App (`chronodopa://strava-callback`) |
| `EXPO_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID` | ID OAuth lecture seule Google Calendar |
| `EXPO_PUBLIC_COWORK_CLOUD_URL` | Endpoint Realtime (Supabase / Firebase) pour la présence amis multi-appareils |

## Qualité & CI/CD

- `npm run typecheck` — TypeScript strict
- `npm run lint` — ESLint (`eslint-config-expo`)
- `npm test` — Tests unitaires Jest
- **GitHub Actions** exécute la CI et compile automatiquement un `.apk` autonome téléchargeable à chaque push sur `main` (et publie une GitHub Release sur chaque tag `v*`).
