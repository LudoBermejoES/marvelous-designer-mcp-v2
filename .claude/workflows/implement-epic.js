export const meta = {
  name: 'implement-epic',
  description: 'Implements the ready beads of an epic: plan groups, one worktree agent per group, read-only review and fix rounds BEFORE merging, then sequential integration with scripts/dev/check.sh, approved branches only. Never closes beads.',
  whenToUse: 'An OpenSpec change has an epic with ready beads. Try dryRun first, and an epic of at most three beads the first time. Args: {epic, maxGroups?, dryRun?, target?} (target: integration branch the main checkout is on, default main).',
  phases: [
    { title: 'Plan', detail: 'Read ready beads, group by files, claim them' },
    { title: 'Implement and review', detail: 'Per group, in parallel: implement, read-only review of the branch, up to 2 fix rounds' },
    { title: 'Integrate', detail: 'Merge approved branches one by one, scripts/dev/check.sh after each, cleanup' },
  ],
}

const epic = args && args.epic
if (!epic) throw new Error('implement-epic needs args.epic (a bead id)')
const maxGroups = (args && args.maxGroups) || 4
const dryRun = !!(args && args.dryRun)
const target = (args && args.target) || 'main'

const str = { type: 'string' }
const strs = { type: 'array', items: str }
const reasoned = { type: 'object', properties: { beadId: str, reason: str }, required: ['beadId', 'reason'] }

const planSchema = {
  type: 'object',
  properties: {
    change: { type: 'string', description: 'OpenSpec change name from the openspec:<change> label' },
    groups: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: str, agentType: str, beadIds: strs, paths: strs, brief: str, acceptance: { type: 'array', description: 'each bead acceptance text, verbatim from bd show', items: { type: 'object', properties: { beadId: str, text: str }, required: ['beadId', 'text'] } } },
        required: ['name', 'agentType', 'beadIds', 'paths', 'brief', 'acceptance'],
      },
    },
    skipped: { type: 'array', items: reasoned },
    leftOut: { type: 'array', description: 'Ready beads not run only because of the maxGroups cap', items: reasoned },
  },
  required: ['change', 'groups', 'skipped', 'leftOut'],
}

const implSchema = {
  type: 'object',
  properties: {
    branch: { type: 'string', description: 'output of git rev-parse --abbrev-ref HEAD' },
    worktree: { type: 'string', description: 'output of git rev-parse --show-toplevel' },
    baseCommit: { type: 'string', description: 'commit the branch started from' },
    commit: str,
    filesChanged: strs,
    checks: { type: 'string', description: 'which checks ran and their result' },
    done: { type: 'boolean', description: 'true if every code and test part of the acceptance is met and checks are green; parts that need the running app or the owner are the orchestrator\'s and do not make it false' },
    notes: str,
  },
  required: ['branch', 'worktree', 'baseCommit', 'commit', 'filesChanged', 'checks', 'done', 'notes'],
}

const integrateSchema = {
  type: 'object',
  properties: {
    merged: strs,
    failed: { type: 'array', items: { type: 'object', properties: { branch: str, reason: str }, required: ['branch', 'reason'] } },
    checkPassed: { type: 'boolean', description: 'scripts/dev/check.sh green on main after the last merge' },
    mergeRange: { type: 'string', description: 'git range covering all merges, e.g. <main before>..HEAD' },
    changedFiles: strs,
    freedGB: { type: 'number' },
    notes: str,
  },
  required: ['merged', 'failed', 'checkPassed', 'mergeRange', 'changedFiles', 'freedGB', 'notes'],
}

const reviewSchema = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: { severity: { type: 'string', enum: ['major', 'minor', 'nit'] }, file: str, line: { type: 'number' }, summary: str },
        required: ['severity', 'file', 'line', 'summary'],
      },
    },
    acceptanceMet: {
      type: 'array',
      items: { type: 'object', properties: { beadId: str, met: { type: 'boolean' }, why: str }, required: ['beadId', 'met', 'why'] },
    },
  },
  required: ['findings', 'acceptanceMet'],
}

