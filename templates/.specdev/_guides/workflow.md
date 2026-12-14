# Workflow reference

## Direct and Adhoc

Use [the main guide](../_main.md) for request routing, Direct documentation,
and cross-repository notes. This section owns Adhoc lifecycle and delivery rules.

Use Adhoc only when the user explicitly chooses it for a bounded edit
that does not need an Assignment contract and review cycle. Adhoc has no
RippleGraph run. `adhoc start` requires an existing Git HEAD and a clean
worktree unless `--adopt-dirty` explicitly adopts the exact expanded eligible
path manifest for all existing changes.

“Does not want an Assignment” means the bounded detour should not become a new
Assignment; it does not terminate unrelated focused work. A standalone
Assignment or Mission may be preserved while its contract is forming or awaiting
approval, and an Assignment may also coexist at a quiescent approved
pre-implementation boundary. Its identity, focus, run, contracts, approvals,
children, artifacts, and Attempts remain outside Adhoc ownership. Established
execution/Git boundaries, unsupported positions, live or ambiguous Attempts,
dirty product work, pending revalidation, or uncertain ownership block before
state creation, and `--adopt-dirty` cannot absorb the conflict.

The focused workflow cannot advance during the detour. Finish and cancel keep
the same owner and record the required check after the detour. Recheck affected
contract assumptions, then run `specdev adhoc revalidate --contract=unchanged
--outcome="<summary>"` before the next approval, execution, or Git boundary.
Reporting `--contract=changed` keeps that gate closed. Shelving and abandonment
remain explicit terminal user choices.

Start classifies every expanded dirty path. Independent Discussion and Test Audit
paths remain outside Adhoc ownership. If a callable owns any requested path,
the whole adoption is refused. An accepted adoption persists the exact path/status
manifest at the starting revision. An execution or Git boundary, live or ambiguous
worker, reviewer, or controller Attempt, or uncertain ownership blocks start.
`adhoc finish` requires an unchanged HEAD, verifies the manifest, writes one
small commit-derived receipt, and creates one delivery commit. It stages the
persisted manifest and valid Adhoc-owned paths through an exact temporary-index
transaction. It clears active state only after checking the delivery commit and
remaining owned changes. Requested, committed, rejected, and remaining facts
come from Git. Failed verification attempts and passing reruns stay in the receipt. `adhoc cancel`
removes only the ignored active marker and leaves source changes untouched.
If focused work coexists, finish and cancel both leave its revalidation record.
Receipts are not knowledge-index sources. `knowledge/workflow/adhoc-history.md`
explains how to search receipts and Git history.

After implementation, complete one required simplification checkpoint before final
verification and delivery. Look for duplicated logic, production paths used only by
tests, hard-coded checks, unnecessary data structures, repeated traversals, and
excess abstraction. Preserve functionality, performance, required validation, and
approved roadmap designs. Fewer loops or checks alone are not improvements. Prefer
existing code and straightforward functions; do not introduce classes during this
pass. Make only clear improvements within the approved scope. Edits are optional;
if none are warranted, proceed unchanged. Record the result and any broader
opportunity worth deferring in the existing delivery artifact. Do not create a new
document or repeat cleanup indefinitely. Run only affected, authorized checks after
edits and reuse valid evidence when unchanged.

For Adhoc, include the brief result in `adhoc finish --outcome="..."` so the existing
receipt retains it. This adds no contract approval or independent review gate.

## Assignment

Use `_guides/assignment_guide.md`. Approval is the only routine user gate;
successful evidence and implementation review complete automatically.
The Git boundary is established immediately before implementation. Existing
product changes require an explicit inspect/checkpoint/adopt decision. A
standalone Assignment ends in one host-owned delivery commit; Mission children
remain owned by the Mission controller.

An approved standalone Assignment may instead reach a successful negative
conclusion with `specdev assignment close <id> --outcome=unsupported`. The user
must provide a reason and written evidence, inspect the exact HEAD/ownership
plan, and confirm it with `--snapshot=owned`. SpecDev then records
`unsupported.md` and terminal status, compacts only owned runtime, clears focus,
and publishes those effects as one exact commit. Concurrent or unattributed
dirt remains unstaged and is reported by owner. Unsupported history is
immutable; `specdev assignment --from-assignment=<id>` creates a fresh contract,
approval, evidence, and delivery boundary.

