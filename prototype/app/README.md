# HaoEMR 交互原型

在已准备预览库的本机双击 [启动原型.command](../启动原型.command)，或直接打开 [EVA 工作台](http://127.0.0.1:4173/#/ai-assistant)。本机原型登录页已固定填入项目公开的开发账号 `linwei` 和密码 `HaoEMR-dev!`，点击「登录系统」即可进入。页面底部可打开目录、业务流程、设计说明和关联资料。点击「收起」可缩小评审栏。

## 业务页面

原型直接加载 [App.vue](../../web/src/vue/App.vue)、[项目路由](../../web/src/vue/router.ts) 和应用样式。登录、岗位权限、患者选择、业务表单与详情使用项目服务。页面目录列出 207 个入口，其中含登录页和规划页。40 条参数路径需要从所属页面选择具体记录。权限与业务对象决定可用的操作。

[逐页检查](../data/native-coverage.csv) 记录浏览器访问期间的请求数量、响应异常、页面表格行数、警告和关联资料。表格行数包含界面提示行，缓存可减少同一会话中的请求数，页面资料条数只统计资料面板的第一项。各项均不能用于计算院内业务量。

[详情检查](../data/detail-coverage.csv) 按路径列出核验范围。使用库内编号访问的页面包括文书版本、人员、设备、科研项目、评级、临床资质和病案。治理页面的行动、证据与复核记录依赖实际操作，父项存在时也可能显示空列表。

## 数据与 EVA

本机服务连接 `.local-preview/native-review/pgdata`，数据库来自本机演示库副本。项目开发环境使用合成病例。副本建立时有 56 位患者、58 次就诊、72 份文书、70 条医嘱和 54 条结果。操作会写入副本，请勿录入真实患者信息。模型密钥目录独立，外部模型调用关闭。

进入工作台时，预览选项 `evaOpenLatestHistory` 自动展示当前就诊最近一次任务。点击右侧「聊天记录」可打开其他任务。张慧敏的门诊有 21 条记录，陈国栋的急诊有 2 条，李沐晴的住院暂无记录。结果均来自已有运行，处于待医生审阅状态。展开执行过程、来源依据可查看详情。顶栏 EVA 中窗、右侧窗也可以浏览当前就诊历史。项目常规入口不启用这个预览选项。

[离线文件](../prototype.html) 可独立浏览[关联资料](../data/README.md)，包括 MIMIC-IV 公开脱敏数据、专科公开样本、编码和项目配置。化名与公开编号仅在资料面板内关联，查询不会写入业务服务。参见[来源清单](../data/coverage.csv)。

## 本机环境与验证

启动脚本使用本机现有 PostgreSQL 18、Corretto 21、构建好的 Spring Boot jar、预览数据库和 web 依赖。数据库、API、网页分别监听本机端口 55446、8096、4173。启动脚本只适用于准备过这些资源的工作区。其他机器可直接浏览离线资料。

从项目根目录执行以下命令。重新构建后，重新启动网页服务即可加载新的文件。

```bash
node prototype/build-self-contained.mjs
launchctl remove local.haoemr.review.web
./prototype/启动原型.command
node prototype/app/verify-connected.mjs
node prototype/app/verify-eva.mjs
node prototype/app/verify-route-contract.mjs
node prototype/app/verify-records.mjs
node prototype/app/verify-details.mjs
node prototype/app/verify-traceability.mjs
```

停止本机预览可执行以下命令。副本继续保留。

```bash
launchctl remove local.haoemr.review.web
launchctl remove local.haoemr.review.api
pg_ctl -D .local-preview/native-review/pgdata -m fast -w stop
```
