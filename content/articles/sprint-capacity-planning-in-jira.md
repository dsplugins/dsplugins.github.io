# Sprint capacity planning in Jira in 15 minutes

_Last updated: 10 December 2026_

**Short answer:** sprint capacity is how much work your team can take into the next sprint. Start from
the average velocity of your last three to five sprints, scale it to the person-days the team actually
has next sprint, and take out any unusual work you already know about. Then fill the sprint in the
backlog up to that number and check that no one person carries too much of it. Jira shows the
velocity, the sprint total and each person's load; the arithmetic in between is yours, and it takes
about 15 minutes.

Jira now calls issues *work items* and projects *spaces*; this article uses the new names. [How to
calculate sprint velocity in Jira](/articles/sprint-velocity-in-jira/) explains the number this method
starts from.

## Capacity is not velocity

**Velocity** is what the team finished in past sprints, in the board's estimation statistic: usually
story points. **Capacity** is what the team can take on in the next sprint: velocity adjusted for the
people and days that sprint actually has.

Velocity already includes an ordinary sprint: the meetings, the code reviews, the usual support work
and the usual leave. So capacity moves away from velocity only when the next sprint is not ordinary: a
public holiday, someone on leave, a new teammate, a migration to babysit.

Plan in the unit your board estimates in. If the board's estimation statistic is story points,
capacity is in story points; if it is time, capacity is in hours. Hours of availability set against a
sprint filled in points give a plan nobody can check. [Story points vs. time
estimates](/articles/story-points-vs-time-estimates/) covers which field the board reads.

## The 15-minute routine

The example team has five people and two-week sprints, and estimates in story points.

### 1. Read your velocity (3 minutes)

In a company-managed Scrum space, open **Reports → Velocity Chart**. Each green bar is the work
completed in one sprint; the black line is the average across the sprints shown. Team-managed spaces
have a velocity report under **Reports** once the Sprints feature is on.

