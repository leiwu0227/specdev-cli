import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { skillProviders, toolNames } from './provider-registry.js'
import { linkSources, writeSkill } from './skill-links.js'

export function detectCodingAgents(targetDir) {
  return toolNames.filter((id) => existsSync(join(targetDir, skillProviders[id].detect)))
}

export const isSharedRoot = (root) => linkSources.has(root)

export function writeCommandSkills(targetDir, root, skills) {
  const linked = isSharedRoot(root)
  for (const [name, content] of Object.entries(skills)) {
    writeSkill(targetDir, root, name, content, linked)
  }
}
