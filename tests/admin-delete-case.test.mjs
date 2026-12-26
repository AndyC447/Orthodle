import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const april26 = 'e8f89513-3ee0-41f2-8b53-ae4d42d639d5'
const april27 = '7e5ff3c3-6281-4d40-a0ca-05e645acd409'

function routeHarness(result = { data: [{ id: april26 }], error: null }) {
  const calls = []
  const query = {
    delete() { calls.push(['delete']); return this },
    eq(...args) { calls.push(['eq', ...args]); return this },
    select(...args) { calls.push(['select', ...args]); return Promise.resolve(result) },
  }
  const imports = {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/admin-session': { isAdminRequest: (_req, password) => password === 'test-admin' },
    '@/lib/supabase-admin': { getSupabaseAdmin: () => ({ from(table) {
      calls.push(['from', table]); return query
    } }) },
  }
  const code = ts.transpileModule(read('../app/api/admin-delete-case/route.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  new Function('exports', 'require', code)(exports, name => imports[name])
  return { post: body => exports.POST({ json: async () => body }), calls }
}

test('deletion requires admin authorization and a valid exact case ID', async () => {
  const h = routeHarness()
  assert.equal((await h.post({ password: 'wrong', caseId: april26 })).status, 401)
  for (const caseId of [undefined, {}, '2026-04-26', '']) {
    assert.equal((await h.post({ password: 'test-admin', caseId })).status, 400)
  }
  assert.deepEqual(h.calls, [])
})

test('April 26 SCFE can be deleted without targeting April 27 or other cases', async () => {
  const h = routeHarness()
  const response = await h.post({ password: 'test-admin', caseId: april26 })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true })
  assert.deepEqual(h.calls, [
    ['from', 'cases'], ['delete'], ['eq', 'id', april26], ['select', 'id'],
  ])
  assert.equal(JSON.stringify(h.calls).includes(april27), false)
})

test('missing cases and database failures cannot report successful deletion', async () => {
  assert.equal((await routeHarness({ data: [], error: null }).post({
    password: 'test-admin', caseId: april26,
  })).status, 404)
  const response = await routeHarness({ data: null, error: { message: 'Delete failed' } }).post({
    password: 'test-admin', caseId: april26,
  })
  assert.equal(response.status, 500)
  assert.equal((await response.json()).error, 'Delete failed')
})

function clientHarness(fetch, confirmed = true) {
  const source = read('../app/admin/page.tsx')
  const ast = ts.createSourceFile('admin.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let block
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === 'deleteCase') block = node.getText(ast)
    ts.forEachChild(node, visit)
  }
  visit(ast)
  const state = { cases: [{ id: april26 }, { id: april27 }], reloads: 0 }
  const globals = {
    caseDeleteInProgress: { current: false },
    window: { confirm: message => { state.confirmation = message; return confirmed }, alert: message => { state.alert = message } },
    formatLevel: value => value, caseDate: '2026-04-27', level: 'med_student',
    fetchAdmin: fetch,
    setDeletingCaseId: value => { state.deleting = value },
    clearForm: () => { state.cleared = true },
    setCases: update => { state.cases = update(state.cases) },
    setStatus: value => { state.status = value },
    loadCases: async () => { state.reloads++ },
  }
  const code = ts.transpileModule(block, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  const remove = new Function(...Object.keys(globals), `${code}; return deleteCase;`)(...Object.values(globals))
  return { remove: () => remove({ id: april26, case_date: '2026-04-26', level: 'med_student', answer: 'SCFE' }), state, globals }
}

test('admin deletion uses session recovery, confirms consequences, and preserves other slots', async () => {
  let requests = 0
  const h = clientHarness(async (url, init) => {
    requests++
    assert.equal(url, '/api/admin-delete-case')
    assert.deepEqual(JSON.parse(init.body), { caseId: april26 })
    return Response.json({ ok: true })
  })
  await h.remove()
  assert.equal(requests, 1)
  assert.match(h.state.confirmation, /removes guesses/)
  assert.deepEqual(h.state.cases, [{ id: april27 }])
  assert.equal(h.state.cleared, undefined)
  assert.equal(h.state.reloads, 1)
  assert.equal(h.state.deleting, null)
  assert.equal(h.globals.caseDeleteInProgress.current, false)
})

test('cancelled and failed deletions leave the schedule intact', async () => {
  const cancelled = clientHarness(async () => { throw Error('Should not request') }, false)
  await cancelled.remove()
  assert.equal(cancelled.state.status, undefined)
  for (const fetch of [
    async () => { throw Error('Connection lost') },
    async () => Response.json({ error: 'Unauthorized.' }, { status: 401 }),
  ]) {
    const h = clientHarness(fetch)
    await h.remove()
    assert.equal(h.state.cases.length, 2)
    assert.equal(h.state.reloads, 0)
    assert.match(h.state.alert, /Could not delete case/)
    assert.equal(h.state.deleting, null)
    assert.equal(h.globals.caseDeleteInProgress.current, false)
  }
})

test('public launch remains April 27 while the admin schedule can manage earlier cases', () => {
  for (const file of ['../app/page.tsx', '../app/archive/page.tsx', '../app/api/cases/fallback/route.ts']) {
    assert.match(read(file), /const LAUNCH_DATE = '2026-04-27'/)
  }
  assert.match(read('../app/page.tsx'), /data\.case_date < LAUNCH_DATE/)
  assert.match(read('../app/api/archive-catalog/route.ts'), /gte\('case_date', '2026-04-27'\)/)
  const admin = read('../app/admin/page.tsx')
  assert.match(admin, /onClick=\{\(\) => void deleteCase\(item\)\}/)
  const loadCases = admin.slice(admin.indexOf('async function loadCases()'), admin.indexOf('refreshCasesRef.current = loadCases'))
  assert.doesNotMatch(loadCases, /\.gte\('case_date'/)
})
