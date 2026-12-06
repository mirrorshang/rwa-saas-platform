# S07 页面验收矩阵

证据目录：`docs/V1.1/S07/evidence/S07/`。  
页面实访脚本：`pages-browser.mjs`、`public-browser.mjs`。  
Chrome：158.0.8127.108，Headless，本机隔离宿主。

| 端 / 版本 | 页面组与真实路由 | 验收 | 证据 |
| --- | --- | --- | --- |
| Issuer V1.1 | `/`、`/assets`、`/instruments`、`/offerings`、`/issuance-readiness` | PASS；工作台、资产、权益、发行准备和详情页无横向溢出 | `pages-browser.json`；001–027 PNG |
| Issuer V1.1 | `/portal`、`/investors`、`/funds`、`/token`、`/revenue`、`/reports`、`/company` 及各 Tab | PASS；状态标签、表格、操作入口和空/异常状态可见 | `pages-browser.json`；005–022 PNG |
| V V1.1 | `/v/dubai-debt-b` 投资机会、企业、债权详情、账户、订单、持仓、收益、本金、消息、披露、客服 | PASS；账户与渠道隔离、返回原页面、Unknown/失败状态和工单闭环 | `pages-browser.json`；028–066 PNG |
| M V1.1 | `/m` 同等共用页面及跨 Issuer 列表 | PASS；M 使用独立账户和 Listing 视图，不复制 V 私有记录 | `pages-browser.json`；067–105 PNG |
| V/M V1.1 | 住宅 `/opportunities/residence-01`、`/subscribe/residence-01/{quote,documents,payment,progress}` | PASS；资产详情、四步认购、文件原件待核验提示和不可提交状态 | `public-browser.json`；`public-*.png` |
| V V1.1 | `office-01`、`shop-01`、`industrial-01`、`private-01` | PASS；模板预览不提供认购入口，不伪造成熟产品能力 | `public-browser.json`；`pages-browser.json` |
| V/M V1.1 | 1280×800、1440×900、1920×1080 核心首页、机会列表、债权/住宅详情、订单、钱包 | PASS；scrollWidth 不超过 viewport，未发现遮挡和越界 | `pages-browser.json`、`public-browser.json` |
| Issuer/V/M | 登录、搜索无结果、清空筛选、客服表单校验、提交工单、回复、重载 | PASS | `pages-browser.json` 的 `checks` |

## 页面状态说明

- `pages-browser.json` 共 125 个页面/视口观察，0 个 page error。
- `public-browser.json` 共 28 个正式页面/视口观察，0 个 page error。
- Chrome 日志中保留了宿主 favicon 404 和被 CSP 阻断的外部字体请求；这些是测试宿主资源噪声，不是业务 JavaScript 错误，也没有通过删除日志来隐藏。

