import { join } from 'node:path'
import * as codex from './providers/codex.js'
import * as claude from './providers/claude.js'
import * as cursor from './providers/cursor.js'
import * as agy from './providers/agy.js'

const codexSkills = join('.codex', 'skills')
const sharedInstructions = { path: 'AGENTS.md', heading: 'AGENTS.md' }
const delegated = ['worker', 'reviewer']
const effort = ['low', 'medium', 'high', 'xhigh']

export const providers = {
  claude: {
    label: 'Claude Code',
    instructions: { path: 'CLAUDE.md', heading: 'CLAUDE.md' },
    skills: join('.claude', 'skills'),
    toolName: 'claude-code',
    detect: '.claude',
    roles: delegated,
    efforts: [...effort, 'max'],
    continuation: true,
    adapter: claude,
  },
  codex: {
    label: 'Codex',
    instructions: sharedInstructions,
    skills: codexSkills,
    detect: '.codex',
    roles: delegated,
    efforts: effort,
    network: delegated,
    adapter: codex,
  },
  cursor: {
    label: 'Cursor',
    instructions: { path: join('.cursor', 'rules'), heading: 'Cursor Rules' },
    roles: delegated,
    efforts: [],
    adapter: cursor,
  },
  opencode: {
    label: 'OpenCode',
    skills: join('.claude', 'skills'),
    detect: '.opencode',
  },
  agy: {
    label: 'AGY',
    linkFrom: codexSkills,
    explicitModel: true,
    instructions: sharedInstructions,
    skills: join('.agents', 'skills'),
    detect: join('.agents', 'skills', 'specdev-start', 'SKILL.md'),
    roles: delegated,
    efforts: ['none', ...effort, 'max'],
    adapter: agy,
  },
}

export const skillProviders = Object.fromEntries(
  Object.entries(providers)
    .filter(([, provider]) => provider.skills)
    .map(([id, provider]) => [provider.toolName || id, provider])
)

export const toolNames = Object.keys(skillProviders)
