# 展示制作工程

当前成品见 [展示素材](../展示素材/index.html)，线上介绍页源文件在 [showcase](../showcase/)。六张图采用产品概览、查看估值、判断依据、历史走势、切换区间、自动更新的顺序。20 秒宣传片按用户决定保留原名称，46 秒实录使用「红利指数观察」。

## 换电脑开始

安装 Node.js 20 或更新版本、Python 3.12 或更新版本及 Google Chrome。在仓库根目录执行。

```sh
npm ci
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/build.py
npm test
```

网页与计算规则在 web/，采集在 scripts/，历史库在 data/。npm run preview 可预览看板。完整源码在 main，gh-pages 仅发布独立介绍页。个人主页在独立的私有仓库 Personal-Website-2.0 中维护。

## 修改六张图

macOS 的字体与批准版本一致。其他系统可运行网页排版，字体和字宽会变化。

```sh
npm run design:prepare
npm run design:gallery
```

编辑 [portfolio-cover.html](showcase-v01/portfolio-cover.html)、[portfolio-gallery.cjs](showcase-v01/portfolio-gallery.cjs) 和 [portfolio-layout.css](showcase-v01/portfolio-layout.css)。输出为 design/showcase-v01/build/works/1.webp 至 6.webp。命令只读取已保存底图。确认后再复制到 showcase/media/ 和展示素材，个人主页中的副本需单独同步。

inputs/gallery 保存手机底图、历史图表、指标值与三维分层图。keyframes 保存参数化三维模型 medal.py 与烘焙图 disc.png。inputs/dashboard 是截至 2026-12-18 的固定演示版本，不能用于日常采集。需要重截底图时运行 node design/showcase-v01/portfolio-gallery.cjs，它只在浏览器内拦截请求并读取固定版本。

## 重录操作实录

安装支持 libx264、libwebp 的 FFmpeg，加入 PATH，或设置 FFMPEG 为可执行文件路径。

```sh
npm run design:prepare
npm run design:captions
cd design/record-refresh
ARCHIVE=1 node record.cjs all
python3 encode.py
python3 media.py
python3 pack.py
node verify.cjs
```

录屏按真实浏览器帧时间戳取样，包含光标、触点、手机衬底和 12 条字幕。输出为 build/deliver/。帧序列可重新生成，不提交。ARCHIVE=1 固定历史版本。需要改字幕时编辑 captions.zh.vtt，再运行 design:captions。以上脚本会覆盖各自 build 下的同名生成文件。

## 修改保留的宣传片

[film-v01](film-v01/README.md) 包含 Metal 渲染器、Swift 导出程序、Blender 参数化模型、文字图集和原创合成配乐脚本。底图与原音分轨已保存。macOS 上需 Xcode 命令行工具及可用的 Metal GPU，重新烘焙道具还需 Blender。非 macOS 可以编辑网页、图集与录屏，Metal 渲染需要 macOS。

声音依赖在独立虚拟环境安装。

```sh
python3 -m pip install -r design/requirements-media.txt
npm run design:prepare
cd design/film-v01
node atlas.cjs
swiftc -O export.swift -o build/draw
bash picture.sh
python3 score.py
bash finish.sh
node check.cjs
```

inputs/film 保留材质烘焙与 music、foley、verb、mix WAV。score.py 可重新生成分轨。原高清片、网页片及海报在展示素材/02-宣传片。安装依赖或重绘图集不会改动原片。

## 归档位置

- 展示素材/ 保存完整当前成品及 ZIP。
- showcase/ 保存网页使用的媒体与代码。
- design/ 保存可修改源文件和必要固定输入。
- output/ 与各 build/ 保存候选、历史和中间产物，保留本地并由 Git 忽略。
- keyframes 和 showcase-v01 的旧版 README、gallery.cjs、media.py、pack.py 保留早期流程，当前请使用上面的 portfolio-gallery.cjs 与 record-refresh 流程。

校验清单见 [manifest.json](manifest.json)，[归档验收](../docs/qa/showcase-engineering-2026-12-20.md)说明验证边界。网站发布继续按 [维护说明](../docs/OPERATIONS.md)。新电脑无需重配 GitHub 上的定时任务及凭据。本地直接部署 here.now 需要另行配置账号凭据，Git 不保存密钥。
