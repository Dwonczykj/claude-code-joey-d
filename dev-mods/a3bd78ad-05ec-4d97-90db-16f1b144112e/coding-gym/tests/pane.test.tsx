import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'coding-gym',
  component: 'Pane',
  requestId: 'gym',
  props: { title: 'Coding gym', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

const attempt = { id: 'normalise-email', title: 'Normalise an email address', tier: 1, before: 1000, after: 1014, score: 0.9, passed: 9, total: 9, planSec: 60, codeSec: 200, plan: 3, code: 3, planNote: '', codeNote: '', focus: 'name your edge cases', at: 0 }

test('the pane shows tier, rating, last result and the chart', async ($, on) => {
  on('store.get', (_, e) => ({ value: e.key === 'profile' ? { rating: 1014, auto: true, attempts: [attempt] } : undefined }))
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Coding gym: Mid 1014/ }))?.text).toContain('1014')
    expect(await ui.find({ type: 'Text', text: /Practise next: name your edge cases/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /Staff\s+1900 ┼/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /1000 ┼ ● ●/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('the band shows Start, Chart and the auto toggle, and Submit and Skip while a challenge runs', async ($, on) => {
  let isActive = false
  on('store.get', (_, e) => ({
    value: e.key === 'profile' ? { rating: 1000, auto: true, attempts: [attempt] } : e.key === 'active' && isActive ? { id: 'normalise-email', startedAt: 0, dir: '/x' } : undefined,
  }))
  const BAND = { plugin: 'coding-gym', component: 'AbovePrompt', requestId: 'band', props: { hasSurvey: false } } as const
  for (const surface of ['terminal', 'desktop'] as const) {
    isActive = false
    let ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ key: 'start' })).toBeTruthy()
    expect(await ui.find({ key: 'chart' })).toBeTruthy()
    expect(await ui.find({ key: 'coach' })).toBeTruthy()
    expect(await ui.find({ key: 'auto' })).toBeTruthy()
    expect(await ui.find({ key: 'submit' })).toBeFalsy()
    await ui.unmount()
    isActive = true
    ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ key: 'submit' })).toBeTruthy()
    expect(await ui.find({ key: 'close' })).toBeTruthy()
    expect(await ui.find({ key: 'reset' })).toBeTruthy()
    await ui.unmount()
  }
})

