# S02 + S03 本地基线整合验收（2026-12-02）

状态：基线整合 PASS，允许进入 S02。此结论不代表 S02 或 S03 验收完成。

## 提交与工作树

- Issuer：`codex/s02-s03-issuer`，起点 `afc4f3829eaf69d4f4d7287df53027bf415c6a66`。
- V/M：`codex/s02-s03-vm`，起点 `3757deed239a75383d1606cf88ede342b92ee1f2`。
- `afc4f382` 为获批 S01-A-01 测试迁移与证据独立本地提交，其父为 `d1dddd0fb401d081c745070500208807d1677cd8`。S01-A 两端修复提交完整保留。
- 没有推送或修改 PR；原 S02 工作树未进行 reset、stash、clean、checkout 或文件写入。

## 保全与冲突分析

全部17个原工作树的分支、HEAD、完整status、tracked/staged diff及未跟踪文件列表已保存于工作树外 `../s02-s03-preservation-20261202`。原S02的8个修改文件已保存字节内容和SHA-256；本报告对应证据目录另保存副本。

6个文件按原草稿逐字节迁移：Issuer `App.tsx`；V/M `AccountPage.tsx`、`OrdersPage.tsx`、`PostInvestmentPage.tsx`、`SubscriptionPage.tsx`、`redesign.tsx`。

两处实质冲突在应用前已报告并分析：

1. `investorContent.ts`：保留S01-A的历史发布版本授权与渠道隔离；合入S02的3条消息标题文案。没有恢复无来源公告。
2. `InvestorContentPage.tsx`：旧S02草稿永久禁止所有文件查看，S01-A已提供经授权服务核验后才开放的真实文件路径。保留已批准S01-A授权、版本、失效检查；合入S02消息说明和文件空态，不用旧草稿覆盖安全修复。

冲突两方完整源文件均保留于保全目录，原草稿未删除。换行CRLF造成的伪冲突通过仅在分析副本归一化消除。逐文件原始和整合后哈希、原草稿副本及解决说明见 [migration.json](evidence/S02-S03-BASELINE-20261202/migration.json)。

## 基线验证

全部命令从相应 `apps/issuer`、`apps/investor-portal` 执行。使用既有依赖链接，无新增依赖。构建输出分别为同级 `s02-s03-baseline-build-issuer` / `s02-s03-baseline-build-vm`。

| 检查 | Issuer | V/M |
| --- | --- | --- |
| `node --test src/*.test.mjs`（实际展开文件） | 74/74，fail0、skip0 | 86/86，fail0、skip0 |
| `tsc --noEmit` | 退出0 | 退出0 |
| `vite build --outDir <外部目录>` | 退出0 | 退出0 |
| S01-A关键校验源码 | DTO校验器及测试与批准基线一致 | 授权文件模块、DTO模块及对应测试与批准基线一致 |
| 原草稿保护 | 1文件原始哈希未变 | 7文件原始哈希未变 |

完整实际命令、工作目录、时间、退出码：[commands.json](evidence/S02-S03-BASELINE-20261202/validation/commands.json)。对应完整输出保存在同目录。构建保留既有chunk体积提示，不以此推断生产性能。

## 后续顺序与边界

S02三端页面及文案矩阵 → S02定向验收与独立提交 → S03测试能力清点和统一控制中心 → S03独立验收与提交 → 联合验收停止。

历史两条SPV记录继续隔离，真实文件服务、生产资金、身份、法律及链上服务仍NOT VERIFIED。不得进入S04或改变金融规则。原停工交接章节不改写。
