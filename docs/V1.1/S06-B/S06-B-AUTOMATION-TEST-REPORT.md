# S06-B 自动化测试报告

最终业务源码：0fde6b2c49fed99b0570558df98635927b029036。只复用已安装依赖，没有下载安装。

| 检查 | 实际数量 | 通过 | 失败 | 跳过 | 退出码 |
|---|---:|---:|---:|---:|---:|
| Issuer 全部 src/*.test.mjs | 89 | 89 | 0 | 0 | 0 |
| S03 统一控制台 | 9 | 9 | 0 | 0 | 0 |
| V/M 全部 src/*.test.mjs | 92 | 92 | 0 | 0 | 0 |
| Issuer TypeScript --noEmit | 不计测试条数 | — | — | — | 0 |
| Issuer Vite Build | 不计测试条数 | — | — | — | 0 |
| V/M TypeScript --noEmit | 不计测试条数 | — | — | — | 0 |
| V/M Vite Build | 不计测试条数 | — | — | — | 0 |

三组全量合计 190 项，cancelled/todo 均 0。独立安全复核另跑 12/12，是上述 Issuer 子集，不重复计入合计。构建仅保留 bundle 大小警告，具体原文在 build.txt。

Issuer：`node --test src/*.test.mjs`（脚本展开并保留全部文件名）；控制台：`node --test docs/V1.1/joint-test-console.test.mjs`；类型：`node node_modules/typescript/bin/tsc --noEmit`；构建：`node node_modules/vite/bin/vite.js build`。V/M 在独立 detached 工作树以同类命令执行，没有改原工作树。

覆盖本金/利息上限、半额发行、前后转让及新受让人、缺映射、局部/整体缺史、晚交付、冻结/重载、重复 push/Claim/Unknown、已付作废重建拒绝、部分/全额转让清偿、重复处置、Draft 恢复及已确认版本保护。

开发失败没有删除：attempt-* 保存相应全量日志与退出码。包括 86 项时 85/1 的编辑按钮断言、旧迁移夹具悬空付款，以及 native configLoader 的 JSON import 失败；随后修正测试夹具/正常构建方式。更早一次写入脚本的 CRLF 定位错误造成 73 项中 2 项失败、TypeScript 失败（原始输出保留于对话）；均不作为通过证据。一条开发串行命令只返回末尾 tsc 退出码，未把其中 4/5 的债权测试标成通过。最终 runner 对每条命令单独采集退出码。

原始依据：evidence/S06-B/checks.json、vm-checks.json 及各 *.txt；可重跑 run-checks.cjs。V/M 基线为 30e3468ab19a1f709dc128f2b8246dce53865a42。
