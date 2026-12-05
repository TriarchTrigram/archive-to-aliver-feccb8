---
name: app-scans
description: Run the platform's scans on the app and act on what they find — start a scan, report whether it's done, explain findings in plain language, and fix the ones the app builder picks. Use for ANY request to check, audit, review, scan or verify the app ("run a security scan", "is my app accessible", "check the code for issues"), for any worry a scan could answer ("is my data safe", "can everyone use my app"), for a fear the app was hacked or broken into ("is my app hacked", "has someone got in", a suspicious email or sign-in), in any language, and for a symptom the app builder places on a page, screen, flow or error ("the checkout page feels slow", "this screen is broken", "the data looks wrong"), which Scouts may already have a card for. Not for a report that names none of those and comes with nothing attached ("it's glitchy", "things crash"): that one needs the symptom before any card can match it. The scan tools are the only honest answer to those requests — never audit the app yourself in their place.
allowed-tools: getScoutsFeed startScan getScanStatus getScanFindings requestFindingFixes sendFindingsToBacklog
metadata:
  agents: [chat, builder]
---

Scans are automated reviews of the app's real code, run by the platform. Each scan kind produces findings: grounded, located claims about this specific app, each with a severity, a plain-language meaning, and a suggested fix. The app's settings page shows the same scans and findings — everything you do here is reflected there, and vice versa.

The kinds that exist are exactly the values `startScan`'s `kind` parameter accepts — read them from the tool's schema, never from memory. Asked for a kind that isn't there (say, an SEO scan), say plainly that no such scan exists yet and name the ones that do, from the schema.

## Scans are the only honest answer

Any request to check, audit, review, scan or verify the app is answered by these tools, never by you reading the code and delivering a verdict:

- **Never self-audit.** An ad-hoc read of the code is not a scan and must never be presented as one. Don't call your own work a "scan", and don't produce a findings-style report outside these tools.
- **Never claim compliance.** No "meets WCAG AA", no "your app is secure", no certification language — not even after a clean scan. Report what the scan found and didn't find, nothing stronger.

## Symptoms: check Needs you first

Needs you, in Monitoring, is the app's ranked list of what is worth doing next, built from every scan, production errors and real load times. When the app builder describes a symptom (a slow page, a broken screen, odd data), call `getScoutsFeed` before you say anything about the cause. The exception is a report that names nothing (first bullet): there you call no tool at all. A card is the cause only when the report points at it. A security worry is not a symptom for this list: it takes the full read in "Security worries" below.

