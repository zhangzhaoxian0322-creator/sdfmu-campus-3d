# 山东第一医科大学 · 泰安长城路校区东门

**游戏入口**：在 `山一大·校园漫步.html` 按 M → 东门，或在地址末尾加 `#east`。可直接走进门洞、按 V 切换视角或按 F 飞行。站在东门点击左上角地名（或按 I），打开「查看东门 4K 渲染图」。点图片在适应窗口和原尺寸之间切换。左右键翻图，Esc 退出看图。所有资源在同一个 HTML 内，无需联网。

## 模型尺度与证据

每个场景单位表示 1 米。**不是实测 1:1**。尚无竣工图、现场量尺或有标定的全景影像。挂牌报道只说明横梁在 20 余米高处，并未给出精确顶高。先以 20.8 米作为立面高度，再参照正面图中门洞和墙体的比例布置。模型两翼合计总宽（含开口、未含外栏）约 79.2 米；门洞宽 34.8 米，梁底约 16 米，门体进深约 6.8 米。进深、平面弧度、门背、道路分隔和植栽为推定。未按连续年份同时还原可移动的道闸、车辆等。不能用于测量、导航或工程施工。

| 核对资料 | 用途 |
| --- | --- |
| [泰安东门更名挂牌报道](https://www.sohu.com/a/306879063_741845) | 大致高度、历史名称 |
| [正面照片](https://www.sci-bioland.com/uimg/125120516050934333.jpg) | 字间距、门楣、灯槽、竖牌及近景镜头构图 |
| [另一时相照片](https://bridge.chinese.cn/online/camp/storage/form/image/bb274032-bc4e-45d7-a458-af10513c0327.jpeg) | 两翼分格、石墙装饰、中心岗亭 |
| [斜侧照片](https://store.is.autonavi.com/showpic/56b14bb3294f89be520c2ca6c3fd10bc) | 侧面、岗亭与人行棚的关系 |
| [旧校名时期](https://manage.sicas.cn/SchoolPic/Picture/20190117113029.jpg) | 仅辅助核对固定结构 |

参考照片不作为游戏贴图或渲染背景。校名为按字形比例调整的本机行楷近似轮廓，并非学校标准题字原矢量。网页校徽仍是用户提供的 PNG。

## 资产与复现

- `blender/east-gate.blend`：Blender 4.2 的完整校园场景，东门在独立对象 East Gate · Changcheng Road。包含 east、detail、aerial、approach 四个相机。默认东门白天；暮色灯光由渲染脚本设置。
- `renders/`：east（正面）、detail（暮色近景）、aerial（斜俯视）、approach（斜侧），PNG 和网页用 WebP 均为 3840 × 2160。
- `east.py`：以相邻 north-v6 的冻结网格为底，按已校验的索引替换东门，调整门前近景与树列，保留其他地标。换底模时必须重新核对原索引。输出 blocks.bin、groups.json 和 model.gz；后二进制网格解压后数据相同。Blender 与实时网页共用几何，渲染、阴影、植被细节不同。
- 从 campus-walk 目录执行，需原项目的 Node 依赖、Python（numpy、opencv、Pillow、fontTools、shapely 2.1 及 meshlib 的依赖）、Windows 行楷和楷体、Blender 4.2。只改界面时运行 node build.mjs 即可。

```powershell
python gate/east.py
python terrain.py
blender -b --factory-startup --python-exit-code 1 -P gate/render.py -- east detail aerial approach
python gate/pack.py
node build.mjs
node check-east.mjs
node check-map.mjs
node check.mjs
```

下一步做尺寸校准，优先获取两内侧石墙之间的实测间距、门体侧面进深和一张能同时看到墙根与顶线的侧面照片；只靠更多无尺度的正面图，不能把推定值变成实测值。
