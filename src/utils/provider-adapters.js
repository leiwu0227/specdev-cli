import { providers } from './provider-registry.js'

const FILESYSTEM_POLICY = Object.freeze({
  worker: 'workspace-write',
  reviewer: 'read-only',
})

export function resolveProviderOptions(profile, role) {
  const id = profile?.provider
  const provider = providers[id]
  if (!Object.hasOwn(providers, id) || !provider.adapter) {
    const available = Object.keys(providers).filter((key) => providers[key].adapter)
    throw new Error(`${role} profile provider must be one of ${available.join(', ')}`)
  }
  if (!Object.hasOwn(FILESYSTEM_POLICY, role)) throw new Error(`invalid agent role: ${role}`)
  if (!provider.roles.includes(role)) throw new Error(`${id} does not support role ${role}`)
  const network = profile.network ?? false
  if (typeof network !== 'boolean') throw new Error(`${role} profile network must be true or false`)
  const filesystem = FILESYSTEM_POLICY[role]
  if (network && !provider.network?.includes(role)) {
    throw new Error(
      `${profile.provider} provider cannot enforce network-enabled ${filesystem} access for the ${role} profile`
    )
  }
  if (profile.effort && !provider.efforts.includes(profile.effort)) {
    const reason = provider.efforts.length
      ? 'supported values: ' + provider.efforts.join(', ')
      : 'this provider adapter does not support an effort setting'
    throw new Error(`${id} does not support effort=${profile.effort}; ${reason}`)
  }
  return { adapter: provider.adapter, accessPolicy: { filesystem, network } }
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
  const { adapter, accessPolicy } = resolveProviderOptions(profile, role)
  const session = normalizeProviderSession({ profile, role, providerSession })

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
