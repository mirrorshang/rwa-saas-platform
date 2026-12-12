import type { AppState } from './data.ts';

export function submitKybApplication(state: AppState, company: NonNullable<AppState['company']>, declarations: boolean[], applicationId: string) {
  if (state.kybStatus === '审核中' || state.kybStatus === '已通过')
    return { state, changed: false, error: '原申请已提交，请等待审核结果；未重复提交' };
  const required = ['name', 'type', 'country', 'registration', 'address', 'industry', 'description', 'representative', 'contact', 'email'] as const;
  if (required.some(key => !company[key]?.trim())) return { state, changed: false, error: '请补全企业基本信息、业务信息和关联人员的必填项' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.email.trim())) return { state, changed: false, error: '请填写有效的联系人邮箱' };
  if (!state.kybFiles.length) return { state, changed: false, error: '请先选择企业注册证明材料' };
  if (declarations.length !== 2 || !declarations.every(Boolean)) return { state, changed: false, error: '请勾选两项声明后提交' };
  const supplement = state.kybStatus === '待补件' && !!state.kybApplication;
  if (!supplement && (!applicationId.trim() || applicationId === state.kybApplication)) return { state, changed: false, error: '申请编号无效，请刷新后重新核对' };
  return { changed: true, error: undefined, state: { ...state, company: { ...company }, kybStatus: '审核中' as const, kybStep: 5, kybApplication: supplement ? state.kybApplication : applicationId } };
}
