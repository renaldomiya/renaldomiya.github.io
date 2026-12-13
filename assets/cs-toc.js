/* Project-page jump menu: highlights the section being read, keeps the
   current pill in view when the menu scrolls sideways on phones. Without JavaScript the
   menu is still a plain row of anchor links. */
(function () {
  'use strict';

  var toc = document.querySelector('.cs-toc');
  if (!toc) return;

  var header = document.querySelector('.site-header');
  function setHeaderHeight() {
    if (header) document.documentElement.style.setProperty('--hdr-h', header.offsetHeight + 'px');
  }
  setHeaderHeight();
  window.addEventListener('resize', setHeaderHeight);

  var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
  var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var current = null;

  function mark(i) {
    if (i === current) return;
    current = i;
    links.forEach(function (a, j) {
      if (j === i) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    var a = links[i];
    if (a) {
      var list = a.parentNode.parentNode;
      var left = a.offsetLeft - (list.clientWidth - a.offsetWidth) / 2;
      list.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
  }

  function update() {
    var line = toc.getBoundingClientRect().bottom + 24;
    var found = -1;
    sections.forEach(function (s, i) {
      if (s && s.getBoundingClientRect().top <= line) found = i;
    });
    // At the very bottom, the last section counts as read
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) found = sections.length - 1;
    mark(found);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
