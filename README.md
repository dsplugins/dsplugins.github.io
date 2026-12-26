# dsplugins.github.io

Public site for **dsplugins**: the Scope Planner landing page, user guide, privacy policy and terms
of use. Static, self-contained, served by GitHub Pages.

It exists because the Atlassian Marketplace listing **requires a public Privacy Policy URL** (and
either a Terms/EULA URL or acceptance of Atlassian's standard EULA). Those documents live in the
private app repo; this repo is how they become publicly reachable.

## Why this is a separate repo

The app repo is private and should stay that way. Pages served from a private repo is not publicly
readable — on GitHub it needs a paid plan and stays visibility-restricted — which would make the
policy URLs unreachable for an Atlassian reviewer, the opposite of the requirement. A public repo
avoids that failure mode entirely, and a repo named `<namespace>.github.io` serves at the namespace
root.

## Published URLs

The site's own domain is **`dsplugins.dev`** (bought 2026-10-11). Until its DNS is in place it is
served at `https://dsplugins.github.io`, which redirects to the custom domain once that is set.

| Page | URL |
| :-- | :-- |
| Landing | `https://dsplugins.dev/` |
| User guide | `https://dsplugins.dev/guide/` |
| Support | `https://dsplugins.dev/support/` — hours and the first-reply target; the Marketplace profile's *Support Channels* link and *Hours of Operation* SLA link point here |
| **Privacy policy** | `https://dsplugins.dev/privacy/` |
| **Terms of use** | `https://dsplugins.dev/terms/` |
| About | `https://dsplugins.dev/about/` |
| Articles | `https://dsplugins.dev/articles/`, one page per article |

The two in bold are the ones the listing form asks for; the guide is the listing's required
documentation URL.

## First-time setup — done

The `dsplugins` GitHub account (a personal account, not an organization) and this public repo
exist, Pages publishes from **GitHub Actions**, and the four pages have served at
`https://dsplugins.github.io` since 2026-10-08.

## Custom domain `dsplugins.dev`

In this order — GitHub's own advice, so that no other repository can claim the domain in between:

1. **Verify the domain for the account:** signed in as `dsplugins`, `https://github.com/settings/pages`
   → *Add a domain* → `dsplugins.dev`; add the TXT record GitHub shows at the registrar; *Verify*.
2. **Set it on this repo:** Settings → Pages → *Custom domain* = `dsplugins.dev` → Save. No `CNAME`
   file: with an Actions workflow GitHub ignores one and takes the domain from the setting.
3. **DNS at the registrar:**

   | Type | Name | Value |
   | :-- | :-- | :-- |
   | A | `@` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (four records) |
   | AAAA | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` (four records) |
   | CNAME | `www` | `dsplugins.github.io` |

   No proxying (Cloudflare's orange cloud off) — GitHub must issue the certificate itself.
4. When Settings → Pages shows the DNS check passing, tick **Enforce HTTPS** (up to 24 h). `.dev` is
   HSTS-preloaded: browsers refuse plain HTTP, so the site is unreachable on the domain until the
   certificate exists.
5. Open the URLs above in a private window.

The mail records (MX, SPF, DKIM, DMARC) for `support@dsplugins.dev` live on the same domain — see
the app repo's `docs/PUBLISHING.md` step 2Г. They do not conflict with the records above.

## Editing

**The app repo is the source of truth for privacy, terms and the user guide.** Edit them there,
then:

```bash
bash sync.sh /path/to/scope-planner   # copies PRIVACY.md, TERMS.md, docs/USER_GUIDE.md
npm run build                         # renders content/ → public/
git add -A && git commit -m "docs: sync policies from app repo"
```

The landing page (`content/index.html`) has no upstream — edit it here. It is hand-written HTML,
a body fragment the build wraps in the site layout, because its sections (hero, feature rows, plans,
FAQ) do not fit Markdown. Its wording follows the app repo's `docs/branding/listing-copy.md`: every
claim a shipped feature, named as on screen.

⚠️ **`content/index.html` states the free/Pro feature split** — the *Free and Pro* section and every
`badge-pro`. It must match `TERMS.md` §2 and what the app actually gates server-side. Getting this
wrong tells buyers a paid feature is free; it happened once already and was caught before listing.

## Screenshots

The hero's product picture is drawn in HTML/CSS. Everything below it — the three feature rows and
the *See it in Jira* gallery — is **real screenshots** in `assets/static/shots/`, cut by
`shots.mjs` from the app repo's raw listing captures (`scripts/listing-assets/.work/raw/`, using
the regions in its `specs.json`), without the listing's framing:

```bash
node shots.mjs /path/to/scope-planner   # → assets/static/shots/*.webp (lossless, 2×)
npm run build
```

Re-run after the listing is re-captured. The gallery's captions are `listing-copy.md` §3, verbatim.

### Screenshots in the user guide

The guide's text is synced from the app repo and never edited here, so its 19 screenshots are added
**by the build**: `GUIDE_FIGURES` in `build.mjs` names, for each image, the section's heading id
and a phrase from the block it goes after. If a re-sync renames that section or rewords that
block, **the build fails** and says which figure no longer fits — fix the table, never the synced
Markdown. Each figure opens full size (CSS `:target`, no script).

Images: the landing page's `shots/` where they fit, plus closer crops in `assets/static/guide/`,
made by `shots.mjs` (the `GUIDE` table) from the listing captures and from three screens this repo
captures itself — the admin page, its Detect Fields result and the Scope Builder:

```bash
node guide-capture.mjs ../scope-planner   # → .work/raw/ (gitignored); READ-ONLY on the live staging app
node shots.mjs ../scope-planner           # → assets/static/{shots,guide,pitch}/
npm run build
```

`guide-capture.mjs` clicks only *Detect Fields*, the Scope Builder button and its project list —
never *Apply to form*, *Save* or a sprint — but it does drive the live staging app as user A, so
not during someone's manual pass there.

### Pictures in the articles

Each article's paragraph about the app has one small picture beside it, in `assets/static/pitch/`: a
piece of the same listing captures, cut by the same command (the `PITCH` table in `shots.mjs`).

**These captures show the demo teammates' avatars — Unsplash portraits of real people** (the app
repo's `docs/MARKETPLACE.md` §6a has their provenance). The app repo keeps them out of its own git
on purpose; publishing them here, in a public repo, was **the owner's decision on 2026-10-16**:
the Unsplash License covers the use, the faces render at ~24 px, and the same images are public in
the Marketplace listing anyway. If that changes, swapping the avatars for generated portraits and
re-capturing (§6a, option 3) cleans the listing and this site together.

## How the build works

`public/` is **committed**, and the `pages` CI job only publishes it. That is deliberate: a build
requiring npm at deploy time is a build that can take the privacy policy offline during a review.
The `check:site` job re-renders and diffs, so committed output cannot drift from `content/`.

`build.mjs` rewrites every `.md` link through `LINK_MAP` (the sources link to each other by
filename, and those filenames do not exist here) and **fails the build** on an unmapped one rather
than shipping a dead link. It emits no external requests — no CDN, no web fonts, no analytics, no
scripts. The privacy policy promises no tracking, so the page saying so must not load a tracker;
the site footer says so too.

The Markdown pages are rendered unchanged; the layout only adds GitHub-compatible heading ids with
hover anchors, an *On this page* index built from the `##` headings (a sticky sidebar on wide
screens, a collapsed `<details>` on narrow ones), and a framed scroll box around tables. A
`_Last updated: …_` line directly under the title moves into the page header.

