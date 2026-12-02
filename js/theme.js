// Theme toggle. The anti-flash snippet inlined in each page's <head> already
// applies a saved theme before first paint; this just wires up the button.
(function () {
  var btn = document.getElementById("theme-toggle");
  var root = document.documentElement;
  var mq = window.matchMedia("(prefers-color-scheme: dark)");

  function current() {
    return root.getAttribute("data-theme") || (mq.matches ? "dark" : "light");
  }
  // Article illustrations have a dark-paper twin at images/dark/<same name>.
  // A <picture> media query can't follow the toggle, so swap the paths here.
  function swapArt() {
    var dark = current() === "dark";
    document.querySelectorAll(".recipe-art picture source, .recipe-art picture img, .item-list-thumb picture source, .item-list-thumb picture img").forEach(function (el) {
      var attr = el.tagName === "IMG" ? "src" : "srcset";
      var light = el.getAttribute(attr).replace("/images/dark/", "/images/");
      var want = dark ? light.replace("/images/", "/images/dark/") : light;
      if (el.getAttribute(attr) !== want) el.setAttribute(attr, want);
    });
  }
  function sync() {
    swapArt();
    if (btn) btn.setAttribute("aria-pressed", current() === "dark");
  }
  sync();
  mq.addEventListener("change", sync);
  if (!btn) return;

  btn.addEventListener("click", function () {
    var next = current() === "dark" ? "light" : "dark";
    root.classList.add("theme-fade"); // eases the swap; see styles.css
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    sync();
    setTimeout(function () { root.classList.remove("theme-fade"); }, 350);
  });
})();
