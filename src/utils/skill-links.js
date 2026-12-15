import { randomUUID } from 'node:crypto'
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { skillProviders } from './provider-registry.js'

export const linkSources = new Map(
  Object.values(skillProviders)
    .filter((p) => p.linkFrom)
    .map((p) => [p.skills, p.linkFrom])
)

function entry(path) {
  return lstatSync(path, { throwIfNoEntry: false })
}

function rejectSymlink(path) {
  const item = entry(path)
  if (item?.isSymbolicLink())
    throw new Error('Refusing to write a shared skill through a symlink: ' + path)
  return item
}

function hasDirectory(path) {
  return rejectSymlink(dirname(path))?.isDirectory() && rejectSymlink(path)?.isDirectory()
}

export function linkTarget(root, name) {
  return relative(join(root, name), join(linkSources.get(root), name, 'SKILL.md'))
}

// Commands always install both roots. Tool wrappers can target either one alone.
export function checkSharedSkills(targetDir, names, wrapperRoots) {
  for (const [root, source] of linkSources) {
    if (wrapperRoots && !wrapperRoots.has(root)) continue
    const paired = !wrapperRoots || wrapperRoots.has(source)
    const base = join(targetDir, root)
    const origin = join(targetDir, source)
    // Empty placeholder files are repaired by update after preflight.
    const hasSource = paired && hasDirectory(origin)
    const hasRoot = hasDirectory(base)
    for (const name of names) {
      if (hasSource) {
        rejectSymlink(join(origin, name))
        rejectSymlink(join(origin, name, 'SKILL.md'))
      }
      if (!hasRoot) continue
      const dir = join(base, name)
      rejectSymlink(dir)
      const file = join(dir, 'SKILL.md')
      const item = entry(file)
      if (!item) continue
      if (item.isSymbolicLink()) {
        if (paired && readlinkSync(file) === linkTarget(root, name)) continue
        throw new Error('Unexpected shared skill symlink: ' + file)
      }
      const content = readFileSync(file, 'utf8')
      const owned = wrapperRoots
        ? content.includes('**Source of truth:** `.specdev/skills/tools/' + name + '/SKILL.md`')
        : content.trimEnd().endsWith('<!-- Managed by SpecDev -->')
      if (!owned)
        throw new Error(
          'Shared skill already exists. Move or rename it before installation: ' + file
        )
    }
  }
}

export function writeSkill(targetDir, root, name, content, linked) {
  const dir = join(targetDir, root, name)
  const file = join(dir, 'SKILL.md')
  mkdirSync(dir, { recursive: true })
  if (!linked) {
    writeFileSync(file, content, 'utf8')
    return
  }
  const target = linkTarget(root, name)
  if (entry(file)?.isSymbolicLink() && readlinkSync(file) === target) return
  // Create the link first so a failed migration never deletes the old copy.
  const temporary = join(dir, '.specdev-' + randomUUID())
  symlinkSync(target, temporary, 'file')
  try {
    renameSync(temporary, file)
  } catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}
