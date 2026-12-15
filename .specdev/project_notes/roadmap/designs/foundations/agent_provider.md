# Agent Provider

Parent design: `./coding_agent_role.md`

An agent provider connects a coding CLI to SpecDev. The provider determines how
an agent receives instructions and returns results. The role determines what
the agent may do. Users can select a different provider for each role.

AGY (Google Antigravity CLI), Codex, and Claude Code support the same three roles.
A foreground agent works directly with the user. A worker implements an approved
scope. An independent reviewer inspects a candidate through `specdev reviewloop`.
For example, a user can plan in AGY, delegate implementation to Codex, and
request a review from AGY in a fresh session.

## One built-in registry

The registry defines each provider once. Each entry declares its stable ID,
accepted names, project discovery rules, installation targets, supported roles,
and execution adapter where applicable. It describes model selection, effort
levels, access controls, and session capabilities for each supported role.

Commands use the registry for discovery, validation, and user guidance.
Adding a provider requires a registry entry and any necessary adapter.
Workflow rules stay independent of provider names. Built-in registration
keeps the supported combinations explicit. Adding a provider requires a
SpecDev release.

Use `agy` for both skill selection and execution profiles. Preserve existing
names, including `claude-code` for skills and `claude` for execution. Preserve
existing profile defaults and explicit selections. Cursor and OpenCode retain
their respective integrations. Support for one capability never implies another.

## Foreground integration

Initialization and update use the same registry to install project instructions
and core command skills. AGY shares `AGENTS.md` with Codex and discovers skills
under `.agents/skills/`. Preserve existing Codex and Claude skill locations.
All providers use the same canonical SpecDev instructions.

Manage a shared destination once. Preserve user instructions and unrelated
skills. When a CLI searches multiple skill locations, expose one effective
command per skill. A shared path alone cannot identify which CLI the user runs.

Tool skill installation, synchronization, and removal use the same provider
targets. Explicit selection works without prior detection. Removing one target
preserves wrappers that another active target still needs.

## Delegated execution

The profile selects a provider for each delegated role. The adapter translates
the resolved profile into native CLI options and converts native output into
the common result format. The [agent runtime](./agent_runtime.md) owns process
control, repository checks, and result validation.

AGY uses structured streaming output for workers and reviewers. The adapter
maps intermediate events to brief activity updates, such as session start or
tool completion. Public progress excludes raw event content, prompts, tool
arguments and tool output.

A quiet interval alone does not prove that an agent has stalled. Progress
events do not extend the timeout or change permissions. Only a complete final
result that passes SpecDev validation can authorize a workflow transition.
If the stream ends without a valid final result, the workflow cannot advance.

Reject an unsupported role, effort level, or access policy before launch.
Identify the provider and the unmet requirement. Never silently substitute a
provider or relax permissions. In particular, AGY must enforce read-only
access to the candidate during review. A planning prompt alone cannot
establish that boundary.

Workers cannot review their own work. When both roles use the same provider,
keep their sessions separate and apply the usual independence checks.
A fresh review must work without session continuation. Enable continuation
only when the adapter can bind the exact session to an eligible review under
the [continuation rules](../workflow/lanes/assignment/assignment_reviewer_session_continuation.md).

## Source Targets

Maximum total lines per completed file:

- `src/utils/provider-registry.js` — 220
- `src/utils/agents.js` — 60
- `src/utils/agent-profiles.js` — 160
- `src/utils/provider-adapters.js` — 190
- `src/utils/providers/agy.js` — 180
- `src/utils/providers/claude.js` — 160
- `src/utils/providers/codex.js` — 120
- `src/utils/providers/cursor.js` — 120
- `src/commands/init.js` — 850
- `src/commands/update.js` — 680
- `src/utils/update.js` — 500
- `src/utils/update-completion.js` — 280
- `src/commands/skills-install.js` — 190
- `src/utils/wrappers.js` — 110
