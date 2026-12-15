import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
  rmSync,
  existsSync,
  realpathSync,
  lstatSync,
  readlinkSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, delimiter } from 'node:path'
import { createMockToolSkill } from './helpers.js'
import { resolveAgentProfile } from '../src/utils/agent-profiles.js'
import { detectCodingAgents } from '../src/utils/agents.js'
import { buildProviderInvocation } from '../src/utils/provider-adapters.js'
import { runSpawnedAgent } from '../src/utils/spawned-agent.js'

const root = realpathSync(mkdtempSync(join(tmpdir(), 'specdev-agy-')))
const specdevPath = join(root, '.specdev')
const cli = join(import.meta.dirname, '../bin/specdev.js')
const read = (file) => readFileSync(file, 'utf8')
function run(...args) {
  return JSON.parse(
    execFileSync(process.execPath, [cli, ...args, '--json'], { cwd: root, encoding: 'utf8' })
  )
}
const bin = join(root, 'bin')
const oldPath = process.env.PATH
try {
  execFileSync('git', ['init', '--quiet'], { cwd: root })
  const instructions = join(root, 'AGENTS.md')
  writeFileSync(instructions, '# Local rules\n')
  assert.deepEqual(detectCodingAgents(root), [])
  run('init')
  assert.equal(read(instructions), '# Local rules\n')
  const skills = join(root, '.agents', 'skills')
  const core = join(skills, 'specdev-start', 'SKILL.md')
  assert.match(read(core), /name: specdev-start/)
  const codex = join(root, '.codex', 'skills')
  const codexCore = join(codex, 'specdev-start', 'SKILL.md')
  function assertShared(file, source) {
    assert(lstatSync(file).isSymbolicLink())
    assert(!readlinkSync(file).startsWith('/'))
    assert.equal(realpathSync(file), source)
  }
  assertShared(core, codexCore)
  // Simulate the two regular copies written by the previous installer.
  rmSync(core)
  writeFileSync(core, read(codexCore).trimEnd() + '\n\n<!-- Managed by SpecDev -->\n')
  run('update')
  assertShared(core, codexCore)
  rmSync(core)
  symlinkSync(instructions, core)
  assert.throws(() => run('update'))
  assert.equal(read(instructions), '# Local rules\n')
  rmSync(skills, { recursive: true })
  createMockToolSkill(root)
  run('skills', 'install', '--skills=mock-tool', '--agents=agy')
  const tool = join(skills, 'mock-tool', 'SKILL.md')
  assert.match(read(tool), /mock-tool/)
  const codexTool = join(codex, 'mock-tool', 'SKILL.md')
  assert(lstatSync(tool).isFile())
  assert(!existsSync(codexTool))
  run('skills', 'install', '--skills=mock-tool', '--agents=codex')
  assertShared(tool, codexTool)
  rmSync(tool)
  writeFileSync(tool, read(codexTool))
  run('skills', 'sync')
  assertShared(tool, codexTool)
  rmSync(codexTool)
  run('skills', 'sync')
  assertShared(tool, codexTool)
  rmSync(tool)
  run('skills', 'sync')
  assert.match(read(tool), /mock-tool/)
  assertShared(tool, codexTool)
  rmSync(codexTool)
  run('skills', 'remove', 'mock-tool')
  assert.equal(lstatSync(tool, { throwIfNoEntry: false }), undefined)
  assert(!existsSync(join(root, '.codex', 'skills', 'mock-tool', 'SKILL.md')))
  mkdirSync(join(skills, 'reviewloop'))
  const custom = join(skills, 'reviewloop', 'SKILL.md')
  writeFileSync(custom, 'My skill')
  run('update')
  run('update')
  assert.equal(read(custom), 'My skill')
  assert.match(read(core), /name: specdev-start/)
  assertShared(core, codexCore)
  assert(detectCodingAgents(root).includes('agy'))
  const profile = { provider: 'agy', model: 'gemini-4-neon-xhigh' }
  await assert.rejects(
    resolveAgentProfile(specdevPath, 'worker', { provider: 'agy' }),
    /model is required/
  )
  await assert.rejects(
    resolveAgentProfile(specdevPath, 'worker', { ...profile, effort: 'unknown' }),
    /effort/
  )
  await assert.rejects(
    resolveAgentProfile(specdevPath, 'reviewer', { ...profile, network: true }),
    /network-enabled/
  )
  const worker = await resolveAgentProfile(specdevPath, 'worker', profile)
  assert.equal(worker.effort, null)
  const invocation = buildProviderInvocation({ profile: worker, role: 'worker', cwd: root })
  const events = []
  const stream = invocation.createStream(512, (label) => events.push(label))
  const line = (obj) => Buffer.from(JSON.stringify(obj) + '\r\n')
  const toolEvent = (state) =>
    line({ event: 'step_update', step_update: { step_type: 'tool', state, output: 'private' } })
  const final = line({ event: 'result', result: { status: 'SUCCESS', response: 'café' } })
  // Exercise chunk boundaries, CRLF and a final record without a newline.
  const input = Buffer.concat([
    line({ event: 'init' }),
    toolEvent('ACTIVE'),
    toolEvent('DONE'),
    final.subarray(0, -2),
  ])
  for (const byte of input) stream.write(Buffer.from([byte]))
  assert.deepEqual(events, ['Session started', 'Tool started', 'Tool completed'])
  assert.equal(stream.finish().streamResult.response, 'café')
  for (const invalid of [
    Buffer.alloc(0),
    toolEvent('DONE'),
    Buffer.from('{'),
    Buffer.concat([Buffer.from('bad\n'), final]),
    Buffer.concat([final, final]),
    Buffer.concat([final, toolEvent('DONE')]),
    Buffer.concat([line({ event: 'error' }), final]),
    Buffer.concat([line({ event: 'init', data: 'x'.repeat(513) }), final]),
    Buffer.from([0xff, 10]),
  ]) {
    const parser = invocation.createStream(512, () => {})
    parser.write(invalid)
    assert(parser.finish().streamError)
  }
  mkdirSync(bin)
  process.env.PATH = bin + delimiter + oldPath
  writeFileSync(
    join(bin, 'agy'),
    `#!/usr/bin/env node
const assert=require('node:assert/strict')
const fs=require('node:fs')
const args=process.argv.slice(2)
const option=key=>args[args.indexOf(key)+1]
assert.equal(option('--model'),'gemini-4-neon-xhigh')
assert(args.includes('--sandbox'))
assert.equal(option('--output-format'),'stream-json')
const send = event=>console.log(JSON.stringify(event))
send({event:'init',prompt:'PRIVATE_INPUT'})
console.error('Specdev: PRIVATE_STDERR')
send({event:'step_update',step_update:{step_type:'tool',state:'DONE',output:'PRIVATE_TOOL'}})
assert(!args.includes('--continue')&&!args.includes('--resume')&&!args.includes('--dangerously-skip-permissions'))
const {permissions}=JSON.parse(option('--settings'))
const prompt=args.find(a=>a.startsWith('--print='))
assert(prompt)
let response, denied_actions
if(args.includes('accept-edits')){
  assert(permissions.allow.includes('write_file('+process.cwd()+')'))
  response='---\\nstatus: completed\\nfollow_up: none\\n---\\n\\n## Changes\\n\\nEdited fixture.'
  if(prompt.includes('DENIED')) denied_actions=[{action:'write_file'}]
  else if(prompt.includes('EMPTY')) response=''
  else if(prompt.includes('INVALID')) response='ok'
  else fs.writeFileSync('sample.txt','done')
}else{
  assert.equal(option('--effort'),'xhigh')
  assert(permissions.deny.includes('command(*)') && permissions.deny.includes('write_file(*)'))
  assert.equal(fs.readFileSync('sample.txt','utf8'),'done')
  response='---\\nverdict: approved\\nmaterial_divergence: false\\n---\\n\\n## Findings\\n\\nNo blocking findings.'
}
if(prompt.includes('BROKEN'))console.log('bad record')
if(prompt.includes('LARGE')) {
  const data='PRIVATE_TOOL'.repeat(6000)
  for(let n=0;n<32;n++)send({event:'step_update',step_update:{step_type:'agent_response',state:'ACTIVE',data}})
}
if(!prompt.includes('MISSING'))send({event:'result',result:{status:'SUCCESS',response,denied_actions,usage:{total_tokens:42}}})
`,
    { mode: 0o755 }
  )
  const invoke = (prompt) =>
    runSpawnedAgent({
      targetDir: root,
      specdevPath,
      role: 'worker',
      profile: worker,
      prompt,
      resultPath: join(specdevPath, 'cache', 'worker.md'),
      allowFormatCorrection: false,
    })
  const priorStream = process.env.SPECDEV_AGENT_STREAM
  const originalWrite = process.stderr.write
  let output = ''
  let success
  try {
    process.env.SPECDEV_AGENT_STREAM = '1'
    process.stderr.write = (chunk) => {
      output += chunk
      return true
    }
    success = await invoke('LARGE edit sample.txt')
  } finally {
    process.stderr.write = originalWrite
    if (priorStream === undefined) delete process.env.SPECDEV_AGENT_STREAM
    else process.env.SPECDEV_AGENT_STREAM = priorStream
  }
  assert.doesNotMatch(output, /PRIVATE_|"step_update"/)
  assert.match(output, /Session started|Tool completed|Generating response/)
  assert.equal(success.attempt.usage.provider_reported_tokens, 42)
  assert.equal(success.status, 'completed', success.error)
  assert.equal(read(join(root, 'sample.txt')), 'done')
  for (const prompt of ['DENIED', 'EMPTY', 'INVALID', 'BROKEN', 'MISSING'])
    assert.equal((await invoke(prompt)).status, 'failed')
  writeFileSync(
    join(specdevPath, 'agents.yaml'),
    'reviewer:\n  provider: agy\n  model: gemini-4-neon-xhigh\n  effort: xhigh\n'
  )
  writeFileSync(
    join(specdevPath, 'project_notes', 'big_picture.md'),
    '# Project Big Picture\n\n## Overview\n\nA focused temporary repository that exercises interactive AGY review commands.\n\n## Architecture\n\nSpecDev manages the workflow artifacts and Node.js runs the CLI regression fixture.\n'
  )
  const assignment = run('assignment', 'Inspect fixture')
  const file = join(root, assignment.path, 'brainstorm', 'contract.md')
  writeFileSync(file, read(file).replaceAll('TODO', 'Inspect sample.txt.'))
  const review = run('reviewloop', 'brainstorm')
  assert.equal(review.status, 'approved')
  assert.equal(read(join(root, 'sample.txt')), 'done')
  console.log('AGY integration passed')
} finally {
  process.env.PATH = oldPath
  rmSync(root, { recursive: true, force: true })
}
