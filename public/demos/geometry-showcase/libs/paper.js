/* Paper.js 场景：只提供绘图原语，等长标记、角度弧、拖拽约束均自行实现 */
;(function () {
  window.__SCENES = window.__SCENES || {}

  window.__SCENES.paper = {
    mount: function (stage, ready) {
      stage.insertAdjacentHTML('beforeend', '<canvas class="board" id="pp-board" resize></canvas>')
      var canvas = stage.querySelector('canvas')

      paper.setup(canvas)

      var C_MAIN = '#2536b8'
      var C_HL = '#ff8a3d'
      var C_MUTED = '#b8bed6'
      var C_INK = '#344054'

      // 模型坐标（0..6, 0..4）→ 画布坐标
      var M = { s: 40, ox: 0, oy: 0 }
      var state = {
        A: { x: 3, y: 4 },
        highlighted: false,
        t: 0,
        animating: false,
      }
      var geo = new paper.Group()
      var handles = new paper.Group()
      var growPath = null

      var B = { x: 0, y: 0 }
      var C = { x: 6, y: 0 }
      var D = { x: 3, y: 0 }

      function fit() {
        var size = paper.view.viewSize
        var s = Math.min((size.width - 70) / 6.4, (size.height - 70) / 4.8)
        M.s = Math.max(18, s)
        M.ox = (size.width - 6 * M.s) / 2
        M.oy = (size.height + 4 * M.s) / 2
      }

      function p(pt) {
        return new paper.Point(M.ox + pt.x * M.s, M.oy - pt.y * M.s)
      }

      function unproject(viewPt) {
        return { x: (viewPt.x - M.ox) / M.s, y: (M.oy - viewPt.y) / M.s }
      }

      function line(a, b, color, width, dash) {
        return new paper.Path.Line({
          from: p(a),
          to: p(b),
          strokeColor: color,
          strokeWidth: width,
          strokeCap: 'round',
          dashArray: dash ? [6, 5] : null,
        })
      }

      // 角度弧：顶点 + 两条边上的点，按角度采样自绘
      function arc(vertex, p1, p2, radius, color, filled) {
        var v = p(vertex)
        var d1 = p(p1).subtract(v).normalize()
        var d2 = p(p2).subtract(v).normalize()
        var diff = d2.angle - d1.angle
        while (diff > 180) diff -= 360
        while (diff < -180) diff += 360
        var pts = []
        for (var i = 0; i <= 24; i++) {
          var ang = d1.angle + (diff * i) / 24
          pts.push(v.add(new paper.Point({ length: radius, angle: ang })))
        }
        var stroke = new paper.Path({
          segments: pts,
          strokeColor: color,
          strokeWidth: 2,
        })
        if (filled) {
          var sector = new paper.Path({
            segments: pts.concat([v]),
            closed: true,
            fillColor: new paper.Color(C_HL),
            strokeColor: null,
          })
          sector.fillColor.alpha = 0.3
          return new paper.Group({ children: [sector, stroke] })
        }
        return stroke
      }

      // 直角标记：自绘两条边
      function rightAngleMark(vertex, p1, p2, size, color, filled) {
        var v = p(vertex)
        var d1 = p(p1).subtract(v).normalize().multiply(size)
        var d2 = p(p2).subtract(v).normalize().multiply(size)
        var path = new paper.Path({
          segments: [v.add(d1), v.add(d1).add(d2), v.add(d2)],
          strokeColor: color,
          strokeWidth: 2,
        })
        if (filled) {
          path.fillColor = new paper.Color(C_HL)
          path.fillColor.alpha = 0.3
          path.closed = true
        }
        return path
      }

      function label(pt, text, dx, dy) {
        var pos = p(pt).add(new paper.Point(dx || 0, dy || 0))
        return new paper.PointText({
          point: pos,
          content: text,
          fontSize: 13,
          fontFamily: 'system-ui, sans-serif',
          fillColor: C_INK,
          justification: 'center',
        })
      }

      function renderGeo() {
        geo.removeChildren()
        var hl = state.highlighted
        var a = state.A

        geo.addChild(line(a, B, hl ? C_HL : C_MAIN, hl ? 5 : 3))
        geo.addChild(line(a, C, hl ? C_HL : C_MAIN, hl ? 5 : 3))
        geo.addChild(line(B, C, C_MAIN, 3))
        // 辅助线：动画中按进度生长
        var hx = D.x + (a.x - D.x) * state.t
        var hy = D.y + (a.y - D.y) * state.t
        geo.addChild(line(D, { x: hx, y: hy }, hl ? C_HL : C_MUTED, hl ? 4 : 2, !hl && state.t === 0))

        geo.addChild(arc(B, a, C, 26, hl ? C_HL : C_MUTED, hl))
        geo.addChild(arc(C, B, a, 26, hl ? C_HL : C_MUTED, hl))
        geo.addChild(rightAngleMark(D, a, C, 14, hl ? C_HL : C_MUTED, hl))

        geo.addChild(label(a, 'A', 0, -18))
        geo.addChild(label(B, 'B', -18, 0))
        geo.addChild(label(C, 'C', 18, 0))
        geo.addChild(label(D, 'D', 0, 18))
      }

      function renderHandles() {
        handles.removeChildren()
        ;[
          { pt: B, fixed: true },
          { pt: C, fixed: true },
          { pt: D, fixed: true },
          { pt: state.A, fixed: false },
        ].forEach(function (item) {
          var dot = new paper.Path.Circle({
            center: p(item.pt),
            radius: item.fixed ? 4 : 6,
            fillColor: item.fixed ? C_MUTED : C_MAIN,
            strokeColor: '#ffffff',
            strokeWidth: 2,
          })
          if (!item.fixed) {
            dot.cursor = 'grab'
            dot.onMouseDrag = function (event) {
              var m = unproject(event.point)
              // 约束在中垂线上，保证 AB=AC
              state.A = { x: 3, y: Math.max(0.8, Math.min(5.2, m.y)) }
              renderGeo()
              dot.position = p(state.A)
            }
          }
          handles.addChild(dot)
        })
      }

      function highlight() {
        state.highlighted = true
        renderGeo()
      }

      function animate() {
        state.animating = true
        state.t = 0
        if (!paper.view.isPlaying || !paper.view.isPlaying()) paper.view.play()
      }

      function reset() {
        state.A = { x: 3, y: 4 }
        state.highlighted = false
        state.animating = false
        state.t = 0
        renderGeo()
        renderHandles()
      }

      fit()
      renderGeo()
      renderHandles()

      paper.view.onResize = function () {
        fit()
        renderGeo()
        renderHandles()
      }

      paper.view.onFrame = function (event) {
        if (!state.animating) return
        state.t = Math.min(1, state.t + event.delta * 1.1)
        if (state.t >= 1) {
          state.animating = false
          state.highlighted = true
        }
        renderGeo()
      }
      paper.view.play()

      requestAnimationFrame(function () {
        requestAnimationFrame(ready)
      })

      return { highlight: highlight, animate: animate, reset: reset }
    },
  }
})()
