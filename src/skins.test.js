import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { paperTracks } from '../papercraft/src/tracks.js'
import catalog from '../public/skins.json'
import trackIds from '../tracks/index.json'

const classic = catalog.skins.find(skin => skin.id === 'classic')
const papercraft = catalog.skins.find(skin => skin.id === 'papercraft')

describe('homepage track picker', () => {
  it('lists all four Classic tracks in game order', () => {
    expect(classic.tracks).toHaveLength(4)
    expect(classic.tracks.map(track => track.id)).toEqual(trackIds)
  })

  it.each(classic.tracks)('shows the game name, blurb, tagline and overview art for $id', ({ id, name, blurb, tagline, thumb }) => {
    const definition = JSON.parse(readFileSync(new URL(`../tracks/${id}.json`, import.meta.url), 'utf8'))
    expect(name).toBe(definition.name)
    expect(blurb).toBe(definition.blurb)
    expect(tagline).toMatch(/\S/)
    const file = statSync(new URL(`../public${thumb}`, import.meta.url))
    expect(file.isFile()).toBe(true)
    expect(file.size).toBeGreaterThan(0)
    expect(file.size).toBeLessThan(150_000)
  })

  it('mentions the four tracks on the Classic card', () => {
    expect(classic.description).toMatch(/\b(four|4) tracks\b/i)
  })

  it('links every Papercraft track by its game ID, name and overview', () => {
    expect(papercraft.path).toBe('/papercraft/')
    expect(papercraft.description).toMatch(/four tracks/i)
    expect(papercraft.tracks.map(({ id, name }) => [id, name])).toEqual(paperTracks.map(({ id, name }) => [id, name]))
    for (const { id, thumb, blurb, tagline } of papercraft.tracks) {
      expect(blurb).toMatch(/\S/)
      expect(tagline).toMatch(/\S/)
      expect(thumb).toBe(`/skins/tracks/papercraft-${id}.jpg`)
      const image = readFileSync(new URL(`../public${thumb}`, import.meta.url))
      expect(image.readUInt16BE()).toBe(0xffd8)
      expect(image.length).toBeLessThan(150_000)
    }
  })
})
