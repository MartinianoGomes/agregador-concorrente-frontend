import { useRef, useState } from 'react'
import { Activity, Play, Users, Wifi } from 'lucide-react'
import {
  levels,
  networkDelays,
  runBatch,
  type Probe,
  type summarize,
} from './load'

type Props<T> = {
  busy: boolean
  onBusy: (value: boolean) => void
  label: string
  probe: Probe<T>
  onResult: (last: T | undefined) => void
  offline?: boolean
}

type Run = ReturnType<typeof summarize> & { network: number; label: string }

export function LoadTest<T>({
  busy,
  onBusy,
  probe,
  onResult,
  label,
  offline,
}: Props<T>) {
  const [users, setUsers] = useState(10)
  const [network, setNetwork] = useState(0)
  const [progress, setProgress] = useState<number>()
  const [notice, setNotice] = useState('')
  const [runs, setRuns] = useState<Run[]>([])
  const current = useRef<AbortController | null>(null)
  const latest = runs[0]
  const running = progress !== undefined

  async function start() {
    if (busy || current.current) return
    const control = new AbortController()
    current.current = control
    onBusy(true)
    setNotice('')
    setProgress(0)
    try {
      const { last, summary } = await runBatch(
        users,
        network,
        probe,
        control.signal,
        setProgress,
      )
      setRuns((previous) =>
        [{ ...summary, label, network }, ...previous].slice(0, 5),
      )
      onResult(last)
    } catch {
      setNotice(
        control.signal.aborted
          ? 'Teste interrompido. A rodada incompleta foi descartada.'
          : 'Não foi possível concluir o teste.',
      )
    } finally {
      current.current = null
      setProgress(undefined)
      onBusy(false)
    }
  }

  return (
    <article className="load-test">
      <div className="spread">
        <h2>Teste de carga</h2>
        <small>{offline ? 'Simulação local' : 'Consultas HTTP'}</small>
      </div>
      <p>
        Cada usuário faz uma consulta com os filtros acima. O atraso de rede é
        dividido entre ida e volta. O teste não reserva litros.
      </p>
      <div className="load-controls">
        <label>
          <Users /> Usuários simultâneos
          <select
            disabled={busy}
            value={users}
            onChange={(e) => setUsers(+e.target.value)}
          >
            {levels.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <Wifi /> Atraso de rede
          <select
            disabled={busy}
            value={network}
            onChange={(e) => setNetwork(+e.target.value)}
          >
            {networkDelays.map((ms) => (
              <option key={ms} value={ms}>
                {ms} ms
              </option>
            ))}
          </select>
        </label>
        {running ? (
          <button className="primary" onClick={() => current.current?.abort()}>
            Interromper
          </button>
        ) : (
          <button className="primary" disabled={busy} onClick={start}>
            <Play /> Iniciar teste
          </button>
        )}
      </div>
      <p className="load-description">
        {offline
          ? 'Nesta prévia, os tempos dos postos são simulados no navegador.'
          : 'O navegador pode enfileirar conexões. Os tempos incluem essa espera e o atraso simulado. Aplique os ajustes dos postos antes de iniciar.'}
      </p>
      <div aria-live="polite">
        {running && (
          <div className="load-progress">
            {progress} de {users} consultas concluídas
            <progress max={users} value={progress} />
          </div>
        )}
        {notice && <p>{notice}</p>}
        {latest && !running && (
          <>
            <div className="load-title">
              <h3>
                <Activity /> Última rodada
              </h3>
              <span>
                {latest.label} · {latest.total}{' '}
                {latest.total === 1 ? 'usuário' : 'usuários'} · {latest.network}{' '}
                ms de rede
              </span>
            </div>
            <div className="load-metrics">
              <div>
                <b>
                  {latest.complete}/{latest.total}
                </b>
                Completas
              </div>
              <div>
                <b>{latest.average} ms</b>Média
              </div>
              <div>
                <b>{latest.p95} ms</b>P95
              </div>
              <div>
                <b>{latest.max} ms</b>Máximo
              </div>
            </div>
            <p className="load-counts">
              Parciais <b>{latest.partial}</b> · Sem ofertas{' '}
              <b>{latest.empty}</b> · Erros HTTP ou de conexão{' '}
              <b>{latest.failed}</b>
              <br />
              Timeouts nos postos <b>{latest.timeouts}</b> · Retries{' '}
              <b>{latest.retries}</b> · Bloqueios <b>{latest.blocked}</b>
            </p>
            {latest.failed > 0 && (
              <p className="warning">
                Algumas consultas falharam. Confira a conexão com o agregador.
              </p>
            )}
            <p className="load-description">
              P95 é o tempo em que pelo menos 95% das consultas terminaram. As
              tentativas e os bloqueios são contados por posto.
            </p>
          </>
        )}
      </div>
      {runs.length > 1 && !running && (
        <div className="load-chart">
          <div className="spread">
            <b>Tempo médio por rodada</b>
            <button disabled={busy} onClick={() => setRuns([])}>
              Limpar
            </button>
          </div>
          {runs.map((r, i) => (
            <div className="load-row" key={i}>
              <div className="spread">
                <span>
                  {r.total} {r.total === 1 ? 'usuário' : 'usuários'} ·{' '}
                  {r.network} ms de rede
                </span>
                <b>{r.average} ms</b>
              </div>
              <progress
                aria-label={'Tempo médio da rodada ' + (runs.length - i)}
                max={Math.max(1, ...runs.map((s) => s.average))}
                value={r.average}
              />
              <span>
                {r.label} · {r.complete}/{r.total} completas
              </span>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}
