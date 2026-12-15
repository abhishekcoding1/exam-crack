"use strict";

const newsletterStorageKey = "exammantra-test-newsletter";
const year = document.getElementById("footerYear");
const themeToggle = document.getElementById("themeToggle");
const siteHeader = document.querySelector("header");
const newsletterForm = document.getElementById("newsletterForm");

if (year) year.textContent = new Date().getFullYear();

function applyTheme(theme) {
  const light = theme === "light";
  if (light) document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  const label = light ? "Switch to dark mode" : "Switch to light mode";
  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;
  document.querySelector('meta[name="theme-color"]').content = light ? "#f4f6f1" : "#101319";
}

if (themeToggle) {
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    try {
      localStorage.setItem("examcrack-theme", next);
    } catch {}
  });
}

if (siteHeader) {
  let frame = 0;
  const updateHeader = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      siteHeader.classList.toggle("scrolled", window.scrollY > 16);
      frame = 0;
    });
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}

function saveNewsletterLocally(email, message) {
  try {
    const raw = localStorage.getItem(newsletterStorageKey);
    const saved = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(saved) || saved.some(item => typeof item !== "string")) {
      throw new Error("Saved newsletter sign-ups are invalid.");
    }
    if (saved.includes(email)) {
      message.textContent = `${email} is already on this browser's study-updates list.`;
      return;
    }
    saved.push(email);
    localStorage.setItem(newsletterStorageKey, JSON.stringify(saved));
    newsletterForm.reset();
    message.textContent = `Thanks! ${email} is signed up on this device. No email was sent.`;
  } catch (error) {
    message.textContent = error instanceof Error
      ? `Could not save your sign-up: ${error.message}`
      : "Could not save your sign-up in this browser.";
  }
}

if (newsletterForm) {
  newsletterForm.addEventListener("submit", async event => {
    event.preventDefault();
    const message = document.getElementById("newsletterMessage");
    const email = newsletterForm.elements.email.value.trim().toLowerCase();
    message.textContent = "";
    let response;
    try {
      response = await fetch("./api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
    } catch {
      saveNewsletterLocally(email, message);
      return;
    }
    if (response.status === 404 || response.status === 405) {
      saveNewsletterLocally(email, message);
      return;
    }
    let result;
    try {
      result = await response.json();
    } catch {
      message.textContent = "Exam Crack returned an invalid response. Please try again.";
      return;
    }
    if (!response.ok) {
      message.textContent = result.error || "Could not complete the sign-up. Please try again.";
      return;
    }
    newsletterForm.reset();
    message.textContent = result.alreadySubscribed
      ? `${email} is already subscribed to study updates.`
      : `Thanks! ${email} is now subscribed to Exam Crack study updates.`;
  });
}

const footerCta = document.getElementById("footerCta");
if (footerCta) {
  footerCta.addEventListener("click", () => {
    window.location.href = "./index.html#catalog";
  });
}
