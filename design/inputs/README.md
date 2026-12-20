# 固定制作输入

dashboard/ 保存更名时的历史演示网页和完整数据快照，数据末日为 2026-12-18，检查时刻取自 b9ddee9 的 data/status.json。网页和计算规则与该次录制版本一致。录屏的 ARCHIVE=1 只在浏览器内使用这一版本，避免把后续行情混入旧案例。

gallery/ 保存确认的手机底图、历史曲线截图、指标值与三维分层图。前三者是网页排版输入，stack.png 来自 showcase-v01/layers.py 的 Blender 渲染。

film/ 保存 Metal 渲染所需材质和叶片烘焙，以及独立的 music、foley、verb、mix WAV。原始三维结构由 keyframes/medal.py 参数化生成，film-v01/plate.py 烘焙，无需依赖未保存的 .blend 工程。

record/mob.png 是新版实录的手机衬底。字幕源码在 record-refresh/captions.zh.vtt，字幕图片可重新渲染。
