/** Isolated Listing decision model. These records grant no real approval authority. */
export type LocalListingDecision = {
  offeringId: string;
  publicationId?: string;
  channel: 'M';
  review: '待审核' | '未批准' | '已批准';
  publication: '未上架' | '上架失败' | '已上架' | '已暂停' | '已下架';
};

export function locallyListedOnM(offeringId: string, decisions: readonly LocalListingDecision[]): boolean {
  const matches = decisions.filter(item => item.offeringId === offeringId && item.channel === 'M');
  return matches.length === 1 && matches[0].review === '已批准' && matches[0].publication === '已上架';
}