test('the history pane lists sessions newest first, and a folder row is a button', async ($, on) => {
  const sessions = [
    { n: 1, id: 'normalise-email', title: 'Normalise an email address', startedAt: 0, status: 'submitted', passed: 9, total: 9, delta: 14 },
    { n: 2, id: 'business-days', title: 'Count business days', startedAt: 0, dir: '/x/002-business-days', status: 'closed' },
  ]
  on('store.get', (_, e) => ({ value: e.key === 'sessions' ? sessions : undefined }))
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'coding-gym', component: 'Pane', requestId: 'gym-history', surface, props: PANE.props })
    expect(await ui.find({ key: 's2' })).toBeTruthy()
    expect(await ui.find({ key: 'r2' })).toBeTruthy()
    expect(await ui.find({ key: 'r1' })).toBeFalsy()
    expect(await ui.find({ type: 'Text', text: /#1 Normalise an email address/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('close parks a session, /gym resumes it with a new timer, /gym new starts a fresh folder', async ($, on) => {
  const kv = new Map<string, unknown>()
  const opened: string[][] = []
  on('process.run', (_, e) => {
    opened.push([...e.argv])
    return { value: { exitCode: 0, stdout: '/home/j\n', stderr: '' } }
  })
  on('fs.write', () => ({ value: undefined }))
  on('store.get', (_, e) => ({ value: kv.get(e.key) }))
  on('store.set', (_, e) => {
    kv.set(e.key, e.value)
    return { value: undefined }
  })
  on('store.delete', (_, e) => {
    kv.delete(e.key)
    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const run = async (args: string) => (await $.command.run({ command: 'gym', args })).text

  expect(await run('')).toMatch(/^#1 /)
  const first = (kv.get('active') as { dir: string }).dir
  expect(first).toMatch(/\/home\/j\/\.coding-gym\/sessions\/001-/)

  kv.set('active', { ...(kv.get('active') as object), startedAt: 0 })
  expect(await run('reset')).toMatch(/^Timer reset/)
  kv.set('active', { ...(kv.get('active') as object), startedAt: 0 })
  expect(await run('start')).toMatch(/reopened in Cursor\. Timer reset/)
  expect((kv.get('active') as { startedAt: number }).startedAt).toBeGreaterThan(0)
  expect((kv.get('active') as { startedAt: number }).startedAt).toBeGreaterThan(0)

  expect(await run('close')).toMatch(/^Closed/)
  expect(kv.get('active')).toBeUndefined()

  expect(await run('')).toMatch(/^Resumed #1 /)
  expect((kv.get('active') as { dir: string }).dir).toBe(first)

  await run('close')
  expect(await run('new')).toMatch(/^#2 /)
  const list = kv.get('sessions') as { n: number; status: string }[]
  expect(list.map(s => `${s.n}:${s.status}`)).toEqual(['1:closed', '2:open'])
})

test('a failed submission can be resubmitted and is scored from the challenge baseline', async ($, on) => {
  const failed = { id: 'normalise-email', title: 'Normalise an email address', tier: 1, before: 1000, after: 966, score: 0.2, passed: 4, total: 9, planSec: 100, codeSec: 200, plan: 1, code: 1, planNote: '', codeNote: '', focus: '', at: 1000000, n: 1, k: 1 }
  const kv = new Map<string, unknown>([
    ['profile', { rating: 966, auto: true, attempts: [failed] }],
    ['sessions', [{ n: 1, id: 'normalise-email', title: failed.title, startedAt: 0, dir: '/x/001-normalise-email', status: 'submitted', passed: 4, total: 9, delta: -34 }]],
  ])
  on('store.get', (_, e) => ({ value: kv.get(e.key) }))
  on('store.set', (_, e) => { kv.set(e.key, e.value); return { value: undefined } })
  on('store.delete', (_, e) => { kv.delete(e.key); return { value: undefined } })
  on('process.run', (_, e) => ({
    value: e.argv[1] === '--version'
      ? { exitCode: 0, stdout: 'v26', stderr: '' }
      : { exitCode: 0, stdout: 'RESULT ' + JSON.stringify({ passed: 9, total: 9, failures: [] }) + '\n', stderr: '' },
  }))
  on('fs.read', () => ({ value: 'module.exports = {}' }))
  on('fs.write', () => ({ value: undefined }))
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"plan":2,"code":3,"plan_note":"a","code_note":"b","focus":"c"}' } }))

  const ui = await $.ui.mount({ plugin: 'coding-gym', component: 'AbovePrompt', requestId: 'band', props: { hasSurvey: false }, surface: 'desktop' })
  expect(await ui.find({ key: 'resubmit' })).toBeTruthy()
  await ui.unmount()

  const text = (await $.command.run({ command: 'gym', args: 'submit' })).text
  expect(text).toMatch(/Attempt 2 on this challenge: tests 4\/9 -> 9\/9/)
  const list = (kv.get('profile') as { attempts: { k: number; before: number; after: number }[] }).attempts
  expect(list.map(a => a.k)).toEqual([1, 2])
  expect(list[1]!.before).toBe(1000)
  expect(list[1]!.after).toBeGreaterThan(966)
  expect((await $.command.run({ command: 'gym', args: 'submit' })).text).toMatch(/^No challenge running/)
})

test('/gym check retests the open or any numbered session without touching the rating', async ($, on) => {
  const kv = new Map<string, unknown>([
    ['profile', { rating: 1000, auto: true, attempts: [] }],
    ['sessions', [
      { n: 3, id: 'normalise-email', title: 'Normalise an email address', startedAt: 0, dir: '/x/003-normalise-email', status: 'closed' },
      { n: 4, id: 'business-days', title: 'Business days', startedAt: 0, dir: '/x/004-business-days', status: 'open' },
    ]],
    ['active', { id: 'business-days', startedAt: 1, dir: '/x/004-business-days', n: 4 }],
  ])
  const ran: string[] = []
  on('store.get', (_, e) => ({ value: kv.get(e.key) }))
  on('store.set', (_, e) => { kv.set(e.key, e.value); return { value: undefined } })
  on('fs.write', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('process.run', (_, e) => {
    ran.push(e.argv.join(' '))
    return { value: e.argv[1] === '--version'
      ? { exitCode: 0, stdout: 'v26', stderr: '' }
      : { exitCode: 0, stdout: 'RESULT ' + JSON.stringify({ passed: 7, total: 9, failures: ['weekend only: got 1, want 0'] }) + '\n', stderr: '' } }
  })
  const run = async (args: string) => (await $.command.run({ command: 'gym', args })).text

  expect(await run('check')).toMatch(/^#4 .*7\/9 tests \(weekend only.*Timer still running/)
  expect(await run('check #3')).toMatch(/^#3 .*7\/9 tests.*Rating unchanged/)
  expect(await run('check 9')).toMatch(/^No session #9/)
  expect(await run('open 3')).toMatch(/^#3 .*opened in Cursor/)
  expect(ran.some(a => a.includes('open -a Cursor /x/003-normalise-email/TASK.md'))).toBe(true)
  expect((kv.get('profile') as { rating: number }).rating).toBe(1000)
  expect((kv.get('active') as { startedAt: number }).startedAt).toBe(1)

})
