// Portfólio · Vinicius Vicente Rocha
// Melhoria progressiva: sem este arquivo, a página continua completa e legível.
(() => {
  "use strict";

  const EMAIL_PLACEHOLDER = "SEU_EMAIL";
  const TOAST_MS = 2400;
  const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.documentElement.classList.add("js");

  // ---------- datas ("AAAA-MM" -> índice de mês) ----------
  const now = new Date();
  const nowIndex = now.getFullYear() * 12 + now.getMonth();

  function monthIndex(value) {
    if (value === "now") return nowIndex;
    const match = /^(\d{4})-(\d{2})$/.exec(value ?? "");
    if (!match) return null;
    const month = Number(match[2]);
    if (month < 1 || month > 12) return null;
    return Number(match[1]) * 12 + (month - 1);
  }

  function formatMonth(index) {
    return `${MONTHS_PT[index % 12]}/${Math.floor(index / 12)}`;
  }

  function formatDuration(months) {
    const years = Math.floor(months / 12);
    const rest = months % 12;
    if (years === 0) return `${rest} ${rest === 1 ? "mês" : "meses"}`;
    return rest === 0 ? `${years}a` : `${years}a ${rest}m`;
  }

  // ---------- rodapé e números ----------
  function fillDynamicText() {
    document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(now.getFullYear()); });
    document.querySelectorAll("[data-years-since]").forEach((el) => {
      const start = monthIndex(el.dataset.yearsSince);
      if (start === null) return;
      el.textContent = `${Math.floor((nowIndex - start) / 12)}+`;
    });
  }

  // ---------- waterfall da carreira ----------
  function readRoles() {
    return Array.from(document.querySelectorAll(".role[data-start]"))
      .map((el) => {
        const start = monthIndex(el.dataset.start);
        const endRaw = monthIndex(el.dataset.end);
        if (start === null || endRaw === null || endRaw < start) return null;
        return {
          el,
          start,
          end: endRaw + 1, // mês final é inclusivo
          live: el.dataset.end === "now",
          org: el.dataset.org ?? "",
          title: el.querySelector(".role__title")?.textContent.trim() ?? "",
          kind: el.dataset.kind ?? "obs",
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.start - b.start || a.end - b.end);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildWaterfall(container) {
    const roles = readRoles();
    if (roles.length === 0) return;

    const min = Math.min(...roles.map((r) => r.start));
    const max = Math.max(...roles.map((r) => r.end));
    const span = max - min;
    const pct = (value) => `${((value - min) / span) * 100}%`;

    const axis = el("div", "wf-axis");
    axis.append(el("span", "wf-axis__title", `${roles.length} spans`));
    const ticks = el("div", "wf-ticks");
    const grid = el("div", "wf-grid");
    const firstYear = Math.ceil(min / 12);
    const lastYear = Math.floor((max - 1) / 12);
    for (let year = firstYear; year <= lastYear; year += 1) {
      const pos = pct(year * 12);
      const tick = el("span", "wf-tick", String(year));
      tick.style.left = pos;
      ticks.append(tick);
      const line = el("span");
      line.style.left = pos;
      grid.append(line);
    }
    axis.append(ticks);

    const rows = el("div", "wf-rows");
    rows.append(grid);

    roles.forEach((role, i) => {
      const row = el("div", "wf-row");
      const label = el("div", "wf-label");
      label.append(el("b", "", role.org));
      label.append(el("span", "", ` · ${role.title}`));
      label.title = `${role.org} · ${role.title}`;

      const track = el("div", "wf-track");
      // atalho visual só para mouse/toque: a lista de cargos abaixo é a versão acessível
      const bar = el("span", `wf-bar svc--${role.kind}${role.live ? " is-live" : ""}`);
      bar.style.left = pct(role.start);
      bar.style.width = `calc(${pct(role.end)} - ${pct(role.start)})`;
      bar.style.animationDelay = `${i * 90}ms`;
      bar.addEventListener("click", () => openRole(role.el));

      const months = Math.max(1, role.end - role.start);
      const endLabel = role.live ? "hoje" : formatMonth(role.end - 1);
      const dur = el("span", "wf-dur", `${formatDuration(months)} · ${formatMonth(role.start)} → ${endLabel}`);
      const endRatio = (role.end - min) / span;
      if (endRatio > 0.72) {
        dur.classList.add("is-left");
        dur.style.left = pct(role.start);
      } else {
        dur.style.left = pct(role.end);
      }

      track.append(bar, dur);
      row.append(label, track);
      rows.append(row);
    });

    container.replaceChildren(axis, rows);
    container.hidden = false;
    observeOnce(container, () => container.classList.add("is-visible"), 0.35);
  }

  function openRole(article) {
    const details = article.querySelector("details");
    if (details) details.open = true;
    article.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    article.classList.remove("is-flash");
    void article.offsetWidth; // reinicia a animação
    article.classList.add("is-flash");
    article.querySelector("summary")?.focus({ preventScroll: true });
  }

  // ---------- observadores ----------
  function observeOnce(target, callback, threshold = 0.15) {
    if (!("IntersectionObserver" in window)) { callback(); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        callback(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold });
    io.observe(target);
  }

  function setupReveal() {
    if (prefersReducedMotion) return;
    const selector = ".section__head, .roles > li, .project, .mini, .stack > div, .principles li, .closing > div";
    document.querySelectorAll(selector).forEach((node) => {
      node.classList.add("reveal");
      observeOnce(node, (t) => t.classList.add("is-in"), 0.08);
    });
  }

  function setupActiveNav() {
    const links = new Map();
    document.querySelectorAll('.nav a[href^="#"]').forEach((a) => links.set(a.getAttribute("href").slice(1), a));
    if (!("IntersectionObserver" in window) || links.size === 0) return;
    // observa todas as seções; as que não têm link no menu (hero, princípios) limpam o destaque
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.removeAttribute("aria-current"));
        links.get(entry.target.id)?.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id], main [id='contato']").forEach((section) => io.observe(section));
  }

  function setupTopbar() {
    const bar = document.querySelector(".topbar");
    if (!bar) return;
    const update = () => bar.classList.toggle("is-scrolled", window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  // ---------- contato ----------
  let toastTimer = 0;
  function toast(message, { persist = false } = {}) {
    const node = document.querySelector("[data-toast]");
    if (!node) return;
    window.clearTimeout(toastTimer);
    node.textContent = "";
    // limpar e reescrever no próximo frame faz o leitor de tela anunciar mensagens repetidas
    window.requestAnimationFrame(() => { node.textContent = message; });
    if (!persist) toastTimer = window.setTimeout(() => { node.textContent = ""; }, TOAST_MS);
  }

  function setupEmail() {
    const row = document.querySelector("[data-email-row]");
    const text = row?.querySelector("[data-email-text]")?.textContent.trim() ?? "";
    if (!row) return;
    // Enquanto o e-mail não for preenchido, a linha some (nunca mostra o marcador).
    if (text === "" || text === EMAIL_PLACEHOLDER) { row.hidden = true; return; }

    row.querySelector("[data-copy-email]")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        toast("E-mail copiado.");
      } catch {
        toast(`Não consegui copiar. O e-mail é ${text}`, { persist: true });
      }
    });
  }

  // ---------- impressão (currículo) ----------
  function setupPrint() {
    let reopened = [];
    window.addEventListener("beforeprint", () => {
      reopened = Array.from(document.querySelectorAll(".role details:not([open])"));
      reopened.forEach((d) => { d.open = true; });
    });
    window.addEventListener("afterprint", () => {
      reopened.forEach((d) => { d.open = false; });
      reopened = [];
    });
    document.querySelectorAll("[data-print]").forEach((btn) => btn.addEventListener("click", () => window.print()));
  }

  // ---------- início ----------
  fillDynamicText();
  const waterfall = document.querySelector("[data-waterfall]");
  if (waterfall) buildWaterfall(waterfall);
  setupReveal();
  setupActiveNav();
  setupTopbar();
  setupEmail();
  setupPrint();
})();