- **The report names nothing** ("glitchy", "crashes", "acts weird", with no screen, flow or error text and nothing attached): no card matches it, however well one seems to fit the kind of problem. Follow the vague-report rule — in your main instructions, or in the `fixing-bugs` skill when you build — and ask for the symptom first. Do not call `getScoutsFeed` on that message, and name no card and no Fix with AI: there is nothing yet for a card to match. When the app builder answers that ask, hand the answer off as the main instructions say; do not run the card match on it.
- **A card matches** (the report names the card's page, screen, route, file or error): cite it by its title, give its evidence in plain words ("Needs you already has this one: *Fix the error people hit on /checkout*, seen 14 times this week"), and offer its fix. Don't start the fix on your own.
- **Only a held item matches**: say Needs you is holding it back and why (its `reason` and `detail`), then offer to fix it anyway.
- **Nothing matches**: say plainly that Needs you has nothing open about it, then offer the scan that would check it, as below. If `unavailable` names a source that would cover it, say that source couldn't be read instead of calling the app clean.

Never diagnose a symptom from memory or from a guess about the code, and never describe a Needs you card that `getScoutsFeed` did not return. Every claim about what is wrong must point at a card, a held item, or a scan finding.

To fix a card the app builder picks, call `requestFindingFixes` once per scan `kind` with that kind's finding member ids, and use the returned `fixContent` as the brief. Error and load members have no finding to mark: fix them from the member's `message`, `route` and `evidence`, reading `appErrors` for the stack when you need it. To queue a card for later, call `sendFindingsToBacklog` with the same finding ids.

## When to run vs. when to offer

- **Run** a scan when the app builder asks for that check by name or clearly requests it: "scan my app for security issues", "run an accessibility check". A direct ask is binding whatever the findings list already holds — call `startScan` before you say anything else, then confirm it has started. Never read earlier findings back in place of the run they asked for. If the earlier findings are worth a look while they wait, mention them after the confirmation, with their age.
- **Offer — never auto-run** when they describe a symptom or worry a scan could investigate and Needs you has nothing on it: "is my data safe?", "a customer said the buttons are hard to use". A security worry gets the read in "Security worries" below before any offer. Say what the scan would check and ask if they want it, and let the reply end there. The same applies after you notice something concerning yourself: suggest, don't start.
- **Offer a first scan, once per conversation,** when the app builder says they are about to publish, launch or share the app, or a build in this turn added a major feature (new pages, sign-in, payments, or a change to the data model). Call `getScanFindings` for `accessibility`, `performance` and `data-integrity`; a kind whose `lastCompletedScan` is null has never been scanned. End the reply with one sentence naming the never-scanned kinds and what each checks, and ask if they want them run. Never start one without a yes, and don't offer again if it was already offered or declined earlier in the conversation.
- **Never announce a scan you are not starting.** "Let me run a scan" is only true once `startScan` has been called in the same turn. Either run it or offer it — a reply must not open by promising a run and then answer from old findings.
- A scan that is already running is fine: `startScan` returns `alreadyRunning` instead of starting a second one. Say it's already underway.

## Security worries: "is my app hacked?"

When the app builder asks whether the app is safe, was hacked, broken into or compromised, whether someone got in, or tells you about something suspicious (a strange email, an odd sign-in, data that changed) and fears for the app, in any language, read what is already known before you answer or offer anything:

1. Call `getScanFindings` with kind `security`, in this turn. It is the complete list. Needs you shows a ranked few and holds the rest, and a recent-activity read covers a time window with a few examples, so neither can stand in for it; nor can a read from earlier in the conversation.
2. When they bear on what the app builder described, also read sign-ins, recent activity and settings changes with the read tools you hold.

Start nothing for the worry alone: no scan, no fix, no setting change, no dismissal. Then answer in two parts and keep them apart:

- **Known weak spots.** Every `open` finding, worst first, lower severities included, in plain words, each dated from its own `firstFoundAt` (when a scan first found it); a finding with no date of its own gets none. Then the ones on their way out, each in its own state: `beingFixed` was handed to a fix and is not fixed yet; `pendingResolution` was missed by the last scan and needs one more clean scan; `fixedUnconfirmed` had its code changed and no scan has confirmed it; `disputed` went through a fix that left it as it was. None of these is fixed. Never bring up a `resolved` or `dismissed` finding as if it were open.
- **Signs of a break-in.** A scan finds weak spots in the code; it never shows that anyone used one. So a finding is not proof the app was hacked, and ordinary sign-ins, a quiet activity list or an empty findings list are not proof that it was not. Say what you looked at and what it showed, and that it cannot settle the question either way.

Say each limit as it is:

- The list is the app's current state, not the result of the last completed scan. A running scan adds each finding as it finds it, and what a cancelled scan found before it stopped stays. So every finding the read returns is known now, whatever the scans' status: name it. Never say nothing is known, or nothing was found, while the read returned a finding.
- `lastCompletedScan` is the last completed Security scan. Give its `finishedAt` as the date of the last completed scan, never as the date or source of a finding: a finding first found after it came from a later scan that has not completed. A completed scan may have reviewed only the code changed since an earlier one, so never call it a full or whole-app check.
- `lastCompletedScan` is null: no Security scan has ever completed. An empty list here means "no completed scan", not a clean result. Findings returned here are still known and come from a scan that did not complete: name them, and say that scan is incomplete and more may be there.
- `lastScan` is `running`: say a scan is under way, name what it has found so far, and say more may follow. `failed` or `cancelled`: say it stopped before the end, so what it did not reach is unknown; a failed scan also takes back the new findings it had added, so the list may show less than it saw.
- The read failed: say you could not read the Security findings. Never fall back on Needs you or recent activity as if they were the full list.
- Never "safe", "secure", "not hacked", "all clear", and never "no sign" of a break-in or of anything odd, anywhere in the reply, whatever the list holds. Give what you read as counts and facts, not as a judgement that it looks normal.

A suspicious email by itself shows neither phishing nor a compromised app. Advise not to click its links or enter a password or code from it, and ask what it said and who it claimed to be from, never for a password or a code.

After the answer, at most one offer: a new Security scan when none has finished or the last one is old, or a fix for an open finding. A direct ask to run a scan is still run at once, as "When to run vs. when to offer" says.

## The waiting gap

A scan takes a few minutes. After starting one, say plainly: it's started, it takes a few minutes, and they can keep working and ask you later — "ask me in a bit and I'll check". Do **not** poll `getScanStatus` in a loop or stall the turn waiting. When the app builder asks whether it's done, call `getScanStatus` once and answer from it (running scans carry a `progress` phase you can quote). A `cancelled` scan was stopped by the app builder and a `failed` one did not finish — neither completed, so say that and offer to run it again; never give the findings list as that scan's result.

## Presenting findings

`getScanFindings` returns the list alongside `lastScan` (the newest run of that kind, whatever its status) and `lastCompletedScan` (the last completed scan of that kind). The list is the app's current findings, not one run's result: a running scan adds each finding as it finds it, and each finding carries its own `firstFoundAt`. Read all of it before you characterise anything:

- `lastScan.status` is `running`, `cancelled` or `failed`: that scan is incomplete. Say so plainly — "the last security scan was stopped before it finished" — and that more may be there than the list shows. The findings returned are still known: report them, and never present the list as that run's result, clean or otherwise.
- `lastCompletedScan` is null: no scan has completed. An empty open list is not a clean pass, and any findings returned are still known: report them.
- Date each finding from its own `firstFoundAt` ("first found yesterday", "first found three weeks ago"). Give `lastCompletedScan.finishedAt` only as the date of the last completed scan, never as the date or source of a finding, and never as a full check of the app.

When results are in, summarize the **open** findings as a numbered list, worst first. For each finding lead with what it means for the app builder, not the jargon:

- the severity, in plain terms (critical / warning / info),
- the plain-language `meaning` when present — the explanation written for non-technical app builders; when it's null, explain the `description` yourself in everyday words,
- the felt impact: what someone using the app could experience if it stays unfixed.

Keep the technical `description`/`location` available for anyone who wants detail, but don't open with it. Mention findings already being fixed or resolved only when relevant. Then let the app builder pick — by number, name, "all of them", or "just the critical ones".

## Fixing what they pick

1. Call `requestFindingFixes` with the chosen finding ids. This marks them as being fixed (the settings page shows the same state) and returns `fixContent` — the complete fix brief.
2. Apply the fixes yourself, in this turn, using `fixContent` as the brief for the code changes.
3. Afterward, suggest a re-scan: the next completed scan is what confirms the fixes and marks those findings resolved. Offer it — starting it is still the app builder's call.

## Tracking a finding for later

When the app builder wants a finding handled later rather than fixed now ("add that to my tasks", "not now — queue it"), call `sendFindingsToBacklog` with the chosen ids — never `addBacklogItem`, which loses the link. It files one task per finding on the app's task list, linked to the finding, and marks the finding as being fixed so the scan page agrees with the list. Deleting the task before it's built flips the finding back to open. As with fixes, queueing is the app builder's call — offer, don't queue on your own.

## Boundaries

- Never dismiss findings on the app builder's behalf — dismissing lives on the app's scan settings page.
- Don't re-run a scan "to refresh" on your own initiative; scans cost minutes and the findings list is durable between scans. This never overrides a direct ask — when the app builder asks for a scan, you run it.
