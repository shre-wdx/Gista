/* Gista app. You normally don't need to edit this file: settings are in config.js */
const C = window.GISTA, OUTLETS = C.outlets;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safe = u => /^https?:\/\//i.test(u || "") ? esc(u) : "#";
const load = (k, d = []) => { try { return JSON.parse(localStorage.getItem("gista_" + k)) ?? d } catch (e) { return d } };
const keep = (k, v) => { try { localStorage.setItem("gista_" + k, JSON.stringify(v)); return true } catch (e) { return false } };

const page = document.body.dataset.page;
const prefs = { saved: load("saved"), likes: load("likes"), outlets: load("outlets"), topics: load("topics"), icon: load("icon", "") };
let STORIES = C.sheetCsvUrl ? load("cache") : window.GISTA_STORIES;
const view = (() => { try { return JSON.parse(sessionStorage.getItem("gista_view")) || {} } catch (e) { return {} } })();
let tab = view.tab || "Top stories", query = view.query || "", beatsTab = view.beatsTab || null, covOpen = view.covOpen || {}, notice = "", dirty = false;
const remember = () => { try { sessionStorage.setItem("gista_view", JSON.stringify({ tab, query, beatsTab, covOpen })) } catch (e) {} };
if ($("q")) $("q").value = query;

const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
const HEART = svg('<path transform="translate(0 -1.3)" d="M12 21s-7.5-4.6-9.5-9.2C1.100 8.6 3.2 5 6.8 5c2.1 0 3.600 1.200 5.200 3 1.600-1.800 3.100-3 5.2-3 3.600 0 5.700 3.600 4.3 6.8C19.500 16.4 12 21 12 21z"/>');
const BOOKMARK = svg('<path d="M6 3h12v18l-6-4-6 4z"/>');
const SHARE = svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>');
const BULB = svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.7.7 1 1.500 1 2.500h6c0-1 .3-1.800 1-2.500A6 6 0 0 0 12 3z"/>');

/* Visit tracking (only works once clarityId is filled in) */
function track(name, tags = {}) {
  if (!window.clarity) return;
  for (const k in tags) window.clarity("set", k, String(tags[k]).slice(0, 200));
  window.clarity("event", name);
}

