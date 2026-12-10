import type { AppState, BusinessFile } from './data.ts';
import { DIRECT_EQUITY_SUBTYPE } from './directEquity.ts';

export type EquityAnnouncementType = '经营/财务信息' | '股东会议通知' | '会议决议' | '股息公告' | '重大事项/退出安排';
export type EquityAnnouncement = {
  id: string; assetId: string; type: EquityAnnouncementType; title: string; body: string;
  audience: 'public' | 'registered'; status: 'draft' | 'published'; version: number;
  meetingAt?: string; meetingTimezone?: string; meetingAccess?: string; agenda?: string; votingGuidance?: string;
  attachment?: BusinessFile; publishedAt?: string;
};
export type AnnouncementInput = Omit<EquityAnnouncement, 'id' | 'status' | 'version' | 'publishedAt'> & { id?: string };
type Result = { state: AppState; changed: boolean; error?: string; announcement?: EquityAnnouncement };

export function saveEquityAnnouncement(state: AppState, input: AnnouncementInput): Result {
  if (!state.assets.some(asset => asset.id === input.assetId && asset.subtype === DIRECT_EQUITY_SUBTYPE))
    return { state, changed: false, error: '请选择有效的直接持股普通股资产' };
  if (!['经营/财务信息', '股东会议通知', '会议决议', '股息公告', '重大事项/退出安排'].includes(input.type)
    || !['public', 'registered'].includes(input.audience) || !input.title?.trim() || !input.body?.trim())
    return { state, changed: false, error: '公告类型、标题、正文和公开范围不能为空' };
  if (input.type === '股东会议通知' && (!input.meetingAt || !input.meetingTimezone?.trim() || !input.meetingAccess?.trim() || !input.agenda?.trim() || !input.votingGuidance?.trim()))
    return { state, changed: false, error: '股东会议须填写会议时间、时区、方式、议案和外部投票指引' };
  if (['会议决议', '股息公告'].includes(input.type) && (!input.attachment || input.attachment.status !== '可引用'))
    return { state, changed: false, error: '决议或股息公告须关联可引用依据文件' };
  if (input.attachment && (input.attachment.status !== '可引用' || input.attachment.visibility !== (input.audience === 'public' ? '公开' : '授权投资者')))
    return { state, changed: false, error: '公告附件须可引用且公开范围与受众一致' };
  const old = state.equityAnnouncements.find(row => row.id === input.id);
  if (old?.status === 'published') return { state, changed: false, error: '已发布公告不可改写；请创建新版本公告' };
  const id = old?.id || `EQ-ANN-${crypto.randomUUID()}`;
  const announcement: EquityAnnouncement = { ...input, id, title: input.title.trim(), body: input.body.trim(), status: 'draft', version: old?.version || 1 };
  return { state: { ...state, equityAnnouncements: old ? state.equityAnnouncements.map(row => row.id === id ? announcement : row) : [...state.equityAnnouncements, announcement] }, changed: true, announcement };
}

export function publishEquityAnnouncement(state: AppState, id: string, at: string): Result {
  const notice = state.equityAnnouncements.find(row => row.id === id);
  if (!notice || notice.status !== 'draft') return { state, changed: false, error: '公告草稿不存在或已发布' };
  if (!Number.isFinite(Date.parse(at))) return { state, changed: false, error: '发布时间无效' };
  const sources = state.publications.filter(pub => state.offerings.some(off => off.id === pub.offeringId && off.assetId === notice.assetId && off.publicationStatus === 'Sandbox 已发布'));
  if (!sources.length) return { state, changed: false, error: '资产缺少已发布的股权项目来源' };
  const announcement: EquityAnnouncement = { ...notice, status: 'published', publishedAt: at };
  return { state: { ...state, equityAnnouncements: state.equityAnnouncements.map(row => row.id === id ? announcement : row) }, changed: true, announcement };
}

export function jointEquityAnnouncements(state: AppState) {
  return (state.equityAnnouncements || []).flatMap(notice => {
    if (notice.status !== 'published' || !notice.publishedAt) return [];
    const sources = state.publications.filter(pub => state.offerings.some(off => off.id === pub.offeringId && off.assetId === notice.assetId && off.publicationStatus === 'Sandbox 已发布'));
    if (!sources.length) return [];
    return [{ ...notice, issuerSlug: state.portal.slug, publicationIds: sources.map(pub => pub.id), offeringIds: sources.map(pub => `${state.portal.slug}--${pub.offeringId}`), attachment: notice.attachment ? { name: notice.attachment.name, version: notice.attachment.version, status: notice.attachment.status, visibility: notice.attachment.visibility } : undefined }];
  });
}
