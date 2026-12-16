(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* Theme */
  var themeBtn = $("#themeToggle");
  function syncThemeLabel() {
    var dark = root.getAttribute("data-theme") === "dark";
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0a1b18" : "#edf1f0");
  }
  themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncThemeLabel();
  });
  syncThemeLabel();

  /* Scroll progress and current section */
  var bar = $("#progressBar");
  var navLinks = $all(".nav a");
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + "%";
    if (window.scrollY < 200) navLinks.forEach(function (a) { a.classList.remove("is-current"); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          navLinks.forEach(function (a) {
            a.classList.toggle("is-current", a.getAttribute("href") === "#" + e.target.id);
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["numbers", "stories", "experience", "skills", "contact"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* Go-live slider */
  var range = $("#dayRange");
  var dayNum = $("#dayNum");
  var dayLabel = $("#dayLabel");
  var status = $("#goliveStatus");
  var stepsEl = $("#steps");
  var steps = $all("li", stepsEl);
  var interacted = false;

  function renderDay(day) {
    day = Math.max(0, Math.min(14, day));
    dayNum.textContent = day;
    dayLabel.textContent = day === 1 ? "day since kickoff" : "days since kickoff";
    range.setAttribute("aria-valuetext", "Day " + day + " of 14");
    range.style.setProperty("--fill", (day / 14) * 100 + "%");
    var lastDone = -1;
    steps.forEach(function (li, i) {
      var done = day >= parseInt(li.getAttribute("data-day"), 10);
      li.classList.toggle("done", done);
      li.querySelector(".state").textContent = done ? "Done" : "Not yet";
      if (done) lastDone = i;
    });
    stepsEl.style.setProperty("--p", lastDone < 0 ? 0 : lastDone / (steps.length - 1));
    var live = day >= 14;
    status.textContent = live ? "Live" : "Onboarding";
    status.setAttribute("data-state", live ? "live" : "progress");
  }

  range.addEventListener("input", function () {
    interacted = true;
    renderDay(parseInt(range.value, 10));
  });
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    range.addEventListener(ev, function () { interacted = true; }, { passive: true });
  });

  renderDay(0);
  if (!reduceMotion) {
    // One orchestrated moment: play the two weeks once, unless the visitor takes over.
    var start = null, duration = 3600, delay = 700;
    setTimeout(function () {
      function frame(ts) {
        if (interacted) return;
        if (start === null) start = ts;
        var t = Math.min(1, (ts - start) / duration);
        var day = Math.round(t * 14);
        range.value = day;
        renderDay(day);
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, delay);
  } else {
    range.value = 14;
    renderDay(14);
  }

  /* Numbers ledger */
  var rows = $all("#ledger .row");
  rows.forEach(function (row) {
    var btn = $(".row-btn", row);
    btn.addEventListener("click", function () {
      var open = row.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  var coChips = $all(".filters .chip");
  coChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.getAttribute("data-filter");
      coChips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-on", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      rows.forEach(function (row) {
        row.hidden = !(f === "all" || row.getAttribute("data-co") === f);
      });
    });
  });

  /* Generic tab behaviour with arrow keys */
  function makeTabs(tabSel, panelFor, onActivate) {
    var tabs = $all(tabSel);
    function activate(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("is-on", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      if (onActivate) onActivate(tab);
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { activate(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var k = e.key, next = null;
        if (k === "ArrowDown" || k === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (k === "ArrowUp" || k === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === "Home") next = tabs[0];
        else if (k === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); activate(next, true); }
      });
    });
  }

  /* Experience tabs and theme highlight */
  var currentTheme = "all";
  var themeChips = $all(".themes .chip");
  var themeCount = $("#themeCount");
  var themeNames = {
    leadership: "leadership", retention: "retention and growth", onboarding: "onboarding",
    integrations: "integrations", presales: "pre-sales", support: "support", product: "product feedback"
  };

  function applyTheme() {
    var panel = $(".panel:not([hidden])");
    if (!panel) return;
    var list = $(".bullets", panel);
    var items = $all("li", list);
    var matches = 0;
    items.forEach(function (li) {
      var tags = (li.getAttribute("data-tags") || "").split(" ");
      var hit = currentTheme !== "all" && tags.indexOf(currentTheme) !== -1;
      li.classList.toggle("match", hit);
      if (hit) matches++;
    });
    list.classList.toggle("filtering", currentTheme !== "all");
    if (currentTheme === "all") {
      themeCount.textContent = "";
    } else {
      themeCount.textContent = matches === 0
        ? "Nothing on " + themeNames[currentTheme] + " in this role. Try another role."
        : matches + (matches === 1 ? " point" : " points") + " on " + themeNames[currentTheme] + " in this role.";
    }
  }
  makeTabs(".role", null, applyTheme);
  themeChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      currentTheme = chip.getAttribute("data-theme");
      themeChips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-on", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      applyTheme();
    });
  });

  /* Skills tabs */
  makeTabs(".skill-tab", null, null);

  /* Contact */
  var toast = $("#toast");
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }
  $("#copyMail").addEventListener("click", function () {
    var email = "cameta56@gmail.com";
    function done() { showToast("Email address copied"); }
    function fail() { showToast("Copy failed. Email: " + email); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(done, fail);
    } else {
      fail();
    }
  });
})();
