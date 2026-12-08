# S05 V/M 渠道及 S04 并行隔离审计

基线：V/M `30e3468ab19a1f709dc128f2b8246dce53865a42`；Issuer `8a7684cb4851e8526e86943d18e0b89845465ca1`。本次测试仅为本机页面及联测宿主证据，不是生产权限渗透测试。

## 运行隔离

| 检查 | 本次事实 | 结论 |
| --- | --- | --- |
| 工作树与分支 | S05 位于 `C:/Users/82623/.codex/worktrees/s05-vm-audit/RWA SAAS`，分支 `codex/s05-vm-full-browser-audit`；S04 位于原独立工作树 | PASS |
| 构建产物 | V/M 与 Issuer 各自在 S05 工作树 `.audit-build/vm`、`.audit-build/issuer`，未写原 S02/S03 或 S04 构建目录 | PASS |
| 服务端口 | 普通 V/M 预览只在 `127.0.0.1:5265`；联测宿主每轮四个随机 loopback 端口，退出后关闭本轮宿主 | PASS |
| 浏览器 | 公共页面与联测各用独立 Chrome profile 和 CDP 端口；未复用 S04 浏览器上下文 | PASS |
| 数据 | 每轮联测随机来源/浏览器 profile 中建立本地账户与订单；只通过页面和控制台 UI 操作，未直接写业务 localStorage | PASS |
| 原工作树 | S04、S02/S03 仅只读核对 HEAD/status，未编辑、停止服务或清理其进程 | PASS |

## 渠道与企业可见性

1. 同一测试邮箱先在 `/m` 建号，访问 `/v/harbor/account` 仍是未登录，再分别在 `/v/harbor` 和 `/v/cedar` 建号。M 的 KYC/MPC 变为 approved/ready 后，V 海岚 KYC 仍未开始。证据：`joint-m-account-created.png`、`joint-v-unchanged-after-m-login.png`、`joint-v-kyc-after-m-approval.png`。**本机账户隔离 PASS**。
2. M 在同一浏览器中可看两家旧静态项目；海岚 V 只显示本企业住宅及房地产预览，杉衡 V 只显示本企业债权及私募预览。证据：两家 V 首页/列表与 M 列表截图。**公开视图范围 PASS（样本范围）**。
3. M 住宅订单完成后，M 债权余额不足失败；V 杉衡债权订单单独完成，V 海岚住宅原单查询后失败。M/V 订单页未互相显示另一渠道订单。证据：`joint-m-orders.png`、`joint-v-orders.png`。**本机订单与持仓隔离 PASS**。
4. M、V 杉衡分别从安全页退出，原渠道显示登录页；访问另一渠道账户时仍为已登录。各自重登后返回原订单列表且历史订单保留。证据：`joint-m-account-after-logout.png`、`joint-m-other-channel-after-logout.png`、`joint-m-relogin-return.png`、`joint-v-account-after-logout.png`、`joint-v-other-channel-after-logout.png`、`joint-v-relogin-return.png`。**本机会话隔离 PASS**。
4. 两端消息与工单分别在本人当前渠道创建/显示。未对猜测另一渠道动态 ID 的全部直链做穷尽攻击测试，**生产鉴权 NOT VERIFIED**。

## M Listing 与公开授权

V1.1 Developer PRD 明确：联合联测只载 Issuer 当前 Publication；M 仍需 P 的独立有效 Listing；普通单独预览保留历史静态演示资料。此次 M 公共预览所见住宅/债权不能用来证明有效上架，也不能直接归为 Listing 缺陷。联合测试宿主浏览器使用独立本地场景，但本次未从 Issuer 正式页重新形成完整 Publication→Application→P 决议→Listing，再分别验证未批准、拒绝、暂停、下架和历史文件权限。此项 **BLOCKED**；需在下一轮具备权威样本时复核。历史 S02/S03 证据不能替代本次。

## 与 S04 的关系

S04 Issuer 验收并行执行；S05 只读取 Issuer 的已提交基线与 S03 测试宿主源码，未修改 S04 目录、HEAD、测试数据或端口。S05 的 Mock Issuer 构建与浏览器来源由本次工作树独占。未发起 Github 推送、PR 合并或 S06 联测。完成前的最终 `git status`/端口核对记录见证据索引；如 S04 在并行期间自行变化，不据此推断 S05 修改了它。
