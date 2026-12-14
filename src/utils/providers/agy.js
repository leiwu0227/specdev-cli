import { realpathSync } from 'node:fs'

export function build({ profile, role, cwd, accessPolicy }) {
  const reviewer = role === 'reviewer'
  const root = realpathSync(cwd)
  if (/[()*\r\n]/.test(root))
    throw new Error('AGY cannot safely express this workspace permission path')
  const permissions = {
    allow: [reviewer ? `read_file(${root})` : `write_file(${root})`],
    deny: ['mcp(*)', 'read_url(*)', 'execute_url(*)'],
  }
  if (reviewer) permissions.deny.push('write_file(*)', 'command(*)')
  const args = [
    '--model',
    profile.model,
    '--sandbox',
    '--disable-slash-commands',
    '--settings',
    JSON.stringify({ permissions }),
    '--output-format',
    'json',
  ]
  if (!reviewer) args.push('--mode', 'accept-edits')
  if (profile.effort) args.push('--effort', profile.effort)
  return {
    command: 'agy',
    args,
    stdin: false,
    resultMode: 'agy-json',
    accessPolicy,
    promptPrefix: '--print=',
    milestones: !reviewer,
  }
}

export function decode(invocation, stdout) {
  let result
  try {
    result = JSON.parse(stdout)
  } catch {
    throw new Error('AGY returned malformed JSON')
  }
  if (result?.status !== 'SUCCESS' || result.error)
    throw new Error('AGY did not complete successfully')
  if (
    result.denied_actions != null &&
    (!Array.isArray(result.denied_actions) || result.denied_actions.length)
  ) {
    throw new Error('AGY reported denied actions. Check the profile permissions.')
  }
  if (typeof result.response !== 'string' || !result.response.trim()) {
    throw new Error('AGY returned an empty or invalid response')
  }
  return { resultText: result.response, providerSessionId: null }
}
