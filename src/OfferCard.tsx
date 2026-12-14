import { ArrowRight, BadgeCheck, Tag } from 'lucide-react'
import { money } from './model'

type OfferProps = {
  id: string
  name: string
  details: string
  normal: number
  current: number
  stock: number
  capacity: number
  busy: boolean
  onReserve: () => void
  action?: string
}

// Unit prices are in cents in both the live and offline views.
export function OfferCard({
  id,
  name,
  details,
  normal,
  current,
  stock,
  capacity,
  busy,
  onReserve,
  action = 'Reservar',
}: OfferProps) {
  const active = stock > 0 && current < normal
  return (
    <article
      className={'offer ' + (active ? 'on-sale' : 'completed')}
      aria-label={name}
    >
      <i className={'logo color' + 'ABCD'.indexOf(id)}>{id}</i>
      <div className="offer-info">
        <h3>
          {name}
          {active && (
            <small className="saving">
              <Tag />
              Economize {money(normal - current)}/L
            </small>
          )}
        </h3>
        <p>{details}</p>
        {active ? (
          <div className={'stock' + (stock < 20 ? ' low' : '')}>
            <progress
              max={capacity}
              value={stock}
              aria-label="Saldo promocional"
            />
            {stock} de {capacity} L disponíveis
          </div>
        ) : (
          <div className="closed-note">
            <BadgeCheck />
            Promoção concluída
          </div>
        )}
      </div>
      <div className="price">
        {active ? (
          <span>
            De <del>{money(normal)}</del>
          </span>
        ) : (
          <span>Preço normal</span>
        )}
        <strong>
          {active && <span>Por </span>}
          {money(current)}
          <sub>/L</sub>
        </strong>
      </div>
      {active ? (
        <button className="primary" disabled={busy} onClick={onReserve}>
          {action} <ArrowRight />
        </button>
      ) : (
        <span className="only-info">Só para consulta</span>
      )}
    </article>
  )
}

export function OrderPrice({
  normal,
  current,
  liters,
}: {
  normal: number
  current: number
  liters: number
}) {
  if (!Number.isInteger(liters) || liters < 1 || liters > 10000) return null
  return (
    <div className="order-price" aria-live="polite">
      <div className="spread">
        <span>Total por pedido</span>
        <span>
          <del>{money(normal * liters)}</del> <b>{money(current * liters)}</b>
        </span>
      </div>
      <div className="spread">
        <span>Economia em {liters} L</span>
        <b>{money((normal - current) * liters)}</b>
      </div>
    </div>
  )
}
