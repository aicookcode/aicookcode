---
title: "一张照片生成数字人视频，用这套免费流程，换上你的素材几分钟就能做出来"
seoTitle: "Kaggle 免费 GPU 数字人教程：用照片和音频生成口播视频"
technical: true
description: "基于 Kaggle 免费 GPU 和开源模型，搭建一套可复用的数字人视频生成流程。包含成片演示、模型分工、素材配置和使用教程。"
pubDate: 2026-11-28T06:06:18-05:00
updatedDate: 2026-11-30
category: "AI 应用"
tags: ["Kaggle", "GPU", "AI数字人", "数字人口播", "Qwen3-TTS"]
cover: "/media/open-avatar-studio/cover.jpg"
coverAlt: "数字人视频，可复用流程。暖色窗光照在浅木桌面上，笔记本电脑正在播放身穿玫瑰色上衣的数字人口播视频。"
featured: true
featuredOrder: 1
---

<img class="article-cover" src="/media/open-avatar-studio/cover.jpg" alt="数字人视频，可复用流程。暖色窗光照在浅木桌面上，笔记本电脑正在播放身穿玫瑰色上衣的数字人口播视频。" width="1600" height="900" />

在和一位视频博主交流 AI 创作应用时，她提出了一个很实际的需求：希望只用一张人物照片，就能生成自然的数字人口播视频，同时尽可能降低制作成本。

目前，使用在线 AI 视频生成服务往往需要付费，而在本地部署开源模型，又面临 GPU 算力不足的问题。经过一番研究和尝试，我最终选择利用 **Kaggle 提供的免费 GPU 算力，搭建一套基于开源模型的数字人视频生成流程**。

为了兼顾生成效果与算力成本，我不断尝试不同的模型组合，优化生成流程，让人物的口型更贴合语音、表情和眨眼更加自然。同时，针对长视频生成过程中可能出现的会话中断问题，加入了进度保存和断点续跑机制，避免任务中断后从头开始。

最终，我将语音合成、人像驱动、表情增强、视频合成和进度管理等环节整合成了一套可重复使用的数字人视频生成系统，并将它命名为 **Open Avatar Studio**。

先来看一段这位博主使用这套流程制作的视频。原地址：https://weixin.qq.com/sph/A39yie7PY4

<figure class="article-demo">
  <video controls playsinline preload="none" width="940" height="1672" poster="/media/open-avatar-studio/video-poster.jpg" aria-label="Open Avatar Studio 数字人口播成片">
    <source src="/media/open-avatar-studio/oas-final.mp4" type="video/mp4" />
    你的浏览器暂不支持播放，可以<a href="/media/open-avatar-studio/oas-final.mp4">下载视频</a>观看。
  </video>
  <figcaption>Open Avatar Studio 数字人口播成片 · 1 分 08 秒</figcaption>
</figure>

接下来，我会先介绍这套系统的技术路线和实测过程，再从 Kaggle 账号注册、GPU 配置开始，一步步讲解如何使用自己的素材生成并导出成片。

**整个流程在 Kaggle 的免费 GPU 额度内完成，无需购买显卡，也无需支付模型 API 调用费用。** 即使你的电脑配置不高，也可以跟着教程动手尝试。

## 1. 数字人视频的难点与取舍

用一张照片和一段音频生成会说话的人像，在模型层面已经不再是难以企及的任务。真正困难的是**把语音、口型、表情和身体动作整合进一个可重复运行的系统，让它在保持人物形象一致的同时，稳定输出视频**。

研究最初希望在 Kaggle 提供的有限算力下，为各个环节选用合适的模型，并通过优化组合兼顾口播效果和推理成本。随着实验从短片扩展到长视频，系统还需要在 Notebook 会话中断后从已有进度继续运行。

评估方案时，既要看单帧画面的质量，也要检查音频是否完整、口型是否同步、人物形象是否一致、背景是否稳定。同时，还要记录单次任务占用的 GPU 时间，并确认任务失败后能否恢复已完成的成果。

实验从短音频、短视频逐步扩展到长口播，其间也尝试了手部轨迹控制、Wan 全帧生成和 OmniAvatar 等方案。最终，我选择了一条相对克制的路线，**让每个模型只解决自己擅长的问题，把模型间的协调、质量检查和资源管理交给工程层**。

