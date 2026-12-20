"""
一次函数图象：k 决定倾斜方向，b 决定上下平移。
渲染：manim -qm manim/scenes/linear_function.py LinearFunctionScene
"""

from manim import *

FONT = "Noto Sans CJK SC"
BLUE_LINE = "#3F5BFF"
ORANGE = "#FF8A3D"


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


class LinearFunctionScene(Scene):
    def construct(self):
        axes = Axes(
            x_range=[-6, 6, 1],
            y_range=[-5, 5, 1],
            x_length=8.2,
            y_length=5.0,
            axis_config={"include_numbers": False, "tip_length": 0.2},
        ).to_edge(DOWN, buff=0.35)

        title = Text("一次函数 y = kx + b", font=FONT, font_size=34).to_edge(UP, buff=0.25)
        hint = Text("k 决定倾斜方向与陡缓，b 决定与 y 轴的交点", font=FONT, font_size=20, color=GREY_B).next_to(title, DOWN, buff=0.12)

        k = ValueTracker(1.0)
        b = ValueTracker(0.0)

        line = always_redraw(
            lambda: axes.plot(
                lambda x: k.get_value() * x + b.get_value(),
                x_range=[-6, 6],
                color=BLUE_LINE,
                stroke_width=4,
            )
        )
        intercept = always_redraw(lambda: Dot(axes.c2p(0, b.get_value()), color=ORANGE, radius=0.07))
        readout = always_redraw(
            lambda: Text(
                f"k = {k.get_value():+.1f}      b = {b.get_value():+.1f}",
                font=FONT,
                font_size=24,
                color=DARK_GREY,
            ).to_corner(UL, buff=0.35)
        )

        self.play(Create(axes), Write(title), FadeIn(hint), run_time=1.2)
        self.play(FadeIn(tick_labels(axes, [-4, -2, 2, 4], [-4, -2, 2, 4])), run_time=0.6)
        self.play(Create(line), FadeIn(intercept), FadeIn(readout), run_time=1.0)
        self.wait(0.4)

        # k 从正变负：倾斜方向反转
        self.play(k.animate.set_value(-1.5), run_time=2.4)
        self.wait(0.3)

        # b 改变：直线上下平移
        self.play(b.animate.set_value(3), run_time=1.6)
        self.play(b.animate.set_value(-2), run_time=1.4)
        self.wait(0.3)

        self.play(FadeOut(line), FadeOut(intercept))
        conclusion = Text("k > 0 时 y 随 x 增大而增大；b 改变只平移不改变倾斜", font=FONT, font_size=24).to_edge(DOWN, buff=0.6)
        self.play(FadeIn(conclusion, shift=UP * 0.2), run_time=1.0)
        self.wait(1.2)
