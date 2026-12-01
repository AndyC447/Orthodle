import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

function load(file, imports = {}, globals = {}) {
  const exports = {}
  const code = ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('exports', 'require', ...Object.keys(globals), code)(
    exports, name => imports[name], ...Object.values(globals),
  )
  return exports
}
const windows = load('../lib/impact-refresh.ts')
const snapshot = (users, extra = {}) => ({
  combinedDailyUsers: users, usersReached: users, uniqueUsers: users - 1,
  totalGuesses: users * 3, archiveGuesses: users * 2, countriesReached: 77,
  caseCount: 310, topCities: ['Philadelphia'], ...extra,
})
const flush = () => new Promise(resolve => setImmediate(resolve))

function harness(fetch) {
  const slots = []
  const effects = []
  let cursor = 0
  const window = Object.assign(new EventTarget(), { setTimeout: () => 1, clearTimeout() {} })
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  const hooks = load('../hooks/useImpactStats.ts', {
    react: {
      useState(initial) {
        const slot = cursor++
        if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial
        return [slots[slot], value => {
          slots[slot] = typeof value === 'function' ? value(slots[slot]) : value
        }]
      },
      useEffect(callback) { effects.push(callback) },
    },
    '@/lib/impact-refresh': windows,
  }, { fetch, window, document })
  return {
    window,
    mount() {
      cursor = 0
      effects.length = 0
      const hook = hooks.useImpactStats()
      effects.forEach(callback => callback())
      return hook
    },
    read() {
      cursor = 0
      return hooks.useImpactStats()
    },
  }
}

test('manual refresh posts admin credentials and immediately updates all displayed counters without a new GET', async () => {
  const calls = []
  const h = harness(async (url, init) => {
    calls.push({ url, init })
    if (init?.method === 'POST') {
      assert.deepEqual(JSON.parse(init.body), { password: 'admin-test' })
      assert.equal(init.cache, 'no-store')
      return Response.json(snapshot(120))
    }
    return Response.json(snapshot(100))
  })
  h.mount()
  await flush()
  assert.equal(h.read().metrics.combinedDailyUsers, 100)
  const refresh = h.read().refresh('admin-test')
  assert.equal(h.read().refreshing, true)
  await refresh
  assert.equal(h.read().refreshing, false)
  assert.deepEqual(h.read().metrics, snapshot(120))
  h.window.dispatchEvent(new Event('focus'))
  await flush()
  assert.equal(calls.length, 2)
})

test('a failed manual refresh preserves the last numbers and allows a retry', async () => {
  const h = harness(async (url, init) => init?.method === 'POST'
    ? Response.json({ error: 'Unlock admin to refresh the snapshot.' }, { status: 401 })
    : Response.json(snapshot(100)))
  h.mount()
  await flush()
  await assert.rejects(h.read().refresh('expired'), /Unlock admin/)
  assert.equal(h.read().refreshing, false)
  assert.deepEqual(h.read().metrics, snapshot(100))
})

test('a late automatic response cannot overwrite a successful manual refresh', async () => {
  let resolveGet
  const h = harness(async (url, init) => init?.method === 'POST'
    ? Response.json(snapshot(120))
    : new Promise(resolve => { resolveGet = resolve }))
  const hook = h.mount()
  await hook.refresh('admin-test')
  resolveGet(Response.json(snapshot(100)))
  await flush()
  assert.deepEqual(h.read().metrics, snapshot(120))
})

test('the public ERAS page never exposes manual refresh, even for logged-in admins', () => {
  const source = readFileSync(new URL('../components/PublicImpactPage.tsx', import.meta.url), 'utf8')
  assert.match(source, /\{adminMode && !isPreview && \(/)
  assert.doesNotMatch(source, /canRefresh/)
  assert.match(source, /if \(!adminMode \|\| isPreview\) return/)
  assert.match(source, /disabled=\{refreshing\}/)
  assert.match(source, /useImpactStats\(!isPreview\)/)
  assert.match(source, /await restoreAdminSession\(\)/)
  assert.doesNotMatch(source, /sessionStorage.getItem\('orthodle_admin_password'\)/)
})
