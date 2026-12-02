# S01-A P1 专项修复验收（V/M，2026-12-02）

## 基线与保护

- 修复工作树：`.worktrees/s01a-vm`，分支 `codex/s01a-vm-p1`，代码与证据提交 `7783169ccc0e56d6669f50446413e44b8ae9e768`；父提交精确为 PR #23 审计 HEAD `3afc259be05363ae1671874a0ea14185646fb9e3`。
- 原 S02 工作树 `.worktrees/v11-vm` 的 7 个未提交文件未修改；未将其 `investorContent.ts` 草稿作为本轮依据。PR #21、V1.0 冻结基线未修改。

## P1-01：V/M DTO 消费

- `publishedDisclosure.ts` 逐项核对无 SPV 发行企业、双角色 SPV 权益发行主体与收益／偿付责任主体，并拒绝缺失关联。真实双角色反例与正例见 `publishedDisclosure.test.mjs` 及 [Chrome 结果](evidence/S01-A-20261202/browser-result.json)。
- 原内置披露快照第 3、4 条是**历史单角色 SPV 数据**：其 `right.legalIssuer` 为 SPV，但角色仅声明收益责任／偿付责任，缺少权益发行角色。不得将不可变历史发布快照改写成双角色或放宽校验。`data.ts` 逐条隔离并显式报告这两条错误，其他有效披露仍可读取。[Chrome 截图](evidence/S01-A-20261202/03-dto-browser-route.png)显示错误与有效项目并存。
- **待产品／法律确认**：如需要重新公开这两条项目，应由有权主体确认权益发行角色和原法律文件后形成新发布版本。旧版本继续不可作为当前有效文件或项目。此两条数据的合法修复 **BLOCKED**，校验代码不受阻。

## P1-02：法律文件

- `InvestorContentPage.tsx` 删除程序生成的 `data:text/plain` 法律文件查看与下载。未核验时显示“文件原件尚未提供／文件暂不可查看”，不展示快照中的虚构文件名；已发布文件信息保留，真实原件核验成功后才显示服务返回的文件名和 Blob 查看／下载入口。
- `authorizedFile.ts` 按原发布编号、文件 ID、版本及 V/M 渠道请求授权，校验服务返回的文件元数据、有效期和实际非 HTML／JSON／纯文本文件字节。未授权、版本错、历史文件替换、链接失效均返回不可查看。自动化 5 个正反例见 `authorizedFile.test.mjs`。
- [Chrome 正式发布记录缺服务截图](evidence/S01-A-20261202/01-published-file-unavailable.png)、[旧示例无来源截图](evidence/S01-A-20261202/02-unpublished-example-unavailable.png)：均无下载入口；Console Error 0。[浏览器日志](evidence/S01-A-20261202/vm-browser.log)。浏览器中**真实授权文件正例 NOT VERIFIED**，因无真实文件服务；单测正例使用模拟授权 API 与 PDF 字节，不能当作生产服务验收。

## P1-03：五项测试

- 干净 PR #23 基线复核：四项失败来自旧 `Mock`／示例文案断言与已批准的当前业务显示不符，保留测试并更新为准确的业务文案及非签署断言。
- 原审计所列第五项受未提交 S02 `investorContent.ts` 草稿影响；在本工作树干净基线原本通过。本轮由于无发布来源的静态示例公告必须隐藏，更新该测试为**明确的无虚构公告断言**，并新增历史订单不得误授权当前发布版本的断言。
- `node --test <src 下全部 *.test.mjs>`：退出 0，86/86；[完整日志](evidence/S01-A-20261202/vm-tests.log)。

## 工程与浏览器复核

| 命令（从 apps/investor-portal 执行，另注明） | 退出码 | 结果 |
| --- | ---: | --- |
| `node --test <src 下全部 *.test.mjs>` | 0 | 86/86 |
| `tsc --noEmit` | 0 | [日志](evidence/S01-A-20261202/vm-typecheck.log) |
| `vite build --outDir .worktrees/s01a-build-vm-20261202` | 0 | 产物位于独立目录；[日志](evidence/S01-A-20261202/vm-build.log) |
| `node docs/V1.1/s01a-browser.mjs`（仓库根目录） | 0 | Chrome 1440×1000，3 条定向路由，两个文件负例和 DTO 正反例，Console Error 0；[机器结果](evidence/S01-A-20261202/browser-result.json) |

**状态：P1-02、P1-03 的本机代码与证据 PASS；P1-01 校验 PASS，历史两条数据重新合法发布 BLOCKED。** 未验证生产文件授权服务、法律文件原件、真实资金与签署能力均 NOT VERIFIED。历史 FINAL-FIX 中的示例文件下载截图属于旧状态，不得作为本次通过证据。

