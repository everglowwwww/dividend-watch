# 红利观察 · 展示素材 v01

> 此页保留早期制作流程。当前入口与依赖见 [工程总览](../README.md)。

[正式浏览入口](../../展示素材/index.html) · [项目记录](../../docs/PORTFOLIO.md) · [批准的宣传片工程](../film-v01/README.md)

## 输入和输出

- 录制日期为 2026-12-20，展示数据截至 2026-12-18。Chrome 直接操作公开在线站点，未使用 ARCHIVE 选项。桌面 1440 × 900，手机模拟 390 × 844。章节 A、B、C、M 的 11、9、17、9 秒按浏览器画面时间戳取样。滚动和对话框均来自网页交互。保留实际数据与判断，独立切去跳页等待，添加指针、点击触点、字幕和手机画面衬底。无声记录不采集麦克风或系统音频。
- 原始浏览器帧和时间戳在本机 build/{a,b,c,m}/，6 张无光标截图在 build/screens/。实录分轨、验收图和解压检查副本留在 build/，此目录被 Git 忽略。不要用其他日期的录屏直接搭配本版字幕。
- 图集 01、04、06 对应已认可的关键画面 01、02、03，分别从 output/候选/关键画面-v01/ 保留。图集 02 由自建 Blender 徽章生成分层示意，03 用真实数据重排标尺，05 以同日两种区间展示估值分位。Chrome 使用系统苹方、Helvetica Neue 和 Menlo。图形与材质均取自本项目，未复用其他项目作品或音乐。
- 宣传片及封面沿用 output/候选/宣传片-v01/。高清和网页视频直接复制，pack.py 会检查字节哈希。GIF 各截取自对应的宣传片或实录。
- 执行目录为本目录。采用 Mac、Blender 4.5.8、Node 24、Chrome、仓库 Playwright Core、Python 3.14、FFmpeg 9.0（含 libx264、libwebp、palettegen）。FFMPEG 可设置为可执行文件绝对路径。依赖 dist/snapshot.json 的固定样本，可由原归档版本 5bc318d 在独立副本中运行 python3 scripts/build.py 生成。

## 重建工作稿

以下步骤会覆盖当前工作稿。复用已录制帧时跳过 record.cjs。重新取景前核对交易日、脚本断言、时间码和字幕。已归档历史页面也可在隔离副本使用 ARCHIVE=1 执行，必须标明属于本地复现。仅本次线上实际录制使用当前交付标注。

```sh
mkdir -p build
node record.cjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python layers.py
node gallery.cjs
python3 encode.py
python3 media.py
python3 pack.py
bash verify-media.sh
node verify.cjs
```

- 只改字幕时同步检查 captions.zh.vtt、gallery.cjs 导出的字幕条、内嵌字幕版和离线网页。只修改离线页时从 pack.py 开始。
- 生成位置是 build/deliver/。pack.py 按文件清单打包并逐项检查 SHA-256，解压到新目录后检查 CRC。verify.cjs 离线检查解压版和本地版。正式目录经人工选取和检查后独立复制，脚本不会直接覆盖。已交付内容的校验清单为 delivery-v01.json。
- 浏览器关闭声音进行交互测试。确认桌面与手机模拟宽度、翻页、原图、章节、视频、字幕开关与切换暂停。渠道接入需要单独进行。未做真实手机和外部作品站验收。