## Mission

A Mission is a static foreground workflow with a simple static-wave
`design/assignments.yaml` queue. The contract defaults to `Initial child plan:
single`; use `planned` only for a worker context limit, an information
dependency, an intermediate decision, or independent verification/rollback.
File count and multiple Tasks are not split reasons. A full-scope single child
is derived from the approved Mission contract and its exact implementation
review may satisfy Mission convergence when the candidate digest still matches.
The Mission contract follows the same proportionality rule as an Assignment:
reference project context, avoid plan details, and keep only independent
observable acceptance criteria. Multi-child contracts are concise deltas that
inherit parent authority rather than reproducing the Mission brainstorm.
After approval, blocking review/evidence and explicit required follow-up open
stable durable gaps. Each gap receives a focused resolution Assignment and,
when it remains unresolved, advances automatically through resolver and
arbiter stages without sharing another child's recovery allowance. Repair
descendants retain their parent gap identity, restarts deduplicate the same
signal, and terminal semantic, authority, and infrastructure failures remain
distinct. Immediately after contract approval, the user explicitly chooses
inline or spawned implementation for the whole Mission; there is no silent
default. Inline returns every implementation, repair, and resolver obligation to
the current main coding session. Spawned retains automatic workers. Both execute
ordered children sequentially in the existing checkout, with local exact-path
checkpoints. Unadopted dirty product paths block implementation; explicit adoption
uses an exact JSON path array through `--adopt-paths=<file>`. Child progress
records `owned_paths` as product paths with their final SHA256 byte identities.
Unrelated paths and index entries remain untouched. A real starting commit and
attached checkout are required. History rewrites that lose recorded revisions
block continuation; status and guarded abandonment remain available.

Mission Brainstorm review is optional and never approves the contract.
A reviewed child that only exceeds automatic authority pauses at an exact
user-reapproval identity. Repeated `mission run` and `mission status` calls are
provider-free until the user runs the displayed `mission approve-divergence`
or `mission reject-divergence` command.

A planned child may use `execution: evidence-only` only with an exact
`observation_command` equal to the Mission final-verification command. A
negative observation remains failed evidence but returns as
completed-with-follow-up so the Mission can open a repair gap. Ordinary
implementation children cannot use that disposition.

`specdev mission adopt-successor M00001 --assignment=00042` is exceptional
recovery for an active Mission blocked inside its owned child. The first call is
read-only and prints a content-addressed plan; `--confirm=<snapshot>` applies
only that unchanged plan. Candidate ancestry, contract/review/evidence hashes,
the exact command and environment policy, cleanup identity, predecessor
authority, and excluded dirt all fail closed. Adoption links superseding
evidence and returns the nested graph without rerunning a provider or command.

### Mission verification ownership

Single-child Mission contracts declare which criteria the child must prove before
review, and which remain pending for the controller:

```markdown
## Verification ownership

- Child acceptance: AC-1, AC-2, AC-3, AC-4
- Mission acceptance: AC-5
```

List every parent criterion exactly once. Use `none` for an empty Mission list.
Keep mixed obligations in the parent; split criteria before approval when necessary.
The generated child inherits all behavior and scope, but only child-owned acceptance.
Older approved contracts without this section keep their original full-scope child
acceptance. Use the confirmed recovery below if that child reaches an evidence cycle.
The exact final integrated command remains a required controller gate. Child readiness
is not Mission success. Focused child receipts need explicit acceptance authority.

An existing approved full-scope child can recover a verification-order conflict
without changing either approved contract. Prepare an explicit JSON mapping:

```json
{
  "child_acceptance": ["AC-1", "AC-2", "AC-3", "AC-4"],
  "mission_acceptance": ["AC-5"],
  "evidence": [{ "index": 6, "acceptance": ["AC-1", "AC-2", "AC-3", "AC-4"] }]
}
```

