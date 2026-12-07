/* ===========================================================
   Old-Town 旧厂街 · 全站通用脚本
   功能：悬浮全站导航、返回顶部、年份自动填充、
        图片懒加载、外链安全属性
   依赖：font-awesome（页面已引入，缺失时仅图标不显示）
   =========================================================== */
(function () {
  'use strict';

  var NAV = [
    { group: '总览', items: [
      { t: '首页', h: 'index.html', i: 'fa-house' },
      { t: '帮助文档', h: 'wiki.html', i: 'fa-book-open' },
      { t: '服务器规则', h: 'GOV.html#rules', i: 'fa-gavel' },
      { t: '更新日志', h: 'logs.html', i: 'fa-terminal' },
      { t: '车牌生成器', h: 'chepai.html', i: 'fa-car-side' },
      { t: '隐私与数据', h: 'privacy.html', i: 'fa-shield-halved' }
    ]},
    { group: '三大厅', items: [
      { t: '警察总部', h: 'Police.html', i: 'fa-shield-halved' },
      { t: '健康医疗厅', h: 'ambulance.html', i: 'fa-truck-medical' },
      { t: '市政厅', h: 'GOV.html', i: 'fa-building-columns' }
    ]},
    { group: '社区', items: [
      { t: 'KOOK', h: 'https://kook.vip/amzfEe', i: 'fa-comments', ext: true },
      { t: '抖音', h: 'https://v.douyin.com/qewzumiDaco/', i: 'fa-music', ext: true },
      { t: 'Bilibili', h: 'https://space.bilibili.com/2058616427', i: 'fa-tv', ext: true },
      { t: 'QQ 群', h: 'https://qm.qq.com/q/9EFKFmmZOM', i: 'fa-user-group', ext: true }
    ]}
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function currentPage() {
    var p = location.pathname.split('/').pop() || 'index.html';
    return p.toLowerCase();
  }

  function build() {
    var page = currentPage();

    // 1. 悬浮按钮
    var fab = el('button', 'ot-fab', '<i class="fas fa-compass"></i><span class="ot-fab-dot"></span>');
    fab.type = 'button';
    fab.setAttribute('aria-label', '打开全站导航');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'ot-panel');

    // 2. 返回顶部
    var top = el('button', 'ot-top', '<i class="fas fa-arrow-up"></i>');
    top.type = 'button';
    top.setAttribute('aria-label', '返回顶部');

    // 3. 遮罩
    var mask = el('div', 'ot-mask');

    // 4. 面板
    var panel = el('div', 'ot-panel');
    panel.id = 'ot-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '全站导航');

    var head = el('div', 'ot-panel-head',
      '<strong>旧厂街 <span>·</span> 全站导航</strong>');
    var close = el('button', 'ot-panel-close', '&times;');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭导航');
    head.appendChild(close);
    panel.appendChild(head);

    NAV.forEach(function (sec) {
      panel.appendChild(el('div', 'ot-group-title', sec.group));
      var grid = el('div', 'ot-links');
      sec.items.forEach(function (it) {
        var a = el('a');
        a.href = it.h;
        a.innerHTML = '<i class="' + (it.i.indexOf('fa-brands') === 0 ? it.i : 'fas ' + it.i) +
          '" aria-hidden="true"></i><span>' + it.t + '</span>';
        if (it.ext || /^https?:/i.test(it.h)) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        var file = it.h.split('#')[0].toLowerCase();
        if (file && file === page) a.classList.add('is-current');
        grid.appendChild(a);
      });
      panel.appendChild(grid);
    });

    var foot = el('div', 'ot-panel-foot',
      '<span>© <span data-ot-year>2026</span> Old-Town 运营团队</span>' +
      '<span>仅列公开页面</span>');
    panel.appendChild(foot);

    document.body.appendChild(mask);
    document.body.appendChild(panel);
    document.body.appendChild(top);
    document.body.appendChild(fab);

    // --- 交互 ---
    var lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      panel.classList.add('is-open');
      mask.classList.add('is-open');
      fab.classList.add('is-open');
      fab.setAttribute('aria-expanded', 'true');
      document.documentElement.style.overflow = 'hidden';
      var first = panel.querySelector('a,button');
      if (first) first.focus();
    }

    function shut() {
      panel.classList.remove('is-open');
      mask.classList.remove('is-open');
      fab.classList.remove('is-open');
      fab.setAttribute('aria-expanded', 'false');
      document.documentElement.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    fab.addEventListener('click', function () {
      panel.classList.contains('is-open') ? shut() : open();
    });
    close.addEventListener('click', shut);
    mask.addEventListener('click', shut);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) shut();
    });

    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var onScroll = function () {
      if (window.scrollY > 480) top.classList.add('is-show');
      else top.classList.remove('is-show');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 年份自动填充（兼容页面里已有的 id）
  function fillYear() {
    var y = new Date().getFullYear();
    ['current-year', 'copyright-year', 'year'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n && !n.textContent.trim()) n.textContent = y;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ot-year]'), function (n) {
      n.textContent = y;
    });
  }

  // 图片懒加载
  function lazyImages() {
    Array.prototype.forEach.call(document.images, function (img) {
      if (img.closest('.ot-panel')) return;
      if (!img.hasAttribute('loading') && !img.hasAttribute('data-no-lazy')) {
        img.setAttribute('loading', 'lazy');
        img.setAttribute('decoding', 'async');
      }
    });
  }

  // 外链补 noopener
  function fixExternal() {
    Array.prototype.forEach.call(document.querySelectorAll('a[target="_blank"]'), function (a) {
      var rel = (a.getAttribute('rel') || '').toLowerCase();
      if (rel.indexOf('noopener') === -1) {
        a.setAttribute('rel', (rel ? rel + ' ' : '') + 'noopener noreferrer');
      }
    });
  }

  function init() {
    if (!document.querySelector('.ot-fab')) build();
    fillYear();
    lazyImages();
    fixExternal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();