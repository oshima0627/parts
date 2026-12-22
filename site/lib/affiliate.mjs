/**
 * アフィリエイトリンクの組み立て。IDが空、または affiliateEnabled=false のときはリンクを出さない。
 * トラッキングIDやASINを推測で埋めない。直リンク用のASIN台帳は、確認済みの行だけを後から足す。
 */

export function amazonSearchUrl(term, associateTag) {
  if (!term || !associateTag) return '';
  return `https://www.amazon.co.jp/s?k=${encodeURIComponent(term)}&tag=${encodeURIComponent(associateTag)}`;
}

export function amazonProductUrl(asin, associateTag) {
  if (!asin || !associateTag) return '';
  if (!/^B[0-9A-Z]{9}$|^[0-9]{9}[0-9X]$/.test(asin)) return '';
  return `https://www.amazon.co.jp/dp/${asin}?tag=${encodeURIComponent(associateTag)}`;
}

export function rakutenSearchUrl(term, affiliateId) {
  if (!term || !affiliateId) return '';
  return `https://hb.afl.rakuten.co.jp/hgc/${encodeURIComponent(affiliateId)}/?pc=${encodeURIComponent(
    `https://search.rakuten.co.jp/search/mall/${term}/`,
  )}`;
}

export function moshimoSearchUrl(term, aId) {
  if (!term || !aId) return '';
  // もしものリンクは管理画面が発行したURLを使う。ここでは検索語と a_id があることだけを示す入口。
  // 実URLの組み立て規則はプログラム側の最新仕様で確認してから実装する。未確認の推測URLは返さない。
  return '';
}

export function affiliateReady(site) {
  if (!site || !site.affiliateEnabled) return false;
  return Boolean(site.associateTag || site.rakutenAffiliateId || site.moshimoAId);
}

export function resolveAmazonLink(term, label, site, esc, className = 'buy') {
  const text = label || term;
  if (!affiliateReady(site) || !site.associateTag) {
    return `<span class="link-todo" title="アフィリエイトID設定後にリンクへ差し替え">${esc(text)}</span>`;
  }
  const url = amazonSearchUrl(term, site.associateTag);
  const aria = label ? ` aria-label="${esc(`${term}をAmazonで見る`)}"` : '';
  const cls = className || 'buy';
  return `<a class="${esc(cls)}" href="${esc(url)}"${aria} rel="nofollow sponsored noopener noreferrer" target="_blank">${esc(label || `${term}をAmazonで見る`)}</a>`;
}

export function resolveLinks(html, site, esc) {
  return html.replace(/\[\[LINK:([^\]]+)\]\]/g, (_, raw) => {
    const [term, label] = raw.split('::').map((s) => s.trim());
    if (!term) throw new Error(`[[LINK:...]] の検索語が空です: ${raw}`);
    return resolveAmazonLink(term, label, site, esc);
  });
}
