// 🎁 The toy catalogue for Daidí na Nollag's Dublin workshop.
// Plain data, no WebMCP here. Prices are in euro.

const catalogue = [
  { id: 'hurley-sliotar-set', name: 'Junior Hurley & Sliotar Set', price: 24.99, minAge: 6, maxAge: 12, category: 'sport', stock: 12, description: 'Ash hurley sized for small hands, plus a soft training sliotar.' },
  { id: 'gaelic-football', name: 'Size 3 Gaelic Football', price: 14.5, minAge: 5, maxAge: 10, category: 'sport', stock: 30, description: 'Grippy junior football for kicking points over the garden wall.' },
  { id: 'tin-whistle', name: 'Tin Whistle in D', price: 9.99, minAge: 6, maxAge: 99, category: 'music', stock: 40, description: 'The classic first instrument. Comes with a tune book.' },
  { id: 'mini-bodhran', name: 'Mini Bodhrán & Beater', price: 29.0, minAge: 4, maxAge: 99, category: 'music', stock: 8, description: 'A goatskin-style frame drum, perfect for a session in the kitchen.' },
  { id: 'puffin-plush', name: 'Skellig Puffin Plush', price: 16.0, minAge: 0, maxAge: 99, category: 'plush', stock: 25, description: 'A cuddly puffin from the Skellig Islands. Very good at hugs.' },
  { id: 'wolfhound-plush', name: 'Giant Irish Wolfhound Plush', price: 39.99, minAge: 2, maxAge: 99, category: 'plush', stock: 5, description: 'Nearly as tall as a toddler and twice as loyal.' },
  { id: 'sheep-plush', name: 'Baa-rbara the Connemara Sheep', price: 12.99, minAge: 0, maxAge: 99, category: 'plush', stock: 50, description: 'Fluffy, woolly, and occasionally painted blue on one side.' },
  { id: 'causeway-blocks', name: "Giant's Causeway Hexagon Blocks", price: 34.99, minAge: 4, maxAge: 12, category: 'building', stock: 10, description: '120 hexagonal stacking blocks, build your own causeway to Scotland.' },
  { id: 'newgrange-kit', name: 'Newgrange Model Kit', price: 27.5, minAge: 9, maxAge: 99, category: 'building', stock: 7, description: 'Build the 5,000-year-old passage tomb. Torch for the winter solstice included.' },
  { id: 'hapenny-bridge', name: "Ha'penny Bridge Brick Set", price: 44.99, minAge: 8, maxAge: 99, category: 'building', stock: 6, description: '650 bricks to build Dublin’s famous cast-iron footbridge.' },
  { id: 'double-decker', name: 'Dublin Double-Decker Bus', price: 19.99, minAge: 3, maxAge: 8, category: 'vehicles', stock: 15, description: 'Pull-back green double-decker. Arrives in threes, naturally.' },
  { id: 'currach-bath-boat', name: 'Currach Bath Boat', price: 11.0, minAge: 1, maxAge: 6, category: 'vehicles', stock: 20, description: 'A floating Aran Islands currach with two oarsmen.' },
  { id: 'celtic-bracelets', name: 'Celtic Knot Bracelet Kit', price: 13.99, minAge: 7, maxAge: 99, category: 'crafts', stock: 18, description: 'Make 10 friendship bracelets with real Celtic knot patterns.' },
  { id: 'kells-colouring', name: 'Book of Kells Colouring Book', price: 8.5, minAge: 5, maxAge: 99, category: 'crafts', stock: 35, description: 'Illuminate your own manuscript, gold pencil included.' },
  { id: 'cliffs-snow-globe', name: 'Cliffs of Moher Snow Globe', price: 17.99, minAge: 3, maxAge: 99, category: 'gifts', stock: 22, description: 'Shake it and watch the snow fall over the Atlantic cliffs.' },
  { id: 'wild-atlantic-puzzle', name: 'Wild Atlantic Way 500pc Puzzle', price: 15.99, minAge: 8, maxAge: 99, category: 'games', stock: 14, description: '2,500 km of coastline squeezed into 500 pieces.' },
  { id: 'leprechaun-hunt', name: 'Catch the Leprechaun Board Game', price: 22.0, minAge: 6, maxAge: 99, category: 'games', stock: 11, description: 'Follow the rainbow, dodge the tricks, find the pot of gold.' },
  { id: 'irish-dance-doll', name: 'Irish Dancer Doll with Ghillies', price: 21.5, minAge: 3, maxAge: 10, category: 'dolls', stock: 9, description: 'Comes with a sparkly solo dress and tiny dancing shoes.' },
  { id: 'fairy-fort-set', name: 'Fairy Fort Garden Set', price: 26.0, minAge: 4, maxAge: 10, category: 'outdoor', stock: 4, description: 'A tiny fairy door, stone ring and mushrooms. Never knock it down!' },
  { id: 'reindeer-wellies', name: 'Reindeer Wellies', price: 18.99, minAge: 2, maxAge: 8, category: 'outdoor', stock: 16, description: 'Waterproof, with antlers. Made for puddles and Irish summers alike.' },
];

// Every toy has an illustrated icon in images/toys/<id>.png
export const toys = catalogue.map((toy) => ({ ...toy, image: `images/toys/${toy.id}.png` }));

export const categories = [...new Set(toys.map((t) => t.category))].sort();
