---
name: build-pictures
description: Pictures of what this build made, for a turn asked for from a messaging app (your instructions carry a "Pictures of this build" section and the tool list has mcp__dev__build_picture). Read it after your last successful build and its checks, before you respond. Says which changes get a picture, which get none, how to take one of something far down a page or behind a click, and how to word the caption. Never on a turn without that section.
metadata:
  agents: [builder]
---

# Pictures of this build

The app builder asked for this change from a messaging app on their phone. After your reply they
get up to three pictures of the App preview, each with a one-line caption. A picture is worth
sending only when it shows exactly the thing this build made. A picture of anything else is worse
than no picture, so the rule is **precise or nothing**.

`mcp__dev__build_picture` takes one picture: one screen of the App preview at desktop width, with
the new thing in view. A vision check then judges that still against your `shows` line, and only
`visible` is kept. You never draw on a picture, crop it, or write an image script of your own.

## When there is no picture

Zero pictures is a normal, correct answer. Take none, and do not call the tool, when:

- no build shipped in this turn (an answer, a question back, a failed build);
- the build changed nothing a person can see on a screen: data, a server route, a scheduled job, an
  email, a permission, a bug fix that leaves the page looking the same;
- the new thing only shows in a state you cannot reach with a few clicks (it needs typed input, a
  real payment, another person's account, a file upload).

Say nothing about pictures in your reply either way: never "see the picture below", never "I could
not take a picture".

## When there is one

Take pictures only after your **last** successful build and its checks. A later build throws away
the pictures taken before it.

- **One picture per changed place.** A new button on the Orders page is one picture. A new page is
  one picture. Never two pictures of the same thing, and never a picture of something this build
  did not change.
- **At most three.** When the build changed more than three places, picture the ones the app
  builder asked for most directly.
- **Three minutes for all of them**, counted from your first call. When the tool says the time is
  spent, stop and reply.

For each picture pass:

- `path`: the route the new thing is on.
- `shows`: one line saying what the build made that the picture must show ("an Export button in
  the Orders page header"). When your post-build `screenshot` already asked about this on this
  page, pass that same `expect` line word for word: a first-screen desktop still it already took
  and saw the change on is reused, so the picture costs no second browser run.
- `focus`: the CSS selector of the new thing, taken from the markup you just wrote (a class, id or
  data attribute), never guessed. The browser scrolls it to the middle of the screen, also inside
  a scrolling area, so a thing far down a long page is still in the picture. Leave it out only
  when the new thing sits on the first screen as the page loads.
- `steps`: when the new thing only shows after an action (a popup, a tab, a menu, an expanded row),
  the selectors to click first, in order, at most five: `text=Add order`, `[data-tab="billing"]`.
  `focus` then names the thing inside what the clicks opened.
- `signedOut: true` when the changed page is a public one a visitor sees. Otherwise the picture is
  taken signed in as the preview app user.
- `caption`: see below.

## When the check drops it

`not visible` and `cannot tell` mean the picture is not sent, and **nothing replaces it**: no
picture of the top of the page, no home page, no neighbouring page. Take it once more only when the
tool's answer shows your selector or steps were wrong and you can name them exactly. Otherwise
that change gets no picture, and you reply.

A dropped picture is not a failed build. Do not rebuild, do not change the app to make a picture
pass, and do not mention it.

## The caption

One short line, in the language the app builder writes in, that names the page and the new thing:

- "Orders page: the new Export button"
- "Client details: the notes tab"
- "Home page: the new pricing section"

The words are the app builder's, the ones on their screen. No file names, no code, no selectors,
no route paths, and never "Coach", "agent" or "the builder". No claim the picture does not show
("works on mobile too").
