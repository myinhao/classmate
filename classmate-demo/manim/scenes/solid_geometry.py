"""
立体几何：正方体旋转 + 三视图对照。
渲染：manim -qm manim/scenes/solid_geometry.py SolidGeometryScene
"""

from manim import *

FONT = "Noto Sans CJK SC"


class SolidGeometryScene(ThreeDScene):
    def construct(self):
        self.set_camera_orientation(phi=68 * DEGREES, theta=-52 * DEGREES, zoom=0.85)

        title = Text("立体几何与三视图", font=FONT, font_size=32)
        title.to_corner(UL, buff=0.3)
        hint = Text("主视图 = 从正面看　左视图 = 从左面看　俯视图 = 从上面看", font=FONT, font_size=18, color=GREY_B)
        hint.to_edge(DOWN, buff=0.3)
        self.add_fixed_in_frame_mobjects(title, hint)

        # 右侧固定显示的三视图面板
        panel_bg = RoundedRectangle(width=3.1, height=4.4, corner_radius=0.2, fill_color=WHITE, fill_opacity=0.92, stroke_color=GREY_C)
        panel_bg.to_corner(UR, buff=0.25)
        self.add_fixed_in_frame_mobjects(panel_bg)

        def panel(solid_name, front, left, top, note):
            items = VGroup(
                Text(f"三视图 · {solid_name}", font=FONT, font_size=18, color="#1B2559"),
                Text("主视图", font=FONT, font_size=16, color="#1B2559"),
                front,
                Text("左视图", font=FONT, font_size=16, color="#1B2559"),
                left,
                Text("俯视图", font=FONT, font_size=16, color="#1B2559"),
                top,
                Text(note, font=FONT, font_size=14, color="#344054"),
            ).arrange(DOWN, buff=0.12)
            items.scale(0.9).move_to(panel_bg.get_center())
            return items

        cube = Cube(side_length=2.4, fill_color="#8FA2FF", fill_opacity=0.92, stroke_color="#1B2559", stroke_width=2)
        cube.shift(UP * 0.2)
        cube_panel = panel(
            "正方体",
            Square(side_length=0.42, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            Square(side_length=0.42, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            Square(side_length=0.42, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            "三个视图都是正方形",
        )
        self.add_fixed_in_frame_mobjects(cube_panel)
        self.play(Create(cube), FadeIn(cube_panel), run_time=1.5)
        self.begin_ambient_camera_rotation(rate=0.35)
        self.wait(3.0)
        self.stop_ambient_camera_rotation()
        self.play(FadeOut(cube), FadeOut(cube_panel), run_time=0.8)

        cylinder = Cylinder(
            radius=1.15,
            height=2.3,
            resolution=(48, 12),
            fill_color="#8FA2FF",
            fill_opacity=1,
            stroke_color="#8FA2FF",
            stroke_width=0,
        ).set_shade_in_3d(False)
        cylinder.shift(UP * 0.2)
        cylinder_panel = panel(
            "圆柱",
            Rectangle(width=0.34, height=0.56, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            Rectangle(width=0.34, height=0.56, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            Circle(radius=0.2, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            "俯视图是圆，另两个是矩形",
        )
        self.add_fixed_in_frame_mobjects(cylinder_panel)
        self.play(Create(cylinder), FadeIn(cylinder_panel), run_time=1.4)
        self.begin_ambient_camera_rotation(rate=0.35)
        self.wait(3.0)
        self.stop_ambient_camera_rotation()
        self.play(FadeOut(cylinder), FadeOut(cylinder_panel), run_time=0.8)

        cone = Cone(
            base_radius=1.25,
            height=2.3,
            resolution=(48, 12),
            fill_color="#8FA2FF",
            fill_opacity=1,
            stroke_color="#8FA2FF",
            stroke_width=0,
        ).set_shade_in_3d(False)
        cone.shift(UP * 0.2)
        cone_panel = panel(
            "圆锥",
            Triangle(color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5).scale(0.26),
            Triangle(color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5).scale(0.26),
            Circle(radius=0.2, color="#3F5BFF", stroke_width=2).set_fill("#DFE4FF", 0.5),
            "主视图是三角形，俯视图带圆心",
        )
        self.add_fixed_in_frame_mobjects(cone_panel)
        self.play(Create(cone), FadeIn(cone_panel), run_time=1.4)
        self.begin_ambient_camera_rotation(rate=0.35)
        self.wait(3.0)
        self.stop_ambient_camera_rotation()
        self.wait(0.8)
