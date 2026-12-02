# S03 旧测试入口迁移清单

先实现中心并验证原能力，再删除普通页入口。原 S02 工作树和 S01-A 提交均未覆盖。迁移期间失败记录保留在 evidence/S03-20261202，不能当作通过。

| 原入口/代码 | 原能力 | 当前唯一位置/替代 | 保留证据 |
|---|---|---|---|
| Issuer 顶栏/侧栏 `?test=1` | 打开 DemoConsole | 普通入口删除；中心的 `/test-controls/issuer` 框架复用原组件 | 7 个旧入口负向检查；Chrome 企业模块、双发行流程 |
| `rwa-v11-open-test-assist` 隐藏事件 | 打开页面辅助面板 | 事件监听删除 | App diff；最终正常页无面板 |
| Issuer Dashboard 示例入口及 demoOpen | 打开相同旧面板 | 分支、变量和按钮删除 | 普通首页截图及 issuerPage 全覆盖 |
| Issuer DemoConsole | 企业/模板/日期/原任务/运营/投后 | 保留函数原实现，仅由中心挂载 | 企业模块截图；业务函数无变更保护；75/75 |
| V/M `/demo` | 页面场景、账户/KYC/MPC、订单、收益 | 独立路径拒绝；中心 `/test-controls/investor` | 场景目录、Chrome 模块与 92/92 |
| V/M 账户 `?demo=1` | 验证码提示、钱包结果、签名和默认钱包 | 普通页旧分支删除；验证码说明与 TestWalletControls 在中心 | Chrome 自有钱包挑战/验证/切换及错误验证码不建号 |
| V/M 四步进度旧模拟按钮 | 付款核实、配售、登记、凭证交付 | 普通页旧按钮及推进函数删除；中心原订单区复用 resolvePayment/advanceFulfillment | V/M 真实页面创建订单，中心独立推进、Unknown/余额不足 |
| DemoBusinessControls | 原订单异常/退款及工单状态 | 原函数不变，只在中心模块挂载 | 原 orders 测试；迁移后模块截图与渠道隔离 |
| DemoDistributionControls | 分配、Claim、本金依据及支付 | 原函数不变，只在中心模块挂载 | Chrome Claim 处理中/失败/Unknown/已付、本金 250+750；原安全测试 |
| joint-test-host.mjs | 旧 loopback 宿主 | 同一新宿主兼容启动器；显式启用/会话/来源限制一致 | host-isolation 1/1（多项 HTTP 断言） |
| joint-test-console.html | 草稿、原外部结果、Listing、备份/重置 | 扩展为唯一中心，旧 9 项测试保留 | 9/9；住宅/债权存储隔离实测 |

最后保留的组件是统一中心的内部实现，不是普通页面上的辅助面板。金融领域模块、权限条件、DTO/文件授权守卫、Claim 与本金规则没有更改。V/M 授权失败复用既有付款失败状态，并在中心操作记录标明注入原因；未新增正式交易状态。
