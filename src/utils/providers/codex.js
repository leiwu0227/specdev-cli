export function build({ profile, role, cwd, resultPath, accessPolicy }) {
  const args = [
    'exec',
    '--ephemeral',
    '--cd',
    cwd,
    '--sandbox',
    role === 'reviewer' ? 'read-only' : 'workspace-write',
    '--model',
    profile.model,
  ]
  if (role === 'reviewer' && accessPolicy.network) args.push('--config', 'web_search="live"')
  if (role === 'worker' && accessPolicy.network)
    args.push('--config', 'sandbox_workspace_write.network_access=true')
  if (profile.effort) args.push('--config', `model_reasoning_effort="${profile.effort}"`)
  if (resultPath) args.push('--output-last-message', resultPath)
  args.push('-')
  return { command: 'codex', args, stdin: true, resultMode: 'file', accessPolicy }
}
