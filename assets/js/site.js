/* Portfolio runtime: renders home / blog / project topic / post pages from content JSON */
(function () {
  'use strict';
  var ROOT = window.SITE_ROOT || '';
  var E = window.MD ? window.MD.escape : function (s) { return String(s == null ? '' : s); };

  function assetUrl(path) {
    if (!path) return '';
    if (/^(https?:|mailto:|data:|#|\/\/)/i.test(path)) return path;
    return ROOT + String(path).replace(/^\/+/, '');
  }
  function href(path) { return ROOT + String(path || '').replace(/^\/+/, ''); }
  function icon(name) {
    var map = {
      github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
      mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
      globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
      rss: '<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
      menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
      folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      play: '<polygon points="6 3 20 12 6 21 6 3"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (map[name] || map.globe) + '</svg>';
  }
  function fmtDate(d) {
    if (!d) return '';
    var parts = String(d).split('-');
    return parts.length >= 3 ? parts[0] + ' 年 ' + Number(parts[1]) + ' 月 ' + Number(parts[2]) + ' 日' : String(d);
  }
  function tagsHtml(list, cls) {
    return (list || []).map(function (t) { return '<span class="tag ' + (cls || '') + '">' + E(t) + '</span>'; }).join('');
  }
  function mediaHtml(url, caption, cls) {
    if (!url) return '';
    var isVideo = /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(url);
    return '<figure class="' + (cls || '') + '" style="margin:0">' +
      (isVideo
        ? '<video src="' + E(assetUrl(url)) + '" controls playsinline preload="metadata" poster=""></video>'
        : '<img src="' + E(assetUrl(url)) + '" alt="' + E(caption || '') + '" loading="lazy" data-zoom="1">') +
      (caption ? '<figcaption>' + E(caption) + '</figcaption>' : '') + '</figure>';
  }

  async function loadData() {
    var embedded = document.getElementById('site-data');
    if (embedded) {
      try { return JSON.parse(embedded.textContent); } catch (e) { console.error('site-data parse error', e); }
    }
    var names = ['site', 'profile', 'experience', 'projects', 'posts'];
    var results = await Promise.all(names.map(function (n) {
      return fetch(href('content/' + n + '.json')).then(function (r) { return r.json(); }).catch(function () { return {}; });
    }));
    var data = {};
    names.forEach(function (n, i) { data[n] = results[i]; });
    return data;
  }

  function setupTheme() {
    var saved = localStorage.getItem('portfolio-theme');
    var theme = saved || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.innerHTML = icon('sun');
      btn.title = theme === 'dark' ? '切换为浅色' : '切换为深色';
      btn.addEventListener('click', function () {
        var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('portfolio-theme', next);
        btn.innerHTML = icon(next === 'dark' ? 'sun' : 'moon');
      });
    }
  }
  function setupNav() {
    var toggle = document.getElementById('menu-toggle');
    var nav = document.getElementById('main-nav');
    if (toggle && nav) toggle.addEventListener('click', function () { nav.classList.toggle('open'); });
    var active = document.body.getAttribute('data-page') || 'home';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === active || (active === 'post' && a.getAttribute('data-nav') === 'blog')) a.classList.add('active');
    });
  }
  function setupLightbox() {
    var box = document.getElementById('lightbox');
    if (!box) return;
    var inner = box.querySelector('.lightbox-inner');
    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (target && target.getAttribute && target.getAttribute('data-zoom') === '1') {
        inner.innerHTML = '';
        var img = document.createElement('img');
        img.src = target.src; img.alt = target.alt || '';
        inner.appendChild(img);
        box.classList.add('open');
      } else if (target === box || target.classList.contains('lightbox-close')) {
        box.classList.remove('open'); inner.innerHTML = '';
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('open')) { box.classList.remove('open'); inner.innerHTML = ''; }
    });
  }
  function setupCopy() {
    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest && ev.target.closest('.copy-btn');
      if (!btn) return;
      var code = btn.parentElement.querySelector('code');
      if (!code) return;
      navigator.clipboard.writeText(code.textContent).then(function () {
        btn.textContent = '已复制'; setTimeout(function () { btn.textContent = '复制'; }, 1500);
      });
    });
  }
  function codeBlock(code, lang) {
    return '<div class="code-wrap"><pre><code class="language-' + E(lang || '') + '">' + E(code) + '</code></pre><button class="copy-btn" type="button">复制</button></div>';
  }

  function renderChrome(data) {
    var site = data.site || {}, profile = data.profile || {};
    document.title = site.title || ((profile.name || '个人主页') + ' · 动态简历');
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && site.description) metaDesc.content = site.description;
    var brand = document.getElementById('brand');
    if (brand) brand.innerHTML = '<span class="brand-mark">' + E((profile.name || 'P').slice(0, 1)) + '</span><span>' + E(profile.name || site.title || '个人主页') + '</span>';
    var nav = document.getElementById('main-nav');
    if (nav) {
      var items = [
        ['home', '首页', href('')],
        ['projects', '项目站', href('') + '#projects'],
        ['blog', '博客', href('blog.html')],
        ['experience', '经历', href('') + '#experience'],
        ['awards', '荣誉', href('') + '#awards'],
        ['contact', '联系', href('') + '#contact']
      ];
      nav.innerHTML = items.map(function (it) {
        return '<a href="' + E(it[2]) + '" data-nav="' + it[0] + '">' + it[1] + '</a>';
      }).join('');
    }
    var footer = document.getElementById('site-footer');
    if (footer) {
      footer.innerHTML = '<div class="container footer-inner"><span>© ' + new Date().getFullYear() + ' ' + E(profile.name || '') + ' · ' + E(site.footerText || '') + '</span>' +
        (site.githubUsername && site.githubUsername !== 'YOUR_USERNAME' ? '<a href="https://github.com/' + E(site.githubUsername) + '" target="_blank" rel="noopener">GitHub · ' + E(site.githubUsername) + '</a>' : '<span>Built with GitHub Pages</span>') + '</div>';
    }
  }

  /* ---------------- HOME ---------------- */
  function projectCard(p) {
    var link = href('projects/' + encodeURIComponent(p.slug) + '/');
    return '<article class="card">' +
      '<a class="card-media" href="' + link + '">' +
        (p.cover ? '<img src="' + E(assetUrl(p.cover)) + '" alt="' + E(p.name) + '" loading="lazy">' : '') +
        (p.category ? '<span class="card-badge">' + E(p.category) + '</span>' : '') +
      '</a>' +
      '<div class="card-body">' +
        '<div class="card-kicker">' + E(p.status || '') + '</div>' +
        '<h3 class="card-title"><a href="' + link + '">' + E(p.name) + '</a>' + (p.subtitle ? ' <span class="muted" style="font-size:13px;font-weight:400">· ' + E(p.subtitle) + '</span>' : '') + '</h3>' +
        '<p class="card-summary">' + E(p.summary || '') + '</p>' +
        '<div class="card-tags">' + tagsHtml(p.tags) + '</div>' +
        '<div class="card-foot"><span class="muted" style="font-size:12px">' + E((p.docs || []).length) + ' 篇文档 · ' + E((p.cases || []).length) + ' 个案例</span>' +
        '<a class="card-link" href="' + link + '">进入专题站 ' + icon('arrow') + '</a></div>' +
      '</div></article>';
  }
  function postCard(post) {
    var link = href('blog/' + encodeURIComponent(post.slug) + '/');
    return '<article class="card">' +
      '<a class="card-media" href="' + link + '">' + (post.cover ? '<img src="' + E(assetUrl(post.cover)) + '" alt="' + E(post.title) + '" loading="lazy">' : '') +
      (post.category ? '<span class="card-badge">' + E(post.category) + '</span>' : '') + '</a>' +
      '<div class="card-body">' +
        '<div class="card-kicker">' + E(fmtDate(post.date)) + '</div>' +
        '<h3 class="card-title"><a href="' + link + '">' + E(post.title) + '</a></h3>' +
        '<p class="card-summary">' + E(post.summary || '') + '</p>' +
        '<div class="card-tags">' + tagsHtml(post.tags) + '</div>' +
        '<div class="card-foot"><span class="muted" style="font-size:12px">' + E(post.category || '') + '</span><a class="card-link" href="' + link + '">阅读全文 ' + icon('arrow') + '</a></div>' +
      '</div></article>';
  }

  function renderHome(data) {
    var p = data.profile || {}, exp = data.experience || {}, projects = data.projects || [], posts = data.posts || [];
    var app = document.getElementById('app');
    var socials = (p.socials || []).map(function (s) {
      return '<a class="social-link" href="' + E(s.url) + '"' + (/^https?:/.test(s.url) ? ' target="_blank" rel="noopener"' : '') + '>' + icon(s.icon) + E(s.label) + '</a>';
    }).join('');
    var stats = (p.stats || []).map(function (s) {
      return '<div class="stat"><div class="stat-value accent-text">' + E(s.value) + '</div><div class="stat-label">' + E(s.label) + '</div></div>';
    }).join('');
    var skills = (p.skills || []).map(function (g) {
      return '<div class="skill-group"><h3>' + E(g.group) + '</h3><div class="skill-tags">' + tagsHtml(g.items) + '</div></div>';
    }).join('');
    var timeline = (exp.timeline || []).map(function (t) {
      return '<div class="timeline-item"><div class="tl-card"><div class="tl-head">' +
        (t.logo ? '<img class="tl-logo" src="' + E(assetUrl(t.logo)) + '" alt="">' : '') +
        '<div class="tl-main"><h3 class="tl-role">' + E(t.role) + '</h3>' +
        '<div class="tl-company">' + E(t.company) + '</div>' +
        '<div class="tl-meta"><span>' + E(t.period) + '</span>' + (t.location ? '<span>' + E(t.location) + '</span>' : '') + '</div></div></div>' +
        (t.summary ? '<p class="tl-summary">' + E(t.summary) + '</p>' : '') +
        ((t.highlights || []).length ? '<ul class="tl-list">' + t.highlights.map(function (h) { return '<li>' + E(h) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="card-tags" style="margin:14px 0 0">' + tagsHtml(t.tags) + '</div></div></div>';
    }).join('');
    var awards = (exp.awards || []).map(function (a) {
      return '<div class="award-card">' + (a.certificate ? '<img class="award-img" src="' + E(assetUrl(a.certificate)) + '" alt="">' : '') +
        '<div><span class="award-year">' + E(a.year) + ' · ' + E(a.level || '') + '</span>' +
        '<h3 class="award-title">' + E(a.title) + '</h3><div class="award-meta">' + E(a.issuer) + '</div>' +
        (a.description ? '<p class="award-desc">' + E(a.description) + '</p>' : '') + '</div></div>';
    }).join('');
    var cats = ['全部'].concat(Array.from(new Set(projects.map(function (x) { return x.category; }).filter(Boolean))));
    var filter = '<div class="filter-bar" id="project-filter">' + cats.map(function (c, i) {
      return '<button class="filter-btn' + (i === 0 ? ' active' : '') + '" data-cat="' + E(c) + '">' + E(c) + '</button>';
    }).join('') + '<input class="search-input" id="project-search" type="search" placeholder="搜索项目名称、标签..."></div>';

    app.innerHTML =
      '<section class="hero"><div class="container">' +
        '<div class="hero-grid"><div>' +
          (p.availability ? '<div class="hero-badge"><span class="status-dot"></span>' + E(p.availability) + '</div>' : '') +
          '<h1 class="hero-name">你好，我是 <span class="accent-text">' + E(p.name || '你的名字') + '</span></h1>' +
          (p.enName ? '<div class="hero-en">' + E(p.enName) + '</div>' : '') +
          '<div class="hero-role">' + E(p.title || '') + '</div>' +
          '<p class="hero-tagline">' + E(p.tagline || '') + '</p>' +
          '<div class="hero-bio">' + window.MD.render(p.bio || '', assetUrl) + '</div>' +
          '<div class="hero-cta">' +
            '<a class="btn btn-primary" href="#projects">浏览项目专题站 ' + icon('arrow') + '</a>' +
            (p.resume && p.resume.url ? '<a class="btn btn-ghost" href="' + E(assetUrl(p.resume.url)) + '" target="_blank" rel="noopener">' + E(p.resume.label || '下载简历') + '</a>' : '<a class="btn btn-ghost" href="#contact">联系我</a>') +
          '</div><div class="socials">' + socials + '</div>' +
        '</div><div class="hero-visual">' +
          '<div class="avatar-frame">' + (p.avatar ? '<img src="' + E(assetUrl(p.avatar)) + '" alt="' + E(p.name) + '">' : '') + '</div>' +
          (p.location ? '<div class="float-card top"><strong>' + E(p.location) + '</strong><span>常驻地点</span></div>' : '') +
          '<div class="float-card bottom"><strong>' + E(projects.length) + ' 个项目专题站</strong><span>持续更新中</span></div>' +
        '</div></div>' +
        (stats ? '<div class="stats-grid">' + stats + '</div>' : '') +
      '</div></section>' +

      '<section class="section" id="about"><div class="container"><div class="section-head"><div>' +
        '<div class="eyebrow">About</div><h2 class="section-title">关于我 &amp; 技术栈</h2>' +
        '<p class="section-desc">用工程方法解决真实问题，也保持对产品体验的敏感。</p></div></div>' +
        '<div class="about-grid"><div class="prose">' + window.MD.render(p.bio || '', assetUrl) + '</div><div>' + skills + '</div></div>' +
      '</div></section>' +

      '<section class="section" id="projects"><div class="container"><div class="section-head"><div>' +
        '<div class="eyebrow">Projects</div><h2 class="section-title">项目站</h2>' +
        '<p class="section-desc">像开源项目官网一样，每个项目都有独立专题站：介绍、使用方式、配套文档与使用案例。</p>' +
        '</div><a class="btn btn-ghost btn-sm" href="' + href('blog.html') + '">查看全部博客</a></div>' +
        filter + '<div class="card-grid" id="project-grid">' + projects.map(projectCard).join('') + '</div>' +
        '<div class="empty" id="project-empty" style="display:none">没有匹配的项目</div>' +
      '</div></section>' +

      '<section class="section" id="experience"><div class="container"><div class="section-head"><div>' +
        '<div class="eyebrow">Experience</div><h2 class="section-title">经历时间线</h2>' +
        '<p class="section-desc">工作与教育经历，以及每一段里真正做成的事。</p></div></div>' +
        '<div class="timeline">' + timeline + '</div></div></section>' +

      '<section class="section" id="awards"><div class="container"><div class="section-head"><div>' +
        '<div class="eyebrow">Honors &amp; Awards</div><h2 class="section-title">荣誉与奖项</h2></div></div>' +
        (awards ? '<div class="award-grid">' + awards + '</div>' : '<div class="empty">暂未填写荣誉奖项，可在本地编辑工具中补充</div>') + '</div></section>' +

      '<section class="section" id="blog"><div class="container"><div class="section-head"><div>' +
        '<div class="eyebrow">Writing</div><h2 class="section-title">最新博客</h2>' +
        '<p class="section-desc">记录技术实践、产品思考与踩过的坑。</p></div>' +
        '<a class="btn btn-ghost btn-sm" href="' + href('blog.html') + '">全部文章 ' + icon('arrow') + '</a></div>' +
        '<div class="card-grid">' + posts.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 3).map(postCard).join('') + '</div>' +
      '</div></section>' +

      '<section class="section" id="contact"><div class="container"><div class="section-head"><div>' +
        '<div class="eyebrow">Contact</div><h2 class="section-title">联系方式</h2></div></div>' +
        '<div class="contact-box"' + (p.contact && p.contact.qrcode ? '' : ' style="grid-template-columns:1fr"') + '><div><h3 style="margin:0 0 8px;font-size:22px">聊聊下一步合作</h3>' +
        '<p class="muted" style="margin:0">' + E((p.contact && p.contact.note) || '') + '</p>' +
        '<div class="hero-cta" style="margin:20px 0 0">' +
          (p.contact && p.contact.email ? '<a class="btn btn-primary" href="mailto:' + E(p.contact.email) + '">发送邮件 ' + icon('mail') + '</a>' : '') +
          (p.contact && p.contact.github ? '<a class="btn btn-ghost" href="' + E(p.contact.github) + '" target="_blank" rel="noopener">GitHub</a>' : '') +
        '</div><div class="contact-info">' +
          [['邮箱', p.contact && p.contact.email], ['微信', p.contact && p.contact.wechat], ['电话', p.contact && p.contact.phone], ['所在地', p.contact && p.contact.location]]
            .filter(function (x) { return x[1]; })
            .map(function (x) { return '<div class="contact-item"><small>' + E(x[0]) + '</small><strong>' + E(x[1]) + '</strong></div>'; }).join('') +
        '</div></div>' +
        (p.contact && p.contact.qrcode ? '<div class="contact-qr"><img src="' + E(assetUrl(p.contact.qrcode)) + '" alt="联系二维码" data-zoom="1"><p>扫码添加微信 / 查看联系方式</p></div>' : '') +
        '</div></div>' +
      '</div></section>';

    // Project filtering
    var catBtns = document.querySelectorAll('#project-filter .filter-btn');
    var search = document.getElementById('project-search');
    function applyFilter() {
      var active = document.querySelector('#project-filter .filter-btn.active');
      var cat = active ? active.dataset.cat : '全部';
      var q = (search ? search.value : '').trim().toLowerCase();
      var shown = 0;
      document.querySelectorAll('#project-grid .card').forEach(function (card, idx) {
        var proj = projects[idx];
        var okCat = cat === '全部' || proj.category === cat;
        var hay = [proj.name, proj.subtitle, proj.summary, (proj.tags || []).join(' ')].join(' ').toLowerCase();
        var okQ = !q || hay.includes(q);
        card.style.display = okCat && okQ ? '' : 'none';
        if (okCat && okQ) shown++;
      });
      document.getElementById('project-empty').style.display = shown ? 'none' : '';
    }
    catBtns.forEach(function (b) { b.addEventListener('click', function () {
      catBtns.forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active'); applyFilter();
    }); });
    if (search) search.addEventListener('input', applyFilter);
  }

  /* ---------------- BLOG LIST ---------------- */
  function renderBlogList(data) {
    var posts = (data.posts || []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var cats = ['全部'].concat(Array.from(new Set(posts.map(function (p) { return p.category; }).filter(Boolean))));
    document.getElementById('app').innerHTML =
      '<section class="section" style="padding-top:56px"><div class="container">' +
      '<div class="eyebrow">Blog</div><h1 class="section-title" style="font-size:40px">技术博客</h1>' +
      '<p class="section-desc">共 ' + posts.length + ' 篇文章 · 持续记录工程实践与独立开发</p>' +
      '<div class="filter-bar" id="blog-filter" style="margin-top:32px">' +
      cats.map(function (c, i) { return '<button class="filter-btn' + (i ? '' : ' active') + '" data-cat="' + E(c) + '">' + E(c) + '</button>'; }).join('') +
      '<input class="search-input" id="blog-search" type="search" placeholder="搜索标题、标签..."></div>' +
      '<div class="card-grid" id="blog-grid">' + posts.map(postCard).join('') + '</div>' +
      '<div class="empty" id="blog-empty" style="display:none">没有匹配的文章</div></div></section>';
    var btns = document.querySelectorAll('#blog-filter .filter-btn'), search = document.getElementById('blog-search');
    function apply() {
      var a = document.querySelector('#blog-filter .filter-btn.active'), cat = a ? a.dataset.cat : '全部';
      var q = (search ? search.value : '').trim().toLowerCase(), shown = 0;
      document.querySelectorAll('#blog-grid .card').forEach(function (c, i) {
        var post = posts[i];
        var ok = (cat === '全部' || post.category === cat) && (!q || [post.title, post.summary, (post.tags || []).join(' ')].join(' ').toLowerCase().includes(q));
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
      });
      document.getElementById('blog-empty').style.display = shown ? 'none' : '';
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { btns.forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active'); apply(); }); });
    if (search) search.addEventListener('input', apply);
  }

  /* ---------------- BLOG POST ---------------- */
  function renderPost(data, post) {
    var link = href('blog/' + encodeURIComponent(post.slug) + '/');
    document.getElementById('app').innerHTML =
      '<section class="topic-hero"><div class="container"><div class="breadcrumb">' +
      '<a href="' + href('') + '">首页</a><span>/</span><a href="' + href('blog.html') + '">博客</a><span>/</span><span>' + E(post.category || '文章') + '</span></div>' +
      '<div class="eyebrow">' + E(post.category || 'Article') + '</div>' +
      '<h1 class="section-title" style="font-size:clamp(30px,4vw,44px)">' + E(post.title) + '</h1>' +
      (post.summary ? '<p class="section-desc" style="font-size:16px">' + E(post.summary) + '</p>' : '') +
      '<div class="post-meta"><span>' + E(fmtDate(post.date)) + '</span>' + tagsHtml(post.tags, 'tag-accent') + '</div>' +
      '</div></section>' +
      '<article class="container post-article">' +
        (post.cover ? '<div class="post-cover">' + mediaHtml(post.cover, post.title) + '</div>' : '') +
        '<div class="prose">' + window.MD.render(post.content || '', assetUrl) + '</div>' +
        '<div style="margin-top:48px;padding-top:24px;border-top:1px solid var(--border);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px">' +
          '<a class="btn btn-ghost btn-sm" href="' + href('blog.html') + '">← 返回博客列表</a>' +
          '<span class="muted" style="font-size:13px;align-self:center">' + E((data.site && data.site.footerText) || '') + '</span>' +
        '</div>' +
      '</article>';
  }

  /* ---------------- PROJECT TOPIC SITE ---------------- */
  function renderTopic(data, proj) {
    var links = proj.links || {};
    var linkBtns = [];
    if (links.github) linkBtns.push('<a class="btn btn-primary" href="' + E(links.github) + '" target="_blank" rel="noopener">' + icon('github') + ' GitHub 仓库</a>');
    if (links.demo) linkBtns.push('<a class="btn btn-ghost" href="' + E(links.demo) + '" target="_blank" rel="noopener">在线演示 ' + icon('arrow') + '</a>');
    if (links.docs) linkBtns.push('<a class="btn btn-ghost" href="' + E(links.docs) + '">查看文档</a>');

    var tocItems = [
      ['intro', '基本介绍'], ['usage', '使用方式'], ['docs', '配套文档'],
      ['cases', '使用案例']
    ];
    if ((proj.media || []).length) tocItems.push(['gallery', '图片与视频']);
    if ((proj.faq || []).length) tocItems.push(['faq', '常见问题']);
    var toc = '<aside class="toc"><div class="toc-title">本页目录</div>' +
      tocItems.map(function (t) { return '<a href="#' + t[0] + '">' + t[1] + '</a>'; }).join('') +
      '<div style="margin-top:24px"><a class="btn btn-ghost btn-sm" style="width:100%" href="' + href('') + '">← 返回个人主页</a></div></aside>';

    var usageSteps = ((proj.usage && proj.usage.steps) || []).map(function (s) {
      return '<div class="step"><h3>' + E(s.title) + '</h3>' + (s.code ? codeBlock(s.code, 'bash') : '') +
        (s.note ? '<p class="step-note">' + E(s.note) + '</p>' : '') + '</div>';
    }).join('');
    var docs = (proj.docs || []).map(function (d, i) {
      return '<details class="doc-item"' + (i === 0 ? ' open' : '') + '><summary>' +
        '<span>' + E(d.title) + (d.summary ? ' <small class="muted" style="font-weight:400"> · ' + E(d.summary) + '</small>' : '') + '</span>' +
        (d.url ? '<a class="btn btn-sm btn-ghost" href="' + E(d.url) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">打开附件</a>' : '') +
        '</summary><div class="doc-body prose">' + window.MD.render(d.content || '', assetUrl) + '</div></details>';
    }).join('');
    var cases = (proj.cases || []).map(function (c) {
      var media = c.video ? mediaHtml(c.video, c.title) : mediaHtml(c.image, c.title);
      return '<div class="case-card">' + (media ? '<div class="case-media">' + media + '</div>' : '') +
        '<div class="case-body"><h3>' + E(c.title) + '</h3><p>' + E(c.description || '') + '</p>' +
        (c.url ? '<a class="card-link" style="margin-top:10px" href="' + E(c.url) + '" target="_blank" rel="noopener">查看案例 ' + icon('arrow') + '</a>' : '') +
        '</div></div>';
    }).join('');
    var gallery = (proj.media || []).map(function (m) {
      return '<figure class="gallery-item">' + mediaHtml(m.url, m.caption) + '</figure>';
    }).join('');
    var faq = (proj.faq || []).map(function (f) {
      return '<div class="faq-item"><h3>' + E(f.q) + '</h3><p>' + E(f.a) + '</p></div>';
    }).join('');

    document.getElementById('app').innerHTML =
      '<section class="topic-hero"><div class="container"><div class="breadcrumb">' +
        '<a href="' + href('') + '">首页</a><span>/</span><a href="' + href('') + '#projects">项目站</a><span>/</span><span>' + E(proj.name) + '</span></div>' +
        '<div class="topic-head"><div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' + tagsHtml([proj.category, proj.status].filter(Boolean), 'tag-accent') + '</div>' +
          '<h1 class="topic-title">' + E(proj.name) + '</h1>' +
          (proj.subtitle ? '<p class="topic-subtitle">' + E(proj.subtitle) + '</p>' : '') +
          '<p class="topic-summary">' + E(proj.summary || '') + '</p>' +
          '<div class="card-tags">' + tagsHtml(proj.tags) + '</div>' +
          '<div class="topic-actions">' + (linkBtns.join('') || '<a class="btn btn-primary" href="' + href('') + '#contact">联系作者</a>') + '</div>' +
        '</div><div class="topic-cover">' + (proj.cover ? mediaHtml(proj.cover, proj.name) : '') + '</div></div>' +
      '</div></section>' +
      '<div class="container topic-layout">' + toc + '<main>' +
        '<section class="topic-section" id="intro"><h2><span class="num">01</span> 基本介绍</h2>' +
          ((proj.highlights || []).length ? '<div class="feature-grid">' + proj.highlights.map(function (h) { return '<div class="feature-item">' + E(h) + '</div>'; }).join('') + '</div>' : '') +
          '<div class="prose" style="margin-top:' + ((proj.highlights || []).length ? '24' : '0') + 'px">' + window.MD.render(proj.intro || proj.summary || '', assetUrl) + '</div>' +
          ((proj.architecture || []).length ? '<h3 style="margin:30px 0 14px;font-size:17px">架构设计</h3><div class="arch-grid">' +
            proj.architecture.map(function (a) { return '<div class="arch-card"><h3>' + E(a.title) + '</h3><p>' + E(a.description) + '</p></div>'; }).join('') + '</div>' : '') +
        '</section>' +
        '<section class="topic-section" id="usage"><h2><span class="num">02</span> 使用方式</h2>' +
          ((proj.usage && proj.usage.requirements || []).length ? '<div style="margin-bottom:18px"><strong style="font-size:14px">环境要求</strong><div class="req-list" style="margin-top:10px">' +
            proj.usage.requirements.map(function (r) { return '<span class="tag">' + E(r) + '</span>'; }).join('') + '</div></div>' : '') +
          usageSteps +
          (proj.usage && proj.usage.example ? '<h3 style="margin:26px 0 10px;font-size:15px">完整示例</h3>' + codeBlock(proj.usage.example, 'ts') : '') +
        '</section>' +
        '<section class="topic-section" id="docs"><h2><span class="num">03</span> 配套文档</h2>' +
          (docs || '<div class="empty">暂未添加文档</div>') + '</section>' +
        '<section class="topic-section" id="cases"><h2><span class="num">04</span> 使用案例</h2>' +
          (cases ? '<div class="case-grid">' + cases + '</div>' : '<div class="empty">暂未添加使用案例</div>') + '</section>' +
        (gallery ? '<section class="topic-section" id="gallery"><h2><span class="num">05</span> 图片与视频</h2><div class="media-gallery">' + gallery + '</div></section>' : '') +
        (faq ? '<section class="topic-section" id="faq"><h2><span class="num">' + (gallery ? '06' : '05') + '</span> 常见问题</h2>' + faq + '</section>' : '') +
      '</main></div>';
  }

  /* ---------------- BOOT ---------------- */
  async function boot() {
    setupTheme(); setupNav(); setupLightbox(); setupCopy();
    var data = await loadData();
    renderChrome(data);
    var page = document.body.getAttribute('data-page') || 'home';
    if (page === 'topic' && data.project) renderTopic(data, data.project);
    else if (page === 'post' && data.post) renderPost(data, data.post);
    else if (page === 'blog') renderBlogList(data);
    else renderHome(data);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
