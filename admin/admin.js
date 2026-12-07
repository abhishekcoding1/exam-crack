"use strict";

const $ = selector => document.querySelector(selector);
const CHART_TYPE_KEY = "examcrack-admin-chart-type";
const CHART_TYPES = ["bar", "line", "area"];
const chartTypeLabels = { bar: "Bar chart", line: "Line chart", area: "Area chart" };
const state = {
  user: null,
  token: null,
  view: "overview",
  overview: null,
  trend: "signups",
  chartType: readChartType(),
  learnerPage: 1,
  certificatePage: 1,
  submissions: "logins",
  loginPage: 1,
  newsletterPage: 1,
  auditPage: 1,
  editingPartner: null
};
let permissionLabels = {
  view_dashboard: "Overview & analytics",
  view_learners: "Learner records",
  manage_learners: "Manage learners",
  view_audit: "Audit activity",
  manage_settings: "App settings"
};
const viewTitles = {
  overview: "Overview",
  learners: "Learners",
  certificates: "Certificates",
  submissions: "Submissions",
  partners: "Partner access",
  settings: "App settings",
  activity: "Audit activity"
};
const viewPermissions = {
  overview: "view_dashboard",
  learners: "view_learners",
  certificates: "view_learners",
  submissions: "view_learners",
  settings: "manage_settings",
  activity: "view_audit",
  partners: "super_admin"
};
const trendLabels = {
  signups: ["Daily sign-ups", "new learner", "new learners"],
  activeLearners: ["Daily active learners", "active learner", "active learners"],
  certificates: ["Certificates issued per day", "certificate", "certificates"]
};
const actionLabels = {
  "admin.login": "Signed in",
  "admin.logout": "Signed out",
  "partner.invited": "Invited partner",
  "partner.reinvited": "Re-invited partner",
  "partner.permissions_updated": "Changed partner permissions",
  "partner.revoked": "Revoked partner",
  "partner.invitation_cancelled": "Cancelled invitation",
  "settings.updated": "Updated app settings",
  "learner.suspended": "Suspended learner",
  "learner.reactivated": "Reactivated learner",
  "certificate.revoked": "Revoked certificate",
  "export.learners": "Exported learners CSV",
  "export.certificates": "Exported certificates CSV",
  "export.subscribers": "Exported subscribers CSV",
  "export.logins": "Exported logins CSV",
  "admin.login_failed": "Failed admin sign-in",
  "admin.password_set": "Admin password set",
  "learner.updated": "Edited learner",
  "learner.deleted": "Deleted learner",
  "login.deleted": "Deleted sign-in record",
  "subscriber.updated": "Edited newsletter email",
  "subscriber.deleted": "Removed newsletter email"
};
// Mirrors the subject keys used by scripts/app.js.
const topicLabels = {
  math: "Quantitative Aptitude", reasoning: "Reasoning", english: "English", gk: "General Studies",
  science: "General Science", teaching: "Teaching Aptitude", ieltsReading: "IELTS Academic Reading",
  ieltsGeneral: "IELTS General Training Reading", ieltsListening: "IELTS Listening · transcript",
  ieltsWriting: "IELTS Writing Skills", ieltsSpeaking: "IELTS Speaking Skills", it: "IT & Computer Fundamentals"
};
const numberFormat = new Intl.NumberFormat("en-IN");
const fmt = value => (value === null || value === undefined ? "—" : numberFormat.format(value));
const TIME_ZONE = "Asia/Kolkata";

async function api(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(url, { credentials: "same-origin", ...options, headers });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (response.status === 401 && state.user) {
    showSignedOut("Your session has ended. Sign in again to continue.");
  }
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("error", isError);
}

function setVisible(element, visible) {
  element.hidden = !visible;
}

function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = options.text;
  if (options.attrs) for (const [key, value] of Object.entries(options.attrs)) node.setAttribute(key, value);
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

function cell(row, content, className = "") {
  const td = el("td", { className });
  if (content instanceof Node) td.append(content);
  else td.textContent = content;
  row.append(td);
  return td;
}

function stacked(primary, secondary) {
  const wrapper = document.createDocumentFragment();
  wrapper.append(el("strong", { text: primary }));
  if (secondary) wrapper.append(el("small", { text: secondary }));
  return wrapper;
}

function pill(text, tone) {
  return el("span", { className: `status-pill ${tone || ""}`, text });
}

function formatDate(value, withTime = true) {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", withTime
    ? { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE }
    : { dateStyle: "medium", timeZone: TIME_ZONE }).format(date);
}

