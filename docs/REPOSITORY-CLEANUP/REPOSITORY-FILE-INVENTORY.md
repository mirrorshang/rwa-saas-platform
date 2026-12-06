# 仓库文件清理盘点

盘点基线：`release/v1.1-engineering-handover-20261206` @ `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8`。盘点日期：2026-12-06。

本文件只做文件治理判断，不执行 Git 删除、重命名、reset、clean、stash 或历史改写。根工作树存在未提交业务成果，本任务使用独立干净工作树。

## 1. 数量统计

| 指标 | 数量 |
|---|---:|
| 已跟踪文件 | 2220 |
| Markdown | 188 |
| 图片/截图 | 1297 |
| 脚本/源码文件 | 301 |

### 顶层目录

| 目录 | 文件数 |
|---|---:|
| `.audit-prod` | 2 |
| `"docs` | 32 |
| `(root)` | 3 |
| `apps` | 353 |
| `docs` | 1830 |

## 2. 分类统计

| 分类 | 文件数 | 处理建议 |
|---|---:|---|
| `ARCHIVE` | 1305 | 保留历史追溯，未来经链接审计后再决定是否移出主树 |
| `KEEP` | 604 | 继续保留并从权威入口引用 |
| `REVIEW` | 311 | 逐项确认引用、代码依赖和证据关系 |

### 文档目录分类

| 分类 | 文件数 |
|---|---:|
| `ARCHIVE` | 1215 |
| `KEEP` | 338 |
| `REVIEW` | 277 |

## 3. 结论

- 当前没有文件达到可以直接标记为 `REMOVE` 的证据门槛；本分支不执行删除。
- S06/S07/S08/S10、V1.0 Frozen、Platform Admin P-01～P-18、正式源码和测试继续 `KEEP`。
- S01～S05 阶段报告、早期联测证据和旧 V/M 文档标为 `ARCHIVE` 候选，但必须保留原始 Commit/Tag 和反向链接。
- `apps/investor-portal/qa/` 中的早期浏览器截图/日志不作为当前手册截图；S07 `docs/V1.1/S07/evidence/S07/` 是当前主截图来源。
- `REVIEW` 项必须在后续清理 PR 中逐项核查 Markdown 引用、代码引用、Git 历史和安全证据，不能按文件名批量删除。

## 4. 重复和链接检查

- Markdown/PNG/JPG/JSON 按 SHA-256 检查得到 151 组内容重复候选；重复候选仍需核对用途、尺寸、证据上下文和引用后再处理。
- 本任务新增三端手册统一归档在 `docs/V1.1/S08/`，旧操作指南保留为历史增量参考，不再作为新工程师的首要入口。
- 完整逐文件分类见 [FILE-CLASSIFICATION.csv](FILE-CLASSIFICATION.csv)。

## 5. 权威入口

- [三端使用手册索引](../V1.1/S08/USER-MANUALS-INDEX.md)
- [统一工程交接](../ENGINEERING-HANDOVER/README.md)
- [S10 文档清单](../S10/DOCUMENT-INVENTORY.md)
- [S07 页面验收矩阵](../V1.1/S07/S07-PAGE-ACCEPTANCE-MATRIX.md)

## 6. 原始证据

- 正式分支：`release/v1.1-engineering-handover-20261206`
- 正式 Tag：`handover-v1.1-20261206`
- 本任务分支：`chore/v1.1-repository-cleanup-user-manuals-20261206`
- S06/S07 安全与页面证据不因本盘点被移动或删除。
