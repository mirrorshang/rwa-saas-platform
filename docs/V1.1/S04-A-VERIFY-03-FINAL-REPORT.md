# S04-A-VERIFY-03 最终浏览器补验报告

日期：2026-12-03。结论：**住宅 Sandbox 发行主链 PASS；本轮整体验收 BLOCKED，不能据此批准生产交付**。原因是正式文件服务未开放，权益文件重新选择后仍显示 `v1`、旧文件版本无正式页面留存证明；住宅非法、空值和格式错误日期未完成本轮正式页面补验。依据停止条件，本轮到此结束，不重复启动同一测试。

## 1. 基线及环境

- 工作树 `codex/s04a-issuer-fix`；开始 HEAD `af7ac4c3314a0a23e42376ffe6a597ff6a4b36a9`，工作树干净。`de07069376eedfdf7b7f51fcfd028ea2ff0dead9` 是其祖先，`git diff de070693..af7ac4c -- apps/issuer/src` 为空。此前审计材料未覆盖。
- 现有 Playwright Core 启动本机 Google Chrome `158.0.8127.91`，`channel: chrome`、headless、独立持久 Profile，执行参数 `--no-first-run --no-default-browser-check`。可执行文件 `C:/Program Files/Google/Chrome/Application/chrome.exe`。没有安装依赖。
- 使用当前 S04-A 代码中的 S03 统一控制中心及既有独立测试宿主；第二轮住宅 `http://127.0.0.1:51141`、债权 `51142`、模板 `51143`、异常 `51144`。Chrome 环境、Profile 及 URL 见 [environment.json](evidence/S04-A-VERIFY-03/attempt2/environment.json)。本轮宿主已关闭。
- 两轮均使用独立 Profile 和 Sandbox 数据。第一轮因在权益表单先确认映射、再选择文件，选择文件正常清除映射确认，权益保存为 Draft；没有 Offering 草稿时该 Draft 无正式编辑入口。保留首轮 [日志](evidence/S04-A-VERIFY-03/browser-log.json)与截图；第二轮使用全新独立 Profile 完成下述流程。

## 2. 正式页面住宅发行操作

下列操作由真实 Chrome 在正式 Issuer 页面点击、填写和通过 `input[type=file].setInputFiles()` 选择现有虚构 PDF 完成；控制中心只返回 KYB、套餐、钱包、文件扫描及原发行任务的模拟外部结果。完整逐步记录在 [第二轮浏览器日志](evidence/S04-A-VERIFY-03/attempt2/browser-log.json)。

| 步骤 | 路由及正式操作 | 实际结果与证据 |
| --- | --- | --- |
| 企业准入 | `/company` 完成五步 KYB，文件控件选择虚构注册 PDF；控制中心返回审核、Standard、钱包 | 正式申请提交，随后解锁资产页面；[01](evidence/S04-A-VERIFY-03/attempt2/01-kyb-file-selected.png)、[02](evidence/S04-A-VERIFY-03/attempt2/02-kyb-approved.png) |
| 资产 | `/assets` 正式资料检查 | 住宅资产 Ready；[03](evidence/S04-A-VERIFY-03/attempt2/03-asset-ready.png) |
| 权益 | 正式权益表单选择 `fictional-rights.pdf`，确认 25,000/25,000 Token 映射；控制中心返回原文件扫描，再正式检查 | 权益 `INS-a100c706-aa1a-45d4-b680-01f68140ae72-V1` Ready；[04](evidence/S04-A-VERIFY-03/attempt2/04-instrument-file-mapping-confirmed.png)、[05](evidence/S04-A-VERIFY-03/attempt2/05-instrument-readiness.png) |
| 未授权阻断 | `/assets?tab=发行管理` 创建 `OFF-3001` 草稿，正式控件选择 `fictional-risk.pdf`，披露保持内部；在 Offering 详情运行确认检查 | 正式页面拒绝确认，指出发行披露文件不可引用、缺少已授权公开版本化发行披露及权益文件；[11](evidence/S04-A-VERIFY-03/attempt2/11-authorization-blocked.png) |
| 合法修正 | 正式编辑 Offering 草稿，将披露权限设为公开；控制中心返回该原文件扫描。正式权益详情点击“修正当前权益草稿”，再次由文件控件选择虚构权益 PDF、设为公开，并重新确认 Token 映射 | 保存后权益回到 Draft；原新文件扫描后，正式“完成权益检查”重回 Ready；[19](evidence/S04-A-VERIFY-03/attempt2/19-instrument-repair-form.png)、[20](evidence/S04-A-VERIFY-03/attempt2/20-rights-reupload-public.png)、[24](evidence/S04-A-VERIFY-03/attempt2/24-rights-recheck.png) |
| 重新确认 | `/offerings/OFF-3001` 再运行检查并确认 | 内部发行确认通过、容量预留；Offering 固定引用 Asset v2、Instrument v1、Offering r4；[26](evidence/S04-A-VERIFY-03/attempt2/26-reconfirmation-result.png) |
| 发行及快照 | `/issuance-readiness/OFF-3001` 七组检查均通过，本人勾选责任声明并正式提交原任务 `ISS-OFF-3001`；控制中心仅对该任务返回执行中及核验成功 | 正式页面显示已发布、快照 `PUB-OFF-3001`、Token 未发行；固定文件引用包含 `fictional-rights.pdf` `FILE-1796280893512 v1`、`fictional-risk.pdf` `FILE-1796280744463 v1`；[29](evidence/S04-A-VERIFY-03/attempt2/29-issuance-task.png)、[33](evidence/S04-A-VERIFY-03/attempt2/33-task-after-external-running.png)、[36](evidence/S04-A-VERIFY-03/attempt2/36-publication-snapshot.png) |
| 重复与覆盖保护 | 已发布后重访权益及 Offering，并在发行准备页再次尝试发起 | 已确认权益和 Offering 无覆盖入口；“确认并发起发行”按钮禁用，仍为原任务及 `PUB-OFF-3001`，未发生第二次发行；[37](evidence/S04-A-VERIFY-03/attempt2/37-published-instrument-locked.png)、[38](evidence/S04-A-VERIFY-03/attempt2/38-published-offering-locked.png)、[62](evidence/S04-A-VERIFY-03/attempt2/62-duplicate-submission-guard.png) |