// ---- Plan -------------------------------------------------------------
phase('Plan')
// Default workflow agent (not code-reviewer): it needs Bash for `bd`.
const plan = await agent(
  `Plan the implementation of epic ${epic}. Do not edit files.
1. Run \`bd show ${epic}\` and \`bd ready --parent ${epic} --json\`. Read each ready bead (\`bd show <id>\`): description and acceptance.
2. Beads carry the label openspec:<change>. Read openspec/changes/<change>/design.md and its specs/ to know the contract. Return <change> as "change".
3. Group the ready beads: beads whose paths overlap go in the SAME group (run in bead order); otherwise one group per crate or folder. Each group lists "paths" (files or dirs it will touch). No path may appear in two groups.
4. Pick each group's agentType from .claude/agents: implementer for features and tests, debugger for a bug fix. It must be able to write files: never reviewer or security-auditor (read-only).
5. Exclude beads labelled owner-check, and beads that are ONLY an owner or org action (nothing to code). A bead whose code an agent can write but whose acceptance ALSO needs a live Marvelous Designer (plug-in install, live smoke, benchmarks without --mock-verify) is NOT skipped: plan it; the orchestrator does that check after the merge. List skipped beads in "skipped" with a reason.
6. At most ${maxGroups} groups. Beads of groups beyond the cap go in "leftOut" with a reason; never drop one silently.
7. "acceptance": for EVERY bead of the group, copy its acceptance criteria from \`bd show\` VERBATIM as {beadId, text}; later agents cannot run bd and judge against this text.
8. "brief": two or three lines of what the group must do, naming the design/spec points that matter.
9. ${dryRun ? 'This is a dry run: do NOT claim any bead.' : 'Claim every bead of the chosen groups: `bd update <id> --claim`. Do not claim skipped or left-out beads.'}
Never close beads.`,
  { phase: 'Plan', label: 'plan', schema: planSchema },
)
if (!plan) throw new Error('Plan agent returned nothing')

// The prompt asks for the cap, but the script enforces it too; anything it cuts is logged and reported.
// Read-only agent types cannot implement anything (qa-expert once produced an empty branch).
const groups = plan.groups.slice(0, maxGroups).map(g => (['reviewer', 'security-auditor'].includes(g.agentType) ? { ...g, agentType: 'implementer' } : g))
const capped = plan.groups.slice(maxGroups)
if (capped.length) log(`Cap: ${capped.length} group(s) over maxGroups=${maxGroups} not run: ${capped.map(g => g.name).join(', ')}`)
const leftOut = [...plan.leftOut, ...capped.flatMap(g => g.beadIds.map(beadId => ({ beadId, reason: `group "${g.name}" over maxGroups=${maxGroups}` })))]
leftOut.forEach(l => log(`Left out ${l.beadId}: ${l.reason}`))
plan.skipped.forEach(s => log(`Skipped ${s.beadId}: ${s.reason}`))
log(`Plan: ${groups.length} group(s): ${groups.map(g => `${g.name} [${g.beadIds.join(',')}]`).join('; ')}`)

if (dryRun || groups.length === 0) {
  return { dryRun, plan, groups, skipped: plan.skipped, leftOut, note: dryRun ? 'Dry run: nothing implemented, no bead claimed.' : 'Nothing to implement.' }
}

// ---- Implement, review, fix: one pipeline per group, no barrier ---------
phase('Implement and review')
const MAX_FIX = 2
const approvedBy = (rv, ids) => !!rv && !rv.findings.some(f => f.severity === 'major') &&
  ids.every(id => { const a = rv.acceptanceMet.find(x => x.beadId === id); return a && a.met })
const openOf = rv => (rv ? rv.findings.filter(f => f.severity === 'major').map(f => `${f.file}:${f.line} ${f.summary}`)
  .concat(rv.acceptanceMet.filter(a => !a.met).map(a => `${a.beadId} acceptance not met: ${a.why}`)) : ['review returned null'])
const acc = g => g.acceptance.map(a => `- ${a.beadId}: ${a.text}`).join('\n')
const fmt = (rv, ids) => rv.findings.map(f => `[${f.severity}] ${f.file}:${f.line} ${f.summary}`).concat(rv.acceptanceMet.filter(a => ids.includes(a.beadId) && !a.met).map(a => `[acceptance] ${a.beadId}: ${a.why}`)).join('\n')

