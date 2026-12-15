/* Group Hug website settings. Change these, nothing else needs touching. */
window.GH_SITE = {
  site: "https://grouphug.social",

  // The Group Hug server: example walls run on the real player here.
  server: "https://group-hug.grouphug.workers.dev",

  // The live demo wall that resets every day.
  // joinUrl: the guest page people scan to post (https://.../e/CODE)
  // screenUrl: a screen of that event (https://.../play/KEY), shown live on the page
  // Leave them empty and the page shows the real player with sample posts instead, and a placeholder where the QR code goes.
  liveDemo: {
    joinUrl: "",
    screenUrl: "",
  },

  // The enquiry form sends through Web3Forms (the same service as the Screensmith and Eyebyte sites).
  // Paste the access key made for grouphugsocial@gmail.com between the quotes.
  // Empty: the form still works, by opening the visitor's email app with the enquiry written out.
  formKey: "",

  contact: {
    phone: "0402 738 260",
    phoneLink: "+61402738260",
    email: "grouphugsocial@gmail.com",
    facebook: "https://www.facebook.com/profile.php?id=61597638144886",
  },

  // Example walls: real Group Hug designs, running live on the player with sample posts.
  // Each one opens /play/?demo=1 with the design's settings. shot is the still used before it loads.
  examples: [
    { name: "Classic mosaic", note: "Award nights and galas", shot: "classic", w: 1920, h: 1080,
      s: { theme: "ink", layout: "mosaic", heroes: 1, rows: 0, cols: 0, tile: "square", hero: "2x2", heroPos: "middle", transition: "pop", easing: "spring", motion: 45, captions: 2 } },
    { name: "Cover flow", note: "Product launches", shot: "coverflow", w: 1920, h: 1080,
      s: { theme: "keynote", layout: "coverflow", spin: "step", reflect: true, tilt: 8, count: 0, tile: "square", capPos: "overlay", captions: 2, speed: 1100 } },
    { name: "Orbit", note: "Club nights and concerts", shot: "orbit", w: 1920, h: 1080,
      s: { theme: "clubhex", layout: "orbit", rings: 2, tilt: 25, turn: "cw", flow: 35, tile: "square", radius: 120, captions: 1, capPos: "overlay" } },
    { name: "Fishbowl", note: "Festivals", shot: "fishbowl", w: 1920, h: 1080,
      s: { theme: "glassnight", layout: "fishbowl", lens: 55, panDir: "wander", flow: 35, rows: 0, tile: "square", radius: 18, captions: 1, capPos: "overlay", gap: 16 } },
    { name: "Sunflower", note: "Weddings and celebrations", shot: "sunflower", w: 1920, h: 1080,
      s: { theme: "pastel", layout: "spiral", count: 0, bloom: "in", turn: "cw", flow: 30, tile: "square", radius: 40, captions: 0 } },
    { name: "Warp speed", note: "New Year's Eve", shot: "warp", w: 1920, h: 1080,
      s: { theme: "nye", layout: "warp", flowDir: "fwd", flow: 45, count: 0, tile: "square", captions: 0, radius: 10 } },
    { name: "Conveyor", note: "Conferences and expos", shot: "conveyor", w: 1920, h: 1080,
      s: { theme: "stage", layout: "marquee", rows: 2, cols: 0, tile: "square", shape: "lock", flow: 45, captions: 3, capPos: "overlay", gap: 12 } },
    { name: "Polaroid party", note: "Staff parties", shot: "polaroid", w: 1920, h: 1080,
      s: { theme: "paper", layout: "polaroid", rows: 2, cols: 0, tile: "square", transition: "drop", easing: "spring" } },
    { name: "Wild collage", note: "Brand activations", shot: "collage", w: 1920, h: 1080,
      s: { theme: "poster", layout: "collage", variety: "wild", shuffle: 40, rows: 0, cols: 0, tile: "square", gap: 12, radius: 0, capPos: "band", speed: 1200 } },
    { name: "Ribbons", note: "Esports and gaming nights", shot: "ribbons", w: 1920, h: 1080,
      s: { theme: "festival", layout: "slant", slant: -14, flowDir: "alt", rows: 4, flow: 45, tile: "square", captions: 1, capPos: "overlay", gap: 14 } },
    { name: "LED strip", note: "Ultra-wide LED, 3840 by 1080", shot: "strip", w: 3840, h: 1080,
      s: { theme: "festival", layout: "marquee", rows: 1, cols: 0, tile: "square", shape: "lock", flow: 50, captions: 2, capPos: "overlay", margin: 2, gap: 14 } },
    { name: "Portrait feed", note: "Portrait totems", shot: "portrait", w: 1080, h: 1920,
      s: { theme: "seaside", layout: "waterfall", rows: 0, cols: 2, flow: 30, captions: 2, capPos: "below" } },
  ],
};