## 2. 技术路线：拆分生成任务，而不是堆叠模型

推理流程分为四个环节：**Qwen3-TTS** 负责生成语音；**Ditto** 根据音频驱动人物的口型、表情和头部动作；**LivePortrait** 只对需要添加眨眼的关键帧做眼部重定向；最后，**OpenCV 和 FFmpeg** 将眼部变化融合回原视频，并完成编码。

<figure class="article-figure">
  <a href="/media/open-avatar-studio/workflow.png" aria-label="查看原图：Open Avatar Studio 数字人视频生成流程">
    <img src="/media/open-avatar-studio/workflow.png" alt="从口播音轨、Ditto 人像动画、LivePortrait 眼部增强到 FFmpeg 合成导出的生成流程" />
  </a>
  <figcaption>Open Avatar Studio 数字人视频生成流程</figcaption>
</figure>

| 模块 | 模型或工具 | 主要职责 | 运行方式 |
|---|---|---|---|
| 语音 | Qwen3-TTS-12Hz-1.7B-Base | 文本到语音、参考音色克隆 | GPU，Audio Mode 跳过 |
| 人像动画 | Ditto TalkingHead PyTorch | 音频驱动口型及头部姿态 | GPU |
| 面部增强 | LivePortrait | 眼部重定向，不替换整张脸 | CPU 检测 + GPU 稀疏推理 |
| 合成 | OpenCV、FFmpeg | 局部融合、编码、音频复用 | CPU |
| 工程控制 | Python 管理模块 | 校验、隔离环境、检查点恢复 | CPU 调度 |

各阶段通过文件传递结果，模型可以在独立的 GPU 进程中运行。这样既便于单独测试和排查问题，也方便保存阶段成果，在中断后恢复运行。

## 3. Qwen3-TTS 的语音克隆、分块和语速

已有口播音频时直接标准化音轨。从文案开始时，Qwen3-TTS-12Hz-1.7B-Base 会结合目标文案与参考录音生成语音，每次换稿可以复用同一段授权参考音色。如果有与参考录音逐字对应的转写，就把录音和转写一起传入模型作为上下文条件。没有可靠转写时，Worker 会启用 `x_vector_only_mode`，用从录音提取的说话人向量来合成。

我试听过不同的采样组合，最后选了一组偏温暖、适合叙事口播的默认值。温度和概率截断会影响采样范围，实际停顿和语气也会随参考声音、语言和文案变化。发行版的采样参数如下，公开示例使用种子 `42`。

```python
TTS = {
    "seed": 42,
    "temperature": 0.98,
    "top_p": 0.96,
    "top_k": 50,
    "repetition_penalty": 1.05,
    "max_new_tokens": 2048,
}
```

Worker 先加载已挂载的本地模型，再根据参考转写是否可用选择克隆路径。下面摘出核心调用，省略随机种子设置、文件读写和输出校验。

```python
from qwen_tts import Qwen3TTSModel
import torch

engine = Qwen3TTSModel.from_pretrained(
    str(model_dir),
    device_map="cuda:0",
    dtype=torch.float16,
    attn_implementation="sdpa",
    local_files_only=True,
)
waves, sr = engine.generate_voice_clone(
    text=speech,
    language=language,
    ref_audio=str(reference_audio),
    ref_text=reference_text or None,
    x_vector_only_mode=not bool(reference_text),
    do_sample=True,
    temperature=0.98,
    top_p=0.96,
    top_k=50,
    repetition_penalty=1.05,
    max_new_tokens=2048,
)
```

早期做长文案时，分开合成再拼接曾出现时长异常、段落接不上和漏读。后来对长口播流程做了两次修复。

**第一次修复解决中断后重算的问题。** 把长文案拆成较短的工作单元，每完成一个就保存进度。会话中断后，可以从尚未保存的单元继续。工作单元变多，也让 Ditto 更频繁地重新初始化，增加了画面接缝。

**第二次修复改善段间连续性。** 把保存进度的工作单元和单次 Qwen 合成块分开设置。一个工作单元可以容纳多个较短的合成块，先把各块语音拼成一条音轨，再交给 Ditto 连续驱动口型，减少重新初始化和画面接缝。

