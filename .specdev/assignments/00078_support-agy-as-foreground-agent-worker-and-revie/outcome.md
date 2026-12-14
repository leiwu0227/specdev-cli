# Outcome

## Delivered behavior

AGY shares the foreground instructions and uses .agents/skills. A built-in registry connects installation, tool discovery, profile validation and provider adapters. Existing role defaults remain unchanged. Switching to AGY requires a model and clears inherited effort. Each delegated AGY session uses scoped permissions, a prompt argument and JSON decoding before existing result validation.

The simplification pass removed a repeated registry lookup and reduced prompt transport to an optional argument prefix. The existing runtime still owns process handling, result validation and reviewer integrity checks.

## Deviations

None.

## Unresolved risks

AGY CLI argument size limits apply to long prompts. AGY reviewers use native file reads because shell commands are denied. The adapter rejects reported denied actions conservatively. A successful model report alone cannot prove that arbitrary edits fulfill an Assignment.

The initial integration fixture lacked project context. The first live reviewer fixture used a result location outside a candidate. Both were corrected and passed. All ten focused scripts and both live roles passed. The live probes used Gemini 4 Neon High in a temporary project. No full suite ran.

| Acceptance | Evidence | Result |
| --- | --- | --- |
| AC-1 | test-agy.js, test-agents.js and test-vnext-foundations.js cover provider switching, missing model, effort, network policy, discovery and existing provider behavior. | Passed |
| AC-2 | test-agy.js covers shared instructions, explicit install without detection, wrapper sync, removal and repeated updates. init-platform, update-skill-roots, update-skills and the three skills scripts passed. | Passed |
| AC-3 | Live AGY worker changed fixture.txt from value=pending to value=copper-849. test-agy.js rejects denied, empty and invalid results. | Passed |
| AC-4 | test-agy.js exercises reviewloop brainstorm. The live reviewer read copper-849 and reported native edit and terminal write denials. The host confirmed unchanged contents. test-reviewloop-modes.js passed. | Passed |
