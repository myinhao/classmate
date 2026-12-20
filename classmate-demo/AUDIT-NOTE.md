# classmate 前端 demo · 审计包说明

本包用于界面按钮 / 交互审计，包含 classmate 前端 demo 的源码（Vue 3 + TypeScript + Vite）。

## 已包含

- `src/`：全部页面、组件、mock 数据与服务层
- `package.json`、`package-lock.json`、`vite.config.ts`、`tsconfig.json`、`index.html`
- `README.md`、`LICENSE`、`.gitignore`
- `manim/scenes/*.py`、`manim/render.sh`：Manim 场景源码与一键渲染脚本
- `public/mock/homework-paper.svg`：拍照识题页使用的示例作业照片（矢量图）

## 未包含的媒体文件（体积原因）

`public/media/manim/` 下的 Manim 渲染视频与封面 **均未打包**：

| 文件 | 用途 |
| --- | --- |
| `linear-function.mp4` / `.jpg` | 一次函数图象动画（精讲课程「一次函数的图象与性质」） |
| `quadratic-function.mp4` / `.jpg` | 二次函数图象动画（精讲课程「二次函数的图象与性质」） |
| `pythagoras.mp4` / `.jpg` | 勾股定理面积拼图动画（精讲课程「勾股定理」） |
| `solid-geometry.mp4` / `.jpg` | 立体几何与三视图动画（精讲课程「三视图与立体几何直观」） |

页面已做兜底：缺少视频时 `ManimPlayer` 组件显示封面占位与「Manim 视频片段待渲染」提示，
并给出渲染命令，不影响按钮与流程审计。

需要完整演示时，在仓库根目录执行：

```bash
npm install
bash manim/render.sh   # 需先安装 manim（依赖 cairo、pango、ffmpeg），产物输出到 public/media/manim/
npm run dev            # http://localhost:5173/
```

## 同样未包含

- `node_modules/`（依赖，执行 `npm install` 安装）
- `dist/`（构建产物，执行 `npm run build` 生成）
- `media/`（Manim 渲染中间文件）
- `.git/`（版本库元数据）
