// Challenge bank. `rating` is the challenge's difficulty on the same scale as yours.
// `tests` runs hidden at submit: it sees `sol` (your module.exports), `assert` and `t(name, fn)`.
// `ref` is a known-good solution; it is only shown to the judge, and bank.check.mjs runs it against the tests.
export type Challenge = {
  id: string
  title: string
  tier: 1 | 2 | 3 | 4 | 5
  rating: number
  parSec: number
  prompt: string
  starter: string
  ref: string
  tests: string
}

export const BANK: Challenge[] = [
  {
    id: 'normalise-email',
    title: 'Normalise an email address',
    tier: 1,
    rating: 850,
    parSec: 300,
    prompt: `Export normaliseEmail(raw) from solution.js.

Trim and lowercase the address. For gmail.com and googlemail.com only: drop dots in the part before the @, drop everything from the first + in that part, and make the domain gmail.com. Other domains keep their dots and plus tags.

Return null if there is not exactly one @, or the part before or after it is empty (a Gmail address that is empty once the tag is dropped is also null).`,
    starter: `function normaliseEmail(raw) {
  throw new Error('not implemented')
}

module.exports = { normaliseEmail }
`,
    ref: `function normaliseEmail(raw) {
  const s = String(raw).trim().toLowerCase()
  const parts = s.split('@')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null
  let [local, domain] = parts
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    local = local.split('+')[0].replace(/\\./g, '')
    domain = 'gmail.com'
    if (!local) return null
  }
  return local + '@' + domain
}
module.exports = { normaliseEmail }`,
    tests: `
t('trims and lowercases', () => assert.equal(sol.normaliseEmail('  Ann@Example.COM '), 'ann@example.com'))
t('gmail dots', () => assert.equal(sol.normaliseEmail('A.n.n@gmail.com'), 'ann@gmail.com'))
t('gmail plus tag', () => assert.equal(sol.normaliseEmail('ann+news@gmail.com'), 'ann@gmail.com'))
t('googlemail maps to gmail', () => assert.equal(sol.normaliseEmail('a.nn+x@googlemail.com'), 'ann@gmail.com'))
t('other domains keep dots and tags', () => assert.equal(sol.normaliseEmail('a.nn+x@example.com'), 'a.nn+x@example.com'))
t('no @ is null', () => assert.equal(sol.normaliseEmail('nope'), null))
t('two @ is null', () => assert.equal(sol.normaliseEmail('a@b@c'), null))
t('empty sides are null', () => { assert.equal(sol.normaliseEmail('@x.com'), null); assert.equal(sol.normaliseEmail('a@'), null) })
t('gmail empty after tag is null', () => assert.equal(sol.normaliseEmail('+x@gmail.com'), null))
`,
  },
  {
    id: 'business-days',
    title: 'Count business days',
    tier: 1,
    rating: 950,
    parSec: 420,
    prompt: `Export businessDays(startIso, endIso) from solution.js.

Both arguments are 'YYYY-MM-DD' dates. Count the Monday to Friday days from start to end, including both ends. Treat dates as UTC, so the local time zone cannot change the answer. If start is after end, return 0. Ignore public holidays.`,
    starter: `function businessDays(startIso, endIso) {
  throw new Error('not implemented')
}

module.exports = { businessDays }
`,
    ref: `function businessDays(a, b) {
  let d = Date.parse(a + 'T00:00:00Z')
  const end = Date.parse(b + 'T00:00:00Z')
  let n = 0
  for (; d <= end; d += 86400000) {
    const day = new Date(d).getUTCDay()
    if (day !== 0 && day !== 6) n++
  }
  return n
}
module.exports = { businessDays }`,
    tests: `
t('a full week', () => assert.equal(sol.businessDays('2026-11-16', '2026-11-20'), 5))
t('weekend only', () => assert.equal(sol.businessDays('2026-11-14', '2026-11-15'), 0))
t('friday to monday', () => assert.equal(sol.businessDays('2026-11-20', '2026-11-23'), 2))
t('one weekday', () => assert.equal(sol.businessDays('2026-11-18', '2026-11-18'), 1))
t('one weekend day', () => assert.equal(sol.businessDays('2026-11-21', '2026-11-21'), 0))
t('start after end', () => assert.equal(sol.businessDays('2026-11-20', '2026-11-16'), 0))
t('crosses a year', () => assert.equal(sol.businessDays('2026-12-28', '2027-01-04'), 6))
t('long range', () => assert.equal(sol.businessDays('2026-01-01', '2026-12-31'), 261))
`,
  },
  {
    id: 'merge-slots',
    title: 'Merge overlapping meeting slots',
    tier: 2,
    rating: 1150,
    parSec: 600,
    prompt: `Export mergeSlots(slots) from solution.js.

slots is an array of { start, end } numbers (minutes since midnight). Return a new array sorted by start where overlapping slots, and slots that touch (one ends exactly when the next starts), are merged into one. Drop any slot whose end is not after its start. Do not change the input array or its objects.`,
    starter: `function mergeSlots(slots) {
  throw new Error('not implemented')
}

module.exports = { mergeSlots }
`,
    ref: `function mergeSlots(slots) {
  const s = slots
    .filter(x => x.end > x.start)
    .map(x => ({ start: x.start, end: x.end }))
    .sort((a, b) => a.start - b.start)
  const out = []
  for (const x of s) {
    const last = out[out.length - 1]
    if (last && x.start <= last.end) last.end = Math.max(last.end, x.end)
    else out.push(x)
  }
  return out
}
module.exports = { mergeSlots }`,
    tests: `
const S = (start, end) => ({ start, end })
t('empty', () => assert.deepEqual(sol.mergeSlots([]), []))
t('disjoint stay apart', () => assert.deepEqual(sol.mergeSlots([S(10, 20), S(30, 40)]), [S(10, 20), S(30, 40)]))
t('overlap merges', () => assert.deepEqual(sol.mergeSlots([S(10, 30), S(20, 40)]), [S(10, 40)]))
t('touching merges', () => assert.deepEqual(sol.mergeSlots([S(10, 20), S(20, 30)]), [S(10, 30)]))
t('contained slot', () => assert.deepEqual(sol.mergeSlots([S(10, 50), S(20, 30)]), [S(10, 50)]))
t('unsorted input', () => assert.deepEqual(sol.mergeSlots([S(30, 40), S(10, 20), S(15, 35)]), [S(10, 40)]))
t('bad slots dropped', () => assert.deepEqual(sol.mergeSlots([S(10, 10), S(20, 15), S(30, 40)]), [S(30, 40)]))
t('input is not changed', () => {
  const a = Object.freeze([Object.freeze(S(30, 40)), Object.freeze(S(10, 35))])
  assert.deepEqual(sol.mergeSlots(a), [S(10, 40)])
})
`,
  },
  {
    id: 'csv-line',
    title: 'Parse one CSV line',
    tier: 2,
    rating: 1250,
    parSec: 720,
    prompt: `Export parseCsvLine(line) from solution.js.

Split a single CSV line into an array of strings. Commas separate fields. A field may be wrapped in double quotes, and inside quotes a comma is plain text and two double quotes ("") mean one literal quote. Empty fields are kept (the line ',' gives two empty strings, and '' gives one). If a quote is never closed, throw an Error.`,
    starter: `function parseCsvLine(line) {
  throw new Error('not implemented')
}

module.exports = { parseCsvLine }
`,
    ref: `function parseCsvLine(line) {
  const out = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ } else q = false
      } else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { out.push(cur); cur = '' }
    else cur += c
  }
  if (q) throw new Error('unterminated quote')
  out.push(cur)
  return out
}
module.exports = { parseCsvLine }`,
    tests: `
t('plain', () => assert.deepEqual(sol.parseCsvLine('a,b,c'), ['a', 'b', 'c']))
t('empty fields', () => assert.deepEqual(sol.parseCsvLine(',,'), ['', '', '']))
t('empty line is one empty field', () => assert.deepEqual(sol.parseCsvLine(''), ['']))
t('quoted comma', () => assert.deepEqual(sol.parseCsvLine('"a,b",c'), ['a,b', 'c']))
t('escaped quote', () => assert.deepEqual(sol.parseCsvLine('"say ""hi""",x'), ['say "hi"', 'x']))
t('quoted empty field', () => assert.deepEqual(sol.parseCsvLine('a,"",b'), ['a', '', 'b']))
t('spaces are kept', () => assert.deepEqual(sol.parseCsvLine(' a , b '), [' a ', ' b ']))
t('unterminated quote throws', () => assert.throws(() => sol.parseCsvLine('"abc,def')))
`,
  },
  {
    id: 'rate-limiter',
    title: 'Sliding-window rate limiter',
    tier: 3,
    rating: 1400,
    parSec: 900,
    prompt: `Export createLimiter({ limit, windowMs }) from solution.js. It returns an object with allow(key, nowMs).

allow returns true, and records the call, if fewer than limit allowed calls for that key happened in the window (nowMs - windowMs, nowMs]. A call made at time t stops counting once nowMs reaches t + windowMs. Denied calls are not recorded and do not use up the allowance. Keys are independent. Timestamps never go backwards.

Memory should stay bounded: a key that goes quiet must not keep old timestamps forever.`,
    starter: `function createLimiter({ limit, windowMs }) {
  throw new Error('not implemented')
}

module.exports = { createLimiter }
`,
    ref: `function createLimiter({ limit, windowMs }) {
  const hits = new Map()
  return {
    allow(key, now) {
      const list = (hits.get(key) || []).filter(t => t > now - windowMs)
      const ok = list.length < limit
      if (ok) list.push(now)
      if (list.length) hits.set(key, list)
      else hits.delete(key)
      return ok
    },
  }
}
module.exports = { createLimiter }`,
    tests: `
t('allows up to the limit then denies', () => {
  const l = sol.createLimiter({ limit: 2, windowMs: 1000 })
  assert.equal(l.allow('a', 0), true)
  assert.equal(l.allow('a', 100), true)
  assert.equal(l.allow('a', 200), false)
  assert.equal(l.allow('a', 999), false)
})
t('first call expires exactly at t + windowMs', () => {
  const l = sol.createLimiter({ limit: 2, windowMs: 1000 })
  l.allow('a', 0); l.allow('a', 100); l.allow('a', 200); l.allow('a', 999)
  assert.equal(l.allow('a', 1000), true)
})
t('denied calls are not recorded', () => {
  const l = sol.createLimiter({ limit: 2, windowMs: 1000 })
  l.allow('a', 0); l.allow('a', 100); l.allow('a', 200); l.allow('a', 999); l.allow('a', 1000)
  assert.equal(l.allow('a', 1100), true)
  assert.equal(l.allow('a', 1101), false)
})
t('keys are independent', () => {
  const l = sol.createLimiter({ limit: 1, windowMs: 1000 })
  assert.equal(l.allow('a', 0), true)
  assert.equal(l.allow('b', 0), true)
  assert.equal(l.allow('a', 1), false)
})
t('limit zero never allows', () => assert.equal(sol.createLimiter({ limit: 0, windowMs: 1000 }).allow('a', 0), false))
t('many keys over a long time stay fast', () => {
  const l = sol.createLimiter({ limit: 5, windowMs: 1000 })
  const start = Date.now()
  for (let i = 0; i < 20000; i++) l.allow('k' + (i % 2000), i * 10)
  assert.ok(Date.now() - start < 1500, 'too slow')
})
`,
  },
  {
    id: 'fix-retry',
    title: 'Fix the retry helper',
    tier: 3,
    rating: 1500,
    parSec: 900,
    prompt: `solution.js already has a retry helper, and it has bugs. Fix it so it matches this spec.

retry(fn, { retries, baseMs, sleep, shouldRetry }) calls fn(attemptIndex) at most retries + 1 times (attemptIndex starts at 0). When fn throws, wait baseMs * 2^attemptIndex by calling the injected sleep(ms), then try again. Never sleep after the final failure. After the last failure, rethrow that last error. shouldRetry(err) is optional (default: always retry); if it returns false, rethrow immediately without sleeping. Return fn's result on success.`,
    starter: `async function retry(fn, { retries, baseMs, sleep, shouldRetry }) {
  let attempt = 0
  while (attempt < retries) {
    try {
      return await fn(attempt)
    } catch (err) {
      attempt++
      await sleep(baseMs * attempt)
    }
  }
}

module.exports = { retry }
`,
    ref: `async function retry(fn, { retries, baseMs, sleep, shouldRetry = () => true }) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      if (attempt >= retries || !shouldRetry(err)) throw err
      await sleep(baseMs * 2 ** attempt)
    }
  }
}
module.exports = { retry }`,
    tests: `
const rig = () => { const delays = []; return { delays, sleep: async ms => { delays.push(ms) } } }
t('success on first try does not sleep', async () => {
  const r = rig(); let calls = 0
  const out = await sol.retry(async () => { calls++; return 'ok' }, { retries: 3, baseMs: 100, sleep: r.sleep })
  assert.equal(out, 'ok'); assert.equal(calls, 1); assert.deepEqual(r.delays, [])
})
t('recovers and backs off exponentially', async () => {
  const r = rig(); let calls = 0
  const out = await sol.retry(async () => { calls++; if (calls < 3) throw new Error('x'); return 'ok' }, { retries: 3, baseMs: 100, sleep: r.sleep })
  assert.equal(out, 'ok'); assert.equal(calls, 3); assert.deepEqual(r.delays, [100, 200])
})
t('total calls are retries + 1 and the last error is rethrown', async () => {
  const r = rig(); let calls = 0
  await assert.rejects(
    sol.retry(async () => { throw new Error('e' + calls++) }, { retries: 2, baseMs: 100, sleep: r.sleep }),
    { message: 'e2' },
  )
  assert.equal(calls, 3); assert.deepEqual(r.delays, [100, 200])
})
t('retries zero tries once and rejects', async () => {
  const r = rig(); let calls = 0
  await assert.rejects(sol.retry(async () => { calls++; throw new Error('boom') }, { retries: 0, baseMs: 100, sleep: r.sleep }), { message: 'boom' })
  assert.equal(calls, 1); assert.deepEqual(r.delays, [])
})
t('shouldRetry false stops at once', async () => {
  const r = rig(); let calls = 0
  await assert.rejects(
    sol.retry(async () => { calls++; throw new Error('fatal') }, { retries: 5, baseMs: 100, sleep: r.sleep, shouldRetry: () => false }),
    { message: 'fatal' },
  )
  assert.equal(calls, 1); assert.deepEqual(r.delays, [])
})
t('attempt index is passed', async () => {
  const seen = []
  await assert.rejects(sol.retry(async n => { seen.push(n); throw new Error('x') }, { retries: 2, baseMs: 1, sleep: async () => {} }))
  assert.deepEqual(seen, [0, 1, 2])
})
`,
  },
  {
    id: 'free-slots',
    title: 'Find common free time across calendars',
    tier: 4,
    rating: 1700,
    parSec: 1500,
    prompt: `Export commonFreeSlots({ busy, window, minMs }) from solution.js. (Times are plain numbers, for example minutes.)

busy is an array with one entry per person; each entry is an unsorted array of { start, end } busy periods that may overlap each other. window is { start, end }, the range to search. Return the sorted array of { start, end } gaps inside the window where nobody is busy and that last at least minMs (a gap of exactly minMs counts). Busy periods that stick out of the window are clamped to it; ones entirely outside it are ignored. Periods with end not after start are ignored. This runs for every scheduling request, so avoid comparing every pair of periods.`,
    starter: `function commonFreeSlots({ busy, window, minMs }) {
  throw new Error('not implemented')
}

module.exports = { commonFreeSlots }
`,
    ref: `function commonFreeSlots({ busy, window, minMs }) {
  const all = busy
    .flat()
    .filter(b => b.end > b.start && b.end > window.start && b.start < window.end)
    .map(b => ({ start: Math.max(b.start, window.start), end: Math.min(b.end, window.end) }))
    .sort((a, b) => a.start - b.start)
  const out = []
  let cursor = window.start
  for (const b of all) {
    if (b.start - cursor >= minMs) out.push({ start: cursor, end: b.start })
    cursor = Math.max(cursor, b.end)
  }
  if (window.end - cursor >= minMs) out.push({ start: cursor, end: window.end })
  return out
}
module.exports = { commonFreeSlots }`,
    tests: `
const S = (start, end) => ({ start, end })
const W = S(540, 1020)
t('nobody busy gives the whole window', () => assert.deepEqual(sol.commonFreeSlots({ busy: [[], []], window: W, minMs: 30 }), [W]))
t('two people with overlaps', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(600, 660), S(720, 780)], [S(630, 690)]], window: W, minMs: 30 }),
  [S(540, 600), S(690, 720), S(780, 1020)]))
t('short gaps are dropped', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(600, 660), S(720, 780)], [S(630, 690)]], window: W, minMs: 45 }),
  [S(540, 600), S(780, 1020)]))
t('busy outside the window is ignored', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(0, 100), S(2000, 2100)]], window: W, minMs: 30 }), [W]))
t('busy is clamped to the window', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(500, 600), S(1000, 1100)]], window: W, minMs: 30 }), [S(600, 1000)]))
t('unsorted overlapping busy', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(800, 900), S(540, 700), S(650, 810)]], window: W, minMs: 30 }), [S(900, 1020)]))
t('fully busy gives nothing', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(0, 5000)]], window: W, minMs: 1 }), []))
t('bad periods are ignored', () => assert.deepEqual(
  sol.commonFreeSlots({ busy: [[S(700, 700), S(800, 750)]], window: W, minMs: 30 }), [W]))
t('large input is fast', () => {
  const busy = Array.from({ length: 50 }, (_, p) => Array.from({ length: 2000 }, (_, i) => S(i * 20 + p, i * 20 + p + 5)))
  const start = Date.now()
  sol.commonFreeSlots({ busy, window: S(0, 40000), minMs: 1 })
  assert.ok(Date.now() - start < 1500, 'too slow')
})
`,
  },
  {
    id: 'map-limit',
    title: 'Bounded-concurrency map',
    tier: 4,
    rating: 1750,
    parSec: 1200,
    prompt: `Export mapLimit(items, limit, fn) from solution.js. A real example: calling the Microsoft Graph API, which allows only a few requests at once per user.

fn(item, index) returns a promise. Return a promise of the results in the same order as items, whatever order they finish in. At most limit calls to fn may be running at once, and the pool should stay full (start the next item as soon as one finishes). If any call rejects, the returned promise rejects with the first error and no new calls start afterwards (calls already running are left to finish). An empty array gives [].`,
    starter: `async function mapLimit(items, limit, fn) {
  throw new Error('not implemented')
}

module.exports = { mapLimit }
`,
    ref: `async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  let failed = false
  async function worker() {
    while (!failed && next < items.length) {
      const i = next++
      try {
        results[i] = await fn(items[i], i)
      } catch (e) {
        failed = true
        throw e
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}
module.exports = { mapLimit }`,
    tests: `
const wait = ms => new Promise(r => setTimeout(r, ms))
t('empty input', async () => assert.deepEqual(await sol.mapLimit([], 3, async x => x), []))
t('keeps input order', async () => {
  const out = await sol.mapLimit([30, 5, 20, 1], 2, async (ms, i) => { await wait(ms); return i })
  assert.deepEqual(out, [0, 1, 2, 3])
})
t('never exceeds the limit but uses it', async () => {
  let live = 0, max = 0
  await sol.mapLimit(Array.from({ length: 10 }, (_, i) => i), 3, async () => { live++; max = Math.max(max, live); await wait(5); live-- })
  assert.equal(max, 3)
})
t('limit larger than the list', async () => {
  const out = await sol.mapLimit([1, 2], 10, async x => x * 2)
  assert.deepEqual(out, [2, 4])
})
t('limit one runs in order', async () => {
  const order = []
  await sol.mapLimit([1, 2, 3], 1, async x => { order.push('s' + x); await wait(2); order.push('e' + x) })
  assert.deepEqual(order, ['s1', 'e1', 's2', 'e2', 's3', 'e3'])
})
t('rejects with the first error and starts nothing new', async () => {
  const started = []
  await assert.rejects(
    sol.mapLimit([0, 1, 2, 3, 4, 5], 2, async (x) => { started.push(x); if (x === 1) throw new Error('bad'); await wait(20) }),
    { message: 'bad' },
  )
  await wait(60)
  assert.ok(started.length <= 2, 'started ' + started.length)
})
t('passes the index', async () => {
  const out = await sol.mapLimit(['a', 'b'], 2, async (x, i) => x + i)
  assert.deepEqual(out, ['a0', 'b1'])
})
`,
  },
  {
    id: 'lru-ttl',
    title: 'LRU cache with expiry',
    tier: 4,
    rating: 1800,
    parSec: 1500,
    prompt: `Export createCache({ capacity, ttlMs, now }) from solution.js (capacity is at least 1; now is a function returning the current time in ms, so tests control the clock).

It returns { get(key), set(key, value), size() }.
- set stores the value and (re)starts its expiry: it expires when now() >= setTime + ttlMs.
- get returns the value, or undefined if the key is missing or expired. A get counts as a use for the eviction order, but it does not extend the expiry.
- When the cache is full and a new key is added, evict the least recently used entry (get and set both count as use). Remove expired entries first, so a live entry is never evicted while an expired one is still taking space.
- size() counts only entries that have not expired.
- Overwriting an existing key never grows the cache.`,
    starter: `function createCache({ capacity, ttlMs, now }) {
  throw new Error('not implemented')
}

module.exports = { createCache }
`,
    ref: `function createCache({ capacity, ttlMs, now }) {
  const m = new Map()
  const purge = () => {
    const t = now()
    for (const [k, e] of m) if (e.exp <= t) m.delete(k)
  }
  return {
    get(k) {
      const e = m.get(k)
      if (!e) return undefined
      if (e.exp <= now()) { m.delete(k); return undefined }
      m.delete(k)
      m.set(k, e)
      return e.v
    },
    set(k, v) {
      m.delete(k)
      purge()
      while (m.size >= capacity) m.delete(m.keys().next().value)
      m.set(k, { v, exp: now() + ttlMs })
    },
    size() { purge(); return m.size },
  }
}
module.exports = { createCache }`,
    tests: `
const mk = (capacity, ttlMs) => { const c = { t: 0 }; return { c, cache: sol.createCache({ capacity, ttlMs, now: () => c.t }) } }
t('set then get', () => { const { cache } = mk(2, 100); cache.set('a', 1); assert.equal(cache.get('a'), 1); assert.equal(cache.get('z'), undefined) })
t('evicts the least recently used', () => {
  const { cache } = mk(2, 1000); cache.set('a', 1); cache.set('b', 2); cache.set('c', 3)
  assert.equal(cache.get('a'), undefined); assert.equal(cache.get('b'), 2); assert.equal(cache.get('c'), 3)
})
t('get refreshes recency', () => {
  const { cache } = mk(2, 1000); cache.set('a', 1); cache.set('b', 2); cache.get('a'); cache.set('c', 3)
  assert.equal(cache.get('b'), undefined); assert.equal(cache.get('a'), 1)
})
t('entries expire exactly at ttl', () => {
  const { c, cache } = mk(2, 100); cache.set('a', 1)
  c.t = 99; assert.equal(cache.get('a'), 1)
  c.t = 100; assert.equal(cache.get('a'), undefined)
})
t('set restarts the expiry', () => {
  const { c, cache } = mk(2, 100); cache.set('a', 1); c.t = 60; cache.set('a', 2); c.t = 120
  assert.equal(cache.get('a'), 2)
})
t('get does not extend the expiry', () => {
  const { c, cache } = mk(2, 100); cache.set('a', 1); c.t = 50; cache.get('a'); c.t = 100
  assert.equal(cache.get('a'), undefined)
})
t('expired entries go before live ones are evicted', () => {
  const { c, cache } = mk(2, 100); cache.set('a', 1); c.t = 50; cache.set('b', 2); c.t = 100; cache.set('c', 3)
  assert.equal(cache.get('b'), 2); assert.equal(cache.get('c'), 3)
})
t('size counts live entries only', () => {
  const { c, cache } = mk(5, 100); cache.set('a', 1); c.t = 60; cache.set('b', 2); c.t = 120
  assert.equal(cache.size(), 1)
})
t('overwrite does not grow or evict', () => {
  const { cache } = mk(2, 1000); cache.set('a', 1); cache.set('b', 2); cache.set('a', 9)
  assert.equal(cache.size(), 2); assert.equal(cache.get('b'), 2); assert.equal(cache.get('a'), 9)
})
`,
  },
  {
    id: 'idempotent-webhooks',
    title: 'Idempotent, ordered webhook processor',
    tier: 5,
    rating: 1950,
    parSec: 2400,
    prompt: `Export createProcessor({ apply }) from solution.js. It returns { handle(event) }. An event is { id, entityId, version, payload }; apply(event) is an async function that performs the side effect (and may throw). handle returns a promise of 'applied', 'duplicate' or 'stale'.

Providers deliver webhooks more than once and out of order, so:
1. An event id takes effect at most once. A repeat of an id that already succeeded resolves 'duplicate' without calling apply.
2. If the same id arrives while the first delivery is still running, do not call apply again: wait for the first, then resolve 'duplicate' (if the first one fails, this one rejects with the same error).
3. Per entity, an event whose version is not higher than the last applied version for that entity is 'stale' and is not applied.
4. Events for the same entity are applied one at a time, in arrival order. Different entities run in parallel.
5. If apply throws, handle rejects with that error. The event is not marked done and does not advance the entity's version, so a later redelivery applies normally, and later events for that entity are not blocked.

Think about where the version check has to happen to be correct, and write your plan before you code.`,
    starter: `function createProcessor({ apply }) {
  throw new Error('not implemented')
}

module.exports = { createProcessor }
`,
    ref: `function createProcessor({ apply }) {
  const done = new Set()
  const inflight = new Map()
  const version = new Map()
  const tails = new Map()
  function run(event) {
    const prev = tails.get(event.entityId) || Promise.resolve()
    const p = prev.catch(() => {}).then(async () => {
      if (event.version <= (version.get(event.entityId) ?? -Infinity)) return 'stale'
      await apply(event)
      done.add(event.id)
      version.set(event.entityId, event.version)
      return 'applied'
    })
    tails.set(event.entityId, p)
    return p
  }
  return {
    handle(event) {
      if (done.has(event.id)) return Promise.resolve('duplicate')
      const f = inflight.get(event.id)
      if (f) return f.then(() => 'duplicate')
      const p = run(event).finally(() => inflight.delete(event.id))
      inflight.set(event.id, p)
      return p
    },
  }
}
module.exports = { createProcessor }`,
    tests: `
const tick = () => new Promise(r => setTimeout(r, 5))
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b }); return { promise, resolve, reject } }
const ev = (id, entityId, version) => ({ id, entityId, version, payload: {} })
t('applies a new event once', async () => {
  let calls = 0; const p = sol.createProcessor({ apply: async () => { calls++ } })
  assert.equal(await p.handle(ev('e1', 'u1', 1)), 'applied'); assert.equal(calls, 1)
})
t('duplicate after success', async () => {
  let calls = 0; const p = sol.createProcessor({ apply: async () => { calls++ } })
  await p.handle(ev('e1', 'u1', 1))
  assert.equal(await p.handle(ev('e1', 'u1', 1)), 'duplicate'); assert.equal(calls, 1)
})
t('duplicate while in flight shares the first call', async () => {
  const gate = deferred(); let calls = 0
  const p = sol.createProcessor({ apply: async () => { calls++; await gate.promise } })
  const a = p.handle(ev('e1', 'u1', 1)); const b = p.handle(ev('e1', 'u1', 1))
  await tick(); gate.resolve()
  assert.deepEqual(await Promise.all([a, b]), ['applied', 'duplicate']); assert.equal(calls, 1)
})
t('older and equal versions are stale', async () => {
  const seen = []; const p = sol.createProcessor({ apply: async e => { seen.push(e.id) } })
  assert.equal(await p.handle(ev('e2', 'u1', 2)), 'applied')
  assert.equal(await p.handle(ev('e1', 'u1', 1)), 'stale')
  assert.equal(await p.handle(ev('e3', 'u1', 2)), 'stale')
  assert.deepEqual(seen, ['e2'])
})
t('same entity is serialised in arrival order', async () => {
  const gates = [deferred(), deferred()]; const order = []; let live = 0, max = 0
  const p = sol.createProcessor({ apply: async e => { order.push(e.id); live++; max = Math.max(max, live); await gates[e.version - 1].promise; live-- } })
  const a = p.handle(ev('e1', 'u1', 1)); const b = p.handle(ev('e2', 'u1', 2))
  await tick(); assert.deepEqual(order, ['e1'])
  gates[0].resolve(); await tick(); assert.deepEqual(order, ['e1', 'e2'])
  gates[1].resolve(); await Promise.all([a, b]); assert.equal(max, 1)
})
t('an event stale by the time its turn comes is skipped', async () => {
  const gate = deferred(); const seen = []
  const p = sol.createProcessor({ apply: async e => { seen.push(e.id); if (e.id === 'e5') await gate.promise } })
  const a = p.handle(ev('e5', 'u1', 5)); const b = p.handle(ev('e3', 'u1', 3))
  await tick(); gate.resolve()
  assert.deepEqual(await Promise.all([a, b]), ['applied', 'stale']); assert.deepEqual(seen, ['e5'])
})
t('different entities run in parallel', async () => {
  const gate = deferred(); const started = []
  const p = sol.createProcessor({ apply: async e => { started.push(e.entityId); await gate.promise } })
  const a = p.handle(ev('e1', 'u1', 1)); const b = p.handle(ev('e2', 'u2', 1))
  await tick(); assert.deepEqual(started.sort(), ['u1', 'u2'])
  gate.resolve(); await Promise.all([a, b])
})
t('a failure rejects, can be retried, and does not advance the version', async () => {
  let fail = true; const seen = []
  const p = sol.createProcessor({ apply: async e => { seen.push(e.id); if (fail && e.id === 'e1') throw new Error('boom') } })
  await assert.rejects(p.handle(ev('e1', 'u1', 5)), { message: 'boom' })
  assert.equal(await p.handle(ev('e2', 'u1', 3)), 'applied')
  fail = false
  assert.equal(await p.handle(ev('e1', 'u1', 5)), 'applied')
  assert.deepEqual(seen, ['e1', 'e2', 'e1'])
})
t('a failure does not block the next event for the entity', async () => {
  const p = sol.createProcessor({ apply: async e => { if (e.id === 'e1') throw new Error('boom') } })
  const a = p.handle(ev('e1', 'u1', 1)); const b = p.handle(ev('e2', 'u1', 2))
  await assert.rejects(a); assert.equal(await b, 'applied')
})
`,
  },
]

// Wraps a challenge's tests into a script that prints one `RESULT {json}` line.
export const buildHarness = (solPath: string, tests: string): string => `
const sol = require(${JSON.stringify(solPath)})
const assert = require('node:assert/strict')
const cases = []
const t = (name, fn) => cases.push([name, fn])
${tests}
;(async () => {
  let passed = 0
  const failures = []
  for (const [name, fn] of cases) {
    try { await fn(); passed++ } catch (e) { failures.push(name + ': ' + (e && typeof e === 'object' && 'expected' in e ? 'got ' + JSON.stringify(e.actual) + ', want ' + JSON.stringify(e.expected) : String(e && e.message).split('\\n')[0]).slice(0, 110)) }
  }
  console.log('RESULT ' + JSON.stringify({ passed, total: cases.length, failures: failures.slice(0, 3) }))
})()
`
