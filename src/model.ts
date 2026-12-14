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
export const capacity = [100, 120, 80, 150]
export const initialStock = [32, 86, 14, 110]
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
    return { ms: 0, error: 'Circuito aberto', until }
  }
  const error = config.offline
    ? 'Indisponível'
    : config.delay > limit
      ? 'Timeout'
      : ''
  const duration = config.offline ? 120 : Math.min(limit, config.delay)
  const tries = until ? 1 : 2
  for (let n = 1; n <= tries; n++) {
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
    if (!error) return { ms: duration, error: '', until: 0 }
  }
  log(name + ' · OPEN por 5 s')
  return { ms: duration * tries, error, until: Date.now() + 5000 }
}
