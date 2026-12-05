---
name: screenshot-deterrent
description: Discouraging screenshots, printing and saving of pictures an app shows before they are paid for or released — photo proofs, school and family portrait galleries, client galleries, artwork previews. Covers <PhotoShield> from ~stencil/ui/photo/shield (covers the pictures on a screenshot or print shortcut and while the window is out of focus, keeps them out of a printed page, blocks right-click, drag-out and long-press save, an optional part-blur mode on phones, and a callback per attempt) plus the pieces built around it — an on/off setting, a terms popup, an attempt log. Load whenever the app builder asks for "screenshot protection", "stop people screenshotting my photos", "block screenshots", "disable right-click", "protect my gallery", an attempt log or a SnapShield-style feature, and before answering whether Stencil can do it. It is a deterrent, NEVER a block — no web page can stop a screenshot — and it sits on top of the server watermark (the `watermark` skill), never in place of it. Never hand-roll key listeners, blur overlays or a right-click blocker for this.
metadata:
  agents: [chat, builder]
---

# Screenshot deterrent

`<PhotoShield>` from `~stencil/ui/photo/shield` wraps a gallery, or one picture, and makes
casual capturing awkward. It runs in the browser only, calls no server and stores nothing.

## What to tell the app builder — every time

Asked "can you stop people screenshotting my photos?", the honest answer is: **no web page
can block a screenshot, but the app can discourage it and record the attempts it sees.**
Say it in those terms before building, and again in the build summary.

- It **covers** the pictures when a screenshot or print shortcut is pressed and while the
  window or tab is not in focus, keeps them out of a printed page, and blocks right-click,
  drag-out and long-press save.
- It **cannot** see or stop the operating system's own screenshot: a phone's hardware
  buttons are invisible to a page, a desktop shortcut is often kept by the system before
  the page hears it, and a second camera always wins. Browser extensions and developer
  tools get past it too.
- So the real protection is the **server watermark**: the browser must only ever receive
  marked previews. The deterrent is the second layer.

Never write "blocks screenshots", "screenshot-proof", "cannot be copied" or "protected
from saving" — not in a chat reply, a build summary, a settings label, a terms popup or any
copy app users or their customers read. Write "discourages", "deters", "covers the pictures
when a capture is attempted", "records attempts". When the app builder dictates blocking
wording for their own screen, tell them once that it promises something the app cannot do,
and offer the honest line.

## Watermark first, deterrent second

Load the `watermark` skill and make sure every picture inside a `<PhotoShield>` is a
server-watermarked preview, with the clean original behind a route that checks
entitlement. If the gallery serves clean originals, fix that first: a shield over an
unmarked file protects nothing, because the file is one network-tab click away. Never use
the shield as the reason to skip the watermark, and never draw a watermark in the browser.

## Using it

```tsx
import { PhotoShield } from "~stencil/ui/photo/shield";
import { StoredPhoto } from "~stencil/ui/photo/stored";

<PhotoShield active={gallery.deterrentOn} partBlur={gallery.partBlurOn} onAttempt={reportAttempt}>
  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
    {photos.map((photo) => (
      <StoredPhoto key={photo.id} src={`/api/previews/${photo.id}`} alt={photo.alt} width={photo.width} height={photo.height} className="h-auto w-full" />
    ))}
  </div>
</PhotoShield>
```

It renders one `<div>` (it takes every `<div>` prop) around its children, with the same
markup on the server and in the browser, so it needs no `<ClientOnly>` and shifts nothing.

| Prop | Default | What it does |
|---|---|---|
| `active` | `true` | `false` keeps the wrapper and switches every behaviour off. Drive it from the setting below; never mount and unmount the wrapper to switch it. |
| `cover` | `"blur"` | `"blackout"` covers with solid black instead. |
| `coverOnFocusLoss` | `true` | Covers while the window or tab is not in focus. Turn it off when viewers are expected to work beside the gallery (an order form in another window). |
| `coverMs` | `3000` | The least time the cover stays after a shortcut or a print. After it, the cover lifts on the viewer's next pointer move or key press in the page. |
| `partBlur` | `false` | Phone mode, below. |
| `onAttempt` | — | Called once per attempt with `{ kind, at }`. |
| `labels` | English | `{ covered, switchPart }`. Pass `useString(...)` values so the copy lives in `strings.json`. |

