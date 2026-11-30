/* dolgovalex.com: окна разделов, вкладки, чат по материалам сайта с заявкой, баннер cookie.
   У каждого раздела и экрана свой адрес (/komandam/pilot/, /pogruzhenie/, /stati/<статья>/): такие страницы
   собирает _tools/build_pages.py, а здесь переходы между ними идут без перезагрузки. Старые ссылки
   вида /#pilot переводятся на новые адреса. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SPRITE = ($("use")?.getAttribute("href") || "").split("#")[0];
  const icon = n => `<svg class="i" aria-hidden="true"><use href="${SPRITE}#${n}"/></svg>`;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const overlay = () => matchMedia("(max-width: 1279px)").matches;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lc = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : "";

  /* ─── разделы, вкладки, экраны внутри раздела ─── */
  const TITLES = { home: "Главная", komandam: "Командам", lichno: "Для себя", harness: "Управление агентами", metod: "Метод", bio: "Обо мне", stati: "Статьи", itogi: "Итоги" };
  /* короткие адреса: раздел и экран внутри (имя экрана) или место на странице (#якорь) */
  const ALIAS = {
    programmy: ["komandam", "obzor"], navyk: ["komandam", "navyk"], agent: ["komandam", "agent"], pilot: ["komandam", "pilot"], sistema: ["komandam", "sistema"],
    "agenty-v-dele": ["lichno", "aia-2026-12"], "ai-express": ["itogi", "ai-express-2026-11"], vibecoding: ["itogi", "ai-express-2026-11"], pogruzhenie: ["lichno", "pogruzhenie"], konsultaciya: ["lichno", "konsultaciya"], mastermind: ["lichno", "pogruzhenie"],
    kontur: ["harness", "#hz-corp"], opyt: ["bio", "#bio-teach"], produkty: ["bio", "#bio-prod"], sdelano: ["bio", "#bio-site"],
    "dlya-sebya": ["lichno"], upravlenie: ["harness"], tarify: ["harness", "#hz-tariffs"], podgotovka: ["komandam", "podgotovka"],
    /* старые адреса сайта */
    obuchenie: ["komandam", "obzor"], soprovozhdenie: ["harness"], konsultacii: ["lichno", "konsultaciya"], about: ["bio"], manifest: ["metod"],
  };
  /* адрес раздела и экрана внутри него */
  function pathFor(s, sub) {
    if (s === "komandam") return sub && sub !== "obzor" ? `/komandam/${sub}/` : "/komandam/";
    if (s === "lichno") return sub === "konsultaciya" ? "/konsultaciya/" : sub === "aia-2026-12" ? "/agenty-v-dele/" : "/pogruzhenie/";
    if (s === "stati") return sub && sub !== "spisok" ? `/stati/${sub}/` : "/stati/";
    if (s === "itogi") return `/itogi/${sub || "kazan-2026-11"}/`;
    return { home: "/", harness: "/upravlenie-agentami/", metod: "/metod/", bio: "/obo-mne/" }[s] || "/";
  }
  function fromPath(path) {
    const m = path.replace(/index\.html$/, "").replace(/\/?$/, "/").match(/^\/([^/]+)\/(?:([^/]+)\/)?$/);
    if (!m) return path === "/" || path === "" || /^\/index\.html$/.test(path) ? ["home"] : null;
    const [, a, b] = m;
    if (a === "komandam") return ["komandam", b || "obzor"];
    if (a === "stati") return ["stati", b || "spisok"];
    if (a === "itogi") return ["itogi", b || "kazan-2026-11"];
    if (b) return null;
    return { "agenty-v-dele": ["lichno", "aia-2026-12"], "ai-express": ["itogi", "ai-express-2026-11"], vibecoding: ["itogi", "ai-express-2026-11"], pogruzhenie: ["lichno", "pogruzhenie"], konsultaciya: ["lichno", "konsultaciya"], "upravlenie-agentami": ["harness"], metod: ["metod"], "obo-mne": ["bio"] }[a] || null;
  }
  /* Яндекс Метрика: цели и просмотры страниц при переходах внутри сайта. Счётчик есть только после согласия на cookie. */
  const YM = 108677290;
  const goal = (name, params) => { try { if (window.ym) window.ym(YM, "reachGoal", name, params); } catch (e) { /* без счётчика молчим */ } };
  /* цель на любой ссылке или кнопке с data-goal (билеты, Telegram, итоги) */
  document.addEventListener("click", e => { const g = e.target.closest("[data-goal]"); if (g) goal(g.dataset.goal); }, true);
  const hit = (url, referer) => { try { if (window.ym) window.ym(YM, "hit", url, { title: document.title, referer }); } catch (e) { /* без счётчика молчим */ } };
  /* заголовки и описания страниц: их пишет сборщик страниц в <script id="routes"> */
  let META = {};
  try { META = JSON.parse(document.getElementById("routes")?.textContent || "{}"); } catch (e) { META = {}; }
  const SUBNAME = { navyk: "Навык", agent: "Агент", pilot: "Пилот", sistema: "Система", "aia-2026-12": "Агенты в деле", pogruzhenie: "Погружение в ИИ", konsultaciya: "Консультация" };
  const app = $("#ap");
  let opened = [];
  let cur = "home", curSub = "";
  const seen = new Set();

  $$(".ap-nav a").forEach(a => { a.title = a.textContent.trim(); });

  function setSub(win, name) {
    const subs = $$(".sub", win);
    if (!subs.length) return;
    if (!subs.some(x => x.dataset.sub === name)) name = subs[0].dataset.sub;
    subs.forEach(x => { x.hidden = x.dataset.sub !== name; });
    $$(".win-nav [data-sub]", win).forEach(b => b.classList.toggle("on", b.dataset.sub === name));
    const pane = $(".win-pane", win);
    if (pane) pane.scrollTop = 0;
    curSub = name;
    if (SUBNAME[name]) seen.add(SUBNAME[name]);
  }
  $$(".win-nav [data-sub]").forEach(b => b.addEventListener("click", () => route(b.closest(".ap-view").dataset.view, b.dataset.sub, "push")));
  $$("tr[data-go]").forEach(tr => { tr.tabIndex = 0; tr.addEventListener("click", () => go(tr.dataset.go)); tr.addEventListener("keydown", e => { if (e.key === "Enter") go(tr.dataset.go); }); });

  /* разбор имени: раздел, экран (или #якорь) */
  function resolve(token) {
    let s = token, sub = null;
    if (ALIAS[s]) [s, sub] = ALIAS[s];
    if (!TITLES[s]) return null;
    return [s, sub];
  }
  /* перейти: нарисовать раздел и обновить адрес (push — новая запись в истории, replace — заменить, none — не трогать) */
  function route(s, sub, mode = "push", anchor = "") {
    render(s, sub);
    if (anchor) scrollToAnchor(anchor);
    const url = pathFor(cur, curSub) + (anchor ? "#" + anchor : "");
    const before = location.href;
    if (mode !== "none" && url !== location.pathname + location.hash) history[mode === "replace" ? "replaceState" : "pushState"]({}, "", url);
    const m = META[pathFor(cur, curSub)];
    if (m) {
      document.title = m.t;
      document.querySelector('meta[name="description"]')?.setAttribute("content", m.d);
      document.querySelector('link[rel="canonical"]')?.setAttribute("href", "https://dolgovalex.com" + pathFor(cur, curSub));
    }
    if (mode === "push" && location.href !== before) hit(location.href, before);
  }
  function scrollToAnchor(id) {
    const el = document.getElementById(id), pane = el?.closest(".win-pane");
    if (!el || !pane) return;
    pane.scrollTop = 0;
    pane.scrollTop = el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
  }
  function render(s, sub) {
    if (!TITLES[s]) s = "home";
    const prev = pageName();
    cur = s; curSub = "";
    $$(".ap-view").forEach(v => { v.hidden = v.dataset.view !== s; });
    $$("[data-s]").forEach(a => a.dataset.s === s ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    if (s !== "home") { if (!opened.includes(s)) opened.push(s); seen.add(TITLES[s]); }
    app.classList.toggle("in-section", s !== "home");
    renderTabs();
    sheet(false);
    const view = $(`.ap-view[data-view="${s}"]`);
    if ($(".sub", view)) setSub(view, sub && !sub.startsWith("#") ? sub : ($(".win-nav [data-sub].on", view)?.dataset.sub || null));
    const pane = $(".win-pane", view);
    if (pane) {
      if (sub && sub.startsWith("#")) {
        const el = document.getElementById(sub.slice(1));
        pane.scrollTop = 0;
        if (el) pane.scrollTop = el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
      } else if (!$(".sub", view)) pane.scrollTop = 0;
      spy(pane);
    }
    context(s);
    if (booted && !touched && !busy && !inForm && pageName() !== prev) start(true);
  }
  function go(token) {
    const r = resolve(token); if (!r) return;
    const [s, sub] = r;
    if (sub && sub.startsWith("#")) route(s, null, "push", sub.slice(1)); else route(s, sub, "push");
  }
  const show = go;
  /* ссылки на разделы сайта открываются внутри, без перезагрузки */
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download")) return;
    const u = new URL(a.getAttribute("href"), location.href);
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.hash && !resolve(u.hash.slice(1))) {
      if (document.getElementById(u.hash.slice(1))?.closest(".win-pane")) { e.preventDefault(); scrollToAnchor(u.hash.slice(1)); }
      return;
    }
    const hashTok = u.hash && resolve(u.hash.slice(1));
    if (u.pathname === location.pathname && hashTok) { e.preventDefault(); go(u.hash.slice(1)); return; }
    const r = fromPath(u.pathname);
    if (!r) return;
    e.preventDefault();
    route(r[0], r[1], "push", u.hash.slice(1));
  });
  window.addEventListener("popstate", () => { const r = fromPath(location.pathname) || ["home"]; route(r[0], r[1], "none", location.hash.slice(1)); });
  window.addEventListener("hashchange", () => { const t = location.hash.slice(1); if (resolve(t)) go(t); });

  function renderTabs() {
    const box = $("#tabs");
    box.innerHTML = "";
    const tab = (s, closable) => {
      const t = document.createElement("div");
      t.className = "ap-tab" + (closable ? " closable" : "");
      t.setAttribute("role", "tab");
      t.setAttribute("aria-selected", String(s === cur));
      t.tabIndex = 0;
      t.innerHTML = `<span>${TITLES[s]}</span>` + (closable ? `<button class="x" type="button" aria-label="Закрыть вкладку ${TITLES[s]}">${icon("x")}</button>` : "");
      t.addEventListener("click", e => { if (e.target.closest(".x")) { e.stopPropagation(); closeTab(s); } else route(s, null, "push"); });
      t.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); route(s, null, "push"); } });
      box.append(t);
    };
    tab("home", false);
    opened.forEach(s => tab(s, true));
    if (!opened.length) {
      const h = document.createElement("span");
      h.className = "ap-tabs-hint";
      h.textContent = "Разделы открываются вкладками";
      box.append(h);
    }
  }
  function closeTab(s) {
    opened = opened.filter(x => x !== s);
    if (cur === s) route(opened[opened.length - 1] || "home", null, "push"); else renderTabs();
  }

  /* оглавление длинного раздела: переход и подсветка при прокрутке */
  const spied = new WeakSet();
  function spy(pane) {
    const nav = pane.parentElement.querySelector(".win-nav");
    const btns = nav ? $$("button[data-to]", nav) : [];
    if (!btns.length) return;
    const update = () => {
      const top = pane.getBoundingClientRect().top;
      let on = btns[0];
      for (const b of btns) {
        const el = document.getElementById(b.dataset.to);
        if (el && el.getBoundingClientRect().top - top < 120) on = b;
      }
      if (pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 4) on = btns[btns.length - 1];
      btns.forEach(b => b.classList.toggle("on", b === on));
    };
    if (!spied.has(pane)) {
      spied.add(pane);
      pane.addEventListener("scroll", update, { passive: true });
      btns.forEach(b => b.addEventListener("click", () => {
        document.getElementById(b.dataset.to)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }));
    }
    update();
  }

  /* сетка темпа запусков управления агентами */
  $$(".pace-r").forEach(r => {
    const n = +r.dataset.every;
    for (let m = 1; m <= 12; m++) {
      const i = document.createElement("i");
      if ((m - 1) % n === 0) { i.className = "on"; i.title = `месяц ${m}: новый процесс`; }
      r.append(i);
    }
  });

  /* «Ещё» на телефоне */
  const moreBtn = $("#moreBtn"), moreSheet = $("#moreSheet");
  function sheet(open) { moreSheet.hidden = !open; moreBtn.setAttribute("aria-expanded", String(open)); }
  moreBtn.addEventListener("click", () => sheet(moreSheet.hidden));
  document.addEventListener("click", e => { if (!moreSheet.hidden && !e.target.closest("#moreSheet, #moreBtn")) sheet(false); });

  /* ─── ассистент ─── */
  const chat = $("#chat"), log = $("#chLog"), form = $("#chForm"), input = $("#chIn"), ctxBox = $("#chCtx");
  const L = {};
  let pending = null, busy = false, inForm = false, touched = false, booted = false;
  const pageName = () => (TITLES[cur] || "Главная") + (SUBNAME[curSub] ? " · " + SUBNAME[curSub] : (cur === "itogi" && curSub ? " · " + (document.querySelector(`[data-view="itogi"] .win-nav button[data-sub="${curSub}"] b`)?.textContent || "") : (cur === "stati" && curSub && curSub !== "spisok" ? " · " + (document.querySelector(`.sub[data-sub="${curSub}"]`)?.dataset.t || "").slice(0, 40) : "")));
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  /* Сервис чата: адрес в <html data-chat-api="https://...">. Без адреса чат работает по демо-сценарию.
     На localhost адрес можно передать параметром ?chat_api=..., на сайте — нельзя (иначе чужая ссылка
     могла бы увести переписку и заявку на чужой сервер). */
  const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  /* на своей машине боевой сервис не трогаем: только явный ?chat_api=... */
  const API = ((isLocal ? new URLSearchParams(location.search).get("chat_api") : document.documentElement.dataset.chatApi) || "").replace(/\/$/, "");
  const H = [];
  let lastAction = "";
  const sendButton = form.querySelector('[type="submit"]');
  function setBusy(on) {
    busy = on;
    sendButton.disabled = on;
    $("#chReset").disabled = on;
    log.setAttribute("aria-busy", String(on));
  }
  function persist() {
    try { sessionStorage.setItem("chatTranscript", JSON.stringify({ sid: SID, messages: H.slice(-24), action: lastAction, lead: Object.fromEntries(Object.values(LEAD_MAP).filter(k => L[k]).map(k => [k, L[k]])) })); } catch (e) { /* переписка остаётся в открытой вкладке */ }
  }
  let SID = "";
  try { SID = sessionStorage.getItem("chatSid") || ""; } catch (e) { SID = ""; }
  if (!SID) {
    SID = ((crypto.randomUUID && crypto.randomUUID()) || (Date.now().toString(36) + Math.random().toString(36).slice(2))).replace(/[^\w-]/g, "");
    try { sessionStorage.setItem("chatSid", SID); } catch (e) { /* без хранилища сессия живёт до перезагрузки */ }
  }
  const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  const TG = `<a class="ch-tg-in" href="https://t.me/dolgovalex" target="_blank" rel="noopener" data-goal="chat_tg_click">Написать Александру в Telegram</a>`;
  const LEAD_MAP = { topic: "topic", details: "detail", role: "role", company: "company", size: "size", format: "format", channel: "channel", time: "time", where: "where", source: "source" };
  async function llm(text, retry = false) {
    if (busy) return;
    pending = null; setBusy(true); clearChips();
    if (!retry) H.push({ role: "user", text });
    persist();
    const t = add("bot typing", "<i></i><i></i><i></i>");
    let d;
    try {
      const r = await fetch(API + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: SID, page: pageName().slice(0, 60), message: text, history: H.slice(-25, -1) }), signal: AbortSignal.timeout(55000) });
      d = await r.json();
      if (!r.ok || !d || !d.reply) throw new Error("chat " + r.status);
    } catch (e) {
      goal("chat_error");
      d = { reply: "Связь с чатом прервалась. Попробуйте ещё раз или напишите Александру напрямую.", action: "none", chips: [], model_status: "unavailable" };
    }
    t.remove(); setBusy(false);
    if (d.model_status === "unavailable" || d.handoff_reason === "чат недоступен") {
      add("bot", `Сейчас модель не отвечает. Можно повторить вопрос — контекст разговора сохранён. Или ${TG.replace("Написать Александру в Telegram", "напишите Александру в Telegram")}.`);
      chips([{ label: "Повторить вопрос", action: () => llm(text, true) }]);
      return;
    }
    H.push({ role: "assistant", text: d.reply || "" });
    if (H.length > 24) H.splice(0, H.length - 24);
    lastAction = ["show_form", "handoff"].includes(d.action) ? d.action : "";
    for (const [k, v] of Object.entries(LEAD_MAP)) if (d.lead && d.lead[k]) L[v] = d.lead[k];
    persist();
    const msg = add("bot", fmt(d.reply || ""));
    if (d.action && d.action !== "none") goal("chat_ai_" + d.action, { page: pageName() });
    if (d.action === "open_section" && d.section) {
      const name = SUBNAME[d.section] || TITLES[d.section];
      msg.insertAdjacentHTML("beforeend", `<div class="mlink"><button type="button" class="btn btn-outline btn-sm">${icon("arrow-right")}${name ? `Открыть «${name}»` : "Открыть раздел"}</button></div>`);
      $("button", msg).addEventListener("click", () => { go(d.section); if (overlay()) closeChat(); });
    }
    if (d.action === "show_form" || d.action === "handoff") { await contact(); return; }
    if (d.chips && d.chips.length) chips(d.chips.map(c => ({ label: c, action: () => { if (busy) return; clearChips(); add("me", esc(c)); llm(c); } })));
    else pending = onTopic;
  }
  const scrollEnd = () => { log.scrollTop = log.scrollHeight; };

  function openChat(focus = true) {
    goal("chat_open");
    if (overlay()) { chat.classList.add("open"); fitVV(); }
    else { chat.classList.remove("flash"); void chat.offsetWidth; chat.classList.add("flash"); setTimeout(() => chat.classList.remove("flash"), 700); }
    if (focus && !input.disabled) setTimeout(() => input.focus({ preventScroll: true }), overlay() ? 260 : 0);
  }
  function closeChat() { chat.classList.remove("open"); fitVV(); }
  /* iOS: клавиатура не уменьшает окно, поэтому чат на телефоне подгоняем под видимую область */
  const VV = window.visualViewport;
  function fitVV() {
    if (!VV || !chat.classList.contains("open") || !matchMedia("(max-width: 760px)").matches) { chat.style.removeProperty("--vvh"); chat.style.removeProperty("--vvt"); chat.classList.remove("kb"); return; }
    chat.classList.toggle("kb", VV.height < innerHeight * .8);
    chat.style.setProperty("--vvh", Math.round(VV.height) + "px");
    chat.style.setProperty("--vvt", Math.round(VV.offsetTop) + "px");
    scrollEnd();
  }
  if (VV) { VV.addEventListener("resize", fitVV); VV.addEventListener("scroll", fitVV); }
  $$("[data-chat-open]").forEach(b => b.addEventListener("click", () => openChat()));
  $$("[data-chat-close]").forEach(b => b.addEventListener("click", closeChat));
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeChat(); sheet(false); } });
  document.addEventListener("click", e => {
    const d = e.target.closest("[data-diag]");
    if (d) { openChat(false); restartWith(T.diag, diag); return; }
    const f = e.target.closest("[data-chat-focus]");
    if (f) { openChat(f.dataset.topic === T.pq); if (f.dataset.topic) restartWith(f.dataset.topic, () => onTopic(f.dataset.topic)); }
  });
  /* вход по ролям: раздел открывается, ассистент знает, кто пришёл */
  $$("[data-role]").forEach(a => a.addEventListener("click", () => { L.role = a.dataset.role; }));

  function add(cls, html) {
    const d = document.createElement("div");
    d.className = "msg " + cls;
    if (cls === "me") { touched = true; ctxBox.hidden = true; }
    d.innerHTML = html;
    log.append(d);
    scrollEnd();
    return d;
  }
  async function say(html, ms = 650) {
    busy = true;
    const t = add("bot typing", "<i></i><i></i><i></i>");
    t.setAttribute("aria-label", "Печатает");
    await wait(ms);
    t.remove();
    const d = add("bot", html);
    busy = false;
    return d;
  }
  function chips(list) {
    const w = document.createElement("div");
    w.className = "chips";
    list.forEach(c => {
      const o = typeof c === "string" ? { label: c } : c;
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = o.label;
      b.addEventListener("click", () => { if (busy) return; if (o.action) o.action(); else answer(o.label); });
      w.append(b);
    });
    log.append(w);
    scrollEnd();
  }
  const clearChips = () => $$(".chips", log).forEach(c => c.remove());
  async function ask(html, list, fn) {
    await say(html);
    if (list && list.length) chips(list);
    pending = fn;
  }
  function answer(text, typed = false) {
    if (busy) return;
    if (API && !inForm) { clearChips(); add("me", esc(text)); llm(text); return; }
    if (!pending) { add("me", esc(text)); say("Записал, добавлю к заявке."); return; }
    clearChips();
    add("me", esc(text));
    const fn = pending; pending = null;
    fn(text);
  }
  /* начать новую ветку разговора, не дожидаясь текущей */
  function restartWith(label, fn) {
    if (busy || inForm) return;
    clearChips(); pending = null;
    add("me", esc(label));
    if (API) llm(label); else fn();
  }
  function autosize() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; }
  input.addEventListener("input", autosize);
  input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v || input.disabled || busy) return;
    input.value = ""; autosize();
    if (!touched) goal("chat_message");
    answer(v, true);
  });
  const lock = (on, hint) => { inForm = on; input.disabled = on; input.placeholder = on ? hint : "Опишите задачу своими словами"; context(cur); };
  const freeze = el => $$("button, input, select", el).forEach(x => { x.disabled = true; });

  const T = { diag: "Подобрать программу за 3 минуты", learn: "Обучить команду работе с агентами", proc: "Перевести процесс компании на агентов", solo: "Хочу разобраться сам",
    signup: "Узнать о встрече", pq: "Вопрос о встрече", cons: "Записаться на консультацию", express: "Ссылка на встречу 4 декабря" };
  /* подсказка над полем ввода: одна главная кнопка для раздела */
  const CTX = {
    home: [T.diag, () => diag()],
    komandam: ["Какая программа подойдёт нам?", () => diag()],
    lichno: [T.signup, () => signup()],
    harness: ["Какой тариф нам подойдёт?", () => diag()],
    metod: ["Как это выглядит на наших задачах?", () => diag()],
    bio: ["Обсудить задачу", () => onTopic(T.learn)],
    stati: ["Задать вопрос", () => input.focus()],
    itogi: ["Обсудить программу для команды", () => onTopic(T.learn)],
  };
  function context(s) {
    const c = s === "lichno" && curSub === "aia-2026-12" ? [T.express, () => express()] : CTX[s];
    if (!c || inForm || touched) { ctxBox.hidden = true; return; }
    ctxBox.hidden = false;
    ctxBox.innerHTML = `<span>Вы в разделе «${esc(pageName())}»</span>`;
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = c[0];
    b.addEventListener("click", () => { openChat(false); restartWith(c[0], c[1]); });
    ctxBox.append(b);
  }
  /* приветствие чата зависит от раздела, где его открыли */
  function greet() {
    const prog = SUBNAME[curSub];
    if (cur === "komandam" && ["navyk", "agent", "pilot", "sistema"].includes(curSub))
      return [`Вы смотрите программу «${prog}». Подскажу, подойдёт ли она вашей команде, и соберу заявку.`, [`Подойдёт ли нам «${prog}»?`, "Что нужно подготовить?", `Обсудить «${prog}»`]];
    if (cur === "komandam") return ["Подберу программу для команды и подскажу стоимость. Можно пройти короткую диагностику или сразу описать задачу.", [T.diag, "Чем «Агент» отличается от «Пилота»?", "Сколько стоит для 20 человек?", T.learn]];
    if (cur === "lichno" && curSub === "konsultaciya") return ["Консультация один на один, онлайн или в Москве. Экспресс — разбираемся с проблемой за час, 20 000 ₽. Глубокое погружение — два часа с рекомендациями, 37 000 ₽. Какой вопрос хотите разобрать?", [T.cons, "Какие будут публичные встречи?"]];
    if (cur === "lichno" && curSub === "aia-2026-12") return ["4 декабря в 13:00 МСК выступаю в клубе «Агенты в деле» с темой «Как научить команду работать с ИИ-агентами». Встреча открытая, онлайн в Zoom, вход свободный.", [T.express, "О чём встреча?", "Кому подойдёт?"]];
    if (cur === "lichno") return ["В декабре планируем офлайн-встречу «Погружение в ИИ» о втором мнении, контексте, инструментах и эффективности. Точная дата уточняется.", [T.signup, "Кому подойдёт встреча?"]];
    if (cur === "harness") return ["Расскажу про управление агентами и подберу тариф. Какой процесс хотите перевести на агентов первым?", ["Продажи и КП", "Закупки и тендеры", "Отчётность", "У нас уже есть агенты"]];
    if (cur === "metod") return ["Могу показать, как метод выглядит на ваших задачах.", [T.diag, "Чем это отличается от курсов по промптам?", T.solo]];
    if (cur === "bio") return ["Можно обсудить обучение для команды, выступление или публичные встречи.", ["Пригласить выступить", T.learn, T.solo]];
    if (cur === "stati") return ["Подскажу, с чего начать, или отвечу на вопрос по работе с агентами.", ["С чего начать работу с агентами?", "Как сделать, чтобы ИИ помнил контекст?", T.solo]];
    return ["Привет. Это ИИ по материалам Александра. Помогу разобраться с обучением и агентами: с чего начать, что попробовать на вашей задаче и какой формат подойдёт. Что хотите изменить в своей работе?", [T.diag, T.learn, T.proc, T.solo]];
  }
  const SCRIPTED = new Set(Object.values(T));
  /* кнопка приветствия: сценарий, если он есть, иначе вопрос нейросети (или общий сценарий без неё) */
  function pick(label) {
    if (API) return llm(label);
    if (cur === "harness" && ["Продажи и КП", "Закупки и тендеры", "Отчётность"].includes(label)) { L.topic = T.proc; L.detail = label; return askRole(); }
    if (label === "У нас уже есть агенты") { L.role = "Агенты уже есть"; L.topic = T.proc; L.detail = label; return askRole(); }
    if (/^Обсудить «/.test(label)) { L.format = SUBNAME[curSub]; return onTopic(T.learn); }
    if (label === "Пригласить выступить") { L.topic = "Выступление"; return ask("О каком событии речь: тема, аудитория и дата?", ["Конференция", "Внутреннее событие компании", "Расскажу сам"], async d => { L.detail = d; await contact(); }); }
    if (SCRIPTED.has(label) || !API) return onTopic(label);
    return llm(label);
  }

  const ROLES = ["Собственник", "Руководитель отдела", "Отвечаю за обучение"];

  async function start(quiet = false, fresh = false) {
    if (busy) return;
    if (fresh) {
      SID = crypto.randomUUID(); lastAction = "";
      try { sessionStorage.setItem("chatSid", SID); sessionStorage.removeItem("chatTranscript"); } catch (e) { /* без хранилища */ }
    }
    log.innerHTML = ""; touched = false; H.length = 0;
    const role = L.role;
    Object.keys(L).forEach(k => delete L[k]);
    if (role) L.role = role;
    pending = null; busy = false; lock(false);
    $("#tgDemo").hidden = true;
    if (!API) add("sys", "Прототип: чат идёт по готовому сценарию, без нейросети.");
    const [text, list] = greet();
    await say(esc(text), quiet ? 250 : 650);
    chips(list.slice(0, 3).map(l => ({ label: l, action: () => { clearChips(); add("me", esc(l)); pick(l); } })));
    pending = onTopic;
  }
  async function onTopic(t) {
    goal("chat_topic", { topic: String(t).slice(0, 60), page: pageName() });
    if (t === T.diag) return diag();
    if (t === T.express || t === "Встреча 4 декабря") return express();
    if (t === T.signup || t === "Узнать о декабрьской встрече") return signup();
    if (t === T.cons) return consult();
    if (t === T.pq) { pending = onTopic; return say("Спрашивайте о темах и формате. Дату, место и условия сообщим позже."); }
    if (API && !SCRIPTED.has(t)) return llm(t);
    L.topic = t;
    if (!L.format && t === T.learn && SUBNAME[curSub] && cur === "komandam") L.format = SUBNAME[curSub];
    if (t === T.learn) return ask("Сколько человек будет учиться и из каких отделов?", ["До 15 человек", "От 16 до 25", "Больше 25"], onDetail);
    if (t === T.proc) return ask("Какой процесс болит сильнее всего? Например, путь от заявки клиента до отправленного КП.", ["Продажи и КП", "Закупки и тендеры", "Отчётность", "Другой процесс"], onDetail);
    if (t === T.solo) return ask("Для себя есть открытая встреча клуба «Агенты в деле» 4 декабря, декабрьская офлайн-встреча об ИИ и личная консультация. Что вам ближе?", ["Встреча 4 декабря", "Встреча об ИИ в декабре", "Личная консультация"], d => d === "Встреча 4 декабря" ? express() : d === "Личная консультация" ? consult() : onDetail(d));
    L.topic = "Своя задача"; L.detail = t;
    return askRole();
  }
  async function onDetail(d) { L.detail = d; await askRole(); }
  /* интерес к публичным встречам и запись на консультацию */
  const AIA_URL = "https://aia-club.ru/events/2026-12-04-aleksandr-dolgov/";
  async function express() {
    goal("chat_aia_event");
    pending = onTopic;
    await say(`4 декабря, пятница, 13:00 МСК: открытая встреча клуба «Агенты в деле» — «Как научить команду работать с ИИ-агентами». Разговор с ведущим Данилом Письменным и вопросы участников. Онлайн в Zoom, вход свободный, вступать в клуб не нужно. Ссылка на подключение и кнопка «добавить в календарь» на странице встречи: <a href="${AIA_URL}" target="_blank" rel="noopener" data-goal="aia_club_click">aia-club.ru/events/2026-12-04-aleksandr-dolgov</a>.`);
  }
  async function signup() {
    goal("public_events_interest");
    const event = "Погружение в ИИ в декабре";
    L.topic = event; L.format = "Интерес к анонсу";
    await ask("Когда появятся дата и подробности, сообщить вам о событии «" + event + "»?", ["Да, сообщите", "Сначала задам вопрос"], async d => { if (d === "Сначала задам вопрос") { pending = onTopic; return say("Спрашивайте. Если детали ещё не утверждены, так и скажу."); } L.detail = d; await contact(); });
  }
  async function consult() {
    goal("signup_konsultaciya");
    L.topic = "Консультация";
    await ask("Какой формат вам ближе? Экспресс — разбираемся с проблемой за час, 20 000 ₽. Глубокое погружение — два часа с рекомендациями, 37 000 ₽.", ["Экспресс, 1 час · 20 000 ₽", "Глубокое погружение, 2 часа · 37 000 ₽", "Пока не знаю"], async f => { L.format = f; await ask("Какой вопрос или задачу хотите разобрать?", ["Свой процесс", "Рабочая среда и агенты", "С чего начать компании"], async d => { L.detail = d; await contact(); }); });
  }
  async function askRole() {
    if (L.role) { await suggest(); return askChannel(); }
    await ask("В какой компании вы работаете и какая у вас роль? Можно коротко, например «производство, собственник».", ROLES, async r => { L.role = r; await suggest(); await askChannel(); });
  }
  async function suggest() {
    let s, txt;
    if (L.topic === T.proc || L.role === "Агенты уже есть") { L.format = "Управление агентами"; s = "harness"; txt = "Это задача для управления агентами: запускаем процесс за две недели, два месяца внедряем на живых данных, дальше поддерживаем. Если агенты у вас уже есть, начинаем с корпоративного контура."; }
    else if (L.topic === T.solo || L.role === "Для себя") { L.format = "Погружение в ИИ"; s = "pogruzhenie"; txt = "В декабре планируем офлайн-встречу об ИИ для всех, кто хочет разобраться в инструментах, контексте и проверке ответов. Точную дату и условия сообщим позже. Если нужен личный разбор сейчас, можно выбрать консультацию."; }
    else if (L.role === "Собственник") { L.format = "Пилот"; s = "pilot"; txt = "Подойдёт Пилот: отделы проектируют агентов на данных компании, а вечером первого дня руководители выбирают первые процессы, ответственных и бюджет на модели."; }
    else { L.format = "Агент"; s = "agent"; txt = "Подойдёт программа «Агент»: за день каждый отдел собирает агента на своей задаче и проверяет его на своих примерах." + (/16|25/.test(L.detail || "") ? " Для группы больше 15 человек стоимость выше на 20%." : ""); }
    const name = SUBNAME[s] || TITLES[s];
    const d = await say(`${esc(txt)}<div class="mlink"><button type="button" class="btn btn-outline btn-sm">${icon("arrow-right")}Открыть «${name}»</button></div>`, 900);
    $("button", d).addEventListener("click", () => { go(s); if (overlay()) closeChat(); });
  }

  /* экспресс-диагностика: пять вопросов и короткий разбор */
  async function diag() {
    goal("diag_start");
    L.topic = "Подбор программы";
    await ask("Пять коротких вопросов. Сколько человек в компании?", ["До 20", "От 20 до 100", "От 100 до 500", "Больше 500"], async size => {
      L.size = size; goal("diag_step", { n: 1 });
      await ask("Какая работа съедает больше всего часов руками?", ["Заявки и КП", "Документы и договоры", "Отчёты и сводки", "Ответы клиентам", "Другое"], async work => {
        L.work = work; goal("diag_step", { n: 2 });
        await ask("Сколько часов в неделю на это уходит у отдела?", ["До 10", "От 10 до 40", "Больше 40"], async hours => {
          L.hours = hours; goal("diag_step", { n: 3 });
          await ask("Сотрудники уже работают с ИИ?", ["Нет", "Пробуют сами", "Есть свои агенты"], async ai => {
            L.ai = ai; goal("diag_step", { n: 4 });
            if (L.role) return report();
            await ask("И последний: кто вы в компании?", ROLES, async r => { L.role = r; await report(); });
          });
        });
      });
    });
  }
  async function report() {
    goal("diag_report");
    const month = { "До 10": "до 40 часов в месяц", "От 10 до 40": "от 40 до 160 часов в месяц", "Больше 40": "больше 160 часов в месяц" }[L.hours];
    const tariff = { "До 20": "Старт", "От 20 до 100": "Стандарт", "От 100 до 500": "Бизнес", "Больше 500": "Анлимит" }[L.size];
    let s, why;
    if (L.ai === "Есть свои агенты") { s = "harness"; L.format = "Управление агентами с корпоративным контуром"; why = "агенты уже есть, их нужно собрать в одно место с версиями и взять на поддержку"; }
    else if (L.role === "Собственник" && L.hours !== "До 10") { s = "pilot"; L.format = "Пилот"; why = "часов много, а собственнику нужно выбрать первые процессы и проверить агентов на данных компании"; }
    else if (L.ai === "Нет" && L.hours === "До 10") { s = "navyk"; L.format = "Навык"; why = "команда начинает с нуля, первый навык даст понятный результат за четыре часа"; }
    else { s = "agent"; L.format = "Агент"; why = "за день каждый отдел соберёт агента на этой работе и проверит его на своих примерах"; }
    L.detail = `${L.work}, ${lc(L.hours)} ч в неделю, компания ${lc(L.size)} человек, ИИ: ${lc(L.ai)}`;
    const rows = [["Отдать агентам первым", L.work], ["Сейчас уходит руками", month], ["С чего начать", `${L.format}: ${why}`], ["Дальше", `управление агентами, ориентир по размеру компании: тариф «${tariff}»`]];
    const d = await say(`<b>Разбор</b><dl class="sum rep">${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl><div class="mlink"><button type="button" class="btn btn-outline btn-sm">${icon("arrow-right")}Открыть «${SUBNAME[s] || TITLES[s]}»</button></div>`, 1100);
    $("button", d).addEventListener("click", () => { go(s); if (overlay()) closeChat(); });
    await ask("Передать этот разбор Александру?", ["Созвониться", "Переписка в Telegram", "Письмом на почту", "Пока не надо"], async c => {
      if (c === "Пока не надо") { await say("Хорошо. Разбор останется здесь, вернуться к нему можно в любой момент."); chips([{ label: "Начать заново", action: () => start(false, true) }]); return; }
      await onChannel(c);
    });
  }

  async function askChannel() { await ask("Как удобнее продолжить?", ["Созвониться", "Переписка в Telegram", "Письмом на почту"], onChannel); }
  async function onChannel(c) {
    L.channel = c; goal("chat_channel", { channel: c });
    if (c === "Созвониться") {
      return ask("Когда вам удобно созвониться?", ["Завтра до обеда", "Завтра после обеда", "В течение недели"], async t => {
        L.time = t;
        await ask("Где удобнее говорить?", ["Звонок в Telegram", "Телемост или Zoom", "По телефону"], async w => { L.where = w; await contact(); });
      });
    }
    await contact();
  }
  async function contact() {
    goal("lead_form");
    const kind = L.channel === "Письмом на почту" ? "email" : (L.where === "По телефону" ? "phone" : "tg");
    const lbl = { email: "Почта", phone: "Телефон", tg: "Telegram или телефон" }[kind];
    const mode = { email: "email", phone: "tel", tg: "text" }[kind];
    const d = await say(`Как к вам обращаться и куда ответить?
      <form class="mform" novalidate>
        <label>Имя<input class="ym-disable-keys" name="name" autocomplete="given-name" value="${esc(L.name || "")}"></label>
        <label>${lbl}<input class="ym-disable-keys" name="contact" inputmode="${mode}" value="${esc(L.contact || "")}"></label>
        ${L.channel ? "" : `<label>Как удобнее<select name="channel"><option>Переписка в Telegram</option><option>Созвониться</option><option>Письмом на почту</option></select></label>`}
        <label>Откуда вы о нас узнали<select name="source"><option value="">Выберите</option><option>Школа клуба «Команда»</option><option>ИИ-модуль в Казани</option><option>Рекомендация</option><option>Поиск в интернете</option><option>Telegram-канал</option><option>Другое</option></select></label>
        <label class="ck"><input type="checkbox" name="ok"><span>Согласен на обработку персональных данных по <a href="/privacy/" target="_blank" rel="noopener">политике</a></span></label>
        <p class="err" hidden></p>
        <button class="btn btn-primary btn-sm" type="submit">Дальше</button>
      </form>`, 700);
    lock(true, "Заполните форму выше");
    const f = $("form", d);
    f.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(f), err = $(".err", f);
      const name = String(fd.get("name") || "").trim(), ct = String(fd.get("contact") || "").trim();
      if (!name || !ct) { err.textContent = "Укажите имя и контакт, чтобы Александр мог ответить."; err.hidden = false; return; }
      if (!fd.get("ok")) { err.textContent = "Без согласия на обработку данных передать заявку нельзя."; err.hidden = false; return; }
      L.name = name; L.contact = ct; L.source = String(fd.get("source") || "") || L.source || "не указано";
      if (fd.get("channel")) L.channel = String(fd.get("channel"));
      freeze(f); lock(false);
      summary();
    });
    setTimeout(() => $("input", f)?.focus({ preventScroll: true }), 50);
  }
  const how = () => L.channel === "Созвониться" ? `созвон: ${lc(L.time)}, ${lc(L.where)}` : (L.channel === "Письмом на почту" ? "письмо на почту" : "переписка в Telegram");
  async function summary() {
    goal("lead_summary");
    const rows = [["Задача", L.topic], ["Подробности", L.detail], ["Роль", L.role], ["Предложил", L.format], ["Связь", how()], ["Контакт", `${L.name}, ${L.contact}`]];
    const d = await say(`Вот что я передам Александру:<dl class="sum">${rows.filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl><div class="row"><button class="btn btn-primary btn-sm" type="button" data-send>Отправить</button><button class="btn btn-ghost btn-sm" type="button" data-fix>Исправить</button></div>`, 800);
    $("[data-send]", d).addEventListener("click", () => { freeze(d); send(); });
    $("[data-fix]", d).addEventListener("click", () => { freeze(d); add("me", "Исправить"); contact(); });
  }
  async function send() {
    if (busy) return;
    setBusy(true);
    add("me", "Отправить");
    const next = L.channel === "Созвониться"
      ? `Александр или его ассистент напишет вам, чтобы подтвердить звонок: ${lc(L.time)}, ${lc(L.where)}.`
      : (L.channel === "Письмом на почту" ? "Александр или его ассистент ответит вам на почту." : "Александр или его ассистент напишет вам в Telegram.");
    if (API) {
      let ok = false;
      try {
        const r = await fetch(API + "/api/lead", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session: SID, name: L.name, contact: L.contact, consent: true, channel: L.channel || "", time: L.time || "",
            place: L.where || "", source: L.source || "", topic: L.topic || "", details: L.detail || "", role: L.role || "",
            company: L.company || "", size: L.size || "", format: L.format || "", seen: [...seen].join(", ").slice(0, 300), page: pageName().slice(0, 60) }), signal: AbortSignal.timeout(30000) });
        ok = r.ok && (await r.json()).ok;
      } catch (e) { ok = false; }
      if (!ok) {
        goal("lead_error");
        await say(`Заявка не ушла: связь с сервером прервалась. Ваши ответы остались здесь. Нажмите «Отправить ещё раз» или ${TG.replace("Написать Александру в Telegram", "напишите Александру в Telegram")}, почта bonjour@dolgovalex.com.`);
        setBusy(false); pending = null; chips([{ label: "Отправить ещё раз", action: () => { clearChips(); send(); } }, { label: "Начать заново", action: () => start(false, true) }]); return;
      }
      goal("lead_sent", { format: L.format || "", page: pageName() });
      await say(`Передал. ${esc(next)}`, 400);
    } else {
      await say(`Передал. ${esc(next)} Если вопрос срочный, напишите напрямую: @dolgovalex.`, 900);
      tg();
    }
    setBusy(false); lastAction = ""; persist();
    pending = null;
    chips([{ label: "Начать заново", action: () => start(false, true) }]);
  }
  function tg() {
    const rows = [["Имя", L.name], ["Контакт", L.contact], ["Задача", L.topic], ["Подробности", L.detail], ["Роль", L.role], ["Предложил", L.format], ["Связь", how()], ["Откуда", L.source], ["Смотрел", [...seen].join(", ") || "только главную"]];
    const flag = L.source === "ИИ-модуль в Казани" ? `<p class="flag">Участник модуля IT-Парка: по договору продажа с их согласия, 10% организатору и сводка раз в неделю.</p>` : "";
    $("#tgMsg").innerHTML = `<p class="bot-n">Долгов, Эй Ай · заявки</p><p><b>Новая заявка с сайта</b></p><dl>${rows.filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>${flag}<div class="btns"><span>Взять в работу</span><span>Открыть переписку</span></div>`;
    $("#tgDemo").hidden = false;
  }
  $("#tgClose").addEventListener("click", () => { $("#tgDemo").hidden = true; });
  $("#chReset").addEventListener("click", () => start(false, true));

  /* cookie: Яндекс Метрика включается только после согласия */
  const CK = "cookieConsent";
  const metrika = () => { const sc = document.createElement("script"); sc.src = "/assets/analytics.js"; sc.defer = true; document.head.append(sc); };
  let consent = null;
  try { consent = localStorage.getItem(CK); } catch (e) { consent = null; }
  if (consent === "yes") metrika();
  else if (consent !== "no" && !/claudeusercontent|claude\.ai/.test(location.hostname)) {
    const bar = document.createElement("div");
    bar.className = "cookie"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Cookie");
    bar.innerHTML = `<p>Сайт использует cookie Яндекс Метрики, чтобы считать посещения. <a href="/privacy/#cookie">Подробнее</a></p><div class="row"><button class="btn btn-primary btn-sm" type="button" data-ck="yes">Принять</button><button class="btn btn-ghost btn-sm" type="button" data-ck="no">Отказаться</button></div>`;
    bar.addEventListener("click", e => {
      const b = e.target.closest("[data-ck]"); if (!b) return;
      try { localStorage.setItem(CK, b.dataset.ck); } catch (err) { /* без хранилища спросим снова */ }
      if (b.dataset.ck === "yes") metrika();
      bar.remove();
    });
    document.body.append(bar);
  }

  /* старт */
  {
    const t = location.hash.slice(1), r = resolve(t);
    if (r) { const [rs, rsub] = r; if (rsub && rsub.startsWith("#")) route(rs, null, "replace", rsub.slice(1)); else route(rs, rsub, "replace"); }
    else { const pr = fromPath(location.pathname) || ["home"]; route(pr[0], pr[1], "none", t); }
  }
  async function restore() {
    if (API) {
      try {
        const saved = JSON.parse(sessionStorage.getItem("chatTranscript") || "null");
        if (saved?.sid === SID && Array.isArray(saved.messages) && saved.messages.length) {
          const messages = saved.messages.slice(-24).filter(m => ["user", "assistant"].includes(m.role) && typeof m.text === "string" && m.text.length <= 4000);
          if (messages.length) {
            H.push(...messages);
            for (const m of H) add(m.role === "user" ? "me" : "bot", fmt(m.text));
            touched = true; context(cur);
            if (saved.lead && typeof saved.lead === "object") {
              for (const k of Object.values(LEAD_MAP)) if (typeof saved.lead[k] === "string") L[k] = saved.lead[k].slice(0, 200);
            }
            if (["show_form", "handoff"].includes(saved.action)) { lastAction = saved.action; await contact(); }
            if (H.at(-1).role === "user") chips([{ label: "Повторить вопрос", action: () => llm(H.at(-1).text, true) }]);
            return;
          }
        }
      } catch (e) { /* повреждённая локальная история — новый разговор */ }
    }
    await start();
  }
  restore().then(() => { booted = true; });
})();
