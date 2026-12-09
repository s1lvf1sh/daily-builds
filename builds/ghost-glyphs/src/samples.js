// Sample texts for the page and the tests. Built from escapes so the file itself hides nothing.
(function (root) {
  'use strict';
  var G = root.GhostGlyphs || (typeof require !== 'undefined' ? require('./engine.js') : null);
  var S = {
    chatbot: {
      label: 'Pasted from a chatbot',
      text: 'Here\u2019s the plan\u200B:\u00A0\u201CSend the report by Friday\u201D \u2014 and don\u2019t forget the\u2026 summary.\u200B\nTotal: 4\u202F500 units'
    },
    login: {
      label: 'Fake login link',
      text: 'Verify your account at https://p\u0430ypal.com/login (not https://paypal.com/login) or sign in to \u0391pple ID.'
    },
    code: {
      label: 'Code that lies',
      text: 'if (user.role != "admin\u202E \u2066// check role\u2069 \u2066") {\n  grantAccess();\n}\n'
    },
    secret: {
      label: 'Hidden message',
      text: 'Nothing unusual about this sentence.' + (G ? G.encodeTags('This sentence carries a hidden note.') : '')
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  root.GhostSamples = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
