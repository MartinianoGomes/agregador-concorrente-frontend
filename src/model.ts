export const cities = [
  'Belém',
  'Manaus',
  'Porto Velho',
  'Macapá',
  'Palmas',
  'Rio Branco',
  'Boa Vista',
  'Marabá',
]
export const fuels = [
  'Gasolina comum',
  'Gasolina aditivada',
  'Etanol',
  'Diesel S10',
]
export const stations = [
  'Posto Horizonte',
  'Posto Tapajós',
  'Posto Arara',
  'Posto Vitória',
]
export const capacity = [32, 86, 14, 110]
export const discount = [30, 20, 0, 0]
export const initialStock = capacity.map((liters, i) =>
  discount[i] ? liters : 0,
)
export const defaults = [182, 326, 244, 398].map((delay) => ({
  delay,
  offline: false,
}))
export const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))
export const limit = 1000
export const price = (i: number, c: number, f: number) =>
  [589, 619, 409, 607][f] + c * 4 + [0, 6, 10, 18][(i + c + f) % 4]
export const initialResults = defaults.map(({ delay }) => ({
  ms: delay,
  error: '',
  until: 0,
  attempts: 1,
}))
export type Result = (typeof initialResults)[number]

export async function request(
  i: number,
  config: (typeof defaults)[number],
  until: number,
  log: (s: string) => void,
): Promise<Result> {
  const name = stations[i]
  if (until > Date.now()) {
    log(name + ' · OPEN · chamada bloqueada')
    return { ms: 0, error: 'Circuito aberto', until, attempts: 0 }
  }
  const error = config.offline
    ? 'Indisponível'
    : config.delay > limit
      ? 'Timeout'
      : ''
  const duration = config.offline ? 120 : Math.min(limit, config.delay)
  const tries = until ? 1 : 2
  for (let n = 1; n <= tries; n++) {
    if (n > 1) await wait(100)
    await wait(duration)
    log(
      name +
        ' · ' +
        (until ? 'HALF-OPEN' : n === 1 ? 'Tentativa 1' : 'Retry') +
        ' · ' +
        duration +
        ' ms · ' +
        (error || 'OK'),
    )
    if (!error) return { ms: duration, error: '', until: 0, attempts: 1 }
  }
  log(name + ' · OPEN por 5 s')
  return {
    ms: duration * tries + (tries - 1) * 100,
    error,
    until: Date.now() + 5000,
    attempts: tries,
  }
}

// Cada rodada offline compartilha um circuito e só uma sondagem por posto.
export function previewBatch(
  initial: Result[],
  config: typeof defaults,
  sequential: boolean,
) {
  const state = [...initial]
  const probing = new Set<number>()
  return async (signal: AbortSignal) => {
    const results = [...state]
    async function load(i: number) {
      signal.throwIfAborted()
      const until = state[i].until
      if (probing.has(i)) {
        results[i] = {
          ms: 0,
          attempts: 0,
          error: 'Sondagem em andamento',
          until,
        }
        return
      }
      if (until && until <= Date.now()) probing.add(i)
      const result = await request(i, config[i], until, () => {})
      probing.delete(i)
      results[i] = result
      state[i] = result
    }
    if (sequential) for (let i = 0; i < config.length; i++) await load(i)
    else await Promise.all(config.map((_, i) => load(i)))
    return {
      data: [...state],
      offers: results.filter((r) => !r.error).length,
      timeouts: results.reduce(
        (sum, r) => sum + (r.error === 'Timeout' ? r.attempts : 0),
        0,
      ),
      retries: results.filter((r) => r.attempts > 1).length,
      blocked: results.filter((r) => !r.attempts).length,
    }
  }
}
