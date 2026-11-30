# 视觉素材

以下照片来自 Unsplash，已下载到 `public/images/`。遵守 [Unsplash License](https://unsplash.com/license)，不将原始照片作为独立素材产品销售。

| 本地文件 | 来源图片 |
| --- | --- |
| workspace.jpg | https://images.unsplash.com/photo-1499750310107-5fef28a66643 |
| code.jpg | https://images.unsplash.com/photo-1555066931-4365d14bab8c |
| laptop.jpg | https://images.unsplash.com/photo-1515879218367-8466d910aaa4 |
| keyboard.jpg | https://images.unsplash.com/photo-1587620962725-abab7fe55159 |

`ai-cover.png`、`github-cover.png` 和 `astro-cover.png` 为本项目绘制的流程封面，表达文章讨论的实际技术流程，不是软件运行截图。品牌名称归各自所有者。

界面图标来自 Lucide（ISC 许可），品牌图片保存在 `public/logoImage/`。页面使用系统字体，不加载 Google Fonts。

生产构建由 `integrations/optimize-images.mjs` 生成响应式 WebP，涵盖模板与 Markdown 正文中的本地静态图片。构建不会覆盖原文件；保留文章使用的原图与下载地址仍然可用，已下线文章的无引用资源可以在人工核对后移除；动图与二维码保留原始像素文件。生成的图片位于 `dist/_astro/`，按原图内容、处理版本与尺寸命名，可使用不可变缓存；缓存位于 Astro cacheDir 下。统计输出到忽略提交的 `test-results/image-optimization.json`。


## ui-assets-skill 文章

正文截图位于 public/media/ui-assets-skill/，由作者本地文章目录导入。cover.png 使用内置 imagegen 工具生成，为从 UI 设计稿提取素材的概念封面，并非实际软件截图。


## 斯坦福 CS329Z 课程文章（2026-11-20，历史素材记录；已下线）

正文两张截图由作者提供的 stanford 文章目录导入，展示课程官网与课程内容总览；相关名称与标志归原权利人所有。public/media/stanford-cs329z-ai-agents/cover.png 使用 GPT 内置生图工具生成，尺寸 1600×900（16:9），为 Agent 构建、测试与改进的概念插画，不是课程软件截图。

2026-11-20 封面修订：cover-stanford.png 参考用户提供的校园与学习桌面示意图，使用 GPT 内置生图工具生成，1600×900（16:9）；突出斯坦福 CS329Z 课程，为概念插画，不是课程官方宣传图。

## 2026-11-30 资源清理

已删除文章的专属媒体从当前 public 目录移除；历史版本可通过 Git 提交恢复。旧 Kaggle 目录中的 `homepage.png`、`gpu-quotas.png`、`notebook-inputs.png` 仍用于 Open Avatar Studio，继续保留。现有文章目录、视频、音频与下载资源不作额外清理。
