export const propIds = [
  'ruler', 'pencil', 'coin', 'mug', 'cereal_box', 'eraser', 'salt_shaker', 'butter_dish', 'crumb_pile',
  'plate', 'cup', 'basket', 'watermelon', 'ketchup', 'mustard', 'napkins', 'fork', 'sandwich',
  'bottle_cap', 'ant', 'ant_walk', 'soap', 'drain', 'sponge', 'soap_dish', 'toothbrush', 'screw',
  'wrench', 'screw_tray', 'sawdust',
] as const

export type PropId = typeof propIds[number]
