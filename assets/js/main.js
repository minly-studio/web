/* Minly: site interactions. Vanilla JS, no dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var fineQuery = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;
  function prefersReduced() {
    return !!(reduceQuery && reduceQuery.matches);
  }
  function finePointer() {
    return !!(fineQuery && fineQuery.matches);
  }

  /* ---------------------------------------------------------------------
     Entrance state: one choreographed load for the hero
     --------------------------------------------------------------------- */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      root.classList.add("is-loaded");
    });
  });

  /* ---------------------------------------------------------------------
     Navigation: scrolled state + mobile menu
     --------------------------------------------------------------------- */
  var nav = document.querySelector("[data-nav]");
  var menuBtn = document.querySelector("[data-menu-btn]");
  var menu = document.querySelector("[data-menu]");

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("menu-open", open);
    if (open) {
      var first = menu.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    } else if (document.activeElement && menu.contains(document.activeElement)) {
      menuBtn.focus({ preventScroll: true });
    }
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      setMenu(!menu.classList.contains("is-open"));
    });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (!menu.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        setMenu(false);
        return;
      }
      if (event.key === "Tab") {
        var focusables = [menuBtn].concat(Array.prototype.slice.call(menu.querySelectorAll("a")));
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 880 && menu.classList.contains("is-open")) setMenu(false);
    });
  }

  /* ---------------------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------------------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if (revealItems.length) {
    if (prefersReduced() || !("IntersectionObserver" in window)) {
      revealItems.forEach(function (el) {
        el.classList.add("is-in");
      });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
      revealItems.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }

  /* ---------------------------------------------------------------------
     Statement: word-by-word reveal tied to scroll (reads before writes)
     --------------------------------------------------------------------- */
  var wordsEl = document.querySelector("[data-words]");
  var wordSpans = [];
  var wordOpacity = [];
  var statementDot = null;
  if (wordsEl && !prefersReduced()) {
    var raw = wordsEl.textContent.trim();
    statementDot = wordsEl.querySelector("[data-brand-dot]");
    wordsEl.textContent = "";
    raw.split(/\s+/).forEach(function (word, index, arr) {
      var span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      wordsEl.appendChild(span);
      if (index < arr.length - 1) wordsEl.appendChild(document.createTextNode(" "));
      wordSpans.push(span);
      wordOpacity.push(-1);
    });
    if (statementDot) wordsEl.appendChild(statementDot);
  }

  function updateStatement(progress) {
    if (!wordsEl || !wordSpans.length) return;
    var n = wordSpans.length;
    var lead = progress * (n + 2);
    var lastValue = 0.16;
    for (var i = 0; i < n; i++) {
      var f = (lead - i) / 2;
      f = Math.max(0, Math.min(1, f));
      var value = 0.16 + 0.84 * f;
      lastValue = value;
      if (Math.abs(value - wordOpacity[i]) < 0.015) continue;
      wordOpacity[i] = value;
      wordSpans[i].style.opacity = value.toFixed(2);
    }
    if (statementDot && statementDot.style.opacity !== lastValue.toFixed(2)) {
      statementDot.style.opacity = lastValue.toFixed(2);
    }
  }

  /* ---------------------------------------------------------------------
     Scroll loop: measure first, then write
     --------------------------------------------------------------------- */
  var ticking = false;
  var lastY = window.scrollY || 0;
  /* A reload restores the last scroll, which used to leave the page heading
     tucked under the fixed pill. Start with the pill tucked away there; it
     returns on the first upward scroll. */
  var hidden = lastY > 80;
  if (nav && hidden) nav.classList.add("is-hidden");
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = window.innerHeight || 800;
      var y = window.scrollY || 0;
      var scrolled = y > 24;
      var progress = -1;
      if (wordsEl && wordSpans.length) {
        var rect = wordsEl.getBoundingClientRect();
        var start = vh * 0.92;
        var end = vh * 0.36;
        progress = (start - rect.top) / (start - end);
        progress = Math.max(0, Math.min(1, progress));
      }
      if (nav) {
        nav.classList.toggle("is-scrolled", scrolled);
        /* Tuck the pill away while scrolling down, bring it back on scroll up. */
        var menuOpen = document.body.classList.contains("menu-open");
        if (y <= 48 || y < lastY - 4 || menuOpen) hidden = false;
        else if (y > lastY + 4) hidden = true;
        nav.classList.toggle("is-hidden", hidden);
      }
      lastY = y;
      if (progress >= 0) updateStatement(progress);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* A link to the page you are already on (Talk to us on Contact, Contact in
     the menu) returns to the top instead of reloading at a kept scroll. */
  Array.prototype.slice.call(document.querySelectorAll('a[href]')).forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      var url;
      try { url = new URL(link.href, location.href); } catch (e) { return; }
      if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash) return;
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReduced() ? "auto" : "smooth" });
    });
  });

  /* ---------------------------------------------------------------------
     Hero: pointer spotlight, moved with transform (no gradient repaint)
     --------------------------------------------------------------------- */
  var hero = document.querySelector("[data-hero]");
  var glow = hero ? hero.querySelector("[data-glow]") : null;
  if (hero && glow && finePointer() && !prefersReduced()) {
    var gx = 0, gy = 0, tx = 0, ty = 0, glowRaf = null;
    function glowTick() {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
      if (Math.abs(tx - gx) < 0.4 && Math.abs(ty - gy) < 0.4) {
        glowRaf = null;
        return;
      }
      glowRaf = requestAnimationFrame(glowTick);
    }
    function glowAim(clientX, clientY) {
      var rect = hero.getBoundingClientRect();
      tx = clientX - rect.left;
      ty = clientY - rect.top;
      if (!glowRaf) glowRaf = requestAnimationFrame(glowTick);
    }
    /* Start where the glow sat before any pointer movement, then follow the
       pointer. When the pointer leaves the hero, the glow stays where it was
       last moved instead of sliding back. */
    (function glowStart() {
      var rect = hero.getBoundingClientRect();
      gx = tx = rect.width * 0.74;
      gy = ty = rect.height * 0.3;
      glow.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
    })();
    hero.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      glowAim(event.clientX, event.clientY);
    });
  }

  /* ---------------------------------------------------------------------
     Hero decision diagram: hover / focus / tap a station
     --------------------------------------------------------------------- */
  var decision = document.querySelector("[data-decision]");
  if (decision) {
    var stations = Array.prototype.slice.call(decision.querySelectorAll(".station"));
    var capText = decision.querySelector("[data-cap-text]");
    var defaultCaption = capText ? capText.textContent : "";
    var pinned = null;
    var current = null;
    var capTimer = null;

    function setCaption(text) {
      if (!capText || capText.textContent === text) return;
      if (prefersReduced()) {
        capText.textContent = text;
        return;
      }
      if (capTimer) clearTimeout(capTimer);
      capText.style.opacity = "0";
      capTimer = setTimeout(function () {
        capText.textContent = text;
        capText.style.opacity = "1";
        capTimer = null;
      }, 100);
    }

    var syncButtonsFn = null;

    function setStation(key) {
      if (key === current) return;
      current = key;
      if (key) decision.setAttribute("data-active", key);
      else decision.removeAttribute("data-active");
      stations.forEach(function (st) {
        st.classList.toggle("is-on", st.getAttribute("data-station") === key);
      });
      if (syncButtonsFn) syncButtonsFn();
      if (!key) {
        setCaption(defaultCaption);
        return;
      }
      var st = stations.filter(function (s) {
        return s.getAttribute("data-station") === key;
      })[0];
      if (st) setCaption(st.getAttribute("data-cap"));
    }

    function stationUnder(target) {
      var node = target;
      while (node && node !== decision) {
        if (node.classList && node.classList.contains("station")) return node;
        node = node.parentNode;
      }
      return null;
    }

    /* Hover is resolved on every pointer move, not on pointerenter, so the
       first movement inside a station registers even when the pointer was
       already resting over it. Works for mouse and pen; touch uses taps. */
    decision.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var st = stationUnder(event.target);
      setStation(st ? st.getAttribute("data-station") : pinned);
    });

    decision.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "touch") return;
      setStation(pinned);
    });

    stations.forEach(function (st) {
      var key = st.getAttribute("data-station");
      st.addEventListener("focus", function () {
        setStation(key);
      });
      st.addEventListener("blur", function () {
        setStation(pinned);
      });
      function togglePin() {
        pinned = pinned === key ? null : key;
        setStation(pinned || key);
      }
      st.addEventListener("click", togglePin);
      st.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          togglePin();
        }
      });
    });

    /* Mobile-only station buttons: same pin behaviour as tapping a station,
       with a real 44px touch target. */
    var listBtns = Array.prototype.slice.call(decision.querySelectorAll("[data-station-btn]"));
    listBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-station-btn");
        pinned = pinned === key ? null : key;
        setStation(pinned);
      });
    });

    syncButtonsFn = function () {
      listBtns.forEach(function (btn) {
        var on = btn.getAttribute("data-station-btn") === pinned;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };

    /* Tablet strip mode (601-1040px): the wide drawing's station labels are
       too small to read, so its stations leave the tab order, the drawing is
       announced as decorative, and the station buttons carry the controls.
       On phones the vertical drawing's labels are the controls; on desktop the
       wide drawing's are. */
    var stripModeQuery = window.matchMedia ? window.matchMedia("(min-width: 601px) and (max-width: 1040px)") : null;
    var curveSvgs = Array.prototype.slice.call(decision.querySelectorAll(".decision__svg"));
    function syncDiagramMode() {
      var strip = !!(stripModeQuery && stripModeQuery.matches);
      curveSvgs.forEach(function (svg) {
        if (strip) svg.setAttribute("aria-hidden", "true");
        else svg.removeAttribute("aria-hidden");
      });
      stations.forEach(function (st) {
        if (strip) {
          if (!st.getAttribute("data-label")) st.setAttribute("data-label", st.getAttribute("aria-label") || "");
          st.setAttribute("tabindex", "-1");
          st.setAttribute("role", "presentation");
          st.removeAttribute("aria-label");
        } else {
          st.setAttribute("tabindex", "0");
          st.setAttribute("role", "button");
          var label = st.getAttribute("data-label");
          if (label) st.setAttribute("aria-label", label);
        }
      });
    }
    if (stripModeQuery) {
      if (stripModeQuery.addEventListener) stripModeQuery.addEventListener("change", syncDiagramMode);
      else if (stripModeQuery.addListener) stripModeQuery.addListener(syncDiagramMode);
    }
    syncDiagramMode();

    setStation(null);
    syncButtonsFn();
  }

  /* ---------------------------------------------------------------------
     Hero / sector plates: let the dashed lines drift while on screen
     --------------------------------------------------------------------- */
  var plates = Array.prototype.slice.call(document.querySelectorAll(".plate:not(.board__plate)"));
  if (plates.length) {
    if (prefersReduced() || !("IntersectionObserver" in window)) {
      plates.forEach(function (plate) {
        plate.classList.add("is-live");
      });
    } else {
      var plateObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            entry.target.classList.toggle("is-live", entry.isIntersecting);
          });
        },
        { threshold: 0.2 }
      );
      plates.forEach(function (plate) {
        plate.classList.remove("is-live");
        plateObserver.observe(plate);
      });
    }
  }

  /* ---------------------------------------------------------------------
     Tab groups: sectors (domains).
     Switching is direct: panels are shown/hidden immediately.
     --------------------------------------------------------------------- */
  Array.prototype.slice.call(document.querySelectorAll("[data-tabgroup]")).forEach(function (group) {
    var tabs = Array.prototype.slice.call(group.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function activate(tab, moveFocus) {
      tabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute("aria-selected", selected ? "true" : "false");
        t.tabIndex = selected ? 0 : -1;
      });

      var panelId = tab.getAttribute("aria-controls");
      Array.prototype.slice.call(group.querySelectorAll('[role="tabpanel"]')).forEach(function (panel) {
        if (panel.id === panelId) panel.removeAttribute("hidden");
        else panel.setAttribute("hidden", "");
      });

      var rail = tab.closest ? tab.closest(".domains__rail") : null;
      if (rail && rail.scrollWidth > rail.clientWidth + 1) {
        var railBox = rail.getBoundingClientRect();
        var tabBox = tab.getBoundingClientRect();
        var target = rail.scrollLeft + (tabBox.left - railBox.left) - (railBox.width - tabBox.width) / 2;
        target = Math.max(0, Math.min(target, rail.scrollWidth - rail.clientWidth));
        if (rail.scrollTo) rail.scrollTo({ left: target, behavior: prefersReduced() ? "auto" : "smooth" });
        else rail.scrollLeft = target;
      }

      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activate(tab, false);
      });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
        else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
        else if (event.key === "Home") next = tabs[0];
        else if (event.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          activate(next, true);
        }
      });
    });

    var initial = tabs.filter(function (t) {
      return t.getAttribute("aria-selected") === "true";
    })[0] || tabs[0];
    activate(initial, false);
  });

  /* ---------------------------------------------------------------------
     Sector panels: reserve the tallest text block so switching tabs never
     shifts the plate up or down (height differs when a paragraph wraps to
     one fewer line, or a heading wraps on narrow screens).
     --------------------------------------------------------------------- */
  var domainsGroup = document.querySelector(".domains[data-tabgroup]");
  if (domainsGroup) {
    var domainPanels = Array.prototype.slice.call(
      domainsGroup.querySelectorAll('[role="tabpanel"]')
    );

    var equalizeDomainPanels = function () {
      if (!domainPanels.length) return;
      var wasHidden = domainPanels.map(function (panel) {
        return panel.hasAttribute("hidden");
      });
      domainPanels.forEach(function (panel) {
        panel.style.visibility = "hidden";
        panel.removeAttribute("hidden");
      });

      /* Measure with the reserved height cleared. Measuring while the old
         value is still applied would include it, so the height could only
         ever grow (a narrow resize could leave a large gap that never went
         away when the window widened again). */
      domainsGroup.style.setProperty("--panel-text-h", "0px");
      var tallest = 0;
      domainPanels.forEach(function (panel) {
        var text = panel.querySelector(".domain-panel__text");
        if (text) tallest = Math.max(tallest, text.getBoundingClientRect().height);
      });

      domainPanels.forEach(function (panel, index) {
        panel.style.visibility = "";
        if (wasHidden[index]) panel.setAttribute("hidden", "");
      });

      domainsGroup.style.setProperty("--panel-text-h", Math.ceil(tallest) + "px");
    };

    equalizeDomainPanels();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalizeDomainPanels);

    var panelResizeFrame = null;
    window.addEventListener("resize", function () {
      if (panelResizeFrame) cancelAnimationFrame(panelResizeFrame);
      panelResizeFrame = requestAnimationFrame(function () {
        panelResizeFrame = null;
        equalizeDomainPanels();
      });
    });
  }

  /* ---------------------------------------------------------------------
     Evidence sheet: show sources, link citations and sources
     --------------------------------------------------------------------- */
  Array.prototype.slice.call(document.querySelectorAll("[data-sheet]")).forEach(function (sheet) {
    var toggle = sheet.querySelector("[data-toggle-sources]");
    var evidence = sheet.querySelector("[data-evidence]");
    var toggleLabel = sheet.querySelector("[data-toggle-label]");
    var stateEl = sheet.querySelector("[data-sheet-state]");
    var cites = Array.prototype.slice.call(sheet.querySelectorAll(".cite"));
    var sourceRows = Array.prototype.slice.call(sheet.querySelectorAll("li[data-cite]"));

    function findCite(key) {
      return cites.filter(function (c) {
        return c.getAttribute("data-cite") === key;
      })[0];
    }
    function findRow(key) {
      return sourceRows.filter(function (r) {
        return r.getAttribute("data-cite") === key;
      })[0];
    }

    function light(key, on) {
      cites.forEach(function (c) {
        var match = key !== null && c.getAttribute("data-cite") === key;
        c.classList.toggle("cite--lit", on && match);
        if (on && match) c.setAttribute("aria-pressed", "true");
        else c.removeAttribute("aria-pressed");
      });
      sourceRows.forEach(function (r) {
        var match = key !== null && r.getAttribute("data-cite") === key;
        r.classList.toggle("is-lit", on && match);
      });
    }

    function setSources(on) {
      if (!toggle) return;
      toggle.setAttribute("aria-checked", on ? "true" : "false");
      sheet.classList.toggle("is-on", on);
      if (evidence) evidence.setAttribute("aria-hidden", on ? "false" : "true");
      if (toggleLabel) toggleLabel.textContent = on ? "Hide sources" : "Show sources";
      if (stateEl) stateEl.textContent = on ? "3 sources attached" : "Draft";
      light(null, false);
    }

    if (toggle) {
      toggle.addEventListener("click", function () {
        setSources(toggle.getAttribute("aria-checked") !== "true");
      });
    }

    cites.forEach(function (cite) {
      var key = cite.getAttribute("data-cite");
      cite.addEventListener("pointerenter", function () {
        if (sheet.classList.contains("is-on") && finePointer()) light(key, true);
      });
      cite.addEventListener("pointerleave", function () {
        if (finePointer()) light(null, false);
      });
      cite.addEventListener("focus", function () {
        if (sheet.classList.contains("is-on")) light(key, true);
      });
      cite.addEventListener("blur", function () {
        light(null, false);
      });
      cite.addEventListener("click", function () {
        var wasOn = sheet.classList.contains("is-on");
        var wasLit = cite.classList.contains("cite--lit");
        if (!wasOn) {
          setSources(true);
          light(key, true);
        } else {
          light(key, !wasLit);
        }
      });
    });

    sourceRows.forEach(function (row) {
      var key = row.getAttribute("data-cite");
      var cite = findCite(key);
      if (!cite) return;
      function on() {
        if (sheet.classList.contains("is-on")) light(key, true);
      }
      function off() {
        light(null, false);
      }
      row.addEventListener("pointerenter", on);
      row.addEventListener("pointerleave", off);
      row.addEventListener("click", function () {
        if (!sheet.classList.contains("is-on")) return;
        var lit = cite.classList.contains("cite--lit");
        light(key, !lit);
      });
    });
  });

  /* ---------------------------------------------------------------------
     FAQ accordion
     --------------------------------------------------------------------- */
  var faq = document.querySelector("[data-faq]");
  if (faq) {
    var items = Array.prototype.slice.call(faq.querySelectorAll(".faq__item"));
    items.forEach(function (item) {
      var btn = item.querySelector(".faq__q");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var willOpen = !item.classList.contains("is-open");
        items.forEach(function (other) {
          other.classList.remove("is-open");
          var otherBtn = other.querySelector(".faq__q");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        });
        if (willOpen) {
          item.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  /* ---------------------------------------------------------------------
     Copy email
     --------------------------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-100px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  Array.prototype.slice.call(document.querySelectorAll("[data-copy]")).forEach(function (btn) {
    var label = btn.querySelector("[data-copy-label]");
    var resetTimer = null;
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      copyText(value)
        .then(function () {
          btn.classList.add("is-copied");
          if (label) label.textContent = "Copied";
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            btn.classList.remove("is-copied");
            if (label) label.textContent = "Copy";
          }, 1800);
        })
        .catch(function () {
          if (label) label.textContent = "Select & copy";
          window.prompt("Copy this address", value);
        });
    });
  });

  /* ---------------------------------------------------------------------
     Contact form: validate, then send the note to the Google Sheet (Apps
     Script web app URL in data-endpoint on the form). Each submission lands
     as a new row in the sheet. If no endpoint is set, or the request fails,
     the form falls back to opening a pre-filled email to CONTACT_EMAIL.
     --------------------------------------------------------------------- */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector("[data-form-status]");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function fieldWrap(input) {
      return input.closest("[data-field]");
    }

    function setError(input, message) {
      var wrap = fieldWrap(input);
      if (!wrap) return;
      var err = wrap.querySelector("[data-err]");
      if (message) {
        wrap.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        if (err) err.textContent = message;
      } else {
        wrap.classList.remove("is-invalid");
        input.removeAttribute("aria-invalid");
        if (err) err.textContent = "";
      }
    }

    function validateField(input) {
      var value = (input.value || "").trim();
      var name = input.getAttribute("name");
      if (name === "name" && !value) {
        setError(input, "Please tell us your name.");
        return false;
      }
      if (name === "email") {
        if (!value) {
          setError(input, "Please add an email address so we can reply.");
          return false;
        }
        if (!emailRe.test(value)) {
          setError(input, "That email address does not look complete.");
          return false;
        }
      }
      if (name === "message") {
        if (!value || value.length < 10) {
          setError(input, "A sentence or two is enough. Tell us what is slow, risky or stuck.");
          return false;
        }
      }
      setError(input, "");
      return true;
    }

    var controls = Array.prototype.slice.call(form.querySelectorAll("input, textarea"));
    controls.forEach(function (input) {
      input.addEventListener("input", function () {
        var wrap = fieldWrap(input);
        if (wrap && wrap.classList.contains("is-invalid")) validateField(input);
      });
      input.addEventListener("blur", function () {
        if ((input.value || "").trim() !== "") validateField(input);
      });
    });

    var EMAIL = "contact@minly.ai";
    var submitBtn = form.querySelector("[data-submit]");
    var submitLabel = form.querySelector("[data-submit-label]");
    var honeypot = form.querySelector("[data-hp]");
    var busy = false;

    function sheetEndpoint() {
      return (form.getAttribute("data-endpoint") || "").trim();
    }

    /* With a sheet endpoint the form sends directly; without one it opens the
       mail app. The static hint says the fallback, so only swap it when a
       endpoint is actually configured. */
    if (sheetEndpoint() && status) {
      status.textContent = "Sent straight to us. We reply to the address you leave.";
    }

    function sendByMail(name, email, org, message) {
      var lines = [message, "", "--", name + (org ? ", " + org : ""), email];
      var subject = "Project enquiry: " + name;
      return "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (busy) return;
      var valid = true;
      var firstInvalid = null;
      controls.forEach(function (input) {
        var ok = validateField(input);
        if (!ok && !firstInvalid) firstInvalid = input;
        if (!ok) valid = false;
      });

      if (!valid) {
        if (status) {
          status.textContent = "Please check the highlighted fields.";
          status.classList.remove("is-ok");
        }
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var org = form.elements.organisation.value.trim();
      var message = form.elements.message.value.trim();

      /* Honeypot filled: silently pretend success, send nothing. */
      if (honeypot && honeypot.value) {
        if (status) {
          status.textContent = "Thank you. We have your note.";
          status.classList.add("is-ok");
        }
        form.reset();
        return;
      }

      /* No endpoint configured: keep the old mail-app behaviour. */
      var endpoint = sheetEndpoint();
      if (!endpoint) {
        if (status) {
          status.textContent = "Opening your mail app… If nothing happens, write to " + EMAIL + ".";
          status.classList.add("is-ok");
        }
        window.location.href = sendByMail(name, email, org, message);
        return;
      }

      var data = new URLSearchParams();
      data.set("name", name);
      data.set("email", email);
      data.set("organisation", org);
      data.set("message", message);
      data.set("page", window.location.pathname);

      busy = true;
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = "Sending…";
      if (status) {
        status.textContent = "Sending your note…";
        status.classList.remove("is-ok");
      }

      fetch(endpoint, { method: "POST", body: data, redirect: "follow" })
        .then(function (res) {
          return res.text().then(function (text) {
            var ok = res.ok;
            try {
              var json = JSON.parse(text);
              if (json && json.ok === false) ok = false;
            } catch (e) {}
            if (!ok) throw new Error("send failed");
          });
        })
        .then(function () {
          form.reset();
          if (status) {
            status.textContent = "Thank you. We have your note and will reply to " + email + ".";
            status.classList.add("is-ok");
          }
        })
        .catch(function () {
          if (status) {
            status.textContent = "Could not send from here. Write to " + EMAIL + " instead, or try again.";
            status.classList.remove("is-ok");
          }
        })
        .then(function () {
          busy = false;
          if (submitBtn) submitBtn.disabled = false;
          if (submitLabel) submitLabel.textContent = "Send message";
        });
    });
  }

  /* ---------------------------------------------------------------------
     Year
     --------------------------------------------------------------------- */
  var year = String(new Date().getFullYear());
  Array.prototype.slice.call(document.querySelectorAll("[data-year]")).forEach(function (el) {
    el.textContent = year;
  });
})();