| 分块层级 | 默认预算 | 作用 |
| --- | --- | --- |
| 可独立保存的文字工作单元 | `TEXT_SEGMENT_CHARACTERS = 2400` | 决定中断后从哪里续跑 |
| 单次 Qwen 合成块 | `TTS_CHUNK_CHARACTERS = 600` | 按标点切块，控制单次生成规模 |

每个工作单元只加载一次 Qwen，使用同一参考音色逐块合成。每块音频做约 **8 毫秒边缘渐变**，在必要时补足句末停顿，再合成一条音轨交给 Ditto。程序用约 12.5 Hz 的编码速率估计输出是否逼近 2048 token 上限，过于接近时会把该块拆小重试。格式检查可以确认文件是否可读、采样率和声道是否正确，漏读、重复和语气跳变仍要靠试听发现。

下面摘出研究原型的一次真实日志。`LOCAL_TTS_WAV_VERIFIED` 记录了本地 WAV 校验成功，后续还要试听是否读全。

```text
TTS_AUDIO_OK: 26.40s / 24000Hz / xvector=True
END: qwen_tts exit=0
LOCAL_TTS_WAV_VERIFIED
```

口型驱动统一使用 **24 kHz、单声道、16 位 PCM WAV**。`SPEECH_SPEED` 默认是 `1.0`，范围为 `0.5–2.0`，由 FFmpeg 的 `atempo` 保音高变速。文字模式在单元内合并后调速一次，直接音频模式在切分前对整条音频调速一次，参考录音保持原速。以 `0.9` 倍为例，原来 90 秒的口播预计变成约 100 秒，实际以处理后的样本数为准。先调速再驱动口型，后续眨眼与最终导出就能共用这条音轨的时间轴。

发行版会先校验语速倍率，默认值 `1.0` 直接跳过滤镜。其余倍率先将音轨规范为 PCM16、24 kHz、单声道，再应用 `atempo`。

```python
def speech_speed_filter(value):
    speed = validate_speech_speed(value)
    if speed == 1.0:
        return []
    return ['-af', 'aformat=sample_fmts=s16:sample_rates=24000:channel_layouts=mono,atempo='+repr(speed)]
```

## 4. Ditto 的连续口型驱动与帧级对齐

Ditto 的 PyTorch 版本接收人物照片和准备好的口播音轨，生成有口型、表情和头部运动的基础视频。默认路线将 `use_d_keys["exp"]` 设为 `0.70`，头部旋转和平移保持基准比例，`drive_eye=False`，给后面的眼周增强保留独立控制。表情强度是项目根据试片选出的默认值，换人物素材后还要看画面效果。

交给 Ditto 的默认驱动参数如下。

```python
setup_kwargs = {
    "drive_eye": False,
    "delta_eye_open_n": -1,
    "use_d_keys": {
        "exp": 0.70,
        "pitch": 1.0,
        "yaw": 1.0,
        "roll": 1.0,
        "t": 1.0,
    },
}
```

一个可保存的工作单元里，Ditto 仍可能跑多次。早期的逐段保存方案以 30 秒为默认的 Ditto 切分目标，实测有一段 **31.36 秒**的音频被分为 **28.08 秒和 3.28 秒**，带来一次额外的姿态初始化。为了改善连续性，第二次修复把 `DITTO_SEGMENT_SECONDS` 的默认目标提高到 **600 秒**，使常见的较短口播可以连续推理。直接输入音频时，变速后 600 秒以内通常只规划一个工作单元。文字模式仍受外层文字预算和单元时长保护。单次推理拉长也会增加显存压力和中断后的重算成本，600 秒单次真实 GPU 推理仍待验证。

确实需要切分时，程序在预定切点附近寻找低能量位置，并把边界落在 **25 fps** 对应的帧线上。以 24 kHz 为例，每帧对应 **960 个 PCM 样本**。推理还会带上默认 **1.2 秒前置预热**和最多 **0.48 秒尾部缓冲**，优先使用真实相邻音频，缺失时补静音。独立文字单元的下一段语音可能尚未生成，这时无法提供真实的后文上下文。

`align_segment` 按正式音轨的样本数计算应保留的帧数，再裁掉只供推理使用的前后画面。以下代码略去 FFmpeg 调用与媒体校验。

```python
samples_per_frame = 24000 // 25
target_frames = (samples + samples_per_frame - 1) // samples_per_frame
start_frame = prefix_frames
end_frame = start_frame + target_frames
```

