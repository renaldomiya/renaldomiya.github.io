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
     contact_form_submit  a contact form message was sent (topic)
     contact_form_error   a contact form message failed to send

   Other scripts send events through window.rmTrack(name, params); it
   does nothing when analytics is off.
   ============================================================ */
(function () {
  'use strict';

  var GA_ID = 'G-3MWZEVM0ZB';

  var HOSTS = ['renaldomiya.com', 'www.renaldomiya.com'];

  window.rmTrack = function () {};

  if (!/^G-[A-Z0-9]+$/.test(GA_ID) || GA_ID === 'G-XXXXXXXXXX') return;
  if (HOSTS.indexOf(location.hostname) === -1) return;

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
    }
  }, true);
})();