**The way to the Marketplace from any page** (since 2026-12-26). Visitors arrive on an article from a
search, not on the landing page, and the first link to the listing used to be 3–6 screens down. So:

- **The header** says what the site is about (*Scope Planner, Estimation app for Jira*) and ends with
  *Try it free on Atlassian Marketplace*, which stays in sight on a phone as *Try it free*. Its links are
  the `NAV` list in `build.mjs`; Privacy and Terms are in the footer, the contact is on *Support*.
- **Each article** gets one paragraph about the app right after its short answer: `pitch` in its `PAGES`
  entry, a sentence about that article's own job and a picture. It is set as the article's own text, not
  as a banner. **The build fails** on an article without one, and on a character outside plain ASCII in
  it (the owner's rule for published texts). Its wording is the owner's: approved on 2026-12-26.

**Search engines.** The build also writes `robots.txt` and `sitemap.xml` (every page in `PAGES`;
`<lastmod>` only from a source's own `_Last updated: …_` line, because a date from the build or a
shallow checkout would make the `check` job's diff fail by itself), and one JSON-LD block per page:
Organization, WebSite, SoftwareApplication and an FAQPage on the landing page — the FAQ is parsed from
the landing page's own `<details>`, and the build fails if it finds none — WebPage + BreadcrumbList
on the documents, and Article + BreadcrumbList on the articles, plus an FAQPage built from an
article's `## Frequently asked questions` section (`###` is the question). A JSON-LD block is
data the browser never runs, so "no scripts" still holds. No `offers` and no `aggregateRating`:
prices live on the Marketplace and there are no reviews yet, so Search Console may report the app
item as missing them — expected, not a bug.

`google9b7280b4081c83ac.html` at the root is the **Google Search Console** ownership proof for the
`https://dsplugins.dev/` property (account `dsplugins@gmail.com`, 2026-10-22), written by the build.
Search Console re-checks it: **removing it unverifies the site.** Search Console needs no code on the
pages — it reads Google's own crawl data — so the no-tracking promise is unaffected.
`sitemap.xml` was submitted there the same day (read: *Success*, 5 pages; Google re-reads it by
itself after a push). **Bing Webmaster Tools** has the site too, imported from Search Console under
the same Google account — no file of its own, and it keeps a read-only Search Console grant to
re-check verification and pick up the sitemap.

**Articles** are `content/articles/*.md`, each with an entry in `PAGES`: a `title` in search-result
wording, a `published` date, `related` articles (an unknown one fails the build) and optional
`figures`, which work like `GUIDE_FIGURES`. The header links the *Articles* page, not each one; the landing
page's *Articles* section, the footer and the sitemap link them. That section has four cards, a four-column grid, so the
fifth article (*Story points in Jira*, 2026-11-18) is linked from its intro line instead of a card that
would sit alone on a row, and so are the sixth (*Original vs remaining estimate in Jira*, 2026-12-09),
the seventh (*Sprint capacity planning in Jira*, 2026-12-10) and the eighth (*From planning poker to
Jira*, 2026-12-11).
Editing one means changing its `_Last updated: …_`
line too: that line feeds `dateModified` and `<lastmod>`. Every claim about Jira should link to
Atlassian's documentation, and every claim about the app must match the user guide.

Links to `scrum-poker.dev` stay inside page text: ten so far, two in *Story points vs. time
estimates*, one in *Sprint velocity*, two in *Story points in Jira*, one in *Sprint capacity
planning* (2026-12-10), three in *From planning poker to Jira* (2026-12-11, which says we run it) and, since 2026-11-20, one on *About*, which says we run it (the owner allowed linking the two products openly on 2026-11-16). The two sites have one owner,
so a link in the layout would
reach every page and read as the link scheme Google's spam policy describes.

**IndexNow.** Bing, Yandex and Seznam accept a ping when pages change. The key file at the root
(`<32 hex>.txt`, written by the build) is public by design. After a deploy is live:

```bash
npm run indexnow
```

**SEO parity.** The owner's rule (2026-11-20): an SEO, listing, directory or marketing change is made
for this site, scrum-poker.dev and the Marketplace listing in the same task, or marked n/a. The matrix
is in the app repo's `docs/SEO.md`.

**Links to other products are `rel="nofollow"`.** `isRival()` in `build.mjs` names them: any Marketplace
app but ours (Scope Planner, the old Estimator) and a list of rival hosts. A Markdown link to one gets
the attribute by itself; a hand-written one without it fails the build. Same rule as scrum-poker.dev.

**llms.txt** (`public/llms.txt`, written by the build) is a plain-text fact sheet for AI assistants:
what the app is, the free/Pro split, the data model, and every page, with the page list taken from
`PAGES` like the sitemap, so a new article is listed by itself. Its facts are the landing page's, the
user guide's and the Terms' wording: change one and change the other. It gives no price number on
purpose (they live on the Marketplace, so the file cannot drift), and it links the listing without
UTM tags because assistants copy that address into their answers. Its *Related* section names scrum-poker.dev,
whose own `llms.txt` names Scope Planner back. The build fails if it carries any
address but `support@dsplugins.dev`.

`assets/style.css` is the whole design: colour tokens with a dark scheme, then components. Files in
`assets/static/` are copied to `/assets/` — the favicon (the partner mark) and `og-banner.png`, the
social-preview image (a copy of the app repo's `docs/branding/banner-1120x548.png`). Asset URLs are
absolute, because Pages serves `404.html` at whatever depth the missing path was.

```bash
npm install
npm run build     # → public/
npm run serve     # → http://localhost:8137
```

## Contact address

**`support@dsplugins.dev` is the only contact address on the published site** (since 2026-10-12) —
the same address the listing, the policies and the guide give. Atlassian refuses a Gmail address for
a paid app, mixing addresses across the listing, the policies and the site looks careless to a
reviewer, and no personal address belongs on a public storefront.

`dsplugins@gmail.com` remains only as a login: the GitHub account that owns this repo, and so the git
commit metadata here, since this repo is public. It must not reappear in `content/` or `build.mjs`.

## Links to the Marketplace listing

The listing went public on 2026-11-03. It is linked from the hero's first button and the
*Free and Pro* buttons (*Try it free on Atlassian Marketplace*, *See prices*), the footer's
*Atlassian Marketplace* under *Product*, the header's button on every page and the paragraph at the top of
each article (both since 2026-12-26), one sentence in each article's Scope Planner section, one in
the About page's *What we make* (since 2026-11-18), and the landing page's `SoftwareApplication`
(`installUrl`, `sameAs`). The rules, each with its reason:

- **The ID URL, `https://marketplace.atlassian.com/apps/2134578868`**, never the name slug. It
  redirects to the current slug, and the slug changes whenever the listing is renamed (it did on
  2026-11-03). The redirect keeps the query string.
- **UTM tags on every link a visitor clicks:** `utm_source=dsplugins.dev`, `utm_medium=referral`,
  `utm_campaign=website`, and `utm_content` naming the place (`hero`, `pricing`, `pricing-prices`,
  `footer`, `about`, or the article's slug; `header_` and the page for the header's button, `intro_` and the
  slug for the paragraph at the top of an article). Atlassian copies them into the *attribution* of each new
  evaluation (*Reports → Licenses → With additional insights*; developer.atlassian.com, *Marketing
  funnel insights*), and the listing's own GA4 property reads them too. They carry no personal
  data, which Atlassian requires. The structured data takes the bare URL: it is an identity, not a
  click.
- **Same tab, no `rel="noreferrer"`**, unlike the other external links here. Installing is where the
  visit is meant to go, and Atlassian classifies an untagged visit by its referrer. The browser
  sends only the origin cross-site, never the path.
- **Nothing on this site measures the clicks**: the tags tell Atlassian where a visitor came from,
  so the no-tracking promise above still holds.

## Still to do

- After every push that changes pages: `npm run indexnow`, and Search Console → *Sitemaps* shows the
  last read; resubmit `https://dsplugins.dev/sitemap.xml` only if a page was added or removed.
