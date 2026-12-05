---
name: responsive-pages
description: >
  Keep a page responsive while it does heavy work. Use when building 3D or WebGL
  (three.js, react-three-fiber, a `.glb` model), a game or a canvas animation, a
  heavy library on a landing or home page, or large images and textures. Also use
  to diagnose any report that a page "freezes", "is laggy", "hangs", "stops
  responding" or "takes forever to open", and any Errors entry or Needs you card
  that says "Page stopped responding".
metadata:
  agents: [chat, builder]
---

# Responsive pages

A page has one main thread. It draws the screen, answers taps and runs the app's
JavaScript, one job at a time. While one job runs for seconds — parsing a big
script, building a 3D scene, decoding large textures — the page is frozen: nothing
scrolls and no tap lands. A phone takes several times longer than the desktop
browser the app is checked in, so half a second there is a frozen page on a phone.

A page that freezes is not a page that crashes. A tab that reloads by itself or
goes white with no error is out of memory: use the `phone-memory-budget` skill.

## Building: keep heavy work out of the page's first seconds

- **Load a heavy library only where it is used.** Import three.js,
  react-three-fiber, a game or physics engine, or any other large library with a
  dynamic `import()` (`React.lazy` for a component) inside the component that
  needs it. Never import it at the top of a route file or of anything the home
  route imports: that puts it in the first script every visitor has to download
  and parse before the page answers.
- **Show a still image first.** A home or landing page opens with a poster: an
  `<img>` of the scene or the game's first screen. Mount the 3D scene or the game
  after the first paint, or when the visitor taps the poster. Prefer the tap for a
  game, and for a scene below the first screen.
- **Never build a big scene in one frame.** Load models and textures one after
  another and add them to the scene as each arrives, yielding between steps
  (`await` a `requestAnimationFrame` or a short `setTimeout`). Move parsing,
  generation and other pure computation into a Web Worker. A game loop does one
  frame's work per frame: no level generation, asset decoding or large loops
  inside it.
- **Size images and textures for a phone.** About 1024 px on the long side or
  less, compressed (WebP or JPEG; a `.glb` with compressed textures). Do not load
  several multi-megabyte textures at once: load what the first view needs, then
  the rest.
- **Stop what is not on screen.** Pause the render or game loop when the canvas
  scrolls out of view or the tab is hidden, and dispose of the scene when the
  component unmounts.

## Diagnosing: read the entry before changing code

A "Page stopped responding" entry means the main thread of the Published app was
blocked for more than 3 seconds while an app user had the page open. Its stack is
a detail object. Read it first:

- `path`: the page that froze. Start there, not on the page the report describes.
- `stalledMs`: how long the page was frozen. `ended: false` means it was still
  frozen after 10 seconds when the report was sent.
- `lastTapped`: the last control tapped before the freeze. `null` on a fresh page
  means the freeze is in what the page does as it opens; a control means the
  freeze is in what that tap starts.
- `keyboardOpen` and `standalone`: whether the app user was typing, and whether
  the app was installed on the home screen.

Then find the heavy work on that path: a large library imported at the top of the
route, a 3D scene or a game built on mount, big textures or images, or a long
synchronous loop over a large list. Fix it with the rules above. Say plainly to
the app builder which page froze, for how long, and what was running.

A report of "freezes" or "laggy" with no such entry is still worth the same check
on the page named: entries come only from the Published app, at most one a minute
per open page.