function relativeTime(value) {
  if (!value) return "Never";
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

function can(permission) {
  if (!state.user) return false;
  if (state.user.role === "super_admin") return true;
  if (permission === "super_admin") return false;
  return state.user.permissions.includes(permission) || (permission === "view_learners" && state.user.permissions.includes("manage_learners"));
}

function describeAction(event) {
  return actionLabels[event.action] || event.action.replaceAll(".", " ").replaceAll("_", " ");
}

/* ---------------- Session ---------------- */

function applyUser(user) {
  state.user = user;
  $("#userEmail").textContent = user.email;
  $("#userRole").textContent = user.role === "super_admin" ? "Super Admin · full access" : "Partner";
  $("#avatar").textContent = user.email.slice(0, 1).toUpperCase();
  document.querySelectorAll("[data-super-only]").forEach(element => setVisible(element, user.role === "super_admin"));
  document.querySelectorAll("[data-permission]").forEach(element => setVisible(element, can(element.dataset.permission)));
  setVisible($("[data-admin-group]"), ["partners", "settings", "activity"].some(view => can(viewPermissions[view])));
  setVisible($("#authView"), false);
  setVisible($("#verifyView"), false);
  setVisible($("#dashboardView"), true);
  const firstView = Object.keys(viewTitles).find(view => can(viewPermissions[view]));
  if (firstView) openView(firstView);
  else setStatus($("#globalStatus"), "Your account has no dashboard permissions yet. Ask the Super Admin to grant access.", true);
}

function showSignedOut(message) {
  state.user = null;
  setVisible($("#dashboardView"), false);
  setVisible($("#authView"), true);
  if ($("#learnerDialog").open) $("#learnerDialog").close();
  setStatus($("#authStatus"), message || "");
}

function openView(view) {
  if (!viewTitles[view] || !can(viewPermissions[view])) return;
  state.view = view;
  $("#pageTitle").textContent = viewTitles[view];
  document.title = `${viewTitles[view]} · Exam Crack admin`;
  document.querySelectorAll(".nav-item").forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  document.querySelectorAll(".view-panel").forEach(panel => setVisible(panel, panel.id === `${view}Panel`));
  setStatus($("#globalStatus"), "");
  loadView(view);
}

function loadView(view) {
  if (view === "overview") loadOverview();
  if (view === "learners") loadLearners();
  if (view === "certificates") loadCertificates();
  if (view === "submissions") loadSubmissions();
  if (view === "partners") loadPartners();
  if (view === "settings") loadSettings();
  if (view === "activity") loadAudit();
}

/* ---------------- Overview ---------------- */

async function loadOverview() {
  try {
    const data = await api("/api/admin/overview");
    state.overview = data;
    $("#mLearners").textContent = fmt(data.learners.total);
    $("#mLearnersSub").textContent = `+${fmt(data.learners.new7d)} in the last 7 days${data.learners.suspended ? ` · ${fmt(data.learners.suspended)} suspended` : ""}`;
    $("#mActive").textContent = fmt(data.learners.active7d);
    $("#mActiveSub").textContent = data.learners.total
      ? `${Math.round((data.learners.active7d / data.learners.total) * 100)}% of all learners`
      : "No learners yet";
    $("#mCertificates").textContent = fmt(data.certificates.total);
    $("#mCertificatesSub").textContent = `${fmt(data.certificates.last30d)} in the last 30 days${data.certificates.revoked ? ` · ${fmt(data.certificates.revoked)} revoked` : ""}`;
    $("#mCertified").textContent = fmt(data.certificates.certifiedLearners);
    $("#mCertifiedSub").textContent = data.learners.total
      ? `${Math.round((data.certificates.certifiedLearners / data.learners.total) * 100)}% of learners hold one`
      : "No learners yet";
    $("#mPractice").textContent = fmt(data.activity.practiceAnswers);
    $("#mPracticeSub").textContent = data.activity.practiceAnswers ? `${data.activity.practiceAccuracy}% answered correctly` : "No answers yet";
    $("#mMocks").textContent = fmt(data.activity.mockTests);
    $("#mMocksSub").textContent = data.activity.mockTests ? `Average score ${data.activity.mockAverage}%` : "No mocks yet";
    $("#mSubscribers").textContent = fmt(data.learners.subscribers);
    $("#mTeam").textContent = fmt(data.team.activeStaff);
    $("#mTeamSub").textContent = `${fmt(data.team.partners)} partner${data.team.partners === 1 ? "" : "s"} · ${fmt(data.team.pendingInvitations)} pending invite${data.team.pendingInvitations === 1 ? "" : "s"}`;
    renderTrend();
    renderTopExams(data.topExams);
    renderRecentCertificates(data.recentCertificates);
    renderActivityFeed(data.recentActivity);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

function readChartType() {
  try {
    const saved = localStorage.getItem(CHART_TYPE_KEY);
    return CHART_TYPES.includes(saved) ? saved : "bar";
  } catch {
    return "bar";
  }
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

// Line and area charts share the column hit-areas, so hover and tooltips work the same in every chart type.
function trendSvg(values, max, type) {
  const width = 1000;
  const height = 1000;
  const svg = svgEl("svg", { class: "chart-svg", viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: "none", "aria-hidden": "true" });
  if (!values.length) return svg;
  const points = values.map((value, index) => [((index + 0.5) / values.length) * width, height - (value / max) * height]);
  const line = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  if (type === "area") {
    const gradient = svgEl("linearGradient", { id: "chartAreaFill", x1: "0", y1: "0", x2: "0", y2: "1" });
    gradient.append(
      svgEl("stop", { offset: "0%", "stop-color": "#d7fa79", "stop-opacity": "0.32" }),
      svgEl("stop", { offset: "100%", "stop-color": "#d7fa79", "stop-opacity": "0" })
    );
    const defs = svgEl("defs");
    defs.append(gradient);
    const first = points[0][0].toFixed(2);
    const last = points[points.length - 1][0].toFixed(2);
    svg.append(defs, svgEl("polygon", { class: "chart-area", points: `${first},${height} ${line} ${last},${height}` }));
  }
  svg.append(svgEl("polyline", { class: "chart-line", points: line, "vector-effect": "non-scaling-stroke" }));
  return svg;
}

function niceMax(value) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  // Even steps keep the midpoint tick a whole number (counts are never fractional).
  for (const step of [1, 2, 4, 6, 8, 10]) {
    if (step * magnitude >= value) return step * magnitude;
  }
  return 10 * magnitude;
}

function renderTrend() {
  const data = state.overview?.daily || [];
  const key = state.trend;
  const [title, singular, plural] = trendLabels[key];
  $("#trendTitle").textContent = title;
  const values = data.map(day => day[key]);
  const total = values.reduce((sum, value) => sum + value, 0);
  const totalLine = $("#trendTotal");
  totalLine.replaceChildren(el("strong", { text: fmt(total) }), ` ${key === "activeLearners" ? "learner-days of activity" : total === 1 ? singular : plural} in 30 days`);

  const max = niceMax(Math.max(0, ...values));
  const chartType = state.chartType;
  const chart = $("#trendChart");
  chart.className = `column-chart is-${chartType}`;
  chart.replaceChildren();
  const axis = el("div", { className: "chart-axis", attrs: { "aria-hidden": "true" } });
  const plot = el("div", { className: "chart-plot" });
  for (const fraction of [0, 0.5, 1]) {
    axis.append(Object.assign(el("span", { text: fmt(Math.round(max * fraction)) }), { style: `bottom:${fraction * 100}%` }));
    if (fraction > 0) plot.append(Object.assign(el("div", { className: "chart-grid" }), { style: `bottom:${fraction * 100}%` }));
  }
  const columns = el("div", { className: "chart-columns", attrs: { role: "img", "aria-label": `${title} (${chartTypeLabels[chartType].toLowerCase()}): ${fmt(total)} over the last 30 days. Data table follows.` } });
  const tooltip = el("div", { className: "chart-tooltip" });
  tooltip.hidden = true;
  data.forEach((day, index) => {
    const value = values[index];
    const column = el("div", { className: `chart-col${value ? "" : " zero"}` });
    const bar = el("div", { className: "chart-bar" });
    bar.style.height = `${(value / max) * 100}%`;
    const dot = el("span", { className: "chart-dot", attrs: { "aria-hidden": "true" } });
    dot.style.bottom = `${(value / max) * 100}%`;
    column.append(bar, dot);
    const label = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" }).format(new Date(`${day.day}T00:00:00Z`));
    column.addEventListener("mouseenter", () => {
      tooltip.replaceChildren(el("strong", { text: fmt(value) }), `${value === 1 ? singular : plural} · ${label}`);
      tooltip.hidden = false;
      const plotBox = plot.getBoundingClientRect();
      const colBox = column.getBoundingClientRect();
      const left = Math.min(Math.max(colBox.left - plotBox.left + colBox.width / 2, 70), plotBox.width - 70);
      tooltip.style.left = `${left}px`;
      const pointTop = plot.clientHeight * (1 - value / max);
      tooltip.style.top = `${Math.min(pointTop, plot.clientHeight - 6)}px`;
    });
    column.addEventListener("mouseleave", () => { tooltip.hidden = true; });
    columns.append(column);
  });
  if (chartType !== "bar") plot.append(trendSvg(values, max, chartType));
  plot.append(columns, tooltip);
  const xAxis = el("div", { className: "chart-x", attrs: { "aria-hidden": "true" } });
  const shortDate = value => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
  if (data.length) {
    [[0, "0%"], [Math.floor((data.length - 1) / 2), "50%"], [data.length - 1, "100%"]].forEach(([index, position]) => {
      xAxis.append(Object.assign(el("span", { text: shortDate(data[index].day) }), { style: `left:${position}` }));
    });
  }
  chart.append(axis, plot, xAxis);

  const tableBody = $("#trendTable tbody");
  tableBody.replaceChildren(...data.map(day => el("tr", {}, [el("td", { text: day.day }), el("td", { text: String(day[key]) })])));
}

function renderTopExams(exams) {
  const list = $("#topExams");
  list.replaceChildren();
  const max = Math.max(1, ...exams.map(exam => exam.learners));
  for (const exam of exams) {
    const fill = el("div", { className: "bar-fill" });
    fill.style.width = `${(exam.learners / max) * 100}%`;
    const details = [`${fmt(exam.practiceAnswers)} answers`];
    if (exam.practiceAnswers) details.push(`${exam.practiceAccuracy}% accuracy`);
    details.push(`${fmt(exam.mockTests)} mock${exam.mockTests === 1 ? "" : "s"}`);
    list.append(el("li", {}, [
      el("span", { className: "bar-name", text: exam.exam, attrs: { title: exam.exam } }),
      el("span", { className: "bar-value", text: `${fmt(exam.learners)} learner${exam.learners === 1 ? "" : "s"}` }),
      el("div", { className: "bar-track", attrs: { "aria-hidden": "true" } }, [fill]),
      el("span", { className: "bar-meta", text: details.join(" · ") })
    ]));
  }
  setVisible($("#noTopExams"), exams.length === 0);
}

function renderRecentCertificates(certificates) {
  const body = $("#recentCertificates");
  body.replaceChildren();
  for (const certificate of certificates) {
    const row = el("tr");
    cell(row, certificate.id, "mono");
    cell(row, stacked(certificate.name, certificate.email));
    cell(row, relativeTime(certificate.issuedAt)).title = formatDate(certificate.issuedAt);
    body.append(row);
  }
  setVisible($("#noRecentCertificates"), certificates.length === 0);
}

function renderActivityFeed(events) {
  const feed = $("#recentActivity");
  feed.replaceChildren(...events.map(event => el("li", {}, [
    el("strong", { text: `${describeAction(event)}${event.target && event.target !== event.actor ? ` · ${event.target}` : ""}` }),
    el("span", { text: `${event.actor} · ${relativeTime(event.createdAt)}` })
  ])));
  setVisible($("#noRecentActivity"), events.length === 0);
}

/* ---------------- Pagination & filters ---------------- */

function renderPager(container, { page, pageSize, total }, onPage) {
  container.replaceChildren();
  if (!total) return;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const pages = Math.ceil(total / pageSize);
  const previous = el("button", { className: "button button-quiet button-small", text: "← Previous", attrs: { type: "button" } });
  const next = el("button", { className: "button button-quiet button-small", text: "Next →", attrs: { type: "button" } });
  previous.disabled = page <= 1;
  next.disabled = page >= pages;
  previous.addEventListener("click", () => onPage(page - 1));
  next.addEventListener("click", () => onPage(page + 1));
  container.append(el("span", { text: `Showing ${fmt(from)}–${fmt(to)} of ${fmt(total)}` }), el("div", {}, [previous, next]));
}

function filterParams(form, page) {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) if (value) params.set(key, value);
  params.set("page", String(page));
  return params;
}

function bindFilters(form, onChange) {
  let timer;
  form.addEventListener("submit", event => {
    event.preventDefault();
    onChange();
  });
  form.addEventListener("input", event => {
    clearTimeout(timer);
    timer = setTimeout(onChange, event.target.type === "search" ? 300 : 0);
  });
}

/* ---------------- Learners ---------------- */

async function loadLearners(page = state.learnerPage) {
  state.learnerPage = page;
  try {
    const result = await api(`/api/admin/learners?${filterParams($("#learnerFilters"), page)}`);
    const body = $("#learnerRows");
    body.replaceChildren();
    for (const learner of result.learners) {
      const row = el("tr");
      cell(row, stacked(learner.name, learner.email));
      cell(row, formatDate(learner.joinedAt, false));
      cell(row, relativeTime(learner.lastActiveAt)).title = formatDate(learner.lastActiveAt);
      cell(row, fmt(learner.practiceAnswers), "num");
      cell(row, learner.practiceAnswers ? `${learner.practiceAccuracy}%` : "—", "num");
      cell(row, learner.mockTests ? `${fmt(learner.mockTests)} · avg ${learner.mockAverage}%` : "0", "num");
      cell(row, fmt(learner.certificates), "num");
      cell(row, pill(learner.status === "active" ? "Active" : "Suspended", learner.status));
      const open = el("button", { className: "button button-small", text: "View record", attrs: { type: "button" } });
      open.addEventListener("click", () => openLearner(learner.id));
      const actions = el("div", { className: "cell-actions" }, [open]);
      if (can("manage_learners")) {
        actions.append(
          rowIcon("edit", `Edit ${learner.email}`, () => editLearner(learner, () => loadLearners())),
          rowIcon("trash", `Delete ${learner.email}`, () => deleteLearner(learner, () => loadLearners()))
        );
      }
      cell(row, actions);
      body.append(row);
    }
    setVisible($("#noLearners"), result.learners.length === 0);
    renderPager($("#learnerPager"), result, loadLearners);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

function detailTable(headers, rows, emptyText) {
  if (!rows.length) return el("p", { className: "empty-state", text: emptyText });
  const table = el("table", {}, [
    el("thead", {}, [el("tr", {}, headers.map(([label, className]) => el("th", { text: label, className: className || "" })))]),
    el("tbody", {}, rows.map(values => el("tr", {}, values.map((value, index) => {
      const td = el("td", { className: headers[index][1] || "" });
      if (value instanceof Node) td.append(value);
      else td.textContent = value;
      return td;
    }))))
  ]);
  return el("div", { className: "table-wrap" }, [table]);
}

async function openLearner(id) {
  const dialog = $("#learnerDialog");
  const body = $("#learnerBody");
  $("#learnerName").textContent = "Loading…";
  $("#learnerMeta").textContent = "";
  body.replaceChildren();
  if (!dialog.open) dialog.showModal();
  try {
    const data = await api(`/api/admin/learners/${encodeURIComponent(id)}`);
    const learner = data.learner;
    $("#learnerName").textContent = learner.name;
    $("#learnerMeta").textContent = `${learner.email} · joined ${formatDate(learner.joinedAt, false)} · last active ${relativeTime(learner.lastActiveAt)}`;
    const validCertificates = data.certificates.filter(certificate => certificate.status === "valid").length;
    const stats = el("div", { className: "detail-stats" }, [
      ["Practice answers", fmt(learner.practiceAnswers)],
      ["Practice accuracy", learner.practiceAnswers ? `${learner.practiceAccuracy}%` : "—"],
      ["Mock tests", fmt(learner.mockTests)],
      ["Certificates", fmt(validCertificates)]
    ].map(([label, value]) => el("div", {}, [el("strong", { text: value }), el("span", { text: label })])));
    const actions = el("div", { className: "detail-actions" }, [pill(learner.status === "active" ? "Active account" : "Suspended", learner.status)]);
    if (can("manage_learners")) {
      const suspending = learner.status === "active";
      const toggle = el("button", {
        className: `button button-small ${suspending ? "danger-button" : ""}`,
        text: suspending ? "Suspend learner" : "Reactivate learner",
        attrs: { type: "button" }
      });
      toggle.addEventListener("click", async () => {
        if (suspending && !confirm(`Suspend ${learner.email}? They will be signed out and cannot log in until reactivated.`)) return;
        toggle.disabled = true;
        try {
          await api(`/api/admin/learners/${encodeURIComponent(id)}/status`, {
            method: "POST",
            body: JSON.stringify({ status: suspending ? "suspended" : "active" })
          });
          await openLearner(id);
          loadLearners();
        } catch (error) {
          alert(error.message);
          toggle.disabled = false;
        }
      });
      actions.append(toggle);
    }
    body.append(
      stats,
      actions,
      el("section", {}, [el("h3", { text: "Exams practised" }), detailTable(
        [["Exam"], ["Practice", "num"], ["Accuracy", "num"], ["Mocks", "num"], ["Mock avg", "num"], ["Last activity"]],
        data.exams.map(exam => [exam.exam, fmt(exam.practiceAnswers), exam.practiceAnswers ? `${exam.practiceAccuracy}%` : "—",
          fmt(exam.mockTests), exam.mockAverage === null ? "—" : `${exam.mockAverage}%`, relativeTime(exam.lastActivity)]),
        "No practice or mock activity yet."
      )]),
      el("section", {}, [el("h3", { text: "Subject accuracy" }), detailTable(
        [["Subject"], ["Questions", "num"], ["Accuracy", "num"]],
        data.topics.map(topic => [topicLabels[topic.topic] || topic.topic, fmt(topic.attempts), `${topic.accuracy}%`]),
        "No checked practice answers yet."
      )]),
      el("section", {}, [el("h3", { text: "Recent mock tests" }), detailTable(
        [["Exam"], ["Score", "num"], ["Answered", "num"], ["Date"]],
        data.recentMocks.map(mock => [mock.exam, `${mock.hits}/${mock.total}`, mock.answered === null ? "—" : `${mock.answered}/${mock.total}`, formatDate(mock.recordedAt)]),
        "No mock tests completed yet."
      )]),
      el("section", {}, [el("h3", { text: "Certificates" }), detailTable(
        [["Certificate ID"], ["Name on certificate"], ["Practice", "num"], ["Mocks", "num"], ["Issued"], ["Status"]],
        data.certificates.map(certificate => [el("span", { className: "mono", text: certificate.id }), certificate.name,
          fmt(certificate.practiceCount), fmt(certificate.mockCount), formatDate(certificate.issuedAt),
          pill(certificate.status === "valid" ? "Valid" : "Revoked", certificate.status)]),
        "No certificates issued yet."
      )])
    );
  } catch (error) {
    $("#learnerName").textContent = "Could not load learner";
    body.replaceChildren(el("p", { className: "status error", text: error.message }));
  }
}

/* ---------------- Certificates ---------------- */

async function loadCertificates(page = state.certificatePage) {
  state.certificatePage = page;
  try {
    const result = await api(`/api/admin/certificates?${filterParams($("#certificateFilters"), page)}`);
    const body = $("#certificateRows");
    body.replaceChildren();
    for (const certificate of result.certificates) {
      const row = el("tr");
      cell(row, certificate.id, "mono");
      cell(row, el("strong", { text: certificate.name }));
      const learnerButton = el("button", { className: "text-button", text: certificate.email, attrs: { type: "button" } });
      learnerButton.addEventListener("click", () => openLearner(certificate.learnerId));
      cell(row, learnerButton);
      cell(row, fmt(certificate.practiceCount), "num");
      cell(row, certificate.practiceCount ? `${certificate.practiceAccuracy}%` : "—", "num");
      cell(row, fmt(certificate.mockCount), "num");
      cell(row, formatDate(certificate.issuedAt));
      const status = cell(row, pill(certificate.status === "valid" ? "Valid" : "Revoked", certificate.status));
      if (certificate.revokedAt) status.title = `Revoked ${formatDate(certificate.revokedAt)}`;
      const actions = el("div", { className: "cell-actions" });
      if (certificate.status === "valid" && can("manage_learners")) {
        const revoke = el("button", { className: "button button-small danger-button", text: "Revoke", attrs: { type: "button" } });
        revoke.addEventListener("click", () => revokeCertificate(certificate));
        actions.append(revoke);
      }
      cell(row, actions);
      body.append(row);
    }
    setVisible($("#noCertificates"), result.certificates.length === 0);
    renderPager($("#certificatePager"), result, loadCertificates);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

async function revokeCertificate(certificate) {
  const reason = prompt(`Revoke certificate ${certificate.id} for ${certificate.name}?\n\nOptional: enter a reason for the audit log.`, "");
  if (reason === null) return;
  try {
    await api(`/api/admin/certificates/${encodeURIComponent(certificate.id)}/revoke`, { method: "POST", body: JSON.stringify({ reason }) });
    setStatus($("#globalStatus"), `Certificate ${certificate.id} revoked.`);
    loadCertificates();
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

/* ---------------- Partners ---------------- */

/* ---------------- Edit & delete ---------------- */

const ROW_ICONS = {
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>'
};

function rowIcon(kind, label, onClick) {
  const button = el("button", { className: `row-icon${kind === "trash" ? " danger" : ""}`, attrs: { type: "button", "aria-label": label, title: label } });
  // Static, trusted icon markup.
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ROW_ICONS[kind]}</svg>`;
  button.addEventListener("click", async () => {
    button.disabled = true;
    try { await onClick(); } finally { if (button.isConnected) button.disabled = false; }
  });
  return button;
}

let editSubmit = null;

// Opens the shared edit dialog. `onSave` receives the field values and throws to keep the dialog open.
function openEditDialog({ title, hint = "", fields, onSave }) {
  const dialog = $("#editDialog");
  $("#editTitle").textContent = title;
  $("#editHint").textContent = hint;
  setStatus($("#editStatus"), "");
  const container = $("#editFields");
  container.replaceChildren();
  fields.forEach((field, index) => {
    const id = `editField${index}`;
    container.append(el("label", { text: field.label, attrs: { for: id } }));
    const input = el("input", { attrs: { id, name: field.name, type: field.type || "text", maxlength: String(field.maxLength || 254), autocomplete: "off" } });
    input.value = field.value || "";
    input.required = true;
    container.append(input);
  });
  editSubmit = async values => {
    await onSave(values);
    dialog.close();
  };
  dialog.showModal();
  container.querySelector("input")?.select();
}

async function submitEdit(event) {
  event.preventDefault();
  const form = $("#editForm");
  const inputs = [...form.querySelectorAll("#editFields input")];
  const invalid = inputs.find(input => !input.value.trim() || !input.checkValidity());
  if (invalid) {
    setStatus($("#editStatus"), invalid.type === "email" ? "Enter a valid email address." : "Fill in every field.", true);
    invalid.focus();
    return;
  }
  const save = $("#editSave");
  save.disabled = true;
  setStatus($("#editStatus"), "Saving…");
  try {
    await editSubmit(Object.fromEntries(inputs.map(input => [input.name, input.value.trim()])));
  } catch (error) {
    setStatus($("#editStatus"), error.message, true);
  } finally {
    save.disabled = false;
  }
}

function editLearner(learner, reload) {
  openEditDialog({
    title: "Edit learner",
    hint: "The learner signs in with the new email from now on.",
    fields: [
      { name: "name", label: "Display name", value: learner.name, maxLength: 60 },
      { name: "email", label: "Email address", type: "email", value: learner.email }
    ],
    async onSave(values) {
      await api(`/api/admin/learners/${learner.id}`, { method: "PATCH", body: JSON.stringify(values) });
      setStatus($("#globalStatus"), `Saved changes to ${values.email}.`);
      reload();
    }
  });
}

async function deleteLearner(learner, reload) {
  if (!confirm(`Delete the account for ${learner.email}?\n\nTheir practice history, mock scores and certificates are removed permanently. This cannot be undone.`)) return;
  try {
    await api(`/api/admin/learners/${learner.id}`, { method: "DELETE" });
    setStatus($("#globalStatus"), `Deleted the account for ${learner.email}.`);
    reload();
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

/* ---------------- Submissions ---------------- */

const loginEventLabels = { login: "Login", register: "Sign-up", logout: "Sign-out", failed: "Failed login" };
const failureLabels = { wrong_password: "Wrong password", unknown_email: "No account with this email", suspended: "Account suspended" };

// A short "Chrome · Windows" label; the full browser string stays in the tooltip and CSV export.
function describeDevice(userAgent) {
  if (!userAgent) return { browser: "Unknown", system: "" };
  const ua = userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari"
    : /curl|node|undici|python|bot|spider/i.test(ua) ? "Script or bot" : "Other browser";
  const system = /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows"
    : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return { browser, system: [system, /Mobile/.test(ua) ? "mobile" : ""].filter(Boolean).join(" · ") };
}

function learnerCell(row, { name, email, learnerId }) {
  if (learnerId && can("view_learners")) {
    const wrapper = el("div", { className: "device-cell" });
    const button = el("button", { className: "text-button", text: name || email, attrs: { type: "button" } });
    button.addEventListener("click", () => openLearner(learnerId));
    wrapper.append(button);
    if (name) wrapper.append(el("small", { text: email }));
    return cell(row, wrapper);
  }
  return cell(row, stacked(name || email, name ? email : ""));
}

function showSubmissions(kind) {
  state.submissions = kind;
  document.querySelectorAll("[data-submissions]").forEach(button => {
    const active = button.dataset.submissions === kind;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setVisible($("#loginsSection"), kind === "logins");
  setVisible($("#newsletterSection"), kind === "newsletter");
  loadSubmissions();
}

function loadSubmissions() {
  if (state.submissions === "newsletter") return loadNewsletter();
  return loadLogins();
}

async function loadLogins(page = state.loginPage) {
  state.loginPage = page;
  try {
    const result = await api(`/api/admin/submissions/logins?${filterParams($("#loginFilters"), page)}`);
    $("#sLogins24h").textContent = fmt(result.summary.logins24h);
    $("#sFailed24h").textContent = fmt(result.summary.failed24h);
    $("#sLearners7d").textContent = fmt(result.summary.learners7d);
    const body = $("#loginRows");
    body.replaceChildren();
    for (const login of result.logins) {
      const row = el("tr");
      cell(row, stacked(formatDate(login.createdAt), relativeTime(login.createdAt)));
      learnerCell(row, login);
      cell(row, loginEventLabels[login.event] || login.event);
      cell(row, login.success ? pill("Success", "active") : pill(failureLabels[login.failureReason] || "Failed", "revoked"));
      cell(row, login.ipAddress || "—", "mono");
      const device = describeDevice(login.userAgent);
      const deviceCell = cell(row, el("div", { className: "device-cell" }, [el("span", { text: device.browser }), device.system ? el("small", { text: device.system }) : null]));
      if (login.userAgent) deviceCell.title = login.userAgent;
      const actions = el("div", { className: "cell-actions" });
      if (can("manage_learners")) {
        actions.append(rowIcon("trash", `Delete this ${(loginEventLabels[login.event] || "sign-in").toLowerCase()} record`, async () => {
          if (!confirm(`Delete this ${loginEventLabels[login.event] || login.event} record for ${login.email}?\n\nThe deletion itself is kept in the audit log.`)) return;
          try {
            await api(`/api/admin/submissions/logins/${login.id}`, { method: "DELETE" });
            setStatus($("#globalStatus"), "Sign-in record deleted.");
            loadLogins();
          } catch (error) {
            setStatus($("#globalStatus"), error.message, true);
          }
        }));
      }
      cell(row, actions);
      body.append(row);
    }
    setVisible($("#noLogins"), result.logins.length === 0);
    renderPager($("#loginPager"), result, loadLogins);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

async function loadNewsletter(page = state.newsletterPage) {
  state.newsletterPage = page;
  try {
    const result = await api(`/api/admin/submissions/newsletter?${filterParams($("#newsletterFilters"), page)}`);
    $("#sSubscribers").textContent = fmt(result.summary.total);
    $("#sSubscribers7d").textContent = fmt(result.summary.last7d);
    $("#sSubscriberLearners").textContent = fmt(result.summary.learners);
    const body = $("#newsletterRows");
    body.replaceChildren();
    for (const subscriber of result.subscribers) {
      const row = el("tr");
      cell(row, el("strong", { text: subscriber.email }));
      cell(row, stacked(formatDate(subscriber.subscribedAt), relativeTime(subscriber.subscribedAt)));
      if (subscriber.learnerId) {
        const button = el("button", { className: "text-button", text: subscriber.name || "Open learner", attrs: { type: "button" } });
        button.addEventListener("click", () => openLearner(subscriber.learnerId));
        cell(row, button);
      } else {
        cell(row, pill("Guest", "pending"));
      }
      const actions = el("div", { className: "cell-actions" });
      if (can("manage_learners")) {
        const path = `/api/admin/submissions/newsletter/${encodeURIComponent(subscriber.email)}`;
        actions.append(
          rowIcon("edit", `Edit ${subscriber.email}`, () => openEditDialog({
            title: "Edit newsletter email",
            hint: "Corrects the address on the newsletter list only.",
            fields: [{ name: "email", label: "Email address", type: "email", value: subscriber.email }],
            async onSave(values) {
              await api(path, { method: "PATCH", body: JSON.stringify(values) });
              setStatus($("#globalStatus"), `Updated to ${values.email}.`);
              loadNewsletter();
            }
          })),
          rowIcon("trash", `Remove ${subscriber.email}`, async () => {
            if (!confirm(`Remove ${subscriber.email} from the newsletter list?`)) return;
            try {
              await api(path, { method: "DELETE" });
              setStatus($("#globalStatus"), `Removed ${subscriber.email} from the newsletter list.`);
              loadNewsletter();
            } catch (error) {
              setStatus($("#globalStatus"), error.message, true);
            }
          })
        );
      }
      cell(row, actions);
      body.append(row);
    }
    setVisible($("#noNewsletter"), result.subscribers.length === 0);
    renderPager($("#newsletterPager"), result, loadNewsletter);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

function permissionPills(permissions) {
  const pills = el("div", { className: "permission-pills" });
  for (const permission of permissions) pills.append(el("span", { className: "permission-pill", text: permissionLabels[permission] || permission }));
  if (!permissions.length) pills.append(el("span", { className: "permission-pill", text: "No access" }));
  return pills;
}

async function loadPartners() {
  try {
    const result = await api("/api/admin/partners");
    const body = $("#partnerRows");
    body.replaceChildren();
    for (const partner of result.partners) {
      const row = el("tr");
      cell(row, stacked(partner.email, `Added ${formatDate(partner.createdAt, false)}`));
      cell(row, permissionPills(partner.permissions));
      cell(row, pill(partner.status === "active" ? "Active" : "Revoked", partner.status));
      cell(row, relativeTime(partner.lastLoginAt)).title = formatDate(partner.lastLoginAt);
      const actions = el("div", { className: "cell-actions" });
      const edit = el("button", {
        className: "button button-small",
        text: partner.status === "active" ? "Edit access" : "Re-invite",
        attrs: { type: "button" }
      });
      edit.addEventListener("click", () => startEditingPartner(partner));
      actions.append(edit);
      if (partner.status === "active") {
        const revoke = el("button", { className: "button button-small danger-button", text: "Revoke", attrs: { type: "button" } });
        revoke.addEventListener("click", () => revokePartner(partner.id, partner.email));
        actions.append(revoke);
      }
      cell(row, actions);
      body.append(row);
    }
    setVisible($("#noPartners"), result.partners.length === 0);

    const invitations = $("#invitationRows");
    invitations.replaceChildren();
    for (const invitation of result.invitations) {
      const row = el("tr");
      cell(row, el("strong", { text: invitation.email }));
      cell(row, permissionPills(invitation.permissions));
      cell(row, formatDate(invitation.createdAt, false));
      cell(row, formatDate(invitation.expiresAt, false));
      const cancel = el("button", { className: "button button-small danger-button", text: "Cancel", attrs: { type: "button" } });
      cancel.addEventListener("click", () => cancelInvitation(invitation.email));
      cell(row, el("div", { className: "cell-actions" }, [cancel]));
      invitations.append(row);
    }
    setVisible($("#invitationsPanel"), result.invitations.length > 0);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

function startEditingPartner(partner) {
  state.editingPartner = partner.email;
  $("#partnerEmail").value = partner.email;
  $("#partnerEmail").readOnly = true;
  document.querySelectorAll('input[name="permission"]').forEach(input => {
    input.checked = partner.permissions.includes(input.value);
  });
  const active = partner.status === "active";
  $("#inviteEyebrow").textContent = active ? "EDIT TEAM MEMBER" : "RESTORE ACCESS";
  $("#inviteTitle").textContent = active ? `Edit access for ${partner.email}` : `Re-invite ${partner.email}`;
  $("#inviteSubmit").firstChild.textContent = active ? "Save permissions " : "Send new invitation ";
  setVisible($("#cancelEdit"), true);
  setStatus($("#inviteStatus"), "");
  $("#inviteForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetPartnerForm() {
  state.editingPartner = null;
  $("#inviteForm").reset();
  $("#partnerEmail").readOnly = false;
  $("#inviteEyebrow").textContent = "NEW TEAM MEMBER";
  $("#inviteTitle").textContent = "Invite a partner";
  $("#inviteSubmit").firstChild.textContent = "Send partner invitation ";
  setVisible($("#cancelEdit"), false);
}

async function revokePartner(id, email) {
  if (!confirm(`Revoke dashboard access for ${email}? Their current sessions will end immediately.`)) return;
  try {
    await api(`/api/admin/partners/${encodeURIComponent(id)}/revoke`, { method: "POST", body: "{}" });
    setStatus($("#globalStatus"), `Access revoked for ${email}.`);
    await loadPartners();
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

async function cancelInvitation(email) {
  if (!confirm(`Cancel the pending invitation for ${email}?`)) return;
  try {
    await api("/api/admin/partners/invitations/cancel", { method: "POST", body: JSON.stringify({ email }) });
    setStatus($("#globalStatus"), `Invitation for ${email} cancelled.`);
    await loadPartners();
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

async function invitePartner(event) {
  event.preventDefault();
  const status = $("#inviteStatus");
  const link = $("#inviteDevLink");
  setVisible(link, false);
  const permissions = [...document.querySelectorAll('input[name="permission"]:checked')].map(input => input.value);
  if (!permissions.length) {
    setStatus(status, "Choose at least one permission.", true);
    return;
  }
  const submit = $("#inviteSubmit");
  submit.disabled = true;
  setStatus(status, "Saving…");
  try {
    const result = await api("/api/admin/partners", {
      method: "POST",
      body: JSON.stringify({ email: $("#partnerEmail").value.trim(), permissions })
    });
    setStatus(status, result.message || "Partner access saved.");
    if (result.developmentLink) {
      link.href = result.developmentLink;
      link.textContent = "Open/copy the local partner sign-in link";
      setVisible(link, true);
    }
    resetPartnerForm();
    await loadPartners();
  } catch (error) {
    setStatus(status, error.message, true);
  } finally {
    submit.disabled = false;
  }
}

/* ---------------- Settings ---------------- */

const TESTIMONIAL_LIMIT = 6;
const TESTIMONIAL_PHOTO_PATTERN = /^\/assets\/testimonials\/[A-Za-z0-9][A-Za-z0-9_-]{0,49}\.(?:png|jpe?g|webp)$/i;

function updateTestimonialEntryLabels() {
  const entries = [...$("#testimonialEntries").children];
  entries.forEach((entry, index) => {
    entry.querySelector("legend").textContent = `Testimonial ${index + 1}`;
    entry.querySelector(".testimonial-remove").setAttribute("aria-label", `Remove testimonial ${index + 1}`);
  });
  $("#addTestimonial").disabled = entries.length >= TESTIMONIAL_LIMIT;
}

function addTestimonialEntry(testimonial = {}) {
  const entries = $("#testimonialEntries");
  if (entries.children.length >= TESTIMONIAL_LIMIT) return;

  const fieldset = el("fieldset", { className: "testimonial-entry" });
  fieldset.append(el("legend", { text: `Testimonial ${entries.children.length + 1}` }));
  const header = el("div", { className: "testimonial-entry-head" });
  const remove = el("button", {
    className: "button button-quiet button-small testimonial-remove",
    text: "Remove",
    attrs: { type: "button", "aria-label": `Remove testimonial ${entries.children.length + 1}` }
  });
  remove.addEventListener("click", () => {
    fieldset.remove();
    if (!entries.children.length) addTestimonialEntry();
    updateTestimonialEntryLabels();
  });
  header.append(remove);
  fieldset.append(header);

  const fields = el("div", { className: "testimonial-entry-fields" });
  const addField = (labelText, name, placeholder, maxLength, value, wide = false) => {
    const label = el("label", { className: wide ? "wide" : "" });
    label.append(el("span", { text: labelText }));
    const control = name === "quote"
      ? el("textarea", { attrs: { maxlength: maxLength, placeholder, "data-testimonial-field": name, rows: 4 } })
      : el("input", { attrs: { type: "text", maxlength: maxLength, placeholder, "data-testimonial-field": name } });
    control.value = value || "";
    label.append(control);
    fields.append(label);
  };
  addField("Reviewer display name", "name", "Learner name", 80, testimonial.name);
  addField("Exam or preparation track", "exam", "Exam / preparation track", 80, testimonial.exam);
  addField("Approved review", "quote", "Add the learner’s approved review", 500, testimonial.quote, true);
  addField("Photo path", "image", "/assets/testimonials/learner-photo.jpg", 140, testimonial.image, true);
  fieldset.append(fields);
  entries.append(fieldset);
  updateTestimonialEntryLabels();
}

function collectTestimonials() {
  const testimonials = [...$("#testimonialEntries").children].map(entry =>
    Object.fromEntries([...entry.querySelectorAll("[data-testimonial-field]")].map(input => [
      input.dataset.testimonialField,
      input.value.trim()
    ]))
  ).filter(testimonial => Object.values(testimonial).some(Boolean));

  const status = $("#settingsStatus");
  for (const testimonial of testimonials) {
    if (!testimonial.name || !testimonial.exam || !testimonial.quote || !testimonial.image) {
      setStatus(status, "Complete every field for each testimonial, or leave the whole entry blank.", true);
      return null;
    }
    if (!TESTIMONIAL_PHOTO_PATTERN.test(testimonial.image)) {
      setStatus(status, "Use a local photo path like /assets/testimonials/learner-photo.jpg.", true);
      return null;
    }
  }
  return testimonials;
}

async function loadSettings() {
  try {
    const settings = await api("/api/admin/settings");
    $("#announcement").value = settings.announcement;
    $("#maintenanceMode").checked = settings.maintenanceMode;
    $("#testimonialEntries").replaceChildren();
    (settings.testimonials || []).forEach(addTestimonialEntry);
    if (!settings.testimonials?.length) addTestimonialEntry();
    document.querySelectorAll('input[name="mode"]').forEach(input => {
      input.checked = settings.modes[input.value] !== false;
    });
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

async function saveSettings(event) {
  event.preventDefault();
  const status = $("#settingsStatus");
  const modes = Object.fromEntries([...document.querySelectorAll('input[name="mode"]')].map(input => [input.value, input.checked]));
  const testimonials = collectTestimonials();
  if (testimonials === null) return;
  if (!Object.values(modes).some(Boolean) && !confirm("All study modes are switched off. Learners will not be able to study. Save anyway?")) return;
  try {
    await api("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify({ announcement: $("#announcement").value.trim(), maintenanceMode: $("#maintenanceMode").checked, modes, testimonials })
    });
    setStatus(status, `Settings saved with ${testimonials.length} testimonial${testimonials.length === 1 ? "" : "s"}. Learners see them the next time they load the site.`);
  } catch (error) {
    setStatus(status, error.message, true);
  }
}

/* ---------------- Audit ---------------- */

async function loadAudit(page = state.auditPage) {
  state.auditPage = page;
  try {
    const result = await api(`/api/admin/audit?${filterParams($("#auditFilters"), page)}`);
    const body = $("#auditRows");
    body.replaceChildren();
    for (const event of result.events) {
      const row = el("tr");
      cell(row, el("strong", { text: describeAction(event) }));
      cell(row, event.actor);
      cell(row, event.target || "—");
      const details = JSON.stringify(event.details || {});
      cell(row, details === "{}" ? "—" : details, "audit-details").title = details;
      cell(row, formatDate(event.createdAt));
      body.append(row);
    }
    setVisible($("#noAudit"), result.events.length === 0);
    renderPager($("#auditPager"), result, loadAudit);
  } catch (error) {
    setStatus($("#globalStatus"), error.message, true);
  }
}

/* ---------------- Auth ---------------- */

async function passwordSignIn(event) {
  event.preventDefault();
  const status = $("#authStatus");
  const button = event.submitter || $("#loginForm .button-primary");
  setVisible($("#devLink"), false);
  setStatus(status, "Signing in…");
  button.disabled = true;
  try {
    const result = await api("/api/admin/auth/password", {
      method: "POST",
      body: JSON.stringify({ email: $("#adminEmail").value.trim(), password: $("#adminPassword").value })
    });
    $("#adminPassword").value = "";
    setStatus(status, "");
    const me = await api("/api/admin/me");
    if (me.permissionLabels) permissionLabels = me.permissionLabels;
    applyUser(result.user);
  } catch (error) {
    setStatus(status, error.message, true);
  } finally {
    button.disabled = false;
  }
}

function togglePasswordVisibility() {
  const input = $("#adminPassword");
  const toggle = $("#passwordToggle");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  toggle.setAttribute("aria-pressed", String(show));
  toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  input.focus();
}

async function requestSignIn(event) {
  event?.preventDefault();
  const status = $("#authStatus");
  const link = $("#devLink");
  setVisible(link, false);
  if (!$("#adminEmail").reportValidity()) return;
  setStatus(status, "Requesting a secure sign-in link…");
  try {
    const result = await api("/api/admin/auth/request", {
      method: "POST",
      body: JSON.stringify({ email: $("#adminEmail").value.trim() })
    });
    setStatus(status, result.message);
    if (result.developmentLink) {
      link.href = result.developmentLink;
      link.textContent = "Open local development sign-in link";
      setVisible(link, true);
    }
  } catch (error) {
    setStatus(status, error.message, true);
  }
}

async function consumeSignIn() {
  if (!state.token) return;
  const button = $("#consumeLink");
  button.disabled = true;
  setStatus($("#verifyStatus"), "Verifying one-time link…");
  try {
    const result = await api("/api/admin/auth/consume", { method: "POST", body: JSON.stringify({ token: state.token }) });
    state.token = null;
    const me = await api("/api/admin/me");
    if (me.permissionLabels) permissionLabels = me.permissionLabels;
    applyUser(result.user);
  } catch (error) {
    setStatus($("#verifyStatus"), error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function signOut() {
  try {
    await api("/api/admin/auth/logout", { method: "POST", body: "{}" });
  } catch {}
  showSignedOut("You have signed out.");
}

function readSignInToken() {
  const token = new URLSearchParams(location.hash.slice(1)).get("token");
  if (!token) return false;
  state.token = token;
  history.replaceState(null, "", `${location.pathname}${location.search}`);
  setVisible($("#authView"), false);
  setVisible($("#dashboardView"), false);
  setVisible($("#verifyView"), true);
  setStatus($("#verifyStatus"), "");
  return true;
}

function initialize() {
  document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => openView(button.dataset.view)));
  document.querySelectorAll("[data-open-view]").forEach(button => button.addEventListener("click", () => openView(button.dataset.openView)));
  document.querySelectorAll("[data-refresh]").forEach(button => button.addEventListener("click", () => loadView(state.view)));
  document.querySelectorAll("[data-trend]").forEach(button => button.addEventListener("click", () => {
    state.trend = button.dataset.trend;
    document.querySelectorAll("[data-trend]").forEach(other => {
      other.classList.toggle("active", other === button);
      other.setAttribute("aria-pressed", String(other === button));
    });
    renderTrend();
  }));
  const chartTypeButtons = document.querySelectorAll("[data-chart-type]");
  const syncChartTypeButtons = () => chartTypeButtons.forEach(button => {
    const active = button.dataset.chartType === state.chartType;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  syncChartTypeButtons();
  chartTypeButtons.forEach(button => button.addEventListener("click", () => {
    state.chartType = button.dataset.chartType;
    try { localStorage.setItem(CHART_TYPE_KEY, state.chartType); } catch {}
    syncChartTypeButtons();
    renderTrend();
  }));
  bindFilters($("#learnerFilters"), () => loadLearners(1));
  bindFilters($("#certificateFilters"), () => loadCertificates(1));
  bindFilters($("#loginFilters"), () => loadLogins(1));
  bindFilters($("#newsletterFilters"), () => loadNewsletter(1));
  document.querySelectorAll("[data-submissions]").forEach(button => button.addEventListener("click", () => showSubmissions(button.dataset.submissions)));
  bindFilters($("#auditFilters"), () => loadAudit(1));
  $("#logoutButton").addEventListener("click", signOut);
  $("#loginForm").addEventListener("submit", passwordSignIn);
  $("#emailLinkButton").addEventListener("click", requestSignIn);
  $("#editForm").addEventListener("submit", submitEdit);
  $("#closeEdit").addEventListener("click", () => $("#editDialog").close());
  $("#editCancel").addEventListener("click", () => $("#editDialog").close());
  $("#passwordToggle").addEventListener("click", togglePasswordVisibility);
  $("#consumeLink").addEventListener("click", consumeSignIn);
  $("#inviteForm").addEventListener("submit", invitePartner);
  $("#cancelEdit").addEventListener("click", () => {
    resetPartnerForm();
    setStatus($("#inviteStatus"), "");
  });
  $("#settingsForm").addEventListener("submit", saveSettings);
  $("#addTestimonial").addEventListener("click", () => addTestimonialEntry());
  $("#closeLearner").addEventListener("click", () => $("#learnerDialog").close());
  $("#learnerDialog").addEventListener("click", event => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });

  window.addEventListener("hashchange", readSignInToken);
  if (readSignInToken()) return;
  api("/api/admin/me").then(result => {
    if (result.permissionLabels) permissionLabels = result.permissionLabels;
    if (result.authenticated) applyUser(result.user);
    else setVisible($("#authView"), true);
  }).catch(error => {
    setVisible($("#authView"), true);
    setStatus($("#authStatus"), error.message, true);
  });
}

initialize();
