(function () {
  try {
    var m = location.search.match(/[?&]ref=([a-zA-Z0-9_-]{1,40})/);
    if (m) {
      var ref = m[1];
      document.querySelectorAll('a[href^="/go?src="], a[href^="/cam.html?src="], a[href^="cam.html?src="], a[href^="compare.html?src="]').forEach(function (a) {
        if (a.getAttribute("href").indexOf("ref=") !== -1) return;
        a.href += (a.getAttribute("href").indexOf("?") >= 0 ? "&" : "?") + "ref=" + encodeURIComponent(ref);
      });
    }
  } catch (e) {}

  var box = document.getElementById("nav-open");
  if (box) {
    function sync() {
      document.body.classList.toggle("nav-lock", box.checked);
    }
    box.addEventListener("change", sync);
    sync();

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.checked) {
        box.checked = false;
        sync();
      }
    });
  }

  /* Auto-open collapsible details when jumping via TOC or hash */
  function openTargetDetails(hash) {
    if (!hash || hash.length < 2) return;
    var el = document.getElementById(hash.slice(1));
    if (!el) return;
    var det = el.closest("details");
    if (det) det.open = true;
  }
  if (location.hash) openTargetDetails(location.hash);
  window.addEventListener("hashchange", function () { openTargetDetails(location.hash); });
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    openTargetDetails(a.getAttribute("href"));
  });

  /* Expand / collapse all article sections */
  var toggleAll = document.querySelector(".r4-toggle-all");
  if (toggleAll) {
    toggleAll.addEventListener("click", function () {
      var list = document.querySelectorAll("details.r4-section");
      var anyClosed = false;
      for (var i = 0; i < list.length; i++) {
        if (!list[i].open) { anyClosed = true; break; }
      }
      for (var j = 0; j < list.length; j++) list[j].open = anyClosed;
      toggleAll.textContent = anyClosed ? "Collapse all" : "Expand all";
      toggleAll.setAttribute("aria-expanded", anyClosed ? "true" : "false");
    });
  }

  /* Guides hub category filter chips */
  var chips = document.querySelectorAll(".r4-chip[data-filter]");
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var f = chip.getAttribute("data-filter");
        chips.forEach(function (c) {
          var active = c === chip;
          c.classList.toggle("is-active", active);
          c.setAttribute("aria-pressed", active ? "true" : "false");
        });
        document.querySelectorAll("section.band[data-cat]").forEach(function (sec) {
          var show = f === "all" || sec.getAttribute("data-cat") === f;
          sec.hidden = !show;
        });
      });
    });
  }
})();

/* Lite YouTube embeds: load the youtube-nocookie iframe only after a click. */
(function () {
  var boxes = document.querySelectorAll('.yt-lite[data-video]');
  for (var i = 0; i < boxes.length; i++) {
    (function (box) {
      var btn = box.querySelector('.yt-btn');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        var id = box.getAttribute('data-video');
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
        e.preventDefault();
        var frame = box.querySelector('.yt-frame') || box;
        var iframe = document.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
        iframe.title = (btn.getAttribute('aria-label') || 'YouTube video').replace(/^Play video: /, '');
        iframe.loading = 'lazy';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allowFullscreen = true;
        frame.innerHTML = '';
        frame.appendChild(iframe);
        iframe.focus();
      });
    })(boxes[i]);
  }
})();
