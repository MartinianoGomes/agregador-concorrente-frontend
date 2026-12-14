import { useState, useEffect } from 'react'
import {
  Fuel,
  Activity,
  Search,
  Timer,
  SlidersHorizontal,
  ReceiptText,
  ArrowRight,
} from 'lucide-react'
import { cities, fuels, money } from './model'
import './style.css'

type Station = {
  posto: string
  nome: string
  endereco: string
  data_coleta: string
  preco: number
  litros_disponiveis: number
  capacidade_litros: number
  status: string
  tempo_ms: number
  circuito: string
  tentativas: { evento?: string; status: string; tempo_ms: number }[]
}
type Query = { cidade: string; combustivel: string; estrategia: string }
type Result = {
  consulta: Query
  resultados: Station[]
  indisponiveis: Station[]
  tempo_ms: number
}
type Receipt = {
  pedido_id: string
  posto: string
  litros: number
  ordem: number
  total: number
  status: string
  litros_disponiveis: number
  alternativas?: Station[]
  cidade: string
  combustivel: string
}
const codes = ['gasolina_comum', 'gasolina_aditivada', 'etanol', 'diesel_s10']
const names = ['A', 'B', 'C', 'D']
const initial = {
  cidade: cities[0],
  combustivel: codes[0],
  estrategia: 'concorrente',
}
const url = (id: string) => '/api/postos/' + id
async function api<T>(
  path: string,
  body?: unknown,
  method = body ? 'POST' : 'GET',
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(25000)])
      : AbortSignal.timeout(25000),
  })
  if (!res.ok)
    throw Error(
      res.status === 403
        ? 'Controle desativado. Ative MODO_DEMO.'
        : 'Falha HTTP ' + res.status + '. Verifique os serviços.',
    )
  return res.json()
}
function receipt(r: Receipt) {
  return (
    <p className="event" key={r.pedido_id}>
      Posto {r.posto} · {r.cidade} · {fuels[codes.indexOf(r.combustivel)]} ·{' '}
      {r.litros} L ·{' '}
      {r.status === 'reservado'
        ? 'Reservado por ' + money(r.total * 100)
        : r.status === 'saldo_insuficiente'
          ? 'Saldo insuficiente'
          : 'Sem confirmação'}{' '}
      {r.ordem && ' · Restam ' + r.litros_disponiveis + ' L'}
      <br />
      <small>Pedido {r.pedido_id}</small>
    </p>
  )
}

