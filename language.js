const languagePicker = document.querySelector('.language-switch');

if (languagePicker) {
  const links = languagePicker.querySelectorAll('a[hreflang]');
  const summary = languagePicker.querySelector('summary');

  function syncSection() {
    for (const link of links) {
      const destination = new URL(link.href);
      destination.hash = window.location.hash;
      link.href = destination.href;
    }
  }

  syncSection();
  window.addEventListener('hashchange', syncSection);

  languagePicker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && languagePicker.open) {
      event.preventDefault();
      languagePicker.open = false;
      summary.focus({ preventScroll: true });
    }
  });

  document.addEventListener('click', (event) => {
    if (!languagePicker.contains(event.target)) languagePicker.open = false;
  });
}
