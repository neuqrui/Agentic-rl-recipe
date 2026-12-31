(() => {
  const root = document.documentElement;
  const pages = Array.from(document.querySelectorAll("section.chapter"));
  const chapterLinks = Array.from(document.querySelectorAll(".chapter-link"));
  const titleByPage = new Map(chapterLinks.map(link => [link.hash.slice(1), link.textContent.trim()]));
  const nav = document.querySelector(".chapter-nav");
  const navOpen = document.querySelector("#nav-open");
  const navClose = document.querySelector("#nav-close");
  const scrim = document.querySelector(".nav-scrim");
  const tocLists = Array.from(document.querySelectorAll("[data-toc]"));
  const pager = document.querySelector("#chapter-pager");
  const topButton = document.querySelector("#back-top");
  const theme = document.querySelector("#theme-toggle");
  const dialog = document.querySelector("#search-dialog");
  const searchOpen = document.querySelector("#search-open");
  const searchBox = document.querySelector("#search-box");
  const searchStatus = document.querySelector("#search-status");
  const searchResults = document.querySelector("#search-results");
  const homeTop = document.querySelector("#top");
  const narrow = matchMedia("(max-width: 720px)");
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  let currentPage = null;
  let tocEntries = [];
  let searchIndex;
  let frame = 0;

  // Only the RUA chapter is bilingual. [[0]], [[1]], ... in data-cn mark
  // existing inline children. Keep those nodes, videos and controls attached.
  const ruaPicker = document.querySelector("#rua-language");
  const ruaMenu = document.querySelector("#rua-menu");
  const ruaPages = pages.filter(page => page.classList.contains("rua"));
  const ruaKey = "agent-rl-atlas-rua-language";
  const ruaLabels = [];
  let ruaLanguage;
  function bindRuaText(el) {
    if (el.hasAttribute("data-cn")) {
      const template = el.dataset.cn;
      const children = [...el.children];
      const parts = template.split(/\[\[\d+\]\]/);
      if (parts.length === children.length + 1) {
        parts.forEach((cn, i) => {
          const next = children[i] || null;
          let text = next ? next.previousSibling : el.lastChild;
          if (!text || text.nodeType !== Node.TEXT_NODE) {
            if (!cn) return;
            text = el.insertBefore(document.createTextNode(""), next);
          }
          const en = text.data;
          ruaLabels.push(lang => { text.data = lang === "cn" ? cn : en; });
        });
      }
    }
    for (const key of ["aria-label", "alt", "title"]) {
      const cn = el.getAttribute("data-cn-" + key);
      if (!cn) continue;
      const en = el.getAttribute(key);
      ruaLabels.push(lang => el.setAttribute(key, lang === "cn" ? cn : en));
    }
  }
  for (const part of [ruaMenu, ...ruaPages]) {
    part.querySelectorAll("[data-cn],[data-cn-aria-label],[data-cn-alt],[data-cn-title]").forEach(bindRuaText);
  }

  function preferredRuaLanguage() {
    const requested = new URLSearchParams(location.search).get("ruaLang");
    if (requested === "cn" || requested === "en") return requested;
    try { return localStorage.getItem(ruaKey) === "cn" ? "cn" : "en"; }
    catch (_) { return "en"; }
  }
  function setRuaLanguage(lang) {
    if (lang === ruaLanguage) return;
    ruaLanguage = lang;
    const locale = lang === "en" ? "en" : "zh-CN";
    for (const part of [ruaMenu, ...ruaPages]) part.lang = locale;
    for (const update of ruaLabels) update(lang);
    for (const link of ruaMenu.querySelectorAll(".chapter-link")) {
      titleByPage.set(link.hash.slice(1), link.textContent.trim());
    }
    for (const button of ruaPicker.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.language === lang));
    }
    ruaPicker.setAttribute("aria-label", lang === "cn" ? "RUA 章节语言" : "RUA chapter language");
    searchIndex = null;
    // Preserve the viewer's choice to show or hide subtitles.
    for (const video of document.querySelectorAll(".rua-movie video")) {
      const tracks = [...video.textTracks];
      if (tracks.some(t => t.mode === "showing") && tracks.some(t => locale.startsWith(t.language))) {
        for (const track of tracks) track.mode = locale.startsWith(track.language) ? "showing" : "disabled";
      }
    }
  }
  setRuaLanguage(preferredRuaLanguage());
  ruaPicker.addEventListener("click", event => {
    const button = event.target.closest("[data-language]");
    if (!button || !currentPage?.classList.contains("rua")) return;
    const lang = button.dataset.language;
    try { localStorage.setItem(ruaKey, lang); } catch (_) {}
    const url = new URL(location.href);
    url.searchParams.set("ruaLang", lang);
    try { history.replaceState(history.state, "", url); } catch (_) {}
    if (lang === ruaLanguage) return;

    // Anchor the first visible block while text reflows, even between headings.
    const top = document.querySelector(".site-header").getBoundingClientRect().bottom;
    const anchor = [...currentPage.children].find(el => el.getBoundingClientRect().bottom > top) || pager;
    const before = anchor.getBoundingClientRect().top;
    setRuaLanguage(lang);
    renderToc(currentPage);
    renderPager(pages.indexOf(currentPage));
    setPageTitle(currentPage);
    if (searchBox.value) renderSearch();
    revealChapterLink();
    window.scrollBy(0, anchor.getBoundingClientRect().top - before);
    scheduleToc();
  });

  function setPageTitle(page) {
    document.title = page.id === "sources" ? "Agentic RL 学习笔记" : titleByPage.get(page.id) + " · Agentic RL 学习笔记";
  }

  function anchor(id, label, classes) {
    const link = document.createElement("a");
    link.href = "#" + id;
    link.textContent = label;
    if (classes) link.className = classes;
    return link;
  }

  function fragment() {
    try { return decodeURIComponent(location.hash.slice(1)); }
    catch (_) { return ""; }
  }

  function headingText(heading) {
    return Array.from(heading.childNodes)
      .filter(node => node.nodeType !== 1 || !node.classList.contains("heading-link"))
      .map(node => node.textContent)
      .join("").trim();
  }

  function revealChapterLink() {
    const active = nav.querySelector('[aria-current="page"]');
    if (!active || !nav.clientHeight) return;
    const bounds = nav.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom - item.height) {
      nav.scrollTop += item.top - bounds.top - nav.clientHeight / 2;
    }
  }

  function setDrawer(open, returnFocus = false) {
    nav.classList.toggle("is-open", open);
    scrim.classList.toggle("is-open", open);
    scrim.hidden = !open;
    navOpen.setAttribute("aria-expanded", String(open));
    if (open) {
      navClose.focus();
      revealChapterLink();
    }
    else if (returnFocus) navOpen.focus();
  }

  function renderToc(page) {
    for (const label of document.querySelectorAll(".page-toc .toc-label, .mobile-toc > summary")) {
      label.textContent = page.lang === "en" ? "On this page" : "本页目录";
    }
    const entries = Array.from(page.querySelectorAll("h3[data-anchor], h4[data-anchor]"));
    if (page.id === "sources") entries.unshift(page.querySelector("h2[data-anchor]"));
    tocEntries = entries.map(heading => ({
      id: heading.dataset.anchor,
      title: headingText(heading),
      depth: heading.tagName.slice(1),
      node: heading,
      links: []
    }));
    tocLists.forEach(list => {
      const children = tocEntries.map(entry => {
        const link = anchor(entry.id, entry.title, "toc-link");
        link.dataset.depth = entry.depth;
        entry.links.push(link);
        return link;
      });
      list.replaceChildren(...children);
      list.parentElement.hidden = !entries.length;
    });
  }

  function renderPager(index) {
    const neighbor = (page, label) => {
      if (!page) return document.createElement("span");
      const link = anchor(page.id, titleByPage.get(page.id), "pager-link");
      const hint = document.createElement("small");
      hint.textContent = label;
      link.prepend(hint);
      return link;
    };
    const english = pages[index].lang === "en";
    pager.replaceChildren(neighbor(pages[index - 1], english ? "← Previous" : "← 上一章"), neighbor(pages[index + 1], english ? "Next →" : "下一章 →"));
  }

  function updateToc() {
    frame = 0;
    let active = null;
    const line = document.querySelector(".site-header").offsetHeight + 40;
    for (const entry of tocEntries) {
      if (entry.node.getBoundingClientRect().top > line) break;
      active = entry;
    }
    for (const entry of tocEntries) {
      for (const link of entry.links) {
        if (entry === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }
  }

  function scheduleToc() {
    if (!frame) frame = requestAnimationFrame(updateToc);
  }

  // Four sequences, grouped by prompt. A zero length denotes a filtered row.
  const scenario = document.querySelector("#loss-scenario");
  function renderLossWeights() {
    const lengths = {
      base: [100, 300, 800, 800],
      long: [100, 300, 800, 1600],
      filtered: [100, 300, 800, 0],
      equal: [500, 500, 500, 500]
    }[scenario.value];
    const labels = ["A₁", "A₂", "B₁", "B₂"];
    const total = lengths.reduce((a, b) => a + b);
    const active = lengths.filter(Boolean).length;
    const totals = [lengths[0] + lengths[1], lengths[2] + lengths[3]];
    const modes = [
      ["Token Mean", lengths.map(n => n / total)],
      ["Sequence Mean", lengths.map(n => n ? 1 / active : 0)],
      ["Prompt Mean", lengths.map((n, i) => n / (2 * totals[Math.floor(i / 2)]))]
    ];
    const percent = value => Math.round(value * 1000) / 10 + "%";
    const chart = scenario.closest("figure");
    chart.querySelector(".loss-legend").replaceChildren(...labels.map((name, i) => {
      const item = document.createElement("span");
      item.textContent = name + " · " + (lengths[i] ? lengths[i] + " tokens" : "已过滤");
      return item;
    }));
    const rows = modes.map(([name, weights]) => {
      const row = document.createElement("div");
      const title = document.createElement("div");
      const a = weights[0] + weights[1];
      title.className = "loss-row-title";
      const mode = document.createElement("strong");
      mode.textContent = name;
      title.append(mode, "A " + percent(a) + "　B " + percent(1 - a));
      const bar = document.createElement("div");
      bar.className = "loss-bar";
      bar.setAttribute("aria-hidden", "true");
      const values = document.createElement("div");
      values.className = "loss-values";
      weights.forEach((weight, i) => {
        const segment = document.createElement("span");
        segment.style.width = weight * 100 + "%";
        bar.append(segment);
        const value = document.createElement("span");
        value.textContent = labels[i] + " " + percent(weight);
        values.append(value);
      });
      row.append(title, bar, values);
      return row;
    });
    chart.querySelector(".loss-rows").replaceChildren(...rows);
  }
  scenario.addEventListener("change", renderLossWeights);
  renderLossWeights();

  // TeX line breaks separate the main terms. Narrow columns use the additional
  // breakpoints marked with \allowbreak, without changing the equation.
  function renderEquations(page) {
    if (!window.katex || !page.querySelector(".algo-math") || page.dataset.typeset) return;
    const options = {
      displayMode: true,
      throwOnError: false,
      strict: "ignore",
      trust: context => context.command === "\\htmlClass" && context.class === "key-term"
    };
    for (const box of page.querySelectorAll(".algo-math")) {
      const tex = box.textContent.trim();
      const parts = tex.split("\\allowbreak");
      function display(source, indent) {
        if (source.includes("\\begin") || !source.includes("\\\\")) return source;
        // Keep explicit alignment points in the paper layout. On a phone
        // the continuation lines share one left margin.
        if (source.includes("&")) return "\\begin{aligned}" + source + "\\end{aligned}";
        const rows = source.split("\\\\");
        return "\\begin{aligned}&" + rows.join("\\\\&" + indent) + "\\end{aligned}";
      }
      katex.render(display(parts.join(""), "\\qquad\\qquad\\quad "), box, options);
      if (parts.length > 1) {
        const compact = document.createElement("div");
        compact.className = "algo-math compact";
        katex.render(display(parts.join("\\\\").replaceAll("&", ""), "\\quad "), compact, options);
        box.classList.add("wide");
        box.after(compact);
      }
    }
    page.dataset.typeset = "true";
  }

  window.addEventListener("beforeprint", () => pages.forEach(renderEquations));

  // A trajectory and a score comparison each have a local panel selector.
  for (const group of document.querySelectorAll(".rua-choices")) {
    const buttons = [...group.querySelectorAll("button")];
    const panels = [...group.parentElement.querySelectorAll(".rua-step, .rua-series")];
    const show = index => {
      panels.forEach((panel, i) => {
        panel.hidden = i !== index;
        buttons[i].setAttribute("aria-pressed", String(i === index));
      });
    };
    buttons.forEach((button, i) => button.addEventListener("click", () => show(i)));
    show(0);
  }
  // Keep clips off the network until their chapter and frame are visible.
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  const manual = new WeakSet();
  function refreshReplay(v) {
    const active = visible.has(v) && !document.hidden && !v.closest("[hidden]");
    v.autoplay = active && !reduced.matches && !manual.has(v) && v.muted;
    if (!active) {
      v.pause();
      return;
    }
    if (!v.hasAttribute("src")) v.src = v.dataset.src;
    if (v.autoplay && v.paused) {
      v.play().catch(() => {
        if (v.autoplay && v.paused) v.controls = true;
      });
    } else if (v.paused) v.controls = true;
  }

  const observer = "IntersectionObserver" in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
      refreshReplay(entry.target);
    }
  });
  const replays = [...document.querySelectorAll("#rua-demo .rua-movie video")];
  for (const v of replays) {
    v.muted = true;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "replay-controls";
    function syncControls() {
      toggle.textContent = ruaLanguage === "cn"
        ? (v.controls ? "隐藏控件" : "显示控件")
        : (v.controls ? "Hide controls" : "Show controls");
      toggle.setAttribute("aria-pressed", String(v.controls));
    }
    toggle.addEventListener("click", () => { v.controls = !v.controls; });
    new MutationObserver(syncControls).observe(v, {attributes:true, attributeFilter:["controls"]});
    ruaLabels.push(syncControls);
    syncControls();
    v.closest("figure").querySelector("figcaption a").before(toggle);
    v.addEventListener("click", () => {
      if (v.controls) return;
      v.pause();
      v.controls = true;
    });
    v.addEventListener("pause", () => {
      if (visible.has(v) && !document.hidden && !v.closest("[hidden]") && v.paused && !reduced.matches) {
        manual.add(v);
        v.autoplay = false;
      }
    });
    v.addEventListener("play", () => {
      manual.delete(v);
      if (visible.has(v)) refreshReplay(v);
    });
    if (observer) observer.observe(v);
    else visible.add(v);
  }
  const refreshReplays = () => replays.forEach(refreshReplay);
  document.addEventListener("visibilitychange", refreshReplays);
  reduced.addEventListener("change", () => {
    if (reduced.matches) visible.forEach(v => v.pause());
    refreshReplays();
  });

  function route(focus = false) {
    const id = fragment();
    const target = id ? document.getElementById(id) : null;
    const page = target?.closest("section.chapter") || (id === "main" && currentPage) || pages[0];
    const changed = page !== currentPage;
    if (changed) {
      const index = pages.indexOf(page);
      currentPage = page;
      ruaPicker.hidden = !page.classList.contains("rua");
      pages.forEach(section => { section.hidden = section !== page; });
      if (!observer || page.id !== "rua-demo") refreshReplays();
      renderEquations(page);
      homeTop.hidden = page.id !== "sources";
      chapterLinks.forEach(link => {
        if (link.hash === "#" + page.id) {
          link.setAttribute("aria-current", "page");
          const menu = link.closest(".algo-menu");
          if (menu) menu.open = true;
        } else link.removeAttribute("aria-current");
      });
      revealChapterLink();
      renderToc(page);
      renderPager(index);
      setPageTitle(page);
      document.querySelector(".mobile-toc").open = false;
    }
    if (id === "main") {
      document.querySelector("main").focus({preventScroll: true});
    } else if (target && target !== page && target.closest("section.chapter") === page) {
      if (target.tagName === "DETAILS") target.open = true;
      const fold = target.closest("details");
      if (fold) fold.open = true;
      target.scrollIntoView({block: "start"});
      if (focus) {
        target.setAttribute("tabindex", "-1");
        target.focus({preventScroll: true});
      }
    } else {
      window.scrollTo(0, 0);
      if (focus) {
        const heading = (page.id === "sources" ? homeTop : page).querySelector("h1,h2");
        heading.setAttribute("tabindex", "-1");
        heading.focus({preventScroll: true});
      }
    }
    scheduleToc();
  }

  function go(id, focus = true) {
    const next = "#" + id;
    if (location.hash !== next) history.pushState(null, "", next);
    setDrawer(false);
    route(focus);
  }

  function syncTheme() {
    const dark = (root.dataset.theme || (systemTheme.matches ? "dark" : "light")) === "dark";
    theme.textContent = dark ? "☀" : "☾";
    const label = dark ? "切换浅色模式" : "切换深色模式";
    theme.setAttribute("aria-label", label);
    theme.title = label;
    return dark;
  }

  try {
    const preference = localStorage.getItem("agentic-rl-docs-theme");
    if (preference === "dark" || preference === "light") root.dataset.theme = preference;
  } catch (_) { /* File previews can disable storage. */ }
  theme.addEventListener("click", () => {
    root.dataset.theme = syncTheme() ? "light" : "dark";
    syncTheme();
    try { localStorage.setItem("agentic-rl-docs-theme", root.dataset.theme); }
    catch (_) { /* The setting still applies to this view. */ }
  });
  systemTheme.addEventListener("change", syncTheme);
  syncTheme();

  const normalize = value => value.normalize("NFKC").toLowerCase();
  function collectSearchIndex() {
    const records = [];
    for (const page of pages) {
      const pageTitle = titleByPage.get(page.id);
      let record = {id: page.id, label: pageTitle, pageTitle, text: ""};
      records.push(record);
      for (const node of page.querySelectorAll("h3[data-anchor], h4[data-anchor], p, pre, li, dd:not(.eq-definitions dd), .eq-definitions dt, td, th, summary, figcaption")) {
        if (node.matches("h3,h4")) {
          record = {id: node.dataset.anchor, label: headingText(node), pageTitle, text: ""};
          records.push(record);
        } else {
          record.text += " " + node.textContent.replace(/\s+/g, " ").trim();
        }
      }
    }
    return records.map(record => ({
      ...record,
      keyword: normalize(record.label),
      haystack: normalize(record.label + " " + record.pageTitle + record.text)
    }));
  }

  function renderSearch() {
    const query = normalize(searchBox.value.trim());
    searchResults.replaceChildren();
    if (!query) {
      searchStatus.textContent = "搜索标题、正文、案例和代码。";
      return;
    }
    if (!searchIndex) searchIndex = collectSearchIndex();
    const terms = query.split(/\s+/);
    const matches = searchIndex
      .filter(record => terms.every(term => record.haystack.includes(term)))
      .map(record => ({
        record,
        score: (record.keyword === query ? 12 : 0) + terms.reduce((acc, term) => acc + (record.keyword.includes(term) ? 3 : 0), 0)
      }))
      .sort((left, right) => right.score - left.score);
    searchStatus.textContent = matches.length ? "找到 " + matches.length + " 条结果" : "没有找到结果。";
    for (const {record} of matches) {
      const li = document.createElement("li");
      const link = anchor(record.id, "", "search-result");
      const title = document.createElement("strong");
      title.textContent = record.label;
      const excerpt = document.createElement("span");
      const position = normalize(record.text).indexOf(terms[0]);
      const start = Math.max(0, position - 18);
      const snippet = record.text.slice(start, start + 100).trim();
      excerpt.textContent = record.pageTitle + (snippet ? " · " + (start ? "…" : "") + snippet + (start + 100 < record.text.length ? "…" : "") : "");
      link.append(title, excerpt);
      li.append(link);
      searchResults.append(li);
    }
  }

  const viewer = document.querySelector("#figure-viewer");
  const preview = viewer.querySelector("img");
  for (const img of document.querySelectorAll(".paper-chart img")) {
    const link = img.closest("a");
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !img.naturalWidth) return;
      event.preventDefault();
      const figure = img.closest("figure");
      viewer.querySelector("#figure-name").textContent = figure.querySelector("figcaption a").textContent;
      preview.src = img.currentSrc;
      preview.alt = img.alt;
      viewer.showModal();
      preview.parentElement.scrollTo(0, 0);
    });
  }
  viewer.querySelector("button").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  window.addEventListener("hashchange", () => viewer.close());

  function openSearch() {
    if (!dialog.open) dialog.showModal();
    searchBox.focus();
    searchBox.select();
  }

  searchOpen.addEventListener("click", openSearch);
  searchBox.addEventListener("input", renderSearch);
  dialog.addEventListener("click", event => {
    if (event.target === dialog || event.target.closest("[data-close-search]")) dialog.close();
  });
  document.addEventListener("keydown", event => {
    if (event.isComposing || viewer.open) return;
    if (event.key === "Escape" && nav.classList.contains("is-open")) setDrawer(false, true);
    if (event.key === "/" && !dialog.open && !event.target.closest("input,textarea,[contenteditable]")) {
      event.preventDefault();
      openSearch();
    }
    if (!dialog.open) return;
    const results = Array.from(searchResults.querySelectorAll("a"));
    if (event.key === "Enter" && event.target === searchBox && results.length) {
      event.preventDefault();
      results[0].click();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && results.length) {
      event.preventDefault();
      const index = results.indexOf(document.activeElement);
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      if (next < 0) searchBox.focus();
      else results[Math.min(next, results.length - 1)].focus();
    }
  });
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    go(link.hash.slice(1), event.detail === 0);
  });

  for (const pre of document.querySelectorAll("main pre")) {
    const code = pre.querySelector("code");
    if (!code) continue;
    const wrapper = document.createElement("div");
    wrapper.className = "code-wrap";
    pre.before(wrapper);
    wrapper.append(pre);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-button";
    const english = () => Boolean(pre.closest('[lang="en"]'));
    let timer;
    function resetLabel() {
      clearTimeout(timer);
      button.textContent = english() ? "Copy" : "复制";
      button.setAttribute("aria-label", english() ? "Copy code" : "复制代码");
    }
    if (pre.closest(".rua")) ruaLabels.push(resetLabel);
    resetLabel();
    button.addEventListener("click", async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(code.textContent);
        copied = true;
      } catch (_) {
        const field = document.createElement("textarea");
        field.value = code.textContent;
        field.style.cssText = "position:fixed;left:-9999px;top:0";
        document.body.append(field);
        field.select();
        try { copied = document.execCommand("copy"); } catch (_) { /* Clipboard permission. */ }
        field.remove();
        button.focus();
      }
      button.textContent = english() ? (copied ? "Copied" : "Copy failed") : (copied ? "已复制" : "复制失败");
      clearTimeout(timer);
      timer = setTimeout(resetLabel, 1400);
    });
    wrapper.append(button);
  }

  navOpen.addEventListener("click", () => setDrawer(!nav.classList.contains("is-open")));
  navClose.addEventListener("click", () => setDrawer(false, true));
  scrim.addEventListener("click", () => setDrawer(false, true));
  narrow.addEventListener("change", event => { if (!event.matches) setDrawer(false); });
  topButton.addEventListener("click", () => go(currentPage.id));
  window.addEventListener("popstate", () => route());
  window.addEventListener("hashchange", () => route());
  window.addEventListener("scroll", scheduleToc, {passive: true});
  window.addEventListener("resize", scheduleToc);

  root.classList.add("docs-ready");
  route();
  document.querySelectorAll("[data-enhanced]").forEach(element => { element.hidden = false; });
})();
