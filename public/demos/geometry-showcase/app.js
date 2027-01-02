/* 几何方案实测：按需加载 CDN → 挂载场景 → 记录首帧耗时 */
;(function () {
  // 方案清单：CDN 均走 jsDelivr / 官方地址，不写入 package.json
  var LIBS = [
    {
      key: 'jsxgraph',
      name: 'JSXGraph',
      version: '1.14.4',
      cdn: 'https://cdn.jsdelivr.net/npm/jsxgraph@1.14.4/distrib/jsxgraphcore.js',
      css: 'https://cdn.jsdelivr.net/npm/jsxgraph@1.14.4/distrib/jsxgraph.css',
      scene: './libs/jsxgraph.js',
      scores: { highlight: 5, animate: 4, interact: 5 },
      notes: {
        highlight: '元素属性直改颜色与线宽，角度可填充',
        animate: '内置 animation 补间与拖拽事件',
        interact: 'glider 约束点，沿路径拖动',
      },
    },
    {
      key: 'geogebra',
      name: 'GeoGebra',
      version: '5.4.936',
      cdn: 'https://www.geogebra.org/apps/deployggb.js',
      scene: './libs/geogebra.js',
      scores: { highlight: 5, animate: 5, interact: 5 },
      notes: {
        highlight: 'setColor / setLineThickness 全量控制',
        animate: '原生滑块动画，几何对象自动重算',
        interact: '点可沿对象滑动，拖拽即重算',
      },
    },
    {
      key: 'paper',
      name: 'Paper.js',
      version: '0.12.18',
      cdn: 'https://cdn.jsdelivr.net/npm/paper@0.12.18/dist/paper-core.min.js',
      scene: './libs/paper.js',
      scores: { highlight: 3, animate: 3, interact: 3 },
      notes: {
        highlight: '只给样式接口，等长标记与角度弧要自己画',
        animate: 'view.onFrame 逐帧回调，补间自写',
        interact: '拖拽命中与坐标约束全要自己实现',
      },
    },
  ]

  var grid = document.getElementById('grid')
  var benchList = document.getElementById('bench-list')
  var cards = {}

  // ---------- 工具 ----------
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script')
      s.src = src
      s.async = true
      s.onload = function () {
        resolve()
      }
      s.onerror = function () {
        reject(new Error('资源加载失败: ' + src))
      }
      document.head.appendChild(s)
    })
  }

  function loadCss(href) {
    return new Promise(function (resolve) {
      var l = document.createElement('link')
      l.rel = 'stylesheet'
      l.href = href
      l.onload = function () {
        resolve()
      }
      l.onerror = function () {
        resolve()
      }
      document.head.appendChild(l)
    })
  }

  function twoFrames(fn) {
    requestAnimationFrame(function () {
      requestAnimationFrame(fn)
    })
  }

  function dots(score) {
    var html = ''
    for (var i = 1; i <= 5; i++) {
      html += '<i class="' + (i <= score ? 'on' : '') + '"></i>'
    }
    return html
  }

  // ---------- 渲染骨架 ----------
  function buildCard(lib) {
    var card = document.createElement('article')
    card.className = 'card'
    card.dataset.lib = lib.key
    card.innerHTML =
      '<div class="card-head">' +
      '<span class="state"></span>' +
      '<h2>' + lib.name + '</h2>' +
      '<span class="ver">' + lib.version + '</span>' +
      '</div>' +
      '<div class="stage"><div class="loading">加载中</div></div>' +
      '<div class="tools">' +
      '<button data-act="highlight" disabled>高亮</button>' +
      '<button data-act="animate" disabled>动画</button>' +
      '<button data-act="reset" disabled>重置</button>' +
      '</div>' +
      '<dl class="skills">' +
      '<div title="CDN 加载到首帧完成"><dt>加载</dt><dd data-first>—</dd></div>' +
      '<div title="' + lib.notes.highlight + '"><dt>高亮</dt><dd class="dots">' + dots(lib.scores.highlight) + '</dd></div>' +
      '<div title="' + lib.notes.animate + '"><dt>动画</dt><dd class="dots">' + dots(lib.scores.animate) + '</dd></div>' +
      '<div title="' + lib.notes.interact + '"><dt>交互</dt><dd class="dots">' + dots(lib.scores.interact) + '</dd></div>' +
      '</dl>'
    return card
  }

  function buildBenchRow(lib) {
    var li = document.createElement('li')
    li.className = 'bench-row'
    li.dataset.lib = lib.key
    li.innerHTML =
      '<span class="bench-name">' + lib.name + '</span>' +
      '<span class="bench-track"><span class="bench-fill"></span></span>' +
      '<span class="bench-ms">—</span>'
    benchList.appendChild(li)
    return li
  }

  // ---------- 加载与计时 ----------
  function boot(card, lib, benchRow) {
    var stage = card.querySelector('.stage')
    var buttons = card.querySelectorAll('.tools button')
    var firstLabel = card.querySelector('[data-first]')
    var t0 = performance.now()

    loadCss(lib.css)
      .then(function () {
        return loadScript(lib.cdn)
      })
      .then(function () {
        return loadScript(lib.scene)
      })
      .then(function () {
        var scene = window.__SCENES && window.__SCENES[lib.key]
        if (!scene) throw new Error('场景未注册')
        return new Promise(function (resolve, reject) {
          var timer = setTimeout(function () {
            reject(new Error('首帧超时'))
          }, 60000)
          var api = scene.mount(stage, function () {
            clearTimeout(timer)
            resolve(api)
          })
        })
      })
      .then(function (api) {
        var ms = Math.round(performance.now() - t0)
        card.classList.add('is-ready')
        firstLabel.textContent = ms + ' ms'
        updateBench(lib, benchRow, ms)
        buttons.forEach(function (b) {
          b.disabled = false
        })
        card.querySelector('[data-act="highlight"]').onclick = function () {
          api.highlight()
        }
        card.querySelector('[data-act="animate"]').onclick = function () {
          api.animate()
        }
        card.querySelector('[data-act="reset"]').onclick = function () {
          api.reset()
          api.highlight()
        }
      })
      .catch(function (err) {
        card.classList.add('is-error')
        firstLabel.textContent = '失败'
        console.warn('[geometry-showcase] ' + lib.name + ' 加载失败：', err && err.message)
      })
  }

  var measured = []
  function updateBench(lib, row, ms) {
    measured.push({ key: lib.key, ms: ms })
    var max = measured.reduce(function (a, b) {
      return Math.max(a, b.ms)
    }, 1)
    var best = measured.reduce(function (a, b) {
      return a.ms <= b.ms ? a : b
    })
    // 每次有新数据，重算全部条形，保证比例一致
    measured.forEach(function (m) {
      var el = benchList.querySelector('[data-lib="' + m.key + '"]')
      if (!el) return
      el.querySelector('.bench-fill').style.width = Math.max(4, (m.ms / max) * 100) + '%'
      el.querySelector('.bench-ms').textContent = m.ms + ' ms'
      el.classList.toggle('is-best', m.key === best.key && measured.length > 1)
    })
  }

  // ---------- 启动 ----------
  LIBS.forEach(function (lib) {
    var card = buildCard(lib)
    grid.appendChild(card)
    var row = buildBenchRow(lib)
    cards[lib.key] = { card: card, row: row, started: false }
  })

  // 进入视口再拉 CDN，保证首屏只有页面本身
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return
        var lib = LIBS.find(function (l) {
          return l.key === entry.target.dataset.lib
        })
        var slot = cards[lib.key]
        if (slot.started) return
        slot.started = true
        observer.unobserve(entry.target)
        boot(slot.card, lib, slot.row)
      })
    },
    { rootMargin: '200px 0px' },
  )

  LIBS.forEach(function (lib) {
    observer.observe(cards[lib.key].card)
  })
})()
