# 月落之前 · Before Moonfall

一座可以用手势演奏的 3D 天文台。每点亮一颗星，夜曲就多一个音。等第五颗星亮起，抬头看看月亮。

**[在线体验](https://zzz-qwq.github.io/moonfall/)**　·　[观看 44 秒原声短片](https://zzz-qwq.github.io/moonfall/assets/before-moonfall.mp4)

[![云海上方的浮空天文台，穹顶上有一支朝向月亮的望远镜](assets/cover.jpg)](https://zzz-qwq.github.io/moonfall/)

## 怎么玩

- **鼠标或键盘**　点击五颗星，或按数字键 1–5。拖动旋转，滚轮缩放，按 R 复位。
- **摄像头手势**　点右上角「手势」开启。让食指在星上停留半秒，捏合拇指与食指移动手掌来旋转天文台，双手拉开或靠拢可以缩放。
- **试试流星雨**　两手先靠近，再迅速拉开。

摄像头默认关闭。开启后，画面只在浏览器内实时处理，不保存、不上传，也不使用麦克风。按 Esc 或切换到其他标签页即可关闭摄像头。

## 实现

天文台在 Blender 中建模，Three.js 负责实时渲染。Web Audio 合成夜曲与鲸鸣，MediaPipe 在本地识别手部动作。首次开启手势时才加载识别模型。

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，用支持 WebGL 2 的浏览器打开 [本地页面](http://127.0.0.1:8000/)。[第三方组件及许可](vendor/README.md)