export default function Online() {
  const [draft, edit] = useState(initial)
  const [result, set] = useState<Result>()
  const [busy, wait] = useState(true)
  const [error, warn] = useState('')
  const [tab, go] = useState(0)
  const [times, compare] = useState<Result[]>([])
  const [config, change] = useState(
    [180, 320, 240, 390].map((latencia_ms) => ({
      latencia_ms,
      indisponivel: false,
      duracao_s: 0,
    })),
  )
  const [orders, save] = useState<Receipt[]>([])
  const [liters, qty] = useState(16)
  const [selected, select] = useState('')
  const [notice, notify] = useState('')
  const [alternatives, suggest] = useState<Station[]>([])
  const [uncertain, remember] = useState('')
  const list = result?.resultados ?? []
  const services = [...list, ...(result?.indisponiveis ?? [])].sort((a, b) =>
    a.posto.localeCompare(b.posto),
  )
  const chosen = list.find((r) => r.posto === selected)
  const query = result?.consulta ?? draft
  const path = '/api/consultas/combinar'
  useEffect(() => {
    const c = new AbortController()
    api<Result>(path, initial, 'POST', c.signal)
      .then((r) => {
        if (!c.signal.aborted) set(r)
      })
      .catch(() => {
        if (!c.signal.aborted)
          warn('Agregador indisponível. Inicie a API e consulte novamente.')
      })
      .finally(() => {
        if (!c.signal.aborted) wait(false)
      })
    return () => c.abort()
  }, [])
  async function run(action: () => Promise<void>) {
    wait(true)
    warn('')
    notify('')
    try {
      await action()
    } catch (e) {
      warn((e as Error).message + ' Confira se o agregador está ativo.')
    } finally {
      wait(false)
    }
  }
  async function search() {
    set(undefined)
    compare([])
    select('')
    suggest([])
    save([])
    set(await api<Result>(path, draft))
  }
  async function buy(race: boolean) {
    const id = crypto.randomUUID()
    const data = { cidade: query.cidade, combustivel: query.combustivel }
    suggest([])
    save([])
    remember(
      'Caso não receba confirmação, consulte o histórico do posto ' +
        selected +
        ' antes de repetir.' +
        (race ? '' : ' ID ' + id),
    )
    if (race) {
      const r = await api<{ pedidos: Receipt[] }>(url(selected) + '/disputa', {
        ...data,
        litros: [liters, liters, liters],
      })
      save(r.pedidos)
    } else {
      const r = await api<Receipt>(url(selected) + '/reservas', {
        ...data,
        pedido_id: id,
        litros: liters,
      })
      save([r])
      suggest(r.alternativas ?? [])
      if (r.status === 'saldo_insuficiente' && !r.alternativas?.length)
        notify(
          'Nenhum outro posto comporta o pedido. Reduza os litros ou consulte outra cidade.',
        )
    }
    remember('')
    select('')
    compare([])
    set(undefined)
    set(await api<Result>(path, query))
  }
  async function history() {
    const data = await Promise.allSettled(
      names.map((id) => api<Receipt[]>(url(id) + '/reservas')),
    )
    save(
      data.flatMap((r) => (r.status === 'fulfilled' ? r.value.reverse() : [])),
    )
    const failed = names.filter((_, i) => data[i].status === 'rejected')
    if (failed.length) warn('Histórico indisponível em ' + failed.join(', '))
    else if (data.every((r) => r.status === 'fulfilled' && !r.value.length))
      notify('Ainda não há pedidos.')
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <strong>
            <i>
              <Fuel />
            </i>
            Abastece<span>Norte</span>
          </strong>
          <nav>
            {['Ofertas', 'Simulador', 'Pedidos'].map((t, i) => {
              const Icon = [Fuel, SlidersHorizontal, ReceiptText][i]
              return (
                <button
                  key={t}
                  disabled={busy}
                  aria-pressed={i === tab}
                  onClick={() => {
                    go(i)
                    select('')
                    suggest([])
                    save([])
                    notify('')
                    warn('')
                    if (i === 2) void run(history)
                  }}
                >
                  <Icon />
                  {t}
                </button>
              )
            })}
          </nav>
          <em>REST · Dados de teste</em>
        </div>
      </header>
      <main className="wrap">
        <h1>
          {
            [
              'Compare preços de combustível',
              'Falhas e desempenho',
              'Reservas por posto',
            ][tab]
          }
        </h1>
        <p>
          Consultas HTTP aos quatro postos · Reservas simuladas sem pagamento ·{' '}
          <a href="?demo">Prévia offline</a>
        </p>
        {tab !== 2 && (
          <form
            className="filters"
            onSubmit={(e) => {
              e.preventDefault()
              void run(search)
            }}
          >
            <label>
              Cidade
              <select
                value={draft.cidade}
                onChange={(e) => edit({ ...draft, cidade: e.target.value })}
              >
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Combustível
              <select
                value={draft.combustivel}
                onChange={(e) =>
                  edit({ ...draft, combustivel: e.target.value })
                }
              >
                {fuels.map((f, i) => (
                  <option key={f} value={codes[i]}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Estratégia
              <select
                value={draft.estrategia}
                onChange={(e) => edit({ ...draft, estrategia: e.target.value })}
              >
                <option value="concorrente">Concorrente</option>
                <option value="sequencial">Sequencial</option>
              </select>
            </label>
            <button className="primary" disabled={busy}>
              <Search />
              Consultar preços
            </button>
          </form>
        )}
        <div aria-live="polite">
          {busy && <p>Processando…</p>}
          {error && (
            <div className="warning">
              {error} {uncertain}
            </div>
          )}
          {notice && <p className="tip">{notice}</p>}
        </div>
        {tab === 2 ? (
          <article>
            <button disabled={busy} onClick={() => run(history)}>
              Atualizar histórico
            </button>
            {orders.map(receipt)}
          </article>
        ) : (
          <div className="layout">
            <section>
              {tab === 1 && (
                <article>
                  <h2>Controle dos postos</h2>
                  <p>
                    Aplique cada ajuste e consulte novamente. Com os padrões da
                    demonstração, cada tentativa dura até 1 s. O sistema espera
                    100 ms antes de tentar novamente. Duas falhas temporárias
                    abrem o circuito por 5 s. Após a pausa, consulte para testar
                    a recuperação.
                  </p>
                  {config.map((c, i) => (
                    <div className="service" key={i}>
                      <b>Posto {names[i]}</b>
                      <label>
                        Atraso · {c.latencia_ms} ms
                        <input
                          type="range"
                          max={2000}
                          value={c.latencia_ms}
                          onChange={(e) =>
                            change(
                              config.map((v, j) =>
                                i === j
                                  ? { ...v, latencia_ms: +e.target.value }
                                  : v,
                              ),
                            )
                          }
                        />
                      </label>
                      <label>
                        Desligar
                        <input
                          type="checkbox"
                          checked={c.indisponivel}
                          onChange={(e) =>
                            change(
                              config.map((v, j) =>
                                i === j
                                  ? {
                                      ...v,
                                      indisponivel: e.target.checked,
                                      duracao_s: 0,
                                    }
                                  : v,
                              ),
                            )
                          }
                        />
                      </label>
                      {c.indisponivel && (
                        <label>
                          Retorno
                          <select
                            value={c.duracao_s}
                            onChange={(e) =>
                              change(
                                config.map((v, j) =>
                                  i === j
                                    ? { ...v, duracao_s: +e.target.value }
                                    : v,
                                ),
                              )
                            }
                          >
                            <option value={0}>Manual</option>
                            <option value={5}>Após 5 s</option>
                            <option value={15}>Após 15 s</option>
                            <option value={30}>Após 30 s</option>
                          </select>
                        </label>
                      )}
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await api(url(names[i]) + '/controle', c, 'PUT')
                            compare([])
                            notify(
                              'Posto ' +
                                names[i] +
                                ' atualizado. Consulte para medir o efeito.',
                            )
                          })
                        }
                      >
                        Aplicar
                      </button>
                    </div>
                  ))}
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        compare([])
                        set(undefined)
                        const { resultados: r } = await api<{
                          resultados: Record<string, Result>
                        }>('/api/consultas/comparar', draft)
                        compare([r.sequencial, r.concorrente])
                        set(r[draft.estrategia])
                      })
                    }
                  >
                    Comparar estratégias
                  </button>
                  {times.map((t) => (
                    <div className="timing" key={t.consulta.estrategia}>
                      {t.consulta.estrategia} · {t.tempo_ms} ms ·{' '}
                      {t.resultados.length}/4 ofertas ·{' '}
                      {
                        t.indisponiveis.filter((p) => !p.tentativas.length)
                          .length
                      }{' '}
                      bloqueios
                      <progress
                        value={t.tempo_ms}
                        max={Math.max(1, ...times.map((s) => s.tempo_ms))}
                      />
                    </div>
                  ))}
                </article>
              )}
              {result && (
                <>
                  <div className="spread heading">
                    <h2>
                      {query.cidade} · {fuels[codes.indexOf(query.combustivel)]}
                    </h2>
                    <span>
                      <Timer />
                      {result.tempo_ms} ms
                    </span>
                  </div>
                  <p>
                    Última consulta {query.estrategia} · {list.length} de 4
                    ofertas
                  </p>
                  {!!result.indisponiveis.length && (
                    <div className="warning">
                      {list.length ? 'Resultados parciais' : 'Sem ofertas'}.{' '}
                      {result.indisponiveis
                        .map(
                          (r) =>
                            'Posto ' +
                            r.posto +
                            ' · ' +
                            (r.status === 'nao_atendida'
                              ? 'sem cobertura'
                              : r.status === 'indisponivel'
                                ? 'indisponível'
                                : r.status),
                        )
                        .join(' / ')}
                    </div>
                  )}
                </>
              )}
              {tab === 0 && (
                <>
                  {orders.map(receipt)}
                  {alternatives.map((p) => (
                    <button
                      key={p.posto}
                      disabled={
                        busy ||
                        !list.some(
                          (r) =>
                            r.posto === p.posto &&
                            r.litros_disponiveis >= liters,
                        )
                      }
                      onClick={() => {
                        select(p.posto)
                        suggest([])
                      }}
                    >
                      Ver alternativa · {p.nome} · {money(p.preco * 100)}/L
                    </button>
                  ))}
                  {chosen && (
                    <article>
                      <h3>
                        Reservar em {chosen.nome} · {chosen.litros_disponiveis}{' '}
                        L disponíveis
                      </h3>
                      <label>
                        Litros por pedido
                        <input
                          type="number"
                          min={1}
                          max={10000}
                          value={liters || ''}
                          onChange={(e) => qty(+e.target.value)}
                        />
                      </label>
                      <p>
                        A disputa envia três pedidos reais à simulação e consome
                        o saldo dos aprovados.
                      </p>
                      {[false, true].map((race) => (
                        <button
                          key={String(race)}
                          disabled={
                            busy ||
                            !Number.isInteger(liters) ||
                            liters < 1 ||
                            liters > 10000
                          }
                          onClick={() => run(() => buy(race))}
                        >
                          {race
                            ? 'Disputar com 3 pedidos'
                            : 'Confirmar · ' +
                              money(chosen.preco * 100 * liters)}
                        </button>
                      ))}
                    </article>
                  )}
                  {list.map((r) => (
                    <article className="offer" key={r.posto}>
                      <i className={'logo color' + names.indexOf(r.posto)}>
                        {r.posto}
                      </i>
                      <div>
                        <h3>{r.nome || 'Posto ' + r.posto}</h3>
                        <p>
                          {r.endereco} · Coleta{' '}
                          {r.data_coleta ?? 'não informada'}
                        </p>
                        <div className="stock">
                          <progress
                            value={r.litros_disponiveis}
                            max={r.capacidade_litros}
                          />
                          {r.litros_disponiveis} L disponíveis
                        </div>
                      </div>
                      <div className="price">
                        <strong>
                          {money(r.preco * 100)}
                          <sub>/L</sub>
                        </strong>
                      </div>
                      <button
                        disabled={busy || !r.litros_disponiveis}
                        onClick={() => {
                          select(r.posto)
                          save([])
                          suggest([])
                          qty(Math.min(16, r.litros_disponiveis))
                          window.scrollTo(0, 0)
                        }}
                      >
                        {r.litros_disponiveis ? 'Reservar' : 'Esgotada'}
                        <ArrowRight />
                      </button>
                    </article>
                  ))}
                </>
              )}
            </section>
            <aside>
              <article>
                <h3>
                  <Activity /> Tempo por posto
                </h3>
                {services.map((r) => (
                  <div className="timing" key={r.posto}>
                    <div className="spread">
                      Posto {r.posto} · {r.circuito}
                      <b>{r.tempo_ms} ms</b>
                    </div>
                    <progress
                      value={r.tempo_ms}
                      max={Math.max(1, ...services.map((s) => s.tempo_ms))}
                    />
                    <p>
                      {r.tentativas
                        .map(
                          (t) =>
                            (t.evento === 'recuperacao'
                              ? 'HALF-OPEN → '
                              : t.evento === 'retry'
                                ? 'Retry · '
                                : '') +
                            t.status +
                            ' ' +
                            t.tempo_ms +
                            ' ms',
                        )
                        .join(' → ') || 'Chamada bloqueada'}
                    </p>
                  </div>
                ))}
              </article>
            </aside>
          </div>
        )}
      </main>
    </>
  )
}
