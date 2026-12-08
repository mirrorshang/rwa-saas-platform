# S06-B 测试与证据审计

## 当前 HEAD 与独立重跑

Issuer：`984af912d304be5e38724a3e17bbf5c21b3a9bd2`。V/M 独立审计副本：`30e3468ab19a1f709dc128f2b8246dce53865a42`。

本轮独立命令及日志在 `evidence/independent-checks.json` 与同目录 `.log`：

- Issuer：89/89，0 fail、0 skip；
- Test Console：9/9；
- Issuer TypeScript：exit 0；
- Issuer Vite build：exit 0，产物写入新审计目录；
- V/M：92/92；
- V/M TypeScript：exit 0；
- V/M Vite build：exit 0，产物写入新审计目录。

住宅正式浏览器回归：`evidence/residential-browser-result.json`，7 项断言全部通过，保存 V/M 状态、Issuer 状态和截图。住宅探针：`evidence/residential-snapshot-probe-result.json`，两项历史损坏均实际拒绝验证但继续支付，证明正向绿灯不覆盖关键反例。

## 原 S06-B 浏览器材料复核

`docs/V1.1/S06-B/evidence/S06-B/browser-session.json` 实际为 85 条操作记录，另有 close；23 console error、0 pageerror、15 request failures、4 HTTP errors。4 个 HTTP 错误均为 favicon 404；其余主要是本机 CSP/字体噪声。不能把它简化为“零 Console Error”。

85 条步骤与 `browser-commands.json` 前 85 条逐项一致；截图和业务 ID 可对应到 `DST-1001` 至 `DST-1013`、`HSP-3003`、`DPA-3025/3026` 等证据。正式 Token 处置步骤由 Issuer 页面发起，重复按钮被禁用；记录中的 tx 为 `SANDBOX-DISPOSE-*`，只能证明 Sandbox 处置，不是真实链上销毁。

原 S06-B 报告自身承认住宅完整双端 Claim 浏览器流程本轮未重跑；本轮已补跑正向住宅流程，但也发现历史损坏门禁失败。

## Standards / Spec 轴

Standards：未发现根 `AGENTS.md` 或 `apps/issuer/AGENTS.md` 的硬性规范违反；测试文件有一处低优先级重复循环 smell。Spec：住宅共享支付路径缺失历史快照验证，是未满足“缺少历史事件拒绝基于不可靠快照支付”的 P1 要求。

## 限制

所有测试与浏览器记录均为 Sandbox；未验证生产 Provider、真实链上 Token burn、真实数据库事务/并发锁、外部事件稳定幂等 ID。测试数量通过不等于这些能力已验证。
