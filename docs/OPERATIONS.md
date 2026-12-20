# 部署与日常维护

**访问与归属**

正式站点为 https://rapid-kernel-5n7v.here.now/ ，手机与电脑使用同一网址。here.now免费账号下站点没有设置自动到期。当前代码与完整历史位于 GitHub 公开仓库 https://github.com/everglowwwww/dividend-watch 。网站、仓库和后台任务均不需要个人电脑保持开机。

仓库从 dividend-watch-check 更名，仓库身份和历史保留，网站网址不受影响。本机父项目中的旧部署文件夹仍叫 github-check，这是本地目录名，不是远端仓库名。仓库内 web/ 为每日看板的发布源，父项目 web/ 是早先的局域网版本。

**产品介绍页**

[GitHub Pages](https://everglowwwww.github.io/dividend-watch/) 从同仓库 gh-pages 分支根目录发布。页面对应 main 的 showcase/ 目录，示例与影片固定到同一历史日期。看板使用 here.now 原网址，采集任务只更新看板。

更新介绍页时，在 main 执行 `npm ci`，运行 `node design/intro-v01/preview.cjs`，按[浏览器检查说明](../design/intro-v01/README.md)验收。确认文件后仅提交所需改动，执行以下命令。发布前用 `git ls-tree -r --name-only HEAD:showcase` 检查目录内容。发布命令只取这一目录，保留旧的发布历史，不强制覆盖远端改动。

```sh
git fetch origin gh-pages
tree=$(git rev-parse HEAD:showcase)
release=$(git commit-tree "$tree" -p origin/gh-pages -m "Publish Showcase from $(git rev-parse --short HEAD)")
git push --atomic origin main "${release}:refs/heads/gh-pages"
```

**自动更新**

| 工作流 | 北京时间 | 工作内容 |
| --- | --- | --- |
| collect.yml | 每天21:37 | 中证估值与行情、中债利率采集，日期与数值校验，历史合并，提交归档，构建与发布，读回核验 |
| watch.yml | 每天03:47、09:47、15:47、21:47 | 网站访问、更新时间、交易日、采集状态及版本一致性巡检 |

时间配置在工作流中使用UTC。GitHub任务可能排队、延迟或丢弃。不是实时行情服务，是否更新以网页收盘日、最近检查时间与任务结果共同确认。

正常的部署步骤为先提交代码，再在Actions中选择 Dividend daily update → Run workflow。也可等待下一次定时运行。当前没有push触发，避免仅改文档也重复采集。发布只上传构建目录中的指定网页与快照，不把凭据、采集源文件或本机文件夹发布出去。

**凭据**

| 配置 | 所在位置 | 用途 |
| --- | --- | --- |
| HERENOW_API_KEY | GitHub Actions Secret | 账号下的专用发布密钥 |
| HERENOW_SITE_SLUG | Repository Variable | 固定站点标识 |
| GITHUB_TOKEN | GitHub为每次任务生成 | 采集任务提交本仓库，巡检任务只读 |

缺少发布配置会明确失败，历史仍保留，不能把“没有发布”误记为成功。密钥只存Secret或本机受保护配置，不放入网页、仓库、截图或日志。巡检不需要here.now发布密钥。

**失败提醒**

GitHub Settings → Notifications → Actions中启用Email与On GitHub，并选择只提醒失败。已验证当前配置和邮件送达，未记录邮箱密码。原日常任务失败就会按此设置提醒。

单独巡检会检查HTTP访问、JSON解析、采集错误、状态与数据是否一致、是否超过30小时未刷新，以及记录是否覆盖应该更新到的交易日。交易日当晚23:00前允许数据稍晚发布。周末与节假日依据上交所年度休市安排。缺少新年份时读取官方页面，无法确认则报错。

手动测试可运行“红利观察更新巡检”，把test_alert设为true。它只制造一条带【测试提醒】的预期失败，不修改网站或历史。日常运行默认false，正常成功不发邮件，也没有单独设置恢复邮件。持续异常可能在后续巡检继续提醒。

采集和巡检同属GitHub，不能覆盖整个平台、账号或全部调度同时不可用的情况。邮箱投递还取决于通知设置与收件箱，不保证绝对送达。

**故障处理**

| 现象 | 排查与处理 |
| --- | --- |
| 网站打不开 | 检查here.now服务和正式站点，查看发布及巡检日志，必要时重新部署 |
| 网站能打开但日期旧 | 查看最近检查时间、当日是否交易日、data/status.json的errors及最新任务；正常重试采集 |
| 采集成功但发布失败 | 检查here.now凭据及额度，重跑日常任务；不要删除历史文件 |
| 新年份巡检报日历错误 | 检查上交所当前年度页面与解析逻辑，更新data/trading-calendar.json后复验 |
| 收到测试失败邮件 | 确认运行名含【测试提醒】，它不代表生产数据被修改 |
| 长期没有任何任务运行 | 检查工作流是否被停用、GitHub额度、账号状态及平台状态 |

需要暂停时在对应工作流页面选择 Disable workflow。暂停采集不自动暂停巡检，巡检可能继续报告停更，需要有意暂停两者。不要为了清除告警覆盖旧日期或伪造更新时间。

**备份与迁移**

data/daily.json按指数与日期保留所有已存记录，data/status.json保存上次采集信息。Git提交保留变更历史，根项目还有原本机历史库。data/provenance.json注明历史启动来源，data/trading-calendar.json记录年度休市来源。

中证估值Excel仅提供滚动窗口。停采超过窗口后，程序会报告可检测的缺口，无法保证自行补回所有遗漏，需另找来源补录。不要把here.now的旧网页版本保留期当作指数历史保存期。

here.now按当前免费条款支持不设过期日的账号站点，平台政策和可用性可能变化。若迁移到其他静态托管，带走web/和完整快照，调整发布流程即可。当前平台子域名届时可能需要更换。无需因仓库更名迁移网站。已有本机远端已更新为新名称，维护时不要重新占用旧仓库名，以免旧链接的重定向失效。

**本地检查**

在仓库根目录激活Python虚拟环境并运行npm ci。npm test检查分位边界、区间、归档和提醒，npm run preview在127.0.0.1:8794启动只读预览。另开终端运行npm run test:browser，或设置TEST_URL检查正式站点。测试使用本机Chrome，不需要把浏览器测试放进每日采集任务。

测试不会执行真实邮件发送。真实邮件演练只在明确选择test_alert=true的云端任务中进行。
