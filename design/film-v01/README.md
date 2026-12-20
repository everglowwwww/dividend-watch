# 红利观察 ·《看懂红利估值，再决定。》有声初剪 v01

[离线审片](../../output/候选/宣传片-v01/index.html)　[高清 MP4](../../output/候选/宣传片-v01/红利观察-20秒-高清.mp4)

沿用第一轮三张关键画面。整片 20 秒，60 fps，16∶10 画幅，高清版 1920 × 1200、预览版 1440 × 900，H.264 与 AAC 48 kHz 立体声。点播放器播放可听原声，可半速、循环或按镜头跳转。片尾留有完整的收束和余响，循环时从手机回切到徽章特写。

| 秒 | 景别与动作 | 音乐与拟音 |
| --- | --- | --- |
| 0–3.32 | 四叶浮雕微距拉远，读出 5.02% 和问题 | 暖电钢琴主题，阻尼刻度和起落声 |
| 3.32–6.89 | 钛色圆盘分离，标尺量出股息和国债的差值 | 三声金属轻扣，滑尺从右向左 |
| 6.89–11.21 | 3.51 移到左侧，56 根柱子按样本数升起，橙线落在当日位置 | 滑动、柱列的细响，9.375 秒亮音落在橙点 |
| 11.21–13.38 | 围绕同一柱列拉回真实界面，光标点开判断依据 | 音乐收轻，13.35 秒按下，13.423 秒抬起 |
| 13.38–16.04 | 推近依据弹窗，同时标出股息率差低估、股息率本身合理 | 琴声留白，不使用买卖提醒音 |
| 16.04–20 | 手机掠入并拉远，露出判断与利率风险 | 低频过渡、主题回归、自然退场 |

## 来源与边界

桌面为正式站代码在本地历史快照的截图，取红利低波 H30269 在 2026-12-18 的记录。layers.cjs 在 1280 × 920 的 Chrome 中核对后截图，按真实路径点开弹窗。手机用上一轮 screen.png，390 × 844 浏览器模拟视口。样本、标尺、阈值见 ../keyframes/sample.json。脚本检查了 2,429 条记录的 56 组柱高。完整差值 3.5146 个百分点，按产品显示精度取 3.51。原始来源与方法见仓库的 docs/METHODOLOGY.md。

徽章为自制三维道具，plate.py 使用已确认的 Blender 参数化模型，分层烘焙表盘和橙色叶片。reel.metal 在每个时间采样对各圆柱求交，计算侧壁滚花、反光、遮挡和叶片视差，渲染标尺、柱状图、手机及镜头运动。移动光标、强调色、数字排版和转场为演绎。使用本机 Helvetica Neue、苹方、Arial Bold 与 Menlo，未打包字体。score.py 在 96 BPM 下原创编写 8 小节音乐和动作声，均由波形、滤波及包络合成，没有抽用其他作品的音轨。

## 复现

macOS、Metal GPU、Swift、Blender 4.5.8、Node 24、原仓库 playwright-core、Chrome、Python 3.14、NumPy 2.5.5、SciPy 1.18.1、FFmpeg 9（本次用 imageio-ffmpeg 0.8.2）。从本目录运行。建议在独立虚拟环境安装声音依赖。重做将覆盖同目录 build 和本轮审片文件。

```sh
mkdir -p build
export FFMPEG="$(python -c 'import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())')"
node atlas.cjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python plate.py
swiftc -O export.swift -o build/draw
bash picture.sh
python score.py
bash finish.sh
node check.cjs
```

有保留的桌面与手机底图，无需联网。仅在重新截屏时需将独立副本的 dist 恢复到对应历史版本并运行 node layers.cjs。分镜抽样用 bash samples.sh。更改声音时从 python score.py 开始即可。build 下的中间文件、三条分轨和混音未纳入 Git。审片页的 390 像素检查为模拟，未实测手机外放。
