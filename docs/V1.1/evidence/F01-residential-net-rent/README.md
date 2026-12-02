# F01 住宅净租金 · V/M 证据

源码 SHA `1d3710c07892c1b1630b62a950c0749fe255cfe2`；执行时间 2026-11-29 13:35～13:43（北京时间；`vm-run-log.json` 为 UTC）。CDP 运行时导入 Issuer 原始 DTO（SHA-256 `895fa803f79f79dcbed3606d5ab5e8a1dd61fb66aa5338a1d39c06d40371efca`），V 列表及详情展示项目和 8500 人民币 Mock 净租金、2026-11 期间、2026-11-28 核对日。浏览器派生 fixture 删除三项字段后，V 详情显示“未提供”，未自动出现 8500。V **PASS**。

为检查 M，浏览器派生 fixture 仅将 `mListingApproved` 改为 true；M 列表及直接详情仍被独立 Listing 决议门槛阻断，**BLOCKED**，见 `03-m-list-1440.png`、`04-m-detail-1440.png`。无实际 M 审批、真实租约或资金验证。
