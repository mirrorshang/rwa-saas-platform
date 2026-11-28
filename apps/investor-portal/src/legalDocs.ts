import type { Offering } from './domain.ts';
import { investmentFacts, investmentPeriod } from './domain.ts';

/** Example reading copy from the authorized snapshot only; never a signed legal file. */
export const samplePublishedRightsText = (offering: Offering, version: string): string[] => [
  '示例权益说明（非正式法律文件，不可用于签署或付款）',
  `项目与版本：${offering.title}；${version}。发行企业：${offering.issuerName}。`,
  `权益性质：${offering.right}。${offering.terms.find(([key]) => key === '投资者法律权利')?.[1] || '详细权利以获准的正式权益文件为准。'}`,
  `相关主体：底层资产权利人 ${offering.legalParties?.assetHolder || '未披露'}；投资者权益发行主体 ${offering.legalParties?.rightIssuer || '待核实'}；责任或偿付主体 ${offering.legalParties?.responsibleParty || '待核实'}。`,
  `权益份额映射：${offering.terms.find(([key]) => key === '每 Token 权益映射')?.[1] || '待核实'}。份额记录不自动等于法定登记。`,
  `回报与期限：${offering.yieldLine}；${investmentPeriod(offering)}。预期回报不是承诺收益。`,
  ...investmentFacts(offering).map(([key, value]) => `${key}：${value}。`),
  `主要风险：${offering.risk || '请以获准公开的风险披露为准。'}。投资可能损失本金。`,
  '本示例由已公开的项目摘要生成，不包含法律文件原件、签名或授权下载凭证；正式权利、费用、税务、限制和争议条款须核对对应版本的正式文件。',
];

export const mockDocumentText = (offering: Offering, name: string): string[] => {
  const common = `本文件仅为 ${offering.title} 的前端 Mock 演示内容，不构成真实发行文件、法律意见、有效电子签署或付款指令。`;
  if (name === '风险披露') return [
    common,
    `底层资产：${offering.category}；投资者权益：${offering.right}。投资可能损失全部或部分本金，份额记录不能代替法定持有人登记。`,
    offering.risk || '项目经营、合同履行、估值、流动性和法律合规状况均存在不确定性。',
    '请在真实投资前阅读经授权的完整文件并由合格专业人士核对。'
  ];
  if (name.includes('条款')) return [
    common,
    ...offering.terms.map(([key,value]) => `${key}：${value}。`),
    '本 Mock 文本不创设股权、债权或收益参与的法律权利。'
  ];
  return [
    common,
    `发行企业：${offering.issuerName}；项目：${offering.title}；权益类型：${offering.right}。`,
    `示例单价：${(offering.priceCents/100).toFixed(2)} U / 份额；示例最低认购额：${(offering.minimumCents/100).toFixed(2)} U。实际报价、容量和资格须由正式系统重新核验。`,
    '模拟确认仅用于展示文件阅读与订单步骤，不产生法律约束力；真实签署必须由获准服务生成可核验证据。'
  ];
};
