const LOOPBACK_NAMES = ['localhost', '127.0.0.1', '[::1]']

export function buildAllowedHosts(ports: number[]): Set<string> {
  return new Set(ports.flatMap(port => LOOPBACK_NAMES.map(name => `${name}:${port}`)))
}

export function buildAllowedOrigins(ports: number[]): Set<string> {
  return new Set([
    ...buildAllowedHosts(ports),
  ].map(host => `http://${host}`))
}

export function isAllowedRequest(headers: { host?: string | null, origin?: string | null }, hosts: Set<string>, origins: Set<string>): 'ok' | 'forbidden_host' | 'forbidden_origin' {
  if (!headers.host || !hosts.has(headers.host.toLowerCase()))
    return 'forbidden_host'
  if (headers.origin && !origins.has(headers.origin.toLowerCase()))
    return 'forbidden_origin'
  return 'ok'
}
