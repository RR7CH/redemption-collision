// Mobile menu toggle
const toggle = document.querySelector(".mobile-toggle");
const nav = document.querySelector(".main-nav");

// Keep the overview reachable on touch devices where Services toggles the menu.
const servicesMenu = nav?.querySelector(".nav-dropdown-menu");
if (servicesMenu) {
  servicesMenu.insertAdjacentHTML("beforeend", `
    <a class="menu-overview" href="/services">All services →</a>
    <a class="menu-estimate" href="/#estimate">Free estimate →</a>
  `);
}

if (toggle && nav) {
  if (!nav.id) nav.id = "primary-navigation";
  toggle.setAttribute("aria-controls", nav.id);

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });

  // Close menu on link click (but not the dropdown trigger on mobile)
  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (link.classList.contains("nav-dropdown-trigger")) return;
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Services dropdown toggle (mobile tap, desktop hover via CSS)
const dropdown = document.querySelector(".main-nav .nav-dropdown");
const dropdownTrigger = dropdown?.querySelector(".nav-dropdown-trigger");
const dropdownMenu = dropdown?.querySelector(".nav-dropdown-menu");
if (dropdown && dropdownTrigger) {
  if (dropdownMenu && !dropdownMenu.id) dropdownMenu.id = "services-menu";
  dropdownTrigger.setAttribute("aria-haspopup", "true");
  dropdownTrigger.setAttribute("aria-expanded", "false");
  if (dropdownMenu) dropdownTrigger.setAttribute("aria-controls", dropdownMenu.id);

  const setDropdownOpen = (open) => {
    dropdown.classList.toggle("open", open);
    dropdownTrigger.setAttribute("aria-expanded", String(open));
  };

  dropdownTrigger.addEventListener("click", (e) => {
    // Only intercept on mobile (when mobile-toggle is visible)
    const isMobile =
      window.getComputedStyle(document.querySelector(".mobile-toggle"))
        .display !== "none";
    if (isMobile) {
      e.preventDefault();
      setDropdownOpen(!dropdown.classList.contains("open"));
    }
  });

  dropdown.addEventListener("focusin", () => {
    dropdownTrigger.setAttribute("aria-expanded", "true");
  });

  dropdown.addEventListener("focusout", (e) => {
    if (!dropdown.contains(e.relatedTarget)) setDropdownOpen(false);
  });

  dropdown.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    setDropdownOpen(false);
    dropdownTrigger.focus();
  });

  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target)) setDropdownOpen(false);
  });

  window.addEventListener("resize", () => {
    const isMobile =
      window.getComputedStyle(document.querySelector(".mobile-toggle"))
        .display !== "none";
    if (!isMobile) setDropdownOpen(false);
  });
}

// Add a consistent keyboard bypass and main landmark across static pages.
const siteHeader = document.querySelector(".site-header");
const mainContent =
  document.querySelector("main") ||
  document.getElementById("main-content") ||
  siteHeader?.nextElementSibling;

if (siteHeader && mainContent) {
  if (!mainContent.id) mainContent.id = "main-content";
  if (mainContent.tagName !== "MAIN") mainContent.setAttribute("role", "main");

  const skipLink = document.createElement("a");
  skipLink.className = "skip-link";
  skipLink.href = `#${mainContent.id}`;
  skipLink.textContent = "Skip to main content";
  document.body.insertBefore(skipLink, siteHeader);
}

document.querySelectorAll(".main-nav a.active").forEach((link) => {
  link.setAttribute("aria-current", "page");
});

document.querySelectorAll("#page-video-bg video").forEach((video) => {
  video.setAttribute("aria-hidden", "true");
  video.setAttribute("tabindex", "-1");
});

// FAQ accordions: keep one answer open at a time.
document.querySelectorAll("[data-faq-accordion]").forEach((accordion) => {
  const items = Array.from(accordion.querySelectorAll(".faq-item"));

  const closeItem = (item) => {
    const button = item.querySelector(".faq-question");
    const panel = item.querySelector(".faq-answer");
    if (!button || !panel || panel.hidden) return;

    item.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");

    const hidePanel = () => {
      if (!item.classList.contains("is-open")) panel.hidden = true;
      panel.removeEventListener("transitionend", hidePanel);
    };

    panel.addEventListener("transitionend", hidePanel);
    window.setTimeout(hidePanel, 320);
  };

  const openItem = (item) => {
    const button = item.querySelector(".faq-question");
    const panel = item.querySelector(".faq-answer");
    if (!button || !panel) return;

    items.forEach((otherItem) => {
      if (otherItem !== item) closeItem(otherItem);
    });

    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    window.requestAnimationFrame(() => {
      item.classList.add("is-open");
    });
  };

  items.forEach((item) => {
    const button = item.querySelector(".faq-question");
    if (!button) return;

    button.addEventListener("click", () => {
      if (item.classList.contains("is-open")) {
        closeItem(item);
      } else {
        openItem(item);
      }
    });
  });
});

// Update copyright year
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Keep the channel, never a full referrer, search query or visitor identifier.
function shopChannel() {
  const query = new URLSearchParams(location.search);
  const source = (query.get("utm_source") || "").toLowerCase();
  const campaign = (query.get("utm_campaign") || "").toLowerCase();
  const referrer = document.referrer ? new URL(document.referrer).hostname : "";
  let channel;
  if (query.has("gclid") || (source === "google" && query.get("utm_medium") === "cpc")) {
    channel = "google_ads";
  } else if (source === "google" && campaign === "business_profile") {
    channel = "google_business_profile";
  } else if (source === "google" || /(^|[.])google[.]com$/.test(referrer)) {
    channel = "google_unspecified";
  } else if (source || (referrer && referrer !== location.hostname)) {
    channel = "other_referral";
  }
  try {
    if (channel) sessionStorage.setItem("shop_channel", channel);
    return channel || sessionStorage.getItem("shop_channel") || "direct_or_unknown";
  } catch {
    return channel || "direct_or_unknown";
  }
}

