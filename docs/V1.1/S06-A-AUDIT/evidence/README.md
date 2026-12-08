# 独立审计证据

对象：S06-A `be5338b32b508fca1163ec554e950d29d0b2bc62`。本目录所有新截图/读回时间均为本轮审计，原 S06A 图仍在原目录。

- `retained-ledger.json`：原债权 Chrome Profile 的只读副本提取；含 Issuer 账本、V/M原订单、发布/Listing/分配投影等白名单业务值。没有导出账户验证码或会话值。私有 Chrome Profile 不提交，原 Profile 从未被本轮打开或修改。
- `read-preserved-ledger.cjs`：提取工具，仅复制原 Profile 后在60196静态只读页读取。运行前确认端口空闲；不能与原业务服务并行使用。
- `ledger-analysis.json` / `audit-ledger.mjs`：原12事件/13批次/26付款的独立微U对账及核心安全反例。`probes` 使用临时内存状态，没有注入浏览器；不作为浏览器PASS证据。
- `guard-results.json` / `guards.mjs`：多文件扫描、缺本金、Claim失败/重复/Unknown等核心函数探针。故意重置临时内存义务的极端探针只说明函数依赖历史快照，不能当作正常路径已发生重复领取。
- `interest-ledger-table.md`：按真实ID关联生成的逐期表，已嵌入账本报告。
- `historical-log-index.json`：完整解析原S06两份日志及S06-A两份日志后提取的关键动作索引；记录使用UTC，用户时间为Asia/Shanghai。
- `source-evidence-sha256.json`：14份历史报告、24张S06-A图和4份原始日志的SHA256。原文件保留。
- `browser-readback.cjs/json`、`AUD-01`～`AUD-06`：Chrome158独立正式页结果读回与住宅轻量冒烟；不重做原住宅发行。`browser-readback-attempt1.json`保留首次准备场景的时序失误，最终驱动等待可见入口后再导航。
- `screenshot-index-0/1/2.png`：S06A-05～25原图的缩略索引，仅便于视觉复核，不能冒充本轮新截图。
- `issuer-tests.txt`：77/77；`console-tests.txt`：9/9；`template-characterization.txt`：1/1特征复现；`typescript.txt`：成功无输出；`build.txt`：Vite构建成功。
- `template-characterization.test.mjs`：独立复制原页面测试并添加当前模板点击清空本金的特征断言；仅审计目录内变更。
- `audit-build-sha256.json`：本轮实际源码及dist指纹；不补造上轮运行缺失的构建哈希。
- `worktree-status.json`：保护工作树检查。S05有既存未跟踪 `.audit-build/`（本轮只读用于V/M静态渲染）；不应宣称所有历史工作树都干净。

重跑核心离线核算：仓库根 `node docs/V1.1/S06-A-AUDIT/evidence/audit-ledger.mjs` 与 `node docs/V1.1/S06-A-AUDIT/evidence/guards.mjs`。依赖现有Node24；不需生产网络。完整测试从 apps/issuer 运行，使用已有node_modules。测试、探针、历史浏览器证据与本轮浏览器观察分别报告，不互相替代。

原工作树与新审计checkout有8份文本的CRLF/LF差异；指纹文件同时记录两侧原始SHA256，全部内容去除换行差异后相同，图片逐字节相同。Git受保护路径diff为0，未改原报告。
