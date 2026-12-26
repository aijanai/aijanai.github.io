/* Menu sound effects (Web Audio). Hover/focus = cursor blip, click = confirm.
   Off by default: the nav button turns it on (that click also unlocks audio); the choice is kept in localStorage. */
(function () {
  var NAMES = ["cursor", "confirm", "toggleOn", "toggleOff"];
  var VOLUME = 0.38;
  var SELECTOR = ".mako-list-item, .mako-button";
  var KEY = "sfx";
  var ctx = null, buffers = {}, lastCursor = 0, lastTarget = null;

  function enabled() { try { return localStorage.getItem(KEY) === "on"; } catch (e) { return false; } }
  function store(on) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} }

  function context() {
    if (ctx) return ctx;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); } catch (e) { return null; }
    ctx.onstatechange = refreshLabel;
    NAMES.forEach(function (n) {
      fetch("assets/sfx/" + n + ".mp3").then(function (r) { return r.arrayBuffer(); })
        .then(function (b) { return ctx.decodeAudioData(b); })
        .then(function (buf) { buffers[n] = buf; }).catch(function () {});
    });
    return ctx;
  }

  function play(name) {
    if (!enabled()) return;
    var c = context();
    if (!c) return;
    if (c.state !== "running") {
      // Hover blips are never queued on a suspended context; actions resume it first.
      if (name !== "cursor") c.resume().then(function () { if (enabled()) start(c, name); }).catch(function () {});
      return;
    }
    start(c, name);
  }

  function start(c, name) {
    if (c.state !== "running" || !buffers[name]) return;
    var src = c.createBufferSource(), gain = c.createGain();
    gain.gain.value = VOLUME;
    src.buffer = buffers[name];
    src.connect(gain); gain.connect(c.destination);
    src.start(0);
  }

  function unlock() {
    var c = context();
    if (c && c.state === "suspended") c.resume();
  }
  ["pointerdown", "keydown", "click"].forEach(function (ev) { window.addEventListener(ev, unlock, true); });

  function blip(target) {
    var el = target instanceof Element ? target.closest(SELECTOR) : null;
    if (!el || el === lastTarget) return;
    lastTarget = el;
    var now = performance.now();
    if (now - lastCursor < 45) return;
    lastCursor = now;
    play("cursor");
  }
  document.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") blip(e.target); });
  document.addEventListener("pointerout", function (e) { if (e.target instanceof Element && e.target.closest(SELECTOR) === lastTarget) lastTarget = null; });
  document.addEventListener("focusin", function (e) {
    try { if (e.target.matches(":focus-visible")) blip(e.target); } catch (err) {}
  });

  function label(btn) {
    var on = enabled();
    var waiting = on && (!ctx || ctx.state !== "running");
    btn.textContent = "SFX: " + (on ? (waiting ? "ON (click)" : "ON") : "OFF");
    btn.setAttribute("aria-pressed", String(on));
  }
  function refreshLabel() {
    var btn = document.getElementById("sfx-toggle");
    if (btn) label(btn);
  }

  document.addEventListener("click", function (e) {
    var el = e.target instanceof Element ? e.target.closest(SELECTOR) : null;
    if (!el) return;
    if (el.id === "sfx-toggle") {
      var next = !enabled();
      if (!next) play("toggleOff");
      store(next); label(el);
      if (next) { unlock(); setTimeout(function () { play("toggleOn"); }, 30); }
      return;
    }
    var a = el.closest("a[href]");
    var plain = a && !e.defaultPrevented && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && !a.target;
    play("confirm");
    if (plain && !window.softNav && enabled() && ctx && ctx.state === "running" && buffers.confirm) {
      // Let the confirm sound be heard before the page unloads.
      e.preventDefault();
      setTimeout(function () { location.href = a.href; }, 160);
    }
  });

  function refresh() {
    var btn = document.getElementById("sfx-toggle");
    if (btn) label(btn);
    lastTarget = null;
    lastCursor = performance.now() + 150; // no blip for the item that lands under the pointer
  }
  window.sfxRefresh = refresh;
  document.addEventListener("DOMContentLoaded", function () { context(); refresh(); });
})();
