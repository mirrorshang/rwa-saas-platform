# Batch 07 Issuer Offering 整改记录（2026-12-11）

## 范围与依据

基于 Batch 06 Issuer 累计分支与已批准 V11-025/033/035/036/038、QA-RULE-005。仅 Issuer 前端与 Mock；V/M、Website 留待各自人工验收。旧 R2-05 的两步人工确认页面顺序由台账已批准补充规则替代，原七组实质校验仍执行。

## 实施

- 发行列表的状态标签与筛选同取有效认购状态。
- 详情回显草稿容量、最低 Token、收款钱包、测算依据、风险摘要及文件；草稿不显示已募集或已预留数据。
- 草稿只读预检查；详情内显示六类企业条件、Sandbox 执行服务和一次责任声明。最终 Mock 操作重新核验、固定快照、预留容量并创建唯一任务；失败原状态不变。
- 草稿无下游记录时可从更多操作二次确认删除；确认和发布后禁止普通删除。

## 变更文件

- `apps/issuer/src/{App.tsx,issuerPage.test.mjs,issuerModule02.ts,issuerOfferingLaunch.ts,issuerOfferingLaunch.test.mjs,offeringLifecycle.ts,offeringLifecycle.test.mjs}`。
- `docs/PRODUCT/{V1.1-PRD-DELTA,V1.1-JOINT-BUSINESS-FLOW}.md`、`docs/V1.1/{ISSUER-V1.1-ENGINEERING-HANDOFF,S08/engineering/DATA-DICTIONARY}.md`、本报告。

## 验证与验收边界

新增定向 Node 测试 4/4 PASS；既有 Issuer 模块 02 回归 10/10 PASS，模块 01 回归 20/20 PASS；`git diff --check` PASS。完整页面、TypeScript、Build 待 CI；浏览器视觉与人工验收尚未完成。真实服务端原子事务、生产技术 Gate 和资金执行未验证。保持 Draft PR，不合并 main、不关闭台账。