Evidence indices are zero-based positions in the child's progress verification array.
Select only focused evidence whose command and scope prove the listed criteria.
The command validates passing status, revision, supersession, and current product
ownership. Confirmation authorizes those exact receipts on that exact candidate.
Original qualification receipts remain unchanged. Omit `evidence` to collect new
authoritative focused evidence instead. A saved amendment approval does not confirm
this new plan. Store the mapping under `.specdev/cache/` to keep it outside product ownership.

```bash
specdev mission verification-boundary M00001 --child=00084 --mapping=.specdev/cache/boundary.json
specdev mission verification-boundary M00001 --child=00084 --mapping=.specdev/cache/boundary.json --confirm=<preview-digest>
```

Inspect the preview's old approval, proposed mapping, selected receipts, candidate,
and retained review state before confirmation. Recovery requires the active child
at implementation review or repair and refuses live or ambiguous execution. Retry
an interrupted operation with the same mapping and digest. Original contracts,
receipts, and blocked review artifacts remain in history. Review starts fresh under
the confirmed boundary. At a repair node, provide the normal foreground repair result.
Then run `specdev mission run M00001`. Only passing final integrated evidence and
required review can complete the Mission. This command cannot change product scope
or serve as a general contract amendment.

## Roadmap

Use ASD-STE100 as the default style for Roadmap prose: designs, Forecast, Todo, drafts, and review comments.
Write short, direct sentences with one main idea each. Prefer active voice and consistent technical terms.
Allow natural wording and established software terms when strict STE would reduce clarity or precision.
Preserve exact paths, commands, identifiers, and code. Formal dictionary compliance is not required.
The 80% aim describes flexibility, not a score or acceptance threshold. Keep existing document structure and word limits.
Apply the style when editing existing notes; no separate rewrite is required.

`specdev roadmap` is an explicitly user-selected, stateless collaboration lane.
It reports the standard files and the writable recursive
`roadmap/designs/**/*.md` plus
`roadmap/forecast.md` and `roadmap/todo.md` boundary without creating or
changing state. Every design
Markdown file must contain fewer than 800 words (maximum 799). Besides
`core_concepts.md` and `source_code_folder_structure.md`, each design note must
cover one independent feature or module and minimize overlap with the standard
notes and its peers. The standard notes remain at the designs root; other notes
may use folders that mirror their conceptual parent-child hierarchy. Designs
retain high-level stable abstractions, general concepts, reusable conceptual
templates, deliberate design choices, and their tradeoffs. Examples may clarify
the intended design, but implementation details must not be reproduced.
Except for `source_code_folder_structure.md`, each design note begins with
general descriptions and moves toward more specific detail, while remaining
free to use whatever headings, sections, or other Markdown organization fits
the subject. At the end, every design note except `core_concepts.md` and
`source_code_folder_structure.md` identifies each source file it targets and
gives the maximum total line count for the completed file; no particular format
is required for that ending information. Design notes other than the two
standard cross-cutting notes may include a small relevant folder tree and a
pseudocode section when either helps clarify the design; neither is required.
Only when the user explicitly requests a separate public-function design note,
Roadmap suggests concise typed signatures aligned with the implementation or
approved target. Classes use CapCase; named instances and returned values use
`snake_case`. Each signature shows its return type and briefly describes the
returned value, with custom types, important side effects, and failures clarified
when helpful. This is optional guidance, not a standard filename, scaffold,
fixed format, or validation rule.
Outside those permitted illustrations and the deliberate source targets and line
caps, conceptual design notes exclude runtime mechanics, verification history,
code reproduction, and incidental source-code references rather than duplicating
the code.
`forecast.md` is a future-work roadmap of approved design
requirements absent or incomplete in current code. The designs are the target
state: forecast identifies code gaps versus designs, never design gaps versus
code. Code may be a superset; code-only features create neither forecast items
nor automatic design updates. The user separately initiates Roadmap
collaboration to incorporate those features into the designs. When creating or
revising the forecast, the coding agent quickly inspects current code read-only
and lists code gaps in dependency order. Each gap is its own numbered Markdown
section containing fewer than 200 words (maximum 199) and identifies the
Roadmap design note or notes it is based on. `todo.md` records user-selected
non-architecture future work rather than design-derived gaps. Todo items use
the same dependency order followed by user priority, numbered Markdown section
format, and fewer-than-200-word limit as Forecast items, but omit provenance
metadata and `Based on:` references. For design notes, the coding agent
reports the intended final destination and a concise scope, then writes only
after explicit user approval. Approval authorizes a `*_draft.md` draft within
that agreed direction. After writing the draft, the agent reports only the
draft Markdown path for user inspection. After user approval, the draft is
promoted to the final `.md` path and the agent automatically commits the
published design-note change. The agent reports only that final path and commit.
The agent does not echo the full document or diff unless asked. Product code and
all other paths remain read-only. Roadmap creates no identity, graph, receipt, or
snapshot. Draft writes are not committed automatically; published design-note
changes are committed after user approval. Roadmap does not authorize
implementation of a Forecast or Todo item. It has no active lifecycle and
applies only during explicit
roadmap collaboration. Selecting another lane immediately supersedes Roadmap;
no exit command or state transition is required.

