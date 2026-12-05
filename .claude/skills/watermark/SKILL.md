---
name: watermark
description: Watermarking images server-side — stamping a logo or text mark onto pictures before they are delivered, for watermarked previews, photo proofs, and protected galleries. Uses the `watermark` option of createImage(env).transform from ~stencil/image, naming the mark by its storage key (Cloudflare Images binding, keyless, server-side). Load whenever the brief asks for a watermark, a logo on photos, protected proofs, or stopping visitors from saving the clean picture, and whenever a paid product (a personalised kit, a printable, a document, a photo set) is shown to the buyer before they pay. NEVER fake a watermark with a client-side overlay (canvas, positioned element, CSS) — that leaves the clean file one network-tab click away.
metadata:
  agents: [chat, builder]
---

# Watermark

Pass `watermark` to `createImage(env).transform(source, params)` from `~stencil/image` to
composite a mark onto a picture at request time, proxied through the Stencil backend
(Cloudflare Images binding). The returned bytes are **already marked** — the clean source
never leaves the server. No API keys. **Server-side only** — loaders, actions, or
scheduled handlers, never the browser.

## Never fake a watermark client-side

A canvas overlay, a positioned element, or CSS on top of an `<img>` is decoration, not
protection: the unmarked original is still the response body, one network-tab click
away. If the point of the mark is that visitors can't get the clean picture, it must be
this server-side path. (The same goes for Sharp, jimp, and other native image libraries
— they can't run on Cloudflare Workers at all; see the `image-transform` skill.)

## API

```ts
import { createImage } from "~stencil/image";

const marked = await createImage(env).transform(photoBytes, {
  width: 1600,                 // any plain transform param works in the same pass
  watermark: {
    key: settings.logoKey,     // required: storage key of the mark, not its bytes
    position: "bottom-right",  // 9-way anchor; default "center"
    opacity: 0.5,              // 0–1; default 1
    scale: 0.2,                // mark width as a fraction of the delivered width
    margin: 24,                // px inset from the anchored edges
  },
});
```

- `watermark.key` (required) — the storage key of the mark, in this app's own storage
  (the same keys `createStorage()` uses). The mark is uploaded once and named on every
  transform; `transform` reads it from storage and sends it with the picture. Use the
  builder's own logo — never a hardcoded Stencil asset. `assets/logo.png`, the icon the
  builder uploaded under More → Settings → General → Icon, is a valid key. A transparent PNG
  composites cleanly.

  A mark that doesn't exist yet — a text mark you render, say — is stored first, then
  named like any other:

  ```ts
  await storage.put("watermark/logo.png", markBytes, { httpMetadata: { contentType: "image/png" } });
  // …later, on every photo:
  watermark: { key: "watermark/logo.png", position: "bottom-right" }
  ```

  A key with no object behind it fails the transform with a 404 naming the key.
- `position` — `center` (default), `top-left`, `top`, `top-right`, `left`, `right`,
  `bottom-left`, `bottom`, `bottom-right`.
- `opacity` — `0`–`1`. `0.4`–`0.6` reads as a watermark without hiding the picture.
- `scale` — mark width as a fraction `(0–1]` of the delivered width, so the mark holds
  its size on any photo. Defaults to `0.25`; `0.15`–`0.3` suits a corner mark.
- `repeat: true` — tile the mark across the whole picture (the hardest to crop out);
  `position` and `margin` are ignored.
- `margin` — pixel inset from the anchored edges. Default `0` (flush); use `16`–`32`.

Everything else is a plain transform: the source, the resize/re-encode params
(`width` / `height` / `fit` / `rotate` / `format` / `quality`), and the returned
`body` + `contentType` (pass `body` straight to `createStorage().put(key, body)`) all
behave as documented in the `image-transform` skill.

## The pattern: mark once at upload, serve only the marked copy

Store the original and the watermarked rendition as **separate R2 objects**, and make
the marked key the only one public routes ever serve. Don't watermark on every view —
that re-runs the transform per request; and never serve the original and "hide" it with
UI.

```ts
// In the upload action — original stays private, preview is what the gallery serves.
import { createImage } from "~stencil/image";

const preview = await createImage(env).transform(file, {
  width: 1600,
  watermark: {
    key: settings.watermarkLogoKey, // builder's mark, uploaded once
    position: "bottom-right",
    opacity: 0.5,
    scale: 0.2,
    margin: 24,
  },
});
await storage.put(`photos/private/${id}`, file, { httpMetadata: { contentType: file.type } });
await storage.put(`photos/preview/${id}`, preview.body, { httpMetadata: { contentType: preview.contentType } });
```

The clean original (`photos/private/…`) must only ever be read by routes that check the
visitor is entitled to it — after purchase, say — per the `storage` skill's serving
section. If any public route serves the private key, the watermark protects nothing.

## Previewing a paid product before the sale

Whenever a page shows a buyer the thing they are about to pay for — a personalised kit,
a printable, a document, a set of photos — the unpaid browser receives **only preview
images made on the server**: small, with the mark burned in. It never receives the
full-size pages under a "Preview" layer, a blur, a CSS filter or a canvas: whatever the
browser was sent, the buyer can keep without paying. Two sets of keys, two routes:

1. **Make the previews once, when the product is made** (the upload, or the action that
   generates it), and store them beside the originals. A small `width` (600–800) plus a
   `repeat: true` mark is what makes a preview not worth keeping. `fromPdf` adds no mark,
   so a PDF page is rasterised first and then passed through `transform`.

   **Put the mark in the app's own storage before the first preview**, under a key the app
   wrote itself (`watermark/mark.png`), and name that key on every transform. A key with no
   object behind it fails the transform with a 404, and the buyer then sees no previews at
   all — so name only a key this app has stored. Anything the app did not write is not a
   guarantee: the app icon, a logo the app builder may never have uploaded, a settings
   column nobody has filled in. Store the app builder's logo under that key, or render a
   text mark and store that, in the same turn that builds the preview step.

   ```ts
   const image = createImage(env);
   const markKey = "watermark/mark.png"; // stored by this app, in the same turn
   const pdf = await (await storage.get(order.pdfKey))!.arrayBuffer();
   let pageCount = 1;
   for (let page = 1; page <= pageCount; page++) {
     const raster = await image.fromPdf(pdf, { page, width: 800 });
     pageCount = raster.pageCount ?? 1;
     const preview = await image.transform(await new Response(raster.body).arrayBuffer(), {
       width: 800,
       watermark: { key: markKey, repeat: true, opacity: 0.4 },
     });
     await storage.put(`orders/${order.id}/preview/${page}`, preview.body, {
       httpMetadata: { contentType: preview.contentType },
     });
   }
   ```

   **Each failure keeps its own reason.** The two steps fail for unrelated causes:
   `fromPdf` throws what the renderer said (a password-protected or corrupt file says so),
   and `transform` throws its own — a mark the app never stored, a refused resize. Log the
   error with `failed` from `~stencil/errors` so the app builder's error list carries it,
   and tell the buyer the file could not be read **only** when the renderer refused the
   PDF: one catch that answers "we couldn't read the file" whatever went wrong sends them
   to re-save a file that was never the problem, and hides a broken preview step from the
   app builder. The product and its originals are stored either way, and the previews can
   be made again from them, so a run that fails part-way never costs the buyer their order.

2. **The preview route** serves only `…/preview/…` keys, with `serveR2Object`. It is the
   only address the unpaid page's `<img>` tags point at.
3. **The full-size route** looks the order up by the id in its own path, asks the
   platform whether it is paid, and answers **403** until it is; then it serves the
   original key with `serveR2Object`. Use the check that matches how the product is sold:
   `isReferencePaid` or `hasPurchased` from `~stencil/payments/server` (the `payments`
   skill, §10), or `hasPurchased` from `~stencil/payments/selling` (the `selling` skill).
   Never decide from a query param, a flag the browser sends, or the success page opening.

   ```ts
   // app/routes/api.orders.$id.pages.$page.tsx — the paid pages
   const order = await db.from("orders").get(params.id);
   if (!(await isReferencePaid(context, order.id))) throw new Response("Not paid", { status: 403 });
   return serveR2Object(createStorage(env), `orders/${order.id}/full/${params.page}`, request);
   ```

The catch-all `/api/files/*` route must refuse the full-size prefix, or it hands out the
originals by key. The unpaid page's loader returns preview addresses and nothing else
about the paid content: no full-size keys, and no page data to draw the pages from.

**Pages the app draws only as HTML** (a kit rendered from the buyer's answers) cannot be
turned into an image: there is no HTML-to-image renderer, and a headless browser does
not run on Workers. Do not send them all and cover them. Before payment, the loader
returns only the sample the app builder agreed to show (the cover, or the first page)
and the remaining pages by title only; their content is loaded by a route that runs the
same server check. Say in the build summary that the rest unlocks on payment.

## Discouraging screenshots of the marked previews

A watermark is the protection; discouraging screenshots, printing and right-click saving
of the marked previews is a second layer on top of it, never a replacement. That layer is
`<PhotoShield>` from `~stencil/ui/photo/shield`: load the `screenshot-deterrent` skill
before building it or answering whether Stencil can "block screenshots" (it cannot; it
deters).