- **Wrap the pictures, not the page.** Headings, filters and the order form stay outside,
  or they are covered too.
- **A lightbox needs its own shield.** A dialog or sheet renders outside the gallery's
  box, so wrap the enlarged picture in a second `<PhotoShield>` inside the dialog. A shield
  rendered from inside another one follows it and reports nothing itself, so give
  `onAttempt` to the outer one only.
- **Never around a screen where pictures are dragged on purpose** (the photographer's own
  sorting or upload screen): the shield cancels every drag inside it.
- **Several shields side by side each report**, so wrap the gallery once, or give
  `onAttempt` to one of them.
- A form field in or beside the gallery is no way round it: the shortcuts cover wherever
  focus is. Only text-selection keys in a field (arrows, Home, End) are left alone.

### Phone mode (`partBlur`) — off unless asked for

On touch screens it keeps alternate bands of the pictures blurred and shows a "Show the
other part" button that swaps them, so one screenshot never holds a whole picture. It
makes every picture harder to look at on the device most buyers use, so it is **opt-in**:
never switch it on by default, and say what it costs when the app builder asks for it. It
does nothing on a device with a mouse.

## The pieces built around it

Build only the ones the app builder asked for.

### 1. A switch

The deterrent is a setting, never hard-coded on. Store it where the gallery's other
settings live — one row for the business when the app builder owns every gallery, a column
on the gallery (or the photographer's settings) when galleries belong to app users — as
checkboxes: `deterrentOn`, and `partBlurOn` only if phone mode was asked for. The
gallery's loader returns them and the page passes them to `active` and `partBlur`. Label
the switches honestly ("Discourage screenshots", "Blur part of each picture on phones").

### 2. A terms popup (optional)

A `<Dialog>` shown before the gallery's pictures load, with the owner's own short terms
(pictures are for viewing and ordering, capture attempts may be recorded) and one "I
agree" button. Keep the text in the gallery's settings, not in code. Record the agreement
with the gallery's pass or the viewer's row, so it is asked once per viewer, and return
the preview addresses from the loader only after it. If attempts are logged, this popup
(or a line on the gallery) says so.

### 3. An attempt log (optional)

`onAttempt` only tells the page. To keep a record, the app stores it in its own data:

- An entity such as `capture_attempts`: `gallery_id`, `kind`, `happened_at`, and the
  viewer (their id, or the email the gallery pass holds). Its access rule lets the
  gallery's owner read and nobody create; the route writes with `system(env)`.
- A resource route the callback posts to. It takes **only** the gallery id and the kind:
  the time is the server's clock and the viewer comes from the session or the gallery
  pass, never from the request. It parses `kind` with `z.enum(["screenshot", "print"])`
  and first calls `limitVisitor(env, request, { name: "capture-attempt", max: 20, windowSeconds: 600 })`
  from `~stencil/form-guard` (the `form-protection` skill), so nobody can flood the log.

```tsx
const fetcher = useFetcher();
const reportAttempt = (attempt: PhotoShieldAttempt) => {
  if (attempt.kind === "focus") return;
  fetcher.submit({ galleryId, kind: attempt.kind }, { method: "post", action: "/api/capture-attempts" });
};
```

- **Log `screenshot` and `print` only.** `focus` fires on every tab switch and every
  notification; logging it fills the record with false alarms. Count it only when the app
  builder asks, and then show it apart from the other two.
- **Show it to whoever owns the gallery**: a count on the gallery's row and a dated list
  on its detail page, for the app builder, or for the app user whose gallery it is. Call
  them "capture attempts", and say on that screen that a shortcut pressed is not proof a
  picture was taken, and that a phone screenshot leaves no trace.
- Other tools: the app builder can route attempts to an outside tool by `emit()`ing an
  event from that route (the `events` skill). The table stays the record.

## Out of reach

Say so plainly when asked; never fake one of these.

- True blocking (DRM video, a black screen in the screenshot).
- Detecting a phone's screenshot or screen recording.
- Naming who took a screenshot with certainty, or locking out repeat offenders
  automatically. An app builder may ask for a manual "revoke access" on a gallery pass;
  that is an ordinary feature, built on the log above.