## Discussion

A Discussion is a RippleGraph callable and never becomes the focused scheduler.
It may inspect changing repository state but treats product code as read-only.
Its `brainstorm/proposal.md` and `brainstorm/design.md` remain required, while
useful supporting regular files and nested directories may also live beneath
`brainstorm/`. Completion records start/end revisions and a deterministic
recursive artifact manifest. Promotion creates a fresh Assignment or Mission,
revalidates that exact manifest, and preserves it as provenance. Artifacts
edited after completion must be restored or copied into a new Discussion before
promotion.

## Test Audit

`specdev test-audit "<scope>"` is another isolated callable. It reads product
code and tests but writes only `audit.md` and `assignment-contract.md` in its own
folder. Each removal needs a reason, retained protection, cost impact, and
confidence. `--complete` freezes the artifacts; `specdev assignment
--from-test-audit=TA00001` copies the exact contract into the normal approval
workflow before any test is changed.

## Profiles and guides

`.specdev/agents.yaml` chooses `implementation.mode: auto | inline | spawned`
and the worker/reviewer provider, model, effort, and timeout. Omission defaults
to `auto`, which freezes to inline for an ordinary standalone Assignment.
Mission implementation instead uses its explicit post-approval choice. Ignored
`cache/agents.local.yaml` overrides repository configuration on one machine.
Prompts and up to three selected guides define temporary work; there are no
permanent reviewer personas.
For AGY, set `provider: agy` and specify a model from `agy models` in the selected role. Use `network: false`. AGY uses fresh sessions.
Only `specdev reviewloop` produces a transition-authorizing result envelope.
Native Codex, Claude, AGY, or Cursor review sessions remain advisory and their plain
Markdown must not be treated as a SpecDev verdict.

An unwanted nonterminal Mission ends with `specdev mission abandon M00001
--reason="..."`. The first pass is read-only and displays a content-addressed
plan. Only the matching `--confirm=<plan-digest>` may publish the distinct
`abandoned` terminal state. Abandonment preserves Mission/base/child branches,
registered child worktrees, queue, evidence, and partial artifacts; it records
no delivery, performs no landing or deletion, and makes every mutating Mission
command refuse the terminal record.

For standalone reviewer continuation and repair recovery, use
`_guides/assignment_guide.md`.

For delivery that the user accepts with incomplete verification, use
`specdev mission close M00001 --outcome=accepted-with-limitations
--evidence=<acceptance-note>`. The note must record the limitations and the user's
acceptance. Present the read-only plan and obtain explicit user acceptance before
repeating the command with its exact `--confirm=<plan-digest>`. Never infer
acceptance from a failed check or from an instruction to continue implementation.
Changed evidence or lifecycle state requires a new plan and confirmation.

