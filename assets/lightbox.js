/* Full-size image viewer.
   Any <a data-lightbox href="full.webp"> opens its target in the page's
   <dialog class="lightbox"> instead of navigating. Without JavaScript, or in a
   browser without <dialog>, the link still opens the full-size file.
   The image starts fitted to the screen; "Actual size" (or selecting the image)
   switches to 1:1 pixels and scrolls to the point that was selected.

   On phones (640px wide or less) every figure picture and diagram on a
   project page, and the photos on the Experience page, also open here when
   tapped, with the figure's title and note underneath. There a tap on the
   picture or a swipe up or down closes the viewer; "Actual size" still
   zooms in. Wider screens keep the links-only behaviour. */
(function () {
  'use strict';

  var dialog = document.querySelector('dialog.lightbox');
  if (!dialog) {
    if (!document.querySelector('.cs-page, .exp-card__photo, .pg .cs-fig')) return;
    dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-labelledby', 'lightbox-title');
    dialog.innerHTML =
      '<div class="lightbox__bar">' +
        '<p class="lightbox__title" id="lightbox-title">Full-size image</p>' +
        '<button type="button" class="lightbox__btn" data-lightbox-zoom>Actual size</button>' +
        '<button type="button" class="lightbox__btn" data-lightbox-close>Close <span aria-hidden="true">&times;</span></button>' +
      '</div>' +
      '<div class="lightbox__stage"></div>';
    document.body.appendChild(dialog);
  }
  if (typeof dialog.showModal !== 'function') return;

  var PHONE = window.matchMedia('(max-width: 640px)');
  var TAPPABLE = '.cs-page .cs-fig__media:not(a):not(.xv), .pg .cs-fig__media:not(a):not(.xv), .exp-card__photo';

  var stage = dialog.querySelector('.lightbox__stage');
  var img = stage.appendChild(document.createElement('img'));
  img.alt = '';
  var panel = stage.appendChild(document.createElement('div'));
  panel.className = 'lightbox__panel';
  panel.hidden = true;
  var cap = dialog.querySelector('.lightbox__cap');
  if (!cap) {
    cap = dialog.appendChild(document.createElement('div'));
    cap.className = 'lightbox__cap';
  }
  var title = dialog.querySelector('.lightbox__title');
  var zoomBtn = dialog.querySelector('[data-lightbox-zoom]');
  var closeBtn = dialog.querySelector('[data-lightbox-close]');
  var opener = null;

  function setZoom(on, fx, fy) {
    stage.classList.toggle('is-zoomed', on);
    zoomBtn.textContent = on ? 'Fit to screen' : 'Actual size';
    if (on) {
      // Keep the selected point (fractions of the image) under the pointer
      var x = (fx === undefined ? 0 : fx) * img.scrollWidth - stage.clientWidth / 2;
      var y = (fy === undefined ? 0 : fy) * img.scrollHeight - stage.clientHeight / 2;
      stage.scrollTo(Math.max(0, x), Math.max(0, y));
    }
  }

  // The largest file in an <img>'s srcset, so the viewer shows more than the thumbnail
  function largest(el) {
    var best = el.currentSrc || el.src, bestW = 0;
    (el.getAttribute('srcset') || '').split(',').forEach(function (c) {
      var p = c.trim().split(/\s+/), w = parseInt(p[1], 10) || 0;
      if (p[0] && w > bestW) { bestW = w; best = p[0]; }
    });
    return best;
  }

  function captionOf(el) {
    var fig = el.closest('figure');
    var heading = fig && fig.querySelector('.cs-fig__title, figcaption h2, figcaption h3');
    var note = fig && fig.querySelector('.cs-fig__note');
    return {
      title: heading ? heading.textContent.trim() : '',
      note: note ? note.textContent.trim() : ''
    };
  }

  function show(el, c) {
    opener = el;
    title.textContent = c.title || 'Full-size image';
    cap.textContent = '';
    if (c.title) cap.appendChild(document.createElement('strong')).textContent = c.title;
    if (c.note) cap.appendChild(document.createElement('span')).textContent = c.note;
    cap.hidden = !(c.title || c.note);
    setZoom(false);
    stage.style.transform = '';
    document.documentElement.classList.add('lightbox-open');
    dialog.showModal();
    closeBtn.focus();
  }

  function openLink(link) {
    var thumb = link.querySelector('img');
    panel.hidden = true; img.hidden = false; zoomBtn.hidden = false;
    img.alt = thumb ? thumb.alt : '';
    img.src = link.getAttribute('href');
    show(link, captionOf(link));
  }

  // A figure on a phone: its picture, or a copy of its diagram
  function openMedia(media) {
    var pic = media.querySelector('img');
    var svg = media.querySelector('svg');
    var c = captionOf(media);
    if (pic && !svg) {
      panel.hidden = true; img.hidden = false; zoomBtn.hidden = false;
      img.alt = pic.alt;
      img.src = largest(pic);
      if (!c.title && media.classList.contains('exp-card__photo')) c.note = pic.alt;
    } else {
      img.hidden = true; img.removeAttribute('src'); zoomBtn.hidden = true;
      panel.textContent = '';
      Array.prototype.forEach.call(media.children, function (child) {
        var copy = child.cloneNode(true);
        // Ids must stay unique: the copy names itself instead of pointing at the original's title
        copy.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
        copy.querySelectorAll('[aria-labelledby]').forEach(function (n) {
          var t = n.querySelector('title');
          if (t) n.setAttribute('aria-label', t.textContent.trim());
          n.removeAttribute('aria-labelledby');
        });
        panel.appendChild(copy);
      });
      panel.hidden = false;
    }
    show(media, c);
  }

  // Phones: mark each figure as a button; wider screens: leave them as they were
  function markTappable() {
    document.querySelectorAll(TAPPABLE).forEach(function (m) {
      if (m.querySelector('video') || !m.querySelector('img, svg')) return;
      if (PHONE.matches) {
        var c = captionOf(m);
        m.classList.add('is-tappable');
        m.setAttribute('role', 'button');
        m.setAttribute('tabindex', '0');
        m.setAttribute('aria-haspopup', 'dialog');
        m.setAttribute('aria-label', 'Open larger' + (c.title ? ': ' + c.title : ' image'));
      } else if (m.classList.contains('is-tappable')) {
        m.classList.remove('is-tappable');
        ['role', 'tabindex', 'aria-haspopup', 'aria-label'].forEach(function (a) { m.removeAttribute(a); });
      }
    });
  }
  markTappable();
  if (PHONE.addEventListener) PHONE.addEventListener('change', markTappable);

  document.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var link = e.target.closest('a[data-lightbox]');
    if (link) { e.preventDefault(); openLink(link); return; }
    var media = e.target.closest('.is-tappable');
    if (media && PHONE.matches && !e.target.closest('a, button')) openMedia(media);
  });

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('is-tappable')) {
      e.preventDefault();
      openMedia(e.target);
    }
  });

  zoomBtn.addEventListener('click', function () {
    setZoom(!stage.classList.contains('is-zoomed'), 0.5, 0.5);
  });

  img.addEventListener('click', function (e) {
    var r = img.getBoundingClientRect();
    if (stage.classList.contains('is-zoomed')) { setZoom(false); return; }
    if (PHONE.matches) { dialog.close(); return; }   // phones: a tap closes
    setZoom(true, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });

  closeBtn.addEventListener('click', function () { dialog.close(); });

  // A click on the dark area around the image (or, on phones, the diagram) closes the viewer
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog || e.target === stage || e.target === cap) { dialog.close(); return; }
    if (PHONE.matches && !panel.hidden && panel.contains(e.target)) dialog.close();
  });

  // Phones: drag the picture up or down and let go to close
  var startX = 0, startY = 0, dy = 0, dragging = false;
  stage.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || stage.classList.contains('is-zoomed')) { dragging = false; return; }
    dragging = true; dy = 0;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    stage.style.transition = 'none';
  }, { passive: true });
  stage.addEventListener('touchmove', function (e) {
    if (!dragging || e.touches.length !== 1) return;
    var dx = e.touches[0].clientX - startX;
    dy = e.touches[0].clientY - startY;
    if (Math.abs(dx) > Math.abs(dy)) { dy = 0; return; }
    stage.style.transform = 'translateY(' + dy + 'px)';
    stage.style.opacity = String(Math.max(0.4, 1 - Math.abs(dy) / 400));
  }, { passive: true });
  stage.addEventListener('touchend', function () {
    if (!dragging) return;
    dragging = false;
    stage.style.transition = '';
    if (Math.abs(dy) > 80) { dialog.close(); return; }
    stage.style.transform = '';
    stage.style.opacity = '';
  });

  dialog.addEventListener('close', function () {
    document.documentElement.classList.remove('lightbox-open');
    img.removeAttribute('src');
    panel.textContent = '';
    stage.style.transform = '';
    stage.style.opacity = '';
    if (opener) opener.focus({ preventScroll: true });
  });
})();
