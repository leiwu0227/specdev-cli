import { join } from 'path'
import fse from 'fs-extra'
import { resolveTargetDir } from '../utils/command-context.js'
import { scanSkillsDir, parseFrontmatter } from '../utils/skills.js'
import { readActiveTools, writeActiveTools } from '../utils/active-tools.js'
import { toolNames } from '../utils/provider-registry.js'
import { detectCodingAgents } from '../utils/agents.js'
import { generateWrapperContent, wrapperRoots, writeWrappers } from '../utils/wrappers.js'
import { blankLine } from '../utils/output.js'

export async function skillsInstallCommand(positionalArgs = [], flags = {}) {
  const targetDir = resolveTargetDir(flags)
  const specdevPath = join(targetDir, '.specdev')
  const toolsDir = join(specdevPath, 'skills', 'tools')

  if (!(await fse.pathExists(toolsDir))) {
    console.error('No .specdev/skills/tools/ directory found.')
    console.error('Run `specdev init` first.')
    process.exitCode = 1
    return
  }

  // Scan available tool skills
  const available = await scanSkillsDir(toolsDir, 'tool')
  if (available.length === 0) {
    console.log('No tool skills found in .specdev/skills/tools/')
    return
  }

  // Determine which skills and agents to install
  let selectedSkills, selectedAgents

  if (flags.skills) {
    selectedSkills = flags.skills.split(',').map((s) => s.trim())
    const unknowns = selectedSkills.filter((s) => !available.some((a) => a.name === s))
    if (unknowns.length > 0) {
      console.error(`Unknown tool skills: ${unknowns.join(', ')}`)
      console.error(`Available: ${available.map((a) => a.name).join(', ')}`)
      process.exitCode = 1
      return
    }
  } else {
    // Install all available tool skills
    selectedSkills = available.map((s) => s.name)
  }

  if (flags.agents) {
    selectedAgents = flags.agents.split(',').map((s) => s.trim())
    const unknownAgents = selectedAgents.filter((a) => !toolNames.includes(a))
    if (unknownAgents.length > 0) {
      console.error(`Unknown agents: ${unknownAgents.join(', ')}`)
      console.error(`Valid agents: ${toolNames.join(', ')}`)
      process.exitCode = 1
      return
    }
  } else {
    selectedAgents = detectCodingAgents(targetDir)
    if (selectedAgents.length === 0) {
      console.error(
        'No coding agents detected. Specify --agents with one or more of: ' + toolNames.join(', ')
      )
      process.exitCode = 1
      return
    }
  }

  const activeTools = await readActiveTools(specdevPath)
  const today = new Date().toISOString().slice(0, 10)

  const roots = wrapperRoots(selectedAgents)
  const installedDetails = []

  for (const skillName of selectedSkills) {
    // Read the skill's SKILL.md for frontmatter
    const skillMdPath = join(toolsDir, skillName, 'SKILL.md')
    const skillContent = await fse.readFile(skillMdPath, 'utf-8')
    const frontmatter = parseFrontmatter(skillContent)

    // Generate wrapper that points to source skill content.
    // This preserves access to sibling skill assets (scripts/, assets/, etc.).
    const wrapperContent = generateWrapperContent({
      name: frontmatter.name || skillName,
      description: frontmatter.description || '',
    })

    // Write wrappers to each agent
    const wrapperPaths = writeWrappers(
      targetDir,
      skillName,
      wrapperContent,
      roots,
      activeTools.tools[skillName]?.wrappers
    )

    // Extract triggers from frontmatter if present
    const triggers = frontmatter.triggers || null

    // Record in active-tools.json
    activeTools.tools[skillName] = {
      installed: today,
      validation: 'none',
      lastValidated: null,
      wrappers: [...new Set([...(activeTools.tools[skillName]?.wrappers || []), ...wrapperPaths])],
      ...(triggers ? { triggers } : {}),
    }

    installedDetails.push({
      skill: skillName,
      path: `skills/tools/${skillName}`,
      wrappers: wrapperPaths,
    })

    if (!flags.json) {
      console.log(`Installed ${skillName}`)
      for (const p of wrapperPaths) {
        console.log(`   -> ${p}`)
      }
    }
  }

  // Record agents
  const agentSet = new Set([...(activeTools.agents || []), ...selectedAgents])
  activeTools.agents = [...agentSet]

  await writeActiveTools(specdevPath, activeTools)

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          command: 'skills install',
          version: 1,
          status: 'ok',
          installed: installedDetails,
          agents: [...agentSet],
          total_tools: Object.keys(activeTools.tools).length,
        },
        null,
        2
      )
    )
    return
  }

  blankLine()
  console.log(
    `Active tools updated (${Object.keys(activeTools.tools).length} tools, ${activeTools.agents.length} agents)`
  )
}
