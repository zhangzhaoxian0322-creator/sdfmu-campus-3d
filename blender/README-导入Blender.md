# Blender 交接包 · 山一大长城路校区数字孪生

本目录把当前网页里的程序化三维校园导出成了 **GLB（glTF 2.0 二进制）**，可直接导入 Blender 继续完善。  
导出时间：2026-12-16 夜（与网页最新版同源：图书馆主入口朝东、已按 Apple Maps 校核、约 1,349 棵树）。

> 先说清楚：这是一个**示意性程序化模型**的交换文件，不是测绘/摄影测量成果。它适合在 Blender 里继续改体量、换材质、补立面、加真实植被、做渲染，但不能直接当实景扫描或施工图使用。

## 1. 文件清单

| 文件 | 大小 | 内容 |
| --- | --- | --- |
| `sdfmu-campus-architecture.blend` | 约 5.2 MB | **推荐直接用 Blender 4.2+ 打开**。由 architecture GLB 导入并整理：无树版，含总览相机、太阳光、淡蓝天空、米制单位；2,635 个对象 / 2,486 个网格；172 张贴图已打包。可直接编辑/渲染 |
| `sdfmu-campus-with-trees.blend` | 约 5.5 MB | **含树版 .blend**：再加 1,349 棵树（`Trees` 集合，`Tree_round_####` 975、`Tree_pine_####` 158、`Tree_poplar_####` 121、`Tree_willow_####` 95，另 1,349 根树干 `Tree_trunk_####`）；树冠按原始树位 CSV 逐棵上色；5,333 个对象 / 5,184 个网格 / 307 个材质（逐棵上色后）/ 172 张打包贴图 |
| `blender-preview.png` | 约 2.0 MB | 用 `sdfmu-campus-with-trees.blend` 在 Blender 4.2.3 下 Eevee 渲染的 1600×1000 校验图（默认相机/灯光） |
| `sdfmu-campus-architecture.glb` | 约 11.3 MB | 干净 GLB（不含树/城市背景/远山/5km 外围地形）：2,486 个网格、约 7.6 万三角面、264 个材质、172 张内嵌贴图。适合重新导入/转 FBX/OBJ |
| `sdfmu-campus-with-trees.glb` | 约 11.5 MB | 同上 + **1,349 棵实例化树木**（`EXT_mesh_gpu_instancing` 扩展） |
| `tree-positions.csv` | 125 KB | 1,349 个树冠实例的位置、旋转、缩放、颜色；四类树：`Trees_round`/`Trees_pine`/`Trees_poplar`/`Trees_willow` |
| `landmark-anchors.csv` | 5.5 KB | 23 个地标的世界坐标、标注高度、官方平面图百分比、区位说明；做标牌/机位/导览点用 |
| `export-info.json` | — | 导出参数、文件大小、网格/材质/贴图统计、glTF 扩展列表 |
| `import_campus.py` | — | 可选一键导入脚本：导入 GLB、设置米制单位、添加总览相机/太阳光/世界背景并保存 `.blend`；已在 Blender 4.2.3 实测 |

**没有放入**：Apple/Esri 卫星原始图片（版权/条款原因；见第 5 节链接）、官网地图/图书馆外景的额外拷贝（在项目 `public/assets/`，但本交接包的上层资料里也有）、UI/DOM 标签、天空着色器、发光 Sprite、灯光、人流叠加层与拾取面。

### 已做的校验与未做的校验

- 已用 **Khronos glTF Validator** 校验：两份 GLB 均为 **0 errors / 0 warnings**（`with-trees` 的 `EXT_mesh_gpu_instancing` 在校验器中仅提示“不支持校验该扩展”，不是错误）。
- 已用 Three.js 自带 `GLTFExporter` 导出，并在网页里做过 GLB 头/节点/材质/贴图统计；统计写入 `export-info.json`。
- **已在 Blender 4.2.3 LTS 实测导入**（本机 Windows，headless）：
  - architecture GLB → 2,635 个对象 / 2,486 个网格 / 264 个材质 / 172 张图（全部打包），导入约 3.4 s；
  - with-trees GLB → 导入时 5,338 个对象 / 5,184 个网格 / 269 个材质 / 172 张图（全部打包），导入约 4.0 s；`EXT_mesh_gpu_instancing` 被 Blender 展开为可编辑实例（975+158+121+95 个树冠 + 1,349 根树干，数量与 CSV 一致）。
  - 预置 `with-trees.blend` 在导入基础上删除了 5 个原型 Empty，并将树冠逐棵上色，最终为 5,333 个对象 / 5,184 个网格 / 307 个材质 / 172 张打包贴图。
  - `import_campus.py` 已实测成功生成 `.blend`；`blender-preview.png` 是用 with-trees .blend 在其默认相机/灯光下用 Eevee 实际渲染。
  - 预置 `.blend` 在脚本生成基础上额外做了：原型 Empty 清理、树木实例重命名/移入 `Trees` 集合、按 `tree-positions.csv` 为每棵树冠设置独立材质颜色；并把说明写入 `.blend` 内的文本块 `先读我_README`。
