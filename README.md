# Exam Crack

Extract the ZIP to Desktop, then open the Exam Crack folder. Preparation and mock tests work offline by opening index.html in Chrome, Edge or Firefox. Live recruitment updates require Node.js 20 or newer and an internet connection.

- Preparation offers a mixed set or a subject you select, with immediate answer explanations.
- Mock Test offers a 10-question, 10-minute mini mock with topic scores and an answer review.
- IELTS Academic and General Training include original Reading, transcript-based Listening, Writing and Speaking skill questions, plus unsaved open-answer Writing/Speaking tasks. These short exercises are not official IELTS papers and do not estimate a band score.
- IT & Computer Fundamentals includes original practice and timed mock questions on hardware, operating systems, networking, databases, security, spreadsheets, version control and troubleshooting.
- The Interview tab covers the process from introductions through experience, role fit, behavioural, teamwork, situational and technical questions to closing. Category practice includes answer frameworks and examples; the 8-question, 15-minute mock interview ends in a self-review rather than an automated score. Interview answers are not saved.
- The public landing page has four concise sections for the study goal, exam stats, three study modes and a getting-started path. Preparation, Mock Test and Interview stay visible in the header; selecting a mode prompts sign-in. Registration and login open as a dialog over the landing page.
- When served by `npm start` with a database, accounts and progress are stored on the server (see "Admin console and server accounts" below). When `index.html` is opened directly, this is a local testing-only account flow: accounts and the signed-in session stay in the current browser, passwords are stored as salted PBKDF2 hashes, and any account on that browser can use the study tools. It is not production authentication or a privacy boundary; use server-side accounts and access controls before deploying publicly.
- The footer newsletter form stores an opted-in email address in this browser and confirms on the page. It does not send an email.
- The landing hero features a large student illustration, and internal preparation, mock and interview screens show contextual banners with lime pulsing CTAs. Study-mode SVG scenes respect reduced-motion preferences; the footer includes quick links.
- The landing page highlights 57 exam tracks, three study modes, 10-minute mocks and four question languages for translated MCQs.
- Existing translated question banks can be switched between English, Hindi, Punjabi (Gurmukhi) and Hinglish with the in-question selector. IELTS, IT and interview content is presented in English; IELTS uses English as its test language, and English-only MCQs are labelled clearly.
- Project files are grouped by purpose: `assets/` contains brand, hero, landing and mode artwork; `styles/` and `scripts/` contain the browser app; `server/` contains the Node server and recruitment logic; `tests/` contains automated checks; `data/` stores the recruitment cache.
- My progress stores checked practice answers and completed mock scores in your browser when local storage is available. Review subject-level strengths and focus areas, then use Save report as PDF and choose Save as PDF in the browser print dialog. After at least one checked answer or completed mock, download the clearly labelled self-study participation certificate as SVG or print/save it as PDF. Interview answers are not stored or included; neither document is an official qualification or exam result.
- Run `npm start` from this folder to serve the app and enable recruitment updates. The server performs an initial sync on startup, then retries every six hours while it is running. Successful snapshots are kept in `data/recruitment-cache.json` and remain available if a source later fails.
- Exam cards open the selected preparation or mock flow after sign-in. In preparation, recruitment updates appear below the topic selector and Start practice button; mock-test questions and controls remain unchanged.
- `npm run sync` runs one sync and exits. `npm test` checks exam matching, duplicate/deadline updates, deadline status, UPSC RSS parsing and last-known-good behavior.
- Source availability is reported honestly: UPSC's [official recruitment-advertisements RSS feed](https://upsc.gov.in/rss-feed/) is synced, but its generic current entries are not assigned to an exam unless the notice title explicitly identifies it. The SSC [public notice endpoint](https://ssc.gov.in/api/general-website/portal/notice-boards) currently returns HTTP 203 and requires query parameters that could not be verified, so SSC sync is paused rather than guessing. Checked official RRB sites fail TLS validation on this machine, so their certificate checks are not bypassed.
- To keep six-hour syncs running while your computer is off, deploy the Node server to an always-on host with persistent storage for `data/` and set `HOST=0.0.0.0`, or configure a hosted scheduler to run `npm run sync` every six hours against shared persistent storage. A local `npm start` scheduler stops when the computer or process stops.

