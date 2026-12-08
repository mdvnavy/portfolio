(() => {
  if (location.origin !== 'https://cultivatedco.ca' || location.pathname !== '/merch/cultivated/') return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
  fetch('https://bashsystems.net/api/cultivated-pageview', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true
  }).catch(() => {});
})();
