# S06 剩余事项核查（2026-12-05）

初始 Issuer：`5e4cd7f2654114bca461363651be9c1014ea1f46`；V/M：`30e3468ab19a1f709dc128f2b8246dce53865a42`。本轮独立工作树 `s06-final-issuer-closure`、`s06-final-vm-closure`。最终结果以同目录最终执行报告及原始日志为准。

| 事项 | 端 | 版本 | 已有证据 | 初始状态 | 是否需要处理 |
| --- | --- | --- | --- | --- | --- |
| 固定披露、币种、合同/预期利率区分 | Issuer/V/M | V1.1 | S06 跨端对账、DTO测试 | PARTIAL | 核验源码关系，补当前测试 |
| Listing状态与唯一性 | Issuer/M/P规则 | V1.1/P V1.0 | S03、S05、S06浏览器记录 | PARTIAL | 可复用代码相同证据；P前端不存在 |
| 账户/订单/持仓隔离 | V/M | V1.1 | S05，VM业务源码与30e3468相同 | PASS | 保留原证据边界，重跑当前自动化 |
| 部分转让本金及历史快照 | Issuer/V/M | V1.1 | S06-B安全12例 | PARTIAL | 当前共享资金门禁回归 |
| 住宅金额篡改/全缺史 | Issuer/V/M | V1.1 | 独立Spec探针确认5e4cd7f放行1500/500 | FAIL | 必须修复全部资金入口 |
| 新Claim资格与资金门禁同源 | Issuer/V/M | V1.1 | jointClaimEvents未校验资金来源 | FAIL | 必须处理 |
| 已有处理中/Unknown/已付事实重载 | Issuer/V/M | V1.1 | 装载含付款资格校验 | PARTIAL | 验证保留原请求和事实 |
| 当前住宅/债权Claim与本金截图 | Issuer/V/M | V1.1 | C住宅SHA错误，C债权未完成 | NOT VERIFIED | 必须补当前构建证据 |
| DTO法律主体跨字段 | V/M | V1.1 | publishedDisclosure.ts及双角色/错配测试 | PASS | 无需重复开发，重跑测试 |
| 虚构法律文件下载 | V/M | V1.1 | authorizedFile正式调用；样例仅测试引用 | PASS | 无需重复开发，生产文件服务未验证 |
| 历史5项测试失败 | V/M | V1.1 | S01-A-VM-FIX-REPORT四项文案、一项S02草稿 | PARTIAL | 当前实际测试确认 |
| GitHub集成交付 | Issuer/V/M | V1.1 | #21/22/23均Draft/Open/Unmerged；#22远端47ed1ae，#23为3afc259 | BLOCKED | Git传输失败且#22关系未核实；不重置/强推 |
| 生产服务 | 全端 | 生产Provider | 本机Sandbox不能证明生产 | NOT VERIFIED | 本轮不开发 |

S02专用Issuer/V/M工作树初查干净；根目录仍有旧prototype修改及未跟踪文件，全部保留。V1.0 Frozen、Website、P前端不在整改范围。
