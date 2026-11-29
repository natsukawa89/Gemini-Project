# Gemini 4 Neon · 立体书宣传短片 (1080×1080, 14.0s)

参考 [`nolangz/popup-book-constraints`](https://github.com/nolangz/popup-book-constraints) 的手工定格立体书（Stop-Motion Pop-Up Book）美学制作的 **1080×1080 / 14.0 秒** Gemini 4 Neon 宣传短片。

## 成品输出

- 成片视频：`renders/gemini-4-neon-1080x1080.mp4`（1080×1080，24 fps，H.264 `yuv420p`，48 kHz 立体声 AAC，14.00 秒）
- 关键帧预览：`renders/keyframes/frame_*.png`
- 音频分轨：`assets/audio/{foley,musicbox,mix}.wav`

## 工程结构

- `index.html` — 1080×1080 主合成页（Three.js 3D 纸艺舞台 + 手撕纸条定格字幕）
- `src/timeline.js` — 画面机关、镜头机位、字幕与音频共用的唯一时间轴真源（14.0s）
- `src/art.js` & `src/paper.js` — 程序化手剪纸纹、贴纸白边、烫金布面封面、百叶窗翻转画幅、纸艺立牌
- `src/handmade.js` — 五维定格手工层（TIME 12 fps 一拍二不规则节奏、SPACE 手放微抖、FORM 边缘颤动、MATTER 颗粒+16采样景深散景、LIGHT 曝光微闪）
- `src/scene.js` — Three.js 3D 立体书机械结构与灯光渲染
- `scripts/sound.mjs` — 纯 Node 程序化合成纸艺拟音（拉条、翻页、爆开、折页、百叶窗、木击）+ 八音盒配乐
- `scripts/fetch-fonts.mjs` — 按文案字符集拉取子集化中英文字体（Noto Serif SC / Long Cang / Special Elite）
- `scripts/render.mjs` — 无头 Chrome 逐帧渲染并经 FFmpeg 封装 MP4
- `scripts/preview.mjs` — 本地浏览器交互预览服务

## 常用命令

```bash
npm run preview   # 本地浏览器实时预览（http://127.0.0.1:4173/?autoplay=1）
npm run sound     # 重新合成音频分轨与混音（assets/audio/*.wav）
npm run fonts     # 修改文案后重新拉取子集字体
npm run render    # 重新渲染 1080×1080 MP4 至 renders/gemini-4-neon-1080x1080.mp4
```
