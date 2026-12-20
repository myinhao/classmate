"""
二次函数图象：开口方向、对称轴与顶点的动态关系。
渲染：manim -qm manim/scenes/quadratic_function.py QuadraticFunctionScene
"""

from manim import *

FONT = "Noto Sans CJK SC"
CURVE = "#3F5BFF"
ACCENT = "#FF8A3D"


def tick_labels(axes, x_values, y_values, font_size=16):
    """手写刻度文字，避免依赖 LaTeX（DecimalNumber 需要 TeX 环境）"""
    labels = VGroup()
    for x in x_values:
        labels.add(
            Text(str(x), font=FONT, font_size=font_size, color=GREY_B).next_to(
                axes.c2p(x, 0), DOWN, buff=0.12
            )
        )
    for y in y_values:
        labels.add(
            Text(str(y), font=FONT, font_size=font_size, color=GREY_B).next_to(
                axes.c2p(0, y), LEFT, buff=0.1
            )
        )
    return labels


class QuadraticFunctionScene(Scene):
    def construct(self):
        axes = Axes(
            x_range=[-6, 6, 1],
            y_range=[-6, 6, 1],
            x_length=7.4,
            y_length=5.6,
            axis_config={"include_numbers": False, "tip_length": 0.2},
        ).to_edge(DOWN, buff=0.25).shift(RIGHT * 2.1)

        title = Text("二次函数 y = ax² + bx + c", font=FONT, font_size=32).to_edge(UP, buff=0.22)
        hint = Text("a 决定开口方向，顶点式 y = a(x − h)² + k 直接读出顶点", font=FONT, font_size=19, color=GREY_B)
        hint.next_to(title, DOWN, buff=0.1)

        a = ValueTracker(1.0)
        b = ValueTracker(-2.0)
        c = ValueTracker(-2.0)

        def vertex_point():
            av = a.get_value()
            if abs(av) < 1e-3:
                av = 1e-3
            h = -b.get_value() / (2 * av)
            k = c.get_value() - b.get_value() ** 2 / (4 * av)
            return h, k

        parabola = always_redraw(
            lambda: axes.plot(
                lambda x: a.get_value() * x * x + b.get_value() * x + c.get_value(),
                x_range=[-6, 6],
                color=CURVE,
                stroke_width=4,
            )
        )
        vertex_dot = always_redraw(lambda: Dot(axes.c2p(*vertex_point()), color=ACCENT, radius=0.08))
        axis_line = always_redraw(
            lambda: DashedLine(
                axes.c2p(vertex_point()[0], -6),
                axes.c2p(vertex_point()[0], 6),
                color=ACCENT,
                stroke_width=2,
            )
        )
        readout = always_redraw(
            lambda: VGroup(
                Text(f"a = {a.get_value():+.1f}", font=FONT, font_size=22, color=DARK_GREY),
                Text(
                    f"顶点 ({vertex_point()[0]:+.2f}, {vertex_point()[1]:+.2f})",
                    font=FONT,
                    font_size=22,
                    color=ACCENT,
                ),
                Text(
                    f"对称轴 x = {vertex_point()[0]:+.2f}",
                    font=FONT,
                    font_size=20,
                    color=GREY_B,
                ),
            )
            .arrange(DOWN, aligned_edge=LEFT, buff=0.16)
            .to_corner(UL, buff=0.3)
        )

        self.play(Create(axes), Write(title), FadeIn(hint), run_time=1.2)
        self.play(FadeIn(tick_labels(axes, [-4, -2, 2, 4], [-4, -2, 2, 4])), run_time=0.6)
        self.play(Create(parabola), FadeIn(vertex_dot), Create(axis_line), FadeIn(readout), run_time=1.2)
        self.wait(0.4)

        # a 由正变负：开口翻转
        self.play(a.animate.set_value(-0.7), run_time=2.6)
        self.wait(0.4)

        # b、c 改变：顶点沿对称轴移动
        self.play(b.animate.set_value(2.0), c.animate.set_value(1.0), run_time=1.8)
        self.wait(0.3)

        self.play(FadeOut(parabola), FadeOut(vertex_dot), FadeOut(axis_line))
        conclusion = Text(
            "a > 0 开口向上有最小值；a < 0 开口向下有最大值",
            font=FONT,
            font_size=24,
        ).to_edge(DOWN, buff=0.55)
        self.play(FadeIn(conclusion, shift=UP * 0.2), run_time=1.0)
        self.wait(1.2)
