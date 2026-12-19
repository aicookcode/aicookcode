---
title: "一张照片生成数字人视频（下）：素材准备与导出全流程实战指南"
seoTitle: "一张照片生成数字人视频（下）｜Kaggle 免费 GPU 实战教程"
technical: true
description: "从准备照片素材到最终导出数字人口播成片，手把手带你跑通开源数字人生成全流程。"
pubDate: 2026-12-08T02:06:18-05:00
updatedDate: 2026-12-07
category: "AI 应用"
tags: ["Kaggle", "GPU", "AI数字人", "数字人口播", "Qwen3-TTS"]
cover: "/media/open-avatar-studio/cover-tutorial.jpg"
coverAlt: "一键生成数字人视频。一张人物照片旁边，手机正在播放同一人物的口播视频。"
featured: true
featuredOrder: 1
---

<img class="article-cover" src="/media/open-avatar-studio/cover-tutorial.jpg" alt="一键生成数字人视频。一张人物照片旁边，手机正在播放同一人物的口播视频。" width="1672" height="941" />

上一篇，我们讲了基于 Kaggle 免费 GPU 搭建数字人视频生成系统的技术架构方案。 [阅读上篇](/articles/open-avatar-studio-technical/)

这一篇带你从准备素材开始，一步步配置 Kaggle、运行 Notebook，最后导出自己的数字人视频。

## 1. 认识 Kaggle

在开始实战之前，先了解一下这套系统运行的平台，以及它如何解决本地 GPU 算力不足的问题。

Kaggle 是 Google 旗下的数据科学与机器学习平台。对于普通用户，可以把它理解为一台通过浏览器使用的云端电脑。它提供有额度限制的免费 GPU 资源，即使本地电脑没有独立显卡，也可以尝试运行对算力要求较高的开源 AI 模型。

<figure class="article-figure">
  <a href="/media/kaggle-gpu-talking-avatar/homepage.png" aria-label="查看原图：Kaggle 官网首页">
    <img src="/media/kaggle-gpu-talking-avatar/homepage.png" alt="Kaggle 官网首页" />
  </a>
  <figcaption>Kaggle 官网首页</figcaption>
</figure>

### 注册账号与验证手机号

