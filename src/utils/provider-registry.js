import { join } from 'node:path'
import * as codex from './providers/codex.js'
import * as claude from './providers/claude.js'
import * as cursor from './providers/cursor.js'
import * as agy from './providers/agy.js'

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
    skills: join('.codex', 'skills'),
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
    sharedSkills: true,
    explicitModel: true,
    instructions: sharedInstructions,
    skills: join('.agents', 'skills'),
    detect: join('.agents', 'skills', 'specdev-start', 'SKILL.md'),
    roles: delegated,
    efforts: ['none', ...effort, 'max'],
    adapter: agy,
  },
}

export const executionProviders = Object.keys(providers).filter((id) => providers[id].adapter)

export function executionProvider(id, role) {
  if (!executionProviders.includes(id)) throw new Error(`unsupported agent provider: ${id}`)
  const provider = providers[id]
  if (!provider.roles.includes(role)) throw new Error(`${id} does not support role ${role}`)
  return provider
}
