"""
从官方校园平面图生成三维场景用的“地图叠合”透明纹理。
用法（需要 Pillow）：
    python scripts/make-map-overlay.py

输出：public/assets/campus-map-overlay.png
参数与 src/scene/layout.js 的 MAP_META 保持一致；裁剪范围为世界坐标
x[-580,720]、z[-335,330]，对应三维地面参考层的 1300m × 665m。
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/assets/campus-map.jpg"
OUT = ROOT / "public/assets/campus-map-overlay.png"

# 与 layout.js 中 MAP_META 一致
U0, V0, MPP = 1343.0, 775.0, 0.555
SHIFT_X, SHIFT_Z = 103.0, 4.0

# 世界范围（与 CampusScene.js 中 mapOverlay 平面一致：中心 (70,-2.5)，1300×665）
X0, X1, Z0, Z1 = -580.0, 720.0, -335.0, 330.0


def u_of(x: float) -> int:
    return int(round(U0 + (x - SHIFT_X) / MPP))


def v_of(z: float) -> int:
    return int(round(V0 + (z - SHIFT_Z) / MPP))


def main() -> None:
    img = Image.open(SRC).convert("RGB")
    crop = img.crop((u_of(X0), v_of(Z0), u_of(X1), v_of(Z1)))
    arr = np.asarray(crop).astype(np.int16)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # 米色纸底 → 透明；保留红/蓝道路、水体、绿地、建筑色块与文字
    background = (r > 218) & (g > 195) & (b > 145) & (r - b < 95)
    alpha = np.where(background, 0, 255).astype(np.uint8)

    def mask_rect(rx0: float, rx1: float, rz0: float, rz1: float) -> None:
        """遮掉原图右侧的两组图例（它们不属于校园用地）。"""
        px0 = max(0, int(round((rx0 - X0) / (X1 - X0) * crop.width)))
        px1 = min(crop.width, int(round((rx1 - X0) / (X1 - X0) * crop.width)))
        py0 = max(0, int(round((rz0 - Z0) / (Z1 - Z0) * crop.height)))
        py1 = min(crop.height, int(round((rz1 - Z0) / (Z1 - Z0) * crop.height)))
        alpha[py0:py1, px0:px1] = 0

    mask_rect(480, 720, -345, -140)  # 一塘/二景/三场/四园/五湖 图例
    mask_rect(480, 720, 80, 335)     # 六道/七区/八林/九物/十品 图例

    rgba = np.dstack([arr.astype(np.uint8), alpha])
    Image.fromarray(rgba, "RGBA").save(OUT, optimize=True)
    print(f"saved {OUT} {crop.width}×{crop.height}")


if __name__ == "__main__":
    main()