- **未做**：未在 macOS/Linux 或其他 Blender 版本上测试；未逐一核对每个建筑细部材质；用其他软件（Unity/Unreal）导入未测试。

## 2. 导入步骤（Blender）

建议 **Blender 4.2 LTS 或更新版本**（已在 4.2.3 LTS 实测；4.0+ 的 glTF 导入器对 PBR 材质与 glTF 扩展支持更完整；3.6 也可尝试）。

### 最快方式：直接打开预置 `.blend`

1. 启动 Blender 4.2+；
2. `File → Open` 打开 `sdfmu-campus-architecture.blend`（或 `sdfmu-campus-with-trees.blend`）；
3. 按 `Home`/`Numpad 0` 查看总览；Outliner 中搜索 `landmark:library` 等即可编辑；按 `F12` 可复现 `blender-preview.png`（Eevee，1600×1000）。

### 或者：从 GLB 手动导入

1. 启动 Blender，删除默认立方体/灯光/相机（或新建空场景）。
2. `File → Import → glTF 2.0 (.glb/.gltf)`，选择 `sdfmu-campus-architecture.glb`。
3. 保持默认导入设置即可（单位：1 glTF 单位 = 1 米；Blender 导入时默认做 Y-up → Z-up 转换）。
4. 导入后按 `Home` 框选全部。校园很大，建议先 `Numpad 7` 顶视图 + `Numpad .` 定位到某个建筑，或在 Outliner 里选中 `landmark:library` 等父对象后 `Frame Selected`。
5. 如果还要树木：可以另外导入 `sdfmu-campus-with-trees.glb`（**不要和 architecture 版同时导入**，否则会重复整套建筑）；或者更推荐：用 architecture 版做建筑，在 Blender 里重新散布真实树种/树木资产，参照 `tree-positions.csv` 的坐标。
6. 渲染前自己补：世界环境/HDRI、太阳光或天空、色彩管理（AgX/Filmic）、相机。`import_campus.py` 会自动补一套基础设置。

### 操作脚本（可选，已实测）

```bash
blender -b -P import_campus.py -- --glb sdfmu-campus-architecture.glb --blend sdfmu-campus-architecture.blend
# 或含树版本
blender -b -P import_campus.py -- --glb sdfmu-campus-with-trees.glb --blend sdfmu-campus-with-trees.blend
```

脚本会：清空场景 → 导入 GLB → 设米制单位 → 添加一台总览相机、一盏太阳光、淡蓝天空背景 → 设为 Eevee 渲染、1600×1000 → 压缩保存 `.blend`。  
注意：预置的 `with-trees.blend` 在脚本基础上还做了“树木实例重命名/移入 Trees 集合/逐棵上色”；直接用预置文件即可得到这些整理结果。若手动重跑脚本，需自行补这一步。

## 3. 场景结构与坐标

- 导入后的顶层分组（Outliner 中）：`Site_Base`（场地/地形/草坪）、`Water`（湖泊+河+岸）、`Roads`（道路/广场/步道）、`Buildings`（建筑与桥/门/场馆）、`Green`（花坛、树篱、亭、土丘、园地；with-trees 版本还包含 `Trees_*` 与 `Tree_Trunks`）。
- 建筑按地标分组，例如 `landmark:library`、`landmark:stadium`、`landmark:admin-office`、`landmark:teaching-north` 等。**改某栋建筑时，建议选中它的父级 Empty/Group 整体移动或旋转**，不要只选立面碎片。
- 世界坐标（Three.js / glTF）：`+X` 东、`+Y` 上、`+Z` 南；1 单位 = 1 米。原点在文源广场附近（文源广场中心约 `(0, 1)`）。
- 导入 Blender 后（glTF Y-up → Z-up 转换）：通常为 **Blender `+X` 东、`+Y` 北、`+Z` 上**。可在 Blender 里用 `landmark-anchors.csv` 核对：例如 `library` 锚点为 Three/glTF `(-125, 24, 0)` → 导入后应在 Blender `(约 -125, 0, 24)` 附近；东门在 `x≈681`，长城路在 `x≈735`，主轴线在 `z≈0`（Blender 中为 `y≈0`）。
- 地标世界坐标与官方平面图百分比见 `landmark-anchors.csv`；详细坐标校核见项目 [`../docs/布局校核记录.md`](../docs/布局校核记录.md)。
- 关键朝向：**图书馆主入口朝东（+X，面向文源广场和东门）**；东门在校园东端；北门在校园北侧；体育场在东南；宿舍区在北侧；不要按旧版本把图书馆入口改回南向。

## 4. 材质、树木与缺失内容

