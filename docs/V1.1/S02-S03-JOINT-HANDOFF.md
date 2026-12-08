# S02 + S03 联合交接报告

日期：2026-12-03。范围：RWA SaaS V1.1 的正式页面 UX 整改、统一本机测试控制中心及联合验收。生产服务、生产安全和法律效力继续标记为 NOT VERIFIED。本报告不启动 S04。

## 基线与提交

- S01-A-01 Issuer 本地提交：`afc4f3829eaf69d4f4d7287df53027bf415c6a66`，父提交 `d1dddd0fb401d081c745070500208807d1677cd8`。
- S01-A V/M 本地提交：`3757deed239a75383d1606cf88ede342b92ee1f2`。
- S02 Issuer：`b12b04180a1d2db13db21947fce65b4445e851ab`。
- S02 V/M：`e70e8bf57601dae9ffdb77d95820f8dbccb26927`。
- S03 Issuer 本地提交：`711e10a00fbe2cceb01fa004677c1313d37b2c7d`。
- S03 V/M 本地提交：`edbd6d244bcf0a7df5bdebc55e898551513d2680`。未推送、未合并、未修改 PR #22/#23。

原 S02 工作树 `v11-issuer`、`v11-vm` 的未提交草稿已完整备份并逐文件校验后迁移。原草稿、S01-A 修复和 V1.0 冻结基线未被覆盖。保护记录见 `docs/V1.1/evidence/JOINT-20261202/preservation-and-business-guards.json`。

## S02 结果

Issuer 正常页面删除环境提示和普通测试入口，Free 套餐改为正式准入说明；业务状态、文件、钱包、KYB、资金、收益和债权本金页面改为面向企业用户的下一步说明。V/M 删除普通页面预览说明，统一使用份额、权益凭证、法定登记、收益分配和本金偿还等用户术语；未提供正式法律原件时禁止查看和下载虚构文件。旧 `/demo`、`?demo=1` 和 Issuer `?test=1` 不再打开普通页面控制器。

S02 证据包含初次扫描失败及修正后的定向证据，避免把首次失败改写成通过。最终 Issuer 复核覆盖首页、企业页、发行准备页三种宽度；V/M 复核覆盖详情、账户、认购文件、披露、收益和订单相关页面。证据目录为 `docs/V1.1/evidence/S02-20261202/`。

## S03 结果

统一 `/test-console` 只在显式本机会话中运行，四个场景使用独立 loopback 来源。宿主检查 Host、Origin 和跨站 Fetch 元数据，入口需要一次性会话换取 HttpOnly/SameSite cookie；CSP 只允许同源连接；非 GET 被拒绝，`/api/*` 不连接生产服务。

控制中心保留并集中以下能力：住宅和债权关联资料准备、Issuer 原 KYB/套餐/钱包/文件/发行任务结果、V/M Listing 决议、账户和钱包结果、付款/余额不足/授权失败/Unknown、订单配售/登记/交付、收益/Claim、债权本金台账、备份和场景重置。业务动作仍通过原函数和原页面守卫完成，控制中心不直接伪造正式业务结果。

旧 Issuer DemoConsole、V/M `/demo`、账户钱包控制、四步推进按钮、订单和分配控制已迁移到中心内部模块。普通页面不显示这些控制入口。迁移表见 `S03-OLD-TEST-ENTRY-MIGRATION.md`，场景覆盖见 `S03-SCENARIO-COVERAGE-MATRIX.md`。

## 验收结果

- Issuer 源码测试：75/75 PASS。
- V/M 源码测试：最终 92/92 PASS。
- Issuer、V/M TypeScript：退出码 0。
- Issuer、V/M Vite Build：退出码 0，输出在工作树外独立目录。
- 统一控制台定向测试：9/9 PASS。
- 宿主隔离测试：1/1 PASS。
- 普通入口门控：7/7 PASS。
- 住宅、债权完整发行：2 条浏览器流程、19 个页面采样、零 Console Error。
- Listing 和跨端订单：28 项浏览器断言 PASS。
- 统一控制中心最终定向：37 项断言 PASS。
- 三宽度控制中心、无效验证码不建号、旧入口关闭：7 页 PASS、零 Console Error。

实际命令、输出、截图和 JSON 结果见 `docs/V1.1/evidence/JOINT-20261202/` 与 `docs/V1.1/evidence/S03-20261202/`。保护工作树与业务模块检查均通过，原两条历史 SPV 数据仍隔离。

## 未验证与待决策

- 真实授权文件原件、下载服务、KYC/KYB、钱包签名、支付、资金主账、法定登记、链上部署和法律服务均 NOT VERIFIED。
- 历史第 3、4 条单角色 SPV DTO 的合法重新发布仍 BLOCKED，不能通过技术校验推断其法律适格。
- Claim 失败/Unknown 重试、法定本金映射、AED 到 U 的生产换算和法律适格性需产品/法律决策。
- 本机 localStorage、虚构 PDF 和隔离宿主不能替代生产权限与生产安全。
- S04 的全站逐字段、所有角色权限和全部异常组合浏览器验收未执行。

## 停止点

本 Goal 在 S03 联合验收完成后停止。后续工作应由产品负责人另行下达单项指令；不得自动进入 S04、推送 GitHub 或合并 PR。
