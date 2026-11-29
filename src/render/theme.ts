import type { surfaces } from '../game/track-data'
import type { PropId } from '../game/track-props'
import type { FlatAsset } from './assets'
import { drawProp } from './prop-art'

type SurfaceKey = typeof surfaces[number]
export type GroundKey = 'wood' | 'tablecloth' | 'grass' | 'room' | 'shop' | 'workbench' | 'tile' | 'bath' | 'bathMat'

export interface SurfaceStyle {
  ground: GroundKey
  surround: GroundKey
  border: string
  edge: string
  raceway: string
  curb: string
  cue: string
  cueShade: string
}

export interface Theme {
  surfaces: Record<SurfaceKey, SurfaceStyle>
  drawProp(id: PropId): FlatAsset | undefined
}

const micro: Theme = {
  surfaces: {
    tablecloth: { ground: 'wood', surround: 'grass', border: '#975a36', edge: '#633c25', raceway: '#e5b675a6', curb: '#74412c', cue: '#fff0ca', cueShade: '#603b2a' },
    wood: { ground: 'wood', surround: 'room', border: '#b16945', edge: '#724832', raceway: '#ecce92bd', curb: '#85513c', cue: '#fff0ca', cueShade: '#674333' },
    workbench: { ground: 'workbench', surround: 'shop', border: '#79563e', edge: '#4a352c', raceway: '#cda578cc', curb: '#624e3c', cue: '#ffdfa1', cueShade: '#554134' },
    tile: { ground: 'tile', surround: 'bath', border: '#78a49d', edge: '#456f78', raceway: '#e6dfb6ac', curb: '#598480', cue: '#f6f1ce', cueShade: '#4a6e69' },
  },
  drawProp,
}

export function selectTheme(style: string | null): Theme {
  if (style === 'papercraft') console.info('Papercraft skins are coming later. Using Micro skins.')
  return micro
}
