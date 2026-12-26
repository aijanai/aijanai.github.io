/* Soft navigation between the site's pages: swaps <main> without a reload so the
   Web Audio context (and the "SFX" state) survive page changes. Falls back to a normal load. */
(function () {
  window.softNav = true;
  var cache = {};

  function eligible(a, e) {
    if (!a || a.target || a.hasAttribute("download")) return false;
    if (e && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return false;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return false;
    if (u.pathname === location.pathname && u.hash) return false;
    return /\.html$|\/$/.test(u.pathname);
  }

  function load(url, push) {
    var key = new URL(url, location.href).href.split("#")[0];
    var p = cache[key] || (cache[key] = fetch(key).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }));
    p.then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var next = doc.querySelector("main"), cur = document.querySelector("main");
      if (!next || !cur) throw new Error("no main");
      cur.replaceWith(document.importNode(next, true));
      document.title = doc.title;
      if (push) history.pushState({}, "", key);
      window.scrollTo(0, 0);
      if (window.sfxRefresh) window.sfxRefresh();
    }).catch(function () { delete cache[key]; location.href = key; });
  }

  document.addEventListener("click", function (e) {
    var a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!eligible(a, e)) return;
    e.preventDefault();
    load(a.href, true);
  });
  window.addEventListener("popstate", function () { load(location.href, false); });
})();
