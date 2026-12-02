import { picnic } from './picnic.js';
import { mountain } from './tracks/mountain.js';
import { beach } from './tracks/beach.js';
import { bbq } from './tracks/bbq.js';

export const paperTracks = [picnic, mountain, beach, bbq];

export function selectPaperTrack(params) {
  return paperTracks.find(track => track.id === params.get('track')) ?? picnic;
}

export function paperLens({ id, palette }) {
  const warm = id === 'picnic';
  return {
    maxBlur: 0, vignette: 0, chroma: 0, haze: palette.haze, hazeStart: 60, hazeEnd: 170,
    hazeAmount: warm ? 0.25 : 0.14, aoTint: warm ? '#5a3214' : palette.shadow,
    greenDesat: warm ? 0.15 : 0, shadowTint: warm ? '#3a200c' : palette.shadow,
    exposure: 0.8, contrast: warm ? 1.24 : 1.14, saturation: warm ? 0.92 : 1.03,
    tint: warm ? [1.015, 0.99, 0.985] : [1, 1, 1],
  };
}
