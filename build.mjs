#!/usr/bin/env node
/**
 * Renders content/ into public/ as a small static site for GitHub Pages.
 *
 * Design notes, because two of these pages are legal documents:
 *
 *  - `public/` is COMMITTED, and the Pages job only publishes it. A build that needs the network
 *    at deploy time is a build that can 404 your privacy policy during an Atlassian review.
 *    The `check` CI job re-renders and diffs, so committed output can't silently drift.
 *  - Every `.md` link in the sources is rewritten via LINK_MAP, and an unmapped one is a BUILD
 *    FAILURE rather than a dead link shipped to a reviewer. The sources live in the app repo and
 *    link to each other by filename; those filenames don't exist here.
 *  - No external requests in the output: no CDN, no fonts, no analytics, no scripts. The privacy
 *    policy promises no tracking, so the page that says so must not load a tracker.
 *  - The landing page is `content/index.html`, a hand-written body fragment: its sections do not
 *    fit Markdown. The other pages are Markdown synced from the app repo (`sync.sh`) and are
 *    rendered unchanged — the layout only adds heading anchors and an "On this page" index.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';

const ROOT = dirname(fileURLToPath(import.meta.url));
const CONTENT = join(ROOT, 'content');
const ASSETS = join(ROOT, 'assets');
const OUT = join(ROOT, 'public');
const ORIGIN = 'https://dsplugins.dev';
// The Marketplace listing by app ID: it redirects to whatever the listing's name makes the URL, so
// a rename never breaks a link. Pages add UTM tags (README → "Links to the Marketplace listing").
const LISTING = 'https://marketplace.atlassian.com/apps/2134578868';
// Other pages about this same app, for the structured data's sameAs and llms.txt (scope-planner
// docs/SEO.md, row B2): the Product Hunt page is public since the launch on 2026-11-27.
const PRODUCT_HUNT = 'https://www.producthunt.com/products/scope-planner-for-jira';
const DEMO_VIDEO = 'https://www.youtube.com/watch?v=Fwu-1fwdugA';
/** The listing with UTM tags, ready for an href. `content` names the place, then the page. */
const listingLink = (content) =>
  `${LISTING}?utm_source=dsplugins.dev&amp;utm_medium=referral&amp;utm_campaign=website&amp;utm_content=${content}`;
const LISTING_FOOTER = listingLink('footer');

/**
 * The header's links. A visitor lands on any page, mostly an article from a search, so the header
 * says what the site is about and leads on from there; Privacy and Terms are in the footer.
 */
