# Assignment contract

Kind: change

## Objective and context

Add AGY alongside Codex and Claude Code for interactive work, delegated coding and independent review.
Follow `.specdev/project_notes/roadmap/designs/foundations/agent_provider.md`.

## Scope and non-goals

Consolidate existing provider definitions in one built-in registry. Register `agy` and add its CLI adapter, user guidance and focused regression coverage.
Reuse the existing installation, execution and review workflows. Leave plugins and AGY session continuation out of scope.

## Expected behavior

AGY uses the shared `AGENTS.md` and discovers SpecDev skills in `.agents/skills/`.
Users can select `agy` independently in the existing worker and reviewer profiles.

## Important decisions

The registry supplies names, roles, installation paths and supported options.
The AGY adapter translates the selected model, effort and role permissions into CLI arguments and decodes the response for existing SpecDev validation.
Require an AGY model when switching to AGY so another provider's default cannot carry over.

## Constraints and invariants

Preserve existing provider behavior, aliases, defaults and access policies.
Apply permissions per invocation without bypassing checks or changing global settings.
Use fresh AGY sessions and keep reviewers independent of workers.

## Delegated and reserved authority

Delegate registry consolidation and adapter details. Reserve changes to defaults, permissions and workflow rules for the user.

## Risks and assumptions

AGY can report success after denying an edit. Exit status alone cannot establish completion.

## Verification authority

Obtain explicit confirmation before tests. Use focused checks. Earlier smoke-test approval covered only the completed probes.

## Acceptance criteria

- AC-1: Discovery, guidance and profile validation use the registry. Existing configurations still work. Unsupported roles, effort or access settings fail before launch with a clear reason.
- AC-2: After init, update or tool skill changes, AGY exposes one working command per installed skill. Preserve user content and other providers' skills.
- AC-3: An AGY worker can complete a delegated edit and return a valid result. A denied required edit or an empty or invalid result cannot pass.
- AC-4: An AGY reviewer can inspect the candidate and return a validated verdict through `specdev reviewloop`. Block direct and shell writes. Refuse review if read-only access cannot be enforced.
