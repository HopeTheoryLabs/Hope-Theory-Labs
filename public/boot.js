document.documentElement.classList.add('js');

(function () {
  function ensureWritableFetch() {
    try {
      var proto = Object.getPrototypeOf(window);
      var ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
      var desc = ownDesc || (proto && Object.getOwnPropertyDescriptor(proto, 'fetch'));
      if (desc && desc.get && !desc.set && (!ownDesc || ownDesc.configurable)) {
        var origGet = desc.get;
        var customFetch = null;
        Object.defineProperty(window, 'fetch', {
          configurable: true,
          enumerable: desc.enumerable !== false,
          get: function () {
            return customFetch || origGet.call(this);
          },
          set: function (fn) {
            if (typeof fn === 'function') customFetch = fn;
          },
        });
      }
    } catch (_err) {
      // Ignore locked global descriptors
    }
  }

  ensureWritableFetch();
  document.addEventListener('DOMContentLoaded', ensureWritableFetch, { once: true });

  var extPrefixRe = /^(chrome|moz|safari|safari-web)-extension:\/\//i;
  window.addEventListener(
    'error',
    function (event) {
      var file = event && typeof event.filename === 'string' ? event.filename : '';
      var stack = event && event.error && typeof event.error.stack === 'string' ? event.error.stack : '';
      if (extPrefixRe.test(file) || /chrome-extension:\/\//i.test(stack)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
})();
