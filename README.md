# Exam Crack

Exam Crack is a web app for Indian government exam preparation. It covers SSC, Railway, Bank, Police, Teaching and more. Learners practise topic-wise questions, take timed mock tests, prepare for interviews, track their progress and download a self-study certificate. An admin console shows learners, certificates and site activity.

Built with plain HTML, CSS and JavaScript on the front end, and Node.js with MySQL on the back end.

## Features

- **57 exam tracks** grouped by subject overlap. Examples: SSC CGL, RRB NTPC, IBPS PO, CTET, Punjab Police Constable, IELTS Academic and General Training, and IT & Computer Fundamentals.
- **Preparation:** a mixed set or one chosen subject, with an explanation after every answer.
- **Mock tests:** a 10-question, 10-minute mini mock with topic-wise scores and an answer review.
- **Interview practice:** questions from introduction to closing, with answer frameworks and examples. The 8-question, 15-minute mock interview ends in a self-review, not an automated score. Interview answers are not saved.
- **Question languages:** translated questions switch between English, Hindi, Punjabi (Gurmukhi) and Hinglish. IELTS, IT and interview content is in English only, and English-only questions are labelled.
- **My progress:** subject-level strengths and focus areas, plus a report you can save as PDF.
- **Self-study certificate:** available after at least one checked answer or completed mock. Each certificate has a unique ID (`EC-YYYY-XXXX-XXXX`) and downloads as SVG or PDF. It is a practice certificate, not an official qualification, government certificate or exam result.
- **Recruitment updates:** official notices shown on the preparation screen, plus a sliding **Latest notifications** strip on the landing page (see [Recruitment updates](#recruitment-updates)).
- **Light and dark theme:** a switcher in the header.
- **Landing page:** exam-focused headline, key points for each study mode, and a short tour of the screens learners see after signing in.

## Requirements

- Node.js 20 or newer
- MySQL 8 or MariaDB 10.5+ (Laragon or XAMPP work for local development)

## Getting started

```bash
git clone https://github.com/abhishekcoding1/Exam-Crack.git
cd Exam-Crack
npm install
```

1. Start MySQL (in Laragon: **Start All**). Create a database named `exam_crack` with character set `utf8mb4`.
2. Copy `.env.example` to `.env` and fill in these values:
   - `DATABASE_URL`: for Laragon, `mysql://root:@127.0.0.1:3306/exam_crack`
   - `ADMIN_BOOTSTRAP_EMAIL`: the email of the first Super Admin
   - `APP_ORIGIN`: the address the site is opened at, for example `http://127.0.0.1:3000`
   - `SMTP_*`: needed only for sign-in emails
3. Run `npm start`. Tables are created automatically on first start.
4. Open http://127.0.0.1:3000.

MySQL must be running before `npm start`. If it is not, the server stops with `ECONNREFUSED 127.0.0.1:3306`.

`.env` holds your database and email credentials and is kept out of Git. Never commit it.

## SEO and production domain

The public homepage targets relevant Indian exam searches naturally: government exam preparation, SSC, RRB and UPSC Civil Services, banking, police and teaching exams, topic-wise questions, timed mock tests and interview practice. These terms are used in the page title, description and visible copy rather than a keyword-stuffed or obsolete `meta keywords` tag.

The server generates the homepage SEO metadata, `robots.txt` and `sitemap.xml` from `APP_ORIGIN`; it also adds canonical URLs to the Privacy Policy and Terms pages. Before launch, set `APP_ORIGIN` to the final HTTPS domain. The sitemap lists the homepage and these legal pages; the admin console stays out of search results. Add the official support/privacy contact details to the legal pages before launch.

The homepage carousel shows clearly labelled testimonial placeholders until genuine, approved reviews are added under Admin > App settings. Admins can add up to six entries; photos must be JPG, PNG or WebP files (up to 3 MB) in `assets/testimonials/`, referenced by their `/assets/testimonials/<filename>` path. No review or rating structured data is used.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Starts the server and serves the app |
| `npm run sync` | Runs the notice bot once through the server and exits |
| `npm run bot` | Runs the notice bot and writes `feed/recruitment.json` for GitHub Pages |
| `npm run admin:password -- you@example.com` | Sets an admin password (typed at a hidden prompt) |
| `npm test` | Runs the automated tests |
| `npm run stamp` | Writes content-hash `?v=` numbers into `index.html` and `admin/index.html` (run before committing, so static hosting such as GitHub Pages gets fresh files) |

## Admin console

Open `/admin` to reach the console.

**Signing in**

- Set a password with `npm run admin:password -- admin@example.com`. The password is typed at a hidden prompt or piped in, never passed on the command line. A new email becomes a Super Admin.
- Or use **Email me a one-time sign-in link instead**. This needs SMTP. On a local machine without SMTP, the console shows the link on screen (development only).

**Sections**

- **Overview:** registered, new and active learners; certificates issued; practice and mock totals; newsletter subscribers; 30-day trends shown as a bar, line or area chart; top exams.
- **Learners:** search, filter and sort every learner. Open a full record, edit name and email, suspend, reactivate or delete an account, and export learners and subscribers to CSV.
- **Certificates:** every issued certificate with its ID, with search, revoke and CSV export.
- **Submissions:** login activity (sign-ups, logins, sign-outs and failed logins, with time, IP address and browser, kept for one year) and newsletter sign-ups. Each list has filters and CSV export.
- **Partner access** (Super Admin only): invite partners by email, choose their permissions, and revoke access at any time.
- **App settings:** site announcement banner, maintenance mode, and switching Preparation, Mock Test or Interview on or off.
- **Audit activity:** a searchable log of sign-ins, partner changes, learner actions, certificate revocations, exports and settings changes.

## Security

- Admin and learner passwords are stored as salted scrypt hashes.
- Password sign-in is rate-limited, and failed attempts go to the audit log.
- Sign-in links work once and expire after 15 minutes. Admin sessions last 30 days.
- Database credentials stay on the server in `.env`. The browser never sees them.
- For production, set `NODE_ENV=production` and an `https://` `APP_ORIGIN`. Set `TRUST_PROXY=true` only behind a reverse proxy, and `DB_SSL=true` if your hosted MySQL requires TLS.

## Recruitment updates

The **notice bot** reads the official websites itself and shows each new notice on the exam's preparation screen: its official title on one line, the publish date or last date, whether applications are open or closed, and a **View official notice** link straight to the official PDF or page. Every exam also gets a link to its official website.

| Source | What the bot reads |
| --- | --- |
| SSC | The [official notice board](https://ssc.gov.in/), the same list the SSC website shows |
| UPSC | [Active Examinations](https://www.upsc.gov.in/active-examinations/) (notice number and last date) and the official advertisements feed |
| IBPS | The latest notices on [ibps.in](https://www.ibps.in/) |
| UGC NET | Public notices on [ugcnet.nta.ac.in](https://ugcnet.nta.ac.in/) |
| MPPSC | Notices and advertisements on [mppsc.mp.gov.in](https://mppsc.mp.gov.in/) |

A notice is listed under an exam only when its title names that exam. When nothing names the exam, the box shows the latest five notices from the same board. Links are accepted only on the board's own domain.

The landing page shows a **Latest notifications** strip that slides the newest notices from all boards (applications still open, or published in the last 45 days). It pauses on hover or keyboard focus, and stays still for visitors who turn off animations.

Not read automatically, so these exams show their official website link only:

- **RRB:** the application portal is a JavaScript app, and the regional RRB sites failed TLS certificate validation (the check is not bypassed).
- **RBI:** the vacancies page sits behind a bot-protection challenge, which the bot does not try to get around.
- State commissions other than MPPSC, police and teaching boards: links to their official sites.

**Where it runs (fully automatic)**

- **Server (`npm start`):** the bot runs at startup and then every six hours. Results are saved in `data/recruitment-cache.json` and sent to the page from `/api/recruitment-feed`.
- **GitHub Pages:** the `Notice bot` workflow (`.github/workflows/notice-bot.yml`) runs on GitHub every six hours. It publishes `recruitment.json` to a separate `notice-feed` branch, which the page reads directly. It **never commits to `main`**, so you never need to pull, push or redeploy for notices to update. It also runs once whenever the bot's code changes, and you can run it any time from **Actions → Notice bot → Run workflow**.
- `feed/recruitment.json` in `main` is only a fallback copy. `npm run bot` refreshes it locally.

If a website cannot be reached (government sites sometimes block or time out), its last good notices are kept.

The bot matches notices with rules on the official titles; it does not rewrite or summarise them, so what learners see is always the board's own wording.

## Opening without the server

Opening `index.html` directly in a browser still runs practice and mock tests, but only as a local test mode. Accounts and progress are kept in that browser only, and recruitment updates show only the official website links. This mode is not secure authentication. Use `npm start` for real use.

The same applies to **GitHub Pages** (https://abhishekcoding1.github.io/exam-crack/). Pages serves only static files, with no Node server and no MySQL. An account created on one device or browser does not exist on another, so the same email cannot sign in on a second device. Admin and sync across devices need the Node server hosted with a MySQL database. Recruitment updates work on Pages through the notice bot feed (see [Recruitment updates](#recruitment-updates)).

## Performance and caching

- The server compresses HTML, CSS, JavaScript and SVG with Brotli or gzip.
- **Automatic versions:** when the server sends `index.html` or `admin/index.html`, it replaces each `?v=` on the main CSS, JS and logo files with a hash of that file. Browsers keep these files for a year, and any change gets a new URL straight away. You never need to bump `?v=` by hand. Static hosting such as GitHub Pages has no server to do this, so run `npm run stamp` before committing.
- Pages are rechecked on every visit, and other images are cached for a day.
- **Service worker (`sw.js`):** repeat visits load from the device. The landing page is always fetched fresh when online (the saved copy is used only offline). Versioned files are served from the device, images refresh in the background, and API, login and admin requests are never cached. To clear every cache on all devices, change `CACHE_VERSION` in `sw.js`. Service workers run only on HTTPS or on localhost.
- The pages use resized WebP images (`logo-full.webp` and `illustration-*.webp`). The large PNG originals are kept for the downloadable certificate and as sources.

## Project structure

```
admin/      Admin console (HTML, CSS, JS)
assets/     Brand, hero, landing, tour and study-mode artwork
scripts/    Browser app (app.js): exams, question banks, practice, mock, interview, certificate
styles/     Site styles, including the light and dark themes
server/     Node server, MySQL schemas, admin and learner systems, notice bot (notice-bot.js, notice-sources.js)
tests/      Automated tests (node --test)
sw.js       Service worker for fast repeat visits
feed/       Fallback copy of the notice feed (the live one is on the notice-feed branch)
data/       Server recruitment cache, created at runtime (not in Git)
```

## Content scope

Quantitative Aptitude and Reasoning questions are generated from fixed templates. English, General Studies, General Science, Teaching Aptitude, IELTS and IT questions come from finite original banks, and questions repeat once a bank runs out. The IELTS exercises are original practice, not official papers, and do not estimate a band score.

This version does not include specialist papers, official marking rules, live exam schedules, current affairs or verified previous-year papers. Exams, question banks and generators can be extended in `scripts/app.js`.
