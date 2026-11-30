export const site = {
  name: 'AICookCode',
  title: 'AICookCode - AI 工具实测、独立建站与可复现工作流',
  description: '记录 AI 工具的真实效果与失败过程、独立建站上线复盘，以及普通用户可以按步骤复现的工作流。用实际样本和验收方法，把想法变成可用结果。',
  url: 'https://aicookcode.com',
  author: 'AI 煮代码汤',
  authorUrl: '/about/',
  // Public repository for authorship and organization metadata.
  githubUrl: 'https://github.com/aicookcode/aicookcode',
  contact: {
    email: 'hello@aicookcode.com',
    xUrl: 'https://x.com/aicookcode',
    wechatUrl: '',
    wechatId: 'aicookcode',
    telegramUrl: 'https://t.me/aicookcode',
  },
};

export const navItems = [
  { label: '首页', href: '/' },
  { label: '文章', href: '/articles/' },
  { label: '专题', href: '/topics/' },
  { label: '开源项目', href: '/projects/' },
  { label: '关于', href: '/about/' },
] as const;

export const featureModules = [
  {
    title: '技术博客',
    description: 'AI 应用、GitHub 实践与开发方法的持续记录。',
    href: '/articles/',
    icon: 'book',
    status: 'live',
  },
  {
    title: '开源项目',
    description: '分享本站开发与维护的开源项目及实战教程。',
    href: '/projects/',
    icon: 'project',
    status: 'live',
  },
] as const;

export const categories = [
  { name: 'AI 应用', slug: 'ai', description: '从一个想法，到一个可用的 AI 应用。', color: 'green', icon: 'sparkles' },
  { name: 'GitHub 实践', slug: 'github', description: '版本管理、开源协作与自动化工作流。', color: 'violet', icon: 'git' },
  { name: '建站笔记', slug: 'web', description: '用轻量的技术栈，搭建自己的互联网空间。', color: 'orange', icon: 'globe' },
  { name: '开发工具', slug: 'tools', description: '让日常开发更顺手的工具与方法。', color: 'blue', icon: 'terminal' },
] as const;

export const categorySlug = (name: string) => categories.find((item) => item.name === name)?.slug ?? 'all';
