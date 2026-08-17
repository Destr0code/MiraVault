![MiraVault](media/MiraVault_banner_logo.png)

# MiraVault

**Windows 平台的本地优先媒体中心。**

MiraVault 是一款开源桌面应用，用于组织、浏览和观看您的本地媒体库。它帮助您在一个简洁的界面中管理剧集、电影、IPTV、播放进度、元数据、字幕和下载。

[下载 Windows 版](https://github.com/Destr0code/MiraVault/releases) | [更新日志](CHANGELOG.zh.md) | [隐私政策](PRIVACY.zh.md) | [问题反馈](https://github.com/Destr0code/MiraVault/issues)



![Version](https://img.shields.io/badge/version-0.4.5-blue)
![Platform](https://img.shields.io/badge/platform-Windows-0b7285)
![Status](https://img.shields.io/badge/status-beta-orange)
![License](https://img.shields.io/badge/license-open--source-brightgreen)

## 什么是 MiraVault？

MiraVault 是为那些将文件保存在本地硬盘、外接磁盘、NAS 或下载文件夹中的用户打造的个人媒体库。
它被设计为**本地优先**：

- 无需账户。
- 无中央用户数据库。
- 不捆绑任何媒体内容。
- 不包含 IPTV 列表、Tracker、Torrent 或提供商。
- 您的文件、路径、观看进度和设置均保留在本地机器上。

**当前状态：Beta**。MiraVault 可用且可安装，但在稳定的 `1.0` 版本发布前仍在持续演进。

## 下载

Windows 安装程序发布在 GitHub Releases 页面：
[下载最新 MiraVault 版本](https://github.com/Destr0code/MiraVault/releases/latest)

在 Release 未完成代码签名前，Windows 可能会显示 SmartScreen 警告。MiraVault 计划在可用时使用 SignPath Foundation 进行代码签名。

## 功能特性

- 本地剧集和电影的可视化媒体库。
- 自动记录观看进度及已看/未看状态。
- 从上次保存的位置继续观看。
- 剧集整理器，支持季和集数检测。
- 移动文件前的文件夹清理预览。
- 无需私有 API Key 的元数据丰富功能（封面、简介、评分、演员、剧集信息及回退源）。
- 集成 VLC，稳健播放 MKV、HEVC/H.265、字幕、音轨及 IPTV 流。
- 支持 M3U/M3U8 播放列表的 IPTV。
  - Chromium 支持时进行内部 IPTV 播放。
  - 需要更强编解码器支持时回退至 VLC。
- 字幕搜索及本地字幕处理。
- Torrent/下载板块，支持早期 WebTorrent 及可选的 qBittorrent 回退。
- 多种视觉主题。
- GitHub 更新通知及版本更新日志弹窗。

## 为什么选择 MiraVault？

大多数媒体应用需要服务器、账户、云服务或特定的库结构。MiraVault 专注于更简单的目标：让您已有的媒体文件更易于组织、浏览、播放和续看。
它并非要取代 Plex 或 Jellyfin 等专业媒体服务器，而是为希望直接控制文件夹、文件、播放器和本地数据的用户提供一种桌面优先的替代方案。

## 快速开始

1. 从 [Releases](https://github.com/Destr0code/MiraVault/releases/latest) 安装 MiraVault。
2. 打开 `Folders`（文件夹）。
3. 选择您的媒体/库文件夹。
4. 在应用更改前使用整理器预览。
5. 打开 `Library`（媒体库）浏览检测到的剧集和电影。
6. 打开项目并使用 VLC 或可用的内部播放器播放。

为获得最佳播放兼容性，建议将 VLC 安装在默认路径：
`C:\Program Files\VideoLAN\VLC\vlc.exe`
您也可以在应用设置中配置自定义 VLC 路径。

## 媒体库整理器

MiraVault 可以扫描文件夹并提出剧集整理建议。它会尝试检测：

- 剧集标题、季号、集数。
- 视频质量和语言提示。
- 完整的视频文件和字幕。
- 残留文件（如 `.txt` 和 `.url`）。
- 归档文件（如 `.rar`），此类文件会被标记为警告而非自动移动。

整理器为尽力而为模式。极不规范的文件名或混合文件夹可能需要手动清理。

## IPTV

MiraVault 可从以下来源加载 IPTV 播放列表：

- M3U/M3U8 URL。
- 手动粘贴的 M3U 内容。

部分 IPTV 流使用的格式、编码、DRM、组播协议或网络设置无法被 Chromium 直接播放。此时推荐使用 VLC 作为回退。

## Torrent 与下载

MiraVault 包含早期的下载板块。长期目标是：

- 简单的内部 WebTorrent 支持。
- 面向高级用户的可选 qBittorrent 集成。
- 用户配置的外部源（RSS、Torznab、JSON 端点或本地文件夹）。
- 将完成的下载导入本地媒体库。
- 将未完成的下载与媒体库分离。

此区域仍处于实验阶段，应视为 Beta 功能。MiraVault 不附带 Torrent 提供商或索引，任何外部源均需用户手动配置。

## 元数据

MiraVault 尽可能使用公共元数据源丰富本地文件，无需私有 API Key。当前/回退源可能包括：TVmaze、Cinemeta/Stremio、Wikidata/Wikipedia、OpenLibrary、OpenSubtitles/Stremio 字幕路由。元数据会在本地缓存以减少重复请求并加快重新扫描。

## 隐私

MiraVault 围绕本地优先使用构建，不需要账户，也不故意收集分析数据。完整政策请阅读：[PRIVACY.md](https://www.qianwen.com/chat/PRIVACY.md)

## 法律声明

MiraVault 不提供受版权保护的内容、IPTV 列表、Torrent 索引、Tracker 或媒体提供商。请仅使用您拥有、创作、属于公共领域或拥有合法访问权限的内容。

## 开发

**环境要求**

- Windows 10/11
- Node.js 20+
- npm
- 推荐安装 VLC 用于播放
- Git

**安装**

```bash
git clone https://github.com/Destr0code/MiraVault.git
cd MiraVault
npm install
```

**开发模式运行**

```bash
npm run dev
```

MiraVault 使用 Vite（端口 `5173`），开发服务器就绪后自动打开 Electron。

**构建 Windows 安装程序**

```bash
npm run build:installer
```

构建输出位于：`dist-electron/`

**手动发布**
目前 Windows Release 为手动构建，正在准备代码签名。推荐的本地发布流程：

1. `npm install`
2. `npm run build:installer`
3. 仅将安装程序 `.exe` 上传至对应的 GitHub Release：`MiraVault-Setup-x.y.z.exe`

代码签名就绪后将重新启用自动化 Release 构建。

**项目结构**

- `electron/`: Electron 主进程、IPC、媒体库、元数据、播放、IPTV、Torrents
- `src/`: React 界面
- `src/pages/`: 主要应用页面
- `src/components/`: 共享 UI 和布局组件
- `src/store/`: Zustand 状态管理
- `src/config/`: 共享配置、主题、常量
- `public/`: 公共应用资源
- `media/`: 品牌资源

**技术栈**
Electron, React 19, Vite, Tailwind CSS, Zustand, better-sqlite3, electron-store, hls.js, WebTorrent, Electron Builder.

## 路线图

- **0.5.x**: 改进内部 WebTorrent 支持；明确 Torrent 状态、错误和队列处理；改进已完成下载的库导入；完善整理器预览和清理规则；优化空状态和恢复提示。
- **0.6.x**: 改进 IPTV 收藏、分组、历史和回退流程；优化重名电影/剧集的元数据匹配；增强封面/手动元数据修正流程；改进安装程序和发布自动化；准备签名的 Windows 构建。
- **0.7.x - 0.9.x**: 提升大型媒体库性能；添加自动化测试和发布检查；改善无障碍和键盘导航；在 `1.0` 前稳定架构。
- **1.0**: 稳定的 Windows 安装程序；可靠的媒体库、播放、进度、IPTV、元数据和下载流程；清晰的安装、配置、故障排除和隐私文档。

## 贡献

欢迎反馈、Bug 报告和想法。请使用 GitHub Issues：https://github.com/Destr0code/MiraVault/issues
如果您想贡献代码，对于较大的改动请先提交 Issue 讨论方向，再进行实现。