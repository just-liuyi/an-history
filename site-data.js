// 站点数据清理：按「本域」精确清除 Cookie、缓存、本地存储等。
//
// 「本域」= 触发删除的那个 hostname 本身（含 host-only Cookie 与 Domain=本域 的 Cookie），
// 不含父域、子域或同一可注册域的其他站点。
//
// 两个 API 各管一段，缺一不可：
//   - chrome.cookies  ：按 domain 枚举后只保留 domain 归一化后等于本域的那些 Cookie，
//     再逐个 remove。能删掉父域 Cookie（如 Domain=.feishu.cn）——
//     「删完历史还登录着」就是它造成的。
//   - chrome.browsingData：按 origin 清 cache / localStorage / indexedDB /
//     cacheStorage / serviceWorkers 等，无法用 cookies API 覆盖。
//
// 只清「站点数据」，绝不碰：
//   - passwords   ：browsingData 不支持按 origin 过滤，带上就会清空全部已存密码
//   - history     ：由 history API 单独处理，避免两套删除逻辑互相干扰
//   - downloads   ：全局数据，无法按站点切分
//   - formData    ：全局数据，无法按站点切分
// 因此这里显式列出要清的类型，而不是用 browsingData.remove({}) 的默认全集。

import { normalizeHost, isIpHost } from './domains.js';

/** 按 origin 可精确清理的数据类型。Cookie 走 chrome.cookies 精确删，不放这里。 */
export const SITE_DATA_TYPES = {
  cache: true,
  cacheStorage: true,
  localStorage: true,
  indexedDB: true,
  serviceWorkers: true,
  fileSystems: true,
};

/** 明确不清理的类型，用于界面提示。 */
export const PRESERVED_DATA_TYPES = ['已保存的密码', '下载记录', '表单自动填充', '书签'];

const SUPPORTED_SCHEMES = ['http:', 'https:'];

/** 能力探测：当前环境是否支持站点数据清理。 */
export function checkSiteDataSupport() {
  const hasChrome = typeof chrome !== 'undefined' && !!chrome;
  return {
    browsingData: hasChrome && !!chrome.browsingData,
    cookies: hasChrome && !!chrome.cookies,
  };
}

/**
 * 把主机列表展开成需要清理的 origin 列表。
 * browsingData 的 origins 只接受 http/https，且要求带协议。
 */
export function originsForHosts(hosts) {
  const origins = new Set();
  for (const raw of hosts) {
    const host = normalizeHost(raw);
    if (!host) continue;
    for (const scheme of SUPPORTED_SCHEMES) {
      try {
        const u = new URL(`${scheme}//${host}`);
        if (u.hostname) origins.add(`${scheme}//${u.host}`);
      } catch {
        // 主机名非法，跳过
      }
    }
  }
  return [...origins];
}

/** Cookie 的 domain 归一化：去前导点、小写。.feishu.cn -> feishu.cn */
function cookieDomainOf(cookie) {
  return normalizeHost(String((cookie && cookie.domain) || '').replace(/^\.+/, ''));
}

/**
 * 枚举这些主机（仅本域）的 Cookie。
 * chrome.cookies.getAll 的 domain 过滤会连带子域一起返回，这里再按
 * 「domain 归一化 === host」过滤一遍，确保不碰其他级别的域。
 */
export async function listCookiesForHosts(hosts) {
  if (typeof chrome === 'undefined' || !chrome.cookies) return [];
  const allowed = new Set(hosts.map(normalizeHost).filter(Boolean));
  if (!allowed.size) return [];
  const seen = new Map();
  for (const host of allowed) {
    try {
      const list = await chrome.cookies.getAll({ domain: host });
      for (const c of list) {
        if (!allowed.has(cookieDomainOf(c))) continue; // 只留本域
        const partition = c.partitionKey ? JSON.stringify(c.partitionKey) : '';
        const key = `${c.storeId}|${c.domain}|${c.path}|${c.name}|${partition}`;
        if (!seen.has(key)) seen.set(key, c);
      }
    } catch (err) {
      console.warn('[an-history] cookies.getAll failed', host, err);
    }
  }
  return [...seen.values()];
}

