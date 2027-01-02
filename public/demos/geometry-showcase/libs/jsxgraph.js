/* JSXGraph 场景：等腰三角形三线合一（AB=AC=5，BC=6，D 为 BC 中点） */
;(function () {
  window.__SCENES = window.__SCENES || {}

  window.__SCENES.jsxgraph = {
    mount: function (stage, ready) {
      stage.insertAdjacentHTML('beforeend', '<div id="jx-board" class="board"></div>')

      var C_MAIN = '#2536b8'
      var C_HL = '#ff8a3d'
      var C_MUTED = '#b8bed6'
      var C_ARC = '#d5d9e8'

      var board = JXG.JSXGraph.initBoard('jx-board', {
        boundingbox: [-1.3, 6.2, 7.3, -1.8],
        axis: false,
        showNavigation: false,
        showCopyright: false,
        keepaspectratio: true,
        pan: { enabled: false },
        zoom: { enabled: false },
      })

      // 顶点：B、C 固定，A 约束在中垂线上滑动，拖动后 AB=AC 仍成立
      var B = board.create('point', [0, 0], {
        name: 'B',
        size: 4,
        fixed: true,
        label: { offset: [-18, -16] },
      })
      var C = board.create('point', [6, 0], {
        name: 'C',
        size: 4,
        fixed: true,
        label: { offset: [10, -16] },
      })
      var axis = board.create('line', [[3, -4], [3, 9]], { visible: false })
      var A = board.create('glider', [3, 4, axis], {
        name: 'A',
        size: 4,
        label: { offset: [10, 8] },
      })
      var D = board.create('midpoint', [B, C], {
        name: 'D',
        size: 3,
        label: { offset: [8, -18] },
        strokeColor: C_MUTED,
        fillColor: C_MUTED,
      })

      var ab = board.create('segment', [A, B], { strokeColor: C_MAIN, strokeWidth: 3, highlight: false })
      var ac = board.create('segment', [A, C], { strokeColor: C_MAIN, strokeWidth: 3, highlight: false })
      var bc = board.create('segment', [B, C], { strokeColor: C_MAIN, strokeWidth: 3, highlight: false })
      var ad = board.create('segment', [A, D], {
        strokeColor: C_MUTED,
        strokeWidth: 2.5,
        dash: 2,
        highlight: false,
      })

      // 辅助点：沿某条边固定距离处的隐形点，用于自绘角标记
      function helper(fx, fy) {
        return board.create('point', [fx, fy], { visible: false, fixed: true, name: '' })
      }
      function dir(from, to) {
        return function () {
          var dx = to.X() - from.X()
          var dy = to.Y() - from.Y()
          var d = Math.sqrt(dx * dx + dy * dy) || 1
          return [dx / d, dy / d]
        }
      }
      function along(from, to, dist) {
        var d = dir(from, to)
        return helper(
          function () {
            return from.X() + d()[0] * dist
          },
          function () {
            return from.Y() + d()[1] * dist
          },
        )
      }

      var angB = board.create('arc', [B, along(B, C, 0.55), along(B, A, 0.55)], {
        strokeColor: C_ARC,
        strokeWidth: 2,
        fillColor: C_HL,
        fillOpacity: 0,
        highlight: false,
      })
      var angC = board.create('arc', [C, along(C, A, 0.55), along(C, B, 0.55)], {
        strokeColor: C_ARC,
        strokeWidth: 2,
        fillColor: C_HL,
        fillOpacity: 0,
        highlight: false,
      })

      // 直角标记：D 处的小方块，用三段折线自绘
      var s = 0.34
      var dA = dir(D, A)
      var dC = dir(D, C)
      var rightA = helper(
        function () {
          return D.X() + dA()[0] * s
        },
        function () {
          return D.Y() + dA()[1] * s
        },
      )
      var rightCorner = helper(
        function () {
          return D.X() + dA()[0] * s + dC()[0] * s
        },
        function () {
          return D.Y() + dA()[1] * s + dC()[1] * s
        },
      )
      var rightC = helper(
        function () {
          return D.X() + dC()[0] * s
        },
        function () {
          return D.Y() + dC()[1] * s
        },
      )
      var rightAngle = [
        board.create('segment', [rightA, rightCorner], { strokeColor: C_ARC, strokeWidth: 2, highlight: false }),
        board.create('segment', [rightCorner, rightC], { strokeColor: C_ARC, strokeWidth: 2, highlight: false }),
      ]

      // 辅助线生长动画：从 D 长到 A
      var grow = board.create('point', [3, 0], { visible: false, fixed: true, name: '' })
      var growSeg = board.create('segment', [D, grow], {
        strokeColor: C_HL,
        strokeWidth: 4,
        visible: false,
        highlight: false,
      })

      var raf = 0

      function stop() {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
      }

      function highlight() {
        ab.setAttribute({ strokeColor: C_HL, strokeWidth: 6 })
        ac.setAttribute({ strokeColor: C_HL, strokeWidth: 6 })
        ad.setAttribute({ strokeColor: C_HL, strokeWidth: 5, dash: 0 })
        angB.setAttribute({ fillOpacity: 0.28, strokeColor: C_HL })
        angC.setAttribute({ fillOpacity: 0.28, strokeColor: C_HL })
        rightAngle.forEach(function (seg) {
          seg.setAttribute({ strokeColor: C_HL, strokeWidth: 3 })
        })
        board.update()
      }

      function animate() {
        stop()
        growSeg.setAttribute({ visible: true })
        var start = performance.now()
        var dur = 900
        function step(now) {
          var k = Math.min(1, (now - start) / dur)
          var ax = A.X()
          var ay = A.Y()
          var dx = D.X()
          var dy = D.Y()
          grow.setPosition(JXG.COORDS_BY_USER, [dx + (ax - dx) * k, dy + (ay - dy) * k])
          board.update()
          if (k < 1) {
            raf = requestAnimationFrame(step)
          } else {
            raf = 0
            growSeg.setAttribute({ visible: false })
            highlight()
          }
        }
        raf = requestAnimationFrame(step)
      }

      function reset() {
        stop()
        growSeg.setAttribute({ visible: false })
        A.setPosition(JXG.COORDS_BY_USER, [3, 4])
        ab.setAttribute({ strokeColor: C_MAIN, strokeWidth: 3 })
        ac.setAttribute({ strokeColor: C_MAIN, strokeWidth: 3 })
        ad.setAttribute({ strokeColor: C_MUTED, strokeWidth: 2.5, dash: 2 })
        angB.setAttribute({ fillOpacity: 0, strokeColor: C_ARC })
        angC.setAttribute({ fillOpacity: 0, strokeColor: C_ARC })
        rightAngle.forEach(function (seg) {
          seg.setAttribute({ strokeColor: C_ARC, strokeWidth: 2 })
        })
        board.update()
      }

      board.update()
      requestAnimationFrame(function () {
        requestAnimationFrame(ready)
      })

      return { highlight: highlight, animate: animate, reset: reset }
    },
  }
})()
