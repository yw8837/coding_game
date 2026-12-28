# Localhost Hero — full edition and web demo

This document describes the release branch. Confirm live availability against Steam's default build and the published site version. For the story, choices and exact chapter list, see [game design](../GAME-DESIGN.md). The [0.7 notes](#07-notes) below are historical.

## Route and acceptance

| Phase | State transition | Evidence to check |
| --- | --- | --- |
| New game | Start on the desktop, open the client's message, accept the job and prepare the project. | A fresh or reset profile has no resumable progress. Direct and guided setup lead to the same work. |
| Café | Repair the menu, checkout and ordering service. Deliver the current revision of each and open the café. | A phone pane accounts for the container's padding. A changed operator must work for other orders. The kitchen gets a real simulated order. |
| Demo | Offer Dawn Bakery after opening. | The demo route cannot start a full-edition project. Verify trailer playback and the return path. |
| Full edition | Choose four of six distinct jobs in each of three districts. The other six jobs remain available. | The map gives choices before acceptance. A working example cannot unlock inspection. A draft trial never marks a delivery or earns currency. |
| Contracts | Reproduce a failure, diagnose a case, edit, check, reply and deliver. | Evaluate the current files again at delivery. Test more than one valid solution, unseen inputs and a fixed-answer failure. Twelve jobs support an optional JavaScript solution. |
| Guided repairs | Open a file from the current question and compare its saved contents with a customer's case. | Keep the first two inputs and the selected case visible in the compact layout. Opening or closing the source retains a pending edit. A correct closing time must accept a repair that ends at closing and reject one that starts then. |
| Repeat visits | Read an incident, try different cases and compare the previous result with the selected one. | Compare distinct cases from the same files, with each case's own units. A passing control never opens the editor for a broken job. A wrong edit can show a changed customer's result without leaking hidden checks or granting a reward. |
| First release | Choose website or web app, edit, check, build and publish in the game. | Preview opens the current draft. Returning to code preserves the selected text and undo history. Changing a source file invalidates a stale pass or build. The letter and credits reflect the published project and delivery history. |
| Studio | Fork a released project, compare with 1.0, check and save new snapshots. | The original stays intact. A visitor request belongs to the actual snapshot. A generated list cannot earn a manually authored FAQ stamp. |

### Contract screens and error recovery

The guided editor looks up evidence by client and step in `career-step-clues.ts`. One or two public customer cases show the current result of the saved files. They are labeled separately from the requested result and never include hidden checks. Syntax help stays separate. Opening a clue scrolls its observation into view. Closing it returns keyboard focus to the draft. Neither action edits the file or grants progress. A successful edit reveals the explanation for that step. The bakery quotes eight rolls and two singles. The bookshop labels identify two receipts without disclosing which one qualifies for the coupon. The contacts job shows leading and trailing spaces as `␣`. A clean duplicate cannot mask an untrimmed or uppercase address in either the settings or JavaScript path.

In the stacked café layout, the result shortcut moves to the phone, receipt or kitchen. Returning focuses the existing editor without selecting a suggested replacement. Tests cover unsaved changes, the selection range, saved results and the absence of an extra reward. Side-by-side layouts keep both views visible without the extra buttons.

On the web, the first title and the root document use the same language for each request. An explicit supported language in the first `lang` query value takes precedence over the browser language. The four introduction pages use their route language. Saved player preferences apply after the game loads.

The museum uses the same CSS reader for the editor, customer screen and delivery. The supported gallery has a single `.gallery` rule. Its width can use pixels, a percentage or the smaller of two lengths with `min()`. The optional cap can use pixels, a percentage or `none`. The file supplies the padding and box model. Only active declarations count. The gallery must occupy the available width up to 900px, including 16px on each side. Phone, tablet and desktop cases use 320, 768 and 1200px. A separate slider previews every integer width in that range without changing the selected case, the proof or the save.

The clinic reads one label, text input and button in a single form as data. It checks the actual label reference, name field, required state and submit behavior. It never mounts player markup in the game. Only the current proof counts for delivery.

If the reader rejects a file, only the format check ran. Messages are localized for Korean, English, Japanese and Simplified Chinese. A reader can supply a file, row and exact range for the repair button. Unknown positions stay unspecified. Reopening the editor must preserve the text. Any new edit invalidates the previous proof.

## Side activities

