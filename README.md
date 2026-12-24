# Feats of Strength

The Beer Chop Championship. A Festivus arcade tournament for 2 to 12 friends in different places. Your phone is the chopping hand. The beer is imaginary: strike only air.

- `feats/host/` runs the show. `feats/player/` is a fighter's phone. `feats/arena/` is the television. `feats/lab/` tests motion sensors.
- Host: open the arena, share the code, wait for gold lamps, hold the red button.
- No television needed: every phone shows the arena, silently, between chops.
- Television: tap **Cast to TV** on the host desk, then type the four letters the TV shows. Or open the arena link on a laptop and cast the tab.

## How it works
- Plain JavaScript modules, no build step. Firebase, PeerJS and the QR generator are bundled once in `vendor/lib.js` (`npm run vendor`).
- `src/game.js` tournament logic. `src/motion.js` chop detection and scoring. `src/net.js` all Firebase calls. `src/arena.js`, `player.js`, `host.js` the screens. `src/gfx.js` drawing and lettering, `src/dojo.js` the chop scene, `src/sound.js` generated sound. `src/tv.js` casting through Duck Dash's shared receiver.
- There is no countdown and no start button. A fighter raises an arm (or puts a thumb down), holds it until the phone cues them, then chops when ready. Each phone scores its own chop, so network delay cannot change a score.
- `database.rules.json` must be published in the Firebase console. `src/config.js` holds the public web config.

## The pictures
- Everything in `img/` was rendered for this game with Blender from the scripts in `art/`. `art/cast.py` lists the twelve fighters: original characters built on Seinfeld types, not likenesses of its actors. Their titles and entrance lines are `ROSTER` in `src/game.js`, in the same order.
- To rebuild: install `bpy`, point `MH` at MakeHuman's `makehuman/data` folder, run `art/render.py` for each picture (`fighter 0 guard`, `portrait 0`, `props full`, `bg`) and `art/logo.py`, then `art/pack.py`.
- The fighters are shaped from the MakeHuman base mesh (CC0). Hair, clothes, props and room are original. Fonts are Anton and Barlow Condensed (SIL Open Font License, texts in `fonts/`).

## Tests
- `npm test`: scoring and tournaments of every size.
- `node test/rules.test.mjs`: the security rules, against the database emulator on port 9000.
- `node test/e2e.mjs 6`: a whole tournament across eight browser windows, same emulator.
