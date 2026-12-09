/**
 * Copies the shared data layer (src/shared) into the mobile app so the web app
 * and the phone app always run exactly the same rules.
 *
 *   npm run mobile:sync
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const from = path.join(root, 'src/shared')
const to = path.join(root, 'mobile/src/shared')
fs.mkdirSync(to, { recursive: true })
for (const file of fs.readdirSync(from)) {
  fs.copyFileSync(path.join(from, file), path.join(to, file))
}
console.log(`[mobile] synced ${fs.readdirSync(from).length} shared files -> mobile/src/shared`)
