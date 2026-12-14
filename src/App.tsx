import { useState, useEffect } from 'react'
import {
  Fuel,
  MapPin,
  Search,
  Activity,
  SlidersHorizontal,
  ReceiptText,
  Timer,
  ArrowRight,
  FlaskConical,
  Waves,
  Sun,
  Bird,
  Leaf,
  CalendarDays,
  Route,
} from 'lucide-react'
import {
  cities,
  fuels,
  stations,
  defaults,
  request,
  initialResults,
  price,
  money,
  initialStock,
  capacity,
  limit,
} from './model'
import Purchase from './Purchase'
import './style.css'

const logos = [Sun, Waves, Bird, Leaf]
const tabs = ['Ofertas', 'Simulador', 'Pedidos']
const icons = [Fuel, SlidersHorizontal, ReceiptText]
const addresses = [
  'Av. Central, 420',
  'Rua das Palmeiras, 88',
  'Av. Brasil, 1250',
  'Rua do Porto, 32',
]
const modes = ['Concorrente', 'Sequencial']

type RespostaPosto = {
  posto: string
  preco: number | null
  status: string
  mensagem: string | null
}

type RespostaApi = {
  resultados: RespostaPosto[]
  indisponiveis: RespostaPosto[]
  menor_preco: { posto: string; preco: number } | null
  tempo_ms: number
}


