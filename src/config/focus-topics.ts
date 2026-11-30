// Curated guides use existing substantive articles, never empty keyword landing pages.
export const focusTopics = [
  {
    slug: 'workbuddy', name: 'WorkBuddy 使用教程',
    title: 'WorkBuddy 教程：微信小程序开发与上线',
    description: '用 WorkBuddy 开发微信小程序，再完成真机测试、体验版与审核发布。',
    introduction: '开发篇从小程序需求出发，负责跑通模拟器；上线篇接着处理真机、体验权限与发布。',
    steps: [
      { id: 'workbuddy-mini-program-development', goal: '拆解需求、建立工作空间，导入微信开发者工具。' },
      { id: 'workbuddy-mini-program-launch', goal: '检查真机、体验版、上传和审核发布流程。' },
    ],
  },
  {
    slug: 'ai-avatar', name: 'AI 数字人与配音',
    title: 'AI 数字人口播教程：照片、声音克隆与视频制作',
    description: '从照片口播和本地配音入手，再用 Kaggle 免费 GPU 运行开源模型，搭建可断点续跑的数字人视频流程。',
    introduction: '想做第一条口播视频，先看照片数字人实战；需要持续换稿配音，再看本地声音克隆。先验证短样本的音色、读音与画面，再投入完整视频。',
    steps: [
      { id: 'ai-talking-avatar', goal: '用一张照片和短音频检查人物、声音与口型。' },
      { id: 'local-voice-cloning', goal: '按实测机器配置运行 Qwen3-TTS 与 ZipVoice。' },
      { id: 'open-avatar-studio', goal: '从 Kaggle 注册与 GPU 配置开始，生成数字人口播视频，保存进度并在中断后续跑。' },
    ],
  },
];
