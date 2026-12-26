# From planning poker to Jira: getting the numbers into the issues

_Last updated: 26 December 2026_

**Short answer:** Jira Cloud has no planning poker of its own, so the team votes in another tool and
someone carries each agreed number into its issue. Before the session, settle the estimate field and
who records; during it, record each number before the next issue starts; at the end, check the
sprint's total. Jira takes the numbers on the backlog or in its List view, saving each one as you enter it.
[Scope Planner](/) keeps them in a draft until the whole session goes to Jira in one pass.

A planning poker round ends when the team agrees on a number. The job ends later, when that number
sits in the right field of the right issue, and the gap between the two is where estimates get lost:
a number typed on the wrong row, a round reset before anyone wrote it down, a list nobody typed in
after the meeting. This article covers what to settle before the session, how to record during it,
and the ways the numbers get into Jira.

## Before the session: settle three things

**The field.** A board counts one estimate field. Company-managed spaces usually estimate with
**Story Points**, chosen in *Board settings → Estimation*; team-managed spaces with **Story point
estimate**, once *Estimation* is turned on in the space's *Features*
([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/configure-estimation-and-tracking/)).
A number in any other field never reaches the board, the sprint's total or velocity; [story points
vs. time estimates](/articles/story-points-vs-time-estimates/#which-one-the-board-uses) shows where to
check. In company-managed spaces, Story Points is on stories and epics only by default
([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/use-your-scrum-backlog/)), so a
bug on the list may have nowhere to put its number until an admin adds the field.

**The order.** Rank the issues in the backlog in the order you will vote on them. The recorder then
always knows which row is next, and a session that runs out of time stops at a clean line: estimated
above it, not estimated below.

**The recorder.** One person records, preferably not the facilitator, who is busy running the
discussion. Agree before the first vote where the numbers go: straight into Jira, onto a list, or
into a draft — the options below.

Voting with T-shirt sizes? Jira estimates in story points or time
([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/enable-estimation/)), so sizes
need a field of their own, and velocity needs a mapping from sizes to points that the team writes
down. [This guide to T-shirt sizing](https://scrum-poker.dev/guides/t-shirt-sizing) explains why the
mapping should be a range taken from your own sprints.

## During the session: one issue at a time

1. **Name the issue.** Put its key where everyone sees it, so nobody is still voting on the one
   before. On [scrum-poker.dev](https://scrum-poker.dev/), the free planning poker tool we also run,
   that is the room's **Current Task** field.
2. **Read the spread before the number.** After the reveal, a scrum-poker.dev room shows the
   **Average** and the card nearest to it, labeled **Consensus**. When the votes sit on one card or
   on two neighboring cards, take that card. When they are further apart, the average is a number
   nobody voted for: ask the highest and lowest voters what they saw, then vote again. [Average vs.
   consensus](https://scrum-poker.dev/guides/average-vs-consensus) works through examples.
3. **Record before the next issue.** A scrum-poker.dev room keeps no history of past rounds, so once
   the round is reset, the number exists only where it was written. Have the recorder read it back:
   "PAY-388, three." That sentence catches the classic slip: the right number on the wrong issue.
4. **Leave an issue empty rather than guess.** If the team cannot agree, or decides the story has to
   be split, record nothing and note why. An empty estimate shows up in every check below; a guessed
   one looks like a decision.

## Three ways to enter the numbers in Jira

### On the backlog, as you go

The backlog lets you edit the estimate on a work item's card: select it and type the number
([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/use-your-scrum-backlog/)). From
the keyboard, **J** and **K** move between work items and **E** opens the selected one for editing.
The sprint's header in the backlog shows its total as the numbers arrive.

### In the List view, down a column

Jira's **List** view shows a space's work items as a table. Add your estimate field as a column —
**Configure columns**, then **Story Points** or **Story point estimate** — and type the numbers down
it: **Enter** saves a value and moves to the row below
([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/create-and-edit-work-items-from-your-list/)).
The column is visible only to you, and Jira forgets it after a page refresh
([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/customize-list-view-by-adding-or-removing-fields/)),
so add it just before the session.

### On a list, entered after the meeting

If the recorder should stay out of Jira during the discussion, a shared document with two columns,
issue key and number, does the job. Afterwards someone types the numbers in, or a Jira administrator
imports them from a CSV file, which gives each issue its own value; [how to bulk-edit story
points](/articles/bulk-edit-story-points-in-jira/) covers both and their limits. The cost is a second
pass, and until it happens the board shows the sprint unestimated.

### What the three have in common

Each number becomes Jira's the moment it is entered, or, with a CSV import, all of them at once. For
one or two issues that is fine. For a whole sprint it means three things:

- A session that stops halfway leaves half the sprint estimated, and the board shows exactly that.
- A slip goes straight in. So does an overwrite: if an issue already held a 5 and the team agreed on
  a 3, nothing on the backlog marks the change.
- Nobody sees the session's numbers together before they land.

## Faster: one draft, one publish

[Scope Planner](/) is a Jira Cloud app that loads a sprint, a backlog or any JQL into one table, so
you estimate where you can see every issue. It is on the
[Atlassian Marketplace](https://marketplace.atlassian.com/apps/2134578868?utm_source=dsplugins.dev&utm_medium=referral&utm_campaign=website&utm_content=planning-poker-to-jira), free for Jira sites of up to 10 users and with a free trial for larger ones.
In a planning poker session it works like this:

1. **Open the scope.** On a sprint's **⋯** menu, **Scope Planner** loads that sprint; for a
   refinement session, the **🗂️ Scope Builder** loads the backlog (**Plan the backlog**). Keep the
   voting room in one window and the table in another.
2. **Put each agreed number in its row.** Click the issue's 🎯 Story Points cell, then click the
   number among your scale's chips, or type it and press **Enter**. The cell is highlighted as a
   change, and the totals move with every number.
3. **Let Jira wait.** Every number lands in your private draft, which saves itself. A session that
   runs out of time picks up from the same draft next week: an untouched draft is kept for 30 days
   unless your Jira admin set another period.
4. **Let the team look, if you want.** **↑ Share with Team** makes your draft the team draft,
   read-only and open to everyone who can browse the project. The product owner can check it, and
   anyone who can see it can publish it.
5. **Review, then publish.** **🚀 Sprint Preview** puts each draft value beside what Jira holds now.
   A new estimate is marked *+ Adds to Jira* and a replaced one *⇄ Overwrites Jira*, so the 5 that
   became a 3 is in plain view. Every change starts ticked; untick any to keep Jira's value, and
   **✅ Apply Estimates to Jira** writes the rest in one pass, with your own Jira permissions. If an
   issue refuses a value, the result screen says why, and **Retry** re-sends just the failed ones.

Estimating, drafts, the team draft, totals and Sprint Preview are free; publishing to Jira is
**Pro** — see [Free and Pro](/#pricing) and [Sprint Preview &
publishing](/guide/#11-sprint-preview--publishing) in the user guide.

## Which way suits your session

| Your session | Record them |
| :-- | :-- |
| A handful of issues | On the backlog, as you go |
| A sprint's worth, written to Jira as you go | In Jira's List view, down a column |
| A recorder who stays out of Jira during the discussion | On a list, entered afterwards |
| A sprint's worth the team checks before Jira changes | In a Scope Planner draft, published from Sprint Preview |

## After the session: check that the numbers landed

- **The total.** The sprint's header in the backlog should show the sum of the numbers you recorded.
  Work items with no estimate add nothing to it.
- **The gaps.** For a sprint that has not started, a JQL search such as
  `sprint in futureSprints() AND "Story Points" is EMPTY` lists every issue still without a number;
  use your board's field name. The empty ones should be exactly the ones you meant to leave.
- **The capacity.** Compare the total with what the team can take on:
  [sprint capacity planning in Jira](/articles/sprint-capacity-planning-in-jira/) works that out in
  15 minutes.

## Frequently asked questions

### Does Jira have planning poker built in?

No. Jira Cloud has no planning poker of its own. Teams vote in a separate tool, with cards on a video
call, or with a planning poker app from the Atlassian Marketplace; such apps typically run the vote
inside Jira and save the result to the issue.

### Which field should the agreed estimate go in?

The one your board counts: usually Story Points in company-managed spaces and Story point estimate in
team-managed ones. A number in another field does not show on the board or count toward velocity.

### Should we record the average or the consensus?

The number the team agreed on. When the votes sit on one card or on two neighboring cards, the average
rounded to the nearest card, which scrum-poker.dev labels Consensus, is a fair answer. When they are
further apart, talk and vote again rather than record a compromise.

### Can we enter the estimates after the meeting?

Yes, if each number was written down during the session next to its issue key; entering them from
memory afterwards is how numbers end up on the wrong issue. Type them in on the backlog or in the
List view, ask a Jira admin to import a CSV, or keep them in a Scope Planner draft and publish it.

### How do T-shirt sizes get into Jira?

Not through the story points field, which takes numbers. Sizes need a field of their own, usually a
dropdown a Jira admin adds, and velocity needs a written mapping from sizes to points. Scope Planner's
T-shirt scale publishes sizes to the field your admin maps, a text field or a dropdown with the
options XS to XXL, and Sprint Preview warns about sizes Jira would refuse before anything is written.

### What if someone changed an estimate in Jira during the session?

On the backlog or in the List view, the last number entered wins, and nothing flags it. In Scope
Planner, Sprint Preview shows Jira's current value next to your draft and marks the row
*⇄ Overwrites Jira*; untick it to keep the number already in Jira.
