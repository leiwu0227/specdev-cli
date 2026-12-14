export function build({ profile, role, cwd, accessPolicy }) {
  const args = ['--print', '--trust', '--workspace', cwd, '--model', profile.model]
  if (role === 'reviewer') args.push('--mode', 'plan')
  else args.push('--sandbox', 'enabled')
  return { command: 'cursor-agent', args, resultMode: 'stdout', accessPolicy }
}