const outcomes = await pipeline(
  groups,
  // 1. Implement (groups own disjoint paths, so they run in parallel, each in its own worktree)
  g => agent(
    `You own group "${g.name}" of epic ${epic}. Beads: ${g.beadIds.join(', ')}. Acceptance criteria you must meet (\`bd show <id>\` has the full bead):
${acc(g)}
 Beads are already claimed; do NOT claim, close or edit them.
What to do: ${g.brief}
You own these paths: ${g.paths.join(', ')}. Do not edit files outside them, nor other groups' paths (${groups.filter(o => o !== g).flatMap(o => o.paths).join(', ') || 'none'}); if you need a change there, stop and say so in notes.
Do the beads in order. House rules: work test-first (failing test, then make it pass), run Python through scripts/dev/run.sh <worktree> "<cmd>" (targeted pytest files while iterating, scripts/dev/check.sh <worktree> before finishing), make sure the SubagentStop gate would pass, do not touch a live Marvelous Designer or install the plug-in, keep hash-pinned files (extend-exclude in pyproject.toml) byte-identical, do not push, do not touch ${target}. First check that \`git merge-base --is-ancestor ${target} HEAD\` succeeds; if not, run \`git merge --ff-only ${target}\` before starting. Commit on your worktree branch (message references the bead ids), then report the branch from \`git rev-parse --abbrev-ref HEAD\`, the worktree from \`git rev-parse --show-toplevel\`, baseCommit (the commit your branch started from), the commit, the files changed, the checks you ran, and done=true if every code and test part of the acceptance is met (a part that needs a live Marvelous Designer or the owner is checked by the orchestrator after the merge; mention it in notes, it does not make done false).`,
    { agentType: g.agentType, isolation: 'worktree', phase: 'Implement and review', label: g.name, schema: implSchema },
  ),
  // 2. Review the branch; fix and re-review up to MAX_FIX times
  async (first, g) => {
    const rec = { group: g.name, beadIds: g.beadIds, status: 'approved', rounds: [], final: first, review: null }
    if (!first) return { ...rec, status: 'implementer-null' }
    // done=false with a commit still goes to review: an acceptance part that needs a live Marvelous Designer
    // or the owner is the orchestrator's check after the merge, and the reviewer judges the rest.
    if (!first.branch || !first.commit) return { ...rec, status: 'not-done' }
    if (!first.done) log(`${g.name}: implementer says done=false (${first.notes.slice(0, 160)}); reviewing anyway`)
    let cur = first
    for (let round = 0; ; round++) {
      const rv = await agent(
        `Review the branch ${cur.branch} of group "${g.name}", epic ${epic} (change "${plan.change}"), BEFORE it is merged. You can only read files (no git, no shell): the branch is checked out at ${cur.worktree}; read the changed files there (absolute paths under that directory): ${cur.filesChanged.join(', ')}.
Judge them against (a) the acceptance criteria of beads ${g.beadIds.join(', ')} (you cannot run bd; verbatim):
${acc(g)}
and (b) openspec/changes/${plan.change}/specs and design.md. Group brief: ${g.brief}
Report findings with severity (major = wrong behaviour, spec violation or missing acceptance; minor; nit), file, line, and for each bead whether its acceptance is met and why. Judge only what code and tests can show: parts that need running commands (ruff, pytest: the gate and the integrator run them), a live Marvelous Designer or the owner do NOT make it false; name them in "why" as left to the orchestrator. Say "met: false" when the code or tests contradict the acceptance or are missing.`,
        { agentType: 'reviewer', phase: 'Implement and review', label: `review ${g.name} #${round + 1}`, schema: reviewSchema },
      )
      rec.review = rv
      rec.final = cur
      rec.rounds.push({ branch: cur.branch, approved: approvedBy(rv, g.beadIds), open: openOf(rv) })
      if (!rv) { log(`Blocked: ${g.name}: reviewer returned null`); return { ...rec, status: 'review-null' } }
      if (approvedBy(rv, g.beadIds)) return rec
      if (round >= MAX_FIX) {
        log(`Blocked: ${g.name} after ${MAX_FIX} fix round(s), not integrated. Open: ${openOf(rv).join(' | ')}`)
        return { ...rec, status: 'blocked' }
      }
      const fixed = await agent(
        `Fix review findings on group "${g.name}", epic ${epic}. Beads: ${g.beadIds.join(', ')} (claimed; do NOT claim, close or edit them).
You start in a fresh worktree. FIRST bring in the reviewed branch: \`git merge --ff-only ${cur.branch}\`; if that is refused because your worktree base differs, run \`git merge ${cur.branch}\`. Its files are also at ${cur.worktree}. Do not push, do not touch ${target}, do not start the app.
Fix every major finding and acceptance gap below, plus the minor ones that are cheap. Work test-first (failing test, then make it pass), run the checks the SubagentStop gate runs, commit on your own branch (message references the bead ids). Stay inside these paths: ${g.paths.join(', ')}.
Acceptance criteria:
${acc(g)}
Findings:
${fmt(rv, g.beadIds)}
Then report the branch from \`git rev-parse --abbrev-ref HEAD\`, the worktree from \`git rev-parse --show-toplevel\`, baseCommit, the commit, ALL files changed since the group's base (including the reviewed branch's), the checks you ran, and done=true if every code and test part of the acceptance is met (a part that needs a live Marvelous Designer or the owner is checked by the orchestrator after the merge; mention it in notes, it does not make done false).`,
        { agentType: g.agentType, isolation: 'worktree', phase: 'Implement and review', label: `fix ${g.name} #${round + 1}`, schema: implSchema },
      )
      if (!fixed || !fixed.branch || !fixed.commit) {
        log(`Blocked: ${g.name}: fix agent ${fixed ? 'done=false: ' + fixed.notes : 'returned null'}`)
        return { ...rec, status: 'blocked' }
      }
      cur = fixed
    }
  },
)