const NAV = [
  { label: 'How it works', href: '/#how' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Articles', href: '/articles/', section: 'articles' },
  { label: 'User guide', href: '/guide/', section: 'guide' },
  { label: 'Support', href: '/support/', section: 'support' },
];

/**
 * Links to other products in the same market carry rel="nofollow": a link that recommends or names a
 * rival must not pass it search rank. Same rule as scrum-poker.dev's rule 10 (scope-planner
 * docs/SEO.md, row B9). Markdown links get the attribute here; a hand-written link to a rival without
 * it FAILS the build. Our own listings are not rivals: Scope Planner and the old Estimator.
 */
const OWN_APPS = new Set(['2134578868', '1223067']);
const RIVAL_HOSTS = ['scrumpoker-online.org', 'pointingpoker.com', 'planitpoker.com', 'planningpoker.com',
  'parabol.co', 'crisp.se', 'mountaingoatsoftware.com', 'ricksoft-inc.com', 'xray.app', 'tempo.io'];
function isRival(href) {
  const m = href.match(/^https?:\/\/([^/?#]+)([^?#]*)/i);
  if (!m) return false;
  const host = m[1].toLowerCase();
  const app = host === 'marketplace.atlassian.com' && m[2].match(/^\/apps\/(\d+)/);
  if (app) return !OWN_APPS.has(app[1]);
  return RIVAL_HOSTS.some((rival) => host === rival || host.endsWith(`.${rival}`));
}
function assertRivalsNofollow(html, where) {
  for (const [tag, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)) {
    if (isRival(href.replace(/&amp;/g, '&')) && !/\brel="[^"]*\bnofollow\b/.test(tag)) {
      console.error(`✗ ${where}: a link to another product has no rel="nofollow": ${href}`);
      process.exit(1);
    }
  }
}

/**
 * The stylesheet's URL carries a hash of its content. Pages serves everything with
 * `max-age=600`, so after a deploy a returning browser fetched the new HTML but kept the cached
 * old CSS for up to ten minutes — new markup with no styles for it (seen 2026-10-16: the demo
 * link rendered as a bare indigo link on the dark hero). A new hash is a new URL, never cached.
 */
const CSS = readFileSync(join(ASSETS, 'style.css'));
const CSS_HREF = `/style.css?v=${createHash('sha256').update(CSS).digest('hex').slice(0, 10)}`;

/** Source filename → published path. Extend when a page is added. */
const LINK_MAP = {
  'PRIVACY.md': '/privacy/',
  '../PRIVACY.md': '/privacy/',
  'TERMS.md': '/terms/',
  '../TERMS.md': '/terms/',
  'USER_GUIDE.md': '/guide/',
  'docs/USER_GUIDE.md': '/guide/',
  '../docs/USER_GUIDE.md': '/guide/',
};

/**
 * content file → output dir, nav label, <title>, meta description, and the eyebrow shown above a
 * document's heading. `title` is optional for Markdown pages: their first `# heading` is used.
 */
const PAGES = [
  {
    src: 'index.html',
    out: '.',
    label: 'Scope Planner',
    // "Story points" is what people type into a search box; "sprint estimation" alone is not.
    title: 'Scope Planner – Bulk Story Point & Sprint Estimation for Jira',
    description:
      'Estimate story points and time for a whole Jira sprint, backlog or any JQL in one table. Review every change, then publish to Jira in one pass.',
  },
  {
    src: 'guide.md',
    out: 'guide',
    label: 'User guide',
    eyebrow: 'Documentation',
    description:
      'Scope Planner user guide: setup, the estimation table, drafts, Sprint Preview, publishing, licensing and troubleshooting.',
  },
  {
    src: 'support.md',
    out: 'support',
    label: 'Support',
    eyebrow: 'Help',
    title: 'Scope Planner Support | DSPlugins',
    description:
      'Scope Planner support: email support@dsplugins.dev, support hours, the first-reply target and what to include in a message.',
  },
  {
    src: 'privacy.md',
    out: 'privacy',
    label: 'Privacy',
    eyebrow: 'Legal',
    description:
      'Scope Planner privacy policy: what the app processes, where it is stored, and what it deliberately does not do.',
  },
  {
    src: 'terms.md',
    out: 'terms',
    label: 'Terms',
    eyebrow: 'Legal',
    description: 'Scope Planner terms of use: licensing, responsibilities, warranty and liability.',
  },
  {
    src: 'about.md',
    out: 'about',
    label: 'About',
    eyebrow: 'About',
    nav: false,
    title: 'About DSPlugins | Apps for Jira Cloud',
    description:
      'DSPlugins builds focused apps for Jira Cloud that keep your data where it already lives. Who we are, what we make and how to reach us.',
  },
  // Articles: practical how-tos written for search, with the app in one section near the end. Out of
  // the header nav (`nav: false`); the landing page, the footer and the sitemap link them. `published`
  // is the day an article first went public; its `_Last updated: …_` line is the modified date.
  // `related` is by `out`, and an unknown one FAILS the build. Keep `title` near 60 characters: it is
  // what a search result shows, so it uses the words people search for, not the page's own heading.
  {
    src: 'articles.md',
    out: 'articles',
    label: 'Articles',
    eyebrow: 'Articles',
    nav: false,
    title: 'Articles on Jira estimation and sprint planning | DSPlugins',
    description:
      'Articles on Jira estimation: story points, planning poker, bulk editing, points vs. hours, original vs. remaining, velocity, velocity per assignee, capacity.',
  },
  {
    src: 'articles/bulk-edit-story-points.md',
    out: 'articles/bulk-edit-story-points-in-jira',
    pitch: { img: 'bulk', w: 340, h: 202,
      text: "<strong>A different number for every issue?</strong> <a href=\"/\">Scope Planner</a>, our Jira app, puts the whole sprint in one table: type each issue's points in its row, or set one value on all the rows you tick, then send everything to Jira at once <em>(Pro)</em>.",
      alt: "Scope Planner's bulk bar: one story point value typed once, for every ticked issue." },
    label: 'Bulk-edit story points in Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-10-22',
    title: 'How to Bulk Edit Story Points in Jira: 4 Ways | DSPlugins',
    description:
      'Set story points on many Jira issues at once: bulk change for one shared value, CSV import or a table for different values, with the permissions and limits.',
    related: ['articles/planning-poker-to-jira', 'articles/story-points-in-jira', 'articles/story-points-vs-time-estimates'],
    figures: [
      { section: 'option-4-the-whole-sprint-in-one-table', img: 'shots/highlight-1-whole-sprint', w: 1120, h: 765,
        caption: 'Scope Planner: one row per issue, with 🎯 Story Points, ⏱ Original and ⏳ Remaining on the right and the totals above the table.' },
      { section: 'option-4-the-whole-sprint-in-one-table', after: 'The same value, in bulk', img: 'shots/screenshot-1c-bulk', w: 1120, h: 560,
        caption: 'Tick rows and the bulk bar appears above the table: apply one value to every selected issue, or clear a batch.' },
    ],
  },
  {
    src: 'articles/story-points-vs-time-estimates.md',
    out: 'articles/story-points-vs-time-estimates',
    pitch: { img: 'estimates', w: 340, h: 202,
      text: "<strong>Using both?</strong> <a href=\"/\">Scope Planner</a>, our Jira app, shows story points, original and remaining time side by side for every issue of the sprint, in one table you can edit.",
      alt: "Scope Planner's table: story points, original and remaining time in every row." },
    label: 'Story points vs. time estimates',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-10-22',
    title: 'Story Points vs Hours in Jira: Which to Use | DSPlugins',
    description:
      'Story points or hours in Jira: what Story Points, Original and Remaining Estimate are for, which field the board reads, and whether a point equals hours.',
    related: ['articles/original-vs-remaining-estimate-in-jira', 'articles/story-points-in-jira', 'articles/sprint-velocity-in-jira'],
    figures: [
      { section: 'picking-a-scale-for-story-points', after: 'T-shirt sizes are not numbers', img: 'shots/screenshot-1b-scales', w: 480, h: 470,
        caption: 'Scope Planner’s <b>⚙️ Preferences</b>: each person picks a story-points scale and how time cells step.' },
    ],
  },
  {
    src: 'articles/sprint-velocity-in-jira.md',
    out: 'articles/sprint-velocity-in-jira',
    pitch: { img: 'load', w: 270, h: 188,
      text: "<strong>Planning the next sprint with this number?</strong> <a href=\"/\">Scope Planner</a>, our Jira app, shows the sprint's total against your target velocity <em>(Pro)</em> while you estimate, so you see the overflow before the sprint starts.",
      alt: "Scope Planner: 90 story points against a target of 83.4, in red, and each person's load with a warning on the highest." },
    label: 'Sprint velocity in Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-10-22',
    title: 'How to Calculate Velocity in Jira: Formula & Example | DSPlugins',
    description:
      'How to calculate sprint velocity in Jira: the formula, a worked example, what the Velocity Chart counts, sprint completion rate and scope change.',
    related: ['articles/sprint-capacity-planning-in-jira', 'articles/velocity-per-assignee-in-jira', 'articles/story-points-vs-time-estimates'],
    figures: [
      { section: 'planning-against-velocity-in-one-table', after: 'Auto-calculate', img: 'shots/screenshot-3b-velocity', w: 480, h: 200,
        caption: '<b>🚀 Target Velocity</b> <i>(Pro)</i>: <b>✨ Auto-calculate</b> averages the board’s last five completed sprints.' },
    ],
  },
  {
    src: 'articles/velocity-per-assignee.md',
    out: 'articles/velocity-per-assignee-in-jira',
    pitch: { img: 'load', w: 270, h: 188,
      text: "<strong>Need each person's load before the sprint starts?</strong> In <a href=\"/\">Scope Planner</a>, our Jira app, the workload view <em>(Pro)</em> adds up story points per person while you plan and flags anyone above 1.5 times the average.",
      alt: "Scope Planner's Workload tab: story points per person, with a warning on the highest." },
    label: 'Velocity per assignee in Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-10-30',
    // "Individual velocity" leads: in Search Console (2026-10-21 → 11-16) it was the most common
    // wording of the queries this page showed for, ahead of "per assignee".
    title: 'Individual Velocity in Jira: Velocity per Assignee | DSPlugins',
    description:
      'Jira has no individual velocity report. How to get story points per assignee from a search export, the sprint trap to avoid, and why not to judge people by it.',
    related: ['articles/sprint-velocity-in-jira', 'articles/bulk-edit-story-points-in-jira'],
    figures: [
      { section: 'planned-load-per-person-in-scope-planner', after: 'Workload', img: 'shots/highlight-3-spot-overload', w: 1120, h: 560,
        caption: '<b>Workload</b> tab <i>(Pro)</i>: each person’s Story Points with a bar, and ⚠ on anyone above 1.5× the average.' },
      { section: 'planned-load-per-person-in-scope-planner', after: 'Workload', img: 'shots/screenshot-1d-breakdown', w: 1120, h: 560,
        caption: '<b>Breakdown</b> tab: totals grouped by Epic, Assignee, Label or Type.' },
    ],
  },
  {
    src: 'articles/story-points-in-jira.md',
    out: 'articles/story-points-in-jira',
    pitch: { img: 'picker', w: 278, h: 154,
      text: "<strong>A whole sprint to fill in?</strong> <a href=\"/\">Scope Planner</a>, our Jira app, lists every work item of the sprint in one table: click a cell, pick the points, check the changes, then send them all to Jira at once <em>(Pro)</em>.",
      alt: "Scope Planner: a story points cell open, with the values of the scale under it." },
    label: 'Story points in Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-11-18',
    // Search Console, 2026-10-21 → 11-16: "jira story points", "story points jira", "story points in
    // jira" and "what are story points in jira" drew ~150 impressions to pages written for other questions.
    title: 'Story Points in Jira: What They Are, How to Add Them | DSPlugins',
    description:
      'Story points in Jira: what they are, how to turn estimation on, add points to work items, fix a missing Story Points field and find them with JQL.',
    related: ['articles/planning-poker-to-jira', 'articles/bulk-edit-story-points-in-jira', 'articles/story-points-vs-time-estimates'],
    figures: [
      { section: 'estimating-a-whole-sprints-story-points-at-once', after: 'Detect Fields', img: 'guide/admin-detect', w: 790, h: 640,
        caption: 'Scope Planner’s admin page after <b>🔍 Detect Fields</b>: on this test site two fields could hold story points, so the app asks which one to use.' },
    ],
  },
  {
    src: 'articles/original-vs-remaining-estimate-in-jira.md',
    out: 'articles/original-vs-remaining-estimate-in-jira',
    pitch: { img: 'estimates', w: 340, h: 202,
      text: "<strong>Setting both for a whole sprint?</strong> <a href=\"/\">Scope Planner</a>, our Jira app, has both fields in every row and sets them on many rows at once, which Jira's bulk change cannot do. Everything goes to Jira in one pass <em>(Pro)</em>.",
      alt: "Scope Planner's table: original and remaining time in every row, beside story points." },
    label: 'Original vs remaining estimate in Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-12-09',
    // Promotion plan v2, article 5 (scope-planner docs/SEO.md, "Порядок работ"): the query is
    // "original vs remaining estimate jira", the one topic in the plan where planning-poker apps do not compete.
    title: 'Original vs Remaining Estimate in Jira: How to Set Both | DSPlugins',
    description:
      'Original vs remaining estimate in Jira: what each field means, how logging work changes them, why bulk change can\'t edit them, and how to set both for a sprint.',
    related: ['articles/story-points-vs-time-estimates', 'articles/bulk-edit-story-points-in-jira'],
    figures: [
      { section: 'original-and-remaining-for-a-whole-sprint-in-one-table', img: 'shots/highlight-1-whole-sprint', w: 1120, h: 765,
        caption: 'Scope Planner: <b>⏱ Original</b> and <b>⏳ Remaining</b> in every row, next to 🎯 Story Points, and the totals of both above the table.' },
      { section: 'original-and-remaining-for-a-whole-sprint-in-one-table', after: 'One value on many rows', img: 'shots/screenshot-1c-bulk', w: 1120, h: 560,
        caption: 'Tick rows and the bulk bar appears above the table: <b>⏱ Orig</b> and <b>⏳ Rem</b> set one value on every selected issue, and <b>Delete Estimates ▾</b> clears a batch.' },
    ],
  },
  {
    src: 'articles/sprint-capacity-planning-in-jira.md',
    out: 'articles/sprint-capacity-planning-in-jira',
    pitch: { img: 'load', w: 270, h: 188,
      text: "<strong>Want Jira to keep the count?</strong> <a href=\"/\">Scope Planner</a>, our Jira app, shows the sprint's points against your capacity while you estimate, and flags anyone above 1.5 times the average load <em>(both Pro)</em>.",
      alt: "Scope Planner: 90 story points against a target of 83.4, in red, and each person's load with a warning on the highest." },
    label: 'Sprint capacity planning in Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-12-10',
    // Promotion plan v2, article 6 (scope-planner docs/SEO.md, "Порядок работ"): the query is
    // "jira sprint capacity planning", which Search Console already showed; it leads to Workload and target velocity (Pro).
    title: 'Sprint Capacity Planning in Jira in 15 Minutes | DSPlugins',
    description:
      'Sprint capacity planning in Jira: turn velocity into capacity for the next sprint, adjust for days off, fill the sprint and check each person\'s load.',
    related: ['articles/sprint-velocity-in-jira', 'articles/velocity-per-assignee-in-jira'],
    figures: [
      { section: 'capacity-planning-in-one-table', after: 'load, flagged', img: 'shots/highlight-3-spot-overload', w: 1120, h: 560,
        caption: 'Scope Planner: 90 story points against a target of 83.4, in red, and the <b>Workload</b> tab <i>(Pro)</i> with ⚠ on the one person above 1.5× the average.' },
    ],
  },
  {
    src: 'articles/planning-poker-to-jira.md',
    out: 'articles/planning-poker-to-jira',
    pitch: { img: 'preview', w: 340, h: 193,
      text: "<strong>One table beside the voting room.</strong> In <a href=\"/\">Scope Planner</a>, our Jira app, you click each agreed number in its issue's row, see exactly what will change, and send the whole session to Jira in one pass <em>(Pro)</em>.",
      alt: "Scope Planner's Sprint Preview: each story point value and what it does in Jira." },
    label: 'From planning poker to Jira',
    eyebrow: 'Articles',
    nav: false,
    published: '2026-12-11',
    // Promotion plan v2, article 7 (scope-planner docs/SEO.md, "Порядок работ"): getting planning poker
    // estimates into Jira, the bridge with scrum-poker.dev; it leads to drafts, Sprint Preview and publishing (Pro).
    title: 'Planning Poker to Jira: Getting Estimates into Issues | DSPlugins',
    description:
      'How to get planning poker estimates into Jira: settle the field first, record each agreed number before the next issue, and check the total at the end.',
    related: ['articles/bulk-edit-story-points-in-jira', 'articles/sprint-capacity-planning-in-jira'],
    figures: [
      { section: 'faster-one-draft-one-publish', after: 'Review, then publish', img: 'shots/highlight-2-review-before-jira', w: 1120, h: 650,
        caption: '<b>🚀 Sprint Preview</b> after a session: eight agreed numbers, six new to Jira and two that replace what it holds, each with a tick box, before <b>✅ Apply Estimates to Jira</b> <i>(Pro)</i>.' },
    ],
  },
];

const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

// Rewrite .md hrefs at the token level — safer than regexing rendered HTML, and it lets an
// unmapped link fail loudly instead of shipping.
const unmapped = [];
const figureErrors = [];
const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const hrefIndex = token.attrIndex('href');
  if (hrefIndex >= 0) {
    const href = token.attrs[hrefIndex][1];
    if (isRival(href)) token.attrSet('rel', 'nofollow');
    if (/\.md($|[#?])/i.test(href)) {
      const [path, hash = ''] = href.split(/(?=[#?])/);
      const mapped = LINK_MAP[path];
      if (mapped) {
        token.attrs[hrefIndex][1] = mapped + hash;
      } else {
        unmapped.push({ page: env.page, href });
      }
    }
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

/**
 * GitHub-compatible heading slugs, so a `#section` link written against the source on GitHub or
 * GitLab still lands here: lowercase, drop everything but letters, digits, spaces and hyphens,
 * then spaces → hyphens. Duplicates get `-1`, `-2`, … like GitHub's.
 */
function slugify(text, seen) {
  const base = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s/g, '-');
  let slug = base || 'section';
  for (let n = 1; seen.has(slug); n += 1) slug = `${base}-${n}`;
  seen.add(slug);
  return slug;
}

// Give h2/h3 an id and a hover anchor, and collect the h2s into env.toc for the page index.
md.core.ruler.push('heading_ids', (state) => {
  const seen = new Set();
  const toc = [];
  const { tokens } = state;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type !== 'heading_open' || (t.tag !== 'h2' && t.tag !== 'h3')) continue;
    const inline = tokens[i + 1];
    const text = inline.children
      .filter((c) => c.type === 'text' || c.type === 'code_inline')
      .map((c) => c.content)
      .join('');
    const id = slugify(text, seen);
    t.attrSet('id', id);
    t.meta = { anchor: id };
    if (t.tag === 'h2') toc.push({ id, text: text.trim() });
  }
  state.env.toc = toc;
});
md.renderer.rules.heading_close = (tokens, idx, options, _env, self) => {
  const open = tokens[idx - 2];
  const anchor = open?.meta?.anchor
    ? `<a class="anchor" href="#${open.meta.anchor}" aria-label="Link to this section">#</a>`
    : '';
  return anchor + self.renderToken(tokens, idx, options);
};

// Wide tables scroll inside their own framed box; the page body never scrolls sideways.
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';

/**
 * Screenshots placed into the synced user guide. The guide's Markdown is the app repo's and stays
 * exactly as synced, so each figure names its section (the heading id) and a phrase from the
 * top-level block it goes after — omitted, the section's first block. A section or phrase that a
 * re-sync removed FAILS the build instead of dropping the figure silently, like LINK_MAP.
 * Images: assets/static/{guide,shots}/, made by shots.mjs. Sizes are the images' CSS px (2× files).
 */
const GUIDE_FIGURES = [
  { section: '1-what-scope-planner-does', img: 'guide/overview', w: 1185, h: 455,
    caption: 'Scope Planner inside Jira: a tab on the project, the whole sprint in one table.' },
  { section: 'editing-time-estimates-original--remaining', img: 'guide/time-cells', w: 445, h: 230,
    caption: '⏱ Original and ⏳ Remaining: type a value, or step with <b>+</b> / <b>−</b> by your time unit (§10).' },
  { section: 'draft-values-vs-current-values', after: 'Cells you have actually changed', img: 'guide/draft-rows', w: 1120, h: 320,
    caption: 'Cells you changed are highlighted — the bar at their left edge, here PAY-385 and PAY-388 — so you see at a glance what a publish would write.' },
  { section: '9-drafts-private-team-and-the-lifecycle-between-them', after: 'Only the private draft can be edited', img: 'guide/private-vs-team', w: 1120, h: 214,
    caption: 'The same toolbar on your private draft (<b>● Private Draft</b>, <b>↑ Share with Team</b>) and on the team draft (<b>◈ Shared Draft</b>, read-only, <b>📋 Copy to My Private Draft</b>).' },
  { section: '91-a-draft-has-a-status-and-it-changes', img: 'guide/publish-flow', w: 1120, h: 100,
    caption: 'The last step names the copy it writes: Sprint Preview from <b>● My Draft</b> → Jira.' },
  { section: '94--who-can-see-a-team-draft', img: 'guide/drafts-visibility', w: 1120, h: 105,
    caption: 'The <b>🗂 Drafts</b> screen states the rule: your private drafts, plus every team draft on a scope whose projects you can browse — all of them.' },
  { section: '95-sharing-and-merging', img: 'guide/share-button', w: 360, h: 100,
    caption: '<b>↑ Share with Team</b>, in the draft toolbar.' },
  { section: '96-copying-the-team-draft-into-yours', img: 'guide/copy-team', w: 1120, h: 150,
    caption: 'Reading the team draft, <b>📋 Copy to My Private Draft</b> starts the copy into yours — the banner says so too.' },
  { section: '97-staying-in-sync', img: 'guide/team-updated', w: 480, h: 45,
    caption: 'The team draft’s toolbar says who updated it and when; the app checks for a newer one every 30 seconds.' },
  { section: '98-deleting', img: 'guide/delete-faces', w: 680, h: 124,
    caption: 'Delete names the copy it deletes: <b>🗑 Delete My Draft</b> on yours, <b>🗑 Delete Team Draft</b> on the team draft — shown here on the Sprint Preview screen, which offers it too.' },
  { section: '12-csv-export-pro', img: 'guide/export-csv', w: 680, h: 45,
    caption: '<b>📥 Export CSV</b> <i>(Pro)</i>, at the left of the totals bar.' },
  { section: '13-licensing', img: 'guide/pro-badges', w: 1120, h: 235,
    caption: 'Pro features carry a <b>PRO</b> badge — here 📥 Export CSV and the Workload tab. Without a subscription or trial they are locked; estimating, drafts and Sprint Preview keep working.' },
  { section: '14-data-privacy--gdpr', img: 'guide/retention', w: 790, h: 170,
    caption: '<b>Draft Retention Policy</b> on the admin page: drafts and publish records expire after this many days — 30 by default.' },
  { section: '15-troubleshooting', img: 'guide/on-no-screen', w: 700, h: 370,
    caption: 'One cause from this table, seen on the admin page: Detect Fields flags the T-shirt field <i>⚠ On no screen</i> — Jira will not accept T-shirt values until an admin adds it to the edit screens.' },
  { section: '2-opening-the-app', after: 'Sprint action', img: 'guide/sprint-menu', w: 715, h: 150,
    caption: 'A sprint’s <b>⋯</b> menu → <b>Scope Planner</b> opens the app on that one sprint.' },
  { section: '3-first-time-setup-jira-admins', after: 'cannot load its settings', img: 'guide/admin-page', w: 790, h: 1290,
    caption: 'The admin page: <b>✨ Auto-detect Field Mappings</b> at the top, then Field Mappings, Draft Retention Policy and Default Estimation Scales. Nothing applies until <b>💾 Save Configuration</b>.' },
  { section: '3-first-time-setup-jira-admins', after: 'Detect Fields', img: 'guide/admin-detect', w: 790, h: 640,
    caption: 'After <b>🔍 Detect Fields</b>: a suggestion for every role, each with a badge — <i>Detected</i>, <i>2 matches</i> where more than one field fits (pick from the dropdown), or a warning such as <i>On no screen</i>. <b>✓ Apply to form</b> copies them into the form; <b>Save</b> still has to be pressed.' },
  { section: '4-choosing-your-scope', after: 'Scope Builder', img: 'guide/scope-builder', w: 1120, h: 360,
    caption: '<b>🗂️ Scope Builder</b>: choose a project, then an active or future sprint — or plan the backlog. The builder writes the JQL and runs it.' },
  { section: '5-the-estimation-table', after: 'Each issue is one row', img: 'shots/highlight-1-whole-sprint', w: 1120, h: 765,
    caption: 'One row per issue: 🎯 Story Points, ⏱ Original and ⏳ Remaining on the right, the totals bar above the table, the status bar at the top.' },
  { section: 'editing-story-points-numeric-scales', after: 'Click the value', img: 'guide/sp-picker', w: 1120, h: 170,
    caption: 'Click a value: the input opens with your scale’s preset chips — here Modified Fibonacci. Click a chip, or type and press <b>Enter</b>.' },
  { section: 'estimation-history-pro', img: 'shots/screenshot-3c-history', w: 660, h: 380,
    caption: 'The <b>⏱</b> history <i>(Pro)</i>: who changed the issue’s estimates, when, and from/to what — read from the Jira changelog.' },
  { section: '6-bulk-actions', after: 'asks for confirmation', img: 'shots/screenshot-1c-bulk', w: 1120, h: 560,
    caption: 'Tick rows and the bulk bar appears above the table: apply one value to every selected issue, or clear a batch.' },
  { section: '7-totals--breakdown', after: 'Workload tab', img: 'shots/screenshot-1d-breakdown', w: 1120, h: 560,
    caption: '<b>Breakdown</b> tab: totals grouped by Epic, Assignee, Label or Type.' },
  { section: '7-totals--breakdown', after: 'Workload tab', img: 'shots/highlight-3-spot-overload', w: 1120, h: 560,
    caption: '<b>Workload</b> tab <i>(Pro)</i>: each person’s Story Points with a bar, and ⚠ on anyone above 1.5× the average.' },
  { section: '8-column-visibility--csv-columns', after: 'show/hide', img: 'shots/screenshot-3d-csv-columns', w: 450, h: 420,
    caption: '<b>⚙️ Columns</b>: <i>Visible</i> and <i>CSV</i> are separate checkboxes for every column.' },
  { section: '92-the-status-bar', after: 'Private Draft', img: 'guide/status-bar', w: 1120, h: 125,
    caption: 'The status bar describes the copy on screen: <b>● Private Draft</b>, how many rows differ from Jira, and whether it is saved.' },
  { section: '93-reading-the-team-draft', img: 'shots/screenshot-2c-team-draft', w: 1120, h: 355,
    caption: 'Reading the team draft: <b>◈ Shared Draft</b>, read-only, with <b>📋 Copy to My Private Draft</b> and <b>● Back to My Draft</b>.' },
  { section: '99-finding-drafts-again--the--drafts-screen', img: 'guide/drafts-screen', w: 1120, h: 215,
    caption: '<b>🗂 Drafts</b>: your private drafts and the team drafts you can see, each with Open, Rename, Renew and Delete.' },
  { section: '10-preferences-per-user', after: 'Target Velocity', img: 'shots/screenshot-1b-scales', w: 480, h: 470,
    caption: '<b>⚙️ Preferences</b>: the Story Points scale and time stepping you choose here are yours alone.' },
  { section: '10-preferences-per-user', after: 'Target Velocity', img: 'shots/screenshot-3b-velocity', w: 480, h: 200,
    caption: '<b>🚀 Target Velocity</b> <i>(Pro)</i>: <b>✨ Auto-calculate</b> averages the board’s last five completed sprints.' },
  { section: '11-sprint-preview--publishing', after: 'shows every issue', img: 'shots/highlight-2-review-before-jira', w: 1120, h: 650,
    caption: '<b>🚀 Sprint Preview</b>: your draft, what Jira holds now, and what Jira will hold after applying — each row marked <i>+ Adds to Jira</i> or <i>⇄ Overwrites Jira</i>.' },
  { section: '11-sprint-preview--publishing', after: 'Publish Team Draft', img: 'shots/screenshot-2d-publish', w: 1120, h: 560,
    caption: 'Publishing the team draft: the same screen, with <b>✅ Apply Team Draft to Jira</b>.' },
  { section: '11-sprint-preview--publishing', after: 'The result screen reports', img: 'guide/publish-result', w: 1120, h: 215,
    caption: 'After a publish: <b>✅ 8 succeeded</b>, and every row now matches Jira.' },
];

const stripTags = (s) => s.replace(/<[^>]+>/g, '');

/** Top-level blocks of a token stream: [start, end] indices, the heading id, and the block's text. */
function topBlocks(tokens) {
  const blocks = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.level !== 0 || t.nesting === -1) continue;
    let end = i;
    if (t.nesting === 1) {
      for (let depth = 0, j = i; j < tokens.length; j += 1) {
        depth += tokens[j].nesting;
        if (depth === 0) { end = j; break; }
      }
    }
    const text = tokens.slice(i, end + 1).map((x) => x.content || '').join(' ');
    const heading = t.type === 'heading_open' ? { id: t.attrGet('id'), level: Number(t.tag[1]) } : null;
    blocks.push({ start: i, end, text, heading });
    i = end;
  }
  return blocks;
}

// Runs after heading_ids, so sections are known by the ids the page renders.
md.core.ruler.push('guide_figures', (state) => {
  const figures = state.env.figures;
  if (!figures) return;
  const blocks = topBlocks(state.tokens);
  const inserts = [];
  state.env.placed = [];
  for (const fig of figures) {
    const h = blocks.findIndex((b) => b.heading?.id === fig.section);
    if (h < 0) { state.env.figureErrors.push(`no section #${fig.section}`); continue; }
    const level = blocks[h].heading.level;
    let stop = blocks.findIndex((b, k) => k > h && b.heading && b.heading.level <= level);
    if (stop < 0) stop = blocks.length;
    const section = blocks.slice(h + 1, stop).filter((b) => !b.heading);
    const target = fig.after ? section.find((b) => b.text.includes(fig.after)) : section[0];
    if (!target) { state.env.figureErrors.push(`#${fig.section}: no block containing "${fig.after}"`); continue; }
    const id = fig.img.split('/').pop();
    const src = `/assets/${fig.img}.webp`;
    const alt = escapeHtml(stripTags(fig.caption));
    const html = `<figure class="doc-fig" id="figref-${id}">
  <a href="#fig-${id}" aria-label="Open full size"><img src="${src}" width="${fig.w}" height="${fig.h}" loading="lazy" decoding="async" alt="${alt}"></a>
  <figcaption>${fig.caption}</figcaption>
</figure>\n`;
    inserts.push({ at: target.end + 1, order: inserts.length, html });
    state.env.placed.push({ id, src, fig, alt });
  }
  // Back to front, so earlier indices stay valid; equal positions keep the table's order.
  inserts.sort((a, b) => b.at - a.at || b.order - a.order);
  for (const ins of inserts) {
    const tok = new state.Token('html_block', '', 0);
    tok.content = ins.html;
    tok.block = true;
    state.tokens.splice(ins.at, 0, tok);
  }
});

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** First `# heading` of a Markdown page. */
function extractTitle(source, fallback) {
  const m = source.match(/^#\s+(.+?)\s*$/m);
  return m ? m[1].replace(/[*_`]/g, '') : fallback;
}

const hrefOf = (p) => (p.out === '.' ? '/' : `/${p.out}/`);

/**
 * The partner logo (app repo: docs/branding/partner-logo-144.svg), inlined so the header costs no
 * request. The aura is flattened to a translucent disc: a gradient needs an id, and the mark
 * appears twice per page. At 28px the difference is invisible.
 */
const PARTNER_MARK = `<svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#0F172A"/>
        <circle cx="32" cy="32" r="19" fill="#FBBF24" opacity=".2"/>
        <g fill="#FBBF24"><circle cx="32" cy="32" r="11"/>${[0, 45, 90, 135, 180, 225, 270, 315]
          .map((a) => `<path d="M32,16.5 L30.2,6 A1.8,1.8 0 0 1 33.8,6 Z" transform="rotate(${a} 32 32)"/>`)
          .join('')}</g>
      </svg>`;

/** The app's own icon, the one the Marketplace listing shows: a visitor meets the same mark there. */
const APP_MARK = `<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#4F46E5"/>${[16, 29, 42]
  .map((y) => `<rect x="11" y="${y}" width="26" height="9" rx="4.5" fill="#fff" opacity=".45"/><rect x="43" y="${y}" width="10" height="9" rx="3" fill="#fff"/>`)
  .join('')}</svg>`;

/**
 * schema.org data for search engines, as one JSON-LD block per page. A data block, not a script:
 * the browser never executes it, so "no scripts" above still holds.
 *
 * Deliberately absent: `offers` and `aggregateRating`. Prices live on the Marketplace and there are
 * no reviews yet; inventing either would be a false claim. Without them Google shows no rich
 * result for the app, and Search Console may list the item as incomplete — that is expected.
 *
 * The FAQ is read from the landing page's own <details> blocks, so the two cannot disagree; a
 * landing page whose FAQ markup changed shape FAILS the build instead of shipping an empty one.
 */
const ORG = {
  '@type': 'Organization',
  '@id': `${ORIGIN}/#org`,
  name: 'DSPlugins',
  url: `${ORIGIN}/`,
  logo: `${ORIGIN}/assets/favicon.svg`,
  email: 'support@dsplugins.dev',
  sameAs: [
    'https://marketplace.atlassian.com/vendors/1218450/',
    'https://www.youtube.com/@dsplugins',
    'https://github.com/dsplugins',
  ],
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

/** A source's `_Last updated: 30 October 2026_` line as an ISO date; undefined when it has none. */
function lastUpdated(source) {
  const m = source.match(/^_Last updated: (\d{1,2}) (\w+) (\d{4})_$/m);
  if (!m) return undefined;
  const month = MONTHS.indexOf(m[2]) + 1;
  if (!month) {
    console.error(`✗ Unreadable date in a "Last updated" line: ${m[0]}`);
    process.exit(1);
  }
  return `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/** A Markdown article's "## Frequently asked questions" as FAQPage entries: `###` is the question. */
function faqFromMarkdown(source) {
  const section = source.split(/^## Frequently asked questions\s*$/m)[1]?.split(/^## /m)[0];
  if (!section) return null;
  const plain = (s) =>
    s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
  return section
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const [q, ...a] = block.split('\n');
      return {
        '@type': 'Question',
        name: plain(q),
        acceptedAnswer: { '@type': 'Answer', text: plain(a.join(' ')) },
      };
    });
}

function faqFrom(html) {
  const items = [...html.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map(
    ([, q, a]) => ({
      '@type': 'Question',
      name: stripTags(q).replace(/\s+/g, ' ').trim(),
      acceptedAnswer: { '@type': 'Answer', text: stripTags(a).replace(/\s+/g, ' ').trim() },
    }),
  );
  if (!items.length) {
    console.error('✗ No FAQ <details> found in content/index.html — fix faqFrom() in build.mjs.');
    process.exit(1);
  }
  return items;
}

function structuredData(page, title, description, mainHtml) {
  const url = `${ORIGIN}${hrefOf(page)}`;
  const graph =
    page.out === '.'
      ? [
          ORG,
          { '@type': 'WebSite', '@id': `${ORIGIN}/#site`, url: `${ORIGIN}/`, name: 'DSPlugins', publisher: { '@id': ORG['@id'] } },
          {
            '@type': 'SoftwareApplication',
            '@id': `${ORIGIN}/#app`,
            name: 'Scope Planner',
            alternateName: 'Scope Planner for Jira',
            description,
            url,
            image: `${ORIGIN}/assets/og-banner.png`,
            applicationCategory: 'BusinessApplication',
            applicationSubCategory: 'Agile estimation',
            operatingSystem: 'Jira Cloud',
            softwareHelp: { '@type': 'CreativeWork', url: `${ORIGIN}/guide/` },
            installUrl: LISTING,
            sameAs: [LISTING, PRODUCT_HUNT],
            publisher: { '@id': ORG['@id'] },
          },
          { '@type': 'FAQPage', '@id': `${url}#faq`, url, mainEntity: faqFrom(mainHtml) },
        ]
      : [
          page.published
            ? {
                '@type': 'Article',
                '@id': url,
                url,
                headline: title.replace(/ \| DSPlugins$/, ''),
                inLanguage: 'en',
                description,
                datePublished: page.published,
                ...(page.updated ? { dateModified: page.updated } : {}),
                image: `${ORIGIN}/assets/og-banner.png`,
                author: { '@id': ORG['@id'] },
                publisher: ORG,
                isPartOf: { '@id': `${ORIGIN}/#site` },
              }
            : {
                '@type': 'WebPage',
                '@id': url,
                url,
                name: title,
                description,
                isPartOf: { '@id': `${ORIGIN}/#site` },
                about: { '@id': `${ORIGIN}/#app` },
              },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { name: 'Scope Planner', item: `${ORIGIN}/` },
              ...(page.out.startsWith('articles/') ? [{ name: 'Articles', item: `${ORIGIN}/articles/` }] : []),
              { name: page.label, item: url },
            ].map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })),
          },
          ...(page.faq ? [{ '@type': 'FAQPage', '@id': `${url}#faq`, url, mainEntity: page.faq }] : []),
        ];
  // `<` escaped so no string in the data can close the <script> element early.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function layout({ page, title, description, mainHtml, here }) {
  const links = NAV.map(({ label, href, section }) => {
    const current = section && here === section ? ' aria-current="page"' : section && here?.startsWith(`${section}/`) ? ' aria-current="true"' : '';
    return `<a href="${href}"${current}>${label}</a>`;
  });
  const place = !here ? '404' : here === '.' ? 'home' : here.split('/').pop();
  const year = new Date().getUTCFullYear();
  const canonical = page ? `${ORIGIN}${hrefOf(page)}` : null;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#4f46e5">
${canonical ? `<link rel="canonical" href="${canonical}">\n` : ''}<meta property="og:type" content="${page?.published ? 'article' : 'website'}">${
  page?.published ? `\n<meta property="article:published_time" content="${page.published}">` : ''
}${page?.updated && page.published ? `\n<meta property="article:modified_time" content="${page.updated}">` : ''}
<meta property="og:site_name" content="DSPlugins">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
${canonical ? `<meta property="og:url" content="${canonical}">\n` : ''}<meta property="og:image" content="${ORIGIN}/assets/og-banner.png">
<meta property="og:image:width" content="1120">
<meta property="og:image:height" content="548">
<meta property="og:image:alt" content="Scope Planner — bulk sprint estimation for Jira Cloud">
<meta name="twitter:card" content="summary_large_image">${page ? `\n<script type="application/ld+json">${structuredData(page, title, description, mainHtml)}</script>` : ''}
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${CSS_HREF}">
</head>
<body${here === '.' ? ' class="home"' : ''}>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site">
    <div class="wrap bar">
      <a class="brand" href="/">
        ${APP_MARK}
        <span class="brand-text"><b>Scope Planner</b> <small>Estimation app for Jira</small></span>
      </a>
      <nav class="nav" aria-label="Site">
        ${links.join('\n        ')}
      </nav>
      <a class="btn btn-sm header-cta" href="${listingLink(`header_${place}`)}" aria-label="Try it free on Atlassian Marketplace">Try it free<span class="cta-where"> on Atlassian Marketplace</span></a>
      <details class="menu">
        <summary aria-label="Menu"><span></span></summary>
        <nav aria-label="Site (mobile)">
          ${links.join('\n          ')}
          <a href="mailto:support@dsplugins.dev">support@dsplugins.dev</a>
        </nav>
      </details>
    </div>
  </header>
  <main id="main">
${mainHtml}
  </main>
  <footer class="site">
    <div class="wrap">
      <div class="foot-grid">
        <div class="foot-brand">
          <a class="brand" href="/">
          ${PARTNER_MARK}
            <span>DSPlugins</span>
          </a>
          <p>Focused apps for Jira Cloud that keep your data where it already lives. Built on
             Atlassian Forge — no external servers, no data egress, no tracking.</p>
        </div>
        <div>
          <h2>Product</h2>
          <a href="/">Scope Planner</a>
          <a href="/guide/">User guide</a>
          <a href="/articles/">Articles</a>
          <a href="/#pricing">Free and Pro</a>
          <a href="${LISTING_FOOTER}">Atlassian Marketplace</a>
          <a href="https://www.youtube.com/watch?v=Fwu-1fwdugA" target="_blank" rel="noopener noreferrer">Demo video ↗</a>
        </div>
        <div>
          <h2>Help</h2>
          <a href="/support/">Support</a>
          <a href="/about/">About DSPlugins</a>
          <a href="mailto:support@dsplugins.dev">support@dsplugins.dev</a>
        </div>
        <div>
          <h2>Legal</h2>
          <a href="/privacy/">Privacy policy</a>
          <a href="/terms/">Terms of use</a>
        </div>
      </div>
      <div class="foot-base">
        <p>&copy; ${year} DSPlugins &middot; This site sets no cookies and loads nothing from
           anywhere else.</p>
        <p class="fineprint">Scope Planner is a Jira Cloud app built on Atlassian Forge. Jira and
           Atlassian are trademarks of Atlassian Pty Ltd, used here only to identify the platform the
           app runs on.</p>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

/**
 * The product, once, at the moment an article has given its short answer: a sentence about this
 * article's own job, a link to the listing and a readable piece of the real screen. It is set as the
 * article's text, not as a banner: people skip what looks like an ad (nngroup.com, Banner Blindness
 * Revisited). An article without one FAILS the build, so no way into the site can miss it.
 */
function withPitch(page, bodyHtml) {
  const { pitch } = page;
  const at = bodyHtml.indexOf('<h2');
  if (!pitch || at < 0) {
    console.error(`✗ ${page.src}: an article needs a \`pitch\` and a first ## heading to stand before.`);
    process.exit(1);
  }
  const slug = page.out.split('/').pop();
  // The owner's rule: a text published for the app has plain characters only.
  const odd = `${pitch.text}${pitch.alt}`.match(/[^\x20-\x7e]/);
  if (odd) {
    console.error(`✗ ${page.src}: the pitch holds "${odd[0]}"; use plain characters only.`);
    process.exit(1);
  }
  const html = `<aside class="pitch" aria-label="Scope Planner, our Jira app">
  <div>
    <p>${pitch.text}</p>
    <p class="pitch-go"><a href="${listingLink(`intro_${slug}`)}">Try it free on Atlassian Marketplace</a> <span>Free for Jira sites of up to 10 users, with a free trial for larger ones.</span></p>
  </div>
  <img src="/assets/pitch/${pitch.img}.webp" width="${pitch.w}" height="${pitch.h}" decoding="async" alt="${escapeHtml(pitch.alt)}">
</aside>\n`;
  return bodyHtml.slice(0, at) + html + bodyHtml.slice(at);
}

/** A synced Markdown document: a header band, an "On this page" index, then the prose. */
function documentMain({ page, bodyHtml, toc, placed = [] }) {
  let rest = bodyHtml;
  const h1 = rest.match(/^\s*<h1>([\s\S]*?)<\/h1>\n?/);
  const heading = h1 ? h1[1] : escapeHtml(page.label);
  if (h1) rest = rest.slice(h1[0].length);
  // "_Last updated: …_" directly under the heading belongs in the header band, not the prose.
  let meta = '';
  const updated = rest.match(/^\s*<p><em>(Last updated[^<]*)<\/em><\/p>\n?/);
  if (updated) {
    meta = `\n        <p class="doc-meta">${updated[1]}</p>`;
    rest = rest.slice(updated[0].length);
  }
  const tocList = `<ol>
            ${toc.map((t) => `<li><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`).join('\n            ')}
          </ol>`;
  // Two copies of the index, one per breakpoint: a sticky sidebar that is always open, and a
  // collapsed <details> above the prose on narrow screens. One <details> cannot be open on one
  // and closed on the other without a script.
  const aside = toc.length
    ? `
      <aside class="toc" aria-label="On this page">
        <nav class="toc-side">
          <p class="toc-title">On this page</p>
          ${tocList}
        </nav>
        <details class="toc-fold">
          <summary>On this page</summary>
          ${tocList}
        </details>
      </aside>`
    : '';
  const isArticle = page.out.startsWith('articles/');
  if (isArticle) meta += `\n        <p class="doc-meta">By <a href="/about/">DSPlugins</a>, the team behind <a href="/">Scope Planner</a>, a Jira app for estimating a whole sprint in one table</p>`;
  if (isArticle) rest = withPitch(page, rest);
  const eyebrow = isArticle ? `<a href="/articles/">${escapeHtml(page.eyebrow)}</a>` : escapeHtml(page.eyebrow);
  const related = (page.related ?? []).map((out) => {
    const r = PAGES.find((p) => p.out === out);
    if (!r) {
      console.error(`✗ ${page.src}: related page "${out}" is not in PAGES.`);
      process.exit(1);
    }
    return `<li><a href="${hrefOf(r)}">${escapeHtml(r.label)}</a></li>`;
  });
  const relatedHtml = related.length
    ? `
        <aside class="related" aria-label="Related articles">
          <p class="toc-title">Related articles</p>
          <ul>
            ${related.join('\n            ')}
          </ul>
        </aside>`
    : '';
  return `    <div class="doc-head${isArticle ? ' doc-head-article' : ''}">
      <div class="wrap">
        <p class="eyebrow">Scope Planner &middot; ${eyebrow}</p>
        <h1>${heading}</h1>${meta}
      </div>
    </div>
    <div class="wrap doc${toc.length ? '' : ' no-toc'}">${aside}
      <article class="prose">
${rest}${relatedHtml}
        <p class="to-top"><a href="#main">Back to top ↑</a></p>
      </article>
    </div>${placed
      .map(
        (p) => `
    <div class="lightbox" id="fig-${p.id}" role="dialog" aria-label="${p.alt}">
      <a class="lb-backdrop" href="#figref-${p.id}" tabindex="-1" aria-hidden="true"></a>
      <figure>
        <img src="${p.src}" width="${p.fig.w}" height="${p.fig.h}" loading="lazy" decoding="async" alt="${p.alt}">
        <figcaption>${p.fig.caption}</figcaption>
        <a class="lb-close" href="#figref-${p.id}" aria-label="Close">×</a>
      </figure>
    </div>`,
      )
      .join('')}`;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const known = new Set(PAGES.map((p) => p.src));
const sources = [...readdirSync(CONTENT), ...readdirSync(join(CONTENT, 'articles')).map((f) => `articles/${f}`)];
for (const f of sources) {
  if (/\.(md|html)$/.test(f) && !known.has(f)) {
    console.error(`✗ content/${f} is not listed in PAGES — it would not be published.`);
    process.exit(1);
  }
}

for (const page of PAGES) {
  const source = readFileSync(join(CONTENT, page.src), 'utf8');
  page.updated = lastUpdated(source);
  if (page.published) page.faq = faqFromMarkdown(source);
  let mainHtml;
  let title = page.title;
  if (page.src.endsWith('.html')) {
    mainHtml = source;
  } else {
    const env = { page: page.src, figures: page.src === 'guide.md' ? GUIDE_FIGURES : (page.figures ?? null), figureErrors };
    const bodyHtml = md.render(source, env);
    title ??= `${extractTitle(source, page.label)} | DSPlugins`;
    mainHtml = documentMain({ page, bodyHtml, toc: env.toc, placed: env.placed });
  }
  page.resolvedTitle = title;
  const dir = page.out === '.' ? OUT : join(OUT, page.out);
  mkdirSync(dir, { recursive: true });
  const html = layout({ page, title, description: page.description, mainHtml, here: page.out });
  assertRivalsNofollow(html, page.src);
  writeFileSync(join(dir, 'index.html'), html);
}

if (figureErrors.length) {
  console.error('✗ Guide figures that no longer fit the synced guide — fix GUIDE_FIGURES in build.mjs:');
  for (const e of figureErrors) console.error(`    ${e}`);
  process.exit(1);
}

if (unmapped.length) {
  console.error('✗ Unmapped .md links — add them to LINK_MAP in build.mjs:');
  for (const u of unmapped) console.error(`    ${u.page} → ${u.href}`);
  process.exit(1);
}

/**
 * Crawl hints. <lastmod> comes only from a source's own `_Last updated: …_` line: the CI `check` job
 * re-renders and diffs, so a date from the build or a shallow checkout's git history would make
 * committed output drift by itself.
 */
// Google Search Console ownership proof for the https://dsplugins.dev/ property (account
// dsplugins@gmail.com, 2026-10-22). Search Console re-checks it: removing it unverifies the site.
// It is a file, not a meta tag or a script, so it costs visitors nothing.
const GOOGLE_VERIFICATION = 'google9b7280b4081c83ac.html';
writeFileSync(join(OUT, GOOGLE_VERIFICATION), `google-site-verification: ${GOOGLE_VERIFICATION}`);

// IndexNow ownership key (Bing, Yandex, Seznam): public by design, it only proves that whoever pings
// about these URLs controls the site. `npm run indexnow` sends the sitemap's URLs after a deploy.
const INDEXNOW_KEY = '59a3ad089cd8fc5aa5899a547f9b24ee';
writeFileSync(join(OUT, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);

writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((p) => `  <url><loc>${ORIGIN}${hrefOf(p)}</loc>${p.updated ? `<lastmod>${p.updated}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`,
);

/**
 * llms.txt: a plain-text fact sheet for AI assistants (the llmstxt.org layout). The page list comes from
 * PAGES, like the sitemap, so a new article cannot be left out; the facts are the ones the landing page,
 * the user guide and the Terms already state, and the pricing numbers are left to the Marketplace so
 * this file cannot drift from the price. Not a visitor-facing link, so the listing URL carries no UTM
 * tags: an assistant copies it into its answer, and a clean address is the better one to be quoted.
 */
const llmsLine = (p) => `- [${p.resolvedTitle.replace(/ \| DSPlugins$/, '')}](${ORIGIN}${hrefOf(p)}): ${p.description}`;
const llmsGroup = (pick) => PAGES.filter(pick).map(llmsLine).join('\n');
const llms = `# DSPlugins: Scope Planner for Jira Cloud

> DSPlugins makes Scope Planner, a Jira Cloud app built on Atlassian Forge. It puts every issue of a sprint, a backlog or any JQL in one editable table for story points and time estimates, keeps the numbers in a private or team draft, shows exactly what will change, and publishes them to Jira in one pass.

## Facts

- Platform: Jira Cloud. The app runs entirely on Atlassian Forge, so drafts live in Forge storage inside the customer's own Jira site. No external servers, no data egress, no tracking.
- Scope: load the active sprint, the backlog, a project or any JQL query into one table.
- Estimating: story points, original estimate and remaining estimate, edited inline or in bulk. Five scales: Fibonacci, Modified Fibonacci (the default), Powers of 2, Linear and T-Shirt Sizes. Totals update live and can be broken down by epic, assignee, label or type.
- Drafts: work is saved to a private draft first; sharing it makes a team draft the whole team can review. Nothing reaches Jira until someone reviews the Sprint Preview and publishes.
- Free tier: the estimation table, private and team drafts, totals and the Sprint Preview. A free tier can estimate but cannot write to Jira.
- Pro tier: publishing the estimates to Jira (and retrying a failed publish), CSV export, per-assignee workload with capacity warnings, estimation history per issue, and target velocity calculated from closed sprints. Pro is a subscription sold through the Atlassian Marketplace, which handles all billing; current prices and any free allowance are on the listing's pricing tab.
- Install: Atlassian Marketplace, "Scope Planner - Bulk Story Points & Time Estimates for Jira".
- Support: support@dsplugins.dev, answered by the people who build the app.

## Scope Planner

${llmsGroup((p) => ['index.html', 'guide.md', 'support.md'].includes(p.src))}
- [Pricing and the free/Pro split](${ORIGIN}/#pricing): what each tier includes.

## Articles

${llmsGroup((p) => p.src.startsWith('articles'))}

## Related

- [scrum-poker.dev](https://scrum-poker.dev/): a free planning poker tool run by the same developer. A team votes there with hidden cards, then puts the agreed numbers into Jira with Scope Planner; scrum-poker.dev itself has no Jira integration. It has its own llms.txt.

## Optional

${llmsGroup((p) => ['about.md', 'privacy.md', 'terms.md'].includes(p.src))}
- [Atlassian Marketplace listing](${LISTING}): install, pricing tab and reviews.
- [DSPlugins partner page on the Marketplace](https://marketplace.atlassian.com/vendors/1218450/)
- [Product Hunt](${PRODUCT_HUNT}): the launch page (November 27, 2026), with comments and reviews.
- [Demo video](${DEMO_VIDEO}): a 37-second demo of the app.
- [Sitemap](${ORIGIN}/sitemap.xml): every public page.
`;
if (/@(?!dsplugins\.dev\b)/.test(llms) || /\bundefined\b/.test(llms)) {
  console.error('✗ llms.txt has an address that is not support@dsplugins.dev, or an unresolved value.');
  process.exit(1);
}
writeFileSync(join(OUT, 'llms.txt'), llms);

writeFileSync(join(OUT, 'style.css'), CSS);
cpSync(join(ASSETS, 'static'), join(OUT, 'assets'), { recursive: true });
// Pages serves 404.html for unknown paths, at any depth — hence absolute asset URLs everywhere.
writeFileSync(
  join(OUT, '404.html'),
  layout({
    page: null,
    title: 'Page not found | DSPlugins',
    description: 'That page does not exist.',
    mainHtml: `    <section class="not-found wrap">
      <p class="eyebrow">Error 404</p>
      <h1>This page isn’t here.</h1>
      <p class="lede">The link may be old, or the address mistyped. These will get you back on track:</p>
      <div class="actions">
        <a class="btn" href="/">Scope Planner home</a>
        <a class="btn btn-ghost" href="/guide/">User guide</a>
        <a class="btn btn-ghost" href="/support/">Support</a>
      </div>
    </section>`,
    here: null,
  }),
);

console.log(`✓ built ${PAGES.length} pages + 404 into public/`);
