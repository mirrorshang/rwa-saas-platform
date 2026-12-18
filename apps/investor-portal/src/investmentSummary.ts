import { investmentFacts, type Offering } from './domain.ts';

export type Fields = [string, string][];
export function field(rows: Fields, ...names: string[]) {
  return rows.find(([label, value]) => names.includes(label) && value && value !== '未提供')?.[1];
}

// The contract assigns an absolute share of net rent to each unit. One issue may sell only part of it.
export function rentalReference(project: Offering) {
  if (project.category !== '住宅物业' || project.right !== '收益参与权' || !Number.isSafeInteger(project.priceCents) || project.priceCents <= 0) return;
  const amount = field(project.features, '参考月净租金', '核实净租金');
  const period = field(project.features, '净租金参考期间', '净租金核算期间');
  const mapping = field(project.terms, '每 Token 权益映射');
  if (!amount || !period || !mapping || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return;
  const rent = /^USDT\s+(\d+(?:\.\d+)?)$/.exec(amount);
  const share = /^每\s*(?:Token|份)\s*对应\s*(\d+(?:\.\d+)?)%\s*收益参与比例$/.exec(mapping);
  if (!rent || !share) return;
  const monthly = Number(rent[1]);
  const percent = Number(share[1]);
  if (!Number.isFinite(monthly) || !(percent > 0 && percent <= 100)) return;
  const annualRate = monthly * percent * 12 / (project.priceCents / 100);
  if (!Number.isFinite(annualRate)) return;
  return { period, monthly, percent, rate: annualRate.toFixed(2) + '%' };
}

export function cardReturn(project: Offering) {
  const [[, source], [, frequency]] = investmentFacts(project);
  if (project.right === '股权') {
    return { label: '股息分配', value: '依股东决议', note: '不保证分红' };
  }
  if (project.right === '债权') {
    const rate = source.split('（')[0];
    const percent = /^(\d+)(?:\.(\d+))?%$/.exec(rate);
    const value = percent ? percent[1] + '.' + (percent[2] || '').padEnd(2, '0') + '%' : rate;
    return { label: '合同固定年利率', value, note: frequency + ' · 非保证兑付', rate: !!percent };
  }
  const distribution = /^每(月|季|季度|半年|年)$/.test(frequency) ? frequency + '分配' : frequency;
  const rent = rentalReference(project);
  if (rent) {
    return { label: '参考年化租金分配率', value: rent.rate, note: distribution + ' · 非保证收益', rate: true };
  }
  return { label: '收益来源', value: source, note: distribution };
}

export function nextRentalDate(project: Offering, now = new Date()) {
  const schedule = project.investmentSchedule;
  const first = field(project.terms, '首次租金收益发放日期');
  const day = Number(field(project.terms, '合同固定发放日'));
  if (!first || !schedule?.maturityDate || schedule.distributionFrequency !== '每月' ||
      field(project.terms, '后续发放规则') !== '固定日' || !Number.isInteger(day) || day < 1 || day > 31) return;
  // Project dates use UTC+8, independent of the visitor's time zone.
  const today = new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
  if (today <= first) return first <= schedule.maturityDate ? first : undefined;
  const [year, month, current] = today.split('-').map(Number);
  const target = new Date(Date.UTC(year, current > day ? month : month - 1, day));
  if (target.getUTCDate() !== day) return;
  const date = target.toISOString().slice(0, 10);
  return date <= schedule.maturityDate ? date : undefined;
}
