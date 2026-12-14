export const participants = [2, 3, 5, 10, 20, 30]
export const levels = [1, 5, 10, 25, 50, 100]
export const networkDelays = [0, 100, 300, 800, 1500]

type Counts = {
  offers: number
  timeouts: number
  retries: number
  blocked: number
}

type Sample = Counts & { elapsed: number; failed: boolean }
export type Probe<T> = (signal: AbortSignal) => Promise<Counts & { data: T }>

export function summarize(rows: Sample[]) {
  if (!rows.length) throw new Error('O teste precisa de ao menos uma consulta.')
  const sorted = rows.map((r) => r.elapsed).sort((a, b) => a - b)
  const valid = rows.filter((r) => !r.failed)
  return {
    total: rows.length,
    complete: valid.filter((r) => r.offers === 4).length,
    partial: valid.filter((r) => r.offers > 0 && r.offers < 4).length,
    empty: valid.filter((r) => !r.offers).length,
    failed: rows.length - valid.length,
    timeouts: valid.reduce((sum, r) => sum + r.timeouts, 0),
    retries: valid.reduce((sum, r) => sum + r.retries, 0),
    blocked: valid.reduce((sum, r) => sum + r.blocked, 0),
    average: Math.round(sorted.reduce((a, b) => a + b) / rows.length),
    p95: Math.round(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    max: Math.round(sorted[sorted.length - 1]),
  }
}

export async function runBatch<T>(
  users: number,
  network: number,
  probe: Probe<T>,
  signal: AbortSignal,
  onProgress: (n: number) => void,
) {
  if (!levels.includes(users) || !networkDelays.includes(network)) {
    throw Error('Selecione um número de usuários e um atraso válidos.')
  }
  let last: T | undefined
  let done = 0
  async function measure(): Promise<Sample> {
    const start = performance.now()
    if (network)
      await new Promise((resolve) => setTimeout(resolve, network / 2))
    signal.throwIfAborted()
    let counts: Counts = { offers: 0, timeouts: 0, retries: 0, blocked: 0 }
    let failed = false
    try {
      const result = await probe(signal)
      last = result.data
      counts = result
    } catch {
      signal.throwIfAborted()
      failed = true
    }
    if (network)
      await new Promise((resolve) => setTimeout(resolve, network / 2))
    signal.throwIfAborted()
    onProgress(++done)
    return { ...counts, failed, elapsed: performance.now() - start }
  }
  const rows = await Promise.all(Array.from({ length: users }, measure))
  return { last, summary: summarize(rows) }
}
