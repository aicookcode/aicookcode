---
visible: true
draft: false
title: "Gemini 网页端直连 GitHub MCP 教程：OAuth App 配置与读写实战"
seoTitle: "Gemini 网页端直连 GitHub MCP 教程：OAuth 配置与双份额度实战"
technical: true
description: "手把手教你通过自定义 GitHub MCP 与 OAuth App 打通 Gemini 网页端，突破官方连接器只读限制，跑通仓库读写、建分支与提 PR 全流程，附常见报错排查与双份额度实战方案。"
pubDate: 2026-12-18T00:00:00+08:00
updatedDate: 2026-12-19T00:00:00+08:00
category: "GitHub 实践"
tags: ["Gemini", "GitHub MCP", "OAuth App", "Antigravity", "AI 编程"]
cover: "/media/gemini-github-mcp-setup/cover.jpg"
coverAlt: "Gemini 网页端通过自定义 GitHub MCP 直连 GitHub 示意图：左侧网页端小屋里的机器人通过木桥与轨道连接右侧 GitHub 树屋"
featured: false
---

最近 Gemini 的大模型能力越来越能打，我也没忍住，直接开通了 Gemini Pro，确实物美价廉。

开通后，我立刻使用 Antigravity IDE 继续推进我的古诗词小程序，无论是方案设计、代码质量还是交付速度，都让人非常满意。

不过额度再能扛也经不住高频折腾，没多久就见底了。等重置的日子里，我突然想到：**Gemini 网页端和 Antigravity IDE 是独立算额度的**，不能白白浪费。

说干就干，我打算直接**在网页端连上项目 GitHub 继续写**。

糟糕的是，第一步就卡住了！和 ChatGPT 相比，**Gemini 网页端没有办法通过一键授权直接绑定 GitHub。**

本着“**AI 应该能搞定**”的念头折腾一通后，我终于把 GitHub 接进了网页端。现在读写仓库、创建分支、提交代码都能正常跑通。

这篇文章就来拆解完整配置过程，帮你把网页端额度也吃满，哪怕本地 Antigravity 见底也不断更，有需要的直接抄作业。

> **测试时间与安全提醒**：本文步骤基于 **2026-12-18** 实测环境记录。不同账号或 GitHub 组织策略存在差异，部分账号/组织可能需要 **GitHub Copilot 权限**或改用自建 **GitHub App** 才能连接远程 MCP 端点。另外，**切勿把 Client secret 发进任何聊天框**或提交到公开仓库，密钥边界与管理建议可参考[《环境变量怎么放？从本地配置到密钥边界》](/articles/environment-variables/)。

## 一、先避坑：不要用 Gemini 自带的 GitHub Connector

刚开始配置时，我最先想到去网页端 **Customize** 里搜 GitHub。确实能搜出一个 Gemini 官方自带的 GitHub 连接器。

![Gemini 自带的 GitHub 连接器详情页，仅支持导入仓库代码、解释函数、提出改进建议与 Debug](/media/gemini-github-mcp-setup/image-01.png)

*图：Gemini 官方自带的 GitHub 连接器界面，仅具备只读代码问答能力。*

**这里就是最大的坑！**

自带连接器只有**只读权限**，只能看代码、解释函数、给建议和 Debug。它**没法创建分支，也不能改代码或直接提交到仓库。**

只当代码阅读器的话，自带开关够用。但想让网页端额度和 Antigravity 一样真正干活，远远不够。

## 二、核心方案：自定义 GitHub MCP + OAuth App 授权

整体思路其实很简单，就两点：

1. 在 Gemini 网页端自定义连接器里填 GitHub 官方提供的 MCP 地址；
2. 自己建一个 GitHub OAuth App，拿密钥完成授权。

全程大概 **1 分钟**就能搞定。

### 第 1 步：添加自定义 MCP 连接器

打开 Gemini 网页端的 **Customize → Connectors** 页面，点击右上角的 **+ Custom** 按钮。

![Gemini 网页端 Customize 页面操作指引：依次点击左侧 Customize、顶部 Connectors 和右侧 + Custom 按钮](/media/gemini-github-mcp-setup/image-02.png)

*图：在 Gemini 网页端进入自定义 MCP 添加入口。*

创建弹窗中，需要填写三个内容：

- `MCP Server URL`
- `Client ID`
- `Client secret`

在 **MCP Server URL** 中填入 GitHub 官方远程 MCP Endpoint：

```text
https://api.githubcopilot.com/mcp/
```

*注：部分账号或组织可能需要自建 GitHub App 或 Copilot 权限。*

地址填入后，展开 **Additional settings** 会看到 **Copy redirect URI** 按钮。先点击复制回调地址，下一步在 GitHub 创建应用时要用到。

![Connect to an MCP server 弹窗，填入 MCP Server URL 后展开 Additional settings，下方显示 Client ID、Client secret 和 Copy redirect URI 按钮](/media/gemini-github-mcp-setup/image-03.png)

*图：填写 MCP Server URL 并先复制 Redirect URI，注意此时暂不点击 Next。*

### 第 2 步：在 GitHub 创建 OAuth App

打开 **GitHub Developer Settings**（头像 → Settings → Developer settings），点左侧 **OAuth Apps** → 页面中的 **New OAuth App**，按下面填写表单：

- **Application name**：随便填，比如 `Gemini MCP`。
- **Homepage URL**：填写合法的 `https://` 域名。
- **Redirect URI（Authorization callback URL）**：粘贴刚才复制的 Redirect URI，**必须完全一致（最重要的配置）**。

填写完成后，点击 **Register application** 完成注册。

