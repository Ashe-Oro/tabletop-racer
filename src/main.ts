interface Card {
  id: string
  name: string
  thumb: string
  tagline: string
  tags?: string[]
}

interface Skin extends Card {
  path: string
  description: string
  tracks?: (Card & { blurb: string })[]
}

function createCard({ name, thumb, tagline, tags }: Card, href: string, description: string) {
  const a = document.createElement('a')
  a.className = 'skin'; a.href = href
  const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.src = thumb
  const body = document.createElement('div'); body.className = 'body'
  const h = document.createElement('h2'); h.textContent = name
  const t = document.createElement('p'); t.className = 'tagline'; t.textContent = tagline
  const d = document.createElement('p'); d.textContent = description
  body.append(h, t, d)
  if (tags?.length) {
    const chips = document.createElement('div'); chips.className = 'tags'
    for (const tag of tags) {
      const chip = document.createElement('span'); chip.textContent = tag; chips.append(chip)
    }
    body.append(chips)
  }
  const play = document.createElement('span'); play.className = 'play'; play.textContent = 'PLAY ' + name.toUpperCase()
  body.append(play); a.append(img, body)
  return a
}

// Skins come from /skins.json so adding one never touches this page.
const list = document.querySelector<HTMLUListElement>('#skins')!
fetch('/skins.json').then(response => response.json()).then(({ skins }: { skins: Skin[] }) => {
  const shortcuts = document.querySelector<HTMLElement>('.skin-links')!
  shortcuts.replaceChildren(...skins.map(skin => {
    const link = document.createElement('a')
    link.href = '#' + skin.id
    link.textContent = skin.name
    return link
  }))
  list.replaceChildren(...skins.map(s => {
    const li = document.createElement('li')
    li.id = s.id
    li.append(createCard(s, s.path, s.description))
    if (s.tracks?.length) {
      const heading = document.createElement('h3'); heading.textContent = 'Pick a track'
      const tracks = document.createElement('ul'); tracks.className = 'tracks'
      for (const track of s.tracks) {
        const row = document.createElement('li')
        const href = s.path + '?' + new URLSearchParams({ track: track.id })
        row.append(createCard(track, href, track.blurb))
        tracks.append(row)
      }
      li.append(heading, tracks)
    }
    return li
  }))
}).catch(() => { list.textContent = 'Could not load the skin list.' })
