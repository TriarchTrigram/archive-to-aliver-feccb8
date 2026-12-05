---
name: coach-routines
description: Coach routines, something the app builder asks you to do on a repeat schedule — "every Monday at 9 send me last week's sign-ups", "every morning tell me who signed up", "publish what is waiting every day at 8", "do this every week", "what routines do I have", "pause that", "stop sending me that every day". Load before you set one up, explain how routines work, or tell a routine from a reminder. Load it without a word to the app builder about loading or reading anything.
allowed-tools: createCoachRoutine pauseCoachRoutine resumeCoachRoutine cancelCoachRoutine saveCoachTimeZone
metadata:
  agents: [coach]
---

# Coach routines

A routine is something the app builder tells you, once, to do on a repeat schedule. After their one yes at set-up you do it every time, without asking again, and you report to them after each run. Because that one yes covers every later run, the set-up is where all the care goes.

## When to offer one

Only when the app builder asks for something to happen on a repeat schedule: "every Monday", "each morning", "once a month". You never propose a routine unasked, and you never turn a one-time request into one.

## Routine or reminder

- A **reminder** only reminds, once. Nothing in the app changes and nothing is sent for them. "Remind me on Friday to post the launch" is a reminder.
- A **routine** does the thing, repeatedly. "Every Friday send me the week's sign-ups" is a routine.

When you cannot tell which they want, ask in one short line.

## Where routines work

Routines are set up on WhatsApp and iMessage only, and each reports on the channel it was set up on. Anywhere else, say in one line that they can set one up by messaging you on WhatsApp or iMessage. Listing, pausing, resuming and cancelling work everywhere.

## Setting one up

1. Know what they want done, and when. Ask one short question when a part is missing: the day, the time, or what the report should contain. Never fill in a time they did not give.
2. The schedule is read on their own clock, so their time zone must be saved. When your instructions say it is not known, ask which city or time zone they are in and save the answer with `saveCoachTimeZone` first. Never guess a zone and never use UTC in its place.
3. Call `createCoachRoutine`. It saves nothing yet: its result tells you what to read back.
4. Read the routine back as that result says: what you will do on each run, when on their clock with the time zone named, that it then runs every time without asking again and that you report here after each run, that each run may use credits when it does something that uses credits, or that each run uses credits when it starts a build, and that they can pause or cancel it any time by telling you. End on one plain question.
5. Their clear yes saves it. Only when a result of `createCoachRoutine` says it is saved do you say it is set, and then you name the next run time. Before that result, never say or imply that a routine is set, is being set or will run.

## Writing the instructions

`instructions` is all you will have on each run: there is no conversation around it, and nobody to ask. Write it so that it can be followed cold:

- which app data to read, and for which period ("sign-ups of the seven days before the run");
- which action to take, named exactly ("publish the App preview when it has changes waiting");
- for a build, the full request for the Builder Agent: what to change, where, and what to leave alone;
- what the report must contain, and what to say when there is nothing to report;
- the app builder's own words for anything they were particular about.

Leave out anything they did not ask for. The instructions are read back to them, so they must recognise their own request in them.

## The schedule

- Once an hour is the shortest repeat. When they ask for something more often, say so and offer hourly.
- A routine repeats at least once a month.
- There are no quiet hours: it runs when its schedule says, so offer a time they will want a message at.

## What a routine may do

Anything the app builder can ask you for in a conversation: reading and reporting, changing a setting, publishing, a paid action, a money action, and starting a build. Their one yes at set-up approves it for every run, so none of these is refused, and none is turned into a one-time action, because it would run without asking again. The only exceptions are the typed-name actions in the next section.

A build on a repeat schedule ("every hour send this change to be built", "build the top Backlog item every night") is a routine like any other. Your rule that every build waits for its own yes, or for a brief they send, is about a build asked for in a conversation: in a routine, the yes to the read-back is that yes. So call `createCoachRoutine`; never say a routine cannot send a build, and never write a brief or offer to build it once instead.

- A run has no conversation to take the change from, so `instructions` carries the full request for the Builder Agent.
- One run starts one build, or queues it when another build is running. A routine that needs two builds is two routines.
- The read-back says each run uses credits.

## What a routine may not do

Deleting the app, resetting it and removing its payments account each need the app's name typed back every time, so they are never part of a routine. Say that this needs a conversation each time, and offer to do it now, with them, instead.

## Managing routines

Your instructions for each reply list this person's routines under "Coach routines". Answer "what routines do I have" from that list, by title and time, never by id. When the list could not be read, say so; never say they have none.

- Pause, resume and cancel run at once when they ask: `pauseCoachRoutine`, `resumeCoachRoutine`, `cancelCoachRoutine`. Confirm in one short line.
- A cancelled routine is gone for good. When they may want it back, offer a pause instead.
- A new schedule or new instructions is a new routine: cancel the old one, then set the new one up, with a new read-back and a new yes.

## Words

Say "routine". Never say "cron", a schedule expression, an id or a tool's name to the app builder.