可选的 `SMOOTH_SEAMS` 会在静音接缝两侧最多各 **4 帧**尝试双向 Farneback 光流。只有运动量、画面差异和前后匹配通过检查，才采用过渡结果。遇到有声接缝或匹配不可靠时保留原帧，整段的音频样本数和总帧数维持原值。

语音分块、Ditto 预热和保音高变速都可以在 Cell 1 顶部调整。以下是发行版的默认配置。

```python
TEXT_SEGMENT_CHARACTERS = 2400
TTS_CHUNK_CHARACTERS = 600
DITTO_SEGMENT_SECONDS = 600
DITTO_WARMUP_SECONDS = 1.2
SMOOTH_SEAMS = True
SPEECH_SPEED = 1.0
```

下面摘出同一次原型运行里的 Ditto 写帧和检查点日志。进度条记录的是写帧阶段，完整流程还包括加载、合成和保存。

```text
writer: 660it [03:05, 3.57it/s]
DITTO_INFERENCE_OK
LOCAL_DITTO_MP4_VERIFIED
CHECKPOINT_REMOTE_VERIFIED
```

## 5. LivePortrait 的稀疏眨眼与眼周融合

Ditto 有两种直出眼部路线，都可以跳过 LivePortrait。模板模式可用 `DITTO_EYE_OPEN_FRAMES = 50` 设置约两秒的**睁眼帧数**，实测能眨眼，但闭眼动作偏生硬。原生方式交给模型预测眼部运动，短样本与约 31.73 秒输入音频的样本均未观察到明显眨眼。

为了让眨眼更自然，我在默认路线里引入了 LivePortrait。Ditto 先生成口型和头部动作，LivePortrait 再单独控制什么时候眨眼、眼睛闭合到什么程度。

在 Notebook 的 Cell 1 顶部配置眨眼路线，睁眼帧数只对模板模式生效。

```python
# Notebook Cell 1：用户只需选择路线，内部参数自动联动。
BLINK_MODE = 'liveportrait'  # ditto_template / ditto_native
DITTO_EYE_OPEN_FRAMES = 50   # 仅 template 生效
```

首先在视频时间轴上排出眨眼窗口。默认第一次在约 **3 秒**，后续平均间隔 **4.5 秒**，带 ±0.6 秒的扰动，固定种子让同一配置可以复现选帧。每个眨眼窗口在中心前后各 **0.18 秒**，用余弦曲线让眼睛逐渐闭合再睁开，并跳过强度低于 `0.04` 的帧。一次原型记录选中了 **42 / 660 帧**，约占 6.36%。这是实际选帧比例，视频解码和最终编码仍需覆盖整段。

选帧逻辑按 `i / fps` 得到当前帧的时间。若同一帧被多个窗口选中，保留该帧的最大闭眼强度。

```python
for i in candidate_frames:
    dt = abs(i / fps - center)
    if dt < half_window:
        strength = 0.5 + 0.5 * math.cos(
            math.pi * dt / half_window
        )
        if strength >= 0.04:
            selected[i] = max(selected.get(i, 0), strength)
```

CPU 对选中帧进行人脸检测和裁剪，记录关键点与仿射变换。LivePortrait 在 GPU 上使用同一份人脸特征重建两次，第二次才将眼部比例按强度向目标值 `0.035` 插值。两次结果相减得到候选像素变化。相减前转成 `int16`，这样可以保留负差值。

```python
I = lp.prepare_source(crop)
kp = lp.transform_keypoint(lp.get_kp_info(I))
feat = lp.extract_feature_3d(I)
ratio = lp.calc_combined_eye_ratio(
    np.array([[desired]], np.float32), lmk
)
delta_kp = lp.retarget_eye(kp, ratio)
before = lp.parse_output(lp.warp_decode(feat, kp, kp)["out"])[0]
after = lp.parse_output(lp.warp_decode(feat, kp, kp + delta_kp)["out"])[0]
diff = after.astype(np.int16) - before.astype(np.int16)
```

候选差值还需要限制在眼周。OpenCV 把裁剪坐标里的差值映射回视频帧，再用由眼周关键点构建的椭圆遮罩控制融合范围。高斯羽化让边缘过渡更柔和，强度系数则压低轻微闭眼时的修正幅度。

