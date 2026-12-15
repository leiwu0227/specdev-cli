import { join } from 'path'
import fse from 'fs-extra'
import { resolveTargetDir } from '../utils/command-context.js'
import { scanSkillsDir, parseFrontmatter } from '../utils/skills.js'
import { readActiveTools, writeActiveTools } from '../utils/active-tools.js'
import {
  generateWrapperContent,
  wrapperRoots,
  writeWrappers,
  removeWrappers,
} from '../utils/wrappers.js'
import { linkSources, linkTarget } from '../utils/skill-links.js'
import { blankLine } from '../utils/output.js'

export async function skillsSyncCommand(flags = {}) {
  const targetDir = resolveTargetDir(flags)
  const specdevPath = join(targetDir, '.specdev')
  const toolsDir = join(specdevPath, 'skills', 'tools')

  const activeTools = await readActiveTools(specdevPath)
  const available = await scanSkillsDir(toolsDir, 'tool')
  const availableNames = new Set(available.map((s) => s.name))

  let changed = false
  const removedNames = []
  const regeneratedNames = []

  // 1. Remove stale entries (in active-tools but no longer in tools/)
  for (const name of Object.keys(activeTools.tools)) {
    if (!availableNames.has(name)) {
      const wrapperPaths = activeTools.tools[name].wrappers || []
      removeWrappers(targetDir, wrapperPaths)
      delete activeTools.tools[name]
      if (!flags.json) console.log(`  Removed stale: ${name}`)
      removedNames.push(name)
      changed = true
    }
  }

  const roots = [...wrapperRoots()]
  // Repair missing wrappers and migrate independent copies of a shared skill.
  for (const [name, entry] of Object.entries(activeTools.tools)) {
    const wrapperPaths = entry.wrappers || []
    const targets = roots.filter((root) => {
      const path = join(root, name, 'SKILL.md')
      if (!wrapperPaths.includes(path)) return false
      const file = fse.lstatSync(join(targetDir, path), { throwIfNoEntry: false })
      if (!file) return true
      const source = linkSources.get(root)
      if (!source || !wrapperPaths.includes(join(source, name, 'SKILL.md'))) return false
      return (
        !file.isSymbolicLink() || fse.readlinkSync(join(targetDir, path)) !== linkTarget(root, name)
      )
    })

    if (targets.length > 0) {
      // Re-read skill to regenerate
      const skillMdPath = join(toolsDir, name, 'SKILL.md')
      if (await fse.pathExists(skillMdPath)) {
        const content = await fse.readFile(skillMdPath, 'utf-8')
        const fm = parseFrontmatter(content)
        const wrapperContent = generateWrapperContent({
          name: fm.name || name,
          description: fm.description || '',
        })
        writeWrappers(targetDir, name, wrapperContent, targets, wrapperPaths)
        if (!flags.json) console.log(`  Regenerated wrappers: ${name}`)
        regeneratedNames.push(name)
        changed = true
      }
    }
  }

  // 3. Warn about available but inactive tools
  const activeNames = new Set(Object.keys(activeTools.tools))
  const inactive = available.filter((s) => !activeNames.has(s.name))

  if (changed) {
    await writeActiveTools(specdevPath, activeTools)
  }

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          command: 'skills sync',
          version: 1,
          status: 'ok',
          removed: removedNames,
          synced: regeneratedNames,
          available_not_installed: inactive.map((s) => s.name),
        },
        null,
        2
      )
    )
    return
  }

  if (inactive.length > 0) {
    blankLine()
    console.log('Available but not installed:')
    for (const s of inactive) {
      const desc = s.description ? ` — ${s.description}` : ''
      console.log(`  ${s.name}${desc}`)
    }
    console.log('\nRun: specdev skills install --skills=<name>')
  }

  if (!changed && inactive.length === 0) {
    console.log('Sync complete — everything up to date')
  }
}
