// "On this page" list pinned in the right margin of long recipes and notes.
// Built from the article's <h2>s and <h3>s (indented), so new pages get it with no extra markup.
// CSS shows it only on wide screens; the rail spans the article body, so the
// sticky list stops at the end of the article instead of covering what follows.
(function () {
  var body = document.querySelector(".recipe-body, .note-body");
  if (!body) return;
  var heads = body.querySelectorAll("h2, h3");
  if (heads.length < 4) return;

  var used = {};
  var nav = document.createElement("nav");
  nav.className = "toc";
  nav.setAttribute("aria-label", "On this page");
  var title = document.createElement("p");
  title.className = "toc-title";
  title.textContent = "On this page";
  var list = document.createElement("ol");
  var links = [];

  heads.forEach(function (h) {
    if (!h.id) {
      var base = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
      var id = base, n = 2;
      while (used[id] || document.getElementById(id)) id = base + "-" + n++;
      h.id = id;
    }
    used[h.id] = true;
    var a = document.createElement("a");
    a.href = "#" + h.id;
    a.textContent = h.textContent;
    var li = document.createElement("li");
    if (h.tagName === "H3") li.className = "toc-sub";
    li.appendChild(a);
    list.appendChild(li);
    links.push(a);
  });

  nav.appendChild(title);
  nav.appendChild(list);
  var rail = document.createElement("div");
  rail.className = "toc-rail";
  rail.appendChild(nav);
  body.appendChild(rail);

  // Current section: the last heading scrolled to (near) the top of the window.
  // A short section's heading can't own a big band, or the next heading steals it.
  // After a TOC click or a #link, the chosen section stays current until the reader
  // scrolls by hand; otherwise short sections near the end could never be shown.
  var ticking = false, pinned = -1;
  function mark(current) {
    links.forEach(function (a, i) {
      if (i === current) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  function update() {
    ticking = false;
    if (pinned >= 0) return mark(pinned);
    var current = 0;
    heads.forEach(function (h, i) {
      if (h.getBoundingClientRect().top <= 80) current = i;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = heads.length - 1;
    mark(current);
  }
  function pinTo(id) {
    for (var i = 0; i < heads.length; i++) if (heads[i].id === id) { pinned = i; break; }
    update();
  }
  // Flash the heading landed on: near the end the page can't scroll to it, so
  // the jump alone may show no movement at all.
  function flash(id) {
    var h = document.getElementById(id);
    if (!h) return;
    h.classList.remove("toc-flash");
    void h.offsetWidth; // restart the animation on repeat clicks
    h.classList.add("toc-flash");
  }
  links.forEach(function (a) {
    a.addEventListener("click", function () {
      var id = a.hash.slice(1);
      pinTo(id);
      flash(id);
    });
  });
  ["wheel", "touchmove", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () {
      if (pinned >= 0) { pinned = -1; update(); }
    }, { passive: true });
  });
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  if (location.hash) pinTo(decodeURIComponent(location.hash.slice(1)));
  update();
})();
