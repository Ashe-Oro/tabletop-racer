export const PICKUP_RESPAWN = 4
export const NITRO_DURATION = 1.6
export const SHOTGUN_SPREAD = 0.2
export const OIL_LIFE = 14
export const BOMB_FUSE = 2.6
export const BOMB_ARM = 0.45

/** Traffic distances in Classic table units, measured along and across the driver's heading. */
export function rivalWantsItem(item: 'bullet' | 'shotgun' | 'nitro' | 'oil' | 'bomb',
  others: readonly { along: number, side: number }[], heldTime: number, straight: boolean, atSpeed: boolean) {
  switch (item) {
    case 'nitro':
      return (straight && atSpeed) || heldTime > 12
    case 'bullet':
      return others.some(({ along, side }) => along > 20 && along < 420 && side < 9 + along * 0.04) || heldTime > 10
    case 'shotgun':
      return others.some(({ along, side }) => along > 12 && along < 200 && side < 10 + along * SHOTGUN_SPREAD * 1.4)
        || heldTime > 10
    case 'oil':
    case 'bomb':
      return others.some(({ along, side }) => along < -18 && along > -170 && side < 34) || heldTime > 9
  }
}
