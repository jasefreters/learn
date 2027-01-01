// Keeps a copy of the site on the device, so it opens and plays without the internet.
// Pages: the newest copy from the internet when it answers quickly, otherwise the saved copy.
// Code, styles and pictures: the saved copy (their ?v= changes with each release, see bump-version.sh).
// Progress made offline waits on the device and is sent when the internet is back (js/game.js).
// Only this site's own files are kept: the server, the AI voice and the school font are left alone.

// bump-version.sh rewrites the next two lines.
const VERSION = '20270101021644';
const FILES = ["admin.html","area.html","check.html","index.html","lesson.html","me.html","pet.html","play.html","read.html","real.html","shop.html","stickers.html","team.html","trace.html","manifest.webmanifest","css/styles.css?v=20270101021644","js/avatar.js?v=20270101021644","js/checkup.js?v=20270101021644","js/config.js?v=20270101021644","js/draw.js?v=20270101021644","js/fun.js?v=20270101021644","js/game.js?v=20270101021644","js/hints.js?v=20270101021644","js/lessons.js?v=20270101021644","js/listen-worker.js?v=20270101021644","js/listen.js?v=20270101021644","js/places.js?v=20270101021644","js/readings.js?v=20270101021644","js/rules.js?v=20270101021644","js/skills-s1.js?v=20270101021644","js/skills.js?v=20270101021644","js/sound.js?v=20270101021644","js/stories.js?v=20270101021644","js/strokes.js?v=20270101021644","js/voice-worker.js?v=20270101021644","js/voice.js?v=20270101021644","js/words.js?v=20270101021644","img/items/antlers.png","img/items/backpack.png","img/items/ballet-shoes.png","img/items/balloon.png","img/items/book.png","img/items/bow.png","img/items/bubbles.png","img/items/bunny-ears.png","img/items/butterfly-wings.png","img/items/candy-cane.png","img/items/cap.png","img/items/cape.png","img/items/carousel.png","img/items/castle.png","img/items/choc-bar.png","img/items/choc-cookie.png","img/items/choc-donut.png","img/items/crown.png","img/items/cupcake.png","img/items/dance-fan.png","img/items/disco-ball.png","img/items/dolphin-toy.png","img/items/dress-blue.png","img/items/dress-green.png","img/items/dress-party.png","img/items/dress-purple.png","img/items/easter-basket.png","img/items/flower-crown.png","img/items/galaxy-top.png","img/items/glasses.png","img/items/goggles.png","img/items/gold-dress.png","img/items/grad-hat.png","img/items/guitar.png","img/items/gumboots-l.png","img/items/gumboots-r.png","img/items/gumboots.png","img/items/headphones.png","img/items/hero-suit.png","img/items/hibiscus.png","img/items/hoodie.png","img/items/hot-choc.png","img/items/ice-cream.png","img/items/jeans.png","img/items/kite.png","img/items/leggings.png","img/items/leotard.png","img/items/lollipop.png","img/items/microphone.png","img/items/monkey-bars.png","img/items/nails-blue.png","img/items/nails-choc.png","img/items/nails-glitter.png","img/items/nails-gold.png","img/items/nails-mermaid.png","img/items/nails-mint.png","img/items/nails-pink.png","img/items/nails-purple.png","img/items/nails-rainbow.png","img/items/nails-red.png","img/items/pet-bow.png","img/items/pet-bunny.png","img/items/pet-cat.png","img/items/pet-chick.png","img/items/pet-crown.png","img/items/pet-dino.png","img/items/pet-dog.png","img/items/pet-dragon.png","img/items/pet-flower.png","img/items/pet-hamster.png","img/items/pet-hat.png","img/items/pet-hedgehog.png","img/items/pet-kangaroo.png","img/items/pet-owl.png","img/items/pet-peacock.png","img/items/pet-penguin.png","img/items/pet-santa.png","img/items/pet-turtle.png","img/items/pet-unicorn.png","img/items/present.png","img/items/pumpkin-bucket.png","img/items/rainbow-bouquet.png","img/items/rainbow-flowers.png","img/items/rainbow-top.png","img/items/rainbow-wings.png","img/items/santa-hat.png","img/items/shoes-red-l.png","img/items/shoes-red-r.png","img/items/shoes-red.png","img/items/shorts-pink.png","img/items/shorts.png","img/items/skirt-blue.png","img/items/skirt.png","img/items/snowman.png","img/items/sparkle-shoes-l.png","img/items/sparkle-shoes-r.png","img/items/sparkle-shoes.png","img/items/stripes.png","img/items/sun-hat.png","img/items/sunflower.png","img/items/sunnies.png","img/items/swim-ring.png","img/items/swimmers.png","img/items/teddy.png","img/items/tee-blue.png","img/items/tee-green.png","img/items/tee-orange.png","img/items/tee-pink.png","img/items/tee-purple.png","img/items/tee-red.png","img/items/tee-yellow.png","img/items/tent.png","img/items/thongs.png","img/items/top-hat.png","img/items/trophy-cup.png","img/items/tutu.png","img/items/unicorn-horn.png","img/items/unicorn-plush.png","img/items/wand.png","img/items/wings.png","img/items/witch-hat.png","img/items/xmas-jumper.png","img/items/xmas-tree.png","img/items/yo-yo.png","img/places/flat-shapes.png","img/places/graphs-guessing.png","img/places/heavy-time.png","img/places/how-many.png","img/places/letters-sounds.png","img/places/long-short.png","img/places/patterns-sharing.png","img/places/put-together.png","img/places/solid-shapes.png","img/places/story-library.png","img/places/writing.png","img/ui/apple-touch-icon.png","img/ui/gift.png","img/ui/icon-192.png","img/ui/icon-512.png","img/ui/lock.png","img/ui/map.jpg","img/ui/shop.png","img/ui/speaker.png","img/ui/star-jar.png","img/ui/star.png","img/ui/trophy.png","img/ui/wardrobe.png"];

const CACHE = `learn-site-${VERSION}`;
const WAIT_MS = 4000; // how long a page waits for the internet before using the saved copy

self.addEventListener('install', (e) => {
  // One file failing (a slow picture) mustn't stop the rest being saved.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('learn-site-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const fromInternet = (req, cache) => fetch(req).then((res) => {
  if (res.ok && res.type === 'basic') cache.put(req, res.clone());
  return res;
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    if (req.mode === 'navigate') {
      const saved = () => cache.match(req, { ignoreSearch: true });
      const net = fromInternet(req, cache);
      const slow = new Promise((ok) => setTimeout(ok, WAIT_MS));
      const first = await Promise.race([net.catch(() => null), slow.then(() => null)]);
      if (first) return first;
      return (await saved()) || net;
    }
    return (await cache.match(req)) || fromInternet(req, cache);
  }));
});