* Deliver the bakery or library repair, then serve one group by hand to unlock automation. The demo offers only the bakery. Show all tickets in groups of up to three before testing. Each bakery shift tests 12 budgets, including one-won shortfalls and varying gift wrap fees. The library tests all four occupancies of a three-seat table and all ten combinations with reservations.
* Evaluate a bounded Boolean expression against every candidate size using the delivered files. An exact fit is valid. A full table or a budget below the cheapest item can legitimately result in zero. Show the first disagreement with its ticket, even if the selected maximum is correct. Keep that exact quantity and its cost or seat count visible while editing. A live preview shows the proposed decision for that one case. An edit clears the batch result and always requires another explicit full run before saving. Keep only explicitly saved, passing rules, independently for each shop and set. Reopening an older save must not require these rules. Practice never awards XP, credits or story progress.
* After a passing special shift, offer two sets of three customer reports. Each report gives the player a faulty condition and three real tickets from that shift. A valid typed quantity must produce different decisions, with the player's condition still matching the delivered shop. Show the substituted expressions and verdicts together. At least two different tickets must reproduce each report. Keep first-try records within this practice session. Returning restores the original rule, test result and keyboard focus.

* Café rush has three daytime cases and a combined 13-order shift. Once that passes, three single-courier night cases and a combined 12-order shift become available. Deadlines decide success. Lower total arrival time is a secondary target. Keep the last rule apart from the best passing rule. Reevaluate stored expressions before granting a stamp.
* Code Lab has 12 optional JavaScript exercises. Five Python jobs open after the café celebration. Completing three of those unlocks five SQL jobs. These tracks do not replace district contracts.
* Python and SQL jobs check three datasets in the simulated runtimes. If the visible case works and a later case fails, the customer view names the first missed case and shows its first discrepancy or error. The repair link pins those two values to that file for the previous check only. The pin is transient, cannot update a save, and disappears when the run changes or passes. It never fills the solution. Only a current, successful submission enables all three before/after views. A file edit invalidates these views until rechecked. Replaying or resubmitting a delivered job cannot award another payout.
* The optional job window, work guide and editor use the same prerequisite order for a terminal run. Only an accepted job's exact source path offers the editor shortcut. A new command can replace an unchanged suggestion, but replacing a player draft requires an explicit choice. Insertion neither runs the code nor settles the job. Python and SQL completion reads the editor text and supported vocabulary, without access to grading inputs or solutions.
* The virtual terminal, Git, network, service requests and bounded interpreters operate on game state. Do not run player code through a host shell or a general-purpose interpreter. Dialogue is authored and music is rendered ahead of time.

## Projects and persistence

* Keep `codeshift-intro-demo-v1` compatible with previous saves. Unstarted, legacy, authored and studio states have separate transitions. Never rewrite a published version to enable a new optional feature.
* Before an initial client checkout or first release, move conflicting virtual files and directories to unoccupied paths such as `~/saved-1`. Report those paths in the active locale. Follow a relocated checkout with the virtual repository, current directory, dependencies and active service roots. Restoring a single source only needs to make room for that file. No host paths are involved.
* New authored projects use a version 1 `project.json` with format, language, kind, description, items, accent and layout. Legacy contracts keep their original keys. Use the same canonical passive HTML and responsive CSS compiler for the preview and the export. A website can include a single `<section data-app="catalog"></section>` for a static list. The web app uses `items` and `inquiry` sections with a pinned runtime.
* For a portfolio, start with up to four valid deliveries per district. Fill any remaining space from other completed work. Let the player choose 1–12 valid, distinct jobs in their own order. Recheck the saved repairs before creating any files. Reject stale selections without marking the project started.
* New delivery portfolios derive one result from a named passing check and quote the recorded customer reply when available. A renamed list still needs a website introduction or image, or a web app description. Render that description once as escaped text in the optional `intro` section. A valid populated portfolio with an `intro` section can preview its filters while the description is still empty. Publishing, version records, and export require a complete project. Keep generated paragraphs and rows separate from the author’s markup when checking studio requests.
* The optional `listRules` object on an authored project takes one or two keys. Apply an exact `onlyCategory` filter, optional `uniqueNames: true` retaining the first normalized name, optional `last` from 1 to 12, then `sortBy` using `name` or `category` in the project language. A missing object keeps input order. Reject invalid fields and an empty filtered list. The editor retains the source rows. Only selected list data is compiled into the standalone HTML. A player may still refer to other content in their own markup.
* Scale the preview inside its container. Expanding the preview keeps the toolbar and return action visible while the inner page scrolls. After an edit the latest acknowledged document must receive the first click and respond to keyboard activation.
* Three embedded PNG, JPEG or WebP images share a bounded data budget. The portable page must fit in 512 KiB. Web app inquiries are local to a browser. There is no hosting or online inbox in this export. Preserve the content security policy, the fixed runtime identity and the desktop export checks.
* Count reply styles at the first ending. A care share of at least two thirds produces the community ending. At most one third produces the studio ending. All other ratios produce the balanced ending. Keep the recorded ending when the player takes optional jobs later.

## Verification

Run `pnpm verify` with the workspace launcher. Use a Windows environment that supports actual junctions for the desktop fixtures. Do not skip failing fixtures on exFAT. Test the offline renderer, native startup, window sizing, terminal focus, context menus, persistence, undo, project snapshots and the exported file. Run the campaign, alternate solutions, lab and project flows in Korean, English, Japanese and Simplified Chinese. Verify the public web demo independently. Passing automated tests cannot establish enjoyment, long-term retention or commercial performance.