![GitHub 注册新 OAuth App 表单，包含 Application name、Homepage URL、Redirect URI 以及 Expire user access tokens 勾选框](/media/gemini-github-mcp-setup/image-04.png)

*图：将 Gemini 弹窗里复制的 Redirect URI 原样粘贴到 GitHub 的 Redirect URI 字段。*

### 第 3 步：获取密钥并完成授权

注册后复制页面上的 **Client ID**，再点击 **Generate a new client secret** 生成密钥，并立刻复制保存。

*注意：Client secret 只会显示一次，关掉或刷新页面后就看不到了。*

![GitHub OAuth App 详情页，显示 Client ID 以及刚生成的 Client secret 和复制按钮](/media/gemini-github-mcp-setup/image-05.png)

*图：保存好 Client ID 与刚生成的 Client secret（切勿将密钥泄露到聊天框或代码仓库）。*

回到 Gemini 弹窗，把 `Client ID` 和 `Client secret` 贴进去，点击 **Next**，按提示完成 GitHub OAuth 授权。最后在确认弹窗中可以看到已同步的读写操作列表，点击 **Connect** 即可完成连接。

![Save your custom app 确认弹窗，展示 GitHub MCP Server 同步出的分支、文件、PR、Commit 等可用操作列表](/media/gemini-github-mcp-setup/image-06.png)

*图：授权完成后，自定义连接器会同步完整的 GitHub 读写工具列表。*

## 三、GitHub MCP 读写权限验证与双份额度实战

授权完成后，我直接在网页端测了一轮权限：

- 能正常读取 `aicookcode` 账号下的公开与私有仓库。
- 支持看目录、提交历史、分支、Tags/Releases、代码搜索和 PR 详情。
- 支持建分支、改删文件、批量推送、提 PR、合并 PR 和密钥扫描。

以后写项目，可以把节奏拆成双线：

- **Antigravity IDE（额度 1）**：本地高频编码、联调和跑测试。
- **Gemini 网页端（额度 2）**：连仓库做 Review、建分支改需求、补文档和提 PR。

两份额度独立计算，并行开发效率直接拉满。

如果你希望让 AI Agent 除了读写 GitHub 仓库外，还能直接抓取网页并转为干净的 Markdown 文档，可以配合 <a href="/go/firecrawl" rel="nofollow sponsored" target="_blank">Firecrawl</a>（支持官方 API 与 MCP 接入，新客可快速验证）；若需要现成的爬虫、自动化与多平台集成能力，也可以在 <a href="/go/apify" rel="nofollow sponsored" target="_blank">Apify</a> 市场直接调用超过 16.5 万个现成 Actors / MCP 工具。

## 四、常见报错排查 / FAQ

### 1. Redirect URI 不匹配或授权失败怎么办？

优先核对 GitHub OAuth App 里填写的 `Redirect URI` 与 Gemini 弹窗中 **Copy redirect URI** 复制出来的内容是否逐字符一致（注意末尾是否多出 `/`、协议是否为 `https://`、有没有多余空格）。如果刚修改了回调地址，建议重新从 Gemini 侧点击 **Next** 发起一次授权流程。

### 2. 页面没有 `+ Custom` 入口怎么办？

自定义 MCP 连接器目前处于灰度开放或账号/地区限制中。如果没有看到 **+ Custom** 按钮，可以先检查：

- 是否使用个人账号且当前订阅方案支持自定义连接器；
- Workspace / 企业托管账号可能被管理员关闭了第三方或自定义连接器权限；
- 尝试切换语言或刷新浏览器缓存后重新进入 **Customize → Connectors**。

### 3. Client secret 只显示一次，忘记保存怎么办？

GitHub 出于安全考虑，关闭页面后无法再次查看旧的 Client secret。直接回到 **Settings → Developer settings → OAuth Apps → 对应应用** 页面，点击 **Generate a new client secret** 重新生成一个，把新密钥更新到 Gemini 连接器配置中，再删除旧密钥即可。

### 4. 私有仓库最小权限怎么控制（GitHub App vs OAuth App）？

**OAuth App** 授权范围较宽，一旦授权通常会按你的账号权限访问可读写仓库，适合个人主力开发账号图省事快速跑通。如果你管理着多个组织或敏感私有仓库，想做到“**只放行某一个或几个指定仓库**”以及“**精细控制 Contents / Pull requests 等读写权限**”，建议改用 **GitHub App**，按需安装到目标仓库，并开启 **Expire user access tokens** 以缩短单次令牌的有效期。

## 五、写在最后

把 Gemini 网页端通过自定义 MCP 接上 GitHub 之后，本地 IDE 和网页端就可以真正形成两条独立额度的开发线——一边本地联调测试，一边让网页端建分支、补文档、做 Code Review 或提 PR，整体节奏顺滑不少。

如果你也在做 AI 辅助开发或小程序项目，可以顺便看看我之前的实战记录：[《WorkBuddy 微信小程序开发教程：从零拆解需求到模拟器运行》](/articles/workbuddy-mini-program-development/)。另外，文章开头提到的古诗词小程序 **诗魁令** 也在持续迭代中（Gemini 协助开发的新功能正在审核），如果你平时喜欢读诗，欢迎体验后反馈 bug、交互建议或你想看到的新功能。

想把 GitHub 仓库变更串联到飞书、邮件或数据库通知？除了自己写脚本，也可以用 <a href="/go/make" rel="nofollow sponsored" target="_blank">Make</a> 可视化编排自动化工作流；如果需要快速生成配套的前端调试面板或演示 Demo，可以试试 <a href="/go/bolt" rel="nofollow sponsored" target="_blank">Bolt.new</a>（受邀可享首 3 个月 8 折）。
