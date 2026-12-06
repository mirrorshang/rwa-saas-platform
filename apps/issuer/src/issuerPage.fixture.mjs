import fs from 'node:fs';
import vm from 'node:vm';
import { emptyState, companyDemo } from './data.ts';
import { serializeIssuerState } from './issuerModule01.ts';

export function initialPageState() {
  return serializeIssuerState({ ...structuredClone(emptyState), company: structuredClone(companyDemo), kybStatus: '审核中', kybApplication: 'KYB-S01A-TEST', sandboxClock: '2026-12-01' });
}

export function consoleOutcome(storage, action, targetId, result) {
  const html = fs.readFileSync(new URL('../../../docs/V1.1/joint-test-console.html', import.meta.url), 'utf8');
  const element = () => ({ append() {}, replaceChildren() {}, children: [], dataset: {}, textContent: '', href: '', disabled: false });
  const context = vm.createContext({
    localStorage: storage, sessionStorage: { length: 0, key() { return null; }, getItem() { return null; } },
    document: { getElementById: element, createElement: element },
    window: { addEventListener() {}, confirm() { return false; } },
    Date, JSON, String, Set, Array, encodeURIComponent,
  });
  vm.runInContext(html.split('<script>')[1].split('</script>')[0], context);
  context.setIssuerOutcome(action, targetId, result);
}

export const residentialAssetFields = [
  ['资产名称', '北京朝阳住宅租金收益项目'], ['所在地', '中国北京市朝阳区'],
  ['物业详细地址', '北京市朝阳区虚构测试小区1号1201室'], ['户型', '两室一厅一卫'],
  ['建筑面积', '80'], ['住宅用途', '普通住宅'], ['当前使用状态', '已出租'],
  ['登记权利人', companyDemo.name], ['权利性质', '所有权'], ['与发行企业关系', '发行企业直接持有'],
  ['运营方', companyDemo.name], ['资产约定价格', '2000000'], ['资产约定价格币种', 'CNY'],
  ['第三方评估金额', '1900000'], ['第三方评估币种', 'CNY'], ['评估日期', '2026-11-28'],
  ['估值机构', '虚构测试估值机构'], ['合同月租金', '10000'], ['合同月租金币种', 'CNY'],
  ['租金频率', '按月'], ['租约开始', '2026-10-01'], ['租约结束', '2027-09-30'],
];
export const debtAssetFields = [
  ['资产名称', '华北物流企业借款债权'], ['所在地', '中国天津'],
  ['合同编号', 'TEST-LOAN-001'], ['合同签订日', '2026-10-01'], ['当前债权权利人', companyDemo.name],
  ['债务人', '华北物流有限公司（虚构）'], ['合同本金 U', '400000'], ['未偿本金 U', '400000'],
  ['未偿余额核对时点', '2026-11-28'], ['固定年利率', '12'], ['起息日', '2026-12-01'],
  ['底层合同到期日', '2027-12-01'], ['还本方式', '到期一次还本'], ['履约状态', '正常履约'],
  ['担保情况', '无'], ['转让 / 质押限制', '无'], ['债权估值 U', '400000'], ['估值基准日', '2026-11-28'],
];
export const residentialRightFields = [
  ['权益结构名称', '住宅租金收益参与权'], ['法律责任 / 偿付主体', companyDemo.name],
  ['投资者取得的权利描述', '实际租金收益参与权，不转移房屋产权'],
  ['收益来源', '实际收到的住宅租金'], ['收益参与比例', '100'], ['分配频率', '每月'],
  ['可分配收益计算口径', '实际收入扣除约定税费成本后的净收入'], ['到期安排', '到期终止，不承诺本金返还'],
  ['投资者权益起始日', '2026-10-01'], ['投资者权益到期日', '2027-09-30'],
  ['法定权益总量', '25000'], ['Token 最大份数', '25000'],
];
export const debtRightFields = [
  ['权益结构名称', '华北物流投资者债权'], ['法律责任 / 偿付主体', companyDemo.name],
  ['投资者取得的权利描述', '发行企业向投资者承担独立本金及固定利率债权偿付义务'],
  ['投资者本金总额 U', '400000'], ['固定年利率', '12'], ['计息方式', 'Actual/365 Fixed'],
  ['付息频率', '每月付息'], ['本金偿还方式', '到期一次还本金'],
  ['债务人', '华北物流有限公司（虚构）'],
  ['投资者权益起始日', '2026-12-01'], ['投资者权益到期日', '2027-12-01'],
  ['法定权益总量', '400000'], ['Token 最大份数', '4000'],
];
