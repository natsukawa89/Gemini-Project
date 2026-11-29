# Project2 · 星光圣殿（HD-2D 3D 肉鸽幸存者）

以 **三位 8 方向像素主角（极其猫 · 大肥鱼 · Claude酱）** 打造的 **《潜水员戴夫》式 HD-2D × 3D 肉鸽打怪游戏**——支持像素风三角色选人界面与专属初始被动/主题像素魔法特效，融合全套像素 RPG 界面、运行时 3D→像素烘焙怪物军团、360° 真实月光像素剪影影子、柔和均衡的哥特地牢光影、经 `vibe-motion/sound` 精选混音的 17 轨 CC0 音效/BGM，以及三选一肉鸽流派构筑。

## 运行方式

### 方式一：一键离线启动（推荐）
直接双击打开 [`starlight-sanctuary.html`](./starlight-sanctuary.html) 即可在 Chrome / Safari / Edge 中**零服务器、零网络、零依赖**畅玩完整版（单文件内嵌 Three.js、全部 3 位 8 向像素角色、7 类预烘焙像素怪物、17 个 3D 场景模型、17 轨 CC0 音效/BGM 与像素字体）。

### 方式二：本地开发与重新打包
```bash
npm install
npm run preview           # 本地开发预览 http://127.0.0.1:4174/
npm run build:standalone  # 重新生成一键启动单文件 starlight-sanctuary.html
```

## 核心操作
- `W A S D` / 方向键：跟随镜头 8 方向自由移动
- `Q` / `E`（或鼠标右键拖动）：旋转 3D 镜头视角，角色像素精灵随视角夹角实时切换 8 向朝向（`R` 重置视角）
- `Shift` / `K`：**星影闪避**（高速位移 + 无敌帧 + 紫色像素残影；升级「猫步疾风」后可留下星光爆裂印记）
- `Space` / `J` / 鼠标左键：**星辰爆发**（播放 8 帧星辰施法动画 + 范围击退冲击波 + 清除弹幕 + 环形星弹）
- 升级选卡：点击或按 `1` / `2` / `3`
- `M`：静音 / 开启音效与星辰音乐盒 BGM · 右上角按钮可随时切换至 **8 向像素精灵检视器**

## 游戏内容
- **6 类 3D 怪物与双 Boss**：骷髅喽啰（破土而出动画）、暗影盗贼、重装骷髅、骸骨法师（远程紫球弹幕）、贪婪宝箱怪（精英，必掉黄金遗物宝箱）、第 3 波小 Boss「骸骨大魔导·瑟拉」、第 5 波最终 Boss「星骸巨龙·阿斯特拉」（龙炎扇形弹幕 + 红色预警陨石轰炸 + 召唤喽啰），击败后可进入无尽星域模式。
- **9 种肉鸽技能与祝福**：星辉飞弹、星环星刃、天穹星陨、紫电星链、寒星结界、星辰新星·极、猫步疾风、星瞳暴击 & 磁引、星露祝福。

## CC0 开源资产来源
- **主角精灵**：由原画三视图通过 PixelLab Pro + PixMiniMax 生成（64×64，8 向立绘 + 224 帧动作）
- **3D 地牢场景**：[KayKit Dungeon Remastered 1.0](https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0)（CC0）
- **3D 骨骼动画骷髅怪物**：[KayKit Character Pack: Skeletons 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0)（CC0）
- **3D 奇幻道具与精英/Boss 模型**：[Grab3D](https://grab3d.com/)（`mimic-chest`, `low-poly-dragon`, `energy-crystal`, `fairy-lantern`, `glowing-mushroom-log`，CC0）
- **1K PBR 石砖地面贴图**：[Poly Haven](https://polyhaven.com/)（`cobblestone_floor_08` Diffuse / Normal / Roughness，CC0）
- **游戏音效**：[Freesound](https://freesound.org/)（CC0 许可精选音效）