const visitChannel = shopChannel();
function recordShopEvent(event, label) {
  try {
    window.gtag?.("event", event, {
      event_label: label,
      lead_source: visitChannel,
      contact_surface: "website",
    });
  } catch {
    // Analytics availability must never affect a call or a form receipt.
  }
}

document.addEventListener("click", (event) => {
  const phone = event.target.closest?.('a[href^="tel:"]');
  if (!phone) return;
  const placement = phone.closest("header") ? "header"
    : phone.closest("footer") ? "footer"
    : phone.closest(".hero") ? "hero"
    : phone.closest("#services") ? "services" : "page_body";
  recordShopEvent("website_phone_click", placement);
}, true);

// Keep estimate details on the customer's device until they choose an email or text app.
async function prepareEstimate(form) {
  const data = new FormData(form);
  const files = [];
  const lines = [];
  for (const [key, value] of data) {
    if (value instanceof File) {
      if (value.size) files.push(value);
    } else if (value.trim() && !key.startsWith("_") && key !== "website") {
      lines.push(key.replaceAll("_", " ") + ": " + value.trim());
    }
  }
  const subject = data.has("inquiry_type") ? "Fleet inquiry" : "Repair estimate";
  const text = [subject, ...lines].join("\n");
  const panel = form.querySelector(".estimate-handoff");
  panel.hidden = false;
  panel.querySelector("textarea").value = text;
  const message = panel.querySelector("[role=status]");
  message.textContent = "Review your details, then choose how to send them.";
  const share = panel.querySelector(".share-photos");
  const packet = {title: subject, text, files};
  share.hidden = !files.length || !navigator.canShare?.(packet);
  share.onclick = async () => {
    try { await navigator.share(packet); }
    catch (e) {
      if (e.name !== "AbortError") message.textContent = "Please attach the photos directly in your mail or text app.";
    }
  };
  panel.querySelectorAll("a").forEach(link => {
    link.onclick = async event => {
      event.preventDefault();
      try {
        await navigator.clipboard.writeText(text);
        message.textContent = "Copied. Paste the details into your message and attach any photos before sending.";
      } catch {
        panel.querySelector("textarea").select();
        message.textContent = "Copy the selected details manually before opening your app.";
        link.onclick = null;
        return;
      }
      window.location.href = link.href;
    };
  });
  panel.scrollIntoView({block: "center"});
  panel.querySelector("textarea").focus({preventScroll:true});
  form.addEventListener("input", () => { panel.hidden = true; }, {once:true});
}

// Contact form handling
const form = document.getElementById("contactForm");
if (form) {
  const fileSizeLimit = 25 * 1024 * 1024;
  const totalFileSizeLimit = 100 * 1024 * 1024;

  const getSelectedFiles = () => {
    return Array.from(form.querySelectorAll('input[type="file"]')).flatMap(
      (input) => Array.from(input.files || []),
    );
  };

  const selectedFileError = () => {
    const files = getSelectedFiles();
    const oversized = files.find((file) => file.size > fileSizeLimit);
    const totalSize = files.reduce((total, file) => total + file.size, 0);
    if (oversized) {
      return "Each photo must be 25 MB or smaller.";
    }
    if (files.length > 10 || totalSize > totalFileSizeLimit) {
      return "Upload up to 10 photos, 100 MB total.";
    }
    return "";
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("formStatus");
    const btn = form.querySelector('button[type="submit"]');
    if (btn.disabled) return;

    // Honeypot check
    const honeypot = document.getElementById("website");
    if (honeypot && honeypot.value) {
      status.textContent = "Submission blocked.";
      status.className = "form-status error";
      return;
    }

    const fileError = selectedFileError();
    if (fileError) {
      status.textContent = fileError;
      status.className = "form-status error";
      return;
    }

    status.textContent = "";
    status.className = "form-status";
    await prepareEstimate(form);
  });
}

// Only load the decorative intro on larger displays. Stop after one pass.
const intro = document.querySelector('#page-video-bg video[preload="none"]');
const introMedia = intro?.querySelector("source")?.media;
if (introMedia && !navigator.connection?.saveData && window.matchMedia(introMedia).matches) {
  intro.play().catch(() => {});
}

// Keep playback intentional, including when a visitor returns to the gallery.
const repairVideos = document.querySelectorAll(".repair-video");
const pauseOffscreen = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) entry.target.pause();
      }
    })
  : null;
repairVideos.forEach(video => {
  pauseOffscreen?.observe(video);
  video.addEventListener("play", () => {
    repairVideos.forEach(other => { if (other !== video) other.pause(); });
  });
  video.addEventListener("playing", () => video.classList.add("playing"));
  video.addEventListener("pause", () => video.classList.remove("playing"));
});

const reviewTrack = document.querySelector(".reviews-track");
const reviewToggle = document.querySelector(".review-toggle");
if (reviewTrack && reviewToggle) {
  // Repeat the strip visually, keeping only the originals accessible.
  const originals = Array.from(reviewTrack.children);
  for (const card of originals) {
    const copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    reviewTrack.append(copy);
  }
  reviewTrack.classList.add("looping");
  reviewToggle.hidden = false;
  reviewToggle.addEventListener("click", () => {
    const paused = reviewTrack.classList.toggle("paused");
    reviewToggle.textContent = paused ? "Play reviews" : "Pause reviews";
  });
}
