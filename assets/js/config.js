/* Group Hug website settings. Change these, nothing else needs touching. */
window.GH_SITE = {
  site: "https://grouphug.social",

  // The wall at the top of the page. Square images in assets\img\wall (600 x 600 is plenty).
  // photos: the guests' posts. The first five are the ones the white shapes of the logo turn into.
  // messages: the text posts, each with the name of who posted it.
  // you: the red post that lands in its place.
  // qr: where the QR code on the wall goes.
  // To add a photo: put the square image in assets\img\wall and add its file name to the list.
  wall: {
    photos: [
      "friends-sunset.jpg", "friends-sunny.jpg", "couple-blue-sky.jpg", "mates-selfie.jpg", "red-hat.jpg",
      "red-glasses.jpg", "besties-laughing.jpg", "sunlit-stage.jpg", "headband-selfie.jpg", "sunglasses-selfie.jpg",
      "bar-laughs.jpg", "gala-party.jpg", "night-hug.jpg", "night-dance.jpg", "corporate-wow.jpg",
      "corporate-amazed.jpg", "rave-crowd.jpg", "night-cheers.jpg", "stage-dance.jpg", "smoke-silhouettes.jpg",
      "backlit-pair.jpg", "esports-crowd.jpg", "black-and-white.jpg", "peace-selfie.jpg", "confetti-selfie.jpg",
    ],
    // video posts: square clips in assets\video\wall, each with a still of the same name (.jpg) that shows
    // for the moment before the clip starts. They play on a loop. Keep them light: 480 x 480, no sound, about 8 seconds.
    videos: ["stage-pyramid.mp4", "stage-house.mp4", "stage-lasers.mp4", "stage-red-dome.mp4", "stage-eye.mp4", "stage-red-beams.mp4", "stage-temple.mp4"],
    messages: [
      { text: "Best night ever!", name: "Jordan" },
      { text: "AMAZING!!!", name: "Kai" },
      { text: "Love you all", name: "Jamie" },
      { text: "Happy 30th, Jimmy!", name: "Bruce" },
      { text: "Cheers to ten years", name: "Leo" },
      { text: "What a performance!", name: "Johno" },
    ],
    // Group Hug widgets, drawn the way the wall draws them. bg: the post's colour (the text turns dark or
    // light to suit). The results are made up again every time the page loads (and each time you're back
    // at the top): votes is how many votes; the fundraiser picks one of its goals and shows 70 to 80% raised.
    widgets: [
      { type: "thisorthat", question: "Pineapple on Pizza?", a: "Yes", b: "No", votes: 173, bg: "#FFFFFF" },
      { type: "poll", question: "Best DJ", options: ["Vinyl Richie", "Void Protocol", "Sorenza", "Sienna Cruz", "Kaelen"], votes: 215, bg: "#A98BFF" },
      { type: "clock", bg: "#5CC2E6" },   // the visitor's own time, ticking
      { type: "fundraiser", label: "Raised for the Children's Hospital", goals: [20000, 30000, 40000], raised: [0.7, 0.8], currency: "$", bg: "#161617" },
    ],
    you: "you.jpg",
    qr: "https://grouphug.social/",
  },

  // The Group Hug server: example walls run on the real player here.
  server: "https://group-hug.grouphug.workers.dev",

  // The live demo: Fun Fest 2027, a real event on the Group Hug server. Every visitor gets a wall of their own (the
  // event's crew photos plus their own posts), and the server wipes visitors' posts at 6am Sydney time every day.
  // code: the event's code (its guest page is SERVER/e/CODE). screen: the key of the screen that plays on the page
  // (from SERVER/play/KEY). reset and tz must match the server's demo setting (see the Client README, 0.9.7).
  // Leave code empty and the page shows the real player with sample posts instead.
  liveDemo: {
    code: "HDG5CP",
    screen: "b4J-5DoulJcz",
    reset: "06:00",
    tz: "Australia/Sydney",
  },

  // The enquiry form sends through Web3Forms (the same service as the Screensmith and Eyebyte sites).
  // Paste the access key made for the Group Hug Gmail address between the quotes.
  // Empty: the form still works, by opening the visitor's email app with the enquiry written out.
  formKey: "e6902da4-120a-4f61-8d90-b5cf4b01c385",

  // The email and phone are scrambled, so bots that harvest contact details can't read them. The site
  // unscrambles each one only when a person points at it or taps it. To change one: open index.html from
  // your PC, press F12, and in the Console type ghScramble("new@email.com") (or the phone number, as it
  // should look on the page). Paste what it gives you between the quotes. phoneLink is the number
  // to dial, with +61 and no spaces.
  contact: {
    secret: {
      email: "NR0AGFAOGhVTChUMExUvCQhPOwNBDk8L",
      phone: "YltfXwBRXEoAV0BV",
      phoneLink: "eVleWRBUWEEYV0BV",
    },
    facebook: "https://www.facebook.com/profile.php?id=61597638144886",
  },

  // Example walls: screens of the "Web Demos" event in the Group Hug admin, playing live from the server
  // in preview mode (their own design, posts and widgets; visitors aren't counted as the screen).
  // key: the screen's player key (the end of its /play/ link). shot: the still in assets\img\product shown in the
  // list (the Group Hug logo shows on black while a screen loads). bg: for a see-through design, the colour it
  // sits on. To change a design, change the screen in the admin: the website follows it.
  examples: [
    { name: "Classic mosaic", note: "Award nights and galas", key: "9c1ksBAs18Zi", shot: "classic", w: 1920, h: 1080 },
    { name: "Ribbons", note: "Esports and gaming nights", key: "gWKslrXuDKls", shot: "ribbons", w: 1920, h: 1080 },
    { name: "Orbit", note: "Club nights and concerts", key: "c3PsHO7kR4K4", shot: "orbit", w: 1920, h: 1080 },
    { name: "Fishbowl", note: "Festivals", key: "DuCmtOtqPxvC", shot: "fishbowl", w: 1920, h: 1080 },
    { name: "Portrait feed", note: "Portrait totems", key: "nbTezjPU5xbq", shot: "portrait", w: 1080, h: 1920 },
    { name: "Sunflower", note: "Weddings and celebrations", key: "fNRN3xgFAedn", shot: "sunflower", w: 1920, h: 1080 },
    { name: "Hexagons", note: "Tech and corporate events", key: "chp5UiEJSE6b", shot: "hexagons", w: 1920, h: 1080 },
    { name: "Warp speed", note: "New Year's Eve", key: "HnnYXep1VNhD", shot: "warp", w: 1920, h: 1080 },
    { name: "Conveyor", note: "Conferences and expos", key: "M2vMM8p3Qf71", shot: "conveyor", w: 1920, h: 1080 },
    { name: "Polaroid party", note: "Staff parties", key: "hGst477Jfpvi", shot: "polaroid", w: 1920, h: 1080, bg: "#FFFFFF" },
    { name: "Wild collage", note: "Brand activations", key: "MP831J6R-g3Z", shot: "collage", w: 1920, h: 1080 },
    { name: "Timeline", note: "Reunions and anniversaries", key: "s8c1lJX3l9a1", shot: "timeline", w: 1920, h: 1080 },
    { name: "LED strip", note: "Ultra-wide LED, 3840 by 1080", key: "_nOkectSJ6xd", shot: "strip", w: 3840, h: 1080 },
    { name: "Story totem", note: "Birthdays and parties", key: "BW62GRPSq3hr", shot: "story-totem", w: 1920, h: 1080 },
    { name: "Cover flow", note: "Product launches", key: "Z2ZueYbV56QF", shot: "coverflow", w: 1920, h: 1080 },
  ],
};