## 3. 文件上传、版本与历史边界

- Playwright `setInputFiles()` 确实选择了正式页面的真实文件控件，页面生成原文件元数据及扫描请求。旧权益文件 ID `FILE-1796280560046`，重新选择后新 ID `FILE-1796280893512`；两次记录均见第二轮控制中心浏览器日志。
- **正式文件服务未开放**，页面只记录所选文件信息；没有真实上传服务收到 PDF 字节的证据。生产法律授权、文件真实性和原件核验继续 `NOT VERIFIED`。
- 新 ID 虽进入发布快照，但页面仍标为 **v1**；旧 ID 仅可从本轮控制中心日志追溯，正式页面未展示独立旧版本。因此“新文件版本递增”和“历史版本正式留存”均 **未通过验收**。这不能由新 ID 或本地日志代替。
- 阻断发生在首次确认之前，没有旧的已确认快照可供失效验证；该项 `NOT TESTED`。确认后的固定引用与不可覆盖已实测。

## 4. P2 定向浏览器补验

| 项目 | 本轮结果 |
| --- | --- |
| 日期 | 住宅正式表单输入合法 `2026-12-01` 至 `2027-12-01`，保存并重开详情仍一致；见 [05](evidence/S04-A-VERIFY-03/attempt2/05-instrument-readiness.png) 与 [23](evidence/S04-A-VERIFY-03/attempt2/23-rights-after-rescan.png)。非法日期、空日期、格式错误日期未在本轮正式表单完成；已发布权益不可编辑，另一个隔离场景没有 Ready 资产。该三项 `NOT TESTED`，沿用先前 28/28 自动化通过记录，不能替代浏览器证据。 |
| 非债权文案 | 正式创建资产表单查看住宅、写字楼、商业商铺、工业与仓储物流物业、非上市企业普通股权；债权表单作对照。非债权字段使用资产/估值术语，债权表单保留合同本金、未偿本金等债权术语；[住宅](evidence/S04-A-VERIFY-03/attempt2/50-operations-asset-form.png)、[写字楼](evidence/S04-A-VERIFY-03/attempt2/51-office-template-copy.png)、[商铺](evidence/S04-A-VERIFY-03/attempt2/61-shop-template-verified.png)、[仓储](evidence/S04-A-VERIFY-03/attempt2/57-warehouse-template-copy.png)、[股权](evidence/S04-A-VERIFY-03/attempt2/54-equity-template-copy.png)、[债权](evidence/S04-A-VERIFY-03/attempt2/56-debt-template-copy.png)。此项仅检查正式表单文案，本轮未创建各模板资产详情。 |

## 5. 浏览器错误与结论

第二轮日志共 251 个动作、62 张 PNG。Chrome Console Error 26 条：21 条为独立宿主 CSP 拦截 Google Fonts，5 条为静态资源 404；`requestfailed` 21 条均为该字体请求的 CSP 拦截。未观察到业务 JS 异常或发行 API 失败；宿主错误不能省略。首轮原样保留，不计入第二轮通过结论。

**结论：** `阻断 → 修正草稿 → 正式文件控件选择 → 模拟扫描 → 重新检查 → 内部确认 → 原任务返回核验结果 → Sandbox 发布快照` 已取得本轮 Chrome 证据，主链 **PASS**。整轮 **BLOCKED**：真实文件接收服务、权益文件版本递增与旧版本正式留存没有证据，三个日期异常输入未完成浏览器补验。`PUB-OFF-3001` 仅是 Sandbox 模拟发布，不代表公开发行、法律文件授权、真实 KYB/KYC、资金、法定登记、链上部署或 Provider 已获验证。产品负责人需按上述风险决定后续交付；本轮不再重复测试，不进入 S06。