/* Dates: 2026-12-26, 26/12/2026 (day first) or 26 Dec 2026 */
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function parseDate(v) {
  const d = String(v || "").trim(); let m, y, mo, day;
  if ((m = d.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [y, mo, day] = [+m[1], +m[2], +m[3]];
  else if ((m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) [y, mo, day] = [+m[3], +m[2], +m[1]];
  else if ((m = d.match(/^(\d{1,2})[ -]([A-Za-z]{3,})[ ,-]+(\d{4})$/))) [y, mo, day] = [+m[3], MONTHS.findIndex(x => x.toLowerCase() === m[2].slice(0, 3).toLowerCase()) + 1, +m[1]];
  else return null;
  const t = new Date(y, mo - 1, day);
  return t.getMonth() === mo - 1 && t.getDate() === day ? t : null;
}
function when(v) {
  const t = parseDate(v); if (!t) return esc(v);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const days = Math.round((now - t) / 864e5);
  const full = `${t.getDate()} ${MONTHS[t.getMonth()]} ${t.getFullYear()}`;
  return days === 0 ? "Today, " + full : days === 1 ? "Yesterday, " + full : full;
}
const stamp = s => +(parseDate(s.date) || 0);
const newest = a => [...a].sort((x, y) => stamp(y) - stamp(x));
const cats = () => [...new Set(STORIES.map(s => s.category).filter(Boolean))];

/* ---------- story cards ---------- */
const isSaved = l => prefs.saved.some(x => x.link === l);
const findStory = l => STORIES.find(s => s.link === l) || prefs.saved.find(s => s.link === l);
const logo = n => {
  const o = Object.hasOwn(OUTLETS, n) ? OUTLETS[n] : { color: "#555", short: (n || "?")[0], logo: "" };
  return `<span class="logo" style="background:${esc(o.color)}">${esc(o.short)}${o.logo ? `<img src="${esc(o.logo)}" alt="" onerror="this.remove()">` : ""}</span>`;
};
const open_ = s => `href="${safe(s.link)}" target="_blank" rel="noopener" data-open="${esc(s.link)}"`;
const photo = s => `<a class="photo" ${open_(s)} aria-label="${esc(s.title)}">${esc(s.source)}${s.image ? `<img src="${safe(s.image)}" alt="" loading="lazy" onerror="this.remove()">` : ""}</a>`;
const src = s => `<div class="src">${logo(s.source)}${esc(s.source)}</div>`;
const head = (h, s) => `<a ${open_(s)}><${h}>${esc(s.title)}</${h}></a>`;
const summary = s => s.summary ? `<p class="sum">${esc(s.summary)}</p>` : "";
const icon = (kind, s, on, label, pic) => `<button class="ic${on ? " on" : ""}" data-${kind}="${esc(s.link)}" aria-label="${label}">${pic}</button>`;
const meta = s => `<div class="meta"><span>${when(s.date)}</span><span class="acts">${icon("like", s, prefs.likes.includes(s.link), "Like", HEART)}${icon("save", s, isSaved(s.link), "Save", BOOKMARK)}${icon("share", s, false, "Share", SHARE)}</span></div>`;

const major = s => `<article class="major">${photo(s)}${src(s)}${head("h3", s)}${summary(s)}${meta(s)}</article>`;
const row = s => `<article class="row"><div>${src(s)}${head("h3", s)}${summary(s)}${meta(s)}</div>${photo(s)}</article>`;
const empty = t => `<div class="empty">${t}</div>`;
const list = (a, none = "Nothing here yet.") => a.length ? a.map(row).join("") : empty(none);
function lead(s, rel) {
  return `<div class="cluster"><article class="lead">${photo(s)}${src(s)}${head("h3", s)}${summary(s)}${meta(s)}</article>
  ${rel.length ? `<div class="rail">${rel.map(r => `<div class="mini">${src(r)}${head("h4", r)}${meta(r)}</div>`).join("")}</div>
  <button class="coverage" data-cov="${esc(s.group)}">${covOpen[s.group] ? "Hide full coverage" : "Full coverage of this story"}</button>
  ${covOpen[s.group] ? rel.map(row).join("") : ""}` : ""}</div>`;
}

/* ---------- search: similar words, small typos, best and newest first ---------- */
const SIMILAR = [
  ["fees","fee","school fees","tuition","payment","charges","bursary"],
  ["uisu","students union","student union","su"],
  ["hall","halls","hostel","hostels","hor","accommodation"],
  ["exam","exams","examination","test","results"],
  ["election","elections","vote","inaugurat","sworn","president elect"],
  ["quiz","competition","debate","contest"],
  ["grant","grants","funding","award","scholarship","money"],
  ["vc","vice chancellor","vice-chancellor"],
  ["admission","admitted","fresher","freshers","orientation","new students"]
];
const STOP = new Set("a an the of is are was were who what when where how why which in on for to at and or ui does do did about school news latest".split(" "));
const words = t => String(t || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function near(a, b) { /* true if one letter is wrong, missing or extra */
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}
function hit(list, term, typo) {
  if (/[ -]/.test(term)) return (" " + list.join(" ") + " ").includes(" " + words(term).join(" "));
  if (term.length <= 3) return list.some(w => w === term || w === term + "s");
  return list.some(w => w.startsWith(term) || (typo && term.length >= 5 && near(w, term)));
}
function search(q) {
  let rest = " " + words(q).join(" ") + " ";
  const ideas = [];
  SIMILAR.forEach(group => {
    const found = group.map(t => " " + words(t).join(" ") + " ").filter(t => rest.includes(t));
    if (!found.length) return;
    ideas.push({ terms: group, typo: false });
    found.sort((a, b) => b.length - a.length).forEach(t => rest = rest.replace(t, " "));
  });
  words(rest).filter(w => !STOP.has(w)).forEach(w => ideas.push({ terms: [w], typo: true }));
  return newest(STORIES).map(s => {
    const strong = words(s.title + " " + (s.keywords || "")), weak = words([s.summary, s.category, s.source].join(" "));
    const score = ideas.reduce((n, i) => n + (i.terms.some(t => hit(strong, t, i.typo)) ? 3 : i.terms.some(t => hit(weak, t, i.typo)) ? 1 : 0), 0);
    return { s, score };
  }).filter(x => x.score).sort((a, b) => b.score - a.score || stamp(b.s) - stamp(a.s)).map(x => x.s);
}

/* ---------- pages ---------- */
function home() {
  const all = newest(STORIES);
  if (!all.length) return empty(C.sheetCsvUrl && !notice ? "Loading stories…" : "No stories yet.");
  if (query) return `<h2>Results for “${esc(query)}”</h2>` + list(search(query), "No story about that yet. Try another word, like “hall” or “quiz”.");
  if (tab !== "Top stories") return `<h2>${esc(tab)}</h2>` + list(tab === "All stories" ? all : all.filter(s => s.category === tab));
  const top = all.find(s => s.level === "top") || all[0];
  const rel = all.filter(s => s !== top && top.group && s.group === top.group);
  const majors = all.filter(s => s !== top && !rel.includes(s) && (s.level === "major" || s.level === "top")).slice(0, 4);
  const rest = all.filter(s => s !== top && !rel.includes(s) && !majors.includes(s));
  return `<div class="home"><section>${lead(top, rel)}${majors.length ? `<h2>Major stories</h2><div class="majors">${majors.map(major).join("")}</div>` : ""}</section>
  <section><h2>Latest</h2>${list(rest)}<a class="join" href="${safe(C.signupUrl)}" target="_blank" rel="noopener" data-signup><strong>Get the weekly digest</strong>The week's UI stories in one email.<br><em>Join the list</em></a></section></div>`;
}

const followBtn = (kind, name, on) => `<button class="fbtn${on ? " on" : ""}" data-${kind}="${esc(name)}">${on ? "✓ Following" : "+ Follow"}</button>`;
const hashOutlet = () => { try { const n = decodeURIComponent(location.hash.replace(/^#outlet=/, "")); return location.hash.startsWith("#outlet=") && Object.hasOwn(OUTLETS, n) ? n : null } catch (e) { return null } };
const count = n => n === 1 ? "1 story" : n + " stories";
function beats() {
  const all = newest(STORIES), one = hashOutlet();
  if (one) {
    const o = OUTLETS[one];
    return `<p><a class="back" href="#">‹ Back to Beats</a></p><div class="ohead">${logo(one)}<h2>${esc(one)}</h2>${followBtn("outlet", one, prefs.outlets.includes(one))}</div>
    ${o.site ? `<p><a href="${safe(o.site)}" target="_blank" rel="noopener"><u>Visit their website</u></a></p>` : ""}${list(all.filter(s => s.source === one), "No stories from this outlet yet.")}`;
  }
  const following = prefs.outlets.length + prefs.topics.length;
  beatsTab = beatsTab || (following ? "mine" : "topics");
  const seg = `<div class="seg">${[["mine","My stories"],["topics","Topics"],["outlets","Outlets"]].map(([k, l]) => `<button data-beats="${k}" class="${beatsTab === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
  if (beatsTab === "mine") {
    const mine = all.filter(s => prefs.outlets.includes(s.source) || prefs.topics.includes(s.category));
    return seg + (following ? list(mine, "No stories on your Beats yet.") : empty("Follow a topic or an outlet, and its stories will show up here."));
  }
  if (beatsTab === "topics") return seg + cats().map(c => `<div class="beat"><div><b>${esc(c)}</b><small>${count(all.filter(s => s.category === c).length)}</small></div>${followBtn("topic", c, prefs.topics.includes(c))}</div>`).join("");
  return seg + `<div class="outlets">${Object.keys(OUTLETS).map(n => `<div class="outlet"><a href="#outlet=${encodeURIComponent(n)}">${logo(n)}</a>
  <button class="star${prefs.outlets.includes(n) ? " on" : ""}" data-outlet="${esc(n)}" aria-label="Follow ${esc(n)}">${prefs.outlets.includes(n) ? "★" : "☆"}</button>
  <span class="n">${esc(n)}</span><small>${count(all.filter(s => s.source === n).length)}</small></div>`).join("")}</div>`;
}

function saved() {
  const mine = prefs.saved.map(x => STORIES.find(s => s.link === x.link) || x);
  return "<h2>Saved stories</h2>" + list(newest(mine), "Tap the bookmark on any story to keep it here.");
}
function account() {
  const picks = [["", "Auto"], ["bulb", BULB], ["🎓", "🎓"], ["🦉", "🦉"], ["⚡", "⚡"], ["🎧", "🎧"]];
  return `<h2>Your account</h2><div class="box">${authBox()}</div>
  <h2>Your icon</h2><div class="picks">${picks.map(([v, l]) => `<button data-icon="${v}" class="${prefs.icon === v ? "on" : ""}">${l}</button>`).join("")}</div>
  <p class="hint">“Auto” shows your Google photo once you sign in, and a bulb before that.</p>
  <div class="box">Choose your topics and outlets on <a href="beats.html"><u>Beats</u></a>.</div>`;
}
function contact() {
  const jobs = [["Report a problem", "Problem on Gista: "], ["Send a story tip", "Story tip for Gista: "], ["Correct or remove a story", "Please correct or remove this story: "]];
  const wa = String(C.whatsapp).replace(/\D/g, "");
  if (!wa && !C.email) return `<h2>Contact us</h2><div class="box">Contact details are coming soon.</div>`;
  return "<h2>Contact us</h2>" + jobs.map(([t, m]) => `<div class="box"><b>${t}</b><br>${wa ? `<a class="btn" href="https://wa.me/${wa}?text=${encodeURIComponent(m)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${C.email ? `<a class="btn" href="mailto:${esc(C.email)}?subject=${encodeURIComponent(t + " (Gista)")}">Email</a>` : ""}</div>`).join("");
}
function privacy() {
  return `<h2>Privacy</h2><div class="box"><b>On your device.</b> Gista keeps your saved stories, likes, Beats and icon in your browser, using site storage similar to cookies.</div>
  <div class="box"><b>If you sign in with Google.</b> We store those same choices with your account, using Google Firebase, so they follow you to other devices. Google gives the site your name, email and photo. We never see your password.</div>
  ${C.clarityId ? `<div class="box"><b>How the site is used.</b> Microsoft Clarity records clicks, scrolling, searches and time on pages, so we can improve Gista.</div>` : ""}
  <div class="box">To ask for your data to be deleted, use <a href="contact.html"><u>Contact us</u></a>.</div>`;
}

const PAGES = { home, beats, saved, account, contact, privacy };
const footer = () => `<p class="foot"><a href="contact.html">Contact us</a><a href="privacy.html">Privacy</a></p><p class="note">Gista links to stories from their publishers. Headlines, photos and logos belong to their owners.</p>`;
function render() {
  remember();
  const t = $("tabs");
  if (t) { const x = t.scrollLeft; t.innerHTML = ["Top stories", ...cats(), "All stories"].map(c => `<button data-tab="${esc(c)}" class="${c === tab && !query ? "on" : ""}">${esc(c)}</button>`).join(""); t.scrollLeft = x; }
  fitHeader();
  $("app").innerHTML = (notice ? `<div class="warn">${esc(notice)}</div>` : "") + PAGES[page]() + footer();
}

/* with very large text, let the header scroll away instead of covering the page */
function fitHeader() { const h = document.querySelector("header"); h.classList.toggle("loose", h.offsetHeight > innerHeight * 0.25); }
addEventListener("resize", fitHeader);

/* ---------- actions ---------- */
function changed(k) {
  dirty = true;
  if (!keep(k, prefs[k]) && !notice) { notice = "Your browser is blocking storage, so this won't be kept after you close the page. Try Chrome, outside private mode."; render(); }
  if (window.cloudSave) cloudSave();
}
function flip(k, v) { const on = !prefs[k].includes(v); prefs[k] = on ? [...prefs[k], v] : prefs[k].filter(x => x !== v); changed(k); return on; }
function mark(kind, link, on) { document.querySelectorAll(`button[data-${kind}]`).forEach(b => { if (b.dataset[kind] === link) b.classList.toggle("on", on); }); }
function share(s) {
  const site = location.protocol.startsWith("http") ? " " + location.origin : "";
  const text = `${s.title} (via Gista${site})`;
  track("share", { story: s.title });
  if (navigator.share) navigator.share({ title: s.title, text, url: s.link }).catch(() => {});
  else window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + s.link), "_blank", "noopener");
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-open]");
  if (a) { const s = findStory(a.dataset.open); if (s) track("open_story", { story: s.title, outlet: s.source }); return; }
  if (e.target.closest("[data-signup]")) { track("signup_click"); return; }
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.like !== undefined) { const on = flip("likes", d.like); mark("like", d.like, on); if (on) track("like", { story: findStory(d.like)?.title }); }
  else if (d.save !== undefined) {
    const s = findStory(d.save); if (!s) return;
    const on = !isSaved(d.save);
    prefs.saved = on ? [...prefs.saved, { ...s }] : prefs.saved.filter(x => x.link !== d.save);
    changed("saved");
    if (page === "saved") render(); else mark("save", d.save, on);
    if (on) track("save", { story: s.title });
  }
  else if (d.share !== undefined) { const s = findStory(d.share); if (s) share(s); }
  else if (d.tab !== undefined) { tab = d.tab; query = ""; $("q").value = ""; render(); scrollTo(0, 0); }
  else if (d.beats !== undefined) { beatsTab = d.beats; render(); }
  else if (d.topic !== undefined) { if (flip("topics", d.topic)) track("follow_topic", { topic: d.topic }); render(); }
  else if (d.outlet !== undefined) { if (flip("outlets", d.outlet)) track("follow_outlet", { outlet: d.outlet }); render(); }
  else if (d.cov !== undefined) { covOpen[d.cov] = !covOpen[d.cov]; render(); }
  else if (d.icon !== undefined) { prefs.icon = d.icon; changed("icon"); avatar(); render(); }
  else if (b.id === "noticeOk") { keep("seen", true); $("bar").remove(); }
});
if ($("q")) { let timer; $("q").addEventListener("input", e => { query = e.target.value.trim(); render(); clearTimeout(timer); timer = setTimeout(() => query && track("search", { search: query }), 1200); }); }
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });
function reread() { for (const k in prefs) prefs[k] = load(k, prefs[k]); avatar(); render(); }
addEventListener("pageshow", e => { if (e.persisted) reread(); });
addEventListener("storage", reread);
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});

