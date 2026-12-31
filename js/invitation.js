/* Opening, illustration, and the cards below it.
   Names, date, and venues live in js/config.js. */
(function () {
  const SHIVA = { x: 124, y: 232 };
  const PARVATI = { x: 236, y: 292 };
  const HERO_VIEW = "0 0 400 760";
  const TITLE_VIEW = "0 188 400 292";

  const stage = document.getElementById("stage");
  const story = document.getElementById("story");
  const hero = document.getElementById("hero");
  const soundBtn = document.getElementById("sound");
  const scenes = [...document.querySelectorAll(".scene")];

  let opened = false;
  let met = false;
  let muted = true;
  let soundTouched = false;
  let audioCtx = null;
  let master = null;
  let song = null;
  const SONG_START = 0;
  const timers = [];

  document.title = INVITE.bride + " & " + INVITE.groom + " · Wedding Invitation";

  function openInvite() {
    if (opened) return;
    opened = true;
    stage.classList.add("play");
    if (!soundTouched) setMuted(false);
    else if (!muted) ensureAudio();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      unlock();
      meet();
      later(goToTitle, 800);
      return;
    }
    later(meet, 2300);
    later(unlock, 4450);
    later(goToTitle, 4900);
  }

  function meet() {
    if (met) return;
    met = true;
    burst();
    chime();
  }

  function unlock() {
    stage.classList.add("unlocked");
  }

  function goToTitle() {
    if (!opened) return;
    if (!stage.classList.contains("unlocked")) unlock();
    if (story.scrollTop > 28) return;
    scrollToScene(1);
  }

  function advance(dir) {
    if (!opened) {
      if (dir > 0) openInvite();
      return;
    }
    if (!stage.classList.contains("unlocked")) return;
    const y = story.scrollTop;
    let index = 0;
    scenes.forEach((scene, i) => {
      if (scene.offsetTop <= y + 24) index = i;
    });
    scrollToScene(index + dir);
  }

  function scrollToScene(index) {
    const next = scenes[Math.max(0, Math.min(scenes.length - 1, index))];
    next.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  let scrollTick = false;
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      scrollTick = false;
      const max = story.scrollHeight - story.clientHeight;
      const p = max > 0 ? story.scrollTop / max : 0;
      document.getElementById("progress").style.width = (p * 100) + "%";
      stage.classList.toggle("scrolled", story.scrollTop > 28);
    });
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
  }

  function clearTimers() {
    while (timers.length) clearTimeout(timers.pop());
  }

  function fillCopy() {
    const start = parts(INVITE.ceremonyStart);
    text("brideParents", INVITE.brideParents);
    setOptional("brideHome", INVITE.brideHome);
    const grand = document.getElementById("grand");
    if (INVITE.grandparents) {
      grand.hidden = false;
      grand.innerHTML = "(" + INVITE.grandparents.replace(" & ", " &<br>") + ")";
    } else if (grand) {
      grand.hidden = true;
      grand.textContent = "";
    }
    if (INVITE.solicit) text("solicit", INVITE.solicit);
    text("brideName", INVITE.bride);
    text("groomName", INVITE.groom);
    text("groomLine", "Son of " + INVITE.groomParents);
    setOptional("groomHome", INVITE.groomHome);
    const reception = INVITE.events.find((ev) => ev.name === "Reception") || INVITE.events[0];
    const muhurtham = INVITE.events.find((ev) => ev.name === "Muhurtham") || INVITE.events[1];
    if (reception) {
      text("receptionDate", reception.date || reception.when);
      text("receptionTime", reception.time || "");
    }
    if (muhurtham) {
      text("muhurthamDate", muhurtham.date || muhurtham.when);
      text("muhurthamTime", muhurtham.time || "");
    }
    text("letterVenue", INVITE.venueName || "");
    text("letterAddress", INVITE.venueAddress || "");
    const letterMap = document.getElementById("letterMap");
    if (letterMap) {
      const query = INVITE.mapsQuery || [INVITE.venueName, INVITE.venueAddress].filter(Boolean).join(", ");
      letterMap.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
    }
    text("dateNum", String(start.d));
    text("dateMonth", monthName(start.mo) + " " + start.y);
    text("dateLine", INVITE.dateLine || dateSubtitle());
    text("countLabel", INVITE.countdownLabel);
    fillNames(document.getElementById("titleNames"));
  }

  function fillNames(el) {
    el.replaceChildren();
    const bride = document.createElement("span");
    bride.textContent = INVITE.bride;
    const amp = document.createElement("span");
    amp.className = "amp";
    amp.textContent = "&";
    const groom = document.createElement("span");
    groom.textContent = INVITE.groom;
    el.append(bride, amp, groom);
  }

  function text(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function setOptional(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = value || "";
    el.hidden = !value;
  }

  function parts(iso) {
    const m = String(iso).match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    return { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5] };
  }

  function monthName(n) {
    return ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"][n - 1];
  }

  function dateSubtitle() {
    const s = parts(INVITE.ceremonyStart);
    const e = parts(INVITE.ceremonyEnd);
    const day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
      new Date(Date.UTC(s.y, s.mo - 1, s.d)).getUTCDay()
    ];
    return day + "  |  " + clock(s) + " – " + clock(e);
  }

  function clock(p) {
    const ap = p.h >= 12 ? "PM" : "AM";
    const h = p.h % 12 || 12;
    const min = p.mi ? ":" + String(p.mi).padStart(2, "0") : ":00";
    return h + min + " " + ap;
  }

  function tick() {
    const end = new Date(INVITE.ceremonyStart).getTime();
    let diff = Math.max(0, end - Date.now());
    const sec = Math.floor(diff / 1000);
    text("dd", String(Math.floor(sec / 86400)));
    text("hh", String(Math.floor((sec % 86400) / 3600)).padStart(2, "0"));
    text("mm", String(Math.floor((sec % 3600) / 60)).padStart(2, "0"));
    text("ss", String(sec % 60).padStart(2, "0"));
  }

  function renderEvents() {
    const root = document.getElementById("timeline");
    INVITE.events.forEach((ev) => {
      const row = document.createElement("article");
      row.className = "event";
      const icon = document.createElement("div");
      icon.className = "icon-bubble";
      icon.innerHTML = ICONS[ev.icon] || ICONS.lamp;
      const body = document.createElement("div");
      const h = document.createElement("h3");
      h.textContent = ev.name;
      const when = document.createElement("p");
      when.className = "when";
      when.textContent = ev.when;
      const place = document.createElement("p");
      place.className = "place";
      place.textContent = ev.place;
      const link = document.createElement("a");
      link.className = "dir";
      link.target = "_blank";
      link.rel = "noopener";
      link.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ev.place);
      link.innerHTML = 'Get Directions <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      body.append(h, when, place, link);
      row.append(icon, body);
      root.append(row);
    });
  }

  const ICONS = {
    thaali: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 20c6-7 26-7 32 0" fill="none" stroke="#b8893e" stroke-width="1.5" stroke-linecap="round"/><path d="M24 20 v7" stroke="#b8893e" stroke-width="1.5"/><circle cx="24" cy="32" r="5.5" fill="none" stroke="#b8893e" stroke-width="1.5"/><circle cx="24" cy="32" r="2" fill="#b8893e"/></svg>',
    leaf: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 40C24 40 11 28 15 16c7 4 9 12 9 24z" fill="#e7f3df" stroke="#6d8f62" stroke-width="1.1"/><path d="M24 40c0 0 13-12 9-24-7 4-9 12-9 24z" fill="#f4faef" stroke="#6d8f62" stroke-width="1.1"/><path d="M24 38V18" stroke="#6d8f62" stroke-width="1"/><circle cx="18" cy="22" r="2" fill="#f3c6d4"/><circle cx="31" cy="20" r="2.1" fill="#f6e2a8"/></svg>',
    lamp: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="36" rx="10" ry="3.2" fill="none" stroke="#b8893e" stroke-width="1.3"/><path d="M16 36 20 18h8l4 18" fill="#f8efd4" stroke="#b8893e" stroke-width="1.2"/><path d="M22 18V12h4v6" stroke="#b8893e" stroke-width="1.2"/><path d="M24 5c2 4 2 7 0 9-2-2-2-5 0-9z" fill="#e7a04a"/></svg>',
  };

  function buildDots() {
    const nav = document.getElementById("dots");
    const labels = ["Opening", "The wedding", "Invitation", "Save the date"];
    scenes.forEach((_, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", labels[i] || "Section " + (i + 1));
      if (i === 0) btn.classList.add("on");
      btn.addEventListener("click", () => {
        if (!stage.classList.contains("unlocked")) return;
        scrollToScene(i);
      });
      nav.append(btn);
    });
  }

  function spawnPetals() {
    const layer = document.getElementById("petals");
    const colors = ["#f7d5e0", "#fffaf5", "#f3e2b8", "#f8c3d2", "#ffe8c8"];
    for (let i = 0; i < 12; i++) {
      const petal = document.createElement("i");
      petal.className = "petal";
      petal.style.left = (4 + Math.random() * 90) + "%";
      petal.style.animationDuration = (13 + Math.random() * 14) + "s";
      petal.style.animationDelay = (-Math.random() * 18) + "s";
      petal.style.background = colors[i % colors.length];
      petal.style.opacity = String(0.28 + Math.random() * 0.45);
      petal.style.width = (6 + Math.random() * 5) + "px";
      petal.style.height = (9 + Math.random() * 6) + "px";
      layer.append(petal);
    }
  }

  function burst() {
    const layer = document.getElementById("burst");
    for (let i = 0; i < 26; i++) {
      const bit = document.createElement("i");
      const angle = (Math.PI * 2 * i) / 26 + Math.random() * 0.25;
      const dist = 28 + Math.random() * 130;
      bit.style.setProperty("--x", Math.cos(angle) * dist + "px");
      bit.style.setProperty("--y", Math.sin(angle) * dist + "px");
      bit.style.background = i % 3 === 0 ? "#f0d48a" : i % 3 === 1 ? "#f6c3d4" : "#fff6df";
      bit.style.width = bit.style.height = (4 + (i % 4)) + "px";
      bit.style.animationDelay = (Math.random() * 0.1) + "s";
      layer.append(bit);
      setTimeout(() => bit.remove(), 1500);
    }
  }

  function placeGlow() {
    const mark = document.getElementById("contact-h");
    if (!mark) return;
    const a = mark.getBoundingClientRect();
    const b = hero.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const x = ((a.left + a.width / 2 - b.left) / b.width) * 100;
    const y = ((a.top + a.height / 2 - b.top) / b.height) * 100;
    hero.style.setProperty("--cx", x + "%");
    hero.style.setProperty("--cy", y + "%");
  }

  function setMuted(next) {
    muted = next;
    if (!muted) ensureAudio();
    else if (song) song.pause();
    soundBtn.classList.toggle("is-muted", muted);
    soundBtn.setAttribute("aria-pressed", String(muted));
    soundBtn.setAttribute("aria-label", muted ? "Play sound" : "Mute sound");
  }

  function ensureAudio() {
    if (!song) {
      song = new Audio("assets/whatsapp-audio-2026-12-29-at-23351-pm_iupirBn9.mp3?v=1");
      song.id = "inviteSong";
      song.preload = "auto";
      song.hidden = true;
      document.body.appendChild(song);
      song.addEventListener("ended", () => {
        if (muted) return;
        song.currentTime = SONG_START;
        song.play().catch(() => {});
      });
    }
    const begin = () => {
      const playNow = () => {
        if (!muted) song.play().catch(() => {});
      };
      if (song.currentTime < SONG_START) {
        const onSeek = () => {
          song.removeEventListener("seeked", onSeek);
          playNow();
        };
        song.addEventListener("seeked", onSeek);
        song.currentTime = SONG_START;
      } else {
        playNow();
      }
    };
    if (song.readyState >= 1) begin();
    else song.addEventListener("loadedmetadata", begin, { once: true });
    ensureChime();
  }

  function ensureChime() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      master = audioCtx.createGain();
      master.gain.value = 0.9;
      master.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function chime() {
    if (!audioCtx || muted || !master) return;
    const now = audioCtx.currentTime;
    strike(now, 640);
    strike(now + 0.42, 520);
  }

  function strike(when, freq) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.6, when);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.2);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.08, when + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.5);
    osc.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + 2.7);
  }

  function downloadIcs() {
    const body = INVITE.events.map((ev) => [
      "BEGIN:VEVENT",
      "UID:" + ev.start + "-" + ev.name.replace(/\W/g, "") + "@invitation",
      "DTSTAMP:" + icsStamp(new Date().toISOString()),
      "DTSTART:" + icsStamp(ev.start),
      "DTEND:" + icsStamp(ev.end),
      "SUMMARY:" + icsText(INVITE.bride + " & " + INVITE.groom + " — " + ev.name),
      "LOCATION:" + icsText(ev.place),
      "DESCRIPTION:" + icsText(ev.when),
      "END:VEVENT",
    ].join("\r\n")).join("\r\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding Invitation//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      body,
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = INVITE.bride + "-and-" + INVITE.groom + ".ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function openGoogle() {
    const wedding = INVITE.events.find((ev) => ev.name === "Wedding" || ev.name === "Muhurtham") || INVITE.events[0];
    const details = INVITE.events.map((ev) => ev.name + ": " + ev.when + " — " + ev.place).join("\n");
    const url = "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(INVITE.bride + " & " + INVITE.groom + " — Wedding")
      + "&dates=" + icsStamp(INVITE.ceremonyStart) + "/" + icsStamp(INVITE.ceremonyEnd)
      + "&details=" + encodeURIComponent(details)
      + "&location=" + encodeURIComponent(wedding.place);
    window.open(url, "_blank", "noopener");
  }

  function icsStamp(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }

  function icsText(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\n/g, "\\n");
  }

  function goldWreath() {
    return '<img class="hero-wreath" src="assets/wreath.png?v=5" alt="" aria-hidden="true">';
  }

  function paintedHands() {
    return '<img class="hand hand-ghost hand-shiva" src="assets/shiva-hand.png?v=14" alt="" aria-hidden="true">' +
      '<img class="hand hand-ghost hand-parvati" src="assets/parvati-hand.png?v=14" alt="" aria-hidden="true">' +
      '<img class="hand hand-shiva" src="assets/shiva-hand.png?v=14" alt="Shiva’s hand, marked with vibhuti">' +
      '<img class="hand hand-parvati" src="assets/parvati-hand.png?v=14" alt="Parvati’s hand, with mehendi and bangles">';
  }

  function mountArt() {
    document.getElementById("heroArt").innerHTML =
      '<div class="painted">' +
      '<img class="plate" src="assets/scene-plate.jpg?v=14" alt="">' +
      goldWreath() +
      paintedHands() +
      "</div>";
    document.getElementById("titleArt").innerHTML = "";
    document.querySelectorAll(".hang").forEach((slot, i) => {
      const chains = [78, 96, 96, 74];
      slot.innerHTML = hangBell(chains[i], i);
    });
  }

  function mountOrnaments() {
    const lotus = '<g><ellipse cx="48" cy="46" rx="7" ry="18" fill="#f0b7c8"/><ellipse cx="48" cy="46" rx="7" ry="18" fill="#f7d6e2" transform="rotate(-30 48 46)"/><ellipse cx="48" cy="46" rx="7" ry="18" fill="#f7d6e2" transform="rotate(30 48 46)"/><ellipse cx="48" cy="46" rx="6" ry="16" fill="#e7a3b8" transform="rotate(-56 48 46)"/><ellipse cx="48" cy="46" rx="6" ry="16" fill="#e7a3b8" transform="rotate(56 48 46)"/><ellipse cx="48" cy="50" rx="4.5" ry="6" fill="#f0d48a"/><path d="M14 58c12-8 22 2 34-4 12 6 22-4 34 4" fill="none" stroke="#6d8f62" stroke-width="1.2"/></g>';
    document.querySelectorAll(".lotus").forEach((el) => { el.innerHTML = lotus; });

    const pillar = document.querySelector(".pillar");
    if (pillar) pillar.innerHTML = '<rect x="14" y="18" width="12" height="370" fill="#e8d3a6"/><path d="M12 16h16v14H12z" fill="#d4b56a"/><path d="M10 386h20v16H10z" fill="#d4b56a"/><path d="M16 30c4 10 4 10 8 0" fill="none" stroke="#b8893e" stroke-width="1"/><circle cx="20" cy="70" r="2" fill="#b8893e"/><circle cx="20" cy="110" r="2" fill="#b8893e"/><circle cx="20" cy="150" r="2" fill="#b8893e"/><circle cx="20" cy="190" r="2" fill="#b8893e"/><circle cx="20" cy="230" r="2" fill="#b8893e"/><circle cx="20" cy="270" r="2" fill="#b8893e"/><circle cx="20" cy="310" r="2" fill="#b8893e"/><circle cx="20" cy="350" r="2" fill="#b8893e"/>';

    document.getElementById("ganesha").innerHTML = '<svg viewBox="0 0 64 58" aria-hidden="true"><g fill="none" stroke="#b8893e" stroke-width="1.3" stroke-linecap="round"><path d="M22 18c-8 1-12 9-8 15 2 3 6 3 8 1"/><path d="M42 18c8 1 12 9 8 15-2 3-6 3-8 1"/><ellipse cx="32" cy="30" rx="12" ry="13"/><path d="M27 27c1.6-1 3 .6 2 2"/><path d="M37 27c1.6-1 3 .6 2 2"/><path d="M32 32c.2 8-7 12-9 7"/><path d="M30 36c-4 1.5-3.5 6 .8 5.5"/><path d="M24 14c4-7 12-7 16 0"/><path d="M32 5 l2.4 7 h-4.8 z" fill="#b8893e" stroke="none"/></g><circle cx="32" cy="20" r="1.3" fill="#b64048"/></svg>';

    const sprig = '<path d="M8 52C30 50 52 32 78 16" fill="none" stroke="#6d8f62" stroke-width="1.2"/><ellipse cx="26" cy="44" rx="7" ry="14" fill="#7eae78" transform="rotate(-40 26 44)"/><ellipse cx="44" cy="32" rx="6" ry="12" fill="#5d9460" transform="rotate(-16 44 32)"/><ellipse cx="60" cy="22" rx="5" ry="10" fill="#a3d09a" transform="rotate(14 60 22)"/><circle cx="82" cy="14" r="5" fill="#f3c6d4"/><circle cx="94" cy="20" r="3.6" fill="#f6e2a8"/><circle cx="86" cy="26" r="2.6" fill="#fff"/>';
    document.querySelectorAll(".sprig").forEach((el) => { el.innerHTML = sprig; });

    const lampFooter = document.getElementById("lampFooter");
    if (lampFooter) lampFooter.innerHTML = '<svg viewBox="0 0 160 100" aria-hidden="true"><ellipse cx="70" cy="78" rx="22" ry="6" fill="#e6c36e"/><path d="M54 78 62 40h16l8 38z" fill="#f6e3ad" stroke="#a07838" stroke-width="0.8"/><rect x="67" y="24" width="6" height="16" fill="#e6c36e"/><ellipse cx="70" cy="20" rx="9" ry="10" fill="#f8edd0"/><path d="M70 4c4 6 4 10 0 14-4-4-4-8 0-14z" fill="#f0a13a"/><circle cx="28" cy="82" r="4" fill="#f3c6d4"/><circle cx="40" cy="86" r="3" fill="#fff"/><circle cx="108" cy="84" r="4" fill="#f6e2a8"/><circle cx="120" cy="80" r="3.5" fill="#f3c6d4"/><path d="M18 88c16-10 28 2 52-6" fill="none" stroke="#6d8f62" stroke-width="1"/></svg>';

  }

  function marigoldRow() {
    let dots = "";
    for (let i = 0; i < 14; i++) {
      const x = 36 + i * 22;
      const y = 16 + (i % 2) * 6;
      dots += '<circle cx="' + x + '" cy="' + y + '" r="' + (i % 3 === 0 ? 6 : 5) + '"/>';
    }
    return dots;
  }

  function bellGroup(x, y, chain) {
    return '<g transform="translate(' + x + ',' + y + ')"><line x1="0" y1="0" x2="0" y2="' + chain + '" stroke="#c4a05a" stroke-width="1"/><path d="M-7 ' + chain + ' c-4 0-6 10-3 16 2 4 8 4 10 0 3-6 1-16-3-16z" fill="#e6c36e" stroke="#a07838" stroke-width=".6"/><circle cy="' + (chain + 20) + '" r="2" fill="#f6e7b8"/></g>';
  }

  function hangBell(chain, n) {
    const id = "hangGold" + n;
    return '<svg viewBox="0 0 40 ' + (chain + 44) + '" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8efc8"/><stop offset="1" stop-color="#a87830"/></linearGradient></defs><g transform="translate(20,0)"><g><animateTransform attributeName="transform" type="rotate" values="-4 0 0; 4.5 0 0; -4 0 0" dur="' + (3.2 + n * 0.35) + 's" begin="' + (n * 0.2) + 's" repeatCount="indefinite"/><line x1="0" y1="0" x2="0" y2="' + chain + '" stroke="#c4a05a" stroke-width="1"/><path d="M-8 ' + chain + ' C-13 ' + chain + ' -14 ' + (chain + 14) + ' -8 ' + (chain + 24) + ' C-3 ' + (chain + 30) + ' 3 ' + (chain + 30) + ' 8 ' + (chain + 24) + ' C14 ' + (chain + 14) + ' 13 ' + chain + ' 8 ' + chain + ' Z" fill="url(#' + id + ')"/><circle cy="' + (chain + 33) + '" r="2.2" fill="#f3e0a4"/></g></g></svg>';
  }

  function sceneArt(prefix, viewBox, labelled) {
    const p = prefix;
    const palm = "M-30 48C-62 66-64 118-30 152C-2 180 54 182 82 158C112 132 104 76 76 50C54 30 6 30-30 48Z";
    const skinPalm = "M6-36C44-50 78-24 84 10C90 44 64 66 28 68C-4 70-26 42-28 10C-30-18-18-28 6-36Z";
    const label = labelled
      ? 'role="img" aria-label="Shiva and Parvati, hands about to meet"'
      : 'aria-hidden="true"';

    return '<svg class="scene-art" viewBox="' + viewBox + '" preserveAspectRatio="xMidYMid meet" ' + label + '>' +
      defs(p) +
      clouds() +
      '<path d="M26 170C30 78 96 34 200 28C304 34 370 78 374 170" fill="none" stroke="url(#' + p + '-gold)" stroke-width="3.2"/>' +
      '<path d="M40 170C44 92 106 50 200 44C294 50 356 92 360 170" fill="none" stroke="#ead7ae" stroke-width="1.15"/>' +
      bouquet(58, 86, 1) +
      bouquet(342, 86, -1) +
      jasmine(86, 96, 54) +
      jasmine(128, 70, 42) +
      jasmine(272, 70, 46) +
      jasmine(314, 98, 50) +
      bell(p, 76, 58, 36, 0.1, 1) +
      bell(p, 116, 40, 28, 0.4, 0.86) +
      bell(p, 284, 40, 30, 0.25, 0.86) +
      bell(p, 324, 56, 38, 0.55, 1) +
      trishul(p, 200, 70) +
      shivaHand(p, palm) +
      parvatiHand(p, skinPalm) +
      (labelled ? '<circle id="contact-h" cx="' + (SHIVA.x + 52) + '" cy="' + (SHIVA.y + 104) + '" r="1" fill="transparent"/>' : "") +
      couple() +
      scenery() +
      "</svg>";
  }

  function defs(p) {
    return '<defs>' +
      '<linearGradient id="' + p + '-shiva" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7e6f2"/><stop offset="0.28" stop-color="#8aafc9"/><stop offset="0.72" stop-color="#6b93b4"/><stop offset="1" stop-color="#4c7394"/></linearGradient>' +
      '<linearGradient id="' + p + '-shiva2" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#c5daf0"/><stop offset="0.45" stop-color="#7ea6c6"/><stop offset="1" stop-color="#567fa3"/></linearGradient>' +
      '<linearGradient id="' + p + '-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe4d8"/><stop offset="0.4" stop-color="#f0c2ae"/><stop offset="1" stop-color="#d89884"/></linearGradient>' +
      '<radialGradient id="' + p + '-rudra" cx="35%" cy="32%" r="70%"><stop offset="0" stop-color="#d7b48a"/><stop offset="0.45" stop-color="#8d5b38"/><stop offset="1" stop-color="#4a2a1c"/></radialGradient>' +
      '<linearGradient id="' + p + '-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8efc8"/><stop offset="0.45" stop-color="#e6c36a"/><stop offset="1" stop-color="#a87830"/></linearGradient>' +
      '<clipPath id="' + p + '-palm"><path d="M-30 48C-62 66-64 118-30 152C-2 180 54 182 82 158C112 132 104 76 76 50C54 30 6 30-30 48Z"/></clipPath>' +
      '<clipPath id="' + p + '-skinpalm"><path d="M6-36C44-50 78-24 84 10C90 44 64 66 28 68C-4 70-26 42-28 10C-30-18-18-28 6-36Z"/></clipPath>' +
      "</defs>";
  }

  function clouds() {
    return '<g fill="#fff" opacity="0.55"><ellipse cx="70" cy="230" rx="48" ry="15"/><ellipse cx="104" cy="224" rx="26" ry="11"/><ellipse cx="312" cy="214" rx="42" ry="13"/><ellipse cx="346" cy="210" rx="22" ry="10"/><ellipse cx="58" cy="430" rx="34" ry="11"/><ellipse cx="348" cy="470" rx="38" ry="12"/><ellipse cx="200" cy="520" rx="50" ry="12" opacity="0.6"/></g>';
  }

  function bouquet(x, y, flip) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + flip + ',1)">' +
      '<ellipse cx="16" cy="16" rx="7" ry="20" fill="#3e6e48" transform="rotate(-48 16 16)"/>' +
      '<ellipse cx="34" cy="8" rx="6" ry="16" fill="#5e9666" transform="rotate(-16 34 8)"/>' +
      '<ellipse cx="24" cy="26" rx="5" ry="14" fill="#2f5a3c" transform="rotate(-72 24 26)"/>' +
      '<ellipse cx="48" cy="14" rx="5" ry="13" fill="#78ae74" transform="rotate(16 48 14)"/>' +
      bloom(6, 4, 0.82, 12) +
      bloom(28, -2, 1, 24) +
      bloom(48, 10, 0.78, -10) +
      bloom(20, 22, 0.68, 40) +
      '<circle cx="38" cy="20" r="2" fill="#fff"/>' +
      '<circle cx="12" cy="18" r="1.6" fill="#fff"/>' +
      "</g>";
  }

  function bloom(x, y, sc, rot) {
    const fills = ["#f8d5e0", "#e9a8bb", "#f4c2d1", "#f7e1e8", "#eeaec4"];
    let petals = "";
    for (let i = 0; i < 5; i++) {
      petals += '<ellipse rx="' + (5.4 * sc) + '" ry="' + (10 * sc) + '" fill="' + fills[i] + '" transform="rotate(' + (i * 72 + rot) + ')"/>';
    }
    return '<g transform="translate(' + x + ',' + y + ')">' + petals + '<circle r="' + (3 * sc) + '" fill="#f2d48a"/></g>';
  }

  function jasmine(x, y, len) {
    let beads = '<path d="M' + x + ' ' + y + ' C' + (x + 8) + ' ' + (y + len * 0.45) + ' ' + (x - 6) + ' ' + (y + len * 0.7) + ' ' + (x + 2) + ' ' + (y + len) + '" fill="none" stroke="#7d9a6e" stroke-width="1"/>';
    for (let i = 0; i < 4; i++) {
      beads += '<circle cx="' + (x + (i % 2 ? 4 : -2)) + '" cy="' + (y + 10 + i * (len / 4.2)) + '" r="2.05" fill="#fffef8"/>';
    }
    return beads;
  }

  function bell(p, x, y, chain, delay, scale) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + scale + ')">' +
      '<g><animateTransform attributeName="transform" type="rotate" values="-3.5 0 0;4.2 0 0;-3.5 0 0" dur="' + (3.15 + delay) + 's" begin="' + delay + 's" repeatCount="indefinite"/>' +
      '<line x1="0" y1="0" x2="0" y2="' + chain + '" stroke="#c4a05a" stroke-width="1"/>' +
      '<path d="M-8 ' + chain + ' C-13 ' + chain + ' -15 ' + (chain + 15) + ' -8 ' + (chain + 25) + ' C-3 ' + (chain + 31) + ' 3 ' + (chain + 31) + ' 8 ' + (chain + 25) + ' C15 ' + (chain + 15) + ' 13 ' + chain + ' 8 ' + chain + ' Z" fill="url(#' + p + '-gold)"/>' +
      '<path d="M-4 ' + (chain + 6) + ' C-1 ' + (chain + 16) + ' 1 ' + (chain + 16) + ' 4 ' + (chain + 6) + '" fill="none" stroke="#f8e7b5" stroke-width="1"/>' +
      '<rect x="-3.1" y="' + (chain - 2) + '" width="6.2" height="3" rx="1" fill="#e6c98a"/>' +
      '<circle cy="' + (chain + 33) + '" r="2.25" fill="#f3e0a4"/>' +
      "</g></g>";
  }

  function trishul(p, x, y) {
    const gold = "url(#" + p + "-gold)";
    return '<g transform="translate(' + x + ',' + y + ') scale(1.25)">' +
      '<path d="M0 22 V56" stroke="' + gold + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M-15 6 V20 C-15 28 0 28 0 28" fill="none" stroke="' + gold + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M15 6 V20 C15 28 0 28 0 28" fill="none" stroke="' + gold + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M0 28 V-16" stroke="' + gold + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M0-20 L5.5-8 0-11 -5.5-8 Z" fill="#f6e7b8"/>' +
      '<path d="M-15 6 L-12 12 -15 14 -18 8 Z" fill="#f0d48a"/>' +
      '<path d="M15 6 L18 8 15 14 12 12 Z" fill="#f0d48a"/>' +
      '<path d="M2 34 C13 36 16 46 10 52 C7 42 5 38 2 36 Z" fill="#b64048"/>' +
      '<path d="M3 36 C16 42 18 22 26 30" fill="none" stroke="#b64048" stroke-width="2" stroke-linecap="round"/>' +
      "</g>";
  }

  function shivaHand(p) {
    const curve = [[-170, -108], [-112, -58], [-46, -2], [6, 36]];
    const arm = "M-40 -18 C-108 -58 -152 -96 -186 -128 C-204 -112 -172 -74 -150 -62 C-96 -16 -34 22 24 52 C40 64 6 16 -40 -18 Z";
    const hand = "M-22 24 C-50 36 -58 64 -44 76 L-38 78 C-46 118 -40 156 -30 170 C-24 180 -10 178 -8 166 C-4 132 0 104 6 82 C6 108 10 156 18 174 C24 186 40 182 42 168 C46 132 48 104 54 84 C56 112 62 152 70 166 C76 176 90 170 88 156 C84 124 78 100 74 82 C96 74 102 46 78 30 C52 14 8 12 -22 24 Z";
    const thumb = "M-34 46 C-64 50 -76 76 -64 98 C-54 114 -36 108 -30 88 C-26 72 -24 56 -18 48 Z";
    return '<g transform="translate(' + SHIVA.x + ',' + SHIVA.y + ')">' +
      '<g class="hand-shiva">' +
      '<path d="' + arm + '" fill="url(#' + p + '-shiva)"/>' +
      '<clipPath id="' + p + '-armclip"><path d="' + arm + '"/></clipPath>' +
      '<g clip-path="url(#' + p + '-armclip)">' + stripes(curve) + "</g>" +
      '<path d="' + hand + '" fill="url(#' + p + '-shiva2)"/>' +
      '<path d="' + thumb + '" fill="url(#' + p + '-shiva2)"/>' +
      '<g fill="#f7f4ee" opacity="0.94">' +
      '<rect x="-38" y="118" width="18" height="8" rx="3" transform="rotate(6 -29 122)"/>' +
      '<rect x="4" y="124" width="20" height="8" rx="3" transform="rotate(8 14 128)"/>' +
      '<rect x="48" y="118" width="18" height="8" rx="3" transform="rotate(12 57 122)"/>' +
      '<rect x="70" y="108" width="16" height="7" rx="3" transform="rotate(16 78 112)"/>' +
      "</g>" +
      rudraksha(p, -6, 14) +
      "</g></g>";
  }

  function parvatiHand(p) {
    const arm = "M62-8 C108-18 158-6 204 8 C210 22 196 32 152 26 C108 18 74 16 58 8 Z";
    const hand = "M74 4 C48-12 26-8 14-18 L12-24 C-8-32 -48-40 -82-32 C-100-28 -104-14 -86-10 L6-8 C-16-4 -58 0 -92 6 C-112 10 -112 24 -92 26 L4 12 C-12 16 -50 22 -84 28 C-102 32 -100 46 -80 44 L12 26 C2 32 -28 40 -50 42 C-66 46 -64 58 -48 54 L22 34 C46 52 78 38 90 16 C98 2 88 0 74 4 Z";
    const nails = [
      [-94, -20, -18],
      [-104, 16, 6],
      [-92, 36, 16],
      [-58, 50, 28],
    ];
    const nailMarks = nails.map((n) =>
      '<g transform="translate(' + n[0] + ',' + n[1] + ') rotate(' + n[2] + ')">' +
      '<ellipse rx="8" ry="5.2" fill="#c43348"/>' +
      '<ellipse cx="-1.5" rx="3.2" ry="2" fill="#f6d0d6" opacity="0.75"/>' +
      "</g>"
    ).join("");
    const flowers = [[58, -24, 1.05, 15], [78, -16, 1.15, -10], [96, -4, 0.95, 30], [70, 10, 0.85, 50], [88, 18, 0.9, -25], [108, 8, 0.75, 12], [64, -6, 0.7, 70]].map((spec) => bloom(spec[0], spec[1], spec[2], spec[3])).join("");
    return '<g transform="translate(' + PARVATI.x + ',' + PARVATI.y + ')">' +
      '<g class="hand-parvati">' +
      '<path d="' + arm + '" fill="url(#' + p + '-skin)"/>' +
      bangles(p, 72, 2) +
      '<path d="' + hand + '" fill="url(#' + p + '-skin)"/>' +
      '<g fill="none" stroke="#7a2e2c" stroke-width="1.35" stroke-linecap="round">' +
      '<path d="M36-2C52-16 68-2 56 10"/>' +
      '<circle cx="48" cy="2" r="6"/>' +
      '<path d="M28 8C42 14 40 26 26 20"/>' +
      '<path d="M58 12C70 18 72 30 58 28"/>' +
      '<path d="M40 14c6 8 2 14-6 10"/>' +
      "</g>" +
      '<g fill="#7a2e2c">' +
      [[30, -8], [40, -12], [58, -8], [66, 6], [54, 16], [34, 16], [44, 8], [62, 20]].map((s) => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="1.25"/>').join("") +
      "</g>" +
      nailMarks +
      '<g transform="translate(-46,18)"><circle r="4.6" fill="none" stroke="#e6c56a" stroke-width="1.8"/><circle r="1.6" fill="#f8e7b5"/></g>' +
      flowers +
      "</g></g>";
  }

  function mehendiDots() {
    const spots = [[8, -18], [16, -16], [30, -8], [40, 4], [36, 18], [18, 22], [4, 16], [48, 14], [14, 8], [26, 12]];
    return spots.map((s) => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="1.15"/>').join("");
  }

  function downDigit(p, f, i, cls, fill, ash) {
    const hw = f.w / 2;
    const tip = hw * 0.55;
    const d = "M" + (-hw) + " 0 C" + (-hw) + " " + (f.len * 0.42) + " " + (-tip) + " " + (f.len * 0.75) + " " + (-tip * 0.65) + " " + f.len +
      " C" + (-tip * 0.15) + " " + (f.len + hw * 0.5) + " " + (tip * 0.15) + " " + (f.len + hw * 0.5) + " " + (tip * 0.65) + " " + f.len +
      " C" + tip + " " + (f.len * 0.75) + " " + hw + " " + (f.len * 0.42) + " " + hw + " 0 Z";
    const band = ash
      ? '<rect x="' + (-hw + 1.4) + '" y="' + (f.len * 0.46) + '" width="' + (f.w - 2.8) + '" height="7" rx="3" fill="#f7f4ee"/>'
      : "";
    return '<g transform="translate(' + f.x + ',' + f.y + ') rotate(' + f.rot + ')">' +
      '<g class="' + cls + '" style="--i:' + i + '">' +
      '<path d="' + d + '" fill="url(#' + fill + ')"/>' + band +
      "</g></g>";
  }

  function sideDigit(p, f, i) {
    const hh = f.w / 2;
    const tip = hh * 0.62;
    const d = "M0 " + (-hh) + " C" + (-f.len * 0.42) + " " + (-hh) + " " + (-f.len * 0.78) + " " + (-tip) + " " + (-f.len) + " " + (-tip * 0.6) +
      " C" + (-f.len - hh * 0.65) + " " + (-tip * 0.15) + " " + (-f.len - hh * 0.65) + " " + (tip * 0.15) + " " + (-f.len) + " " + (tip * 0.6) +
      " C" + (-f.len * 0.78) + " " + tip + " " + (-f.len * 0.42) + " " + hh + " 0 " + hh + " Z";
    const ring = f.ring
      ? '<g transform="translate(' + (-f.len * 0.46) + ',0)"><circle r="4.3" fill="none" stroke="#e6c56a" stroke-width="1.7"/><circle r="1.5" fill="#f8e7b5"/></g>'
      : "";
    return '<g transform="translate(0,' + f.y + ') rotate(' + f.rot + ')">' +
      '<g class="p-finger" style="--i:' + i + '">' +
      '<path d="' + d + '" fill="url(#' + p + '-skin)"/>' +
      '<ellipse cx="' + (-f.len + 1) + '" cy="0" rx="' + (f.w * 0.34) + '" ry="' + (hh * 0.72) + '" fill="#c43348"/>' +
      '<path d="M' + (-f.len * 0.62) + ' 0 C' + (-f.len * 0.45) + ' ' + (-hh * 0.45) + ' ' + (-f.len * 0.28) + ' ' + (hh * 0.35) + ' ' + (-f.len * 0.12) + ' 0" fill="none" stroke="#7a2e2c" stroke-width="1.05"/>' +
      ring +
      "</g></g>";
  }

  function bangles(p, x, y) {
    let out = "";
    for (let i = 0; i < 6; i++) {
      const cx = x + i * 7;
      const dash = i % 3 === 0 ? ' stroke-dasharray="1.6 2.4"' : "";
      out += '<ellipse cx="' + cx + '" cy="' + y + '" rx="11" ry="17" fill="none" stroke="url(#' + p + '-gold)" stroke-width="' + (i % 2 ? 3.3 : 2.15) + '" transform="rotate(' + (14 + i * 3) + ' ' + cx + ' ' + y + ')"' + dash + '/>';
    }
    return out;
  }

  function rudraksha(p, cx, cy) {
    const spots = [[-20, -10], [-4, -18], [14, -14], [28, -2], [30, 16], [14, 28], [-4, 30], [-20, 20], [-28, 4], [-8, 2], [8, 6], [18, 12], [2, 16], [-12, -4]];
    return spots.map((spot, i) => {
      const r = 8 + (i % 3);
      const x = cx + spot[0];
      const y = cy + spot[1];
      return '<g transform="translate(' + x + ',' + y + ')">' +
        '<circle r="' + r + '" fill="url(#' + p + '-rudra)"/>' +
        '<ellipse cx="' + (-r * 0.28) + '" cy="' + (-r * 0.32) + '" rx="' + (r * 0.42) + '" ry="' + (r * 0.26) + '" fill="#efd2b0" opacity="0.35"/>' +
        '<circle r="' + (r * 0.28) + '" fill="#2a1810"/>' +
        '<circle cx="' + (-r * 0.08) + '" cy="' + (-r * 0.08) + '" r="' + (r * 0.08) + '" fill="#6b4030"/>' +
        "</g>";
    }).join("");
  }

  function stripes(curve) {
    let out = "";
    [0.3, 0.48, 0.66].forEach((t) => {
      const point = bezier(t, curve);
      const vel = bezierVelocity(t, curve);
      const len = Math.hypot(vel[0], vel[1]) || 1;
      const px = -vel[1] / len;
      const py = vel[0] / len;
      const w = 38;
      out += '<line x1="' + (point[0] - px * w) + '" y1="' + (point[1] - py * w) + '" x2="' + (point[0] + px * w) + '" y2="' + (point[1] + py * w) + '" stroke="#f7f4ee" stroke-width="9" stroke-linecap="round"/>';
    });
    return out;
  }

  function bezier(t, c) {
    const u = 1 - t;
    const x = u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0];
    const y = u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1];
    return [x, y];
  }

  function bezierVelocity(t, c) {
    const u = 1 - t;
    const x = 3 * u * u * (c[1][0] - c[0][0]) + 6 * u * t * (c[2][0] - c[1][0]) + 3 * t * t * (c[3][0] - c[2][0]);
    const y = 3 * u * u * (c[1][1] - c[0][1]) + 6 * u * t * (c[2][1] - c[1][1]) + 3 * t * t * (c[3][1] - c[2][1]);
    return [x, y];
  }

  function couple() {
    const dots = [[2, 12], [-1, 24], [3, 36], [0, 48], [4, 60], [1, 72]];
    const jasmineDots = dots.map((d) => '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="2.1" fill="#fffef8"/>').join("");
    return '<g transform="translate(162,548) scale(1.12)">' +
      '<ellipse cx="28" cy="128" rx="86" ry="10" fill="#e4d0b2" opacity="0.8"/>' +
      '<g>' +
      '<path d="M-36 40 L-4 30 22 38 30 124 -44 124 Z" fill="#e6c56e"/>' +
      '<path d="M-30 124 L-36 40 -2 52 -8 124 Z" fill="#c9a24c"/>' +
      '<path d="M-18 38 C-24 16 -6 6 4 14 C10 20 6 36 -4 40 Z" fill="#2f6b45"/>' +
      '<path d="M-2 22 C6 10 18 16 14 30 C10 36 0 34 -2 22 Z" fill="#e8b89a"/>' +
      '<circle cx="4" cy="-2" r="15" fill="#171717"/>' +
      '<circle cx="4" cy="-16" r="8" fill="#101010"/>' +
      '<path d="M4 10 C0 30 -4 54 0 82" fill="none" stroke="#161616" stroke-width="5" stroke-linecap="round"/>' +
      jasmineDots +
      '<ellipse cx="30" cy="34" rx="9" ry="5.5" fill="#e8b89a" transform="rotate(18 30 34)"/>' +
      "</g>" +
      '<g transform="translate(42,-8)">' +
      '<path d="M-10 46 L26 40 36 126 -18 126 Z" fill="#f7f3ea"/>' +
      '<path d="M-10 46 L26 40 24 54 -8 58 Z" fill="#e6c56e"/>' +
      '<path d="M-12 126 H36 V116 H-10 Z" fill="#e6c56e"/>' +
      '<path d="M-2 44 C-8 18 10 6 20 16 C28 26 22 46 10 50 Z" fill="#e0aa88"/>' +
      '<path d="M8 20 C22 12 32 24 24 40 C16 32 10 30 8 20 Z" fill="#fbf7f0"/>' +
      '<circle cx="14" cy="2" r="14.5" fill="#1b1b1b"/>' +
      '<path d="M4 48 C14 34 26 38 22 52" fill="none" stroke="#d4a84b" stroke-width="1.5"/>' +
      "</g></g>";
  }

  function scenery() {
    return '<g>' +
      '<g transform="translate(24,700)">' +
      Array.from({ length: 7 }, (_, i) => '<circle cx="' + (i * 14) + '" cy="' + ((i % 3) * 3) + '" r="' + (i % 2 ? 6 : 4.5) + '" fill="#6d9a64"/>').join("") +
      Array.from({ length: 6 }, (_, i) => '<circle cx="' + (6 + i * 14) + '" cy="' + (8 + (i % 2) * 2) + '" r="2" fill="#fff"/>').join("") +
      "</g>" +
      '<g transform="translate(86,640)"><rect x="-16" y="36" width="34" height="4" rx="1" fill="#8b5a32"/><path d="M-12 40 v16 M14 40 v16" stroke="#6e4428" stroke-width="3"/>' +
      '<g transform="translate(1,18) scale(0.78)"><ellipse cx="0" cy="8" rx="16" ry="10" fill="#c45a4e"/><circle cx="14" cy="1" r="8" fill="#c45a4e"/>' +
      '<path d="M20 4 C28 10 26 20 18 18" fill="none" stroke="#c45a4e" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M-12 16 v12 M-4 16 v12 M6 16 v12" stroke="#c45a4e" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="16" cy="-1" r="1" fill="#3a1a16"/></g></g>' +
      '<g transform="translate(48,692)"><path d="M-12 0 C-14 16 -8 22 0 22 C8 22 14 16 12 0" fill="#d4a84a"/><ellipse cx="0" cy="0" rx="12" ry="4" fill="#f0d48a"/><circle cx="-4" cy="14" r="1.5" fill="#fff"/><circle cx="3" cy="16" r="1.4" fill="#fff"/></g>' +
      '<g transform="translate(346,590)"><ellipse cx="0" cy="24" rx="15" ry="64" fill="#2f6b40" transform="rotate(16)"/><ellipse cx="-16" cy="34" rx="13" ry="52" fill="#3f7c4a" transform="rotate(-10)"/><ellipse cx="14" cy="40" rx="11" ry="46" fill="#56945a" transform="rotate(30)"/><rect x="-3" y="78" width="6" height="30" fill="#6d8f55"/></g>' +
      '<g transform="translate(304,668)"><ellipse cx="0" cy="36" rx="16" ry="4.5" fill="#e6c36e"/><path d="M-9 36 -4 12 H4 L9 36 Z" fill="#f3ddaa" stroke="#a07838" stroke-width=".7"/><rect x="-2" y="0" width="4" height="13" fill="#e6c36e"/><ellipse cx="0" cy="-4" rx="6" ry="7" fill="#f8edd0"/><path d="M0-16 C3-11 3-8 0-6 C-3-8 -3-11 0-16 Z" fill="#f0a13a"/></g>' +
      "</g>";
  }

  mountArt();
  mountOrnaments();
  fillCopy();
  if (document.getElementById("timeline")) renderEvents();
  buildDots();
  spawnPetals();
  tick();
  setInterval(tick, 1000);
  setMuted(true);
  requestAnimationFrame(placeGlow);
  window.addEventListener("resize", placeGlow);

  document.getElementById("tap").addEventListener("click", (e) => {
    e.stopPropagation();
    openInvite();
  });

  hero.addEventListener("click", () => {
    if (stage.classList.contains("unlocked")) scrollToScene(1);
  });

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundTouched = true;
    setMuted(!muted);
  });

  story.addEventListener("scroll", onScroll, { passive: true });

  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.55) return;
      const index = scenes.indexOf(entry.target);
      document.querySelectorAll(".dots button").forEach((btn, n) => {
        btn.classList.toggle("on", n === index);
      });
    });
  }, { root: story, threshold: [0.55] });
  scenes.forEach((scene) => watcher.observe(scene));

  document.addEventListener("keydown", (e) => {
    if (e.target.closest("button, a")) return;
    if (e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      advance(1);
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      advance(-1);
    }
  });
})();
