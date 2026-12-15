GROUP HUG WEBSITE, VERSION 2
grouphug.social
15 December 2026

A static site: plain HTML, CSS and JavaScript, no build step. Upload the whole
folder to any web host (Cloudflare Pages, Netlify, cPanel) and point
grouphug.social at it. The old site in www\website is untouched.

To look at it on this PC, double-click index.html, or for the full experience
run a local server in this folder (the live walls load better that way):
    python -m http.server 8080      then open http://localhost:8080


WHAT'S ON THE PAGE
  1. Hero        Starts as just the logo, "Room for everyone." and a scroll
                 cue. Scroll and the middle of the logo opens onto a live wall
                 as the black fades away. The five white shapes open into posts
                 and fly past, and the red one opens into your post ("You") and
                 drops straight into the space kept for it in the middle row,
                 the one row that stands still while the others glide. It lands
                 with the soft glow, and the page carries on scrolling the
                 moment it's in place (the hero is exactly as long as the move).
                 The shapes are drawn from assets\brand\mark-reverse.svg.
                 Timing: the T_ numbers near the top of the hero code in
                 assets\js\site.js. Length: .hero height in site.css.
  2. Try it live The live demo wall: QR code to post, and the wall itself.
  3. Why         Four big ideas, each with a video space: the crowd is the show,
                 ease of use, AI moderation and analysis, powerful features.
  4. Features    18 features as a wall of square tiles. One lights up in its
                 colour every couple of seconds, like a new post landing.
  5. Events      Use cases in two moving rows, six cards, "the applications go
                 on and on". Esports yes, traditional sport no.
  6. Examples    The real Group Hug player, live from the server, in 12 designs.
  7. Numbers     74+ widgets (and growing), 40 designs, 24 layouts, 16 AI
                 checks, 11 templates, 0 apps to download. The widget count is
                 always shown with a "+" and a note that more are on the way.
  8. Contact     Enquiry form (name, email, phone optional, message), plus
                 phone, email and Facebook. Headline filled with the wall.
  Privacy statement: privacy.html, opens in a new tab from the footer.


THE ONE FILE TO EDIT: assets\js\config.js
  formKey             The Web3Forms access key for the enquiry form. See
                      "CONNECT THE ENQUIRY FORM" below.
  liveDemo.joinUrl    The guest join link of the live demo event that resets
                      daily, e.g. https://group-hug.grouphug.workers.dev/e/DEMO
                      Fills the QR code and the "Post from this device" button.
                      While it's empty the site says "The live demo wall opens
                      soon" (on your PC it says where to put the link).
  liveDemo.screenUrl  A player link for that event's screen. When it's set, the
                      Try it live screen shows the real live wall (badge: Live
                      now) and "Live demo wall" tops the Examples list. While
                      it's empty, both show the player with sample posts.
  examples            The 12 design examples (name, the line under it, the
                      screenshot, size and design settings). Add, remove or
                      reorder freely. Each one opens the real player at
                      /play/?demo=1 with those settings.
  contact             Phone, email, Facebook.
  server              Where the player lives. Change it when the app moves.

The example walls embed the player from the server in a frame. They work today
(the player allows framing). If you ever add X-Frame-Options or a
frame-ancestors rule to the player, allow grouphug.social or the examples will
go blank.


CONNECT THE ENQUIRY FORM (about 2 minutes)
  Same service as the Screensmith and Eyebyte sites: Web3Forms.
  [ ] 1. Go to web3forms.com. Type grouphugsocial@gmail.com in the box and
         press "Create Access Key". Use this address, not the Screensmith or
         Eyebyte one: the key decides which inbox gets the enquiries.
  [ ] 2. The key arrives in that inbox (check spam). It looks like
         1a2b3c4d-1234-5678-9abc-def012345678
  [ ] 3. Open assets\js\config.js and paste it between the quotes:
            formKey: "your-key-here",
         Save. (Or send the key to Claude and it goes in for you.)
  [ ] 4. Upload the site, then send yourself a test enquiry from the live site.
         First time, check spam and mark it "Not spam".
  Until the key is in, the form still works: Send opens the visitor's email
  app with the enquiry written out, addressed to grouphugsocial@gmail.com.

  Each enquiry email has: a reference (GH-ddmmyy-ABC), name, email (just press
  Reply), phone, their message, when they sent it (Sydney time), time on the
  site, where they came from (Google, Facebook, an ad campaign) and phone or
  computer plus browser. Free plan: 250 enquiries a month.


VIDEOS
  See VIDEOS.txt. Drop MP4s into assets\video with the names listed and they
  appear by themselves. No code to change.


IMAGES
  assets\img\product   Real screenshots of the player (demo mode, sample posts).
                       Used as the example thumbnails and use-case pictures.
                       Replace any of them with a real event photo of the same
                       name (16:9, about 1600 px wide; portrait.jpg is 9:16).
  assets\img\og-image.png  The picture shown when the site is shared (1200x630).


THINGS TO DO BEFORE IT GOES LIVE
  - Connect the enquiry form (above).
  - Put the live demo's join link (and screen link) in config.js.
  - Remove the metadata feature from the app. The privacy statement says
    metadata is stripped from every photo and video. Today the app still reads
    it (including GPS) in shared\convert.js, copies it into both squares, shows
    it to moderators as "Original file and metadata", and puts a Metadata
    folder in Download everything. All four need to go.
  - Read privacy.html end to end and get it checked. It's written from how the
    app works today, but it isn't legal advice. It has no business name or ABN:
    add them under "Who we are" if you have them.
  - Privacy says "We don't sell personal information or use it for
    advertising". Keep it only if that's your promise.
  - Retention: the app can't delete events automatically yet. The statement
    says you delete each event once it's handed to the organiser, so that has
    to be your practice (or change the wording to a set number of days).
  - Add the videos.


MOTION AND ACCESS
  - Phones and computers set to reduce motion get a still hero (the logo, the
    line and the two main buttons, no fly-through),
    no moving rows, no lighting tiles, and videos with play buttons instead of
    autoplay.
  - Everything works by keyboard; headings, links and buttons have proper
    labels.
  - Nothing here sets a cookie or tracks visitors.


FILES
  index.html, privacy.html
  assets\css\site.css         All the styles
  assets\js\config.js         Your settings
  assets\js\site.js           The wall, the fly-through, videos, examples
  assets\js\form.js           The enquiry form
  assets\js\qrcode.js         QR codes (MIT licence)
  assets\fonts                Gabarito (SIL Open Font Licence, OFL.txt)
  assets\brand                Logos
  assets\img\product          Player screenshots
  assets\video                Your videos go here
