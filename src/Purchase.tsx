import { useEffect, useRef, useState } from 'react'
import { X, Users, CircleCheck } from 'lucide-react'
import { stations, money, wait } from './model'
import { OrderPrice } from './OfferCard'
import { participants } from './load'

type Props = {
  index: number
  stock: number[]
  prices: number[]
  regular: number[]
  options: number[]
  location: string
  close: () => void
  select: (i: number) => void
  commit: (left: number, entries: string[]) => void
}

export default function Purchase({
  index: i,
  stock,
  prices,
  regular,
  options,
  location,
  close,
  select,
  commit,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [liters, setLiters] = useState(Math.min(20, stock[i]))
  const [race, setRace] = useState(1)
  const [state, setState] = useState('ready')
  const [events, setEvents] = useState<string[]>([])
  const busy = state === 'running'
  const other = options.find((j) => j !== i && stock[j] >= liters)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function buy() {
    setState('running')
    let left = stock[i]
    let approved = false
    const lines: string[] = []
    const queue =
      race === 0
        ? [0]
        : race === 1
          ? [8, 0, 12]
          : race === 2
            ? [left, 0]
            : Array.from({ length: race }, (_, i) =>
                i === Math.floor(race / 2) ? 0 : liters,
              )
    for (const [n, amount] of queue.entries()) {
      await wait(Math.min(650, 1800 / queue.length))
      const qty = amount || liters
      const ok = left >= qty
      if (!amount) approved = ok
      if (ok) left -= qty
      lines.push(
        (amount ? 'Cliente ' + (n + 1) : 'Você') +
          ' · ' +
          qty +
          ' L · ' +
          (ok ? 'Aprovado' : 'Sem saldo suficiente') +
          ' · Restam ' +
          left +
          ' L',
      )
      setEvents([...lines])
    }
    commit(left, lines)
    setState(approved ? 'success' : 'lost')
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="purchase"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <button
        className="close"
        aria-label="Fechar"
        disabled={busy}
        onClick={close}
      >
        <X />
      </button>
      <small>COMPRA ANTECIPADA</small>
      <h2 id="purchase">{stations[i]}</h2>
      <p>
        {location} · {money(prices[i])}/L
      </p>
      {stock[i] ? (
        <b>{stock[i]} L disponíveis na promoção</b>
      ) : (
        <p className="closed-note">
          Promoção concluída. O preço voltou de {money(prices[i])}/L para{' '}
          {money(regular[i])}/L.
        </p>
      )}
      {state === 'ready' && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void buy()
          }}
        >
          <label>
            Quantidade em litros
            <input
              type="number"
              required
              min="1"
              max={stock[i]}
              value={liters || ''}
              onChange={(e) => setLiters(+e.target.value)}
            />
          </label>
          <OrderPrice normal={regular[i]} current={prices[i]} liters={liters} />
          <label>
            Pedidos simultâneos
            <select value={race} onChange={(e) => setRace(+e.target.value)}>
              <option value={1}>8 L antes de você e 12 L depois</option>
              <option value={2}>Outro cliente leva todo o saldo antes</option>
              <option value={0}>Somente meu pedido</option>
              {participants
                .filter((n) => n >= 3)
                .map((n) => (
                  <option key={n} value={n}>
                    {n} pessoas · {liters || 0} L por pedido
                  </option>
                ))}
            </select>
          </label>
          <p>
            {race >= 3 &&
              'Você ocupa a posição ' +
                (Math.floor(race / 2) + 1) +
                ' da fila simulada. '}
            Por ordem de chegada. Se faltar combustível, o pedido inteiro será
            recusado. Nenhuma cobrança real.
          </p>
          <button className="primary">
            Simular compra · {money(liters * prices[i])}
          </button>
        </form>
      )}
      <div aria-live="polite">
        {busy && (
          <h3>
            <Users /> Processando fila…
          </h3>
        )}
        <div className="queue-events">
          {events.map((line) => (
            <p className="event" key={line}>
              {line}
            </p>
          ))}
        </div>
        {state === 'success' && (
          <>
            <h3>
              <CircleCheck /> Compra simulada confirmada
            </h3>
            <p>
              {liters} L reservados por {money(liters * prices[i])}. Economia de{' '}
              {money(liters * (regular[i] - prices[i]))}.
            </p>
            <button className="primary" onClick={close}>
              Concluir
            </button>
          </>
        )}
        {state === 'lost' && (
          <>
            <h3>{stock[i] ? 'Saldo insuficiente' : 'Promoção esgotada'}</h3>
            <p>Seu pedido foi recusado sem cobrança.</p>
            {stock[i] > 0 && (
              <button
                onClick={() => {
                  setLiters(stock[i])
                  setRace(0)
                  setEvents([])
                  setState('ready')
                }}
              >
                Ajustar para {stock[i]} L
              </button>
            )}
            {other !== undefined ? (
              <button
                className="primary"
                onClick={() => {
                  setState('ready')
                  setEvents([])
                  setRace(0)
                  select(other)
                }}
              >
                Ver {stations[other]} · {money(prices[other])}/L
              </button>
            ) : (
              <p>
                Nenhum outro posto tem essa quantidade. Tente menos litros ou
                consulte novamente mais tarde.
              </p>
            )}
            <button onClick={close}>Voltar às ofertas</button>
          </>
        )}
      </div>
    </dialog>
  )
}
