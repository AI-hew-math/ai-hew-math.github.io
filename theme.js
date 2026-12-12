(() => {
  const themes = {
    ivory: 'Warm Ivory',
    navy: 'Soft Navy',
    burgundy: 'Burgundy',
    dark: 'Dark',
  };
  const storageKey = 'faculty-theme';
  const root = document.documentElement;

  function readTheme() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (Object.hasOwn(themes, saved)) return saved;
    } catch {}
    return 'ivory';
  }

  root.dataset.theme = readTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const preferences = document.querySelector('.header-preferences');
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const picker = document.createElement('details');
    const groupLabel = {
      ko: '색상 테마',
      'zh-Hans': '配色主题',
      ja: '配色テーマ',
      es: 'Tema de color',
      fr: 'Thème de couleur',
    }[root.lang] ?? 'Color theme';
    const options = Object.entries(themes).map(([value, label]) =>
      `<button type="button" lang="en" data-theme-option="${value}" aria-pressed="false">${label}</button>`
    );

    picker.className = 'theme-switch';
    picker.name = 'site-preference';
    picker.innerHTML = `<summary lang="en">Theme</summary>
      <div class="theme-options" role="group" aria-label="${groupLabel}">${options.join('')}</div>`;
    preferences.append(picker);

    const summary = picker.querySelector('summary');
    const buttons = picker.querySelectorAll('button');
    const header = preferences.closest('.site-header');
    const headerObserver = new ResizeObserver(() => {
      root.style.setProperty('--header-height', `${header.offsetHeight}px`);
    });
    headerObserver.observe(header);

    function applyTheme(theme) {
      root.dataset.theme = theme;
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme));
      });
      themeColor.content = getComputedStyle(root).getPropertyValue('--page').trim();
    }

    function closePicker() {
      picker.open = false;
      summary.focus({ preventScroll: true });
    }

    applyTheme(root.dataset.theme);

    picker.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-theme-option]');
      if (!button) return;

      const theme = button.dataset.themeOption;
      applyTheme(theme);
      try {
        localStorage.setItem(storageKey, theme);
      } catch {}
      closePicker();
    });

    picker.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && picker.open) {
        event.preventDefault();
        closePicker();
      }
    });

    document.addEventListener('click', (event) => {
      if (!picker.contains(event.target)) picker.open = false;
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted) applyTheme(readTheme());
    });
  });
})();
