import type { ConfigContext, ExpoConfig } from 'expo/config';

// docs/spec/01-overview-foundation.md §4. One config, three variants picked by EXPO_PUBLIC_APP_ENV, so a development,
// staging and production build can be installed side by side. Only publishable values are read here; secrets live in
// EAS environment variables (build-time) and EAS credentials (signing, push), never in this file.

type AppEnv = 'development' | 'staging' | 'production';

// Placeholders until the product name, bundle ids and deep-link scheme are locked (docs/spec/05-quality-delivery.md D1).
const BASE = {
  name: 'Rider Driver',
  slug: 'rider-driver',
  scheme: 'riderdriver',
  bundleId: 'bd.rider.driver',
};

const VARIANTS: Record<AppEnv, { nameSuffix: string; idSuffix: string; schemeSuffix: string }> = {
  development: { nameSuffix: ' (Dev)', idSuffix: '.dev', schemeSuffix: '-dev' },
  staging: { nameSuffix: ' (Staging)', idSuffix: '.staging', schemeSuffix: '-staging' },
  production: { nameSuffix: '', idSuffix: '', schemeSuffix: '' },
};

function appEnv(): AppEnv {
  const value = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';
  if (value === 'development' || value === 'staging' || value === 'production') return value;
  throw new Error(`EXPO_PUBLIC_APP_ENV must be development, staging or production (got "${value}").`);
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const env = appEnv();
  const variant = VARIANTS[env];
  const bundleId = BASE.bundleId + variant.idSuffix;
  const easProjectId = process.env.EAS_PROJECT_ID;
  // Store publishing (all optional locally, set as EAS environment variables for store builds):
  // EXPO_OWNER: Expo account or organisation that owns the project; APPLE_TEAM_ID: Apple Developer team;
  // GOOGLE_SERVICES_JSON: EAS *file* variable holding google-services.json (Firebase), needed for Android push (FCM v1).
  const owner = process.env.EXPO_OWNER;
  const appleTeamId = process.env.APPLE_TEAM_ID;
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;

  return {
    ...config,
    name: BASE.name + variant.nameSuffix,
    slug: BASE.slug,
    ...(owner ? { owner } : {}),
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: BASE.scheme + variant.schemeSuffix,
    userInterfaceStyle: 'automatic',
    runtimeVersion: { policy: 'appVersion' },
    updates: easProjectId ? { url: `https://u.expo.dev/${easProjectId}` } : undefined,
    ios: {
      bundleIdentifier: bundleId,
      ...(appleTeamId ? { appleTeamId } : {}),
      supportsTablet: false,
      icon: './assets/expo.icon',
      infoPlist: {
        CFBundleAllowMixedLocalizations: true,
        UIBackgroundModes: ['location', 'remote-notification'],
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: bundleId,
      ...(googleServicesFile ? { googleServicesFile } : {}),
      adaptiveIcon: {
        backgroundColor: '#0B3B2E',
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      // Drivers share location while online, also with the screen off (spec §11). Microphone is not used.
      permissions: ['android.permission.FOREGROUND_SERVICE', 'android.permission.FOREGROUND_SERVICE_LOCATION', 'android.permission.WAKE_LOCK'],
      blockedPermissions: ['android.permission.RECORD_AUDIO'],
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#0B3B2E',
          image: './assets/images/splash-icon.png',
          imageWidth: 76,
        },
      ],
      'expo-secure-store',
      ['expo-localization', { supportedLocales: { ios: ['en', 'bn'], android: ['en', 'bn'] } }],
      [
        '@sentry/react-native',
        {
          organization: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
        },
      ],
      'expo-updates',
      '@maplibre/maplibre-react-native',
      ['expo-notifications', { color: '#0B3B2E', defaultChannel: 'offers' }],
      [
        'expo-image-picker',
        {
          photosPermission: 'Choose a photo of a document or a safety report.',
          cameraPermission: 'Take photos of your licence, vehicle documents and safety reports.',
          microphonePermission: false,
        },
      ],
      ['expo-camera', { cameraPermission: 'Take photos of your licence and vehicle documents.', microphonePermission: false, recordAudioAndroid: false }],
      'expo-audio',
      [
        'expo-location',
        {
          // Spec §11: location is shared only while online or on a trip, with a persistent notification on Android.
          locationAlwaysAndWhenInUsePermission:
            'While you are online, your location is used to send you nearby rides, show your position to your passenger and measure the trip, even when the app is closed. It is never collected while you are offline.',
          locationWhenInUsePermission: 'Your location is used to send you nearby rides and guide you to the pickup.',
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      appEnv: env,
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    },
  };
};
