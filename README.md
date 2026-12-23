# 企业商机跟进助手

版本：1.0.0。帮助企业老板及业务人员集中管理商机、记录跟进情况，减少商机遗漏。V1.0 用户人工验收 12/12 项通过。

## 产品功能

- 商机统计看板：全部、待跟进、已完成；统计不受搜索筛选影响。
- 商机列表、新增、编辑及二次确认删除。
- 企业名称或商机名称搜索，可与跟进状态组合筛选。
- 待跟进、跟进中、已完成三种状态管理。
- 仅企业名称、商机名称必填；联系人、联系方式、日期及备注可空。
- 跟进日期升序排列，空日期最后，允许过去日期和重复名称。
- LocalStorage 持久化、首次空态引导及 PC/移动端适配。

## 技术栈

React 19、Vite 8、TypeScript 7、原生 CSS；使用 npm 管理依赖，Oxlint 检查代码，Node.js 内置测试运行器验证业务逻辑。当前验证环境为 Node.js v22.12.0、npm 10.9.0。

## 本地运行

在 PowerShell 中执行：

```powershell
Set-Location D:\AI-Projects\opportunity-tracker
# 首次获取项目时安装锁文件对应依赖；已有依赖无需重复执行
npm ci
npm run dev
```

访问终端输出的 Local 地址，通常为 http://localhost:5173/；端口被占用时以实际输出为准。开发服务由用户管理，已有服务时无需重复启动；停止服务使用对应终端的 Ctrl+C。

## 检查、测试与构建

```powershell
npm run lint
npm test
npm run build
```

- lint：Oxlint 代码检查。
- test：临时编译业务模块，运行 9 项业务与存储测试，不读写浏览器真实客户数据；不替代浏览器交互验收。
- build：TypeScript 检查及 Vite 生产构建，产物位于 dist/。

如需本地检查构建产物，可由用户执行 `npm run preview`，访问终端输出地址；此命令不会部署项目。

## 数据存储限制

- 仅保存于当前浏览器、当前源的 LocalStorage，键为 `opportunity-tracker:v1`；不使用后端、数据库、登录或大模型服务。
- 不同浏览器、设备、域名或端口不共享数据，不提供跨设备同步或备份；清理浏览器数据会丢失记录，无痕环境可能在关闭后清除数据。
- 仅保障单标签页使用，不实现多标签页并发合并；不提供历史跟进时间线。
- 存储损坏或版本不兼容时保留原值、阻断写入并提示处理；存储权限或配额导致写入失败时保留原数据。
- 当前版本无数据恢复、导入导出功能。演示及测试只使用虚构信息。

## 工程文档

- [PRD.md](./PRD.md)：产品规则与验收标准。
- [AGENTS.md](./AGENTS.md)：工程及 AI 开发规范。
- [PLAN.md](./PLAN.md)：开发任务、验证记录与人工验收结论。

## GitHub Pages 自动部署

预期地址：https://dongxiaogui74-debug.github.io/opportunity-tracker/ （部署与访问结果以 Actions 和线上验证为准）。

GitHub Pages Source 选择 GitHub Actions。main 推送或在 Actions 中手动运行 Deploy GitHub Pages，使用 Node.js 22.12.0 执行 npm ci → lint → test → build，仅全部成功后上传 dist 并部署。工作流使用官方 Pages Actions、最小任务权限及 pages 并发组。

生产构建 base 为 /opportunity-tracker/，本地开发仍使用 /；图标使用 %BASE_URL%。线上与 localhost 的 LocalStorage 隔离，不会自动迁移本地数据。不要将 dist、node_modules 或凭据提交到仓库。
