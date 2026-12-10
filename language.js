const languageSwitch = document.querySelector('.language-switch a[rel="alternate"]');

if (languageSwitch) {
  const destination = new URL(languageSwitch.href);

  function syncSection() {
    destination.hash = window.location.hash;
    languageSwitch.href = destination.href;
  }

  syncSection();
  window.addEventListener('hashchange', syncSection);
}
