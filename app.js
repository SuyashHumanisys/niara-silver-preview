const LIVE = "https://jewellery-website-project.onrender.com";

const bag = JSON.parse(sessionStorage.getItem("niara-preview-bag") || "[]");

const menuBtn = document.querySelector("[data-menu-open]");
const menuClose = document.querySelector("[data-menu-close]");
const bagOpen = document.querySelector("[data-bag-open]");
const bagClose = document.querySelector("[data-bag-close]");
const bagList = document.querySelector("[data-bag-list]");
const bagCount = document.querySelector("[data-bag-count]");
const bagTotal = document.querySelector("[data-bag-total]");
const toast = document.querySelector("[data-toast]");
const menu = document.querySelector("#menu");
const bagPanel = document.querySelector("#bag");

let lastFocus = null;

function saveBag() {
  sessionStorage.setItem("niara-preview-bag", JSON.stringify(bag));
}

function money(value) {
  return "₹" + Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderBag() {
  const count = bag.reduce((sum, item) => sum + item.qty, 0);
  const total = bag.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  bagCount.textContent = String(count);
  bagCount.hidden = count === 0;
  if (bagTotal) bagTotal.textContent = money(total);
  if (!bag.length) {
    bagList.innerHTML = '<p class="bag-empty">Your preview bag is empty.</p>';
    return;
  }
  bagList.innerHTML = bag.map((item) => `
    <div class="bag-item">
      <img src="${escapeHtml(item.image)}" alt="">
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <div class="meta">${money(item.price)}</div>
        <div class="qty">
          <button type="button" data-qty="${escapeHtml(item.id)}" data-delta="-1" aria-label="Decrease quantity of ${escapeHtml(item.name)}">−</button>
          <span>${item.qty}</span>
          <button type="button" data-qty="${escapeHtml(item.id)}" data-delta="1" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
        </div>
        <a class="text-link bag-view" href="${escapeHtml(item.href)}">View on current store</a>
      </div>
      <button class="icon-btn" type="button" data-remove="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}">×</button>
    </div>
  `).join("");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function focusables(panel) {
  return [...panel.querySelectorAll("a, button")].filter((node) => !node.disabled);
}

function setOpen(kind, open) {
  const isMenu = kind === "menu-open";
  const panel = isMenu ? menu : bagPanel;
  const trigger = isMenu ? menuBtn : bagOpen;
  const otherKind = isMenu ? "bag-open" : "menu-open";
  const otherPanel = isMenu ? bagPanel : menu;
  const otherTrigger = isMenu ? bagOpen : menuBtn;
  if (open) {
    lastFocus = document.activeElement;
    if (document.body.classList.contains(otherKind)) {
      document.body.classList.remove(otherKind);
      otherPanel?.setAttribute("aria-hidden", "true");
      otherTrigger?.setAttribute("aria-expanded", "false");
    }
  }
  document.body.classList.toggle(kind, open);
  panel?.setAttribute("aria-hidden", open ? "false" : "true");
  trigger?.setAttribute("aria-expanded", open ? "true" : "false");
  const locked = document.body.classList.contains("menu-open") || document.body.classList.contains("bag-open");
  document.body.classList.toggle("locked", locked);
  if (open) {
    const preferred = isMenu ? menuClose : bagClose;
    (preferred || focusables(panel)[0])?.focus();
  }
  else if (!locked && lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

function trapFocus(event) {
  if (event.key !== "Tab") return;
  const panel = document.body.classList.contains("menu-open") ? menu : document.body.classList.contains("bag-open") ? bagPanel : null;
  if (!panel) return;
  const nodes = focusables(panel);
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

menuBtn?.addEventListener("click", () => setOpen("menu-open", true));
menuClose?.addEventListener("click", () => setOpen("menu-open", false));
bagOpen?.addEventListener("click", () => setOpen("bag-open", true));
bagClose?.addEventListener("click", () => setOpen("bag-open", false));
document.querySelector("[data-menu-backdrop]")?.addEventListener("click", () => setOpen("menu-open", false));
document.querySelector("[data-bag-backdrop]")?.addEventListener("click", () => setOpen("bag-open", false));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (document.body.classList.contains("menu-open")) setOpen("menu-open", false);
    if (document.body.classList.contains("bag-open")) setOpen("bag-open", false);
  }
  trapFocus(event);
});

menu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setOpen("menu-open", false));
});

