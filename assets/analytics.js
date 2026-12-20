/* ============================================================
   ANALYTICS (Google Analytics 4)
   Every page loads this one file, so the Measurement ID lives only here.
   To turn tracking on, paste your ID (Admin → Data streams → your
   stream → "Measurement ID", it starts with G-) into GA_ID below.
   Until then, and on any host other than renaldomiya.com (a copy opened
   from disk, a preview), nothing is loaded or sent.

   GA4's "enhanced measurement" already records page views, scrolling,
   outbound links (LinkedIn) and file downloads. On top of that, these
   events are sent, each with the page it happened on:
     resume_open          a Resume link was clicked (where: nav / page / footer)
     email_click          an email (mailto:) link was clicked (where: ...)
     email_copy           the Copy button next to the email address was used
     linkedin_click       a LinkedIn profile link was clicked (where: ...)
     contact_form_submit  a contact form message was sent (topic)
     contact_form_error   a contact form message failed to send

   Other scripts send events through window.rmTrack(name, params); it
   does nothing when analytics is off.

   NOT COUNTING YOUR OWN VISITS
   Open any page with ?notrack on the end (renaldomiya.com/?notrack) and
   that browser is no longer counted, from then on: the choice is saved
   in the browser, so it lasts after closing the page or the browser.
   Do it once on each browser and device you use. ?track undoes it.
   renaldomiya.com/notrack does the same, shows whether this browser is
   counted, and has a button to switch it (notrack/index.html).
   A private window, or clearing the site's data, forgets the choice, and
   so does Safari (iPhone, iPad, Mac) after 7 days without a visit: open
   /notrack again there now and then.
   ============================================================ */
(function () {
  'use strict';

  var GA_ID = 'G-3MWZEVM0ZB';

  var HOSTS = ['renaldomiya.com', 'www.renaldomiya.com'];

  window.rmTrack = function () {};

  // ---- Opt-out switch (?notrack / ?track), saved in this browser ----
  var OPT_OUT = 'rm-notrack';
  var optedOut = false;
  try {
    var q = location.search;
    var turnOff = /[?&]no[-_]?track\b/i.test(q);
    var turnOn = /[?&]track\b/i.test(q);
    if (turnOff) localStorage.setItem(OPT_OUT, '1');
    if (turnOn) localStorage.removeItem(OPT_OUT);
    optedOut = localStorage.getItem(OPT_OUT) === '1';
    if (turnOff || turnOn) {
      // Tidy the address bar and say what changed
      history.replaceState(null, '', location.pathname + location.hash);
      note(optedOut
        ? 'Analytics off: this browser won\u2019t be counted.'
        : 'Analytics on: this browser is counted again.');
    }
  } catch (e) { /* storage blocked: nothing to remember */ }
  if (optedOut) return;

  if (!/^G-[A-Z0-9]+$/.test(GA_ID) || GA_ID === 'G-XXXXXXXXXX') return;
  if (HOSTS.indexOf(location.hostname) === -1) return;
  // The next page preloaded under a turning sheet (sheet-turn.js) is not a visit
  if (window.top !== window) return;

  // The standard gtag.js loader
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_ID);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);

  window.rmTrack = function (name, params) {
    gtag('event', name, params || {});
  };

  // Where on the page a link sits
  function where(el) {
    if (el.closest('.site-header')) return 'nav';
    if (el.closest('footer')) return 'footer';
    return 'page';
  }

  // One listener for every link on the page, present or added later
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (/resume(\.pdf|\.html)?$/i.test(href)) {
      window.rmTrack('resume_open', { where: where(a) });
    } else if (/^mailto:/i.test(href)) {
      window.rmTrack('email_click', { where: where(a) });
    } else if (/^https?:\/\/([a-z]+\.)?linkedin\.com\//i.test(href)) {
      window.rmTrack('linkedin_click', { where: where(a) });
    }
  }, true);

  // A small message at the bottom of the page for a few seconds
  // (declared as a function, so it can be used above)
  function note(text) {
    function show() {
      var el = document.createElement('div');
      el.setAttribute('role', 'status');
      el.textContent = text;
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);' +
        'z-index:9999;padding:10px 16px;border-radius:8px;background:#111;color:#fff;' +
        'font:500 14px/1.4 Inter,system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.2)';
      document.body.appendChild(el);
      setTimeout(function () { el.remove(); }, 4000);
    }
    if (document.body) show();
    else document.addEventListener('DOMContentLoaded', show);
  }
})();