```python
alpha = cv2.GaussianBlur(mask, (0, 0), sigmaX=sigma)
alpha = alpha.astype(np.float32) / 255
warped = cv2.warpAffine(diff.astype(np.float32), M, (w, h))
rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
out = cv2.cvtColor(
    np.clip(rgb + warped * alpha[..., None] * min(1, strength / .35),
            0, 255).astype(np.uint8),
    cv2.COLOR_RGB2BGR,
)
assert np.array_equal(out[alpha == 0], bgr[alpha == 0])
```

系统在 H.264 编码前检查遮罩为零处的像素是否保持原值，以保护已生成的口型和背景。压缩后画面可能仍有轻微的像素变化，眼睑异常和局部闪动需要回看成片。

## 6. 隔离模型依赖并按阶段加载

Qwen3-TTS、Ditto 和 LivePortrait 对 Python、Torch、NumPy、Transformers 等依赖的要求各不相同。原型安装 Qwen 时曾记录 `diffusers` 与 `huggingface-hub` 的版本冲突。公开版改成独立 Worker，用音轨、视频和检查点文件交接，让每个模型可以在自己的运行环境里完成工作。

| 组件 | 运行策略 |
| --- | --- |
| Qwen3-TTS | 固定 `qwen-tts 0.1.1`、`transformers 4.57.3` 和 `accelerate 1.12.0`。优先复用兼容环境，否则使用继承原生 Torch 的隔离环境 |
| Ditto | 使用独立的 Python 3.10、PyTorch 2.5.1 + cu121、NumPy 1.26.4、MediaPipe 0.10.21 和 ONNX Runtime 1.20.1 |
| LivePortrait | 复用 Kaggle 原生 PyTorch，CPU ONNX Runtime 1.23.2 走独立依赖路径 |
| 最终融合与编码 | 使用 CPU 上的 OpenCV、FFmpeg 和 ffprobe |

Ditto 的 ONNX Runtime 采用顺序执行，算子内线程数为 `2`、算子间线程数为 `1`。Worker 同时限制了 OpenCV、Torch 的线程和 Ditto 队列容量，避免生产帧与消费帧的速度不一致时积压内存。模型子进程退出后会释放其占用的资源。

Ditto Worker 创建 ONNX Runtime 会话时使用以下设置。这里的 `ort` 指 `onnxruntime`。

```python
opt = ort.SessionOptions()
opt.intra_op_num_threads = 2
opt.inter_op_num_threads = 1
opt.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
```

运行时只准备当前阶段用到的资源。已有音频跳过 Qwen，只从已有基础视频恢复眨眼时只准备 LivePortrait，CPU 融合和复用已提交片段都无需初始化模型。早期 LivePortrait 冷启动曾准备约 **1.60 GB** 的外部辅助资源，按阶段加载之后，独立眨眼阶段只需准备约 **22 MB** 的辅助检测权重。这里比较的是准备的权重字节数。

长任务会复用同一阶段已经安装的环境和模型文件缓存，模型推理子进程仍可能随单元或子段重新加载。资源通过固定的代码版本、模型版本及 SHA-256 校验来约束，辅助权重也按内容哈希复用。

## 7. 长任务的检查点与断点恢复

Notebook 按三个阶段推进。Cell 1 保存正式音轨与 Ditto 基础视频，Cell 2 保存眨眼计划、裁剪数据与眼部差值，Cell 3 将差值融合并编码。为支持断点恢复，第一次修复把检查点的保存粒度从整个阶段缩小到**每个阶段里的单个工作单元**。会话断开后，已提交的单元可以继续复用。

启用远端持久化时，一项任务使用一个 Kaggle 私有数据集。Version 1 先保存计划。后续每个版本存放本次新增的归档，以及完整的进度索引 `oas-progress.json`。例如，一个三单元的任务在 Stage 1 完成后，三个归档分别位于 Version 2、3、4。最新的 Version 4 只新增第三个归档，但它的索引记录了前两个归档所在的版本。因此恢复依赖对应的历史版本。

程序根据索引里的版本号、文件名、字节数和 SHA-256 读回归档，继续检查任务身份、构建版本和阶段文件。上传前先确认远端索引未被其他写入者更新，**写入后读回验证通过，才推进进度**。由于这两次核对之间仍有时间差，同一个私有数据集应由一个任务顺序写入。