const results = groups.map((g, i) => outcomes[i] || { group: g.name, beadIds: g.beadIds, status: 'stage-failed', rounds: [], final: null, review: null })
const ready = results.filter(r => r.status === 'approved')
results.filter(r => !ready.includes(r)).forEach(r => log(`Not integrated: ${r.group} (${r.status}${r.final && r.final.notes ? ': ' + r.final.notes : ''})`))

// ---- Integrate --------------------------------------------------------
// Barrier by design: the integrator needs every approved branch to merge them in one sequence on main.
phase('Integrate')
let integration = null
if (ready.length === 0) {
  log('No approved branches; skipping Integrate.')
} else {
  integration = await agent(
    `Merge these reviewed and approved branches into ${target} in the main checkout, in this order: ${ready.map(r => r.final.branch).join(', ')}. (A fix branch already contains its implementer's commits: merge only the branches listed.)
Follow your procedure: git status clean on ${target} first, \`git merge --no-ff\` one by one, \`scripts/dev/check.sh\` after each merge, fix only merge breakage, stop at the first failure you cannot fix and report it in "failed" (with the remaining branches, unmerged). Then run scripts/dev/clean-worktrees.sh and report the space freed in GB.
Return mergeRange (the commit of ${target} before your first merge .. HEAD) and changedFiles. Do NOT push, tag, bump versions or release. Do not touch beads.`,
    { agentType: 'integrator', phase: 'Integrate', label: 'integrate', schema: integrateSchema },
  )
  if (!integration) log('Integrator returned null')
}

// ---- Report -----------------------------------------------------------
const mergedBranches = integration ? integration.merged : []
const green = !!(integration && integration.checkPassed)
const isMerged = r => r.status === 'approved' && mergedBranches.some(m => m.includes(r.final.branch))
const closable = []
const needChecks = []
for (const r of results) {
  const touchesUi = !!r.final && r.final.filesChanged.some(f => /^(plugin\/|src\/marvd_mcp\/(adapters|broker|bundle|install|install_v3|bootstrap)\b)/.test(f))
  for (const id of r.beadIds) {
    if (r.status !== 'approved') needChecks.push({ beadId: id, why: `not integrated: ${r.status}` })
    else if (!isMerged(r)) needChecks.push({ beadId: id, why: 'not merged' })
    else if (!green) needChecks.push({ beadId: id, why: `scripts/dev/check.sh not green on ${target}` })
    else if (touchesUi) needChecks.push({ beadId: id, why: 'Touches the in-app dispatcher, bridge or install path: orchestrator runs the verify-live skill in the main checkout before closing' })
    else closable.push(id)
  }
}

return {
  plan,
  groups: results.map(r => ({
    group: r.group,
    beadIds: r.beadIds,
    verdict: r.status,
    reviewRounds: r.rounds.length,
    fixRounds: Math.max(0, r.rounds.length - 1),
    openFindings: r.status === 'approved' || !r.rounds.length ? [] : r.rounds[r.rounds.length - 1].open,
    findingsLeft: r.review ? r.review.findings.filter(f => f.severity !== 'major') : [],
    branch: r.final ? r.final.branch : null,
    merged: isMerged(r),
    rounds: r.rounds,
  })),
  integration,
  skipped: plan.skipped,
  leftOut,
  nextSteps: {
    note: 'The workflow never closes beads. The orchestrator closes them with the reason it verified.',
    closableAfterReadingReview: closable,
    needChecks,
    ownerOrGuiBeads: plan.skipped.map(s => s.beadId),
    blocked: results.filter(r => r.status === 'blocked' || r.status === 'review-null').map(r => r.group),
    unmerged: results.filter(r => !ready.includes(r)).map(r => r.group).concat(integration ? integration.failed.map(f => f.branch) : []),
  },
}
