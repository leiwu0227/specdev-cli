export function build({ profile, role, cwd, accessPolicy }) {
  if (profile.effort) {
    throw new Error('cursor provider does not support an effort setting')
  }
  const args = ['--print', '--trust', '--workspace', cwd, '--model', profile.model]
  if (role === 'reviewer') args.push('--mode', 'plan')
  else args.push('--sandbox', 'enabled')
  return { command: 'cursor-agent', args, stdin: true, resultMode: 'stdout', accessPolicy }
}
