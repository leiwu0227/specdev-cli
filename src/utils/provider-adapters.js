import { executionProvider, providers } from './provider-registry.js'

const FILESYSTEM_POLICY = Object.freeze({
  worker: 'workspace-write',
  reviewer: 'read-only',
})

export function resolveProviderAccessPolicy({ profile, role }) {
  if (!profile || !profile.provider) throw new Error('agent profile is required')
  if (!Object.hasOwn(FILESYSTEM_POLICY, role)) throw new Error(`invalid agent role: ${role}`)
  const provider = executionProvider(profile.provider, role)
  const network = profile.network ?? false
  if (typeof network !== 'boolean') throw new Error(`${role} profile network must be true or false`)
  const filesystem = FILESYSTEM_POLICY[role]
  if (network && !provider.network?.includes(role)) {
    throw new Error(
      `${profile.provider} provider cannot enforce network-enabled ${filesystem} access for the ${role} profile`
    )
  }
  return { filesystem, network }
}

export function reviewerSessionCapability({ profile, role }) {
  if (role !== 'reviewer' || !providers[profile?.provider]?.continuation) {
    return { supported: false, provider: profile?.provider || null }
  }
  return { supported: true, provider: profile.provider, version: 1 }
}

export function buildProviderInvocation({
  profile,
  role,
  cwd,
  resultPath,
  providerSession = null,
}) {
  const accessPolicy = resolveProviderAccessPolicy({ profile, role })
  const session = normalizeProviderSession({ profile, role, providerSession })

  const { adapter } = providers[profile.provider]
  const invocation = adapter.build({ profile, role, cwd, resultPath, session, accessPolicy })
  return { ...invocation, decode: adapter.decode }
}

export function decodeProviderOutput(invocation, stdout) {
  if (invocation.decode) return invocation.decode(invocation, stdout)
  return { resultText: String(stdout || ''), providerSessionId: null }
}

function normalizeProviderSession({ profile, role, providerSession }) {
  if (!providerSession) return null
  if (!reviewerSessionCapability({ profile, role }).supported) {
    throw new Error(`${profile.provider} provider does not support reviewer session continuation`)
  }
  if (!['capture', 'resume'].includes(providerSession.mode)) {
    throw new Error('provider session mode must be capture or resume')
  }
  if (providerSession.mode === 'capture') return { mode: 'capture' }
  if (!providers[profile.provider].adapter.validProviderSessionId(providerSession.id)) {
    throw new Error('provider resume session identity is invalid')
  }
  return { mode: 'resume', id: providerSession.id.trim() }
}
