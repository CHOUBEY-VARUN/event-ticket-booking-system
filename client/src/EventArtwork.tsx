import music from './assets/music.svg'
import theatre from './assets/theatre.svg'
import comedy from './assets/comedy.svg'
import sports from './assets/sports.svg'

const illustrations = new Map([
  ['music', music], ['concert', music],
  ['theatre', theatre], ['theater', theatre],
  ['comedy', comedy], ['sports', sports], ['sport', sports],
])

export function EventArtwork({ category, thumbnail = false, eager = false }: {
  category: string
  thumbnail?: boolean
  eager?: boolean
}) {
  const key = category.trim().toLowerCase()
  const art = illustrations.get(key)
  const hash = Array.from(key).reduce((value, letter) =>
    (value * 31 + letter.codePointAt(0)!) >>> 0, 0)
  return (
    <div
      className={`event-art ${thumbnail ? 'thumbnail' : ''}`}
      data-palette={hash % 4}
      aria-hidden="true"
    >
      {art && <img src={art} alt="" loading={eager ? 'eager' : 'lazy'}
        onError={(event) => { event.currentTarget.hidden = true }} />}
    </div>
  )
}
