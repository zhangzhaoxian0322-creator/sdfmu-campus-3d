# 长城路校区 · 放射楼

在「山一大·校园漫步.html」按 M，选「放射楼」或搜「放射学院」，也可以用 #radiology 直达。左上角地名 → 空中看 / 查看放射楼 4K 渲染图。三张图片依次为东南入口正面、斜俯视、北朝上正俯视。Esc 返回原地。步行能经九级台阶或两条弧形坡道上到门前；不含室内。

## 核对记录

- [校方迎新图](https://www.sdfmu.edu.cn/yingxin/images/campus_map2.jpg) 与 [学院活动指引](https://rad.sdfmu.edu.cn/info/1038/13423.htm)：东方大道北侧、校园东门西北方。圆花坛、入口前铺装和东侧球架按多时期照片概括处理，未保留临时周年展牌。
- [Esri World Imagery 俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=117.0925667,36.1310595,117.0966333,36.1334405&bboxSR=4326&size=924,669&imageSR=3857&format=jpg&f=image)；另可对照 [Google 卫星视图](https://www.google.com/maps/@36.1324,117.09448,19z/data=!3m1!1e3)。以东南圆厅作基点，长边向西、短边向北，西北内角留林地。两条弧线是入口坡道，不是屋顶；按用户确认的实景轮廓，不补封闭内院和斜楼。北面低层附房按独立体块表现，并不据此认定它的用途。
- [放射学院英文官网主图](https://rad-en.sdfmu.edu.cn/images/banner10.jpg) 和 [学院近景](https://rad.sdfmu.edu.cn/info/1038/22173.htm)：四层圆厅、三道蓝青玻璃、五根棕红圆柱、悬挑扇形雨棚、两组玻璃门、屋顶栏杆和楼梯塔。西翼有连廊，北翼东立面有五开间挑高玻璃窗，未按同一立面复制。
- [学院院史](https://rad-en.sdfmu.edu.cn/About_Us/History.htm) 与 [原校介绍](https://www.sohu.com/a/163333476_649572)：放射楼建筑面积约 7400 平方米，不能把另列的医学影像博物馆面积算在内。它只用来检查量级，没有用面积反推精确楼高。

场景单位按米表达，圆厅中心 (1604,495)，直径约 18 米、檐高约 19 米，为根据图像目估的建模参数，不是实测成果。背面窗格、设备、坡度、树木、花坛景石和停放车辆均有推定。图源只供形态观察，未嵌入第三方卫星影像、照片或人物；四字招牌由本地楷体轮廓模拟，未改校徽。

## 维护

建模脚本只替换 gate/blender/blocks.bin 中旧放射楼，调整附近绿化，不改东门源文件。输出 radiology/model.gz 是 radiology/blender/blocks.bin 的压缩副本，三维网页与 Cycles 共用同一几何；树冠、阴影、玻璃渲染细节不同。Blender 工程为 blender/radiology.blend，PNG、网页用全尺寸 WebP 和预览图在 renders 下。

在 campus-walk 下运行（保留原 north-v6、gate、根目录依赖及 Windows 楷体，环境与东门相同）：

```powershell
python radiology/building.py
python terrain.py
blender -b --factory-startup --python-exit-code 1 -P radiology/render.py -- front air top
python radiology/pack.py
node build.mjs
node check-radiology.mjs
node check-east.mjs
node check-map.mjs
node check.mjs
```

