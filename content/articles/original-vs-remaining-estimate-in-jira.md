# Original vs remaining estimate in Jira — and how to set both for a whole sprint

_Last updated: 26 December 2026_

**Short answer:** the **Original Estimate** is how long a work item was expected to take when it was
planned, and Jira never changes it on its own: it is the baseline. The **Remaining Estimate**, shown as
*Time remaining*, is how much work is left now. Jira lowers it as people log work, and you can correct
it by hand. Jira's bulk change cannot edit either field, so for a whole sprint you set them one work
item at a time, import a CSV, or use a table.

Jira now calls issues *work items* and projects *spaces*; this article uses the new names. Whether to
estimate in time at all, or in story points, is covered in [story points vs. time
estimates](/articles/story-points-vs-time-estimates/).

## What each field means

Jira's time tracking keeps three fields:

| Field | Means | Set by |
| :-- | :-- | :-- |
| **Original Estimate** | How long the work should take, as planned | Only someone editing it |
| **Remaining Estimate** | How much work is left now | Logging work, or someone editing it |
| **Time Spent** | All the work logged so far | Logging, editing or deleting work |

The original estimate is the plan; time spent plus the remaining estimate is the current forecast. The
gap between the two tells you whether a work item is on plan, and comparing your estimate with the
time actually taken is what Jira's time tracking is for ([Atlassian's
guide](https://support.atlassian.com/jira-software-cloud/docs/log-time-on-an-issue/)).

**Where you see them.** In a work item's details, **Original estimate** is a field of its own, and the
**Time tracking** field shows a bar with the time logged and the time remaining. Both belong to the
Time tracking field: when they are missing, a Jira administrator has to show Time tracking in the
field configuration (company-managed spaces) or add it to the work type (team-managed spaces)
([Atlassian's
guide](https://support.atlassian.com/jira/kb/original-estimate-and-remaining-estimate-fields-not-visible-in-issue-view/)).

**Units.** Jira writes durations as `2w 4d 6h 45m`. By default a day is 8 hours and a week is 5 days
([Atlassian](https://support.atlassian.com/jira-service-management-cloud/docs/log-time-on-an-issue/));
a Jira administrator can change both under **Settings → Work items → Time Tracking** ([configure time
tracking](https://support.atlassian.com/jira-cloud-administration/docs/configure-time-tracking/)). A
number typed without a unit uses the default unit the administrator chose there.

## How the remaining estimate changes

To log work, open the work item and select the **Time tracking** field, or **More actions (•••) → Log
work**. The **Time tracking** dialog has two fields:

- **Time spent** — the work you are logging now;
- **Time remaining** — what is left after it.

As you type the time spent, Jira fills in Time remaining by subtracting it from the current remaining
estimate: log `4h` on a work item with `1d 4h` remaining, and it proposes `1d`. You can overwrite the
proposal before you save, and you can change Time remaining alone, without logging any time. The
original estimate is only shown in that dialog, never changed: it is the record of the plan.

**A worked example.** A story is estimated at `3d`. After the first day the developer logs `1d`, and
Jira proposes `2d` remaining. The work turns out bigger, so they set Time remaining to `3d`. Now the
original estimate says 3d, time spent 1d and the remaining estimate 3d: the story will take about four
days, one more than planned. Nobody touched the original estimate, which still says what the team
thought at planning.

Logging time needs the **Work on work items** permission in the space. Deleting a work log can add its
time back to the remaining estimate, or you set a new value ([Atlassian's
guide](https://support.atlassian.com/jira-software-cloud/docs/log-time-on-an-issue/)).

## What happens when you change the original estimate

Atlassian's knowledge base describes the current behaviour: Time remaining follows the original
estimate only until work is logged. After that, it is calculated from the logged time, and a new
original estimate no longer moves it ([Atlassian's
article](https://support.atlassian.com/jira/kb/time-remaining-not-updating-after-changing-original-estimate-in-jira-cloud/)).
So when you re-estimate a work item that already has time logged, set Time remaining yourself, or Jira
keeps the old figure.

A team that wants the two kept in step can use the automation rule from the same knowledge base: it
copies the original estimate into the remaining estimate whenever the original changes ([the
rule](https://support.atlassian.com/jira/kb/how-to-copy-original-estimate-to-remaining-estimate-when-original-estimate-is-modified-on-a-jira-issue/)).
It does that even after work has been logged, overwriting what the team said was left, so it suits
teams that do not log time.

## Which estimate the board uses

**Company-managed spaces.** Next to the board's name in the sidebar, select **More actions (•••) →
Board settings → Estimation** ([Atlassian's
guide](https://support.atlassian.com/jira-software-cloud/docs/configure-estimation-and-tracking/)).
Two settings sit there, and changing them takes a space or board administrator:

- **Estimation method** — what work is estimated and measured in: *Story points*, *Original time
  estimate* or *Issue count*. The board's reports use it too; the burndown chart's vertical axis is this
  statistic ([burndown
  chart](https://support.atlassian.com/jira-software-cloud/docs/view-and-understand-the-burndown-chart/)).
- **Time tracking** — a switch. When it is on, the board tracks the time spent against the time
  remaining, whatever the estimation method is. Atlassian notes that it is common to estimate one way
  and track progress another.

A common combination is story points for planning and time tracking during the sprint. With time
tracking on, the burndown also rolls sub-tasks' remaining estimates up into their parent.

**Team-managed spaces.** Turn on **Space settings → Features → Estimation** and choose **Time**. Jira
adds the Original estimate field to work items. Time tracking, which holds Time remaining, has to be
added to the work types as well ([Atlassian's
guide](https://support.atlassian.com/jira-software-cloud/docs/enable-estimation/)).

## Setting both for a whole sprint in Jira

Planning a sprint means putting time on twenty or thirty work items. Decide first what each one needs:

- **New work:** set the original estimate. Nothing is logged yet, so the remaining estimate follows it.
- **Work carried over from the last sprint:** leave the original estimate alone and set the remaining
  estimate to what is actually left. The original is the record of the plan, and carried-over work is
  exactly where that record matters.
- **Work that grew mid-sprint:** change the remaining estimate, not the original.

Then pick a way to enter them:

1. **One work item at a time.** In the backlog, select a work item and type its Original estimate, or
   open Time tracking and set Time remaining. Each value is saved as you enter it. It works, but a
   sprint is twenty or thirty of these, one panel at a time.
2. **Bulk change: not possible.** Atlassian lists *Time Tracking fields — Original Estimate, Remaining
   Estimate, Time Spent* among the fields bulk change cannot edit ([edit multiple work
   items](https://support.atlassian.com/jira-software-cloud/docs/edit-multiple-issues/)). Bulk change
   works for [story points](/articles/bulk-edit-story-points-in-jira/), not for time.
3. **CSV import, by a Jira administrator.** A CSV with a column mapped to **Work Item Key** updates the
   work items it names, and the importer takes Original Estimate and Remaining Estimate as a number of
   **seconds** ([import data from a CSV
   file](https://support.atlassian.com/jira-cloud-administration/docs/import-data-from-a-csv-file/)):
   `3600` for 1h, `28800` for a default 1d, `144000` for a default 1w. It writes straight to Jira with
   no preview, and a key it does not find creates a new work item, so try it on a test space first.
4. **An automation rule** can keep the remaining estimate equal to the original, as above, but it does
   not estimate anything for you.

## Finding gaps with JQL

The time fields have their own JQL names and take durations such as `2d` or `4h` ([JQL
fields](https://support.atlassian.com/jira-software-cloud/docs/jql-fields/)):

| You want | JQL |
| :-- | :-- |
| Work in open sprints with no original estimate | `sprint in openSprints() AND originalEstimate is EMPTY` |
| Work with more than two days left | `sprint in openSprints() AND remainingEstimate > 2d` |
| Nothing left, but not done | `sprint in openSprints() AND remainingEstimate = 0 AND statusCategory != Done` |
| More time logged than originally estimated | `sprint in openSprints() AND workRatio > 100` |

`workRatio` is time spent as a percentage of the original estimate. JQL cannot compare two fields with
each other, so there is no query for "more left than originally estimated"; `workRatio` is the closest.
And JQL finds work items without adding up their estimates.

## Original and remaining for a whole sprint in one table

[Scope Planner](/) is a Jira Cloud app that loads a sprint, a backlog or any JQL into one table, with
⏱ **Original** and ⏳ **Remaining** in every row, next to 🎯 Story Points. It is on the
[Atlassian Marketplace](https://marketplace.atlassian.com/apps/2134578868?utm_source=dsplugins.dev&utm_medium=referral&utm_campaign=website&utm_content=original-vs-remaining-estimate-in-jira), free for Jira sites of up to 10 users and with a free trial for larger ones.

- **Both fields, row by row.** Type a Jira duration (`1d 2h 30m`, `1w`, `90m`) or a bare number in
  your time unit: hours by default, set in **⚙️ Preferences**. The app counts a day as 8 hours and a
  week as 5 days, Jira's defaults.
- **One value on many rows.** Tick rows and the bulk bar sets one Original or one Remaining on all of
  them, or clears a batch, after a confirmation. Jira's bulk change cannot do this for time fields.
- **Totals as you go.** Σ Original and Σ Remaining for the whole scope sit in the totals bar, next to
  the story points total.
- **Jira's changes come in.** A cell you have not typed shows what Jira holds now, re-read every 30
  seconds: when someone logs work and Jira lowers the remaining estimate, the cell follows. A cell you
  typed keeps your value.
- **Nothing reaches Jira until you decide.** Edits land in a private draft. **Sprint Preview** shows
  each value next to what Jira holds now, and publishing writes Original and Remaining to Jira's time
  tracking fields, with your own Jira permissions.

Estimating, drafts, totals and Sprint Preview are free; publishing the estimates to Jira is part of
**Pro** — see [Free and Pro](/#pricing). The [user
guide](/guide/#editing-time-estimates-original--remaining) covers the time cells.

## Frequently asked questions

### What is the difference between original estimate and remaining estimate in Jira?

The original estimate is how long a work item was expected to take when it was planned, and logging
work does not change it. The remaining estimate is how much is left now: Jira lowers it as people log
time, and you can correct it by hand.

### Does logging work change the original estimate in Jira?

No. Logging work adds to Time Spent and lowers the remaining estimate. The original estimate stays as it
was, so you can compare the plan with the time actually taken.

### Why doesn't the remaining estimate change when I change the original estimate?

Once work has been logged on a work item, Jira calculates the remaining estimate from the logged time,
and a new original estimate no longer moves it. Set Time remaining by hand in the Time tracking field,
or use an automation rule that copies one into the other.

### Can you bulk edit the original or remaining estimate in Jira?

No. Atlassian lists Original Estimate, Remaining Estimate and Time Spent among the fields bulk change
cannot edit. Set them one work item at a time, import a CSV with the values in seconds, or use an app
that edits a whole sprint in a table.

### How do I change the remaining estimate without logging time?

Open the work item and select the Time tracking field. Leave Time spent empty, type the new value in
Time remaining, and save.

### How many hours is a day in Jira time tracking?

Eight by default, and a week is five days. A Jira administrator can change both under Settings → Work
items → Time Tracking.