Average the last three to five sprints. Leave a sprint out only for a reason you can name, such as the
sprint of the team offsite, never because it was low. Atlassian's own worked example averages six
sprints and leaves out one with zero points ([Velocity Chart
guide](https://support.atlassian.com/jira-software-cloud/docs/view-and-understand-the-velocity-chart/)).

Our team completed 33, 38, 35, 40 and 34 points: **an average of 36**.

### 2. Count who is actually there (4 minutes)

Write down how many days each person will work in the coming sprint. Count leave, public holidays,
part-time, time promised to another team and a new person's first days.

| Person | Days | Why not 10 |
| :-- | :-- | :-- |
| Ana | 10 | |
| Ben | 8 | two days of leave |
| Chen | 10 | |
| Dana | 5 | half-time on another team |
| Eli | 7 | a public holiday and two days of training |
| **Total** | **40 person-days** | |

You also need the person-days of an ordinary sprint, the kind your velocity came from. If you have
never counted them, count the last sprint the same way. Our team usually has about **45**.

Now divide: 36 points ÷ 45 person-days = **0.8 points per person-day**. Times the 40 person-days of
the coming sprint, that is **32 points**.

### 3. Take out what you already know (2 minutes)

Look for work that will take more of the sprint than usual: a release that needs watching, a
migration, an audit, a customer escalation. Only the extra counts; the usual amount is already in the
velocity.

Our team will spend two person-days supporting a database migration. At 0.8 points per person-day that
is about 2 points, so the capacity is **30 points**.

### 4. Fill the sprint up to the number (4 minutes)

In the backlog, drag work items into the sprint in priority order. The sprint's header shows the total
of their estimates. On company-managed boards the total is split three ways by column: work in the
board's left-most column counts as not started, work in its right-most column as done, and everything
in between as in progress
([Atlassian](https://support.atlassian.com/jira/kb/estimation-of-story-points-observed-on-the-backlog-does-not-match-the-status-category/)).
Add the three numbers.

Stop at the capacity. Three things make the total lie:

- **Work items with no estimate** add nothing to it. Estimate them before you trust the sum.
- **Carried-over work** shows its full estimate, even when most of it is done. Take that into account
  when you decide how much more to add, but leave the estimate alone: changing it rewrites your
  velocity.
- **Subtask estimates** do not reach the Velocity Chart, and subtasks do not appear in the backlog at
  all. Put the estimate on the parent.

### 5. Check each person's load (2 minutes)

On a company-managed board, the avatars of the people with work in a sprint sit at the top of the
sprint in the backlog. Select **More actions (•••)** next to them for the workload by assignee: each
person's number of work items, story points and, when the board tracks *Remaining Estimate and Time
Spent*, remaining time
([Atlassian](https://support.atlassian.com/jira/kb/how-to-view-remaining-time-estimate-on-issues-from-backlog/)).
Hover over one avatar for that person's summary.

Jira flags nothing here; the comparison is yours. Compare each person's share of the points with
their share of the days. Dana works 5 of the 40 person-days, an eighth of the sprint, so about 4 of the
30 points. If 12 points are assigned to Dana, move some of them. Keep it a check on the plan, not a
score: [velocity per assignee](/articles/velocity-per-assignee-in-jira/) explains why per-person
numbers mislead.

Then write the person-days and the capacity down wherever the team keeps its sprint notes. After a few
sprints, your points per person-day come from your own data instead of a guess.

## Capacity in hours

If your board estimates in time, count hours instead of points:

**capacity = person-days × focus hours per day**

A day in Jira's time tracking is 8 hours by default, but nobody spends all eight on sprint work. Pick a
starting number, such as 6, and correct it after a sprint or two from what the team actually finished.

Our team: 40 person-days, minus the 2 for the migration, times 6 hours is **228 hours**. Compare it
with the time the sprint's work items still need, their **Remaining Estimate**. It follows the
original estimate until someone logs work, and for carried-over work it is what is actually left
([original vs remaining estimate](/articles/original-vs-remaining-estimate-in-jira/)).

## What Jira gives you, and where it stops

| In Jira | Where it stops |
| :-- | :-- |
| **Velocity** — Velocity Chart (company-managed Scrum), velocity report (team-managed) | Counts only the board's estimation statistic; leaves out subtask estimates |
| **The sprint's total** — the sprint's header in the backlog | Work items without an estimate add nothing; company-managed boards split it by column |
| **Each person's load** — **•••** next to the sprint's avatars in the backlog (company-managed) | No threshold and no warning |
| **A capacity per sprint** — **Plans**, Premium and Enterprise: 30 story points per sprint or 200 weekly hours by default, editable per sprint ([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/change-iteration-capacity-from-your-timeline/)) | A number for the whole team, which you still lower by hand for holidays and leave |
| **Each person's time** — **Capacity** in a space's navigation, Premium and Enterprise: allocations in hours, days or percentages of a fixed 40-hour week ([Atlassian](https://support.atlassian.com/jira-software-cloud/docs/plan-individual-capacity-for-your-team/)) | Plans epics and projects, not the stories of one sprint |

On Jira Free and Standard, capacity planning is the routine above. On Premium and Enterprise, Plans
keeps the number for you, but the adjustment for who is away is still yours to type in.

## Mistakes that break the plan

- **Planning to your best sprint.** Use the average; the best sprint is the exception.
- **Adding a buffer on top of velocity.** Ordinary interruptions are already in the average, and a
  second buffer counts them twice. Take out only what is unusual (step 3).
- **Ignoring the days off.** A holiday sprint looks like any other on the Velocity Chart. Step 2 is
  where the plan starts describing the sprint you are about to run.
- **Leaving work unestimated.** Every empty estimate makes the sprint look lighter than it is.
- **Filling the last points with large items.** One 13-point story that slips takes almost half of a
  30-point sprint with it. Fill the end of the capacity with small items; [this simulation of small
  and large stories](https://scrum-poker.dev/guides/small-stories-and-predictability) shows how much
  steadier small ones make a sprint.
- **Treating capacity as a target.** It is a forecast. Pushing a team to fill it to the brim mostly
  inflates the estimates.

## Capacity planning in one table

[Scope Planner](/) is a Jira Cloud app that loads a sprint, a backlog or any JQL into one table and
keeps the totals in view while you estimate. It is on the
[Atlassian Marketplace](https://marketplace.atlassian.com/apps/2134578868?utm_source=dsplugins.dev&utm_medium=referral&utm_campaign=website&utm_content=sprint-capacity-planning-in-jira), free for Jira sites of up to 10 users and with a free trial for larger ones.

- **The total against your capacity.** Set a 🚀 **Target Velocity** in ⚙️ Preferences, and the totals
  bar shows the table's story points against it, such as *90 / 83.4*, in red once the total goes over.
  ✨ **Auto-calculate** fills it from the average of the board's last five completed sprints; for a
  sprint with days off, lower it to the capacity you worked out.
- **Each person's load, flagged.** The **Workload** tab shows each assignee's story points with a bar,
  their original and remaining time, and ⚠ on anyone above 1.5× the average of the people with work.
  Unassigned work is listed but never flagged.
- **Totals by person, epic, label or type.** The **Breakdown** tab groups story points, original and
  remaining estimates.
- **The gaps, estimated in place.** Every row has its 🎯 Story Points, ⏱ Original and ⏳ Remaining
  cells, so you estimate the empty ones and watch the total move. It all stays in a draft that reaches
  Jira only when you publish.

Estimating, drafts, totals and the Breakdown tab are free; target velocity, workload and publishing to
Jira are **Pro** — see [Free and Pro](/#pricing) and [Totals &
breakdown](/guide/#7-totals--breakdown) in the user guide.

## Frequently asked questions

### How do you calculate sprint capacity in Jira?

Take the average velocity of your last three to five sprints from the Velocity Chart, divide it by the
person-days of an ordinary sprint, and multiply by the person-days the team has in the next one. Then
take out any unusual work you already know about. Jira Free and Standard have no capacity feature, so
the calculation is yours; Plans in Premium and Enterprise stores a capacity per sprint, which you still
adjust by hand.

### What is the difference between capacity and velocity?

Velocity describes past sprints: the work the team completed. Capacity is a forecast for the next
sprint: velocity adjusted for who is available and for any unusual work.

### Does Jira have capacity planning?

On Premium and Enterprise, yes. Plans keeps a capacity for each sprint, 30 story points or 200 weekly
hours by default, and the Capacity view plans each person's time across epics and projects. On Free
and Standard, you work it out from the Velocity Chart, the sprint totals in the backlog and the
workload by assignee.

### How do I see story points per person in a Jira sprint?

In the backlog of a company-managed board, select More actions (•••) next to the avatars at the top of
the sprint. The workload by assignee lists each person's work items, story points and remaining time.

### Should sprint capacity include a buffer?

Not for ordinary interruptions: they are already in the velocity. Take out only work you know is
unusual for this sprint, such as a migration or a release that needs support.