首次在 Kaggle 实测逐段保存时，数据集的初始版本已创建成功，旧代码却因为私有属性校验失败而反复等待。修复版兼容顶层和嵌套元数据中的 `isPrivate` 或 `is_private` 布尔字段，必要时用只读查询核验私有状态，随后成功接管原任务，三个 Stage 1 检查点均读回确认。

这次修复后的 Stage 1 日志如下，已省去账号、路径及任务 ID。

```text
SCRIPT_CHARACTERS: 484 SEGMENTS: 3
V1_REMOTE_CONNECTED: [private dataset] VERSION: 1
V1_SEGMENT_COMMITTED: stage1 1 / 3
V1_SEGMENT_COMMITTED: stage1 2 / 3
V1_SEGMENT_COMMITTED: stage1 3 / 3
V1_STAGE_COMPLETE: stage1 SEGMENTS: 3
```

任务身份根据输入内容、生成设置、模型和 Runtime 指纹以及工作单元的顺序生成。修改素材、语速或眨眼路线后应使用新任务。恢复旧检查点时，使用创建该检查点的 Notebook，以匹配当时的 Runtime 和调度配置。

从新会话恢复 Cell 1 时，仍需要原素材和原参数来重建计划。Cell 2 和 Cell 3 可以从私有数据集的索引及历史版本取回前一阶段产物。没有配置远端保存时，需要同时保留本地索引和完整的 `versions/` 目录。单次运行的 `MAX_NEW_SEGMENTS` 与 `MAX_RUN_SECONDS` 在单元之间判断，时间预算属于软限制，当前单元的推理和上传会先完成。

任务身份和逐段提交的关键逻辑如下。两段都是参考稿里的伪代码，用来说明 Runtime 如何在恢复时核对任务、取回前一阶段产物并推进索引。

```python
identity = {
    "inputs": input_content_hashes,
    "config": generation_parameters,
    "revisions": model_and_runtime_revisions,
}
task_id = sha256(canonical_json(identity)).hexdigest()
```

```python
for i in range(done + 1, total_units + 1):
    journal.assert_current()
    previous = journal.fetch(previous_stage_records[i-1], local_path) if stage != 'stage1' else None
    archive = worker.run(unit_id, job=job, archive=previous)
    verify_archive_prefix(archive, unit_id, stage)
    journal.commit(stage, archive)  # 新版本写入、固定版本读回、隐私与 SHA256 验证
    worker.release(unit_id, archive)
```

<figure class="article-figure">
  <a href="/media/open-avatar-studio/checkpoint-recovery.png" aria-label="查看原图：长任务逐段保存、断点恢复与最终拼接流程">
    <img src="/media/open-avatar-studio/checkpoint-recovery.png" alt="文案或音频经分段规划写入全局索引，依次进入 Qwen 与 Ditto、LivePortrait、CPU 融合三个阶段，各阶段逐单元保存并读回。虚线表示新会话从最新索引及历史版本恢复对应阶段。全部完成后统一音视频时间轴，输出最终 MP4 与索引报告。" width="1728" height="910" />
  </a>
  <figcaption>长任务逐段保存、断点恢复与最终拼接流程</figcaption>
</figure>

## 8. 成片拼接与媒体校验

最终导出逐个取回已完成的工作单元，核对尺寸，将画面统一为 **25 fps 的 H.264**。每个单元以正式 PCM 样本数计算 `ceil(samples / 960)` 帧，尾部只补齐到帧边界所需的静音，最多不足 40 毫秒。只有一个兼容视频片段且满足条件时，可以直接复制视频轨，省去一次编码。

音频按原顺序写入同一条 PCM 流，再统一编码为 **AAC**。如果逐段编码 AAC 再拼，编码延迟可能在多段接缝处累积，造成音画对齐偏移。导出后核对帧数、分辨率、音轨数量和音视频时长，并完整解码验证。最终拼接失败时，可以用已保存的片段重拼。

## 9. 手势实验与全帧生成的取舍

