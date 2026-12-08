# S07 回归报告

## 自动化

| 范围 | 命令 | 结果 |
| --- | --- | --- |
| Issuer V1.1 | `node --test apps/issuer/src/*.test.mjs` | **128/128 PASS，0 skipped** |
| 统一测试控制台 | `node --test docs/V1.1/joint-test-console.test.mjs` | **9/9 PASS，0 skipped** |
| V/M V1.1 | `node --test apps/investor-portal/src/*.test.mjs` | **93/93 PASS，0 skipped** |
| Issuer TypeScript | `node apps/issuer/node_modules/typescript/bin/tsc --noEmit` | PASS |
| V/M TypeScript | `node apps/investor-portal/node_modules/typescript/bin/tsc --noEmit` | PASS |
| Issuer Vite | `node apps/issuer/node_modules/vite/bin/vite.js build` | PASS |
| V/M Vite | `node apps/investor-portal/node_modules/vite/bin/vite.js build --base=/investor/` | PASS |

原始日志位于 `evidence/S07/issuer-tests.log`、`console-tests.log`、`vm-tests.log`、`issuer-typecheck.log`、`vm-typecheck.log`、`issuer-build.log` 和 `vm-build.log`。

## S07-00 安全回归

`history-browser.json` 共 5 项断言：

- V 和 M 在缺失计算快照时仍显示原已支付本金、金额 200,000 U、状态已支付；
- 重载后记录保持，领取本金按钮不重新出现；
- 原支付记录未被只读页面修改；
- 原 Unknown 保持待核实，不创建替代请求；
- 缺少持有人归属时仅显示历史记录不可用，不泄露金额或生成账户记录。

## UI/UX 回归

- V/M 页面不再把未知金额显示为 0。
- 本金和收益保持独立展示。
- 正式页面不生成 `data:text/plain` 文件，也不展示虚构文件名。
- M 仍要求有效 Listing；Listing/渠道状态不改变既有订单和持仓。
- 登录成功返回原页面；订单、持仓、收益和工单按当前账户与渠道隔离。
- 认购四步继续在文件原件和签署服务未开放时阻断正式下单。

## 运行噪声

Chrome 记录到 favicon 404 和外部 Google Fonts 被本地 CSP 阻断；无 page error。业务页面截图和断言仍成功，详见 JSON 原始日志。

