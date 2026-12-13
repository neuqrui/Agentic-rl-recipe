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

  function setDrawer(open, returnFocus = false) {
    nav.classList.toggle("is-open", open);
    scrim.classList.toggle("is-open", open);
    scrim.hidden = !open;
    navOpen.setAttribute("aria-expanded", String(open));
    if (open) navClose.focus();
    else if (returnFocus) navOpen.focus();
  }

  function renderToc(page) {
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
    pager.replaceChildren(neighbor(pages[index - 1], "← 上一章"), neighbor(pages[index + 1], "下一章 →"));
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

  function route(focus = false) {
    const id = fragment();
    const target = id ? document.getElementById(id) : null;
    const page = target?.closest("section.chapter") || (id === "main" && currentPage) || pages[0];
    const changed = page !== currentPage;
    if (changed) {
      const index = pages.indexOf(page);
      currentPage = page;
      pages.forEach(section => { section.hidden = section !== page; });
      homeTop.hidden = page.id !== "sources";
      chapterLinks.forEach(link => {
        if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      renderToc(page);
      renderPager(index);
      document.title = page.id === "sources" ? "Agentic RL 学习笔记" : titleByPage.get(page.id) + " · Agentic RL 学习笔记";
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

  // Compare two clipped surrogate objectives for the same sampled action.
  const demo = document.querySelector("#clip-demo");
  if (demo) {
    const probability = demo.querySelector("#policy-prob");
    const toggle = demo.querySelector("#flip-adv");
    let advantage = 1;
    function drawObjectives() {
      const current = probability.valueAsNumber / 100;
      const ratios = [current / 0.30, current / 0.20];
      const labels = ["解耦比率", "直接比率"];
      const explanations = [];
      demo.querySelector("#prob-out").textContent = current.toFixed(2);
      toggle.textContent = advantage === 1 ? "优势 +1" : "优势 −1";
      demo.querySelectorAll(".clip-path").forEach((row, i) => {
        const ratio = ratios[i];
        const clipped = Math.min(1.2, Math.max(0.8, ratio));
        const weight = i === 0 ? 1.5 : 1;
        const objective = weight * Math.min(ratio * advantage, clipped * advantage);
        const distance = advantage * (ratio - 1) - 0.2;
        const slope = Math.abs(distance) < 1e-9 ? "处于剪裁边界" :
          distance > 0 ? "已进入剪裁平台" : "仍有梯度";
        row.querySelector("i").style.width = Math.abs(objective) / 3 * 100 + "%";
        row.querySelector("b").textContent = objective.toFixed(2);
        explanations.push(labels[i] + " " + ratio.toFixed(2) + "，" + slope + "。");
      });
      demo.querySelector("#clip-text").textContent = explanations.join("");
    }
    probability.addEventListener("input", drawObjectives);
    toggle.addEventListener("click", () => {
      advantage *= -1;
      drawObjectives();
    });
    drawObjectives();
  }


  const normalize = value => value.normalize("NFKC").toLowerCase();
  function collectSearchIndex() {
    const records = [];
    for (const page of pages) {
      const pageTitle = titleByPage.get(page.id);
      let record = {id: page.id, label: pageTitle, pageTitle, text: ""};
      records.push(record);
      for (const node of page.querySelectorAll("h3[data-anchor], h4[data-anchor], p, pre, li, dd, td, th, summary, figcaption")) {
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
    if (event.isComposing) return;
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
    button.textContent = "复制";
    button.setAttribute("aria-label", "复制代码");
    let timer;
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
      button.textContent = copied ? "已复制" : "复制失败";
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = "复制"; }, 1400);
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