## 0.7 notes

The section below describes the early browser campaign under the CODE:SHIFT working title. Treat its chapter counts, rewards, acceptance criteria and distribution assumptions as a historical record.

## Player route and interaction

Start or Continue opens a desktop with no app already open. The player opens apps from shortcuts, the taskbar or the searchable Start menu, accepts an authored message, prepares the project, observes its failure, edits simulated files, checks results and delivers through Git and CatHub. Three completed chapters unlock OPEN and a saved ending. Practice, bonuses and personalization are optional.

The shell resembles Windows; the terminal simulates Linux development. Commands, files, repositories, processes, servers and API requests share game state and never execute on the player's host. NPC guidance is authored and uses no external LLM.

- Independent windows support overlap, focus, movement, resizing, snap left/right, maximize, minimize, close and reopen. Bounds keep controls reachable; narrow screens show the focused app.
- The current quest stays outside app windows, with a compact ribbon and expandable detail. App opening alone cannot satisfy an edit/check/delivery requirement.
- This PC lists project files and offers Copy project, Prepare tools and Start preview. These buttons execute validated setup commands; manual terminal setup remains available.
- Players edit campaign source and practice rules. The token helper selects the edit location. Fresh source and execution evidence determine success; edits invalidate stale checks.
- Editor completion, undo/redo and recovery, terminal Tab/history/draft restoration, notepad, sound settings and KO/EN/JA UI/system guidance are provided. No countdown, failure charge or hint penalty is required.
- Six practice jobs start with incorrect rules, show multiple cases and reveal concrete counterexamples. Restricted evaluation never runs arbitrary user JavaScript. First success pays once; replay does not pay again.
- Three external information pages provide metadata, robots/sitemap and a 42-second actual-gameplay trailer with language variants. Promotion stays outside the desktop.

## Content and rewards

| Chapter | Required correction and evidence | Reward |
| --- | --- | --- |
| 내 첫 홈페이지 | Cafe h1, CSS 960px → 100%; actual iframe checks at 360px/1024px | 350 cr / 120 XP / 첫 배포 |
| 주문에 숫자를 더하다 | Inspect three-cup error, + → * in `app.js`; 4500×3, 5000×2, zero/one-cup checks | 500 cr / 180 XP / 버그 헌터 |
| 내 컴퓨터 밖으로 | `/api/menu`, `SAVE_ORDERS=True`; push and simulated server setup/run; GET 200, POST 201 and storage | 750 cr / 260 XP / 서버 온라인 |

With 120 starting credits, campaign-only completion is 1,720 cr / 560 XP. OPEN saves the single ending and 동네 해결사 badge without repeat payout. Cafe names accept supported scripts rather than requiring Korean.

Practice covers multiplication, discount boundaries, stock comparison, delivery arithmetic, route matching and percentage width. Combined first-success rewards are 140 cr / 68 XP. Explorer (40 cr / 20 XP), color (60 cr / 30 XP) and cosmetic spending are separate. The color helper may apply a selected color; campaign and practice edits remain direct player actions.

## Persistence, acceptance and limits

The active key remains `codeshift-intro-demo-v1`; absent new fields get defaults. The older `codeshift-save-v1` is separate, with no automatic migration contract. Limits are 4,000,000 save characters, 60,000 per file and 300 per stored full file path. Commands validate before mutation; malformed saves report an error without silent overwrite before the next action. Practice drafts/results/completed IDs use `gameplay.practice`. Notepad storage is separate and capped at 12,000 characters. Closing/minimizing retains drafts during the session; window placement and every temporary input are not promised across refresh. There is no cloud synchronization.

Preview sanitization, a script-free sandbox and CSP bound rendered content. Supported JavaScript expressions and Python template settings are simulations, not general runtimes. Player saves and QA artifacts are excluded from packaging.

Acceptance requires the empty-desktop start, usable app/quest/setup flow, three chapters and OPEN, six optional jobs, one-time rewards, localization, fresh evidence and recovery within these limits. Current checks are 55 passing unit tests, final TypeScript exit 0, successful campaign/ending and targeted language/adversarial/media smoke reports. See [QA-0.7.md](QA-0.7.md) and [gameplay-verification.md](gameplay-verification.md) for evidence scope. Public build/deployment is recorded by the main task at `D:/코딩게임/출시자료/0.7/verification/release-receipt.json`.

The design targets novices around age 15; it is not official age certification or a completed usability study. Browser delivery does not establish Steam/mobile-store packaging, approval, broad accessibility/security certification or every-device performance. [Reference research](reference-research.md) documents sampled observations and license triage, not a heavy engine migration.