- **材质**：绝大多数为 glTF 标准 PBR / unlit 材质；立面、路面、广场、屋顶、标识等 172 张贴图已内嵌在 GLB 中（最大边压到 2048 px）。贴图没有语义化命名，可在 Blender 里按对象/材质名整理；需要重做写实材质时可直接替换。
- **水面**：网页里的自定义着色器不能写入 glTF，导出时换成了名为 `Water_Export_Simplified` 的简化蓝色标准材质；请按需要换成玻璃/水材质或重新做水。
- **树木**：`with-trees` 版使用 glTF 的 `EXT_mesh_gpu_instancing`。Blender 4.2+ 的导入器对实例化扩展支持较新；如果你的 Blender 版本导入后每类只出现一棵树，这是扩展未被识别，可以：
  1. 使用 `architecture` 版（不含树），在 Blender 中重新散布；
  2. 或按 `tree-positions.csv` 的 `x,y,z / qx..qw / sx..sz / color` 放置 `Trees_*` 树冠（坐标换算见第 3 节）。`tree-positions.csv` 的实例统计为 1,349 个树冠。
- **未导出**：DOM 标签与 UI、天空、灯光、发光 Sprite、人流/热力叠加层、地图叠合、透明拾取面、城市背景/远山/5km 外围地形（architecture 与 with-trees 版默认都不包含；城市背景在网页中可用 `City_Context` 分组查看，如需 3D 背景可再向原项目方要“full”版本）。
- **场景很大**：2,486 个网格、门廊/柱列/窗框/栏杆等细碎对象较多。Blender 中建议按 `Buildings` 内各地标父级分集合、隐藏未编辑部分；对超多小对象，可在确认不再需要程序化编辑后按地标 `Join`。

## 5. 参考链接与资料

- 官方校园平面图：<https://www.sdfmu.edu.cn/yingxin/images/campus_map2.jpg>（项目内：`../public/assets/campus-map.jpg`，透明叠合版：`../public/assets/campus-map-overlay.png`）
- 图书馆官方外景：<https://lib.sdfmu.edu.cn/bggk/gqjj.htm>（项目内：`../public/assets/library.jpg`）
- **Apple Maps 校核视图**：<https://maps.apple.com.cn/frame?map=hybrid&center=36.131783%2C117.092674&span=0.012731%2C0.016199>
- Esri World Imagery：<https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9>
- 研究简报：`../docs/研究资料.md`；布局校核记录：`../docs/布局校核记录.md`；效果图：`../docs/screenshots/`；内容数据与来源：`../src/data/campus-content.json`
- 网页源码与运行方式：上层文件夹的 `README.md` 与 `交接说明.md`。

说明：Apple/Esri 卫星影像与网页里的 Apple Maps 截图**不随包分发**（第三方地图版权与使用条款）。需要离线参考时，请在 Apple/Esri 官方服务中重新截取并自行确认使用范围；官方平面图与外景图来自学校公开页面，也建议在对外发布前确认许可。

## 6. 如果目标是“更像实景”

这个 GLB 能帮你在 Blender 里**换材质、补立面、加真实树种、做写实渲染**，但仅导入它不会自动变成照片级。真正接近实景的做法：

1. **照片贴图**：给核心建筑（图书馆、行政楼、体育场、教学楼等）拍正立面/侧立面照片，做投影或手工 UV 贴图；用实景 HDRI + 自然光；
2. **写实植被**：用 Blender 的树木资产/粒子系统替换现在的低模树，按 `tree-positions.csv` 保持大致位置，按 Apple/Esri 影像加密东侧林带与湖岸；
3. **摄影测量/倾斜摄影**：如果预算与条件允许，用无人机环绕核心区拍照，用 RealityCapture / Metashape 生成实景网格，再导入 Blender 与现有体量对齐；
4. 若要让网页端也同步“实景”，需要把 Blender 导出的简化 GLB + 实景贴图/Draco 压缩再放回网页，或改用 Cesium 3D Tiles 承载摄影测量模型。

## 7. 建议的 Blender 起步顺序

1. 解压（或打开交接包根目录）→ 进入 `blender/`。
2. 打开 Blender 4.2+，导入 `sdfmu-campus-architecture.glb`。
3. 设单位为米，确认场景尺寸（东门到长城路约 54 m；校园东西向约 1.3 km）。
4. Outliner 中点开 `Buildings`，按 `landmark:*` 分组整理；先修图书馆东入口、图书馆大屋盖、行政楼、体育场这几处最关键体量。
5. 用 `landmark-anchors.csv` 与 `../docs/布局校核记录.md` 校验坐标；用 `../docs/screenshots/` 对效果。
6. 加灯/HDRI/相机 → 替换材质与植被 → 渲染。
7. 若做回网页：导出简化 GLB（建议 Draco 压缩、贴图 ≤ 2K），与当前项目 `CampusScene` 做替换/合并；替换前保留现有 `dist/` 和本交接包备份。

---

**模型来源**：长城路校区网页数字孪生导览项目（2026-12-16 版本）。  
**导出命令（可复现）**：`node scripts/export-blender.mjs`（需先启动 `npm run preview` 或 `npm run dev`，脚本会用 Playwright 调用页面里的 `window.__campusTwin.exportGlb()`）。  
**重要提醒**：本项目为非官方校园认知/演示作品；数据、平面图、照片与地图版权归原权利人所有；GLB 中的几何为程序化示意体量，不能用于测绘、施工、导航或面积计算。
