// control points (x, z) on the table, in driving order. The camera looks toward -z, so the start straight on the
// left runs UP the screen (the chase camera sits behind the cars there) under the start gantry.
const ctrl = [
  [-110, 32], [-114, 0], [-112, -32], [-100, -62], [-72, -74], [-44, -60], [-24, -32], [0, -20], [28, -36],
  [48, -64], [80, -72], [108, -56], [116, -24], [100, 4], [76, 16], [68, 40], [48, 60], [12, 62], [-24, 52], [-60, 60], [-92, 58],
];

// Radii enclose the sweep down to the page, including the unrolled walls and lids of the folded volumes.
const footprint = {
  basket: 24, plate: 12.8, melon: 7.7, cheese: 7.4, ketchup: 8.8, mustard: 8.8,
  salt: 4.6, pepper: 4.6, cup: 10.6, lemon: 3.3, apple: 5.1, greenGrapes: 5.2, grapes: 5.2,
  cookie: 3.6, strawberry: 3.1, napkins: 5.8, cap: 2.9, fork: 13.2,
  pine: 8.6, orchard: 8.9, bush: 4.6, mushroom: 4.5, flowers: 5.5, cottage: 10.4,
  tent: 6.8, teacup: 5.8, windmill: 9.2, bunting: 8.0, lantern: 6.5, signpost: 6.3,
  blueberry: 1.4, cherry: 2.3, peanut: 1.4, chip: 1.2, tomato: 1.6,
};

// Each row dresses one section of the lap: a landmark and its companions on one bank,
// another small grouping across the road. Changing the cast along the route gives each bend its own identity.
const spreads = [
  ['bunting', 'signpost', 'flowers', 'lantern', 'cup', 'cap'],
  ['basket', 'apple', 'cookie', 'teacup', 'napkins', 'lemon'],
  ['tent', 'pine', 'mushroom', 'pine', 'lantern', 'bush'],
  ['cottage', 'flowers', 'orchard', 'orchard', 'apple', 'bush'],
  ['windmill', 'bunting', 'flowers', 'cottage', 'bush', 'mushroom'],
  ['orchard', 'orchard', 'apple', 'greenGrapes', 'melon', 'strawberry'],
  ['ketchup', 'mustard', 'salt', 'plate', 'fork', 'pepper'],
  ['teacup', 'napkins', 'cookie', 'fork', 'lantern', 'flowers'],
  ['melon', 'grapes', 'strawberry', 'windmill', 'flowers', 'signpost'],
  ['pine', 'pine', 'mushroom', 'tent', 'lantern', 'pine'],
  ['bunting', 'signpost', 'teacup', 'ketchup', 'mustard', 'cup'],
  ['cottage', 'orchard', 'flowers', 'orchard', 'mushroom', 'bush'],
  ['plate', 'cup', 'cheese', 'teacup', 'lemon', 'napkins'],
  ['windmill', 'flowers', 'bush', 'bunting', 'mushroom', 'flowers'],
  ['tent', 'lantern', 'pine', 'melon', 'apple', 'grapes'],
  ['bunting', 'cup', 'cap', 'mustard', 'ketchup', 'cookie'],
];
const crumbs = ['cherry', 'chip', 'peanut', 'blueberry', 'tomato'];

export const picnicLayout = { id: 'picnic', name: 'Picnic Circuit', ctrl, spreads, footprint, crumbs };