/** Cookie 对应的 URL：必须和 Cookie 的域/路径对得上，chrome.cookies.remove 才认。 */
function cookieRemoveUrl(cookie) {
  const domain = String(cookie.domain || '').replace(/^\./, '');
  const scheme = cookie.secure ? 'https' : 'http';
  const path = cookie.path || '/';
  const host = isIpHost(domain) && domain.includes(':') ? `[${domain}]` : domain;
  return `${scheme}://${host}${path}`;
}

/**
 * 用 chrome.cookies 逐个删除 Cookie（含 HttpOnly、Domain=本域 的 Cookie、分区 Cookie）。
 * 返回 {total, removed, failed[]}。
 */
export async function clearCookiesForHosts(hosts) {
  const cookies = await listCookiesForHosts(hosts);
  let removed = 0;
  const failed = [];
  for (const c of cookies) {
    try {
      const details = { url: cookieRemoveUrl(c), name: c.name, storeId: c.storeId };
      if (c.partitionKey) details.partitionKey = c.partitionKey;
      const r = await chrome.cookies.remove(details);
      if (r) removed++;
      else failed.push(c.name);
    } catch (err) {
      failed.push(c.name);
      console.warn('[an-history] cookies.remove failed', c.domain, c.name, err);
    }
  }
  return { total: cookies.length, removed, failed };
}

/**
 * 清除一组主机的站点数据（只限这些 host 本身，不扩到子域/父域）。
 * 每个 origin 单独调用：origins 数组里只要有一个非法项，整批都会失败，
 * 分开调用可以保证单点失败不影响其他站点。
 *
 * @param {string[]} hosts 主机名列表（不含协议，仅本域）
 * @param {{onProgress?: (done: number, total: number) => void}} options
 * @returns {Promise<{ok: string[], failed: {origin: string, error: string}[], cookies: {total:number, removed:number, failed:string[]}|null, unsupported: boolean}>}
 */
export async function clearSiteData(hosts, { onProgress } = {}) {
  const ok = [];
  const failed = [];

  if (typeof chrome === 'undefined' || !chrome.browsingData) {
    return { ok, failed, cookies: null, unsupported: true };
  }

  const cleanHosts = [...new Set(hosts.map(normalizeHost).filter(Boolean))];

  let cookieResult = null;
  if (chrome.cookies) {
    cookieResult = await clearCookiesForHosts(cleanHosts);
  }

  const origins = originsForHosts(cleanHosts);
  let done = 0;
  for (const origin of origins) {
    try {
      await chrome.browsingData.remove({ origins: [origin] }, SITE_DATA_TYPES);
      ok.push(origin);
    } catch (err) {
      failed.push({ origin, error: err && err.message ? err.message : String(err) });
    }
    done++;
    onProgress?.(done, origins.length);
  }

  return { ok, failed, cookies: cookieResult, unsupported: false };
}

/**
 * 清理后需要刷新的标签页：这些页面的 Cookie 已失效，
 * 但内存里的登录状态还在，不刷新看起来就像「没清干净」。
 * 只匹配本域（hostname 完全相等），与删除范围一致。
 */
export async function findTabsForHosts(hosts) {
  if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) return [];
  const set = new Set(hosts.map(normalizeHost).filter(Boolean));
  if (!set.size) return [];

  let tabs = [];
  try {
    tabs = await chrome.tabs.query({});
  } catch {
    return [];
  }

  return tabs.filter((tab) => {
    if (!tab.url) return false;
    try {
      const u = new URL(tab.url);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      return set.has(normalizeHost(u.hostname));
    } catch {
      return false;
    }
  });
}

/** 刷新受影响的标签页，让已失效的登录状态立刻体现出来。 */
export async function reloadTabs(tabs) {
  if (!tabs || !tabs.length || !chrome.tabs) return 0;
  let n = 0;
  for (const tab of tabs) {
    try {
      await chrome.tabs.reload(tab.id);
      n++;
    } catch {
      // 标签页可能已关闭，忽略
    }
  }
  return n;
}

export { isIpHost };
