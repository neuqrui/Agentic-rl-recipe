(() => {
  const navigation = [...document.querySelectorAll('aside a[href^="#"]')];
  const chapters = navigation.map((link) => document.querySelector(link.hash));

  function updateChapter() {
    let index = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (chapters[i] && chapters[i].getBoundingClientRect().top <= 145) {
        index = i;
      }
    }
    navigation.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', updateChapter, { passive: true });
  window.addEventListener('load', updateChapter);

  document.querySelectorAll('pre').forEach((pre) => {
    const code = pre.querySelector('code');
    if (!code) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = '复制';
    btn.setAttribute('aria-label', '复制代码');

    let resetTimer;
    btn.addEventListener('click', async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(code.textContent);
        ok = true;
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = code.textContent;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        try {
          ok = document.execCommand('copy');
        } catch (_) {}
        ta.remove();
      }
      btn.textContent = ok ? '已复制' : '复制失败';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        btn.textContent = '复制';
      }, 1400);
    });

    pre.appendChild(btn);
  });
})();
