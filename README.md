<div align="center">

# an-history

**按域名分组管理浏览器历史记录的 Chrome / Edge 扩展**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Manifest: V3](https://img.shields.io/badge/Manifest-V3-blue.svg)](https://developer.chrome.com/docs/extensions/develop/migrate)
[![Chrome 116+](https://img.shields.io/badge/Chrome-116%2B-4285F4.svg)](#浏览器支持)

接管 `chrome://history`：把平铺的浏览器历史换成「按网站聚合」的管理界面，
支持单条 / 整组 / 多选删除，还可以在删除时顺手清理该站点的 Cookie、缓存与本地存储。

</div>

---

## 目录

- [项目简介](#项目简介)
- [功能特性](#功能特性)
- [安装](#安装)
- [浏览器支持](#浏览器支持)
- [使用说明](#使用说明)
- [权限说明](#权限说明)
- [隐私](#隐私)
- [项目结构](#项目结构)
- [开发与调试](#开发与调试)
- [已知限制](#已知限制)
- [贡献](#贡献)
- [许可证](#许可证)

## 项目简介

一个本地、零网络请求的浏览器扩展，用来替代原生历史记录页：

- **按域名分组**：同一 hostname 的访问聚合成一张「网站卡片」，组内按最近访问时间倒序；
- **删得干净**：单条 / 整组 / 多选批量删除，删除确认框会写明影响范围；「全部删除」只作用于**本域**（hostname 完全一致），不会连带父域或子域；
- **可选清理站点数据**：勾选「同时清除此网站的 Cookie、缓存与本地存储」后，会按 **本域 + 根域（eTLD+1）** 清理 Cookie、cache、localStorage、IndexedDB、Service Worker 等，并刷新受影响标签页，清完即退出登录；
- **左侧网站列表**：支持先筛选再勾选 / 全选，批量删除所选网站。

> 全部数据只在本地处理，扩展不发送任何网络请求。

## 功能特性

### 浏览与查找

- **接管历史页**：Chrome 中替换 `chrome://history`，`Ctrl+H`、菜单「历史记录」、地址栏都会进入本扩展页面
- **两种视图**：「按网站」（默认）与「按时间」；按时间视图支持自定义开始 / 结束日期
- **搜索**：标题 / 网址模糊匹配，`/` 或 `Ctrl+F` 聚焦搜索框
- **侧栏网站列表**：站点图标、记录条数、网站筛选
- **高密度浏览**：虚拟滚动（10 万条级别）、深色模式、窄窗口侧栏收起为抽屉

### 删除

- 单条删除（该 URL 的**全部**访问记录）、整组「全部删除」、多选批量删除 —— 均有影响范围确认
- 「全部删除」只删**本域**（hostname 完全一致）的记录，不连带父域 / 其他子域
- 删除确认框提供「**同时清除此网站的 Cookie、缓存与本地存储**」勾选框（**默认不勾选**）
  - 清理范围为 **本域 + 根域（可注册域 eTLD+1）**：如 `www.doubao.com` 会连带 `doubao.com`
  - `chrome.cookies` 按域精确删 Cookie（含 `Domain=.doubao.com` 的登录 Cookie）
  - `chrome.browsingData` 按 origin 清 cache、cacheStorage、localStorage、IndexedDB、Service Worker、fileSystems
  - 自动刷新受影响标签页，让登录态立刻消失
  - 不动已保存的密码、下载记录、表单自动填充、书签

### 左侧网站列表的勾选 / 全选 / 批量删除

- 每个网站一行一个复选框
- 可先「筛选网站」再勾选；「全选」只作用于当前筛选结果（支持半选状态）
- 「删除所选（N）」批量删除所选网站的全部记录；确认框同样可勾选「同时清除此网站的 Cookie、缓存与本地存储」

## 安装

从源码以「加载已解压的扩展程序」方式安装。本项目为原生 Manifest V3 扩展，**无构建步骤、无第三方依赖**。

1. 克隆仓库：

   ```bash
   git clone https://github.com/just-liuyi/an-history.git
   ```

2. 打开扩展管理页：
   - Chrome：`chrome://extensions`
   - Edge：`edge://extensions`
3. 打开「开发者模式」
4. 点「加载已解压的扩展程序」，选择 `an-history` 目录
5. 按 `Ctrl+H`（Chrome）或 `Ctrl+Shift+H`（Edge）打开自定义历史记录页

> **提示**：Chrome 137 起已移除命令行 `--load-extension`，只能通过扩展管理页手动加载。
> 加载扩展前已经打开的 `chrome://history` 标签会停留在原生历史页（浏览器不会给已打开的标签重新应用覆盖页）——扩展在安装 / 更新 / 启动时会自动刷新这些标签；如果你在扩展管理页手动点了「重新加载」，请自己刷新一下那个旧标签。

## 浏览器支持

| 浏览器 | 支持情况 | 入口 |
| --- | --- | --- |
| Chrome 116+ | ✅ 完整支持，接管 `chrome://history` | `Ctrl+H` / 菜单「历史记录」 / 地址栏 |
| Edge 116+ | ✅ 支持（Edge 不支持覆盖 `history` 页，使用独立页面） | 工具栏按钮 / `Ctrl+Shift+H` |
| Firefox | ❌ 暂不支持 | — |

## 使用说明

- **打开**
  - Chrome：`Ctrl+H`、菜单「历史记录」、地址栏输入 `chrome://history`
  - Edge：工具栏 an-history 按钮或 `Ctrl+Shift+H`
- **搜索**：顶部搜索框按标题 / 网址过滤；`/` 或 `Ctrl+F` 聚焦
- **多选**：勾选行首复选框；Shift + 点击可连续多选；`Delete` 删除所选；`Esc` 退出
- **删除单条**：条目右侧「⋮」→「从历史记录中移除」
- **删除整个网站**：网站卡片右上角「全部删除」
- **批量删除网站**：左侧网站列表筛选 → 勾选 / 全选 → 「删除所选（N）」
- **同时清理站点数据**：在删除确认框里勾选「同时清除此网站的 Cookie、缓存与本地存储」；勾选后下方会以深色文字提示「根域 xxx 也会一并清理（Cookie、缓存与本地存储）」

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `history` | 读取、删除历史记录 |
| `favicon` | 显示站点图标 |
| `storage` | 预留（设置项） |
| `tabs` | 安装 / 更新 / 启动时刷新仍停留在原生历史页的旧标签；清理后刷新受影响标签页 |
| `browsingData` | 按 origin 清除该站点的缓存、localStorage、IndexedDB、Service Worker 等 |
| `cookies` | 按本域 + 根域（eTLD+1）枚举并删除该站点的 Cookie |
| `host_permissions: <all_urls>` | 上述两个 API 需要覆盖任意站点才能生效；不注入脚本、不读页面内容 |

不发送任何网络请求。`<all_urls>` 仅用于在你确认删除时清理该站点的浏览器数据。

## 隐私

- 全部数据只在本地处理，**不采集、不上传**；扩展不包含远程代码；
- 不发起任何网络请求；
- 站点数据清理只在你勾选确认后、针对被删除的站点执行；不会触碰已保存的密码、下载记录、表单自动填充、书签。

## 项目结构

```text
an-history/
├── manifest.json                  # MV3 清单，chrome_url_overrides.history
├── history.html / history.css     # 历史页界面
├── app.js                         # 页面逻辑：分组、虚拟列表、搜索、删除
├── site-data.js                   # 站点数据清理：Cookie（chrome.cookies）+ 缓存存储（browsingData）
├── domains.js                     # 根域（eTLD+1）计算、hostname 归一化
├── env.js                         # Chrome / Edge 差异（chrome:// 与 edge://）
├── db.js                          # IndexedDB 镜像（entries / meta）
├── sync.js                        # 全量分页构建 + 增量同步
├── entry.js                       # HistoryItem 归一化（仅 http/https）
├── background.js                  # Service Worker：实时增量、工具栏 / 快捷键入口
├── icons/                         # 应用图标（16 / 32 / 48 / 128）
├── make_icons.py                  # 图标生成脚本
├── .docs/                         # 需求分析与技术方案文档
└── README.md
```

## 开发与调试

- 无依赖、无构建：源码即产物（原生 ES Modules）。
- 修改代码后到 `chrome://extensions`（或 `edge://extensions`）点 an-history 的「重新加载」，再刷新历史记录页。
- 调试：扩展管理页 → an-history →「检查视图」→ `history.html`，可打开 DevTools 查看页面逻辑。
- 提交前请确认 `manifest.json` 的权限变更已同步到 [权限说明](#权限说明) 与 [隐私](#隐私)。

## 已知限制

- 只能按 URL 删除，删除的是该 URL 的**全部**访问记录（API 不支持删除单次 visit）
- 删除历史只消除「历史来源」的地址栏补全；书签、搜索联想、表单自动填充不受影响
- 站点数据清理覆盖本域 + 根域（eTLD+1），不含其他子域；「全部删除」的历史记录删除范围只限本域
- 站点数据清理不影响已保存的密码、下载记录、书签、表单自动填充
- Edge 不支持覆盖 `history` 页，可用工具栏按钮或 `Ctrl+Shift+H` 打开独立页面

## 贡献

欢迎 Issue 与 Pull Request：

1. Fork 本仓库并新建分支（如 `feat/xxx`）；
2. 提交改动并写清复现步骤 / 使用场景；
3. 发起 Pull Request 并说明改动内容。

提交前请先搜索是否已有相关 Issue；提 Bug 时请附上浏览器版本与复现步骤。

## 许可证

本项目基于 [MIT License](./LICENSE) 开源。

```text
Copyright (c) 2026 just-liuyi
```
