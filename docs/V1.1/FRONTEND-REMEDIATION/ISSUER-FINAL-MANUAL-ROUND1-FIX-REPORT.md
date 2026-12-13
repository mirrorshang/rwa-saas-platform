# Issuer V1.1 最终人工验收第一轮定向修复报告

> 2026-12-14 更新：产品负责人确认本报告第一轮范围及后续细节补修人工验收全部通过，已阶段收口。最新状态、补修后的01～06页面与第二轮保护基线见[阶段收口记录](ISSUER-ROUND1-STAGE-CLOSURE-20261214.md)；下文保留原交付时的行为与待复测历史。

2026-12-13；[Draft PR55](https://github.com/mirrorshang/rwa-saas-platform/pull/55)。依据永久台账末尾第一至第三组及最新收口决策，只修本轮补充方案。当前状态统一：**已修复，待产品负责人复测**，不关闭、不合并、不转Ready。

## 修复范围及前后行为

| 编号 | 修改前 | 修改后 / 实际验证 |
|---|---|---|
| V11-066 | 合同租金必填，核实净租金选填 | 合同月租金选填；参考月净租金Ready必填，缺值与0区分。浏览器合同空、缺净租阻断、0通过及400正常值通过；不强制预期回报，不取参考值自动生成实际分配 |
| V11-067 | 自由期间及手填核对日期 | 必填参考月份选择，删除新表单手填核对日；详情/新披露同步，旧字段及冻结快照兼容保留 |
| V11-068 | 资产只可按月 | 按月/季度/半年/年，四选实际保存回显；权益分配周期仍独立 |
| V11-018 / QA-RULE-003 | 图片可选，陈旧Ready可继续引用 | 至少1张有效房产图，实际上传先解码；缺图可存草稿但真实Ready及新发行二次检查阻断。实际上传2张、排序换封面、移除最后1张及缺图保存/检查通过；历史确认/发布快照不回写 |
| V11-033 | 03/04只读少量关联摘要 | 保留01～07，同页三类资产/权益条款、图片顺序/封面/大图、Token映射及容量、期限/分配周期、SPV、钱包及文件版本/状态/披露范围。Draft拟引用版本，确认/发布用对应固定快照；缺版本不静默替换。浏览器三类字段、大图及公开/内部边界通过，固定来源自动回归通过 |
| V11-034/037/038 A02 | 声明后置灰但最终区缺补正原因 | 05/07同一四态结果、通过数和具体缺项；可进入资产、权益、钱包或发行对应编辑/字段，发行编辑保存返回原Offering重算；资料指纹变化须重新声明。受控OFF-3001为5/6，勾选仍禁用；选择未提供预期回报保存→6/6且声明清空→重新勾选后一次发起、刷新唯一原任务。原校验/容量/幂等不取消 |
| V11-034/037/038 A03 | Draft重复本期生命周期及原确认截止 | 草稿去独立空区、显示认购截止日期；确认后为发行进度与操作，七态/暂停/截止/结束/结算/完成逻辑原样承接，实际确认后的任务及进度可见 |
| V11-055 / QA-RULE-001 | 字符Logo、双重Issuer模拟门户预览及.example地址 | Logo真实上传/替换/移除、名称/前缀保存取消，完整已保存网址可复制、新标签打开实际V。移除缩略/完整门户预览；发行04公开复核保留。V核对本企业Logo/名称、已发布项目及图片、有效截止2027-03-28和暂停，未知企业明确不可访问，无默认项目回退 |

新租金方案A、Token、收益分配、报表及资金逻辑未重新开发。V端仅网站品牌/身份和公开项目承接必要改动，M与Website业务未修改；网站模板和自定义域名未开发。

交付同步时远端新增85bd77fb、4ba11892两条纯台账提交（后续第四/第五组建议，明确不在本轮范围）。已保留两条原提交和全部文字，将本轮未推送提交重放在其后；只解决台账末尾双方追加冲突。重放前实测代码SHA551373d0ab760879e4c8bf4983cde7ff2e01e2ae与重放后cfbbfbd69c989be8b85fd0cc3aa8d1f7e4274d4d的两端src目录diff为空，未改业务源码或实施新建议；浏览器原始SHA记录保留，最终交付另核对最新运行meta和CI。

## 验证结果与证据

| 项目 | 实际结果 |
|---|---|
| Issuer最终全量 | **235/235 PASS，0失败、0跳过**；[日志](ISSUER-MANUAL-ROUND1-EVIDENCE/issuer-tests.txt) |
| V相关测试 | **24/24 PASS**（网站路由、既有公开披露及domain）；[日志](ISSUER-MANUAL-ROUND1-EVIDENCE/v-related-tests.txt)；新网站隔离测试已加入V的CI test命令 |
| 两端TypeScript | PASS |
| 两端Build | PASS；[Issuer](ISSUER-MANUAL-ROUND1-EVIDENCE/issuer-build.txt)、[V](ISSUER-MANUAL-ROUND1-EVIDENCE/v-build.txt)。Issuer既有>500kB chunk提示保留 |
| 独立浏览器 | 三个不同业务case及Console最新均PASS；[完整尝试及证据索引](ISSUER-MANUAL-ROUND1-EVIDENCE/verification-summary.json) |
| UI | Offering声明/最终区1280、1440实际截图并查看，根页面无横溢；资产详情1440、实际V项目页1440截图已保存，V项目页已实际查看 |
| Git diff check | PASS；仅本轮授权路径及正式文档；最终提交后再核对 |
| CI | 提交后以[PR55 checks](https://github.com/mirrorshang/rwa-saas-platform/pull/55/checks)对应最终HEAD为准，不能拿旧提交CI代替 |
| 用户数据 | 所有浏览器操作为全新独立headless配置与专用受控场景；没有读取或重置用户当前账户存储，没有操作用户日常Chrome、鼠标或键盘 |

实测范围：

- 资产：合同租金留空，净租金/月份缺失，实际0和400，四种收租周期，2张真实PNG上传、排序、封面、全移除、缺图草稿/Ready阻断及详情。
- 发行：房地产、债权、普通股字段与图片；03/04同页资料、放大关闭；缺测算阻断与5/6汇总、补正保存返回、未提供回报重算、声明失效、重新声明后一次任务及刷新。
- 门户/V：真实Logo上传保存刷新、复制完整地址、新标签V应用meta确认、品牌及项目图、当前有效截止/暂停、未知企业无项目、取消修改、保留词阻断、Logo移除保存。前缀冲突与稳定企业身份由自动化正反例覆盖。
- 原OFF-3001用户截图场景在独立浏览器中采用同缺项的受控对应夹具复现（4.5%但测算依据缺失），并非读取或覆盖用户浏览器中的原记录。重现所用标准草稿及唯一测试期次由脚本明确构造，合法加载守卫保留。

失败历史保留：初始独立夹具项目轮次重复被恢复保护正确阻断，修改夹具为唯一轮次后正常；脚本对图片文字、债权字段和V项目完整标题的定位错误及导航等待已修正。初期favicon.ico404通过候选入口明确空图标处理；最终Console无错误。第一次本地全量234/235，新增门户组件的裸location在JSDOM不可用，改window.location；旧UI夹具同步新字段/必备图片后，原创建、检查、容量和唯一确认断言均保留。JSDOM图片解码边界替身不代替真实浏览器上传验证；最终有源码修补依据才再跑235全量，不重复无变化全量。

PNG和原始attempt位于worktree的apps/issuer/.candidate-cache/manual-round1*，没有将用户截图上传仓库。入库仅脱敏文本证据；已有Git LFS不可用，不下载或安装新工具。

## 实际修改文件

相对本轮起点fc90f0dd：

- Issuer页面/呈现：App.tsx、IssuerSiteSettings.tsx、OfferingReviewDetails.tsx、OfferingLifecycleActions.tsx、index.css。
- Issuer业务投影/规则：assetMoney.ts、residentialReference.ts、imageUpload.ts、offeringReview.ts、issuerSite.ts、issuerModule01.ts、issuerModule02.ts、v11AssetTemplates.ts、v11PublishedDisclosure.ts。
- Issuer测试/夹具：assetMoney.test.mjs、conditionResults.test.mjs、offeringReview.test.mjs、issuerSite.test.mjs、issuerModule01.test.mjs、issuerModule02.test.mjs、issuerModule03.test.mjs、issuerOfferingLaunch.test.mjs、v11Disclosure.test.mjs、issuerPage.test.mjs、issuerPage.fixture.mjs、test-fixtures/residential-reference.mjs。
- Issuer脚本：start-post-investment-candidate.mjs、verify-manual-round1.mjs。
- V最小承接：src/data.ts、domain.ts、issuerSites.ts、issuerSites.test.mjs、publishedDisclosure.ts、redesign.tsx、redesign.css；package.json只增加新路由隔离测试。老股固定企业钱包的当前已批准规则通过savedIssuerSite选项承接，其他渠道旧读取行为及测试保留。
- 文档：永久台账、PRD Delta、字段字典、状态机、联合业务流程、Issuer完整手册、工程师总交接指南、本报告和ISSUER-MANUAL-ROUND1-EVIDENCE文本目录。只加本轮实施段，不重整历史或修改冻结原文。

## 版本、入口与复测

| 项目 | 值 |
|---|---|
| 起始远端HEAD | fc90f0dd83ce7cae00f5088c62af08bfb0163e31；6个负责人新增文档提交完整保留 |
| 第一组提交 | d48db118（参考租金/期间/图片及真实门禁） |
| 第二组提交 | 192a4169（发行资料复核/补正/声明/进度呈现） |
| 第三组提交 / 应用源码SHA | cfbbfbd69c989be8b85fd0cc3aa8d1f7e4274d4d（实际企业V入口及最终关联适配） |
| 最终文档/测试元数据HEAD | 见PR55最终HEAD、交付回复及本机round1-final-version.json；避免报告自指SHA |
| 唯一工作树 | C:\Users\82623\.codex\worktrees\v11-issuer-post-investment-remediation\rwa-saas-platform |
| Issuer实际入口 | [http://127.0.0.1:5195/issuer](http://127.0.0.1:5195/issuer)；继续使用当前账户，**不要恢复Sandbox** |
| 网站配置 / 企业V | [投资者门户](http://127.0.0.1:5195/portal)的“已保存网站地址”→复制/打开；真实路径为http://127.0.0.1:5195/v/本企业已保存前缀 |
| 实测V地址 | http://127.0.0.1:5195/v/round1-chengguang，在独立测试浏览器配置中真实打开；其他浏览器不共享该受控企业数据，不能当作所有账户默认网站 |
| 运行方式 | apps/issuer下node scripts/start-post-investment-candidate.mjs；Issuer5195同源代理现有V应用5196的/v和/investor-app，均为本地开发静态前端服务，无新API |
| 版本核对 | 两应用HTML动态注入issuer-candidate-sha；最终交付实际读取meta与Git HEAD一致，HTTP200；不以热更新猜测版本 |

使用5195同源受控公开网站注册表解决不同端口localStorage不互通的问题。注册表只含已保存品牌、稳定企业标识、授权公开DTO及当前认购状态；不把账户、投资者名册或内部账本复制到V。修改网站前缀只建立公开入口别名，不改写固定历史发行身份。旧文字Logo保留原账户记录，公开站点视为未上传图片；后续真实上传正常保存。正式部署的域名、DNS、全局前缀唯一性、服务端授权及隔离由工程师实现，不能把本地Mock当生产能力。

复测顺序：在当前账户检查房产表单/Ready→打开原OFF-3001按05/07具体缺项补正→保存返回并重新声明→核对确认后原任务/进度→门户实际Logo保存→复制并新标签打开本企业V→核对品牌、已发布项目、图片和生效截止/暂停。保留当前数据，不为复测重置场景。

## 尚未解决、未验证与范围外记录

1. 负责人原浏览器精确数据未被自动读取；本轮完成受控同条件复现，仍须在原OFF-3001及原账户复测。全部问题保持“已修复，待产品负责人复测”。
2. 未穷举全角色/Free/过期/所有Unknown/全部缺文件组合及全部发行状态×双宽度；四态、容量、历史及原任务门禁由既有自动化关联回归覆盖，不提升为完整浏览器PASS。
3. 两个实际企业账户跨站全组合、无发行企业完整浏览器流程及服务不可达负例未完整重放；未知企业无默认回退实测，稳定标识/前缀冲突有自动化。未保存修改与未配置提示已实现；实际域名、真实金融/文件原件服务未验证。
4. 独立空浏览器尝试既有“体验演示企业—杉衡资本”首次造数时抛“本期认购已结束”。该旧演示种子不属于本轮三组，未修改、未重置用户已保存杉衡账户；仅记录供后续独立处理。标准受控场景可用。
5. Issuer现有大chunk提示保留。未恢复/修改Token、收益、报表、资金或前序批次；V改动仅本次网站入口，M和Website业务不改，V2.0模板记录原样保留。
6. 不合并main、不force、不转Ready、不关闭台账；完成本轮即停止，等待负责人继续人工验收。main/PR53/PR54远端SHA在推送后再次核对。
