/* GeoGebra 场景：用嵌入 API 建同题模型，靠对象属性做高亮，滑块驱动动画 */
;(function () {
  window.__SCENES = window.__SCENES || {}

  window.__SCENES.geogebra = {
    mount: function (stage, ready) {
      var id = 'ggb-' + Math.random().toString(36).slice(2, 8)
      stage.insertAdjacentHTML('beforeend', '<div class="board ggb-board" id="' + id + '"></div>')
      var host = stage.querySelector('#' + id)

      var api = null
      var raf = 0
      var done = false

      function stop() {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
      }

      // 建模型：B、C 固定，A 落在 BC 中垂线上，可沿中垂线拖动
      function setup(ggb) {
        var cmds = [
          'B=(0,0)',
          'C=(6,0)',
          'bc=Segment(B,C)',
          'f=PerpendicularBisector(bc)',
          'A=Point(f)',
          'D=Midpoint(bc)',
          'ab=Segment(A,B)',
          'ac=Segment(A,C)',
          'ad=Segment(A,D)',
          'a1=Angle(B,A,D)',
          'a2=Angle(D,A,C)',
          'a3=Angle(A,D,C)',
          't=Slider(0,1,0.05)',
          'P=D+t*(A-D)',
          'ap=Segment(D,P)',
          'SetFixed(B,true)',
          'SetFixed(C,true)',
          'SetFixed(D,true)',
        ]
        cmds.forEach(function (c) {
          ggb.evalCommand(c)
        })

        ggb.setAxesVisible(false, false)
        ggb.setGridVisible(false)
        ggb.setCoordSystem(-1.2, 7.2, -1.4, 5.6)
        ggb.setCoords('A', 3, 4)
        ggb.setVisible('f', false)
        ggb.setVisible('t', false)
        ggb.setVisible('P', false)
        ggb.setVisible('ap', false)
        ggb.setLabelVisible('f', false)
        ggb.setLabelVisible('t', false)
        ggb.setLabelVisible('bc', false)
        ggb.setLabelVisible('ab', false)
        ggb.setLabelVisible('ac', false)
        ggb.setLabelVisible('ad', false)
        ggb.setLabelVisible('a1', false)
        ggb.setLabelVisible('a2', false)
        ggb.setLabelVisible('a3', false)

        // 主色与初始角度样式
        ;['ab', 'ac', 'bc'].forEach(function (n) {
          ggb.setColor(n, 37, 54, 184)
          ggb.setLineThickness(n, 5)
        })
        ggb.setColor('ad', 184, 190, 214)
        ggb.setLineThickness('ad', 3)
        ggb.setLineStyle('ad', 1)
        ;['a1', 'a2', 'a3'].forEach(function (n) {
          ggb.setColor(n, 184, 190, 214)
          ggb.setLineThickness(n, 3)
          ggb.setFilling(n, 0)
        })
        ;['A', 'B', 'C'].forEach(function (n) {
          ggb.setColor(n, 37, 54, 184)
          ggb.setPointSize(n, 5)
        })
        ggb.setColor('D', 184, 190, 214)
        ggb.setPointSize('D', 4)

        api = ggb
        if (!done) {
          done = true
          requestAnimationFrame(function () {
            requestAnimationFrame(ready)
          })
        }
      }

      function highlight() {
        if (!api) return
        ;['ab', 'ac'].forEach(function (n) {
          api.setColor(n, 255, 138, 61)
          api.setLineThickness(n, 8)
        })
        api.setColor('ad', 255, 138, 61)
        api.setLineThickness('ad', 6)
        ;['a1', 'a2', 'a3'].forEach(function (n) {
          api.setColor(n, 255, 138, 61)
          api.setLineThickness(n, 3)
          api.setFilling(n, 0.3)
        })
      }

      function animate() {
        if (!api) return
        stop()
        api.setVisible('ap', true)
        var start = performance.now()
        var dur = 900
        function step(now) {
          var k = Math.min(1, (now - start) / dur)
          api.setValue('t', k)
          if (k < 1) {
            raf = requestAnimationFrame(step)
          } else {
            raf = 0
            api.setVisible('ap', false)
            highlight()
          }
        }
        raf = requestAnimationFrame(step)
      }

      function reset() {
        if (!api) return
        stop()
        api.setValue('t', 0)
        api.setVisible('ap', false)
        api.setCoords('A', 3, 4)
        ;['ab', 'ac', 'bc'].forEach(function (n) {
          api.setColor(n, 37, 54, 184)
          api.setLineThickness(n, 5)
        })
        api.setColor('ad', 184, 190, 214)
        api.setLineThickness('ad', 3)
        ;['a1', 'a2', 'a3'].forEach(function (n) {
          api.setColor(n, 184, 190, 214)
          api.setFilling(n, 0)
        })
      }

      var params = {
        appName: 'geometry',
        width: host.clientWidth || 480,
        height: host.clientHeight || 320,
        showToolBar: false,
        showAlgebraInput: false,
        showMenuBar: false,
        showResetIcon: false,
        enableRightClick: false,
        enableLabelDrags: false,
        showZoomButtons: false,
        showPerspectiveBar: false,
        showSideBar: false,
        language: 'en',
        borderColor: '#fbfcff',
        appletOnLoad: setup,
      }

      try {
        var applet = new GGBApplet(params, true)
        applet.inject(id)
      } catch (e) {
        console.warn('[geometry-showcase] GeoGebra 注入失败', e)
      }

      return { highlight: highlight, animate: animate, reset: reset }
    },
  }
})()
