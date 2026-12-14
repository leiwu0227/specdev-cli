import { existsSync, lstatSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { skillProviders, toolNames } from './provider-registry.js'

export function detectCodingAgents(targetDir) {
  return toolNames.filter((id) => existsSync(join(targetDir, skillProviders[id].detect)))
}

const sharedRoots = new Set(
  Object.values(skillProviders)
    .filter((p) => p.sharedSkills)
    .map((p) => p.skills)
)
export const isSharedRoot = (root) => sharedRoots.has(root)
const marker = '<!-- Managed by SpecDev -->'
export function writeCommandSkills(targetDir, root, skills) {
  const shared = isSharedRoot(root)
  for (const [name, content] of Object.entries(skills)) {
    const dir = join(targetDir, root, name)
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      join(dir, 'SKILL.md'),
      shared ? content.trimEnd() + '\n\n' + marker + '\n' : content,
      'utf8'
    )
  }
}

function rejectSymlink(path) {
  const entry = lstatSync(path, { throwIfNoEntry: false })
  if (entry?.isSymbolicLink())
    throw new Error('Refusing to write a shared skill through a symlink: ' + path)
  return entry
}

export function checkSharedSkills(targetDir, names, roots = sharedRoots, wrapper = false) {
  for (const root of roots) {
    if (!isSharedRoot(root)) continue
    const base = join(targetDir, root)
    rejectSymlink(dirname(base))
    rejectSymlink(base)
    for (const name of names) {
      const dir = join(base, name)
      const file = join(dir, 'SKILL.md')
      rejectSymlink(dir)
      if (!rejectSymlink(file)) continue
      const existing = readFileSync(file, 'utf8')
      if (
        wrapper
          ? existing.includes('**Source of truth:** `.specdev/skills/tools/' + name + '/SKILL.md`')
          : existing.trimEnd().endsWith(marker)
      )
        continue
      throw new Error('Shared skill already exists. Move or rename it before installation: ' + file)
    }
  }
}
