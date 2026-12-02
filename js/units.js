// Metric/US units switch for recipes. Mark each measurement as
// <span class="unit" data-us="145&deg;F">63&deg;C</span>; the US text is written
// by hand so ranges and differences (a 3°C stall is 5°F, not 37°F) stay right.
// Pages without .unit spans get no button.
(function () {
  var units = document.querySelectorAll(".unit[data-us]");
  if (!units.length) return;

  units.forEach(function (el) {
    el.setAttribute("data-metric", el.textContent);
  });

  // shortcut: guesses US from the time zone (no server-side geo on GitHub Pages);
  // a VPN or travel guesses wrong, but the button and saved choice fix that.
  function looksUS() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      return /^America\/(New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Yakutat|Nome|Metlakatla|Adak|Boise|Menominee|Indiana\/|Kentucky\/|North_Dakota\/)|^Pacific\/Honolulu$|^US\//.test(tz);
    } catch (e) {
      return false;
    }
  }

  var group = document.createElement("div");
  group.className = "unit-toggle";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Units");
  var buttons = {};
  [["metric", "Metric (°C, kg)"], ["us", "US (°F, lb)"]].forEach(function (opt) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = opt[1];
    b.addEventListener("click", function () {
      apply(opt[0]);
      try { localStorage.setItem("units", opt[0]); } catch (e) {}
    });
    buttons[opt[0]] = b;
    group.appendChild(b);
  });

  function apply(system) {
    units.forEach(function (el) {
      el.textContent = el.getAttribute(system === "us" ? "data-us" : "data-metric");
    });
    buttons.metric.setAttribute("aria-pressed", system === "metric");
    buttons.us.setAttribute("aria-pressed", system === "us");
  }

  var saved = null;
  try { saved = localStorage.getItem("units"); } catch (e) {}
  apply(saved === "us" || saved === "metric" ? saved : looksUS() ? "us" : "metric");

  var anchor = document.querySelector(".recipe-meta") || document.querySelector(".section-lede") || document.querySelector("h1");
  anchor.insertAdjacentElement("afterend", group);
})();
