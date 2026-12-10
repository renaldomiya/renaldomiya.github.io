/* ============================================================
   CONTACT FORM
   Sends the message through FormSubmit (formsubmit.co), which emails it
   to the address in the form's action. The address shown to visitors
   (and used if sending fails) is the form's data-mailto. With JavaScript the page stays
   put: fields are checked first, the message is posted in the
   background, and a "sent" panel replaces the form. Without JavaScript
   the form still posts normally and comes back to ?sent=1.

   If sending fails, the visitor is offered their own mail app with the
   message already filled in, so nothing they typed is lost.
   ============================================================ */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;

  var TO = form.action.replace(/^.*formsubmit\.co\//, '');
  var ENDPOINT = 'https://formsubmit.co/ajax/' + TO;
  // The address visitors see; the form itself delivers to TO
  var SHOWN = form.getAttribute('data-mailto') || TO;

  var sentPanel = document.getElementById('msg-sent');
  var sentText = document.getElementById('msg-sent-text');
  var again = document.getElementById('msg-again');
  var status = document.getElementById('msg-status');
  var submit = form.querySelector('.msg-submit');
  var submitLabel = form.querySelector('.msg-submit__label');
  var message = form.elements.message;

  // Analytics events (assets/analytics.js); nothing is sent when it is off
  function track(name, params) {
    if (window.rmTrack) window.rmTrack(name, params);
  }

  // Our own messages replace the browser's validation bubbles
  form.noValidate = true;

  var PLACEHOLDERS = {
    'Internship / opportunity': 'Tell me a little about the role and team, and the best way to follow up.',
    'Project question': 'Which project caught your eye, and what would you like to know?',
    'Just saying hi': 'Say hello, share an idea, or tell me what brought you here.'
  };

  // ---- Topic: swap the prompt in the message box ----
  function syncTopic() {
    var topic = form.elements.topic.value;
    if (PLACEHOLDERS[topic]) message.placeholder = PLACEHOLDERS[topic];
  }
  form.addEventListener('change', function (e) {
    if (e.target.name === 'topic') syncTopic();
  });
  syncTopic();

  // ---- Validation ----
  var CHECKS = {
    name: function (v) { return v ? '' : 'Please add your name.'; },
    email: function (v) {
      if (!v) return 'Please add your email so I can reply.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'That email doesn’t look quite right.';
    },
    message: function (v) { return v ? '' : 'Please write a short message.'; }
  };

  function check(name) {
    var field = form.elements[name];
    var err = document.getElementById(field.id + '-err');
    var msg = CHECKS[name](field.value.trim());
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    err.textContent = msg;
    err.hidden = !msg;
    return !msg;
  }

  Object.keys(CHECKS).forEach(function (name) {
    var field = form.elements[name];
    // Check on leaving a field, then live once it has been flagged
    field.addEventListener('blur', function () { if (field.value.trim()) check(name); });
    field.addEventListener('input', function () {
      if (field.getAttribute('aria-invalid') === 'true') check(name);
    });
  });

  function setBusy(busy) {
    submit.disabled = busy;
    form.classList.toggle('is-sending', busy);
    submitLabel.textContent = busy ? 'Sending…' : 'Send message';
  }

  function mailtoFallback(data) {
    var body = data.message + '\n\n— ' + data.name;
    return 'mailto:' + SHOWN +
      '?subject=' + encodeURIComponent(data.topic + ' — from ' + data.name) +
      '&body=' + encodeURIComponent(body);
  }

  function showSent(name) {
    var first = name.split(/\s+/)[0];
    sentText.textContent = 'Thanks' + (first ? ', ' + first : '') +
      '. Your message is in my inbox and I’ll reply to the email you gave.';
    form.hidden = true;
    sentPanel.hidden = false;
    sentPanel.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    status.className = 'msg-status';

    var ok = ['name', 'email', 'message'].map(check);
    var firstBad = ['name', 'email', 'message'].filter(function (n, i) { return !ok[i]; })[0];
    if (firstBad) { form.elements[firstBad].focus(); return; }

    var data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      topic: form.elements.topic.value,
      message: message.value.trim(),
      _honey: form.elements._honey.value,
      _template: 'table',
      _captcha: 'false'
    };
    data._subject = data.topic + ' — ' + data.name + ' via renaldomiya.com';
    data._replyto = data.email;

    setBusy(true);
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        return res.json().catch(function () { return { message: 'HTTP ' + res.status }; });
      })
      .then(function (json) {
        if (String(json.success) !== 'true') {
          var err = new Error(json.message || 'Send failed');
          err.reply = json.message;               // the service's own words
          throw err;
        }
        track('contact_form_submit', { topic: data.topic });
        form.reset();
        syncTopic();
        showSent(data.name);
      })
      .catch(function (err) {
        track('contact_form_error', { topic: data.topic });
        status.className = 'msg-status msg-status--error';
        status.innerHTML = '';
        status.appendChild(document.createTextNode('Sorry, that didn’t send. '));
        var a = document.createElement('a');
        a.href = mailtoFallback(data);
        a.textContent = 'Open it in your email app instead';
        status.appendChild(a);
        status.appendChild(document.createTextNode(' — your message is already filled in.'));
        // What the mail service said (or that it couldn't be reached), small,
        // so a failed send can be diagnosed from the page itself
        var why = document.createElement('small');
        why.className = 'msg-status__why';
        why.textContent = 'Details: ' + (err && err.reply ? err.reply : 'the mail service couldn\u2019t be reached.');
        status.appendChild(why);
      })
      .then(function () { setBusy(false); });
  });

  again.addEventListener('click', function () {
    sentPanel.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });

  // Came back from a no-JavaScript send
  if (/[?&]sent=1\b/.test(location.search)) {
    showSent('');
    history.replaceState(null, '', location.pathname);
  }

  // ---- Copy the email address ----
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    var label = btn.querySelector('.reach-copy__label');
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var done = function () {
        track('email_copy');
        label.textContent = 'Copied';
        btn.classList.add('is-copied');
        setTimeout(function () {
          label.textContent = 'Copy';
          btn.classList.remove('is-copied');
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { location.href = 'mailto:' + text; });
      } else {
        location.href = 'mailto:' + text;
      }
    });
  });
})();
