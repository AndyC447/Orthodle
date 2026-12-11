import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import * as jsxRuntime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

function load(path, imports = {}) {
  const exports = {}
  const code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'exports', code)(name => imports[name], exports)
  return exports
}

const utils = load('../lib/utils.ts')
const types = load('../lib/question-type.ts')
const quiz = load('../lib/anatomy-quiz.ts', { './question-type': types, '@/lib/utils': utils })
const labels = load('../lib/diagnosis-autocomplete.ts', { './utils': utils, './anatomy-quiz': quiz })
const { AcceptedAnswers } = load('../components/AcceptedAnswers.tsx', {
  '@/lib/diagnosis-autocomplete': labels,
  'react/jsx-runtime': jsxRuntime,
})

test('finished cases show only distinct, case-specific accepted aliases', () => {
  const synonyms = ['Jones fracture', ' Zone 2 fifth metatarsal fracture ', 'zone 2 fifth metatarsal fracture', 'fifth metatarsal metaphyseal-diaphyseal fracture', '', '__multi_select__:A', '__question_type__:diagnosis', '__future_setting__:hidden']
  const original = [...synonyms]
  const result = labels.getAlternativeAcceptedAnswers('Jones Fracture', synonyms)
  assert.deepEqual(result, ['Zone 2 fifth metatarsal fracture', 'fifth metatarsal metaphyseal-diaphyseal fracture'])
  for (const label of result) assert.ok(utils.isAcceptedGuess(label, ['Jones Fracture', ...quiz.extractPlainSynonyms(synonyms)]))
  assert.deepEqual(synonyms, original)
  assert.deepEqual(labels.getAlternativeAcceptedAnswers('Scaphoid fracture', null), [])
})

test('aliases render as plain text without cards or an empty heading', () => {
  assert.equal(renderToStaticMarkup(AcceptedAnswers({ answer: 'Jones fracture', synonyms: ['Jones fracture'] })), '')
  const html = renderToStaticMarkup(AcceptedAnswers({ answer: 'Jones fracture', synonyms: ['Zone 2 fifth metatarsal fracture', '<script>alert(1)</script>'] }))
  assert.match(html, /Also accepted:/)
  assert.match(html, /Zone 2 fifth metatarsal fracture/)
  assert.match(html, /&lt;script&gt;/)
  assert.doesNotMatch(html, /<script>|border|rounded|button/)
})

test('alternatives are revealed only after completion, for diagnosis cases including misses and previews', () => {
  const source = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8')
  const start = source.indexOf('{roundComplete && dailyCase && (')
  const end = source.indexOf('{showSolvedTeachingStep ?', start)
  const reveal = source.slice(start, end)
  assert.match(reveal, /!isChoiceQuestionCase\(dailyCase\) && \(\s*<AcceptedAnswers answer=\{dailyCase.answer\} synonyms=\{dailyCase.synonyms\}/)
  assert.ok(reveal.indexOf('<AcceptedAnswers') < reveal.indexOf('{!gameWon &&'))
  assert.equal(source.split('<AcceptedAnswers').length - 1, 1)
})