The starter catalogue groups 57 exams and exam tracks by subject overlap, including Punjab Police Constable, IELTS Academic, IELTS General Training and IT & Computer Fundamentals. Specialist papers, official marking rules, live schedules, current affairs and verified previous-year papers are outside this version. Quantitative Aptitude and Reasoning generate variations on fixed templates. English, General Studies, General Science, Teaching Aptitude, IELTS and IT draw from finite original banks and repeat after a bank is exhausted. Extend the exams, banks and numeric generators in `scripts/app.js`.

## Admin console and server accounts

When the app is served by `npm start` with a MySQL database (MySQL 8 or MariaDB 10.5+, for example through Laragon or XAMPP), learner accounts, practice answers, mock scores, newsletter sign-ups and certificates are stored on the server instead of the browser. Opening `index.html` directly still uses the browser-only test accounts.

Setup:

1. Install Node.js 20+. Start MySQL (in Laragon: **Start All**) and create a database named `exam_crack` (character set `utf8mb4`).
2. Copy `.env.example` to `.env` and set `DATABASE_URL` (for Laragon: `mysql://root:@127.0.0.1:3306/exam_crack`), `ADMIN_BOOTSTRAP_EMAIL` (the Super Admin), `APP_ORIGIN` and the `SMTP_*` settings for sign-in emails.
3. Run `npm install`, then `npm start`. Tables are created automatically on first start.
4. Give an admin a password with `npm run admin:password -- admin@example.com` (the password is typed at a hidden prompt, or piped in, never passed on the command line; a new email becomes a Super Admin). Then open `/admin` and sign in with that email and password.
5. Alternatively, choose "Email me a one-time sign-in link instead". This needs SMTP; without it on a local machine, the console shows the link on screen instead (development only).

What the console offers:

- **Overview** – registered, new and active learners, certificates issued, certified learners, practice and mock totals, newsletter subscribers, 30-day trends (sign-ups, active learners, certificates) shown as a bar, line or area chart, and top exams.
- **Learners** – search, filter and sort every learner; open a full record (exams, subject accuracy, recent mocks, certificates); edit a learner's name and email, delete an account with its progress and certificates, suspend or reactivate accounts; CSV export of learners and subscribers.
- **Certificates** – every issued certificate with its unique ID (`EC-YYYY-XXXX-XXXX`, also printed on the certificate) and the numbers on it; search, revoke and CSV export.
- **Submissions** – login activity (every learner sign-up, login, sign-out and failed login with time, IP address and browser; kept for one year) and newsletter emails from the footer form, each with search, filters, summary counts and CSV export. Admins who can manage learners can delete sign-in records and edit or remove newsletter emails; every change is written to the audit log. Visible to admins with learner-record access.
- **Partner access** (Super Admin only) – invite partners by email and choose their permissions: overview & analytics, learner & certificate records, manage learners, audit activity, app settings. Edit, revoke, re-invite and cancel invitations at any time.
- **App settings** – site announcement banner, maintenance mode (pauses study tools) and switching Preparation, Mock Test or Interview on or off for learners.
- **Audit activity** – searchable log of sign-ins, partner changes, learner actions, certificate revocations, exports and settings changes.

Admin passwords are stored as salted scrypt hashes and password sign-in is rate-limited, with failed attempts recorded in the audit log. Sign-in links work once and expire after 15 minutes; admin sessions last 30 days. Learner passwords are stored as salted scrypt hashes. In production set `NODE_ENV=production` and an `https://` `APP_ORIGIN`.
