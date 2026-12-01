import { analyticsDateISO, calculateAudienceStats, countArchivePlays, isArchiveGuess } from './audience-stats'

export type AdminAnalyticsSummary = {
  totalVisits: number
  totalUniqueUsers: number
  cumulativeDailyUsers: number
  totalGuesses: number
  archivePlays: number
  totalCorrectGuesses: number
  guessAccuracy: number
  averageGuessesPerUser: number
  todayUsers: number
  todayNewUsers: number
  todayReturningUsers: number
  todayGuesses: number
  todayCorrectGuesses: number
  todayCaseUsers: number
  todayCaseGuesses: number
  todayCaseCorrectGuesses: number
  todayArchiveUsers: number
  todayArchiveGuesses: number
  todayArchiveCorrectGuesses: number
}

type Visit = { session_id: string; created_at: string; geo_country: string | null; geo_city: string | null }
type Guess = { session_id: string; created_at: string; case_id: string | null; is_correct: boolean }
type Case = { id: string; case_date: string; level: string }

export function buildAnalyticsSnapshot(
  visits: Visit[], guesses: Guess[], cases: Case[], today: string, excluded: ReadonlySet<string>
) {
  const publicVisits = visits.filter(row => !excluded.has(row.session_id))
  const byId = new Map(cases.map(item => [item.id, item]))
  const publicGuesses = guesses.filter(row => !excluded.has(row.session_id)).map(row => ({
    ...row, cases: row.case_id ? byId.get(row.case_id) || null : null,
  }))
  const audience = calculateAudienceStats([...publicVisits, ...publicGuesses])
  const firstSeen = new Map<string, string>()
  const todaySessions = new Set<string>()
  for (const row of [...publicVisits, ...publicGuesses]) {
    const day = analyticsDateISO(row.created_at)
    if (!row.session_id || !day) continue
    const previous = firstSeen.get(row.session_id)
    if (!previous || day < previous) firstSeen.set(row.session_id, day)
    if (day === today) todaySessions.add(row.session_id)
  }
  const todayGuesses = publicGuesses.filter(row => analyticsDateISO(row.created_at) === today)
  const dailyGuesses = todayGuesses.filter(row => row.cases?.case_date === today && row.cases.level === 'med_student')
  const archiveGuesses = todayGuesses.filter(isArchiveGuess)
  const correct = (rows: Guess[]) => rows.filter(row => row.is_correct).length
  const countries = new Set<string>()
  const cities = new Map<string, Set<string>>()
  for (const row of publicVisits) {
    if (row.geo_country?.trim()) countries.add(row.geo_country.trim())
    let city = row.geo_city?.trim() || ''
    try { city = decodeURIComponent(city.replace(/\+/g, ' ')) } catch { /* Preserve malformed location labels. */ }
    city = city.replace(/\s+/g, ' ').trim()
    if (!city || /^(unknown|undefined|null|n\/a|not available)$/i.test(city)) continue
    const sessions = cities.get(city) || new Set<string>()
    sessions.add(row.session_id)
    cities.set(city, sessions)
  }
  const totalCorrect = correct(publicGuesses)
  const archivePlays = countArchivePlays(publicGuesses)
  const newUsers = [...todaySessions].filter(id => firstSeen.get(id) === today).length
  const summary: AdminAnalyticsSummary = {
    totalVisits: publicVisits.length,
    totalUniqueUsers: audience.uniqueUsers,
    cumulativeDailyUsers: audience.combinedDailyUsers,
    totalGuesses: publicGuesses.length,
    archivePlays,
    totalCorrectGuesses: totalCorrect,
    guessAccuracy: publicGuesses.length ? totalCorrect / publicGuesses.length * 100 : 0,
    averageGuessesPerUser: audience.uniqueUsers ? publicGuesses.length / audience.uniqueUsers : 0,
    todayUsers: todaySessions.size,
    todayNewUsers: newUsers,
    todayReturningUsers: todaySessions.size - newUsers,
    todayGuesses: todayGuesses.length,
    todayCorrectGuesses: correct(todayGuesses),
    todayCaseUsers: new Set(dailyGuesses.map(row => row.session_id)).size,
    todayCaseGuesses: dailyGuesses.length,
    todayCaseCorrectGuesses: correct(dailyGuesses),
    todayArchiveUsers: new Set(archiveGuesses.map(row => row.session_id)).size,
    todayArchiveGuesses: archiveGuesses.length,
    todayArchiveCorrectGuesses: correct(archiveGuesses),
  }
  return {
    summary,
    activity: {
      usersReached: audience.combinedDailyUsers, uniqueUsers: audience.uniqueUsers,
      combinedDailyUsers: audience.combinedDailyUsers,
      totalGuesses: publicGuesses.length, archiveGuesses: archivePlays,
    },
    daily: {
      caseCount: cases.length, countriesReached: countries.size,
      topCities: [...cities].sort(([cityA, a], [cityB, b]) => b.size - a.size || cityA.localeCompare(cityB))
        .slice(0, 6).map(([city]) => city),
    },
  }
}
