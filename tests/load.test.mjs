import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runBatch, summarize } from '../src/load.ts'
import { defaults, initialResults, previewBatch } from '../src/model.ts'

const ok = { offers: 4, timeouts: 0, retries: 0, blocked: 0 }
const noop = () => {}

test('separa falha HTTP, resposta vazia e parcial ao calcular o P95', () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({
    ...ok,
    elapsed: 20 - i,
    failed: false,
  }))
  rows[0] = { ...rows[0], offers: 3, timeouts: 2, retries: 1 }
  rows[1] = { ...rows[1], offers: 0, blocked: 4 }
  rows[2] = { ...rows[2], offers: 0, failed: true }
  assert.deepEqual(summarize(rows), {
    total: 20,
    complete: 17,
    partial: 1,
    empty: 1,
    failed: 1,
    timeouts: 2,
    retries: 1,
    blocked: 4,
    average: 11,
    p95: 19,
    max: 20,
  })
})

test('100 consultas começam antes da primeira terminar e uma falha não cancela as outras', async () => {
  let started = 0
  const progress = []
  const { promise, resolve } = Promise.withResolvers()
  const batch = runBatch(
    100,
    0,
    async () => {
      const id = ++started
      await promise
      if (id === 2) throw Error('Conexão interrompida')
      return { ...ok, data: id }
    },
    new AbortController().signal,
    (n) => progress.push(n),
  )
  assert.equal(started, 100)
  resolve()
  const { summary, last } = await batch
  assert.equal(last, 100)
  assert.equal(summary.complete, 99)
  assert.equal(summary.failed, 1)
  assert.deepEqual(
    progress,
    Array.from({ length: 100 }, (_, i) => i + 1),
  )
})

test('inclui as duas metades do atraso de rede', async () => {
  const start = performance.now()
  let sent
  await runBatch(
    1,
    100,
    async () => {
      sent = performance.now()
      return { ...ok, data: 1 }
    },
    new AbortController().signal,
    noop,
  )
  assert.ok(sent - start >= 45)
  assert.ok(performance.now() - sent >= 45)
})

test('interromper durante a ida evita o envio e descarta a rodada', async () => {
  const c = new AbortController()
  let calls = 0
  const batch = runBatch(
    10,
    100,
    async () => {
      calls++
      return { ...ok, data: 1 }
    },
    c.signal,
    noop,
  )
  c.abort()
  await assert.rejects(batch, { name: 'AbortError' })
  assert.equal(calls, 0)
})

test('limites inválidos não disparam consultas', async () => {
  for (const [users, delay] of [
    [0, 100],
    [101, 0],
    [10, -1],
  ]) {
    await assert.rejects(
      runBatch(users, delay, noop, new AbortController().signal, noop),
      /válidos/,
    )
  }
})

test('a prévia compartilha uma única sondagem para dez usuários', async () => {
  const before = initialResults.map((r, i) =>
    i === 0 ? { ...r, until: Date.now() - 1 } : r,
  )
  const config = defaults.map((r, i) => ({ ...r, delay: i === 0 ? 60 : 1 }))
  const probe = previewBatch(before, config, false)
  const { summary, last } = await runBatch(
    10,
    0,
    probe,
    new AbortController().signal,
    noop,
  )
  assert.equal(summary.complete, 1)
  assert.equal(summary.blocked, 9)
  assert.equal(summary.partial, 9)
  assert.equal(last[0].until, 0)
  assert.equal(before[0].until > 0, true)
})

test('a prévia contabiliza as novas tentativas e os bloqueios', async () => {
  const config = defaults.map((r, i) => ({ ...r, delay: 1, offline: i === 1 }))
  const { summary, last } = await runBatch(
    5,
    0,
    previewBatch(initialResults, config, false),
    new AbortController().signal,
    noop,
  )
  assert.equal(summary.partial, 5)
  assert.equal(summary.retries, 5)
  assert.equal(last[1].attempts, 2)
  const blocked = await runBatch(
    5,
    0,
    previewBatch(last, config, true),
    new AbortController().signal,
    noop,
  )
  assert.equal(blocked.summary.blocked, 5)
  assert.equal(blocked.summary.retries, 0)
})