document.querySelectorAll("[data-add]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest("[data-product]");
    const id = card.dataset.product;
    const existing = bag.find((item) => item.id === id);
    if (existing) existing.qty += 1;
    else {
      bag.push({
        id,
        name: card.dataset.name,
        price: card.dataset.price,
        image: card.dataset.image.split("?")[0],
        href: card.dataset.href,
        qty: 1,
      });
    }
    saveBag();
    renderBag();
    setOpen("bag-open", true);
  });
});

bagList?.addEventListener("click", (event) => {
  const qtyBtn = event.target.closest("[data-qty]");
  if (qtyBtn) {
    const item = bag.find((entry) => entry.id === qtyBtn.dataset.qty);
    if (!item) return;
    item.qty += Number(qtyBtn.dataset.delta);
    if (item.qty < 1) bag.splice(bag.indexOf(item), 1);
    saveBag();
    renderBag();
    return;
  }
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  const index = bag.findIndex((item) => item.id === button.dataset.remove);
  if (index >= 0) bag.splice(index, 1);
  saveBag();
  renderBag();
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((node) => observer.observe(node));

function syncRailOffset() {
  const rail = document.querySelector(".rail");
  const jumps = document.querySelector(".jumps");
  const header = document.querySelector(".site-header");
  if (!rail) return;
  const railSticky = getComputedStyle(rail).position === "sticky";
  const railH = railSticky ? Math.round(rail.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty("--rail", `${Math.round(rail.getBoundingClientRect().height)}px`);
  const headerH = header ? Math.round(header.getBoundingClientRect().height) : 76;
  const jumpsSticky = Boolean(jumps) && getComputedStyle(jumps).position === "sticky";
  const jumpsH = jumpsSticky ? Math.round(jumps.getBoundingClientRect().height) : 0;
  const pad = headerH + railH + jumpsH + 10;
  document.documentElement.style.scrollPaddingTop = "0px";
  document.querySelectorAll(".section").forEach((section) => {
    section.style.scrollMarginTop = `${pad}px`;
  });
}
syncRailOffset();
window.addEventListener("resize", syncRailOffset);

const jumpLinks = [...document.querySelectorAll(".jumps a")];
const jumpSections = jumpLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

function spyMarker() {
  const header = document.querySelector(".site-header");
  const rail = document.querySelector(".rail");
  const jumps = document.querySelector(".jumps");
  let marker = header ? header.getBoundingClientRect().bottom : 76;
  if (rail && getComputedStyle(rail).position === "sticky") {
    marker += rail.getBoundingClientRect().height;
  }
  if (jumps && getComputedStyle(jumps).position === "sticky") {
    marker += jumps.getBoundingClientRect().height;
  }
  return marker + 28;
}

let activeJump = "";

function updateSpy() {
  const marker = spyMarker();
  let current = null;
  jumpSections.forEach((section) => {
    if (section.getBoundingClientRect().top <= marker) current = section;
  });
  const next = current ? `#${current.id}` : "";
  jumpLinks.forEach((link) => {
    const on = Boolean(next) && link.getAttribute("href") === next;
    link.classList.toggle("is-active", on);
    if (on) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  if (next !== activeJump) {
    const jumps = document.querySelector(".jumps");
    const link = jumpLinks.find((item) => item.getAttribute("href") === next);
    if (jumps && jumps.scrollWidth > jumps.clientWidth + 4) {
      if (!next) jumps.scrollTo({ left: 0, behavior: "smooth" });
      else if (link) {
        const left = link.offsetLeft - (jumps.clientWidth - link.offsetWidth) / 2;
        jumps.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
      }
    }
  }
  activeJump = next;
  syncOverflowFades();
}

function syncOverflowFades() {
  [".rail", ".jumps"].forEach((selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.classList.toggle("can-left", el.scrollLeft > 4);
    el.classList.toggle("can-right", max > 4 && el.scrollLeft < max - 4);
  });
}

let spyTick = 0;
window.addEventListener("scroll", () => {
  if (spyTick) return;
  spyTick = requestAnimationFrame(() => {
    spyTick = 0;
    updateSpy();
  });
}, { passive: true });
window.addEventListener("resize", () => {
  updateSpy();
  syncOverflowFades();
});
document.querySelector(".rail")?.addEventListener("scroll", syncOverflowFades, { passive: true });
document.querySelector(".jumps")?.addEventListener("scroll", syncOverflowFades, { passive: true });
updateSpy();
syncOverflowFades();
document.fonts?.ready.then(() => {
  syncRailOffset();
  updateSpy();
});

renderBag();

document.querySelectorAll('a[href^="/"]').forEach((link) => {
  const path = link.getAttribute("href");
  if (path === "/") return;
  link.href = LIVE + path;
});
