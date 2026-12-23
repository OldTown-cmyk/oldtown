// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
  // 新增：设置版权栏实时年份
  const copyrightYear = document.getElementById('copyright-year');
  if (copyrightYear) {
    copyrightYear.textContent = new Date().getFullYear();
  }

  const docsNav = document.getElementById('docs-nav');
  const docsContent = document.getElementById('docs-content');
  const contentPlaceholder = document.querySelector('.content-placeholder');
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');

  /* ---------- 移动端布局：目录抽屉 / 目录条 ---------- */
  const headerEl = document.querySelector('.header');
  const sidebarEl = document.getElementById('docs-sidebar');
  const navMask = document.getElementById('nav-mask');
  const navToggle = document.getElementById('nav-toggle');
  const sidebarClose = document.getElementById('sidebar-close');
  const barEl = document.getElementById('wiki-bar');
  const barTitle = document.getElementById('wiki-bar-title');
  const contentEl = document.getElementById('main-content');
  const mqMobile = window.matchMedia('(max-width: 992px)');

  // 顶部栏高度写进 CSS 变量，目录条/正文定位都用它
  function syncHeaderHeight() {
    const h = headerEl ? headerEl.offsetHeight : 64;
    document.documentElement.style.setProperty('--header-h', h + 'px');
  }

  function openDrawer() {
    if (!sidebarEl || !mqMobile.matches) return;
    sidebarEl.classList.add('is-open');
    if (navMask) navMask.classList.add('is-open');
    document.body.classList.add('wiki-lock');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'true');
    // 打开时定位到当前阅读的章节
    const cur = sidebarEl.querySelector('.sub-nav-item > a.active') ||
                sidebarEl.querySelector('.nav-item > a.active');
    if (cur) {
      const top = cur.getBoundingClientRect().top - sidebarEl.getBoundingClientRect().top + sidebarEl.scrollTop;
      sidebarEl.scrollTop = Math.max(top - 90, 0);
    }
  }

  function closeDrawer() {
    if (!sidebarEl) return;
    sidebarEl.classList.remove('is-open');
    if (navMask) navMask.classList.remove('is-open');
    document.body.classList.remove('wiki-lock');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }

  function toggleDrawer() {
    if (!sidebarEl) return;
    sidebarEl.classList.contains('is-open') ? closeDrawer() : openDrawer();
  }

  // 手机端选中文档后，收起抽屉并滚到正文开头
  function focusContent(smooth) {
    if (!mqMobile.matches || !contentEl) return;
    const offset = (headerEl ? headerEl.offsetHeight : 0) + (barEl ? barEl.offsetHeight : 0) + 10;
    const top = Math.max(Math.round(contentEl.getBoundingClientRect().top + window.pageYOffset - offset), 0);
    const start = window.pageYOffset;
    if (Math.abs(top - start) < 2) return;
    if (smooth) {
      try {
        window.scrollTo({ top: top, behavior: 'smooth' });
      } catch (e) {
        window.scrollTo(0, top);
      }
      // 少数环境会忽略 options 形式，兜底直接定位
      setTimeout(function () {
        if (Math.abs(window.pageYOffset - start) < 2) window.scrollTo(0, top);
      }, 240);
    } else {
      window.scrollTo(0, top);
    }
  }

  // 表格套一层滚动容器，手机可横向滑动
  function wrapTables() {
    docsContent.querySelectorAll('table').forEach(function (t) {
      if (t.parentElement && t.parentElement.classList.contains('table-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      t.parentNode.insertBefore(wrap, t);
      wrap.appendChild(t);
    });
  }

  // 手机端目录条显示当前文档名
  function updateBarTitle(mainIndex, subIndex) {
    if (!barTitle) return;
    const main = docs[mainIndex];
    const sub = main && main.subItems[subIndex];
    barTitle.textContent = sub ? main.title + ' · ' + sub.title : '选择需要查看的文档';
  }

  // 1. 渲染文档导航菜单
  function renderNav() {
    let navHtml = '';
    docs.forEach((mainItem, mainIndex) => {
      // 主菜单
      navHtml += `
        <li class="nav-item">
          <a href="javascript:;" data-main-index="${mainIndex}">${mainItem.title}<span class="nav-chev" aria-hidden="true"><i class="fas fa-chevron-down"></i></span></a>
          <ul class="sub-nav">
      `;
      // 子菜单
      mainItem.subItems.forEach((subItem, subIndex) => {
        navHtml += `
          <li class="sub-nav-item">
            <a href="javascript:;" data-main-index="${mainIndex}" data-sub-index="${subIndex}">${subItem.title}</a>
          </li>
        `;
      });
      navHtml += `
          </ul>
        </li>
      `;
    });
    docsNav.innerHTML = navHtml;

    // 绑定菜单点击事件
    bindNavEvents();
  }

  // 2. 绑定导航菜单点击事件
  function bindNavEvents() {
    // 主菜单点击（手机端折叠/展开子菜单）
    const mainNavItems = document.querySelectorAll('.nav-item > a');
    mainNavItems.forEach(item => {
      item.addEventListener('click', function() {
        // 移除其他主菜单的active状态
        mainNavItems.forEach(i => i.classList.remove('active'));
        // 添加当前主菜单active状态
        this.classList.add('active');

        const subNav = this.nextElementSibling;
        if (!subNav) return;

        if (mqMobile.matches) {
          // 手机端：手风琴式，一次只展开一个分组
          const willOpen = subNav.classList.contains('is-collapsed');
          document.querySelectorAll('.nav-item > .sub-nav').forEach(function (u) {
            if (u !== subNav) u.classList.add('is-collapsed');
          });
          subNav.classList.toggle('is-collapsed', !willOpen);
          this.parentElement.classList.toggle('is-open', willOpen);
        } else {
          subNav.style.display = 'block';
        }
      });
    });

    // 子菜单点击（展示对应内容）
    const subNavItems = document.querySelectorAll('.sub-nav-item > a');
    subNavItems.forEach(item => {
      item.addEventListener('click', function() {
        // 移除其他子菜单的active状态
        subNavItems.forEach(i => i.classList.remove('active'));
        // 添加当前子菜单active状态
        this.classList.add('active');
        
        // 获取选中的文档索引
        const mainIndex = this.dataset.mainIndex;
        const subIndex = this.dataset.subIndex;
        // 展示文档内容
        showDocContent(mainIndex, subIndex);
      });
    });

    // 默认展开第一个主菜单
    if (mainNavItems.length > 0) {
      mainNavItems[0].click();
    }

    // 手机端：只展开当前所在的章节，其余收起
    syncMobileAccordion();
  }

  // 手机端手风琴状态：只展开当前章节
  function syncMobileAccordion() {
    if (!mqMobile.matches) return;
    document.querySelectorAll('.nav-item > .sub-nav').forEach(function (u) {
      u.classList.add('is-collapsed');
    });
    document.querySelectorAll('.nav-item').forEach(function (li) {
      li.classList.remove('is-open');
    });
    const activeMain = document.querySelector('.nav-item > a.active');
    if (activeMain && activeMain.nextElementSibling) {
      activeMain.nextElementSibling.classList.remove('is-collapsed');
      activeMain.parentElement.classList.add('is-open');
    }
  }

  // 3. 展示文档内容
  function showDocContent(mainIndex, subIndex, opts) {
    opts = opts || {};
    // 隐藏占位符，显示内容区
    contentPlaceholder.style.display = 'none';
    docsContent.style.display = 'block';
    
    // 获取对应文档内容
    const docContent = docs[mainIndex].subItems[subIndex].content;
    // 渲染内容
    docsContent.innerHTML = docContent;
    // 表格加横向滚动容器 + 同步手机目录条标题
    wrapTables();
    updateBarTitle(mainIndex, subIndex);

    // 保存浏览进度到本地存储，刷新后可恢复
    saveProgress(mainIndex, subIndex);

    // 手机端：收起目录抽屉并回到正文
    if (mqMobile.matches) {
      closeDrawer();
      if (!opts.silent) focusContent(!opts.instant);
    }
  }

  // 3.1 保存浏览进度
  function saveProgress(mainIndex, subIndex) {
    try {
      localStorage.setItem('ot-wiki-progress', JSON.stringify({
        main: parseInt(mainIndex),
        sub: parseInt(subIndex)
      }));
    } catch (e) { /* 忽略存储异常 */ }
  }

  // 3.2 恢复上次浏览进度
  function restoreProgress() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem('ot-wiki-progress'));
    } catch (e) { return; }
    if (!saved) return;
    const main = parseInt(saved.main);
    const sub = parseInt(saved.sub);
    if (isNaN(main) || isNaN(sub)) return;
    // 校验索引是否有效
    if (!docs[main] || !docs[main].subItems[sub]) return;
    // 展示对应内容
    showDocContent(main, sub, { silent: true });
    // 高亮对应导航项
    const target = document.querySelector('.sub-nav-item > a[data-main-index="' + main + '"][data-sub-index="' + sub + '"]');
    if (target) {
      // 移除所有高亮
      document.querySelectorAll('.sub-nav-item > a').forEach(i => i.classList.remove('active'));
      document.querySelectorAll('.nav-item > a').forEach(i => i.classList.remove('active'));
      target.classList.add('active');
      // 高亮所属主菜单
      const parent = target.closest('.nav-item');
      if (parent) {
        const mainLink = parent.querySelector(':scope > a');
        if (mainLink) mainLink.classList.add('active');
      }
      // 手机端手风琴跟随当前章节
      syncMobileAccordion();
    }
  }

  // 4. 搜索功能实现
  function searchDocs(keyword) {
    if (!keyword.trim()) {
      // 关键词为空，重置导航和内容
      renderNav();
      contentPlaceholder.style.display = 'block';
      docsContent.style.display = 'none';
      return;
    }

    // 清空原有导航
    docsNav.innerHTML = '';
    let searchResults = [];

    // 遍历文档数据，匹配关键词（标题+内容）
    docs.forEach((mainItem, mainIndex) => {
      mainItem.subItems.forEach((subItem, subIndex) => {
        // 匹配标题或内容
        const titleMatch = subItem.title.toLowerCase().includes(keyword.toLowerCase());
        const contentMatch = subItem.content.toLowerCase().includes(keyword.toLowerCase());
        
        if (titleMatch || contentMatch) {
          searchResults.push({
            mainIndex,
            subIndex,
            mainTitle: mainItem.title,
            subTitle: subItem.title,
            content: subItem.content
          });
        }
      });
    });

    // 渲染搜索结果导航
    if (searchResults.length === 0) {
      docsNav.innerHTML = '<li class="nav-item"><a href="javascript:;">暂无匹配结果</a></li>';
      contentPlaceholder.style.display = 'block';
      contentPlaceholder.innerHTML = `<h2>未找到包含"${keyword}"的文档内容</h2>`;
      docsContent.style.display = 'none';
      return;
    }

    let resultNavHtml = '';
    searchResults.forEach((result, index) => {
      resultNavHtml += `
        <li class="nav-item">
          <a href="javascript:;" data-main-index="${result.mainIndex}" data-sub-index="${result.subIndex}">
            ${result.mainTitle} - ${highlightKeyword(result.subTitle, keyword)}
          </a>
        </li>
      `;
    });
    docsNav.innerHTML = resultNavHtml;

    // 绑定搜索结果点击事件
    const resultItems = document.querySelectorAll('.docs-nav > .nav-item > a');
    resultItems.forEach(item => {
      item.addEventListener('click', function() {
        const mainIndex = this.dataset.mainIndex;
        const subIndex = this.dataset.subIndex;
        // 高亮展示搜索结果
        const content = highlightKeyword(docs[mainIndex].subItems[subIndex].content, keyword);
        contentPlaceholder.style.display = 'none';
        docsContent.style.display = 'block';
        docsContent.innerHTML = content;
        wrapTables();
        updateBarTitle(mainIndex, subIndex);
        // 手机端：收起抽屉，直接看结果
        if (mqMobile.matches) {
          closeDrawer();
          focusContent(true);
        }
      });
    });

    // 桌面端默认展示第一个搜索结果；手机端先把结果列表给用户看
    if (resultItems.length > 0 && !mqMobile.matches) {
      resultItems[0].click();
    }
    if (mqMobile.matches) {
      openDrawer();
    }
  }

  // 辅助函数：高亮关键词
  function highlightKeyword(text, keyword) {
    if (!keyword.trim()) return text;
    const reg = new RegExp(`(${keyword})`, 'gi');
    return text.replace(reg, '<span class="highlight">$1</span>');
  }

  // 绑定搜索事件
  searchBtn.addEventListener('click', function() {
    searchDocs(searchInput.value);
  });

  searchInput.addEventListener('keyup', function(e) {
    if (e.key === 'Enter') {
      searchDocs(this.value);
    }
  });

  // 初始化渲染导航
  syncHeaderHeight();
  renderNav();

  // 恢复上次浏览进度（如有）
  restoreProgress();

  /* ---------- 抽屉交互与视口适配 ---------- */
  if (navToggle) navToggle.addEventListener('click', toggleDrawer);
  if (sidebarClose) sidebarClose.addEventListener('click', closeDrawer);
  if (navMask) navMask.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sidebarEl && sidebarEl.classList.contains('is-open')) {
      closeDrawer();
    }
  });

  // 断点切换时复位抽屉状态
  function onBreakpointChange() {
    syncHeaderHeight();
    if (!mqMobile.matches) {
      closeDrawer();
      // 回到桌面布局时恢复所有分组展开
      document.querySelectorAll('.nav-item > .sub-nav').forEach(function (u) {
        u.classList.remove('is-collapsed');
      });
      document.querySelectorAll('.nav-item').forEach(function (li) { li.classList.remove('is-open'); });
    } else {
      syncMobileAccordion();
    }
  }

  if (mqMobile.addEventListener) {
    mqMobile.addEventListener('change', onBreakpointChange);
  } else if (mqMobile.addListener) {
    mqMobile.addListener(onBreakpointChange);
  }

  window.addEventListener('resize', syncHeaderHeight, { passive: true });
  window.addEventListener('orientationchange', syncHeaderHeight);

  // 顶栏换行/高度变化时同步变量
  if (window.ResizeObserver && headerEl) {
    new ResizeObserver(syncHeaderHeight).observe(headerEl);
  }
});

