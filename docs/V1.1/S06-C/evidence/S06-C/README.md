# S06-C 证据目录

本目录保存 S06-C 当前分支的测试输出、构建产物、住宅 Headless Chrome 结果、截图和安全反例脚本。

关键文件：

- `residential-browser-result.json`：当前 Issuer/V/M 构建住宅正向回归；
- `residential-snapshot-probe.mjs` 与其结果：缺失历史/篡改快照反例；
- `residential-browser.mjs`：住宅 Chrome 驱动；
- `debt-browser.mjs`：债权旧驱动适配尝试，因布局变化未通过，不能作为 PASS；
- `build/`：本轮独立构建产物。

所有浏览器和支付记录均为 Sandbox；生产 Provider、真实链上销毁和并发事务不在本轮已验证范围。
