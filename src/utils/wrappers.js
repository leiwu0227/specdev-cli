import { lstatSync, rmSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { skillProviders, toolNames } from './provider-registry.js'
import { checkSharedSkills, linkSources, writeSkill } from './skill-links.js'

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

export function writeWrappers(targetDir, name, content, roots, previous = []) {
  const targets = new Set(roots)
  const paired = new Set(roots)
  for (const [root, source] of linkSources) {
    if (!targets.has(root) && !targets.has(source)) continue
    if (previous.includes(join(root, name, 'SKILL.md'))) paired.add(root)
    if (previous.includes(join(source, name, 'SKILL.md'))) paired.add(source)
    if (paired.has(root) && paired.has(source)) {
      targets.add(root)
      if (
        !targets.has(source) &&
        !lstatSync(join(targetDir, source, name, 'SKILL.md'), { throwIfNoEntry: false })
      )
        targets.add(source)
    }
  }
  checkSharedSkills(targetDir, [name], paired)
  const paths = []
  for (const root of targets) {
    writeSkill(targetDir, root, name, content, paired.has(linkSources.get(root)))
    paths.push(join(root, name, 'SKILL.md'))
  }
  return paths
}

export function removeWrappers(targetDir, wrapperPaths) {
  for (const relPath of wrapperPaths) {
    const absPath = join(targetDir, relPath)
    if (lstatSync(absPath, { throwIfNoEntry: false })) {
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