// 帮助文档数据
const docs = [
  {
    title: "入门指南",
    subItems: [
      { 
        title: "入服门槛", 
        content: `
          <div class="entry-hero">
            <h2>欢迎加入旧厂街</h2>
            <p>只需简单四步，即可开启你的旧厂街之旅</p>
          </div>

          <div class="entry-steps">
            <div class="step-card">
              <div class="step-num">1</div>
              <div class="step-body">
                <h3>下载游戏客户端</h3>
                <p>准备一份<b>正版 GTA5</b>，前往 <a href="https://fivem.net" target="_blank">FiveM 官方网站</a> 下载并安装 FiveM 客户端。</p>
                <div class="tip-box">提示：如遇 FiveM 下载缓慢，可尝试使用游戏加速器加速。</div>
              </div>
            </div>

            <div class="step-card">
              <div class="step-num">2</div>
              <div class="step-body">
                <h3>下载离线资源包</h3>
                <p>加入 <a href="https://qm.qq.com/q/9EFKFmmZOM" target="_blank">官方 QQ 群</a>，在群文件中下载<b>离线资源包</b>，可大幅加快进服速度。</p>
              </div>
            </div>

            <div class="step-card">
              <div class="step-num">3</div>
              <div class="step-body">
                <h3>安装离线资源包</h3>
                <p>将离线资源包解压，放入以下路径：</p>
                <div class="path-box">FiveM>FiveM.app>data>server-cache-priv</div>
                <div class="warn-box">注意：请将压缩包内的<b>全部文件</b>直接放入 server-cache-priv 文件夹中</div>
              </div>
            </div>

            <div class="step-card">
              <div class="step-num">4</div>
              <div class="step-body">
                <h3>进入服务器</h3>
                <p>启动 FiveM 后按 <span class="key">F8</span> 呼出控制台，输入以下命令连接服务器：</p>
                <div class="connect-box"><code>connect https://cfx.re/join/9q4o5a</code></div>
              </div>
            </div>
          </div>

          <h2>官方社区渠道</h2>
          <div class="community-links">
            <a class="social-btn qq" href="https://qm.qq.com/q/9EFKFmmZOM" target="_blank" title="加入官方QQ群" aria-label="QQ群"><i class="fa-brands fa-qq"></i></a>
            <a class="social-btn kook" href="https://kook.vip/amzfEe" target="_blank" title="加入官方KOOK" aria-label="KOOK"><img src="./images/KOOK.png" alt="KOOK"></a>
            <a class="social-btn bili" href="https://space.bilibili.com/2058616427?spm_id_from=333.337.0.0" target="_blank" title="关注官方B站" aria-label="B站"><i class="fa-brands fa-bilibili"></i></a>
          </div>
        ` 
      },
      { 
        title: "了解服务器", 
        content: `<h1>1.本服务器Logo资源</h1>
        <p>旧厂街归属梦回游戏社区旗下服务器</p>
        <p><b>官方Logo</b></p><br><img src="./images/wiki-logo.png" alt="" style="margin-top: 10px; width: 100%; max-width: 300px; border-radius: 8px;">
        <p><b>梦回游戏社区Logo</b></p><br><img src="./images/mhyxsq.png" alt="" style="margin-top: 10px; width: 100%; max-width: 300px; border-radius: 8px;">` 
      },
    ],
  },
  {
    title:  "规则",
    subItems: [
      { 
        title: "法律法规", 
        content: `
          <div id="pdf-container">
        <iframe 
          src="./docs/Laws.pdf" 
          style="width: 100%; height: 700px; border: none;" 
          title="PDF Viewer">
        </iframe>
      </div>` 
      },
    ],
  },
  {
    title: "基础玩法系统",
    subItems: [
      {
        title: "经济与银行系统",
        content: `
          <h2>货币体系</h2>
          <p>旧厂街服务器采用 <b>现金 + 银行存款 + 点券</b> 三重货币体系：</p>
          <table class="wiki-table">
            <thead><tr><th>货币类型</th><th>说明</th><th>用途</th></tr></thead>
            <tbody>
              <tr><td><b>现金</b></td><td>随身携带的游戏币</td><td>日常交易、商店购买</td></tr>
              <tr><td><b>银行存款</b></td><td>安全存储在银行中的资金</td><td>大额交易、转账、理财</td></tr>
              <tr><td><b>点券</b></td><td>特殊货币，存储在账户中</td><td>点券商城购买稀有载具和物品</td></tr>
            </tbody>
          </table>
          <h2>银行功能</h2>
          <p>玩家可以在银行网点或 ATM 机前按 <b>E</b> 打开银行界面，进行以下操作：</p>
          <ul>
            <li>查询账户余额</li>
            <li>存款、取款</li>
            <li>向其他玩家转账</li>
            <li>查看交易记录</li>
          </ul>
          <h2>账单系统</h2>
          <p>服务器支持账单功能，职业人员（如警察、医生、技工）可以向玩家开具账单。查看自己收到的所有账单有两种打开方式：</p>
          <div class="cmd-card"><b>/showbills</b> — 输入指令查看账单列表</div>
          <div class="cmd-card"><span class="key">F7</span> — 快捷键直接打开账单系统</div>
          <ul>
            <li>收到账单后可选择支付或拒绝</li>
            <li>罚款、医疗费、修理费等均通过账单系统结算</li>
          </ul>
          <h2>点券商城</h2>
          <div class="cmd-card"><b>/store</b> — 打开点券商城</div>
          <p>在点券商城中可以：</p>
          <ul>
            <li>购买稀有载具（购买后直接入库）</li>
            <li>购买特殊物品和道具</li>
            <li>输入兑换码领取点券或奖励</li>
            <li>向在线玩家转账点券</li>
          </ul>
        `
      },
      {
        title: "房产系统",
        content: `
          <h2>房产概述</h2>
          <p>旧厂街拥有完整的房产系统，支持房产购买、出售、钥匙管理和独立内饰空间。每个房产都有独立的内部空间，进入后不会被外界打扰。</p>
          <h2>房产操作</h2>
          <ul>
            <li>走到房产门口，屏幕会显示房产编号和拥有人信息</li>
            <li>按 <b>F</b> 进入/离开房产</li>
            <li>按 <b>E</b> 打开房产操作菜单（购买、出售、管理钥匙等）</li>
          </ul>
          <h2>购买与出售</h2>
          <ul>
            <li>待售房产门口会显示售价，按 E 可选择购买</li>
            <li>拥有房产后可在菜单中设置出售价格</li>
          </ul>
          <h2>钥匙与权限</h2>
          <ul>
            <li>房主可以给其他玩家分发钥匙，允许对方进入房产</li>
            <li>可随时撤销已分发的钥匙</li>
            <li>房产门锁状态可自由切换</li>
          </ul>
          <h2>个人房产面板</h2>
          <p>通过个人信息面板可查看自己拥有的所有房产，支持：</p>
          <ul>
            <li>定位房产位置（地图标记）</li>
            <li>设置出生点（登录时在该房产出生）</li>
            <li>管理门锁状态</li>
            <li>上架/下架出售</li>
          </ul>
          <div class="info-box">提示：房产内部为独立空间，进入后其他玩家无法直接进入，除非拥有钥匙。</div>
        `
      },
      {
        title: "车辆系统",
        content: `
          <h2>车辆购买</h2>
          <p>服务器拥有完整的车辆销售系统：</p>
          <ul>
            <li>前往车辆销售点，按 E 打开购车界面</li>
            <li>可预览车辆外观和性能参数</li>
            <li>购买后车辆自动登记到名下，发放专属车牌</li>
          </ul>
          <h2>车辆锁与引擎</h2>
          <table class="wiki-table">
            <thead><tr><th>操作</th><th>按键/指令</th><th>说明</th></tr></thead>
            <tbody>
              <tr><td>锁车/解锁</td><td><b>L</b> 键</td><td>仅车主或有钥匙者可用</td></tr>
              <tr><td>启动/关闭引擎</td><td><b>K</b> 键</td><td>拥有钥匙才能启动引擎</td></tr>
              <tr><td>给玩家钥匙</td><td><b>/keys</b></td><td>打开钥匙管理面板</td></tr>
            </tbody>
          </table>
          <ul>
            <li>下车不熄火功能：离开车辆时引擎保持运转</li>
          </ul>
          <h2>车库系统</h2>
          <ul>
            <li>在车库位置按 E 打开车库界面</li>
            <li>可取出已存入的个人车辆</li>
            <li>将车辆停入车库区域可自动存车</li>
            <li>职业车库：警察、医护等职业有专属工作车辆</li>
          </ul>
          <h2>车辆改装与维修</h2>
          <ul>
            <li>前往改装点可对车辆进行性能和外观改装</li>
            <li>改装需由技工职业确认写入后生效</li>
            <li>车辆损坏后可找技工修理，或使用修理包自行修理</li>
          </ul>
          <h2>车辆租赁</h2>
          <p>在租车点可临时租赁车辆，适合短途出行使用。</p>
          <h2>车辆控制菜单</h2>
          <p>坐在驾驶位时按 <span class="key">M</span> 打开车辆控制菜单，开关车门、引擎盖、后备箱、车窗以及切换座位都在菜单内完成。</p>
          <div class="cmd-card"><b>/eject</b> 玩家ID — 将车内玩家踢下车</div>
        `
      },
      {
        title: "背包与物品系统",
        content: `
          <h2>背包系统</h2>
          <p>服务器使用功能完善的背包系统，按 <b>F2</b> 打开背包。</p>
          <h2>背包功能</h2>
          <ul>
            <li>物品分类展示，支持拖拽操作</li>
            <li>物品带有重量系统，超重将影响移动速度</li>
            <li>可使用物品、丢弃物品、拆分堆叠</li>
            <li>武器和弹药独立管理</li>
            <li>支持物品元数据（如食物耐久、工具耐久度等）</li>
          </ul>
          <h2>附近物品箱</h2>
          <ul>
            <li>使用目标交互可打开附近玩家的背包（抢劫）</li>
            <li>车辆后备箱可存放物品</li>
            <li>垃圾桶、抽屉等场景容器可搜索物品</li>
          </ul>
          <h2>常用物品类型</h2>
          <table class="wiki-table">
            <thead><tr><th>类型</th><th>说明</th><th>示例</th></tr></thead>
            <tbody>
              <tr><td><b>食物与饮料</b></td><td>恢复饥饿值和口渴值</td><td>汉堡、饮料、水果等</td></tr>
              <tr><td><b>药品</b></td><td>恢复生命值，治疗受伤状态</td><td>急救包、绷带、止痛药</td></tr>
              <tr><td><b>工具</b></td><td>采集和制作工具，带耐久度</td><td>镐子、斧头、钻机等</td></tr>
              <tr><td><b>材料</b></td><td>生产原料</td><td>矿石、木材、布料等</td></tr>
              <tr><td><b>钥匙</b></td><td>开启对应锁具</td><td>车辆钥匙、房产钥匙</td></tr>
              <tr><td><b>会员卡</b></td><td>激活会员身份</td><td>天卡、周卡、月卡</td></tr>
            </tbody>
          </table>
          <h2>背包提示位置调整</h2>
          <div class="cmd-card"><b>/ox_lib</b> — 调整背包提示的位置，避免被 HUD 遮挡</div>
        `
      },
    ],
  },
  {
    title: "职业系统详解",
    subItems: [
      {
        title: "职业概述与转职",
        content: `
          <h2>职业体系</h2>
          <p>旧厂街服务器拥有丰富的职业系统，分为 <b>主职业</b> 和 <b>兼职</b> 两类。玩家可以通过兼职中心 NPC 选择和切换兼职工作。</p>
          <h2>兼职中心</h2>
          <ul>
            <li>前往兼职中心 NPC 处，使用目标交互打开兼职菜单</li>
            <li>可查看当前兼职状态和可选择的兼职列表</li>
            <li>更换兼职可能需要支付费用并等待冷却时间</li>
            <li>屏幕上方会显示当前兼职名称</li>
          </ul>
          <h2>可用职业列表</h2>
          <table class="wiki-table">
            <thead><tr><th>职业</th><th>类型</th><th>说明</th></tr></thead>
            <tbody>
              <tr><td><b>警察</b></td><td>主职业</td><td>维护治安、执法、抓捕罪犯</td></tr>
              <tr><td><b>医生</b></td><td>主职业</td><td>救治伤员、医疗服务</td></tr>
              <tr><td><b>技工</b></td><td>主职业</td><td>车辆维修、改装</td></tr>
              <tr><td><b>公交车司机</b></td><td>兼职</td><td>按线路驾驶公交运送乘客</td></tr>
              <tr><td><b>卡车司机</b></td><td>兼职</td><td>长途货运，带等级成长系统</td></tr>
              <tr><td><b>快递员</b></td><td>兼职</td><td>包裹配送，需还车结算</td></tr>
              <tr><td><b>伐木工</b></td><td>兼职</td><td>砍树、加工木材、打包出售</td></tr>
              <tr><td><b>搬货工</b></td><td>兼职</td><td>搬运货物，三级工资成长</td></tr>
              <tr><td><b>摘橘子</b></td><td>兼职</td><td>橘子园采摘，带小游戏和等级</td></tr>
            </tbody>
          </table>
          <h2>职业通用指令</h2>
          <div class="cmd-card"><b>/job</b> — 查看当前主职业</div>
          <div class="cmd-card"><b>F6</b> — 打开职业工作菜单（部分职业）</div>
          <div class="tip-box">提示：主职业通常需要通过申请或考核加入，兼职可在兼职中心自由切换。</div>
        `
      },
      {
        title: "警察职业",
        content: `
          <h2>警察职业概述</h2>
          <p>旧厂街警局是维护城市治安的核心力量，配备先进的移动数据终端（MDT），支持完整的执法流程。</p>
          <h2>入职与执勤</h2>
          <ul>
            <li>前往警局，在更衣室区域按 E 更换警服并开始执勤</li>
            <li>执勤期间可使用警察专属装备和车辆</li>
          </ul>
          <h2>警察指令</h2>
          <div class="cmd-card"><b>/policemenu</b> — 打开警察平板 MDT</div>
          <div class="cmd-card"><b>/panic</b> — 发送紧急求助信号（全警局收到，带地图标记）</div>
          <div class="cmd-card"><b>/backup</b> — 请求支援（带地图标记）</div>
          <h2>执法操作（目标交互）</h2>
          <p>对准玩家使用目标交互，可执行以下操作：</p>
          <table class="wiki-table">
            <thead><tr><th>操作</th><th>说明</th></tr></thead>
            <tbody>
              <tr><td><b>铐住/解锁</b></td><td>给嫌疑人戴上手铐</td></tr>
              <tr><td><b>押解/释放</b></td><td>押解被铐住的玩家</td></tr>
              <tr><td><b>放入车辆/移出车辆</b></td><td>将嫌疑人送入警车</td></tr>
              <tr><td><b>搜身</b></td><td>预览对方携带的物品</td></tr>
              <tr><td><b>搜查背包</b></td><td>详细查看对方背包</td></tr>
              <tr><td><b>没收/归还物品</b></td><td>没收或归还对方物品</td></tr>
              <tr><td><b>开具罚单</b></td><td>向对方开具罚款账单</td></tr>
            </tbody>
          </table>
          <h2>警局设施</h2>
          <ul>
            <li><b>更衣室</b>：更换警服、切换执勤</li>
            <li><b>个人储物柜</b>：存放个人物品</li>
            <li><b>军械库</b>：领取警用武器和装备</li>
            <li><b>证物柜</b>：存放案件证物</li>
            <li><b>指挥室</b>：高级警员专用区域</li>
            <li><b>MDT终端</b>：固定位置的电脑终端</li>
          </ul>
          <h2>MDT 移动数据终端</h2>
          <p>警察平板包含以下功能模块：</p>
          <ul>
            <li><b>仪表盘</b>：查看执勤概况和统计</li>
            <li><b>现场操作</b>：快速执法操作</li>
            <li><b>市民档案搜索</b>：查询市民信息、犯罪记录</li>
            <li><b>档案备注与标记</b>：为市民添加备注和危险标记</li>
            <li><b>通缉令</b>：发布和查看通缉信息</li>
            <li><b>事件记录</b>：记录和查看案件事件</li>
            <li><b>公告栏</b>：警局内部公告</li>
            <li><b>协查通报</b>：发布协查信息</li>
          </ul>
          <h2>警用车辆</h2>
          <ul>
            <li>在警局车库可领取警用巡逻车</li>
            <li>警车配备紧急灯光系统</li>
            <li><b>/els</b>：控制警车灯光模式</li>
          </ul>
        `
      },
      {
        title: "医疗职业",
        content: `
          <h2>医疗职业概述</h2>
          <p>旧厂街健康医疗厅负责守护居民生命健康，分为医疗部（日常诊疗）和应急部（紧急救援）。</p>
          <h2>就医方式</h2>
          <ul>
            <li>有医生在线时，可通过电话或聊天呼叫医生</li>
            <li>自行前往医院就诊</li>
          </ul>
          <h2>医生指令</h2>
          <div class="cmd-card"><b>F6</b> — 打开医疗工作菜单</div>
          <h2>医疗流程</h2>
          <ul>
            <li>玩家受伤倒地后进入昏迷状态，有倒计时</li>
            <li>医生到达后可进行救治，原地复活玩家</li>
            <li>若倒计时结束无人救治，玩家将被送往医院</li>
            <li>救治完成后会产生医疗费用账单</li>
          </ul>
          <h2>医院设施</h2>
          <ul>
            <li><b>急诊室</b>：接收和救治伤员</li>
            <li><b>药房</b>：领取药品和医疗用品</li>
            <li><b>救护车</b>：在医院车库可领取急救车辆</li>
          </ul>
          <h2>死亡与复活机制</h2>
          <ul>
            <li>生命值归零后进入倒地昏迷状态</li>
            <li>昏迷期间可被医生救治</li>
            <li>按 <b>E</b> 可选择放弃治疗（直接送医）</li>
            <li>按 <b>G</b> 可呼叫求助</li>
          </ul>
          <h2>自我救助物品</h2>
          <table class="wiki-table">
            <thead><tr><th>物品</th><th>效果</th></tr></thead>
            <tbody>
              <tr><td><b>急救包</b></td><td>自行处理轻伤，恢复部分生命值</td></tr>
              <tr><td><b>绷带</b></td><td>止血用</td></tr>
              <tr><td><b>止痛药</b></td><td>暂时缓解受伤状态</td></tr>
            </tbody>
          </table>
          <div class="info-box">提示：医生在聊天和求助信息中显示的是角色 RP 名字，而非账号名。</div>
        `
      },
      {
        title: "汽修工",
        content: `
          <h2>职业概述</h2>
          <p>汽修工是车辆维修和改装的主职业，支持车辆维修、固定点改装和组织公库入账。</p>
          <h2>车辆维修</h2>
          <ul>
            <li>技工职业直接可用，不需要上班/执勤</li>
            <li><b>/fixc</b>：修理附近车辆，带维修动作动画</li>
          </ul>
          <p>维修收费标准：</p>
          <table class="wiki-table">
            <thead><tr><th>场景</th><th>费用</th></tr></thead>
            <tbody>
              <tr><td>市区维修</td><td>$500</td></tr>
              <tr><td>郊区维修</td><td>$1000</td></tr>
              <tr><td>材料费/公库固定</td><td>$200</td></tr>
            </tbody>
          </table>
          <ul>
            <li>有附近客户时，客户付款，技工获得服务费（扣除公库份额后剩余）</li>
            <li>没有附近客户时，技工自行承担材料费，公库仍入账</li>
          </ul>
          <h2>车辆改装</h2>
          <ul>
            <li>玩家驾驶车辆进入固定改装点</li>
            <li>打开完整改装菜单，可预览并提交订单</li>
            <li>改装订单不会直接保存，必须由技工在车旁使用 <b>/mecwrite</b> 写入后才生效</li>
            <li><b>/mecorders</b>：查看待写入的改装订单</li>
          </ul>
          <h2>相关指令</h2>
          <div class="cmd-card"><b>/fixc</b> — 修理附近车辆</div>
          <div class="cmd-card"><b>/mecwrite</b> — 写入待确认的改装订单</div>
          <div class="cmd-card"><b>/mecorders</b> — 查看待写入改装订单列表</div>
          <h2>平板拖车</h2>
          <p>技工可使用平板拖车拖运故障车辆，提供道路救援服务。</p>
          <div class="info-box">提示：每次维修和改装都会自动记录到组织面板中，公库按次入账。</div>
        `
      },
      {
        title: "公交车司机",
        content: `
          <h2>职业概述</h2>
          <p>公交车司机是旧厂街公共交通集团的兼职工作，负责按固定线路驾驶公交车运送乘客。</p>
          <h2>工作流程</h2>
          <ol>
            <li>前往公交调度站</li>
            <li>按 <b>E</b> 打开公交调度 UI</li>
            <li>选择线路（当前开放 A 线市内循环，B/C 线即将开放）</li>
            <li>开始工作后，系统在指定位置刷出公交车</li>
            <li>按照导航检查点依次行驶</li>
            <li>到达站点自动停车 20 秒（模拟上下客）</li>
            <li>完成整圈线路后获得奖励</li>
          </ol>
          <h2>线路说明</h2>
          <table class="wiki-table">
            <thead><tr><th>线路</th><th>状态</th><th>车辆颜色</th><th>车牌号段</th></tr></thead>
            <tbody>
              <tr><td><b>A 线</b></td><td>已开放（市内循环）</td><td>红色</td><td>BUS001~BUS020</td></tr>
              <tr><td><b>B 线</b></td><td>即将开放</td><td>蓝色</td><td>BUS021~BUS040</td></tr>
              <tr><td><b>C 线</b></td><td>即将开放</td><td>绿色</td><td>BUS041~BUS060</td></tr>
            </tbody>
          </table>
          <h2>规则与注意事项</h2>
          <ul>
            <li>每条线路最多同时运行 20 辆车，满员时需等待</li>
            <li>偏离下一个检查点超过 1000 米会收到警告</li>
            <li>警告后 10 秒内不返回路线，车辆将被删除并结束工作</li>
            <li>下车超过 10 秒自动结束工作</li>
            <li>完成一整趟奖励 <b>6000 游戏币</b></li>
          </ul>
          <h2>相关指令</h2>
          <div class="cmd-card"><b>/closebusui</b> — 关闭公交调度界面</div>
        `
      },
      {
        title: "卡车司机",
        content: `
          <h2>职业概述</h2>
          <p>卡车司机是长途货运兼职工作，拥有完整的等级成长、每日任务和排行榜系统。</p>
          <h2>工作流程</h2>
          <ol>
            <li>前往卡车货运站，与经理 NPC 交互开始工作</li>
            <li>选择货运公司和运输任务</li>
            <li>领取卡车和挂车</li>
            <li>按照导航前往装货点装载货物</li>
            <li>将货物运送到指定卸货点</li>
            <li>完成运输获得报酬和经验值</li>
          </ol>
          <h2>等级与成长系统</h2>
          <ul>
            <li>完成运输获得经验值，升级后解锁更好的卡车和更高报酬的任务</li>
            <li>每日任务系统：完成指定任务可获得额外奖励</li>
            <li>排行榜：查看全服卡车司机收益排名</li>
            <li>信任点数系统：影响可接任务的品质</li>
          </ul>
          <h2>功能特色</h2>
          <ul>
            <li>多种卡车模型可选（随等级解锁）</li>
            <li>真实的挂车装卸货机制</li>
            <li>货物状态显示（满载/半载/空载）</li>
            <li>运输路线导航和进度追踪</li>
            <li>完成任务统计（总收益、完成次数等）</li>
          </ul>
          <div class="tip-box">提示：运输过程中注意保护货物，碰撞可能导致货物损坏；按时完成运输可获得全额报酬。</div>
        `
      },
      // {
      //   title: "快递员",
      //   content: `
      //     <h2>职业概述</h2>
      //     <p>快递员是包裹配送兼职工作，以旧厂街总仓为唯一总站，需完成装货、配送、还车全流程才能获得报酬。</p>
      //     <h2>工作流程</h2>
      //     <ol>
      //       <li>前往旧厂街总仓</li>
      //       <li>与经理 NPC 交互开始值班</li>
      //       <li>前往搬运点拿取包裹箱子</li>
      //       <li>到装车点将包裹装上配送车</li>
      //       <li><b>注意：货车未装满前锁定且不可驾驶</b></li>
      //       <li>装满后车辆自动解锁，生成配送路线</li>
      //       <li>按照导航依次前往各配送点送货</li>
      //       <li>全部送完后系统提示返回总站</li>
      //       <li>将货车开回还车点归还，发放完整工资和经验值</li>
      //     </ol>
      //     <h2>等级系统</h2>
      //     <ul>
      //       <li>完成配送获得经验值和 XP</li>
      //       <li>等级提升后工资倍率增加</li>
      //       <li>连胜奖励：连续完成配送可获得额外加成</li>
      //       <li>总收入统计：记录职业生涯总收益</li>
      //     </ul>
      //     <h2>相关指令</h2>
      //     <div class="cmd-card"><b>/kuaidi</b> — 打开快递员工作 UI 面板</div>
      //     <div class="info-box">提示：必须将货车归还到总站才能结算工资。支持目标交互，同时保留 E 键回退交互。</div>
      //   `
      // },
      {
        title: "伐木工",
        content: `
          <h2>职业概述</h2>
          <p>伐木工是木材采集和加工的兼职工作，流程包括砍树、加工木板、打包三个环节。</p>
          <h2>工作流程</h2>
          <ol>
            <li>必须是伐木工职业</li>
            <li>前往伐木工 NPC 处，使用目标交互打开菜单并开始上班</li>
            <li>前往树林中的砍树点，使用斧头砍树获取原木</li>
            <li>前往加工点，将原木加工成木板</li>
            <li>前往打包点，将木板打包成木材货包</li>
            <li>出售木材货包获得收益</li>
          </ol>
          <h2>砍树点机制</h2>
          <ul>
            <li>全图共 8 个固定砍树点</li>
            <li>每个砍树点固定 40 个木头资源</li>
            <li>每 5 分钟自动刷新到满数量</li>
            <li>砍树点显示 3D 文本：当前剩余木头数量</li>
          </ul>
          <h2>加工与打包</h2>
          <ul>
            <li>加工点：一次性加工全部可加工原木为木板</li>
            <li>打包点：一次性打包全部可打包木板为木材货包</li>
            <li>打包点在地图上有专属图标标记</li>
          </ul>
          <h2>物品说明</h2>
          <table class="wiki-table">
            <thead><tr><th>物品</th><th>说明</th><th>重量</th></tr></thead>
            <tbody>
              <tr><td><b>原木</b></td><td>刚砍下来的木材</td><td>1000g</td></tr>
              <tr><td><b>木板</b></td><td>加工后的木板</td><td>800g</td></tr>
              <tr><td><b>木材货包</b></td><td>打包后的货物</td><td>1500g</td></tr>
              <tr><td><b>斧头</b></td><td>伐木工具，不可堆叠</td><td>1200g</td></tr>
            </tbody>
          </table>
          <h2>相关指令</h2>
          <div class="cmd-card"><b>F6</b> — 打开伐木工工作面板（仅限伐木工职业）</div>
          <div class="cmd-card"><b>/lumberjackpanel</b> — 打开伐木工面板</div>
          <div class="tip-box">提示：非伐木工职业按 F6 不会有任何反应，也无法打开面板。</div>
        `
      },
      {
        title: "搬货工",
        content: `
          <h2>职业概述</h2>
          <p>搬货工是货物搬运兼职工作，拥有三级工资成长和统计系统。</p>
          <h2>工作流程</h2>
          <ol>
            <li>前往三个取货点中的当前激活点，按 <b>E</b> 取货</li>
            <li>等待 5 秒后手持货箱</li>
            <li>前往货车车尾，打开后门</li>
            <li>使用目标交互将货箱装入货车</li>
            <li>每次装 1 箱，货车最大容量 100 箱</li>
            <li>装满后驾驶货车前往卸货点</li>
            <li>在卸货点按 <b>E</b>，等待 20 秒一次性卖出所有货物</li>
          </ol>
          <h2>等级工资系统</h2>
          <table class="wiki-table">
            <thead><tr><th>等级</th><th>称号</th><th>升级条件</th><th>倍率</th><th>单箱收益</th></tr></thead>
            <tbody>
              <tr><td>1级</td><td>青铜搬运工</td><td>初始</td><td>1.00x</td><td>$200</td></tr>
              <tr><td>2级</td><td>白银搬运工</td><td>累计卖出300箱</td><td>1.20x</td><td>$240</td></tr>
              <tr><td>3级</td><td>黄金搬运工</td><td>累计卖出800箱</td><td>1.50x</td><td>$300</td></tr>
            </tbody>
          </table>
          <h2>相关指令</h2>
          <div class="cmd-card"><b>/hw 或 使用主面板</b> — 打开搬货工作 UI 面板（需在货车上或附近）</div>
          <h2>统计功能</h2>
          <ul>
            <li>总收益统计</li>
            <li>总销量（箱数）统计</li>
            <li>当前等级和升级进度</li>
            <li>数据持久化保存，不会因下线丢失</li>
          </ul>
          <div class="info-box">提示：只能同时激活 1 个取货点。货车装货数据按车牌记录，重启后当前车上货量重置，但数据库统计保留。</div>
        `
      },
      {
        title: "摘橘子",
        content: `
          <h2>职业概述</h2>
          <p>摘橘子是橘子园采摘兼职工作，带有精美的圆环判定小游戏和等级成长系统。</p>
          <h2>工作流程</h2>
          <ol>
            <li>前往橘子园采摘点（地图有标记）</li>
            <li>走到橘子树旁，按 E 开始采摘</li>
            <li>触发圆环判定小游戏，在正确时机按键</li>
            <li>成功判定后获得橘子</li>
            <li>可出售橘子获得收益</li>
          </ol>
          <h2>小游戏机制</h2>
          <ul>
            <li>半透明玻璃风格 UI 面板</li>
            <li>圆环指针旋转，需在指定区域按下确认键</li>
            <li>判定精度影响获得数量</li>
          </ul>
          <h2>等级系统</h2>
          <ul>
            <li>每次成功采摘获得经验值</li>
            <li>等级越高，单次可获取橘子上限越高</li>
            <li>基础上限 5 个，逐级成长，最高 10 个</li>
            <li>采摘轮数跟随当前上限同步提升</li>
            <li>经验和总采摘数持久化保存</li>
          </ul>
          <div class="tip-box">提示：服务器端会话校验，避免直接伪造奖励。橘子树坐标可由管理员调整。</div>
        `
      },
    ],
  },
  {
    title: "采集与生产玩法",
    subItems: [
      {
        title: "挖矿",
        content: `
          <h2>挖矿概述</h2>
          <p>旧厂街矿场提供挖矿玩法，玩家使用矿用钻机在矿场采集矿石和各类矿物资源。</p>
          <h2>挖矿流程</h2>
          <ol>
            <li>准备一把 <b>矿用钻机</b>（可在商店购买或通过其他途径获得）</li>
            <li>前往矿场，站到挖矿点 Marker 上</li>
            <li>按 <b>E</b> 开始挖矿，角色会手持钻机进行钻地动作</li>
            <li>等待 10-40 秒，随机提示矿点松动</li>
            <li>矿点松动后 10 秒内再次按 <b>E</b> 采下矿石</li>
            <li>挖矿期间按 <b>X</b> 可取消挖矿</li>
            <li>成功采矿或矿点塌掉都会消耗矿用钻机耐久</li>
          </ol>
          <h2>矿用钻机耐久</h2>
          <ul>
            <li>新钻机默认 100% 耐久度</li>
            <li>每次成功采矿或矿点坍塌都会消耗耐久</li>
            <li>耐久耗尽后钻机无法使用，需要更换新钻机</li>
            <li>普通方式获得的钻机首次使用时会自动补满 100% 耐久</li>
          </ul>
          <h2>可采集资源</h2>
          <ul>
            <li>各类矿石（具体种类和概率由服务器配置）</li>
            <li>可能挖到杂物（低价值物品）</li>
            <li>矿石可在贸易中心或商店出售</li>
            <li>部分矿石可用于工作台制作高级物品</li>
          </ul>
          <h2>挖矿点分布</h2>
          <ul>
            <li>矿场区域内有多个均匀分布的挖矿点 Marker</li>
            <li>每个点有固定的朝向角度</li>
          </ul>
          <div class="info-box">提示：挖矿等待时间 10-40 秒随机，采矿窗口为矿点松动后 10 秒内有效。</div>
        `
      },
      {
        title: "钓鱼",
        content: `
          <h2>钓鱼概述</h2>
          <p>旧厂街拥有完整的钓鱼系统，玩家可在海边、湖边等水域进行钓鱼活动，获取各类鱼类资源。</p>
          <h2>钓鱼准备</h2>
          <ul>
            <li>需要准备 <b>鱼竿</b> 和 <b>鱼饵</b>（可在商店购买）</li>
            <li>前往地图上的钓鱼点（海边、码头、湖泊等水域）</li>
          </ul>
          <h2>钓鱼流程</h2>
          <ol>
            <li>站在水边，使用鱼竿物品开始钓鱼</li>
            <li>等待鱼上钩（有视觉和音效提示）</li>
            <li>在正确时机收杆</li>
            <li>成功后获得鱼类物品</li>
          </ol>
          <h2>鱼类资源</h2>
          <ul>
            <li>不同水域可钓到不同种类的鱼</li>
            <li>稀有鱼类价值更高</li>
            <li>鱼可在贸易中心出售，或用于烹饪</li>
          </ul>
          <h2>钓鱼技巧</h2>
          <ul>
            <li>使用更好的鱼饵可提高钓到稀有鱼的概率</li>
            <li>不同时间段（白天/夜晚）鱼类活跃程度不同</li>
            <li>耐心等待是钓鱼的关键</li>
          </ul>
        `
      },
      {
        title: "种植",
        content: `
          <h2>种植概述</h2>
          <p>旧厂街支持种植玩法，玩家可以在指定区域种植作物，等待成熟后收获。</p>
          <h2>种植流程</h2>
          <ol>
            <li>获取种子（可在商店购买或通过任务获得）</li>
            <li>前往可种植区域</li>
            <li>使用种子物品进行种植</li>
            <li>定期浇水、施肥（如需要）</li>
            <li>等待作物成熟</li>
            <li>收获成熟作物</li>
          </ol>
          <h2>可种植作物</h2>
          <ul>
            <li>各类蔬菜和水果</li>
            <li>特殊经济作物</li>
            <li>不同作物生长周期和收益不同</li>
          </ul>
          <h2>注意事项</h2>
          <ul>
            <li>作物需要一定时间才能成熟</li>
            <li>成熟后及时收获，避免枯萎</li>
            <li>收获的作物可在贸易中心出售或用于烹饪</li>
          </ul>
        `
      },
      {
        title: "工作台与制作",
        content: `
          <h2>工作台概述</h2>
          <p>旧厂街设有工作台系统，玩家可以将采集到的原材料加工成更高级的物品。</p>
          <h2>使用方法</h2>
          <ol>
            <li>前往工作台位置（地图有标记）</li>
            <li>按 E 打开制作界面</li>
            <li>选择想要制作的物品</li>
            <li>确认材料充足后开始制作</li>
            <li>等待制作进度条完成</li>
            <li>获得成品物品</li>
          </ol>
          <h2>可制作物品</h2>
          <ul>
            <li>合成特殊道具和消耗品</li>
            <li>具体配方在工作台界面中查看</li>
          </ul>
          <h2>制作技巧</h2>
          <ul>
            <li>制作需要消耗对应材料</li>
            <li>部分高级配方可能需要特定条件解锁</li>
            <li>制作过程中不要离开工作台范围</li>
          </ul>
        `
      },
    ],
  },
  {
    title: "休闲与收集",
    subItems: [
      {
        title: "玩偶收集",
        content: `
          <h2>玩法概述</h2>
          <p>旧厂街全城隐藏着各种玩偶，玩家可以探索城市寻找并收集这些隐藏玩偶。</p>
          <h2>玩法说明</h2>
          <ul>
            <li>玩偶分布在城市的各个角落</li>
            <div class="cmd-card"><b>/doll</b> — 查看最近玩偶的距离</div>
            <li>靠近玩偶时会有交互提示</li>
            <li>按 E 拾取玩偶</li>
            <li>收集一定数量的玩偶可获得奖励</li>
          </ul>
          <h2>探索技巧</h2>
          <ul>
            <li>注意建筑物的角落、屋顶、小巷等隐蔽位置</li>
            <li>部分玩偶可能需要特定条件才能出现</li>
            <li>与好友一起探索可以提高收集效率</li>
          </ul>
          <div class="info-box">这是一个休闲探索玩法，适合在工作之余放松心情，探索旧厂街的每一个角落。</div>
        `
      },
    ],
  },
  {
    title: "会员与商城",
    subItems: [
      {
        title: "VIP荣誉会员",
        content: `
          <h2>VIP 系统概述</h2>
          <p>旧厂街荣誉会员系统为玩家提供专属特权和身份标识。会员卡以物品形式存在，支持天卡、周卡、月卡三种类型。</p>
          <h2>会员卡类型</h2>
          <table class="wiki-table">
            <thead><tr><th>类型</th><th>有效期</th><th>说明</th></tr></thead>
            <tbody>
              <tr><td><b>天卡</b></td><td>1 天</td><td>短期体验会员特权</td></tr>
              <tr><td><b>周卡</b></td><td>7 天</td><td>一周会员体验</td></tr>
              <tr><td><b>月卡</b></td><td>30 天</td><td>长期会员，性价比最高</td></tr>
            </tbody>
          </table>
          <h2>使用方法</h2>
          <ul>
            <li>获得会员卡后，在背包中使用该物品</li>
            <li>使用后自动激活会员身份，全服播报</li>
            <li>多次使用会员卡会从当前到期时间继续累加</li>
            <li>到期后自动结束会员状态</li>
          </ul>
          <h2>VIP 特权</h2>
          <ul>
            <li><b>金色名称标识</b>：VIP 玩家名称显示金色</li>
            <li><b>进服播报</b>：VIP 玩家进服后全服播报</li>
            <li><b>专属身份</b>：在各类面板和列表中显示 VIP 标识</li>
          </ul>
          <h2>相关指令</h2>
          <div class="cmd-card"><b>/vip</b> — 查看自己的会员到期时间</div>
          <div class="tip-box">提示：会员卡可通过参与服务器活动、点券商城或官方渠道获得。关注 QQ 群和 KOOK 频道获取活动信息。</div>
        `
      },
      {
        title: "点券商城",
        content: `
          <h2>点券商城概述</h2>
          <p>点券商城是服务器的特殊商城系统，使用点券作为货币，可购买稀有载具、特殊物品等。点券存储在账户中，不占用背包空间。</p>
          <h2>打开商城</h2>
          <div class="cmd-card"><b>/store</b> — 打开点券商城界面</div>
          <h2>商城功能</h2>
          <ul>
            <li><b>购买商品</b>：浏览并购买商城上架的商品</li>
            <li><b>兑换码</b>：输入兑换码领取点券或奖励物品</li>
            <li><b>点券转账</b>：向在线玩家转账点券（需二次确认）</li>
            <li><b>余额显示</b>：在 HUD 上显示当前点券余额</li>
          </ul>
          <h2>商品类型</h2>
          <table class="wiki-table">
            <thead><tr><th>类型</th><th>说明</th></tr></thead>
            <tbody>
              <tr><td><b>载具</b></td><td>稀有车辆，购买后直接入库（随机生成唯一车牌）</td></tr>
              <tr><td><b>物品</b></td><td>特殊道具和消耗品，直接发送到背包</td></tr>
              <tr><td><b>点券</b></td><td>部分兑换码可直接获得点券</td></tr>
              <tr><td><b>账户资金</b></td><td>可兑换银行存款</td></tr>
            </tbody>
          </table>
          <h2>兑换码系统</h2>
          <ul>
            <li>管理员可生成兑换码，设置点券数量和可用次数</li>
            <li>兑换码可包含多种奖励（物品+载具+点券组合）</li>
            <li>在商城界面输入兑换码即可领取</li>
            <li>每个兑换码有使用次数限制</li>
          </ul>
          <h2>点券获取方式</h2>
          <ul>
            <li>参与服务器活动获得</li>
            <li>使用兑换码兑换</li>
            <li>关注官方 QQ 群和 KOOK 频道获取活动信息</li>
          </ul>
        `
      },
      // {
      //   title: "CDK兑换系统",
      //   content: `
      //     <h2>CDK 概述</h2>
      //     <p>CDK 兑换系统允许玩家使用激活码兑换各种游戏内奖励。</p>
      //     <h2>使用方法</h2>
      //     <div class="cmd-card"><b>/cdk</b> — 打开 CDK 兑换界面</div>
      //     <ol>
      //       <li>输入有效的 CDK 激活码</li>
      //       <li>确认兑换，获得对应奖励</li>
      //     </ol>
      //     <h2>可兑换奖励</h2>
      //     <ul>
      //       <li>游戏币</li>
      //       <li>点券</li>
      //       <li>物品和道具</li>
      //       <li>载具</li>
      //       <li>VIP 会员</li>
      //       <li>其他特殊奖励</li>
      //     </ul>
      //     <h2>CDK 获取方式</h2>
      //     <ul>
      //       <li>参与官方活动</li>
      //       <li>关注 QQ 群和 KOOK 频道活动</li>
      //       <li>新手礼包</li>
      //       <li>节日活动奖励</li>
      //     </ul>
      //     <div class="tip-box">提示：每个 CDK 通常只能使用一次，部分有使用期限，请及时兑换。请勿相信非官方渠道的 CDK 信息。</div>
      //   `
      // },
      {
        title: "新手礼包",
        content: `
          <h2>新手礼包概述</h2>
          <p>新玩家首次进入服务器可领取新手礼包，帮助快速适应游戏。</p>
          <h2>礼包内容</h2>
          <ul>
            <li>启动资金（游戏币）</li>
            <li>基础食物和饮料</li>
            <li>基础药品</li>
            <li>可能包含临时道具或体验卡</li>
            <li>具体内容以服务器实际配置为准</li>
          </ul>
          <h2>领取方式</h2>
          <ul>
            <li>新玩家首次登录自动触发礼包领取</li>
            <li>按照提示操作领取</li>
            <li>每个账号只能领取一次</li>
          </ul>
          <div class="info-box">提示：如果新手礼包未正常发放，请联系管理员或在 QQ 群反馈。</div>
        `
      },
    ],
  },
  {
    title: "指令大全",
    subItems: [
      {
        title: "常用指令大全",
        content: `
          <h2>基础交互指令</h2>
          <div class="cmd-card"><b>/job</b> — 查看当前主职业</div>
          <div class="cmd-card"><b>/myself</b> — 显示自我状态（帧数、ping、职业、血量、护甲）</div>
          <div class="cmd-card"><b>/chepai</b> — 显示附近车辆的车牌号</div>
          <div class="cmd-card"><b>/time</b> — 查看当前游戏内时间（需佩戴手表）</div>
          <div class="cmd-card"><b>/emotemenu</b> — 打开表情/动作菜单（也可按 F3）</div>

          <h2>聊天与社交</h2>
          <div class="cmd-card"><b>/w</b> 玩家ID 内容 — 向指定玩家发送悄悄话</div>
          <div class="cmd-card"><b>/o</b> 内容 — 向世界频道发送消息(全局可见)</div>
          <div class="cmd-card"><b>/d</b> 内容 — 向公职频道发送消息(仅公职人员可见)</div>
          <div class="cmd-card"><b>/f</b> 内容 — 向组织频道发送消息(仅同组织玩家可见)</div>
          <div class="cmd-card"><b>/t</b> 内容 — 向灰色地带发送消息(仅帮派玩家可见)</div>
          <div class="cmd-card"><b>/clear</b> 或 <b>/cls</b> — 清除聊天框</div>

          <h2>紧急求助</h2>
          <div class="cmd-card"><b>/askq</b> — 联系管理员（BUG、外挂、违规行为反馈）</div>

          <h2>红包系统</h2>
          <div class="cmd-card"><b>/fhb</b> 金额 份数 — 发红包</div>
          <div class="cmd-card"><b>/qhb</b> 红包ID — 抢红包</div>
          <div class="cmd-card"><b>/hb</b> — 查看服务器内所有红包</div>

          <h2>车辆相关</h2>
          <div class="cmd-card"><b>/engine</b> — 启动/关闭引擎</div>
          <div class="cmd-card"><b>/givekey</b> 玩家ID — 给玩家车辆钥匙</div>
          <p>坐在驾驶位时按 <span class="key">M</span> 打开车辆控制菜单（车门、引擎盖、后备箱、车窗、座位切换等）</p>
          <div class="cmd-card"><b>/eject</b> 玩家ID — 将车内玩家踢下车</div>

          <h2>系统设置</h2>
          <div class="cmd-card"><b>/ox_lib</b> — 调整背包提示位置</div>
          <div class="cmd-card"><b>/notify</b> — 调整通知位置</div>
          <div class="cmd-card"><b>/relog</b> — 重新登录角色</div>

          <h2>商城与会员</h2>
          <div class="cmd-card"><b>/store</b> — 打开点券商城</div>
          <div class="cmd-card"><b>/vip</b> — 查看 VIP 到期时间</div>

          <h2>其他实用指令</h2>
          <div class="cmd-card"><b>/sit</b> — 坐下</div>
          <div class="cmd-card"><b>/lay</b> — 躺下</div>
          <div class="cmd-card"><b>/carry</b> — 扛起/放下玩家</div>
          <div class="cmd-card"><b>/takehostage</b> — 劫持人质</div>
          <div class="cmd-card"><b>/resetoutfit</b> — 重置服装</div>
        `
      },
      {
        title: "职业专用指令",
        content: `
          <h2>警察职业</h2>
          <div class="cmd-card"><b>/policemenu</b> — 打开警察平板 MDT</div>
          <div class="cmd-card"><b>/pduty</b> — 切换执勤状态</div>
          <div class="cmd-card"><b>/panic</b> — 发送紧急求助信号</div>
          <div class="cmd-card"><b>/backup</b> — 请求支援</div>
          <div class="cmd-card"><b>/els</b> — 控制警车灯光</div>

          <h2>医疗职业</h2>
          <div class="cmd-card"><b>/medicmenu</b> — 打开医疗工作菜单</div>

          <h2>汽修职业</h2>
          <div class="cmd-card"><b>/fixc</b> — 修理附近车辆</div>
          <div class="cmd-card"><b>/mecwrite</b> — 写入待确认的改装订单</div>
          <div class="cmd-card"><b>/mecorders</b> — 查看待写入改装订单</div>

          <h2>伐木工</h2>
          <div class="cmd-card"><b>/lumberjackpanel</b> — 打开伐木工面板</div>

          <h2>搬货工</h2>
          <div class="cmd-card"><b>/hw</b> — 打开搬货工作 UI 面板</div>


          <h2>公交车司机</h2>
          <div class="cmd-card"><b>/closebusui</b> — 关闭公交调度界面</div>

          <h2>职业通用</h2>
          <div class="cmd-card"><b>/job</b> — 查看当前职业</div>
        `
      },
      {
        title: "按键操作指南",
        content: `
          <h2>基础操作按键</h2>
          <table class="wiki-table">
            <thead><tr><th>按键</th><th>功能</th></tr></thead>
            <tbody>
              <tr><td><span class="key-combo"><span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span></span></td><td>移动</td></tr>
              <tr><td><span class="key xwide">鼠标</span></td><td>视角控制</td></tr>
              <tr><td><span class="key wide">Shift</span></td><td>奔跑/加速</td></tr>
              <tr><td><span class="key wide">Ctrl</span></td><td>蹲下</td></tr>
              <tr><td><span class="key wide">空格</span></td><td>跳跃</td></tr>
              <tr><td><span class="key">F</span></td><td>进入/离开车辆、进入房产</td></tr>
              <tr><td><span class="key">E</span></td><td>交互（拾取、对话、操作等）</td></tr>
            </tbody>
          </table>

          <h2>功能快捷键</h2>
          <table class="wiki-table">
            <thead><tr><th>按键</th><th>功能</th></tr></thead>
            <tbody>
              <tr><td><span class="key">T</span></td><td>打开聊天框</td></tr>
              <tr><td><span class="key">F1</span></td><td>打开手机</td></tr>
              <tr><td><span class="key">F2</span></td><td>打开背包</td></tr>
              <tr><td><span class="key">F3</span></td><td>打开动作/表情菜单</td></tr>
              <tr><td><span class="key">F6</span></td><td>打开职业工作菜单</td></tr>
              <tr><td><span class="key">F10</span></td><td>打开在线玩家列表</td></tr>
              <tr><td><span class="key">U</span></td><td>锁定/解锁车辆</td></tr>
              <tr><td><span class="key wide">Alt</span></td><td>小眼睛（自由视角）</td></tr>
              <tr><td><span class="key">Y</span></td><td>穿脱衣服</td></tr>
              <tr><td><span class="key">I</span></td><td>HUD 设置</td></tr>
              <tr><td><span class="key">X</span></td><td>举手投降</td></tr>
              <tr><td><span class="key">N</span></td><td>开启/关闭麦克风</td></tr>
              <tr><td><span class="key-combo"><span class="key">←</span><span class="key">→</span></span></td><td>车辆左右转向灯</td></tr>
            </tbody>
          </table>

          <h2>车辆操作</h2>
          <table class="wiki-table">
            <thead><tr><th>按键</th><th>功能</th></tr></thead>
            <tbody>
              <tr><td><span class="key">F</span></td><td>进入/离开车辆</td></tr>
              <tr><td><span class="key">W</span>/<span class="key">S</span></td><td>加速/刹车</td></tr>
              <tr><td><span class="key">A</span>/<span class="key">D</span></td><td>左右转向</td></tr>
              <tr><td><span class="key wide">空格</span></td><td>手刹</td></tr>
              <tr><td><span class="key">U</span></td><td>锁车/解锁</td></tr>
              <tr><td><span class="key-combo"><span class="key">←</span><span class="key">→</span></span></td><td>转向灯</td></tr>
              <tr><td><span class="key">H</span></td><td>喇叭</td></tr>
            </tbody>
          </table>

          <h2>战斗操作</h2>
          <table class="wiki-table">
            <thead><tr><th>按键</th><th>功能</th></tr></thead>
            <tbody>
              <tr><td><span class="key xwide">鼠标左键</span></td><td>攻击/射击</td></tr>
              <tr><td><span class="key xwide">鼠标右键</span></td><td>瞄准</td></tr>
              <tr><td><span class="key">R</span></td><td>换弹</td></tr>
              <tr><td><span class="key">Q</span></td><td>躲进掩体</td></tr>
              <tr><td><span class="key wide">Tab</span></td><td>切换武器</td></tr>
              <tr><td><span class="key">X</span></td><td>举手投降</td></tr>
            </tbody>
          </table>

          <h2>其他按键</h2>
          <table class="wiki-table">
            <thead><tr><th>按键</th><th>功能</th></tr></thead>
            <tbody>
              <tr><td><span class="key wide">ESC</span></td><td>打开暂停菜单/返回</td></tr>
              <tr><td><span class="key">F8</span></td><td>打开 FiveM 控制台（输入 connect 链接进服）</td></tr>
            </tbody>
          </table>
          <div class="info-box">提示：部分按键可能因配置不同而有差异，以游戏内实际设置为准。可在设置中自定义按键绑定。</div>
        `
      },
    ],
  },
];
