# 红利指数观察 · 独立介绍页 v01

直接用浏览器打开仓库的 [showcase/index.html](../../showcase/index.html)。整个 showcase 目录可一起复制，片源和示例均在目录内。看板与指标手册按钮指向已有线上产品，访问这两项需要联网。

以下命令均从仓库根目录执行。只预览无需重新准备素材。

```sh
node design/intro-v01/preview.cjs
```

用浏览器访问 http://127.0.0.1:8796/ 。仅绑定本机地址，支持视频分段读取。需要时可设置 PORT。

## 复现和验收

已有成品可直接检查。运行 `npm ci` 安装依赖。触屏测试另需 `npx playwright-core install webkit` 和本机 Chrome。只有在本地具备完整制作素材且需要重新导出时才使用 `node design/intro-v01/prepare.cjs`。

```sh
node design/intro-v01/check.cjs
node design/intro-v01/check.cjs http://127.0.0.1:8796/
node design/intro-v01/touch-check.cjs http://127.0.0.1:8796/
node design/intro-v01/video-check.cjs http://127.0.0.1:8796/
```

- prepare 需要 Node、含 libwebp 的 FFmpeg（可用 FFMPEG 变量指定路径）、本地展示素材、两张透明渲染图及历史库。它会重新写入 showcase/media 与 example.js。影片和图集从 05-作品集接入 复制，原文件不做改动。
- 示例固定至 2026-12-18，以 web/stats.js 计算。若改样本日，需同时替换图集、影片、字幕、文案和断言。字幕由 VTT 转为时间序列，供本地文件模式加载。
- check 需要 playwright-core 和 Chrome。默认测本地文件，可选传入预览 URL。截图放在 output/候选/Showcase-v01。触控与小屏为浏览器模拟。脚本静音，不检查音质。
- [发布步骤](../../docs/OPERATIONS.md)。该介绍页与 web/ 日常数据看板、展示素材离线索引及个人作品集独立。

### 估值表盘回归检查

check.cjs 同时运行 interactions.cjs。主测试验证各档文字、阈值、媒体和触摸行为。补充测试用指针端点实际渲染的中心和表盘外接矩形反算半径与分位，覆盖 23 个宽度的全部 16 组选择。目标半径为 227 个 SVG 单位，静止时角度对应的分位误差不得超过 0.005 个百分点。动画中按浏览器帧测量，另测指针与亮刻度是否同步、快速反向选择、窗口宽度突变和动效中断。测试失败时先复现 818 像素宽、中证红利、股息率 2、10 年的组合，核对 output/候选/Showcase-v01/gauge-818.png。不要仅以读数正确作为通过依据。

### 宣传片可见性

prepare.cjs 还需要展示素材/02-宣传片/红利观察-20秒-高清.mp4 和支持 libvpx-vp9、libopus 的 FFmpeg。默认从高清版生成 1440 × 900、30 fps 的 WebM，原 60 fps MP4 保留。预览服务需提供 video/webm 和 video/mp4 两种响应类型。

启动预览后执行 `FFMPEG=/path/to/ffmpeg node design/intro-v01/video-check.cjs`。脚本测量屏幕截图中排除控制条后的可见内容，另拦截测试浏览器内的 WebM 请求，分别模拟加载失败、持续纯黑视频并验证 MP4 接替。省略 FFMPEG 只跳过纯黑输入。直接打开本地文件时浏览器禁止读取视频像素，页面仍检查帧回调，可手动切换片源。浏览器合成层问题可能无法从解码帧推断，发布前还应目视检查目标浏览器。

### 图集自动轮播

普通动效模式下，图片进入可视区域后每 4.5 秒切换。进度条表示当前等待时间。点击章节、箭头或滑动只切换当前画面，随后继续轮播。暂停按钮会持续停止自动切换，打开大图、离开图集或切到后台时临时暂停。系统减少动态效果时默认不启动，仍可点击播放轮播主动开启。

预览启动后可运行 node design/intro-v01/carousel-check.cjs，覆盖电脑、窄屏、WebKit 手机模拟及减少动态效果的主动播放。
