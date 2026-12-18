// 浏览器差异集中在这里，保证 Chrome 与 Edge 双向兼容。
//
// 判定顺序很重要：Edge 的 UA 同时包含 "Chrome/" 和 "Edg/"，所以必须先判 Edge。
//   Chrome 桌面：Mozilla/5.0 ... Chrome/159.0.0.0 Safari/537.36
//   Edge   桌面：Mozilla/5.0 ... Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0
//   Edge   Android：... EdgA/...      Edge iOS：... EdgiOS/...

const ua = typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : '';

export const IS_EDGE = /\bEdg(?:A|iOS)?\//.test(ua);
export const IS_CHROME = !IS_EDGE && /\bChrome\//.test(ua);

/** 内部页面前缀：Edge 用 edge://，Chrome 用 chrome://。 */
export const INTERNAL_SCHEME = IS_EDGE ? 'edge://' : 'chrome://';

export const EXTENSIONS_URL = `${INTERNAL_SCHEME}extensions`;
export const SETTINGS_CLEAR_URL = `${INTERNAL_SCHEME}settings/clearBrowserData`;

/**
 * 判断一个地址是不是原生的历史页。
 * 两种前缀都认：扩展装在哪个浏览器里都能刷新到对应的旧标签。
 */
export function isNativeHistoryUrl(url) {
  return typeof url === 'string' && /^(?:chrome|edge):\/\/history(?:[/?#]|$)/.test(url);
}
