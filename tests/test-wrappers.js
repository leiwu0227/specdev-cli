import { existsSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateWrapperContent, wrapperRoots, writeWrappers, removeWrappers } from '../src/utils/wrappers.js'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const TEST_DIR = join(__dirname, 'test-wrappers-output')

let failures = 0
let passes = 0

function assert(condition, msg) {
  if (!condition) { console.error(`  FAIL ${msg}`); failures++ }
  else { console.log(`  PASS ${msg}`); passes++ }
}

function cleanup() { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }) }

cleanup()
mkdirSync(join(TEST_DIR, '.claude', 'skills'), { recursive: true })
mkdirSync(join(TEST_DIR, '.codex', 'skills'), { recursive: true })

const wrapper = generateWrapperContent({
  name: 'fireperp',
  description: 'Web search via Perplexity API',
})
assert(wrapper.includes('name: fireperp'), 'wrapper has name in frontmatter')
assert(wrapper.includes('Web search via Perplexity API'), 'wrapper has description')
assert(wrapper.includes('.specdev/skills/tools/fireperp/SKILL.md'), 'wrapper points to source')

// writeWrappers — claude-code uses folder/SKILL.md, codex uses folder/SKILL.md
console.log('\nwriteWrappers:')
const wrapperPaths = writeWrappers(TEST_DIR, 'fireperp', wrapper, wrapperRoots(['claude-code', 'codex']))
assert(wrapperPaths.length === 2, 'returns 2 wrapper paths')
assert(existsSync(join(TEST_DIR, '.claude', 'skills', 'fireperp', 'SKILL.md')), 'claude wrapper exists')
assert(existsSync(join(TEST_DIR, '.codex', 'skills', 'fireperp', 'SKILL.md')), 'codex wrapper exists')

const claudeWrapper = readFileSync(join(TEST_DIR, '.claude', 'skills', 'fireperp', 'SKILL.md'), 'utf-8')
assert(claudeWrapper.includes('name: fireperp'), 'claude wrapper has correct content')

// writeWrappers deduplicates shared paths (claude-code and opencode)
console.log('\nwriteWrappers — deduplication:')
const dedupPaths = writeWrappers(TEST_DIR, 'fireperp', wrapper, wrapperRoots(['claude-code', 'opencode']))
assert(dedupPaths.length === 1, 'deduplicates shared wrapper path')

// Preflight all destinations before writing the first one.
const shared = join(TEST_DIR, '.agents', 'skills', 'fireperp')
mkdirSync(shared, { recursive: true })
writeFileSync(join(shared, 'SKILL.md'), 'user skill')
let conflict
try {
  writeWrappers(TEST_DIR, 'fireperp', 'replacement', wrapperRoots(['codex', 'agy']))
} catch (error) {
  conflict = error
}
assert(conflict?.message.includes('Shared skill already exists'), 'shared skill conflict detected')
assert(readFileSync(join(shared, 'SKILL.md'), 'utf8') === 'user skill', 'user skill preserved')
assert(readFileSync(join(TEST_DIR, wrapperPaths[1]), 'utf8') === wrapper, 'no partial writes')

// removeWrappers
console.log('\nremoveWrappers:')
removeWrappers(TEST_DIR, wrapperPaths)
assert(!existsSync(join(TEST_DIR, '.claude', 'skills', 'fireperp', 'SKILL.md')), 'claude wrapper removed')
assert(!existsSync(join(TEST_DIR, '.codex', 'skills', 'fireperp', 'SKILL.md')), 'codex wrapper removed')

// removeWrappers handles missing files gracefully
removeWrappers(TEST_DIR, ['.claude/skills/nonexistent.md'])
assert(true, 'removeWrappers handles missing files without error')

cleanup()
console.log(`\n${passes} passed, ${failures} failed`)
process.exit(failures > 0 ? 1 : 0)
