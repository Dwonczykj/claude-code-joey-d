import { test, expect } from 'claude-code/testing'
import { linkPrs, repoUrl } from './register'

const B = 'https://github.com/Fyxer-AI/web-app'

test('parses remotes', () => {
  expect(repoUrl('git@github.com:Fyxer-AI/web-app.git\n')).toBe(B)
  expect(repoUrl('https://github.com/Fyxer-AI/web-app')).toBe(B)
  expect(repoUrl('https://gitlab.com/a/b.git')).toBe(undefined)
})

test('links bare PR numbers only', () => {
  expect(linkPrs('merge #15579 then #16938.', B)).toBe(
    `merge [#15579](${B}/pull/15579) then [#16938](${B}/pull/16938).`,
  )
  expect(linkPrs(`see [#1234](${B}/pull/1234)`, B)).toBe(`see [#1234](${B}/pull/1234)`)
  expect(linkPrs('Fyxer-AI/eval#122 and `#15655` and #12', B)).toBe('Fyxer-AI/eval#122 and `#15655` and #12')
  expect(linkPrs('```\n#15655\n```', B)).toBe('```\n#15655\n```')
})

test('links Linear issues', () => {
  const L = 'https://linear.app/fyxer/issue'
  expect(linkPrs('PRE-5208 and ENT-150.', B)).toBe(`[PRE-5208](${L}/PRE-5208) and [ENT-150](${L}/ENT-150).`)
  expect(linkPrs('branch feat-PRE-3286-x and https://linear.app/fyxer/issue/PRE-5208', B)).toBe(
    'branch feat-PRE-3286-x and https://linear.app/fyxer/issue/PRE-5208',
  )
  expect(linkPrs(`[PRE-1](${L}/PRE-1) and \`ENT-2\``, B)).toBe(`[PRE-1](${L}/PRE-1) and \`ENT-2\``)
})