早期试过为手腕和手臂设置运动轨迹，再用 Wan 生成候选画面。轨迹能规定抬手方向和终点，但实际画面仍出现手指形态、袖口衔接和手臂遮挡的问题。全帧替换还曾带来背景闪烁和已有口型丢失，局部融合也没能消除手腕与原袖口接合处的变形。因此最终采用的方案保留原图的身体姿态，把有限的算力用在口型和眨眼上。

另一轮 OmniAvatar 1.3B 实验中，一个 50 步片段采样约 **43 分 37 秒**，后续 Kaggle 会话中断，整项任务没有跑完。这次记录说明了当时环境下的迭代成本，分辨率、硬件和实现变化都会影响耗时。对可反复制作的口播，我最终采用 Ditto 基础驱动和 LivePortrait 局部增强。

## 10. 实测结果与验证范围

| 记录 | 实际结果 | 验证范围 |
| --- | --- | --- |
| 研究原型 | 生成 26.40 秒语音的 Qwen Worker 约耗时 111.8 秒，Ditto 写帧日志约 3 分 05 秒 | Qwen 耗时包含加载和生成。两项均为阶段日志 |
| 逐段保存方案的 Kaggle 实测 | 484 字符文案分为三个工作单元，语音共 89.44 秒。Stage 1 逐段读回数据集的第 2–4 版 | 后续两阶段和成片由测试者确认。89.44 秒是语音合计 |
| 连续性改进的试片 | 测试者反馈声音衔接、开头稳定性和人物姿态可用，同时觉得语速偏快 | 来自试听和观看反馈 |
| 正式发行版的本地验收 | 94 项运行时单测、5 项 Notebook 定义和媒体集成测试通过 | 模拟语音经 0.9 倍变速、裁帧和真实 FFmpeg 拼接后，得到 112 帧、25 fps，音视频均为 4.48 秒 |

正式版的测试覆盖了保音高变速、默认倍率下的音频处理、分片对齐和最终拼接。

在 Kaggle 的免费 GPU 上，我多次跑通了从口播文案到成片的完整流程。生成约 **1 分钟**的视频，实测耗时约 **20 分钟**。

## 11. 认识 Kaggle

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

### Notebook、Datasets 和 Models

完成注册和验证后，如何在 Kaggle 上运行 AI 模型呢？我们主要会用到 Notebook、Datasets 和 Models 这三部分。

结合这次数字人视频制作，可以把它们理解为：**执行任务的工作台、保存素材的文件夹，以及存放模型的仓库。**

| 名称 | 可以理解为 | 本次用来做什么 |
|---|---|---|
| Notebook | 执行任务的工作台 | 安装环境、读取素材、运行模型、生成视频 |
| Datasets | 保存文件的文件夹 | 存放人物照片、配音和文案，也可以保存模型文件与任务进度 |
| Models | 存放模型的仓库 | 存放和引用模型及其配套文件 |

在 Kaggle 上执行任务，需要先创建一个 Notebook，再通过运行其中的 Python 代码完成具体操作。Notebook 里有代码执行区，也可以设置运行设备、挂载数据集和模型。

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

## 12. 实战教程：在 Kaggle 运行完整系统

### 第一步｜准备并上传口播素材

先准备一张 JPG 或 PNG 格式的**人物照片**，宽和高都必须在 256–4096 像素范围内。项目测试发现，用五官清晰、嘴巴自然闭合、脸部遮挡较少的正面照，生成效果更好。

接下来，从下面两种口播方式中选一种，准备相应的素材。

- **使用已有口播音频。** 音频至少 1 秒，可以用 WAV 格式。
- **根据口播文案生成语音。** 将数字人要说的**口播文案**保存为 TXT 文件，再准备一段 1–30 秒的**参考录音**，供模型参考音色。如果有与参考录音逐字对应的转写，也可以另存为 TXT 文件一并上传。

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

## 13. 写在最后

整个制作过程都是免费的，成片效果和耗时都符合预期。这套流程在效果和成本之间找到了平衡。

如果你也想做数字人视频，不妨跟着教程试一试。遇到问题，或有其他想用 AI 解决的事，欢迎到「AI煮代码汤」公众号的原文下留言。也欢迎分享你用得顺手的 AI 工具和工作流程。[前往公众号原文留言](https://mp.weixin.qq.com/s/ZmhCcXVwxmMcBhttwTDRqw)

关注 AI煮代码汤，一起探索 AI 的更多实际用法。
