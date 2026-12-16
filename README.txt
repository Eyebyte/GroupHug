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
                 The wall: 25 photos, 7 video posts, six text posts, a QR code to
                 grouphug.social, and four Group Hug widgets drawn exactly like
                 the real ones: This or that (Pineapple on Pizza?), a poll
                 (Best DJ), a clock with the visitor's own time, and a
                 fundraiser. The votes and the amount raised are made up again
                 on every visit. YOU is you.jpg. It's all listed under "wall"
                 in assets\js\config.js (photos, messages, widgets and their
                 colours); the photos are in assets\img\wall. To add one, save
                 a square image there (600 x 600 is plenty) and add its name to
                 the list. Nothing is ever on screen twice at once: a space gets
                 a post that isn't showing anywhere else (or in the logo's
                 shapes) the moment it slides into view. To keep that true on
                 every screen, wide screens get fewer, bigger rows (the wall
                 never has more spaces than there are posts). Two text or widget
                 posts never sit side by side, and the rows behind the logo show
                 photos while it opens. More photos means more variety.
                 The order is new every time you're back at the top (while the
                 logo is closed and the wall can't be seen).
  2. Try it live The live demo: a big QR code to post and vote from a phone, and
                 the visitor's own wall, full width. Every visitor has a wall of
                 their own (see liveDemo below).
  3. Why         Four big ideas, each with a video space: the crowd is the show,
                 ease of use, AI moderation and analysis, powerful features.
  4. Features    The six that win the job as big cards: the crowd plays
                 along, AI on every post, 74+ widgets, any look any screen,
                 the run sheet, and scales with the room. Then "And twelve
                 more." as a tick list, each with one short line. Both lists
                 are in index.html: a big card has an icon, a colour and a
                 longer line; a tick has a title and one short line, so
                 swapping one means writing it the other way. A card lights
                 up in its colour only when someone points at it; nothing
                 moves on its own.
  5. Examples    The 12 screens of the "Web Demos" event in the Group Hug admin,
                 playing live from the server with their own posts and widgets
                 (in preview mode, so visitors don't count as the screen). Change
                 a design in the admin and the website follows. Keep the event
                 (it can stay a draft); deleting it would empty the examples.
                 The stills in assets\img\product are the list's thumbnails.
                 While a screen loads, the Group Hug logo shows on black. The
                 portrait screen stands tall in the middle. A see-through design
                 (like Polaroid party) sits on its "bg" colour from config.js.
                 The intro names the kinds of events they suit (esports yes,
                 traditional sport no). The widget count is always shown as
                 74+ with a note that more are on the way.
  6. Contact     Enquiry form (name, email, phone optional, message), plus
                 phone, email and Facebook. The phone number and email are not
                 in the page as text, so bots that harvest contact details
                 can't read them. They show when a person points at them or
                 taps them, the characters squeezing into place; then the link
                 calls or emails as normal (on a phone: first tap shows it,
                 second tap calls or emails). Same on the privacy page. "Plan your wall" rises in, and its
                 full stop is YOU's red post, landing last with the soft glow.
  Footer         "Room for everyone" starts crowded and makes room, then the
                 same red post lands as its full stop.
  Privacy statement: privacy.html, opens in a new tab from the footer.


THE ONE FILE TO EDIT: assets\js\config.js
  formKey             The Web3Forms access key for the enquiry form. See
                      "CONNECT THE ENQUIRY FORM" below.
  liveDemo.code       The live demo event's code (Fun Fest 2027: HDG5CP). Its
                      guest page fills the QR code and the "Post from this
                      device" button ("Post from this phone" on a phone, where
                      the QR code is hidden).
  liveDemo.screen     The key of that event's screen (from its /play/KEY link).
                      The Try it live wall plays it.
  liveDemo.reset/tz   When the server wipes the demo: 06:00, Australia/Sydney.
                      Must match the server (Client README, 0.9.7).
                      How it works: each visitor's browser gets a private
                      "lane". The QR code and the button carry it to their
                      phone, and the wall plays it, so they see the crew's
                      photos plus only their own posts. Their newest post holds
                      the big spot until they post again. Words they send are
                      private too; poll votes are shared counts. At 6am the
                      server wipes every visitor's posts and the page starts a
                      new lane (and a new QR code) by itself.
                      Leave code empty and the site shows the player with
                      sample posts and says "The live demo wall opens soon".
  examples            The 12 design examples (name, the line under it, the
                      screenshot, size and design settings). Add, remove or
                      reorder freely. Each one opens the real player at
                      /play/?demo=1 with those settings.
  contact             Phone and email (scrambled, see below), Facebook.
  server              Where the player lives. Change it when the app moves.

The example walls embed the player from the server in a frame. They work today
(the player allows framing). If you ever add X-Frame-Options or a
frame-ancestors rule to the player, allow grouphug.social or the examples will
go blank.

CHANGING THE PHONE NUMBER OR EMAIL
  They're scrambled in config.js (contact > secret) so bots can't read them.
  [ ] 1. Double-click index.html to open the site from your PC.
  [ ] 2. Press F12 and click Console.
  [ ] 3. Type  ghScramble("new@email.com")  and press Enter (for the phone,
         type it as it should look on the page, e.g. "0400 000 000").
  [ ] 4. Paste what it gives you between the quotes in config.js. phoneLink is
         the number to dial: scramble it with +61 and no spaces.


CONNECT THE ENQUIRY FORM (about 2 minutes)
  Same service as the Screensmith and Eyebyte sites: Web3Forms.
  [ ] 1. Go to web3forms.com. Type the Group Hug Gmail address in the box and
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
  app with the enquiry written out, addressed to the Group Hug Gmail address.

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
  assets\js\reveal.js         The phone number and email that bots can't read
  assets\js\qrcode.js         QR codes (MIT licence)
  assets\fonts                Gabarito (SIL Open Font Licence, OFL.txt)
  assets\brand                Logos
  assets\img\product          Player screenshots
  assets\video                Your videos go here
