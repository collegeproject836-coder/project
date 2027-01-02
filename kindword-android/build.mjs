// Builds the Android apps listed in apps.json:  node build.mjs site   or   node build.mjs admin
// Needs a JDK and the Android SDK (build-tools and one platform). Set JAVA_HOME and ANDROID_HOME if yours are elsewhere.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { delimiter, join, resolve } from 'node:path'
import { libraries } from './libraries.mjs'

const here = import.meta.dirname
const site = resolve(here, '../kindword-react')
const which = process.argv[2]
const app = JSON.parse(readFileSync(join(here, 'apps.json'), 'utf8'))[which]
if (!app) throw new Error('Say which app to build: node build.mjs site, or node build.mjs admin')
// Set KINDWORD_BUILD to a folder on another drive if this one is full.
const out = join(process.env.KINDWORD_BUILD || join(here, 'build'), which)
const apk = resolve(here, '..', app.file)
const jdk = process.env.JAVA_HOME || 'D:/AndroidBuildTools/jdk'
const sdk = process.env.ANDROID_HOME || 'D:/AndroidBuildTools/sdk'
// The key proves that updates come from you. Keep it and its password safe, and never upload them.
const keyFile = process.env.KINDWORD_KEY || 'D:/android-keys/kindword-admin.properties'

const newest = (folder) => join(folder, readdirSync(folder).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1))
const tools = newest(join(sdk, 'build-tools'))
const androidJar = join(newest(join(sdk, 'platforms')), 'android.jar')
const exe = process.platform === 'win32' ? '.exe' : ''
const run = (command, args, options) => execFileSync(command, args, { stdio: 'inherit', ...options })
const java = (...args) => run(join(jdk, 'bin', 'java' + exe), args, { env: { ...process.env, KINDWORD_PASS: key.storePassword } })
const filesIn = (folder, ending) => readdirSync(folder, { recursive: true }).filter((f) => f.endsWith(ending)).map((f) => join(folder, f))

if (!existsSync(join(site, '.env'))) throw new Error('kindword-react/.env is missing, so the app would not know your Firebase project.')
const webKey = readFileSync(join(site, '.env'), 'utf8').match(/^VITE_FIREBASE_API_KEY=(.*)$/m)[1].trim().replace(/^"|"$/g, '')
const key = Object.fromEntries(readFileSync(keyFile, 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))

rmSync(out, { recursive: true, force: true })
for (const f of ['assets', 'classes', 'dex']) mkdirSync(join(out, f), { recursive: true })

console.log(`1. ${app.name} pages`)
run(process.execPath, [join(site, 'node_modules/vite/bin/vite.js'), 'build', '--mode', app.mode, '--outDir', join(out, 'assets/www'), '--emptyOutDir', '--logLevel', 'error'], { cwd: site })
rmSync(join(out, 'assets/www/admin'), { recursive: true, force: true }) // only for web hosts

console.log('2. App')
const manifest = readFileSync(join(here, 'AndroidManifest.xml'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, name) => (name === 'key' ? webKey : app[name]))
writeFileSync(join(out, 'AndroidManifest.xml'), manifest)
const resources = ['res', 'res-' + which].map((folder) => {
  const zip = join(out, folder + '.zip')
  run(join(tools, 'aapt2' + exe), ['compile', '--dir', join(here, folder), '-o', zip])
  return zip
})
run(join(tools, 'aapt2' + exe), ['link', '-o', join(out, 'app.apk'), '-I', androidJar, '--manifest', join(out, 'AndroidManifest.xml'), ...resources])
const { jars, rules } = await libraries(join(out, '../libraries'))
run(join(jdk, 'bin', 'javac' + exe), ['-nowarn', '-Xlint:-options', '-encoding', 'UTF-8', '-source', '8', '-target', '8', '-classpath', [androidJar, ...jars].join(delimiter), '-d', join(out, 'classes'), ...filesIn(join(here, 'java'), '.java')])
java('-cp', join(tools, 'lib/d8.jar'), 'com.android.tools.r8.R8', '--release', '--map-diagnostics', 'info', 'none', '--map-diagnostics', 'warning', 'none', '--pg-conf', rules, '--min-api', '26', '--lib', androidJar, '--output', join(out, 'dex'), ...filesIn(join(out, 'classes'), '.class'), ...jars)
run(join(jdk, 'bin', 'jar' + exe), ['--update', '--file', join(out, 'app.apk'), '-C', join(out, 'dex'), 'classes.dex', '-C', out, 'assets']) // aapt2 would store the pages with wrong paths on Windows
const inside = execFileSync(join(jdk, 'bin', 'jar' + exe), ['--list', '--file', join(out, 'app.apk')], { encoding: 'utf8' })
if (!inside.split(/\r?\n/).includes('assets/www/index.html')) throw new Error('The pages are missing from the app.')

console.log('3. Signing')
run(join(tools, 'zipalign' + exe), ['-f', '4', join(out, 'app.apk'), join(out, 'aligned.apk')])
java('-jar', join(tools, 'lib/apksigner.jar'), 'sign', '--ks', key.storeFile, '--ks-key-alias', key.keyAlias, '--ks-pass', 'env:KINDWORD_PASS', '--out', apk, join(out, 'aligned.apk'))
rmSync(out, { recursive: true, force: true })
rmSync(apk + '.idsig', { force: true })
console.log('Done: ' + apk)
