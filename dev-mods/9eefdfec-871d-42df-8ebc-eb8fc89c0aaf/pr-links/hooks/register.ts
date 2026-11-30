import type { Register } from 'claude-code'

// "git@github.com:o/r.git" or "https://github.com/o/r(.git)" -> "https://github.com/o/r"
export const repoUrl = (remote: string): string | undefined => {
  const m = remote.trim().match(/github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/)
  return m ? `https://github.com/${m[1]}/${m[2]}` : undefined
}

// Linear team keys to link; add a team's key here to link its issues too.
const LINEAR = 'https://linear.app/fyxer/issue'
const TEAMS = ['PRE', 'ENT']
const issueRe = new RegExp(`(^|[^\\w/\\[-])((?:${TEAMS.join('|')})-\\d+)\\b(?!\\]\\()`, 'g')

// Links bare #123 and PRE-123 outside code, existing links and URLs;
// leaves owner/repo#123, branch names like feat-PRE-1-x and anchors alone.
export const linkPrs = (text: string, base?: string): string =>
  text
    .split(/(```[\s\S]*?```|`[^`\n]*`|\[[^\]\n]*\]\([^)\n]*\)|https?:\/\/\S+)/)
    .map((part, i) => {
      if (i % 2) return part
      const out = base ? part.replace(/(^|[^\w/\[#&])#(\d{3,7})\b(?!\]\()/g, `$1[#$2](${base}/pull/$2)`) : part
      return out.replace(issueRe, `$1[$2](${LINEAR}/$2)`)
    })
    .join('')

let base: string | undefined

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    const r = await $.process.run(['git', 'remote', 'get-url', 'origin']).catch(() => undefined)
    base = r && r.exitCode === 0 ? repoUrl(r.stdout) : undefined
    return next(e)
  })

  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (!/#\d|(PRE|ENT)-\d/.test(e.props.text)) return next(e)
    const text = linkPrs(e.props.text, base)
    return text === e.props.text ? next(e) : next({ ...e, props: { ...e.props, text } })
  })
}