export default function App() {
  const [page, go] = useState(0)
  const [dadosApi, setDadosApi] = useState<RespostaApi | null>(null)
  const [erroApi, setErroApi] = useState('')
  const [consultandoApi, setConsultandoApi] = useState(false)
  const [consultaReal, setConsultaReal] = useState(false)

  const [draft, edit] = useState([0, 0, 0])
  const [query, apply] = useState(draft)
  const [city, fuel, mode] = query
  const [config, configure] = useState(defaults)
  const [results, update] = useState(initialResults)
  const [clock, tick] = useState(0)
  const [pending, setPending] = useState<number[]>([])
  const [logs, setLogs] = useState<string[]>([])
  const [history, save] = useState<string[]>([])
  const [inventory, setInventory] = useState<Record<string, number[]>>({})
  const [selected, select] = useState(-1)
  const key = city + '-' + fuel
  const stock = inventory[key] ?? initialStock
  const prices = stations.map((_, i) => price(i, city, fuel))
  const location = cities[city] + ' · ' + fuels[fuel]
  const all = stations.map((_, i) => i)
  const available = all
    .filter((i) => !results[i].error)
    .sort((a, b) => prices[a] - prices[b])
  const cheapest = available.find((i) => stock[i])
  const times = results.map((r) => r.ms)
  const total = times.reduce((a, b) => a + b)
  const parallel = Math.max(...times)
  const busy = pending.length > 0
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])


  async function consultarApi() {
    setConsultandoApi(true)
    setConsultaReal(true)
    setErroApi('')
    setDadosApi(null)
    apply(draft)

    try {
      const resposta = await fetch(
        'http://127.0.0.1:8000/api/consultas/combinar',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cidade: cities[draft[0]],
            combustivel: [
              'gasolina_comum',
              'gasolina_aditivada',
              'etanol',
              'diesel_s10',
            ][draft[1]],
            estrategia: draft[2] ? 'sequencial' : 'concorrente',
          }),
        },
      )

      if (!resposta.ok) {
        throw new Error('A API retornou HTTP ' + resposta.status)
      }

      const dados = (await resposta.json()) as RespostaApi
      setDadosApi(dados)
    } catch (erro) {
      setErroApi(
        erro instanceof Error ? erro.message : 'Erro na consulta',
      )
    } finally {
      setConsultandoApi(false)
    }
  }

  async function run() {
    setPending(all)
    apply(draft)
    tick(Date.now())
    const log = (s: string) =>
      setLogs((old) =>
        [new Date().toLocaleTimeString('pt-BR') + ' · ' + s, ...old].slice(
          0,
          60,
        ),
      )
    const load = async (i: number) => {
      const result = await request(i, config[i], results[i].until, log)
      update((old) => old.map((r, j) => (j === i ? result : r)))
      setPending((old) => old.filter((j) => j !== i))
    }
    if (draft[2]) for (const i of all) await load(i)
    else await Promise.all(all.map(load))
  }

  const monitor = (
    <aside>
      <article>
        <h3>
          <Activity /> Consultas aos postos
        </h3>
        <p>
          {modes[mode]} ·{' '}
          {busy ? 'Consultando…' : available.length + ' de 4 responderam'}
        </p>
        {stations.map((name, i) => (
          <div
            key={name}
            className={results[i].error ? 'fail timing' : 'timing'}
          >
            <div className="spread">
              {name}
              <b>
                {pending.includes(i)
                  ? 'Aguardando'
                  : results[i].error || times[i] + ' ms'}
              </b>
            </div>
            <progress
              value={pending.includes(i) ? undefined : times[i]}
              max={Math.max(...times, 1)}
            />
          </div>
        ))}
        <hr />
        <div className="spread">
          Concorrente <b>{parallel} ms</b>
        </div>
        <div className="spread">
          Sequencial <b>{total} ms</b>
        </div>
        <p>Tempos simulados para as mesmas respostas, incluindo tentativas.</p>
        {page === 0 && (
          <button className="ghost" onClick={() => go(1)}>
            <SlidersHorizontal /> Simular falhas e atrasos
          </button>
        )}
      </article>
      {page === 0 && (
        <div className="tip">
          <h3>
            <Route /> Como funciona a fila?
          </h3>
          Ao comprar, simule pedidos simultâneos. O saldo é atualizado por ordem
          de chegada.
        </div>
      )}
    </aside>
  )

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
            {tabs.map((tab, i) => {
              const Icon = icons[i]
              return (
                <button
                  key={tab}
                  aria-pressed={page === i}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {tab}
                </button>
              )
            })}
          </nav>
          <em>
            <FlaskConical /> Preços históricos ANP | Compras simuladas
          </em>
        </div>
      </header>
      <main className="wrap">
        <h1>
          {
            [
              'Compare preços de combustível',
              'Simulador de serviços',
              'Histórico de pedidos',
            ][page]
          }
        </h1>
        <p>
          {
            [
              'Escolha um posto e garanta seus litros em promoção.',
              'Ajuste cada serviço e execute uma consulta para testar a recuperação.',
              'Acompanhe a ordem de chegada e o saldo de cada promoção nesta sessão.',
            ][page]
          }
        </p>
        {page !== 2 && (
          <form
            className="filters"
            onSubmit={(e) => {
              e.preventDefault()
              if (page === 0) void consultarApi()
              else void run()
            }}
          >
            {[cities, fuels, modes].map((items, i) => {
              const Icon = [MapPin, Fuel, Route][i]
              return (
                <label key={i}>
                  <Icon />
                  {['Cidade', 'Combustível', 'Estratégia'][i]}
                  <select
                    disabled={busy}
                    value={draft[i]}
                    onChange={(e) =>
                      edit(draft.map((v, j) => (j === i ? +e.target.value : v)))
                    }
                  >
                    {items.map((item, n) => (
                      <option key={item} value={n}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              )
            })}
            <button className="primary" disabled={busy}>
              <Search />
              {busy ? 'Consultando…' : 'Consultar preços'}
            </button>
          </form>
        )}
        {page === 0 && consultaReal && (
          <section aria-live="polite">
            <article>
              <h2>Consulta real aos serviços</h2>
              <p>
                {cities[city]} · {fuels[fuel]} · {modes[mode]}
              </p>
              {consultandoApi && <p>Consultando os quatro serviços...</p>}
              {erroApi && (
                <div className="warning">
                  Não foi possível consultar a API: {erroApi}
                </div>
              )}
              {dadosApi && (
                <>
                  <p>
                    Tempo total: <strong>{dadosApi.tempo_ms} ms</strong>
                    {' · '}
                    {dadosApi.resultados.length} de 4 serviços
                    retornaram preços.
                  </p>
                  <p>Preços históricos da ANP, não valores em tempo real.</p>
                  {dadosApi.resultados.map((item, i) => (
                    <article className="offer" key={item.posto}>
                      <div>
                        <h3>
                          {i + 1}º · Serviço {item.posto}
                        </h3>
                        <p>Menor preço encontrado nesta base</p>
                      </div>
                      <div className="price">
                        <strong>
                          {item.preco?.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                          <sub>/L</sub>
                        </strong>
                      </div>
                    </article>
                  ))}
                  {dadosApi.indisponiveis.length > 0 && (
                    <div className="warning">
                      Resultados parciais. Serviços sem preço:
                      {' '}
                      {dadosApi.indisponiveis.map(
                        (item) =>
                          item.posto + ' (' + item.status + ')',
                      ).join(', ')}
                    </div>
                  )}
                </>
              )}
            </article>
          </section>
        )}
        {page === 0 && !consultaReal && (
          <div className="layout">
            <section aria-live="polite">
              <div className="spread heading">
                <h2>{location}</h2>
                <span>
                  <Timer />{' '}
                  {busy ? 'Consultando…' : (mode ? total : parallel) + ' ms'}
                </span>
              </div>
              <p className="date">
                <CalendarDays /> Coleta simulada em 14/12/2026 · Menor preço
                primeiro
              </p>
              {!busy && available.length < 4 && (
                <div className="warning">
                  {available.length
                    ? 'Resultados parciais'
                    : 'Nenhum posto respondeu'}
                  .{' '}
                  {all
                    .filter((i) => results[i].error)
                    .map((i) => stations[i] + ' (' + results[i].error + ')')
                    .join(', ')}
                  . <button onClick={() => go(1)}>Ver serviços</button>
                </div>
              )}
              {!busy && available.length > 0 && cheapest === undefined && (
                <div className="warning">
                  Todas as promoções disponíveis se esgotaram. Consulte outro
                  combustível ou cidade.
                </div>
              )}
              {available.map((i) => {
                const Logo = logos[i]
                return (
                  <article
                    className={'offer ' + (i === cheapest ? 'best' : '')}
                    key={i}
                  >
                    <i className={'logo color' + i}>
                      <Logo />
                    </i>
                    <div>
                      <h3>
                        {stations[i]}{' '}
                        {i === cheapest && <small>Menor preço</small>}
                      </h3>
                      <p>{addresses[i]}</p>
                      <div className={'stock ' + (stock[i] < 20 ? 'low' : '')}>
                        <progress max={capacity[i]} value={stock[i]} />
                        {stock[i]
                          ? stock[i] + ' de ' + capacity[i] + ' L disponíveis'
                          : 'Promoção esgotada'}
                      </div>
                    </div>
                    <div className="price">
                      <del>{money(prices[i] + 30)}</del>
                      <strong>
                        {money(prices[i])}
                        <sub>/L</sub>
                      </strong>
                    </div>
                    <button
                      disabled={!stock[i] || busy}
                      onClick={() => select(i)}
                    >
                      {stock[i] ? (
                        <>
                          Comprar <ArrowRight />
                        </>
                      ) : (
                        'Esgotada'
                      )}
                    </button>
                  </article>
                )
              })}
            </section>
            {monitor}
          </div>
        )}
        {page === 1 && (
          <div className="layout">
            <section>
              <article>
                <h2>Falhas e atrasos</h2>
                <p>
                  Timeout de {limit} ms e um retry. Após duas falhas, o circuito
                  abre por 5 s. Na próxima consulta após a pausa, uma tentativa
                  testa a recuperação.
                </p>
                {config.map((item, i) => {
                  const until = results[i].until
                  const change = (patch: Partial<typeof item>) =>
                    configure(
                      config.map((v, j) => (j === i ? { ...v, ...patch } : v)),
                    )
                  return (
                    <div className="service" key={i}>
                      <div>
                        <b>{stations[i]}</b>
                        <br />
                        <small>
                          {until > clock
                            ? 'OPEN · ' +
                              Math.ceil((until - clock) / 1000) +
                              ' s'
                            : until
                              ? 'HALF-OPEN'
                              : 'CLOSED'}
                        </small>
                      </div>
                      <label>
                        Atraso · {item.delay} ms
                        <input
                          disabled={busy}
                          type="range"
                          min="0"
                          max="1800"
                          value={item.delay}
                          onChange={(e) => change({ delay: +e.target.value })}
                        />
                      </label>
                      <button
                        disabled={busy}
                        onClick={() => change({ offline: !item.offline })}
                      >
                        {item.offline ? 'Reativar' : 'Desligar'}
                      </button>
                    </div>
                  )
                })}
                <button disabled={busy} onClick={() => configure(defaults)}>
                  Restaurar configurações
                </button>
              </article>
              <article>
                <h3>Registro de tentativas</h3>
                {logs.length ? (
                  logs.map((s, i) => (
                    <p key={i} className="event">
                      {s}
                    </p>
                  ))
                ) : (
                  <p>Consulte preços para registrar os tempos e as falhas.</p>
                )}
              </article>
            </section>
            {monitor}
          </div>
        )}
        {page === 2 &&
          (history.length ? (
            history.map((s, i) => (
              <article className="history" key={i}>
                {s}
              </article>
            ))
          ) : (
            <article>
              <h3>Nenhum pedido simulado</h3>
              <p>
                Escolha uma promoção para acompanhar a disputa pelos litros.
              </p>
              <button onClick={() => go(0)}>Ver ofertas</button>
            </article>
          ))}
      </main>
      {selected >= 0 && (
        <Purchase
          index={selected}
          prices={prices}
          stock={stock}
          options={available}
          location={location}
          close={() => select(-1)}
          select={select}
          commit={(left, lines) => {
            setInventory({
              ...inventory,
              [key]: stock.map((v, i) => (i === selected ? left : v)),
            })
            save([
              new Date().toLocaleTimeString('pt-BR') +
                ' · ' +
                stations[selected] +
                ' · ' +
                location +
                ' · ' +
                money(prices[selected]) +
                '/L\n' +
                lines.join('\n'),
              ...history,
            ])
          }}
        />
      )}
    </>
  )
}
