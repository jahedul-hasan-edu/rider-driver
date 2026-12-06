# Rider Driver

Driver app: Expo SDK 58 / React Native. It talks to the `rider-admin` REST API (`/api/v1`) and uses Supabase only for
sign-in, Realtime offers and document uploads. Spec: [docs/spec](docs/spec).

## Requirements

- Node 22+ and npm
- To build Android locally: JDK 17, plus Android Studio with the SDK, Platform-Tools, an emulator and at least one AVD
- A running `rider-admin` backend (see its README)

Expo Go can't run this app. Background location, the camera and audio need a **development build**.

## Configure

```bash
npm install
cp .env.example .env.local     # or: npx eas-cli@latest env:pull --environment development
```

| Variable | Value |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | `http://10.0.2.2:3000/api/v1` (emulator to local backend), or the hosted URL |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The same project the backend uses. For the local stack, run `pnpm exec supabase status` in `rider-admin` |
| `EXPO_PUBLIC_MAP_STYLE_URL` | Defaults to OpenFreeMap |
| `EXPO_PUBLIC_PHONE_SIGN_IN` | `true` to offer phone sign-in. Codes arrive on WhatsApp; locally they are printed in the backend log. Email codes always work |
| `EXPO_PUBLIC_APP_ENV` | `development`, `staging` or `production` |

Never put a secret behind an `EXPO_PUBLIC_` name; `npm run check` blocks it. Restart Metro after changing any value.

## Run

```bash
npx expo run:android      # first run: builds and installs the dev build, then starts Metro (several minutes)
npm start                 # later runs, when native code hasn't changed (press "a")
```

Sign in with `rider@yopmail.com`, the backend's demo driver, using the 6-digit email code. When the backend runs locally,
the code arrives in Mailpit at http://127.0.0.1:54324.

**If something goes wrong**
- No device found: start the emulator and check that `adb devices` lists it as `device`.
- SDK location not found: set `ANDROID_HOME` to your Android SDK folder.
- Native config or a plugin changed: run `npx expo prebuild --platform android --clean`.
- Stale bundle: run `npx expo start --clear`.
- The app can't reach the API: check `EXPO_PUBLIC_API_BASE_URL` and that the backend is running, then restart Metro.

## Builds and store release

EAS builds every variant from `app.config.ts`. `EXPO_PUBLIC_APP_ENV` picks the name, app id and deep-link scheme, so all three can be installed side by side.

| Profile | Use | Output | App id |
|---|---|---|---|
| `development` | Dev client | APK | `bd.rider.driver.dev` |
| `preview` | QA builds, installed directly | APK / internal iOS | `bd.rider.driver.staging` |
| `production` | Play Store / App Store | AAB / IPA, build number auto-incremented | `bd.rider.driver` |

**One-time setup**
1. Run `npx eas-cli@latest login`, then `npx eas-cli@latest init`. Put the project id in the EAS variable `EAS_PROJECT_ID`, and set `EXPO_OWNER` if the project belongs to an organisation.
2. Set the EAS environment variables (`development`, `preview` and `production`):
   - all `EXPO_PUBLIC_*` values
   - `SENTRY_*`
   - `APPLE_TEAM_ID`
   - `GOOGLE_SERVICES_JSON`, a **file** variable holding `google-services.json` from Firebase. Without it, Android push doesn't work.
3. Signing: run `npx eas-cli@latest credentials`. EAS creates and stores the Android keystore and the iOS certificates and profiles. Upload the FCM V1 service-account key and the APNs key there too.
4. Create the store listings: a Play Console app for `bd.rider.driver`, and an App Store Connect app with the same bundle id.
   - **Play Store:** upload the first AAB by hand in Play Console. Google requires that before `eas submit` can upload. Then add the Play service-account key in `eas credentials`.
   - **App Store:** add `"ios": { "ascAppId": "<App Store Connect app id>", "appleTeamId": "<team>" }` to `submit.production` in `eas.json`, or let `eas submit` ask the first time.

**Release**
```bash
npm run build:prod:android     # or build:prod:ios / build:prod
npm run submit:android         # latest build → Play internal testing track
npm run submit:ios             # latest build → TestFlight
```

JavaScript-only fixes can ship without a store release, as an over-the-air update: `npx eas-cli@latest update --channel production`. Updates reach only builds with the same app `version` (`runtimeVersion: appVersion`), so bump `version` in `app.config.ts` whenever native code changes.

## Checks

```bash
npm run check             # typecheck, lint, env scan, i18n, Jest
```

## Layout

```
src/app/        Expo Router screens: (auth), (onboarding), (gate), (app)
src/api/        API client and endpoint functions with response schemas
src/features/   driving, location tracking, documents, trip flow …
src/i18n/       en / bn strings
src/ui/, src/theme/   design system
```
