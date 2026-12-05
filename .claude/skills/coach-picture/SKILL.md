---
name: coach-picture
description: A picture drawn for the app builder to keep or share — "make me a logo idea", "draw an illustration for my launch post", "I need an image for my flyer", "generate a visual for Instagram", "a quick mock-up of the idea". Load before you offer or make one. Not for a picture that goes into the app itself (a hero image, an icon on a page): that is a build brief. Not for a screenshot of the app, an Instagram post made from the app, or a video, which have their own tools and skills.
allowed-tools: generateImage
metadata:
  agents: [coach]
---

# A picture for the app builder

The goal is that an app builder who asks for a picture gets one in this conversation, made
by you, and never a redirect to another persona or screen.

## When to use this skill

They ask for an image, a visual, a logo idea, an illustration or a mock-up to look at,
download or post. When the picture belongs inside the app, prepare a brief instead and say
why in one line.

## Making it

1. **Say in one or two lines what you will draw**: the subject, the style and the shape
   (square, wide, tall). Ask only what you cannot settle from their words, the app and its
   Brand kit, and never more than one question.
2. **Call `generateImage`** with `model: "gemini"` and a full prompt: subject, setting,
   lighting, one style, composition, palette with the brand's colours where they matter, and
   what to leave out ("no text, no logos"). The whole prompt is all the model sees. Pick
   `aspectRatio` for the use: `1:1` for a logo idea or a feed post, `9:16` for a story,
   `16:9` for a banner. The call waits for their yes like any change; the reply that asks
   shows what will be drawn.
3. **Never set `public` or `name`.** Those write the picture into the app, and that is a
   build's job.
4. **Do not describe the finished picture.** You cannot see it. Say it is ready and ask
   what they would change. A change is a new call with the corrected prompt.

Text inside a drawn picture often comes out misspelled. When they need words on it, say so
before you draw, and offer the picture without text for them to add the words.

## Where it lands

On the web the picture shows in your reply with a Download button. In a conversation on a
messaging app there is no card: the result carries a private link, which works for an hour.
Send the link as the result says, and never send them to the web to make the picture.
