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
    'stream-json',
  ]
  if (!reviewer) args.push('--mode', 'accept-edits')
  if (profile.effort) args.push('--effort', profile.effort)
  return {
    command: 'agy',
    args,
    resultMode: 'stream',
    createStream,
    accessPolicy,
    promptPrefix: '--print=',
    milestones: !reviewer,
  }
}

function hasDenials({ denied_actions }) {
  return denied_actions != null && (!Array.isArray(denied_actions) || denied_actions.length > 0)
}

// Only static labels may reach public progress. Tool details and response text
// stay private, even when the caller enables raw output for other providers.
function activity(event) {
  if (event.event === 'init') return 'Session started'
  if (event.event !== 'step_update') return
  const step = event.step_update
  if (step?.step_type === 'tool') {
    if (step.state === 'ACTIVE') return 'Tool started'
    if (step.state === 'DONE') return 'Tool completed'
  }
  if (step?.step_type === 'agent_response' && step.state === 'ACTIVE') return 'Generating response'
}

// AGY emits one JSON object per line. Bound each record independently of the
// stream length and decode UTF-8 only after assembling a complete line.
function createStream(maxBytes, report) {
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const buffer = Buffer.allocUnsafe(maxBytes)
  let bytes = 0
  let result
  let error
  function record() {
    let event
    try {
      const line = decoder.decode(buffer.subarray(0, bytes))
      bytes = 0
      if (!line.trim()) return
      event = JSON.parse(line)
    } catch {
      error = 'Malformed AGY stream record'
      return
    }
    if (result !== undefined) {
      error = 'Unexpected data after AGY final result'
    } else if (typeof event?.event !== 'string' || !event.event) {
      error = 'Invalid AGY stream event'
    } else if (event.event === 'error' || event.error || hasDenials(event)) {
      error = 'AGY reported a stream error or denied action'
    } else if (event.event === 'result') {
      if (!event.result || typeof event.result !== 'object' || Array.isArray(event.result))
        error = 'Invalid AGY final result'
      else result = event.result
    } else {
      const summary = activity(event)
      if (summary) report(summary)
    }
  }
  return {
    write(chunk) {
      let offset = 0
      while (!error && offset < chunk.length) {
        const newline = chunk.indexOf(10, offset)
        const part = chunk.subarray(offset, newline < 0 ? chunk.length : newline)
        if (bytes + part.length > maxBytes) {
          error = 'AGY stream record exceeds the capture limit'
          return
        }
        bytes += part.copy(buffer, bytes)
        if (newline < 0) return
        record()
        offset = newline + 1
      }
    },
    finish() {
      if (bytes && !error) record()
      if (error || !result)
        return { streamError: error || 'AGY stream ended without a final result' }
      return { streamResult: result, reportedTokens: result.usage?.total_tokens }
    },
  }
}

export function decode(invocation, result) {
  if (result?.status !== 'SUCCESS' || result.error)
    throw new Error('AGY did not complete successfully')
  if (hasDenials(result)) {
    throw new Error('AGY reported denied actions. Check the profile permissions.')
  }
  if (typeof result.response !== 'string' || !result.response.trim()) {
    throw new Error('AGY returned an empty or invalid response')
  }
  return { resultText: result.response, providerSessionId: null }
}
