/**
 * Builds the Expo (Expo Go) mobile app next to the web app.
 *
 *   npm run mobile:setup
 *
 * It creates ./fixmate-mobile with the official Expo template (so the package
 * versions always match the current Expo Go app), installs the three libraries
 * FixMate needs, copies in the FixMate screens, and fills in your Supabase keys
 * from the web app's .env so you only enter them once.
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const appDir = path.join(root, 'fixmate-mobile')

function run(cmd, args, cwd = root) {
  console.log(`\n> ${cmd} ${args.join(' ')}`)
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: true })
  if (r.status !== 0) {
    console.error(`\n[mobile] "${cmd} ${args.join(' ')}" failed. Check your internet connection and try again.\n`)
    process.exit(r.status || 1)
  }
}

// keep the shared data layer identical to the web app
run('node', ['scripts/sync-mobile.mjs'])

if (!fs.existsSync(path.join(appDir, 'package.json'))) {
  run('npx', ['create-expo-app@latest', 'fixmate-mobile', '--template', 'blank-typescript', '--yes'])
} else {
  console.log('\n[mobile] fixmate-mobile already exists - updating the FixMate screens in it')
}

run('npx', ['expo', 'install', '@supabase/supabase-js', '@react-native-async-storage/async-storage', 'react-native-url-polyfill'], appDir)

fs.cpSync(path.join(root, 'mobile/src'), path.join(appDir, 'src'), { recursive: true })
fs.copyFileSync(path.join(root, 'mobile/App.tsx'), path.join(appDir, 'App.tsx'))

// Reuse the web app's Supabase keys.
const envPath = path.join(appDir, '.env')
if (!fs.existsSync(envPath)) {
  let url = 'https://YOUR-PROJECT.supabase.co'
  let key = 'YOUR-ANON-OR-PUBLISHABLE-KEY'
  try {
    const web = fs.readFileSync(path.join(root, '.env'), 'utf8')
    url = /^VITE_SUPABASE_URL=(.+)$/m.exec(web)?.[1]?.trim() || url
    key = /^VITE_SUPABASE_(?:ANON|PUBLISHABLE)_KEY=(.+)$/m.exec(web)?.[1]?.trim() || key
  } catch { /* no web .env yet */ }
  fs.writeFileSync(envPath, `EXPO_PUBLIC_SUPABASE_URL=${url}\nEXPO_PUBLIC_SUPABASE_ANON_KEY=${key}\n`)
  console.log('\n[mobile] wrote fixmate-mobile/.env' + (url.includes('YOUR-PROJECT') ? ' - open it and paste your Supabase keys' : ' from your web .env'))
}

// Settings for building an installable Android APK with EAS Build (see SUPABASE-SETUP.md, Part D).
function readEnv() {
  const out = {}
  try {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
      if (m) out[m[1]] = m[2].trim()
    }
  } catch { /* no env */ }
  return out
}
const env = readEnv()
fs.writeFileSync(path.join(appDir, 'eas.json'), JSON.stringify({
  cli: { appVersionSource: 'remote' },
  build: {
    preview: {
      distribution: 'internal',
      android: { buildType: 'apk' },
      // These two values are public by design (the anon key is protected by row level security).
      env: {
        EXPO_PUBLIC_SUPABASE_URL: env.EXPO_PUBLIC_SUPABASE_URL || '',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
      },
    },
  },
}, null, 2) + '\n')

try {
  const appJsonPath = path.join(appDir, 'app.json')
  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'))
  appJson.expo.name = 'FixMate'
  appJson.expo.android = { ...(appJson.expo.android || {}), package: 'com.fixmate.app' }
  appJson.expo.ios = { ...(appJson.expo.ios || {}), bundleIdentifier: 'com.fixmate.app' }
  fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n')
} catch { /* app.json shape differs - set android.package yourself */ }

console.log(`
  Mobile app ready.

    cd fixmate-mobile
    npx expo start -c

  Then scan the QR code with the Expo Go app (phone and laptop on the same Wi-Fi).
`)