Closure records terminal status `closed` and outcome `accepted-with-limitations`.
Failed Missions can use this same confirmation flow, including after successor
handoff and delivery. Terminal failure records its state and runtime history in
an exact local commit. Handoff releases only owned focus and retains the failed
Mission's closure and recovery records. Retry interrupted failure publication with
`specdev mission run <id>`; it does not restart failed execution.
Foreground focus selects a work item; runtime focus controls execution. Changing
foreground focus does not repair missing runtime or activate an older checkpoint. The closure record retains
the original failure state. An already terminal failed lifecycle remains unchanged;
closure does not restart it or turn failed verification into success.
Verification remains incomplete. Contracts, failures, missing evidence, code,
artifacts, and runtime history remain intact. Unfinished owned children close
without verified completion. The owned scheduler stops, focus is released, and
an exact local closure commit records the transition. No landing occurs.
Live or ambiguous execution blocks closure. Retry the exact confirmed command
after an interrupted closure. A closed Mission cannot resume. Subsequent Adhoc
work can start; unrelated dirty work still follows normal adoption rules.

## Knowledge

Markdown under `knowledge/` is durable; `cache/knowledge.sqlite` is generated.
Read `project_notes/big_picture.md` unconditionally when starting a new
Assignment or Mission. In every other lane, read it only when project-wide
intent is materially relevant; resumed work relies first on its durable
contract and artifacts unless that context is missing, stale, or changed. Use
default precise all-term or quoted-phrase search at the planning or uncertainty
boundary instead of reading every note; reserve `--mode=broad` for explicit
any-term discovery. Narrow noisy
partial matches with distinguishing terms or phrases. Assignment records useful
paths in its plan; Mission searches once and passes relevant paths to children;
Adhoc searches only for unfamiliar behavior or conventions. Search unexpected
symptoms again. Treat matches as historical leads and verify relevant current
code, including hard-coded counts, enumerated families, or other closed-world
assumptions. Reusable constraints missing from living knowledge go through an
evidence-bound, user-approved curation proposal; source is not bulk-indexed or
promoted by search. FAQ entries past `review_after` require explicit
`--include-stale` and revalidation; `status: superseded` stays outside default
scope.

`specdev knowledge curate` scans without authoritative mutation, validates an
exact content-addressed proposal, separates big-picture approval, publishes only
approved Markdown, writes one idempotent receipt, and automatically rebuilds the
disposable index. Resume with `--status`. A failed rebuild leaves published truth
in place and reports `specdev knowledge rebuild`. The legacy `knowledge distill`
brief remains read-only compatibility and is not a publication workflow.
Bounded `--repo-evidence=path#Lstart-Lend` attaches clean tracked current-code
bytes and their Git boundary to a proposal, but never replaces durable-source,
verification, owner, destination-approval, receipt, or rebuild requirements.

## Verification

When proposing a change, name the focused verification commands if they are known.
Use existing explicit approval for those commands within the agreed task scope.
If approval is missing, ask once for the known commands before running them.
Necessary reruns after a fix use that approval unless the user limits or revokes it.
Ask again only when a command, its effects, or the authorized scope changes, or
repository instructions require separate approval for each run. Approval to edit
does not itself authorize tests. Do not rerun passing checks without a reason.

Focused evidence first. Reuse the same command on the same revision. A
standalone Assignment may run a full suite at most once only when approved scope
requires it. Mission children never run the full suite; the Mission may run one
exact final integrated command per final candidate. Repository instructions can
require an additional explicit user confirmation.

When work adds or upgrades an external dependency, resolve its version from the
package manager or registry during the Attempt and inspect available lockfile
and audit evidence. Direct high/critical advisories block review unless the
approved contract explicitly accepts them. Lockfile-only resolution is not
install or launch evidence.

## Commit identity

Authoritative SpecDev commits use trailers: `SpecDev-Adhoc`,
`SpecDev-Assignment`, and/or `SpecDev-Mission`, plus `SpecDev-Commit-Type`.
Commit hashes are derived from Git when needed. Do not put an ending commit hash
inside an artifact that is part of that same commit.