function avatar() {
  const a = $("acct"); if (!a) return;
  const pic = load("photo", ""), i = prefs.icon;
  a.innerHTML = i && i !== "bulb" ? `<span class="emo">${esc(i)}</span>` : !i && pic ? `<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">` : BULB;
}

/* ---------- Google Sheet ---------- */
function parseCSV(text) {
  const rows = []; let r = [], f = "", q = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { r.push(f); f = ""; }
    else if (c === "\n") { r.push(f); rows.push(r); r = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  r.push(f); rows.push(r);
  const h = rows.shift().map(x => x.trim().toLowerCase());
  return rows.map(x => Object.fromEntries(h.map((k, i) => [k, (x[i] || "").trim()]))).filter(s => s.title)
    .map(s => ({ ...s, source: s.source || "Gista", link: s.link || "#" + s.title, category: s.category || "Campus", level: (s.level || "normal").toLowerCase() }));
}
async function refresh() {
  if (!C.sheetCsvUrl) return;
  try {
    const res = await fetch(C.sheetCsvUrl, { cache: "no-store", signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined });
    if (!res.ok) throw new Error("the sheet link returned error " + res.status);
    const rows = parseCSV(await res.text());
    if (!rows.length) throw new Error("no 'title' column found: check row 1 and use the CSV link");
    STORIES = rows; keep("cache", rows);
  } catch (err) {
    const why = err.name === "TimeoutError" ? "the connection is too slow" : err.name === "TypeError" ? "no connection, or the sheet is not published" : err.message;
    notice = `Couldn't load the latest stories (${why}).`;
    if (!STORIES.length) STORIES = window.GISTA_STORIES;
  }
  render();
}

/* ---------- visit tracking and its notice ---------- */
if (C.clarityId && location.protocol.startsWith("http")) {
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  const t = document.createElement("script"); t.async = true; t.src = "https://www.clarity.ms/tag/" + encodeURIComponent(C.clarityId); document.head.append(t);
  if (!load("seen", false)) document.body.insertAdjacentHTML("beforeend", `<div id="bar">We record how Gista is used, to improve it. <a href="privacy.html"><u>Privacy</u></a> <button id="noticeOk">OK</button></div>`);
}
