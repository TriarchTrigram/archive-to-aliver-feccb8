---
name: search-visibility
description: Getting a Published app found by search engines — "make it findable", "SEO", "get it on Google", "add a sitemap", "robots.txt", "canonical tag", "structured data", "list my products / blog posts in search". Load before writing a sitemap, a robots file, canonical tags or site-wide structured data, and whenever an app has public pages per record (a product, a post, a listing).
metadata:
  agents: [builder]
---

# Search visibility

Stencil already serves these for every Published app. **Never write your own**: an app's own copy replaces the platform's whole, goes stale, and costs a build for every new page.

- **`/sitemap.xml`** lists every fixed public page, worked out from `app/routes.ts` at each publish. A new public page appears in it by itself. Search engines are told about the pages at every publish.
- **`/robots.txt`** allows search, names the sitemap and carries the platform's content rules.
- **A canonical tag** on every page, and **site structured data** on the home page.

So never add a `sitemap.xml` or `robots.txt` route or file, and never keep a hand-written list of the app's pages. A page still gets its own `meta` title and description, and a record page may add structured data for its record (a `Product`, an `Article`).

## Pages per record

A page whose address carries a record (`/parts/:id`, `/blog/:slug`) is not in `app/routes.ts` as a fixed address, so the platform cannot list it. The app lists them in one resource route, and the platform adds them to its sitemap and to what it tells search engines:

```ts
// app/routes/sitemap-pages.ts — registered as route("sitemap-pages.json", "routes/sitemap-pages.ts"), above the catch-all
import type { Route } from "./+types/sitemap-pages";

export async function loader({ context }: Route.LoaderArgs) {
  const db = createDb(context.cloudflare.env);
  const rows = await db.select({ slug: posts.slug }).from(posts).where(eq(posts.published, true));
  return Response.json(rows.map((r) => `/blog/${r.slug}`));
}
```

- **The answer is a JSON array of paths**, each starting with `/`: `["/parts/a1", "/parts/b2"]`. No full URLs, no objects, no fixed pages (they are listed already).
- **Only pages a signed-out visitor can open.** Filter to published or public records, exactly as the page's own loader does. The platform does not check each address.
- **The route itself is public**: no sign-in check, and it returns paths only, never record data.
- **Path characters are letters, digits, `-`, `_` and `~`.** A path with anything else (a space, a dot, an encoded character) is left out, so build record addresses from a slug or an id.
- **One query, one answer.** Select only the column the path needs; the platform lists up to 50,000 addresses.

An app that already has its own `sitemap.xml` route keeps working, but its list replaces the platform's. When you touch such an app's public pages, move its record pages to `sitemap-pages.json` and remove the app's own sitemap and robots routes, so new pages list themselves.
