# S08 页面与证据索引

S08 复用 S07 已验收证据，不重新执行全量浏览器验收。

## 1. 主要证据目录

- Issuer、V、M 和正式页面：`docs/V1.1/S07/evidence/S07/`
- S07 页面矩阵：`docs/V1.1/S07/S07-PAGE-ACCEPTANCE-MATRIX.md`
- S07 最终交接：`docs/V1.1/S07/S07-FINAL-HANDOFF.md`
- 住宅/债权联合证据：`docs/V1.1/evidence/joint-dubai-20261130/`、`joint-debt-20261130/`
- Claim 定向证据：`docs/V1.1/evidence/joint-claim-residential-20261201/`、`joint-debt-claim-20261201/`

## 2. 页面证据映射

| 交接主题 | 证据 |
|---|---|
| Issuer 工作台、资产、权益、Offering、发行准备 | `001`–`027` Issuer PNG 与 `pages-browser.json` |
| Issuer 投资者、资金、Token、收益、报表、企业 | `005`–`022` Issuer PNG |
| V/M 登录、机会、详情、账户和钱包 | `028`–`045`、`067`–`080` |
| V/M 订单、持仓、收益、本金 | `039`–`045`、`078`–`084` |
| V/M 消息、披露、客服和工单 | `046`–`056`、`085`–`095` |
| 四步认购和公开模板 | `public-*.png`、`107`–`119` |
| 住宅/债权收益和 Claim | 联合住宅、债权和 Claim 目录中的 PNG 与 JSON |

## 3. 质量检查

- S07 页面矩阵记录 125 个页面/视口观察，正式 V/M 页面模式 28 个观察。
- 证据中的 Mock、测试宿主、文件待核验和生产未接入提示必须保留。
- 不引用包含 Cookie、Token、真实凭据或浏览器 Profile 的材料。
- 截图是页面与交互证据，不是生产后端、Provider、支付或法律能力证明。
