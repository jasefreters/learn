// Draws the player's avatar (a child) and their pet as one SVG.
// Avatar.svg(look, wearing) — look = skin/height/hair/hairColour/eyes, wearing = slot → item id.

const Avatar = (() => {
  const INK = '#2d2a4a';
  const HEIGHTS = { short: 0.84, medium: 0.93, tall: 1.02 };
  const darker = (hex, by = 0.82) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * by));
    return `rgb(${c.join(',')})`;
  };

  // ---------- Hair ----------

  const FRINGE = 'M44 58 Q40 28 70 27 Q100 28 96 58 Q92 42 70 40 Q48 42 44 58 Z';
  const HAIR = {
    short: { front: `<path d="${FRINGE}"/>` },
    long: { back: '<path d="M41 56 Q38 116 52 120 L88 120 Q102 116 99 56 Q98 28 70 28 Q42 28 41 56 Z"/>', front: `<path d="${FRINGE}"/>` },
    bunches: { front: `<path d="${FRINGE}"/><circle cx="38" cy="66" r="11"/><circle cx="102" cy="66" r="11"/>`, ties: true },
    curly: { front: [[44, 56], [45, 44], [52, 34], [62, 28], [75, 27], [87, 31], [95, 41], [97, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('') },
    bun: { front: `<circle cx="70" cy="25" r="12"/><path d="${FRINGE}"/>` },
    bob: { back: '<path d="M41 56 Q38 92 47 95 L93 95 Q102 92 99 56 Q98 28 70 28 Q42 28 41 56 Z"/>', front: '<path d="M43 56 Q42 28 70 28 Q98 28 97 56 L93 50 Q70 43 47 50 Z"/>' },
  };

  // ---------- Clothes ----------

  const TORSO = 'M49 97 Q70 89 91 97 L94 142 L46 142 Z';
  const DRESS = 'M49 97 Q70 89 91 97 L106 174 L34 174 Z';
  // Swimmers and leotards: a one-piece that stops at the top of the legs.
  const SWIM = 'M53 97 Q70 93 87 97 L93 140 Q81 147 70 142 Q59 147 47 140 Z';
  const pattern = (it, outline) => {
    const clip = `<clipPath id="clip-${it.id}"><path d="${outline}"/></clipPath>`;
    const inClip = (body) => `${clip}<g clip-path="url(#clip-${it.id})">${body}</g>`;
    if (it.swim) return inClip(`<path d="M40 120 Q70 100 100 112 L100 126 Q70 116 40 136 Z" fill="${it.band}"/>`);
    if (it.pattern === 'stripes') return inClip([0, 1, 2, 3, 4].map((i) => `<rect x="30" y="${102 + i * 10}" width="80" height="4" fill="#fff" opacity=".85"/>`).join(''));
    if (it.pattern === 'dots') return inClip([...Array(14)].map((_, i) => `<circle cx="${44 + (i % 5) * 13 + (Math.floor(i / 5) % 2) * 6}" cy="${106 + Math.floor(i / 5) * 18}" r="3" fill="#fff"/>`).join(''));
    if (it.pattern === 'rainbow') return inClip(['#e63946', '#fb8500', '#ffd60a', '#2bb673', '#3a86ff', '#8338ec'].map((c, i) => `<rect x="30" y="${92 + i * 9}" width="80" height="9" fill="${c}"/>`).join(''));
    if (it.pattern === 'hero') return '<polygon points="70,104 74,114 85,114 76,120 80,131 70,124 60,131 64,120 55,114 66,114" fill="#ffd60a" stroke="#2d2a4a" stroke-width="1.5"/>';
    if (it.pattern === 'xmas') return inClip(`<rect x="30" y="128" width="80" height="5" fill="#fff"/>${[38, 50, 90, 102].map((x, i) => `<g stroke="#fff" stroke-width="1.6" stroke-linecap="round"><line x1="${x - 4}" y1="${112 + (i % 2) * 6}" x2="${x + 4}" y2="${112 + (i % 2) * 6}"/><line x1="${x}" y1="${108 + (i % 2) * 6}" x2="${x}" y2="${116 + (i % 2) * 6}"/></g>`).join('')}`)
      + '<polygon points="70,102 60,124 80,124" fill="#2bb673" stroke="#2d2a4a" stroke-width="1.5"/><circle cx="70" cy="101" r="2.6" fill="#ffd60a"/><circle cx="66" cy="117" r="1.6" fill="#ffd60a"/><circle cx="74" cy="112" r="1.6" fill="#fff"/>';
    if (it.pattern === 'stars') return inClip([[48, 104], [62, 112], [84, 102], [92, 120], [54, 128], [76, 130], [68, 100], [86, 138], [46, 140], [64, 142]]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.4 : 2.2}" fill="${i % 4 ? '#fff' : '#ffe066'}"/>`).join(''));
    if (it.pattern === 'sparkle') return inClip([[50, 108], [66, 118], [84, 106], [58, 136], [80, 132], [94, 150], [44, 152], [70, 156], [62, 102], [88, 122]]
      .map(([x, y]) => `<path d="M${x} ${y - 3} L${x + 1} ${y - 1} L${x + 3} ${y} L${x + 1} ${y + 1} L${x} ${y + 3} L${x - 1} ${y + 1} L${x - 3} ${y} L${x - 1} ${y - 1} Z" fill="#fffbe6"/>`).join(''));
    if (it.pattern === 'hoodie') return `<path d="M56 96 Q70 112 84 96" fill="none" stroke="${darker(it.colour, 0.7)}" stroke-width="3"/><line x1="64" y1="104" x2="64" y2="116" stroke="#fff" stroke-width="2"/><line x1="76" y1="104" x2="76" y2="116" stroke="#fff" stroke-width="2"/><rect x="56" y="124" width="28" height="12" rx="4" fill="${darker(it.colour, 0.85)}"/>`;
    return '';
  };

  const bottomSvg = (it) => {
    const c = it.colour;
    const deco = it.pattern === 'dots'
      ? [...Array(8)].map((_, i) => `<circle cx="${(i % 2 ? 79 : 61) + (i % 4 > 1 ? 2 : -2)}" cy="${150 + Math.floor(i / 2) * 9}" r="2" fill="#fff"/>`).join('') : '';
    if (it.style === 'shorts') return `<path d="M46 138 L94 138 L95 162 L72 162 L70 150 L68 162 L45 162 Z" fill="${c}"/>`;
    if (it.style === 'skirt') return `<path d="M48 136 L92 136 L102 166 L38 166 Z" fill="${c}"/><path d="M48 136 L92 136" stroke="${darker(c)}" stroke-width="3"/>`;
    if (it.style === 'tutu') return `<path d="M48 136 L92 136 L108 160 Q100 166 92 160 Q84 168 76 160 Q70 168 64 160 Q56 168 48 160 Q40 166 32 160 Z" fill="${c}" stroke="${darker(c)}" stroke-width="1.5"/>`;
    return `<path d="M46 136 L94 136 L91 188 L74 188 L70 152 L66 188 L49 188 Z" fill="${c}"/>${deco}`;
  };

  // Shop shoes are pictures: each picture is cut into a left and right shoe (img/items/<id>-l/-r.png)
  // and one goes on each foot. [width, height] of one shoe on the avatar, bottoms on the ground.
  const SHOE_SIZE = { gumboots: [25, 44], 'shoes-red': [25, 36], 'sparkle-shoes': [25, 40] };
  const shoeSvg = (it) => {
    if (SHOE_SIZE[it.id]) {
      const [w, h] = SHOE_SIZE[it.id];
      const foot = (cx, side) => `<image href="img/items/${it.id}-${side}.png" x="${cx - w / 2}" y="${201 - h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/>`;
      return foot(58, 'l') + foot(82, 'r');
    }
    const c = it.colour;
    // Ballet shoes: soft slippers with ribbons criss-crossing up the leg.
    if (it.style === 'ballet') {
      const ribbon = (x) => `<path d="M${x - 6} 190 L${x + 6} 180 M${x + 6} 190 L${x - 6} 180" stroke="${c}" stroke-width="2.4" fill="none"/>`;
      return `${ribbon(59)}${ribbon(81)}<ellipse cx="58" cy="193" rx="10" ry="5.5" fill="${c}"/><ellipse cx="82" cy="193" rx="10" ry="5.5" fill="${c}"/>`;
    }
    // Thongs: bare feet on flat soles, with a Y strap.
    if (it.style === 'thongs') {
      const foot = (x) => `<ellipse cx="${x}" cy="196" rx="12" ry="3.5" fill="${c}"/><ellipse cx="${x}" cy="191" rx="8" ry="5" fill="${it.skin || '#f5c9a0'}"/>`
        + `<path d="M${x - 7} 192 L${x} 187 L${x + 7} 192" stroke="#1f6fb2" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      return foot(58) + foot(82);
    }
    if (it.tall) return `<rect x="51" y="172" width="16" height="22" rx="4" fill="${c}"/><rect x="73" y="172" width="16" height="22" rx="4" fill="${c}"/>`;
    const sparkle = it.sparkle ? '<text x="59" y="196" font-size="8">✨</text><text x="77" y="196" font-size="8">✨</text>' : '';
    return `<ellipse cx="58" cy="193" rx="11" ry="6" fill="${c}"/><ellipse cx="82" cy="193" rx="11" ry="6" fill="${c}"/>${sparkle}`;
  };

  const backSvg = (it) => {
    if (it.style === 'wings') {
      const fill = it.id === 'rainbow-wings' ? 'url(#rainbowWing)' : it.colour;
      return `<defs><linearGradient id="rainbowWing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffafcc"/><stop offset=".5" stop-color="#ffe066"/><stop offset="1" stop-color="#9bf6ff"/></linearGradient></defs>
        <ellipse cx="38" cy="104" rx="28" ry="20" fill="${fill}" opacity=".85" stroke="${INK}" stroke-width="1.5"/>
        <ellipse cx="102" cy="104" rx="28" ry="20" fill="${fill}" opacity=".85" stroke="${INK}" stroke-width="1.5"/>
        <ellipse cx="44" cy="128" rx="18" ry="12" fill="${fill}" opacity=".85" stroke="${INK}" stroke-width="1.5"/>
        <ellipse cx="96" cy="128" rx="18" ry="12" fill="${fill}" opacity=".85" stroke="${INK}" stroke-width="1.5"/>`;
    }
    if (it.style === 'cape') return `<path d="M50 96 L90 96 L104 176 Q70 184 36 176 Z" fill="${it.colour}" stroke="${darker(it.colour)}" stroke-width="2"/>`;
    return `<rect x="44" y="100" width="52" height="40" rx="10" fill="${it.colour}" stroke="${darker(it.colour)}" stroke-width="2"/>`;
  };

  // Press-on nails: little coloured ovals on the fingertips of both hands.
  const nailsSvg = (it) => [[40, 140], [100, 140]].map(([hx, hy]) => [-3.4, 0, 3.4].map((dx, i) => {
    const c = it.nails[(i + (hx > 70 ? 2 : 0)) % it.nails.length];
    const shine = it.glitter ? `<circle cx="${hx + dx - 0.4}" cy="${hy + 3.6 - (i === 1) * -0.8}" r=".6" fill="#fff"/>` : '';
    return `<ellipse cx="${hx + dx}" cy="${hy + 4 + (i === 1 ? 1 : 0)}" rx="2.1" ry="2.7" fill="${c}" stroke="${INK}" stroke-width=".7"/>${shine}`;
  }).join('')).join('');

  // ---------- Canva pictures layered on top ----------
  // Each accessory is a cut-out picture (img/items/<id>.png) placed in a box on the avatar.
  // [x, y, width, height, how it lines up in the box]
  const PLACE = {
    hat: [32, 0, 76, 44, 'xMidYMax meet'],        // sits on top of the head
    glasses: [45, 49, 50, 21, 'xMidYMid meet'],   // over the eyes
    hold: [92, 108, 38, 46, 'xMidYMax meet'],     // in the right hand
    back: [12, 80, 116, 76, 'xMidYMid meet'],     // behind the body
    pet: [-12, 156, 50, 48, 'xMidYMax meet'],     // sitting by the feet
    play: [-12, 92, 152, 110, 'xMidYMax meet'],   // standing behind the avatar
    petWear: [0, 146, 26, 18, 'xMidYMax meet'],   // on the pet's head
  };
  const ITEM_PLACE = {
    cap: [33, 12, 74, 40, 'xMidYMax meet'],
    bow: [66, 20, 38, 26, 'xMidYMax meet'],
    'flower-crown': [36, 18, 68, 26, 'xMidYMax meet'],
    // In the hand (it is at 100,140, and is drawn over the thing): the middle, or the bottom of a stick.
    balloon: [80, 30, 40, 116, 'xMidYMax meet'],
    wand: [79, 76, 42, 70, 'xMidYMax meet'],
    teddy: [86, 126, 47, 55, 'xMidYMid meet'],
    'ice-cream': [83, 91, 34, 55, 'xMidYMax meet'],
    'unicorn-plush': [86, 126, 47, 52, 'xMidYMid meet'],
    present: [80, 120, 39, 39, 'xMidYMid meet'],
    snowman: [87, 124, 39, 52, 'xMidYMid meet'],
    'easter-basket': [78, 134, 44, 44, 'xMidYMin meet'],
    'pumpkin-bucket': [78, 134, 44, 44, 'xMidYMin meet'],
    'dolphin-toy': [84, 122, 49, 49, 'xMidYMid meet'],
    'disco-ball': [82, 120, 39, 39, 'xMidYMid meet'],
    microphone: [96, 87, 49, 57, 'xMinYMax meet'],
    'choc-bar': [83, 119, 36, 42, 'xMidYMid meet'],
    'choc-donut': [82, 122, 36, 36, 'xMidYMid meet'],
    'hot-choc': [84, 122, 36, 34, 'xMidYMid meet'],
    'choc-cookie': [83, 123, 34, 34, 'xMidYMid meet'],
    lollipop: [82, 82, 39, 62, 'xMidYMax meet'],
    cupcake: [82, 120, 36, 39, 'xMidYMid meet'],
    sunflower: [78, 73, 44, 73, 'xMidYMax meet'],
    guitar: [74, 98, 54, 54, 'xMidYMid meet'],
    book: [79, 119, 42, 42, 'xMidYMid meet'],
    kite: [96, 50, 48, 96, 'xMinYMax meet'],
    'yo-yo': [84, 136, 34, 39, 'xMidYMin meet'],
    bubbles: [88, 85, 52, 60, 'xMidYMid meet'],
    'trophy-cup': [80, 111, 39, 47, 'xMidYMid meet'],
    cape: [22, 86, 96, 104, 'none'],
    backpack: [82, 94, 40, 46, 'xMidYMid meet'],
    'xmas-tree': [74, 58, 70, 144, 'xMidYMax meet'],
    'unicorn-horn': [36, -6, 68, 52, 'xMidYMax meet'],
    'witch-hat': [28, -6, 84, 50, 'xMidYMax meet'],
    'santa-hat': [32, 0, 78, 44, 'xMidYMax meet'],
    antlers: [22, -8, 96, 56, 'xMidYMax meet'],
    'bunny-ears': [38, -4, 64, 50, 'xMidYMax meet'],
    'rainbow-flowers': [30, 16, 80, 32, 'xMidYMax meet'],
    'candy-cane': [82, 76, 36, 70, 'xMidYMax meet'],
    'rainbow-bouquet': [79, 78, 42, 68, 'xMidYMax meet'],
    'swim-ring': [71, 111, 57, 57, 'xMidYMid meet'],
    'dance-fan': [73, 87, 57, 57, 'xMidYMax meet'],
    // On the head
    'sun-hat': [24, 4, 92, 46, 'xMidYMax meet'],
    hibiscus: [74, 22, 30, 28, 'xMidYMax meet'],
    'butterfly-wings': [0, 70, 140, 90, 'xMidYMid meet'],
    castle: [-12, 70, 152, 132, 'xMidYMax meet'],
    goggles: [43, 46, 54, 24, 'xMidYMid meet'],
  };
  // Headphones are drawn: the band goes over the head and the cups sit on the ears.
  const HEADPHONES = `<path d="M43 60 Q42 24 70 24 Q98 24 97 60" fill="none" stroke="#2d2a4a" stroke-width="7" stroke-linecap="round"/>
    <path d="M43 60 Q42 24 70 24 Q98 24 97 60" fill="none" stroke="#ff70a6" stroke-width="4" stroke-linecap="round"/>
    <rect x="35" y="49" width="13" height="22" rx="6" fill="#ff70a6" stroke="#2d2a4a" stroke-width="2"/>
    <rect x="92" y="49" width="13" height="22" rx="6" fill="#ff70a6" stroke="#2d2a4a" stroke-width="2"/>`;
  // Headband pictures are narrower than the head, so a band in the same colour is drawn
  // from ear to ear underneath, and the picture's own band sits on top of it.
  const HEADBAND = { 'unicorn-horn': '#e0a8f0', antlers: '#d63a2f', 'bunny-ears': '#f4bcd0' };
  const headband = (c) => `<path d="M42 58 Q40 27 70 27 Q100 27 98 58" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <path d="M42 58 Q40 27 70 27 Q100 27 98 58" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
  const picture = (it) => {
    const [x, y, w, h, fit] = ITEM_PLACE[it.id] || PLACE[it.slot];
    return `<image href="img/items/${it.id}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}"/>`;
  };
  // A small shop / wardrobe picture of one item.
  const itemImg = (id) => `<img class="item-img" src="img/items/${id}.png" alt="" loading="lazy">`;
  const hasPicture = (it) => !it.free;

  // ---------- Whole avatar ----------

  // walk: true draws each arm and leg as its own part, so they can swing (see "Walking" in the CSS).
  let walkId = 0;
  // Stickers stuck on her (on the top and the legs) and on her pet: where each one goes.
  const STICK_AT = { me: [[70, 115], [59, 168], [81, 160]], pet: [[16, 189], [0, 178]] };
  const stickersSvg = (list, at) => (list || []).slice(0, at.length).map((s, i) => `<g class="stuck-sticker">
      <circle cx="${at[i][0]}" cy="${at[i][1]}" r="9" fill="#fff" stroke="${INK}" stroke-opacity=".25" stroke-width="1"/>
      <text x="${at[i][0]}" y="${at[i][1] + 4.3}" font-size="12" text-anchor="middle">${s}</text></g>`).join('');

  const svg = (look, wearing, { cls = 'avatar-svg', withPet = true, walk = false, faceOnly = false, faceZoom = 1, stuck = null } = {}) => {
    const L = { ...Rules.DEFAULT_LOOK, ...look };
    const get = (slot) => (wearing && wearing[slot] ? Rules.item(wearing[slot]) : null);
    const top = get('top') || Rules.item('tee-white');
    const bottom = get('bottom') || Rules.item('pants-blue');
    const shoes = get('shoes') || Rules.item('shoes-basic');
    const hat = get('hat');
    const glasses = get('glasses');
    const back = get('back');
    const hold = get('hold');
    const pet = get('pet');
    const petWear = get('petWear');
    const nails = get('nails');
    const play = get('play');
    const hair = HAIR[L.hair] || HAIR.short;
    const skin = L.skin;
    const shade = darker(skin, 0.9);
    const outline = top.dress ? DRESS : top.swim ? SWIM : TORSO;
    const sleeve = top.swim ? skin : top.colour; // a one-piece has bare shoulders

    // Legs: bare legs, then trousers or shorts, then shoes. Walking splits them down the middle into a
    // left and a right leg that swing from the hip. A skirt or dress stays still over the top.
    const skirted = top.dress || ['skirt', 'tutu'].includes(bottom.style);
    // A one-piece covers pants and shorts, but a skirt or tutu goes over it.
    const noBottom = top.dress || (top.swim && !skirted);
    const legParts = `<rect x="53" y="138" width="12" height="54" rx="5" fill="${skin}" stroke="${INK}" stroke-width="2"/>
      <rect x="75" y="138" width="12" height="54" rx="5" fill="${skin}" stroke="${INK}" stroke-width="2"/>
      <g stroke="${INK}" stroke-width="2" stroke-linejoin="round">${skirted && walk ? '' : noBottom ? '' : bottomSvg(bottom)}${shoeSvg(shoes.style === 'thongs' ? { ...shoes, skin } : shoes)}</g>`;
    let legs = legParts;
    if (walk) {
      walkId += 1;
      const w = `walk${walkId}`;
      legs = `<defs><clipPath id="${w}l"><rect x="-20" y="120" width="90" height="100"/></clipPath><clipPath id="${w}r"><rect x="70" y="120" width="90" height="100"/></clipPath></defs>
      <g class="leg leg-l"><g clip-path="url(#${w}l)">${legParts}</g></g>
      <g class="leg leg-r"><g clip-path="url(#${w}r)">${legParts}</g></g>
      ${skirted && !top.dress ? `<g stroke="${INK}" stroke-width="2" stroke-linejoin="round">${bottomSvg(bottom)}</g>` : ''}`;
    }

    const figure = `
      ${back ? picture(back) : ''}
      <g fill="${L.hairColour}" stroke="${INK}" stroke-width="2" stroke-linejoin="round">${hair.back || ''}</g>
      ${legs}
      <g class="arm arm-l"><line x1="51" y1="101" x2="40" y2="140" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
      <line x1="51" y1="101" x2="40" y2="140" stroke="${skin}" stroke-width="9" stroke-linecap="round"/></g>
      <g class="arm arm-r"><line x1="89" y1="101" x2="100" y2="140" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
      <line x1="89" y1="101" x2="100" y2="140" stroke="${skin}" stroke-width="9" stroke-linecap="round"/></g>
      <path d="${outline}" fill="${top.colour}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      ${pattern(top, outline)}
      ${back && back.style === 'backpack' ? `<g stroke="${darker(back.colour, 0.7)}" stroke-width="4" stroke-linecap="round"><line x1="57" y1="95" x2="59" y2="128"/><line x1="83" y1="95" x2="81" y2="128"/></g>` : ''}
      <g class="arm arm-l"><line x1="51" y1="101" x2="46" y2="118" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
      <line x1="51" y1="101" x2="46" y2="118" stroke="${sleeve}" stroke-width="12" stroke-linecap="round"/></g>
      <g class="arm arm-r"><line x1="89" y1="101" x2="94" y2="118" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
      <line x1="89" y1="101" x2="94" y2="118" stroke="${sleeve}" stroke-width="12" stroke-linecap="round"/></g>
      ${nails && nails.nails && !walk ? nailsSvg(nails) : ''}
      <rect x="64" y="80" width="12" height="12" fill="${shade}" stroke="${INK}" stroke-width="2"/>
      <circle cx="44" cy="61" r="5.5" fill="${shade}" stroke="${INK}" stroke-width="2"/><circle cx="96" cy="61" r="5.5" fill="${shade}" stroke="${INK}" stroke-width="2"/>
      <circle cx="70" cy="58" r="26" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>
      <ellipse cx="61" cy="59" rx="4.2" ry="5" fill="${L.eyes}"/><ellipse cx="79" cy="59" rx="4.2" ry="5" fill="${L.eyes}"/>
      <circle cx="62.5" cy="57" r="1.6" fill="#fff"/><circle cx="80.5" cy="57" r="1.6" fill="#fff"/>
      <circle cx="55" cy="68" r="4.5" fill="#ff8fa3" opacity=".5"/><circle cx="85" cy="68" r="4.5" fill="#ff8fa3" opacity=".5"/>
      <path d="M62 69 Q70 77 78 69" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <g fill="${L.hairColour}" stroke="${INK}" stroke-width="2" stroke-linejoin="round">${hair.front}</g>
      ${hair.ties ? '<circle cx="46" cy="60" r="3" fill="#ff5d8f"/><circle cx="94" cy="60" r="3" fill="#ff5d8f"/>' : ''}
      ${glasses ? picture(glasses) : ''}
      ${hat && HEADBAND[hat.id] ? headband(HEADBAND[hat.id]) : ''}
      ${hat && hat.id === 'headphones' ? HEADPHONES : hat ? picture(hat) : ''}
      ${stuck && !walk ? stickersSvg(stuck.me, STICK_AT.me) : ''}
      ${hold ? `${picture(hold)}<g class="arm arm-r"><circle cx="100" cy="140" r="6" fill="${skin}" stroke="${INK}" stroke-width="2"/></g>` : ''}`;

    const scale = HEIGHTS[L.height] || 1;
    const petSvg = withPet && pet ? `${picture(pet)}${petWear ? picture(petWear) : ''}${stuck ? stickersSvg(stuck.pet, STICK_AT.pet) : ''}` : '';
    // faceOnly: a square around the head (it's drawn at 70,58 and the body is scaled from the feet),
    // so a round face button shows the face in the middle whatever the avatar's height.
    const headY = 200 - 142 * scale;
    const box = (96 * scale) / faceZoom;
    const view = faceOnly ? `${70 - box / 2} ${headY - box / 2 - 2 * scale} ${box} ${box}` : '-12 0 152 205';
    return `<svg viewBox="${view}" class="${cls}" aria-hidden="true">
      ${play ? picture(play) : ''}
      <ellipse cx="70" cy="198" rx="34" ry="5" fill="#2d2a4a" opacity=".12"/>
      <g transform="translate(70 200) scale(${scale}) translate(-70 -200)">${figure}</g>${petSvg}</svg>`;
  };

  // The current player's avatar.
  const of = (p, opts) => svg(p.look, p.wearing, { stuck: p.stuck, ...opts });

  return { svg, of, itemImg, hasPicture };
})();
