# an-history

按域名分组管理浏览器历史记录的 Chrome 扩展。接管 `chrome://history`，提供组内按时间倒序、单条/整组/批量删除，并清理地址栏的历史补全来源。

## 功能

- 接管 `Ctrl+H`、菜单「历史记录」、地址栏 `chrome://history`
- 界面仿照 Chrome 原生历史页：顶部居中搜索框、左侧导航、居中圆角卡片、勾选后顶栏切换为「已选择 N 项」
- 两种视图：「按网站」（默认，一个网站一张卡片）和「按时间」（与原生页一样按日期分卡片）
- 「按时间」支持自定义时间范围：选择开始/结束日期即可只显示该区间内的记录
- 左侧网站列表（站点图标、记录条数、筛选）；每条记录的 ⋮ 菜单提供「更多来自此网站的记录」「复制链接」「从历史记录中移除」
- 组内按 `lastVisitTime` 倒序；网站卡片按最近访问排序（可切 A–Z）
- 标题 / 网址搜索，`/` 或 `Ctrl+F` 聚焦；Shift+点击复选框可连续多选，`Delete` 删除所选
- 删除单条（该 URL 全部访问）、删除整组、多选批量删除，均有影响范围确认；批量删除先更新界面，再在后台完成，进度显示在顶栏
- 「全部删除」只清**本域**（hostname 完全一致）：删 `feishu.cn` 只删 `feishu.cn` 这一组，不带父子域/其他层级
- 删除确认框里有「同时清除此网站的 Cookie、缓存与本地存储」勾选框（**默认不勾选**）：勾选后清理**本域 + 根域（可注册域 eTLD+1）** —— 如 `www.doubao.com` 会连带 `doubao.com` 一起清（包括 `Domain=.doubao.com` 的登录 Cookie）——按 origin 清 cache / localStorage / IndexedDB / Service Worker，并刷新该站点已打开的标签页，清完即退出登录
- 左侧网站列表每项带复选框：可先「筛选网站」再勾选 / 全选（当前筛选结果），点「删除所选」批量删除这些网站的全部记录，确认框同样可勾选清理浏览器数据
- 站点数据清理覆盖本域与根域，不动已保存的密码、下载记录、表单自动填充、书签；不发起任何网络请求
- 深色模式、站点图标、虚拟滚动（10 万条级别）；窄窗口时侧边栏收起为抽屉；滚动条贴在历史卡片右侧
- 全部数据本地处理，零网络请求

## 安装（加载已解压）

1. 打开 `chrome://extensions`
2. 右上角开启「开发者模式」
3. 点「加载已解压的扩展程序」，选择本目录（`an-history`）
4. 按 `Ctrl+H`，应看到按域名分组的新历史页

> Chrome 137 起已移除命令行 `--load-extension`，因此只能通过上面的方式手动加载一次。

> 加载扩展之前就已经打开的 `chrome://history` 标签会一直停留在原生历史页——Chrome 不会给已打开的标签重新应用覆盖页。首次安装、扩展更新和浏览器启动时，扩展会自动刷新这些标签；如果是在 `chrome://extensions` 里手动点「重新加载」，请自己刷新一下那个旧标签（或关掉重开）。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `history` | 读取、删除历史记录 |
| `favicon` | 显示站点图标 |
| `storage` | 预留（设置项） |
| `tabs` | 安装/更新/启动时刷新仍停留在原生历史页的旧标签；清理后刷新受影响标签页 |
| `browsingData` | 按 origin 清除该站点的缓存、localStorage、IndexedDB、Service Worker 等 |
| `cookies` | 按本域 + 根域（eTLD+1）枚举并删除该站点的 Cookie |
| `host_permissions: <all_urls>` | 上面两个 API 需要覆盖任意站点才能生效；不注入脚本、不读页面内容 |

不发送任何网络请求。`<all_urls>` 仅用于在用户确认删除时清理该站点的浏览器数据。

## 文件结构

```
manifest.json     MV3 清单，chrome_url_overrides.history
history.html/css  历史页界面
app.js            页面逻辑：分组、虚拟列表、搜索、删除
domains.js        主机名归一化小工具（normalizeHost / isIpHost）
site-data.js      站点数据清理：Cookie（chrome.cookies）+ 缓存存储（browsingData）
env.js            Chrome / Edge 差异（chrome:// 与 edge://）
db.js             IndexedDB 镜像（entries / meta）
sync.js           全量分页构建 + 增量同步
entry.js          HistoryItem 归一化（仅 http/https）
background.js     Service Worker：实时增量、工具栏/快捷键入口
icons/            应用图标
```

## 已知限制

- 只能按 URL 删除，删除的是该 URL 的**全部**访问记录（API 不支持删除单次 visit）
- 删除历史只消除「历史来源」的地址栏补全；书签、搜索联想、表单自动填充不受影响
- 站点数据清理覆盖本域 + 根域（eTLD+1），不含其他子域；「全部删除」的历史记录删除范围仍只限本域
- 站点数据清理不影响已保存的密码、下载记录、书签、表单自动填充
- Edge 不支持覆盖 `history` 页，可用工具栏按钮或 `Ctrl+Shift+H` 打开独立页面
