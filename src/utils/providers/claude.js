export function build({ profile, role, session, accessPolicy }) {
  const args = [
    '--print',
    '--input-format',
    'text',
    '--output-format',
    session ? 'json' : 'text',
    '--model',
    profile.model,
    '--permission-mode',
    role === 'reviewer' ? 'plan' : 'acceptEdits',
  ]
  if (!session) args.splice(5, 0, '--no-session-persistence')
  if (session?.mode === 'resume') args.push('--resume', session.id)
  if (profile.effort) args.push('--effort', profile.effort)
  return {
    command: 'claude',
    args,
    stdin: true,
    resultMode: session ? 'claude-json' : 'stdout',
    accessPolicy,
    providerSession: session,
  }
}

export function decode(invocation, stdout) {
  if (invocation.resultMode !== 'claude-json') {
    return { resultText: String(stdout || ''), providerSessionId: null }
  }

  let decoded
  try {
    decoded = JSON.parse(String(stdout || '').trim())
  } catch {
    throw new Error('Claude returned malformed structured output')
  }
  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
    throw new Error('Claude returned invalid structured output')
  }
  if (typeof decoded.result !== 'string' || !decoded.result.trim()) {
    throw new Error('Claude structured output did not contain a result')
  }
  const providerSessionId = validProviderSessionId(decoded.session_id)
    ? decoded.session_id.trim()
    : null
  if (invocation.providerSession?.mode === 'resume') {
    if (!providerSessionId || providerSessionId !== invocation.providerSession.id) {
      throw new Error('Claude resume did not confirm the requested session identity')
    }
  }
  return { resultText: decoded.result, providerSessionId }
}

export function validProviderSessionId(value) {
  return /^[A-Za-z0-9_-]{8,256}$/.test(String(value || '').trim())
}
