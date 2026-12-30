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
  if (!box) return;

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
