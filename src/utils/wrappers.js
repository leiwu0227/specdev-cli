import { existsSync, mkdirSync, writeFileSync, rmSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { skillProviders, toolNames } from './provider-registry.js'
import { checkSharedSkills } from './agents.js'

export function generateWrapperContent({ name, description }) {
  return `---
name: ${name}
description: ${description}
---

# ${name}

${description}

**Source of truth:** \`.specdev/skills/tools/${name}/SKILL.md\`
Read the source skill file and follow its instructions.
`
}

export function wrapperRoots(agents = toolNames) {
  return new Set(agents.map((id) => skillProviders[id]?.skills).filter(Boolean))
}

export function writeWrappers(targetDir, name, content, roots) {
  checkSharedSkills(targetDir, [name], roots, true)
  const paths = []
  for (const root of roots) {
    const relPath = join(root, name, 'SKILL.md')
    const absPath = join(targetDir, relPath)
    mkdirSync(dirname(absPath), { recursive: true })
    writeFileSync(absPath, content, 'utf-8')
    paths.push(relPath)
  }
  return paths
}

export function removeWrappers(targetDir, wrapperPaths) {
  for (const relPath of wrapperPaths) {
    const absPath = join(targetDir, relPath)
    if (existsSync(absPath)) {
      rmSync(absPath, { force: true })
      const parentDir = dirname(absPath)
      try {
        if (readdirSync(parentDir).length === 0) rmSync(parentDir, { recursive: true })
      } catch {
        /* ignore */
      }
    }
  }
}
