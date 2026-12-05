# 统一测试控制台使用指南

统一控制台只用于本机测试数据准备和外部服务结果模拟，不代替正式业务页面，不代表生产鉴权、资金或 Provider 服务。

## 1. 启动

从 Issuer 工作树执行：

```powershell
node docs/V1.1/s02-s03-check.mjs JOINT
$env:RWA_LOCAL_TEST_ONLY = '1'
node docs/V1.1/s03-test-host.mjs
```

宿主只绑定 `127.0.0.1`，输出一次性会话 URL。Issuer 和 V/M 必须使用独立构建目录，不能把一个 dist 同时当作两端。

## 2. 场景

- `residential`：住宅发布、V/M Listing、认购和收益 Claim。
- `debt`：债权发布、月息、本金、清偿和 Claim。
- `operations`：已有模板和运营数据准备。
- `exceptions`：失败、Unknown、余额不足、文件和状态边界。

场景使用独立端口和浏览器存储来源。重置只清理当前场景，不清理其他场景。

## 3. 正确操作顺序

1. 控制台准备虚构企业、资产草稿、文件元数据和外部结果。
2. 在 Issuer 正式页面完成企业、资产、权益、Offering、发行准备和任务提交。
3. 回控制台注入 KYB、文件扫描、钱包、发行任务结果。
4. 在 Issuer 页面确认发布快照并导出 JSON。
5. 在 V/M 正式页面完成账户、KYC、钱包、认购和投后操作。
6. 仅在控制台模拟外部支付、配售、登记、Token、收益或本金结果。
7. 导出场景日志和 JSON，记录来源、状态和请求号。

## 4. 控制台不应做的事

- 不直接替用户完成正式页面业务动作。
- 不把控制台准备的 Fixture 称为真实订单、真实 KYC 或真实资金。
- 不修改 localStorage 绕过 Ready、权限、重复请求和 Claim 守卫。
- 不输入真实身份证明、私钥、Cookie、Token 或生产凭据。
- 不把 `/api/*` 的 503 或本机宿主结果当成生产 API。

## 5. 结果解释

`success`、`failed` 和 `unknown` 只表示本机注入的外部结果。Unknown 必须查询原请求；失败重试必须生成新的尝试编号但保留原请求关系。测试日志不得包含秘密或会话材料。
