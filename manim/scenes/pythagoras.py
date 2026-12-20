"""
勾股定理的面积拼图证明：以三边为边长的三个正方形。
渲染：manim -qm manim/scenes/pythagoras.py PythagorasScene
"""

from manim import *

FONT = "Noto Sans CJK SC"
SIDE_A = "#12B76A"
SIDE_B = "#FF8A3D"
SIDE_C = "#3F5BFF"


class PythagorasScene(Scene):
    def construct(self):
        a, b = 2.2, 3.0
        c = (a * a + b * b) ** 0.5

        # 直角顶点在原点，两直角边分别沿 x 轴正方向与 y 轴正方向
        A = np.array([0, 0, 0])
        B = np.array([a, 0, 0])
        C = np.array([0, b, 0])

        triangle = Polygon(A, B, C, color=WHITE, stroke_width=3, fill_opacity=0.08)
        square_a = Polygon(
            A, B, B + DOWN * a, A + DOWN * a,
            color=SIDE_A, stroke_width=2.5, fill_color=SIDE_A, fill_opacity=0.28,
        )
        square_b = Polygon(
            A, A + LEFT * b, C + LEFT * b, C,
            color=SIDE_B, stroke_width=2.5, fill_color=SIDE_B, fill_opacity=0.28,
        )
        offset = np.array([b, a, 0])
        square_c = Polygon(
            B, C, C + offset, B + offset,
            color=SIDE_C, stroke_width=2.5, fill_color=SIDE_C, fill_opacity=0.28,
        )

        group = VGroup(square_c, square_b, square_a, triangle)
        group.scale_to_fit_height(5.6).move_to(DOWN * 0.55 + LEFT * 0.35)

        label_a = Text(f"a² = {a * a:.2f}", font=FONT, font_size=22, color=SIDE_A)
        label_a.move_to(square_a.get_center())
        label_b = Text(f"b² = {b * b:.2f}", font=FONT, font_size=22, color=SIDE_B)
        label_b.move_to(square_b.get_center())
        label_c = Text(f"c² = {c * c:.2f}", font=FONT, font_size=22, color=SIDE_C)
        label_c.move_to(square_c.get_center())

        title = Text("勾股定理：a² + b² = c²", font=FONT, font_size=34).to_edge(UP, buff=0.25)
        subtitle = Text("以三边为边长作正方形，两个小正方形面积之和等于大正方形面积", font=FONT, font_size=20, color=GREY_B)
        subtitle.next_to(title, DOWN, buff=0.12)

        self.play(Write(title), FadeIn(subtitle), run_time=1.0)
        self.play(Create(triangle), run_time=1.0)
        self.play(Create(square_a), FadeIn(label_a), run_time=0.8)
        self.play(Create(square_b), FadeIn(label_b), run_time=0.8)
        self.play(Create(square_c), FadeIn(label_c), run_time=0.8)
        self.wait(0.4)

        equation = Text(
            f"{a * a:.2f} + {b * b:.2f} = {c * c:.2f}",
            font=FONT,
            font_size=28,
            color=YELLOW,
        ).to_edge(DOWN, buff=0.35)
        self.play(FadeIn(equation, shift=UP * 0.2), run_time=0.8)

        self.play(
            Indicate(square_a, color=SIDE_A, scale_factor=1.04),
            Indicate(square_b, color=SIDE_B, scale_factor=1.04),
            run_time=1.2,
        )
        self.play(Indicate(square_c, color=SIDE_C, scale_factor=1.04), run_time=1.2)
        self.wait(1.4)