1. 打开 [Kaggle 官网](https://www.kaggle.com/)，注册或登录账号，按页面提示完成基本信息填写和账号验证。
2. 进入账号的 **Settings**，找到 **Phone Verification**，按提示完成手机号验证。使用 GPU 前需要满足平台的账号验证要求。
3. 在账号设置中查看可用存储空间和 GPU 使用额度。如果没有看到 GPU 选项，先确认账号验证状态和剩余额度。

<figure class="article-figure">
  <a href="/media/kaggle-gpu-talking-avatar/gpu-quotas.png" aria-label="查看原图：Kaggle 账号设置中的 GPU 和存储额度">
    <img src="/media/kaggle-gpu-talking-avatar/gpu-quotas.png" alt="Kaggle 账号设置中的 GPU 使用额度和存储空间" />
  </a>
  <figcaption>查看账号的 GPU 额度与存储空间</figcaption>
</figure>

此前实测账号的 GPU 额度为每周 30 小时，实际可用额度、设备类型和使用限制以当前账号页面为准。GPU 会话运行期间会消耗额度，建议先准备素材和配置，确实需要推理时再启用 GPU；保存并检查成片后，及时停止不再使用的会话。关闭浏览器页面不等于停止任务。

Kaggle 免费 GPU 每周限额 30 小时且容易排队断连。若需要稳定跑长视频或批量导出，建议直接切到 <a href="/go/runpod" rel="nofollow sponsored" target="_blank">RunPod GPU Pod</a>，按分钟计费且支持一键拉取预配镜像。

### Notebook、Datasets 和 Models

完成注册和验证后，如何在 Kaggle 上运行 AI 模型呢？我们主要会用到 Notebook、Datasets 和 Models 这三部分。

结合这次数字人视频制作，可以把它们理解为：**执行任务的工作台、保存素材的文件夹，以及存放模型的仓库。**

| 名称 | 可以理解为 | 本次用来做什么 |
|---|---|---|
| Notebook | 执行任务的工作台 | 安装环境、读取素材、运行模型、生成视频 |
| Datasets | 保存文件的文件夹 | 存放人物照片、配音和文案，也可以保存模型文件与任务进度 |
| Models | 存放模型的仓库 | 存放和引用模型及其配套文件 |

在 Kaggle 上执行任务，需要先创建一个 Notebook，在代码执行区运行 Python 代码，并根据任务需要设置运行设备、挂载数据集和模型。

不过，Notebook 的运行环境不适合长期存放素材和模型。会话重启或结束后，运行期间产生的临时文件可能丢失。

因此，建议把需要反复使用的照片、配音和文案保存在 **Datasets** 中，模型及配套文件则可以保存在 **Models** 或 **Datasets** 中。需要使用时，在 Notebook 中通过 **Add Input** 添加相应资源，程序就能读取并使用。

<figure class="article-figure">
  <a href="/media/kaggle-gpu-talking-avatar/notebook-inputs.png" aria-label="查看原图：Notebook 的代码执行区与数据集、模型引用区">
    <img src="/media/kaggle-gpu-talking-avatar/notebook-inputs.png" alt="Kaggle Notebook 的代码执行区与数据集、模型引用区" />
  </a>
  <figcaption>Notebook 的代码执行区与数据集、模型引用区</figcaption>
</figure>

在这套数字人视频生成流程中，我已经把所需模型整理成公开数据集，大家只需要添加这些数据集，不必再自行下载和上传模型。自己的照片、配音和文案可以保存在私有数据集中，生成进度也可以通过私有数据集保存，方便中断后继续运行。

不懂 Python 也无需担心，我已经准备好了完整的 Open Avatar Studio Notebook（`.ipynb` 文件）。接下来，只需要将文件导入 Kaggle，添加所需模型和自己的素材，配置 GPU 后按步骤运行即可。

## 2. 实战教程：在 Kaggle 运行完整系统

### 第一步｜准备并上传口播素材

先准备一张 JPG 或 PNG 格式的**人物照片**，宽和高都必须在 256–4096 像素范围内。项目测试发现，用五官清晰、嘴巴自然闭合、脸部遮挡较少的正面照，生成效果更好。

接下来，从下面两种口播方式中选一种，准备相应的素材。

- **使用已有口播音频。** 音频至少 1 秒，可以用 WAV 格式。
- **根据口播文案生成语音。** 将数字人要说的**口播文案**保存为 TXT 文件，再准备一段 1–30 秒的**参考录音**，供模型参考音色。如果有与参考录音逐字对应的转写，也可以另存为 TXT 文件一并上传。

想要更自然的口播驱动音频，中文推荐先在 <a href="/go/fishaudio" rel="nofollow sponsored" target="_blank">Fish Audio</a> 克隆专属声线，英文或海外口播可直接用 <a href="/go/elevenlabs" rel="nofollow sponsored" target="_blank">ElevenLabs</a>（新账号含免费字符额度，足够跑通全流程）。

确认有权使用这些素材后，在 Kaggle 打开 **Datasets → New Dataset**，上传文件并以 **Private** 保存。数据集可以命名为 `my-avatar`。我把参考录音和对应的转写单独放在另一个私有数据集 `my-avatar-reference` 中，方便后续任务复用。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/create-dataset.png" aria-label="查看原图：创建数据集并上传素材">
    <img src="/media/open-avatar-studio/create-dataset.png" alt="Kaggle Datasets 界面标出 New Dataset 和 Browse Files 按钮" />
  </a>
  <figcaption>创建数据集并上传素材</figcaption>
</figure>

以后要添加素材，打开同一个数据集，点击 **New Version**，上传文件并保存为新版本。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/dataset-new-version.png" aria-label="查看原图：为已有素材数据集添加新版本">
    <img src="/media/open-avatar-studio/dataset-new-version.png" alt="Kaggle 私有数据集 my-avatar 页面标出 New Version" />
  </a>
  <figcaption>为已有素材数据集添加新版本</figcaption>
</figure>

### 第二步｜新建 Notebook，配置 GPU 和网络

我已将主流程代码上传到 GitHub。先下载 `.ipynb` 文件，再在 Kaggle 新建一个 Notebook 并导入该文件。

[查看 Open Avatar Studio Notebook（GitHub）](https://github.com/aicookcode/local-creation-lab/blob/main/kaggle/open-avatar-studio.ipynb)

<figure class="article-figure">
  <a href="/media/open-avatar-studio/import-notebook.png" aria-label="查看原图：在 Kaggle 导入 .ipynb 文件">
    <img src="/media/open-avatar-studio/import-notebook.png" alt="Kaggle Notebook 的 File 菜单中标出 Import Notebook" />
  </a>
  <figcaption>在 Kaggle 导入 .ipynb 文件</figcaption>
</figure>

导入后，打开右侧的 **Session options**，在 **Accelerator** 中选择 **GPU T4 x2**，并将 **Internet** 设为 **On**。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/gpu-internet-settings.png" aria-label="查看原图：启用 GPU T4 x2 和网络">
    <img src="/media/open-avatar-studio/gpu-internet-settings.png" alt="Kaggle Session options 标出 GPU T4 x2 加速器和 Internet 开关" />
  </a>
  <figcaption>启用 GPU T4 x2 和网络</figcaption>
</figure>

### 第三步｜添加模型和素材

我已将项目所需的模型和演示素材发布为 Kaggle 公开数据集。在右侧 **Input** 面板点击 **Add Input**，按下表搜索并添加所需的数据集。添加成功后，它们会出现在 **Input** 列表中。

| 资源 | Kaggle 数据集标识 | 用途 |
|---|---|---|
| **Qwen3-TTS** | `danielsundl/open-avatar-qwen3-tts` | 从文案生成语音时添加 |
| **Ditto** | `danielsundl/open-avatar-ditto` | 生成基础口播视频 |
| **LivePortrait** | `danielsundl/open-avatar-liveportrait` | 给成片补上自然眨眼 |
| **Demo Assets** | `danielsundl/open-avatar-demo-assets` | 跑内置演示时添加 |

<figure class="article-figure">
  <a href="/media/open-avatar-studio/add-model-inputs.png" aria-label="查看原图：搜索并添加模型数据集">
    <img src="/media/open-avatar-studio/add-model-inputs.png" alt="Add Input 搜索面板中列出 Open Avatar Studio 的模型数据集" />
  </a>
  <figcaption>搜索并添加模型数据集</figcaption>
</figure>

可以先用 Demo Assets 数据集里的演示素材跑一遍，确认流程能正常运行。换用自己的素材时，再把第一步创建的私有数据集添加到 **Input**。

下图是我添加完模型和素材后的 **Input** 列表。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/notebook-inputs.png" aria-label="查看原图：核对已挂载的模型和素材">
    <img src="/media/open-avatar-studio/notebook-inputs.png" alt="Kaggle Notebook 右侧 Input 列出已添加的模型和素材数据集" />
  </a>
  <figcaption>核对已挂载的模型和素材</figcaption>
</figure>

### 第四步｜在 Notebook 中设置口播素材

Notebook 有三个代码区块，分别负责生成基础视频（Cell 1）、补上眨眼（Cell 2）和导出成片（Cell 3）。

根据你使用的素材，修改 Cell 1 顶部的设置。

使用内置演示音频并选择完整的自然眨眼路线时，修改 Cell 1 顶部对应的配置。确认素材和模型的使用条件后再开启许可开关。

```python
RUN_STAGE_1 = True
ALLOW_NONCOMMERCIAL_RESEARCH = True  # 确认许可后设置
INPUT_MODE = 'demo_audio'
BLINK_MODE = 'liveportrait'
DEMO_PORTRAIT = 'portrait_01.png'
DEMO_AUDIO = 'demo_audio.wav'
```

首次连跑时，在 Cell 2 顶部开启眨眼处理。持久化目标留空时会继承 Cell 1，许可设置为 `None` 时也沿用 Cell 1。

```python
RUN_STAGE_2 = True
STAGE2_PERSIST_DATASET = ''
STAGE2_ALLOW_NONCOMMERCIAL_RESEARCH = None
```

在 Cell 3 顶部同时开启融合和最终拼接。

```python
RUN_STAGE_3 = True
STAGE3_PERSIST_DATASET = ''
STAGE3_ASSEMBLE_FINAL = True
```

如果要用内置文案来验证语音合成，挂载 Qwen3-TTS 和 Demo Assets，再修改 Cell 1 的这三个选项。

```python
INPUT_MODE = 'demo_text'
LANGUAGE = 'Chinese'  # 英文则用 English
DEMO_PORTRAIT = 'portrait_01.png'
```

换用自己的素材时，按下面两种方式之一设置。

**方式一｜使用已有口播音频**

在 Cell 1 将 `INPUT_MODE` 改为 `'audio'`，再从 **Input** 复制人物照片和口播音频的文件路径，填入对应设置。

```python
INPUT_MODE = 'audio' # 使用已有口播音频
LANGUAGE = 'Chinese' # 已有口播音频沿用原录音的语言
PORTRAIT = '/kaggle/input/datasets/yourusername/my-avatar/portrait.png' # 人物照片的文件路径
AUDIO = '/kaggle/input/datasets/yourusername/my-avatar/narration.wav' # 口播音频的文件路径
```

**方式二｜根据口播文案生成语音**

如果手头没有现成的口播音频，可以提供口播文案和参考录音，由系统先合成语音。

```python
INPUT_MODE = 'text' # 根据口播文案生成语音
LANGUAGE = 'Chinese' # 中文口播用 Chinese，英文口播用 English
PORTRAIT = '/kaggle/input/datasets/yourusername/my-avatar/portrait.png' # 人物照片的文件路径
SCRIPT = '/kaggle/input/datasets/yourusername/my-avatar/script.txt' # 口播文案的文件路径
REFERENCE_AUDIO = '/kaggle/input/datasets/yourusername/my-avatar-reference/reference.wav' # 参考录音的文件路径
REFERENCE_TEXT = '/kaggle/input/datasets/yourusername/my-avatar-reference/reference.txt'  # 参考录音转写的文件路径
```
有准确的参考录音转写，就把它的路径填入 `REFERENCE_TEXT`，否则留空。

### 第五步｜保存进度，中断后接着做

开启进度保存后，程序每完成一个片段，就会把成果自动存到私有数据集。这样，即使 Kaggle 会话中途断开，下次运行时也能接着处理剩下的内容。

要让程序自动保存进度，需要创建 Kaggle API Token（访问令牌），并授权当前 Notebook 使用。

1. 在 Kaggle 的 **Settings → API Tokens** 中创建访问令牌。

   <figure class="article-figure">
     <a href="/media/open-avatar-studio/create-api-token.png" aria-label="查看原图：在 Kaggle 账户设置里创建访问令牌">
       <img src="/media/open-avatar-studio/create-api-token.png" alt="Kaggle 账户设置的 API Tokens 区域标出生成访问令牌的按钮" />
     </a>
     <figcaption>在 Kaggle 账户设置里创建访问令牌</figcaption>
   </figure>

2. 回到 Notebook，打开 **Add-ons → Secrets**，把令牌保存为名为 `KAGGLE_API_TOKEN` 的密钥，并授权当前 Notebook 读取。令牌只填在 Secrets 里。

   <figure class="article-figure">
     <a href="/media/open-avatar-studio/notebook-secrets.png" aria-label="查看原图：将访问令牌存入 Notebook 的 Secrets">
       <img src="/media/open-avatar-studio/notebook-secrets.png" alt="Kaggle Add-ons 菜单与 Secrets 面板标出 KAGGLE_API_TOKEN 和授权位置" />
     </a>
     <figcaption>将访问令牌存入 Notebook 的 Secrets</figcaption>
   </figure>

3. 在 Cell 1 设置 `PERSIST_DATASET`，格式为「用户名/数据集名称」。把示例里的 `yourusername` 换成你的 Kaggle 用户名。斜杠后的数据集名称必须以 `oas-checkpoints-` 开头。

   ```python
   PERSIST_DATASET = 'yourusername/oas-checkpoints-avatar-checkpoint-continous-10'
   ```

如果对应的私有数据集还不存在，Notebook 会在首次运行时自动创建它，并把各阶段已完成的成果保存进去。

成片下载并检查无误前，请保留数据集的所有历史版本。更换素材或语速后，为新任务设置一个新的 `PERSIST_DATASET`。

### 第六步｜启动任务并查看进度

在右上角点击 **Save Version**，选择 **Save & Run All**。提交前，再核对一次 **Accelerator** 为 **GPU T4 x2**，**Internet** 为 **On**。提交后，Kaggle 会在新的会话中按顺序运行三个区块。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/save-and-run-all.png" aria-label="查看原图：保存版本并运行全部区块">
    <img src="/media/open-avatar-studio/save-and-run-all.png" alt="Kaggle Save Version 对话框选中 Save & Run All" />
  </a>
  <figcaption>保存版本并运行全部区块</figcaption>
</figure>

提交后，可以在左下角查看任务状态。如果正在排队，等任务开始运行后，再点击 **Open Logs in Viewer**，打开详情页查看运行日志。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/run-status.png" aria-label="查看原图：从任务状态面板打开运行日志">
    <img src="/media/open-avatar-studio/run-status.png" alt="Kaggle Notebook 左下角的任务状态面板标出 Open Logs in Viewer" />
  </a>
  <figcaption>从任务状态面板打开运行日志</figcaption>
</figure>

<figure class="article-figure">
  <a href="/media/open-avatar-studio/run-logs.png" aria-label="查看原图：在 Logs 查看各阶段进度">
    <img src="/media/open-avatar-studio/run-logs.png" alt="Kaggle Notebook Logs 页面显示运行状态和各阶段输出" />
  </a>
  <figcaption>在 Logs 查看各阶段进度</figcaption>
</figure>

任务完成后，打开该版本的 **Output**，即可预览成片或将视频下载到本地。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/video-output.png" aria-label="查看原图：在 Output 预览或下载成片">
    <img src="/media/open-avatar-studio/video-output.png" alt="Kaggle Notebook Output 页面显示生成的数字人视频预览" />
  </a>
  <figcaption>在 Output 预览或下载成片</figcaption>
</figure>

#### 运行中断后怎么继续

先看日志，确认任务停在哪一步。如果已按第五步开启进度保存，可以沿用原来的素材、生成设置和 `PERSIST_DATASET`，再次选择 **Save & Run All**。程序会跳过已保存的片段，继续处理剩下的内容。

**从新会话恢复 Cell 1。** 重新挂载原素材和所需模型，保留原来的生成参数。恢复时填入第五步使用的私有数据集标识。`EXPECTED_TASK_ID` 留空时程序会自动核对任务身份。

```python
RUN_STAGE_1 = True
PERSIST_DATASET = 'yourusername/oas-checkpoints-avatar-checkpoint-continous-10'
EXPECTED_TASK_ID = ''
```

如果前面的阶段已经全部完成，也可以直接运行剩下的区块。保持 **Internet** 为 **On**，并把示例中的数据集标识换成第五步设置的 `PERSIST_DATASET` 原值。

**从新会话恢复 Cell 2。** 将 Cell 1 的 `RUN_STAGE_1` 设为 `False`，挂载 LivePortrait 模型，启用 GPU，再修改 Cell 2 顶部的设置。

```python
RUN_STAGE_2 = True
STAGE2_PERSIST_DATASET = 'yourusername/oas-checkpoints-avatar-checkpoint-continous-10'
STAGE2_RESTORE_MANIFEST = ''
STAGE2_EXPECTED_TASK_ID = ''
STAGE2_ALLOW_NONCOMMERCIAL_RESEARCH = True  # 确认许可后设置
```

**仅恢复 Cell 3 或重做最终拼接。** 将前两个阶段的运行开关设为 `False`，再修改 Cell 3 顶部的配置。仅运行这一阶段时，可以使用 CPU 从私有数据集读取阶段产物并导出。

```python
RUN_STAGE_3 = True
STAGE3_PERSIST_DATASET = 'yourusername/oas-checkpoints-avatar-checkpoint-continous-10'
STAGE3_RESTORE_MANIFEST = ''
STAGE3_EXPECTED_TASK_ID = ''
STAGE3_ASSEMBLE_FINAL = True
```

以后制作新的口播视频，把素材上传到 `my-avatar` 数据集，在 Cell 1 更新素材路径并为新任务换一个 `PERSIST_DATASET`，再运行 Notebook。

## 3. 写在最后

第一次用自己的素材，可以先跑一小段。下载后，从头看一遍，听听台词有没有漏读，再看看口型有没有跟上、背景稳不稳。确认照片和录音合适后，再用同一套配置跑完整的口播。

本地跑通后如需公网访问交互界面或分享给团队测试，可将轻量 Web 前端托管在 <a href="/go/railway" rel="nofollow sponsored" target="_blank">Railway 云平台</a>（新用户含 $20 试用额度，支持 Git 一键自动部署）。

遇到问题，欢迎到「AI煮代码汤」公众号原文下留言。 [前往公众号原文留言](https://mp.weixin.qq.com/s/ZmhCcXVwxmMcBhttwTDRqw)
