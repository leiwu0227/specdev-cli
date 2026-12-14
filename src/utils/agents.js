import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { providers } from './provider-registry.js'

export const AGENT_CONFIGS = Object.fromEntries(
  Object.entries(providers)
    .filter(([, p]) => p.skills)
    .map(([id, p]) => [
      p.toolName || id,
      {
        detect: (dir) => existsSync(join(dir, p.detect)),
        wrapperDir: p.skills,
        wrapperFile: (name) => join(name, 'SKILL.md'),
      },
    ])
)

export function detectCodingAgents(targetDir) {
  return Object.keys(AGENT_CONFIGS).filter((id) => AGENT_CONFIGS[id].detect(targetDir))
}

const sharedRoots = new Set(
  Object.values(providers)
    .filter((p) => p.sharedSkills)
    .map((p) => p.skills)
)
export const isSharedRoot = (root) => sharedRoots.has(root)
const marker = '<!-- Managed by SpecDev -->'
export function commandSkillContent(root, content) {
  return isSharedRoot(root) ? content.trimEnd() + '\n\n' + marker + '\n' : content
}

export function checkSharedSkills(targetDir, names, roots = sharedRoots, wrapper = false) {
  for (const root of roots) {
    if (!isSharedRoot(root)) continue
    const base = join(targetDir, root)
    for (const name of names) {
      const dir = join(base, name)
      const file = join(dir, 'SKILL.md')
      for (const path of [dirname(base), base, dir, file]) {
        if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink())
          throw new Error('Refusing to write a shared skill through a symlink: ' + path)
      }
      if (!existsSync(file)) continue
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
