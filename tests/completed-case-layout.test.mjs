import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const player = read('app/page.tsx')
const styles = read('app/globals.css')

test('the daily-completion panel and its timer are removed without removing streaks', () => {
  assert.doesNotMatch(player, /showDailyCompleteCard|dailyCompleteHeading|dailyCompleteStreakText|railCompleteTimeoutRef|setShowRailCompleteMoment|previousTodayCompleteRef/)
  assert.match(player, /<StreakRewards summary=\{statsSummary\}/)
  assert.match(player, /formatCelebrationStreakText\(levelStreak\)/)
})

test('finished cases only retain the input area when real diagnosis guess history exists', () => {
  const expression = player.match(/const showAnswerInputShell = ([^\n]+)/)?.[1]
  assert.ok(expression)
  const visible = new Function('roundComplete', 'isSurgicalAnatomyMode', 'guesses', `return ${expression}`)
  for (const choice of [false, true]) {
    for (const guesses of [[], [{ text: 'Example diagnosis', correct: true }]]) {
      assert.equal(visible(false, choice, guesses), true)
      assert.equal(visible(true, choice, guesses), !choice && guesses.length > 0)
    }
  }
  assert.match(player, /\{showAnswerInputShell && <div\s+data-round-complete=\{roundComplete\}\s+className=\{`orthodle-home-input-shell/)
  assert.match(styles, /\.orthodle-home-input-shell\[data-round-complete="true"\] \.orthodle-guess-history \{ margin-bottom: 0; \}/)
  assert.match(player, /<GuessHistory guesses=\{guesses\} \/>/)
})

test('answer hero is compact but its answer, alternative names and streak remain available', () => {
  assert.match(player, /orthodle-answer-hero relative[^`]*px-4 py-2\.5[^`]*sm:py-3/)
  assert.match(player, /<h3 className="mt-1 font-serif text-\[20px\][^"]*sm:text-\[24px\]/)
  assert.match(player, /<AcceptedAnswers answer=\{dailyCase.answer\} synonyms=\{dailyCase.synonyms\}/)
  assert.match(styles, /\.orthodle-answer-hero \.orthodle-streak-chip \{ min-height: 22px/)
})

test('support heart uses the menu icon size, stroke and inherited color', () => {
  assert.match(read('components/Header.tsx'), /<Heart size=\{15\} className="shrink-0" strokeWidth=\{2\} aria-hidden="true"/)
  assert.match(styles, /\.support-menu-link svg \{ width: 15px; height: 15px; flex-shrink: 0; color: currentColor; \}/)
})
