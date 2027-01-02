// Gets Google's messaging library (firebase-messaging and what it needs) for the build. libraries.json lists the exact files.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { inflateRawSync } from 'node:zlib'

// Classes that Android starts by their name in AndroidManifest.xml. The shrinker would rename or remove them.
const KEEP = [
  '-keep class com.kindword.app.** { *; }',
  '-keep class com.google.firebase.components.ComponentDiscoveryService { *; }',
  '-keep class * implements com.google.firebase.components.ComponentRegistrar { *; }',
  '-keep class com.google.firebase.iid.FirebaseInstanceIdReceiver { *; }',
]
const SHOPS = ['https://dl.google.com/dl/android/maven2/', 'https://repo1.maven.org/maven2/']
const list = JSON.parse(readFileSync(join(import.meta.dirname, 'libraries.json'), 'utf8'))

async function download(path, hash) {
  for (const shop of SHOPS) {
    const answer = await fetch(shop + path)
    if (!answer.ok) continue
    const data = Buffer.from(await answer.arrayBuffer())
    if (createHash('sha256').update(data).digest('hex') !== hash) throw new Error(path + ' is not the expected file.')
    return data
  }
  throw new Error('Could not download ' + path)
}

/** One file out of a zip, or nothing. */
function unzip(zip, wanted) {
  const end = zip.lastIndexOf(Buffer.from([80, 75, 5, 6]))
  let at = zip.readUInt32LE(end + 16)
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    const size = zip.readUInt32LE(at + 20), name = zip.readUInt16LE(at + 28), start = zip.readUInt32LE(at + 42)
    if (zip.toString('utf8', at + 46, at + 46 + name) === wanted) {
      const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28)
      const data = zip.subarray(from, from + size)
      return zip.readUInt16LE(at + 10) ? inflateRawSync(data) : data
    }
    at += 46 + name + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32)
  }
}

/** The jar files of the libraries, and a file with what the shrinker must keep. Downloads them once. */
export async function libraries(folder) {
  mkdirSync(folder, { recursive: true })
  const keep = []
  const jars = await Promise.all(Object.entries(list).map(async ([path, hash]) => {
    const name = basename(path).replace(/\.(aar|jar)$/, '')
    const jar = join(folder, name + '.jar'), rules = join(folder, name + '.txt')
    if (!existsSync(rules)) {
      const data = await download(path, hash)
      const isJar = path.endsWith('.jar')
      const code = isJar ? data : unzip(data, 'classes.jar')
      if (code) writeFileSync(jar, code)
      writeFileSync(rules, (!isJar && unzip(data, 'proguard.txt')) || '')
    }
    keep.push(readFileSync(rules, 'utf8'))
    return existsSync(jar) ? jar : null
  }))
  const rules = join(folder, 'keep.pro')
  writeFileSync(rules, [...keep, ...KEEP, '-ignorewarnings', '-dontwarn **'].join('\n'))
  return { jars: jars.filter(Boolean), rules }
}
