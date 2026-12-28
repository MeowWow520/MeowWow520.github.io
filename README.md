<div align="center">
  <img src="./public/img/avatar.webp" width="112" height="112" alt="MeowWow520 的头像" />

  <h1>MeowWow520’s blog · 一休尼</h1>

  <p>🌸 Yuri Anime　💻 Coding　🎵 Music</p>

  <p>
    <a href="https://meowwow520.moe/">首页</a> ·
    <a href="https://meowwow520.moe/archives/">文章归档</a> ·
    <a href="https://meowwow520.moe/music/">歌单</a> ·
    <a href="https://meowwow520.moe/about/">关于我</a> ·
    <a href="https://meowwow520.moe/rss.xml">RSS</a>
  </p>
</div>

我有两种写作状态。一种是为了动画里的两秒钟反复按暂停，另一种是终于把程序跑起来，赶紧记下自己刚才做了什么。

这里存放着这两种状态下写出的文章，还有让它们出现在 [meowwow520.moe](https://meowwow520.moe/) 上的代码。

## 从哪里开始逛？

- 🌸 **想看动画杂谈**　从[上伊那牡丹](https://meowwow520.moe/post/anime-botan-kamiina/)开始。这篇也有[英文版](https://meowwow520.moe/post/anime-botan-kamiina/en/)。
- 💻 **想动手折腾**　看看[Minecraft 整合包汉化教程](https://meowwow520.moe/post/skills-mcpackage-i18n/)，或者翻翻[全部文章](https://meowwow520.moe/archives/)。
- 🎧 **想听点音乐**　打开[歌单](https://meowwow520.moe/music/)，选一首喜欢的歌。全站背景音乐默认关闭。

## 这个博客怎么工作？

博客基于 [astro-koharu](https://github.com/cosZone/astro-koharu) 定制。Astro 将文章构建为静态页面，React 负责播放器、搜索面板等交互。Pagefind 在构建时生成搜索索引，图片和音乐等资源可由 Cloudflare R2 提供。

| 设计 | 在站点上的表现 |
| --- | --- |
| 界面语言与文章语言独立 | 可以用英文菜单读中文原文。原文列出已有译本，译文提供返回原文的入口。 |
| 同一篇文章只列一次 | 首页、归档、搜索和 RSS 以主版本为准，每个译本有独立链接。 |
| 侧栏随文章变化 | 有小标题时显示目录，没有目录时直接显示个人概览。 |
| 歌单按曲目配置 | 音频、封面和同步歌词可以独立维护。歌词缺失时仍可播放。 |

## 本地运行

在仓库根目录使用 [`.nvmrc`](./.nvmrc) 指定的 Node.js 版本和 `pnpm@10.28.2`。已安装 nvm 的环境可以直接运行下面的命令。

```sh
nvm install
nvm use
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://127.0.0.1:4321/)。如果端口被占用，请使用终端显示的地址。修改站点配置后，重启开发服务使配置生效。

| 命令 | 用途 |
| --- | --- |
| `pnpm check` | 检查 Astro 与 TypeScript 类型 |
| `pnpm test` | 运行自动化测试 |
| `pnpm lint` | 检查代码风格和格式 |
| `pnpm build` | 构建静态站点和搜索索引，输出到 `dist/` |
| `pnpm preview` | 在本地检查构建结果 |

## 仓库地图

| 位置 | 内容 |
| --- | --- |
| [文章](./src/content/blog/) | Markdown 正文及不同语言的版本 |
| [独立页面](./src/pages/) | 关于我、歌单、友链和归档等页面 |
| [站点配置](./config/site.yaml) | 站点资料、导航、语言和功能开关 |
| [界面文案](./src/i18n/translations/) · [内容翻译](./config/i18n-content.yaml) | 按钮和提示语，以及分类和系列名称 |
| [组件](./src/components/) · [样式](./src/styles/) | 页面布局、播放器和主题外观 |
| [内容处理](./src/lib/content/) | 文章版本、路由、排序和分类规则 |
| [静态文件](./public/) | 首页横幅、字体和站点图标 |

## 复用与许可

如果你想从零搭建自己的博客，推荐从 [astro-koharu 上游仓库](https://github.com/cosZone/astro-koharu) 开始。复用这份定制版时，请替换站点资料、媒体链接、统计配置与部署目标。公开页面和配置文件中只放允许任何人读取的内容，部署凭证请交给本地登录工具或部署平台管理。

- 站点代码沿用 [AGPL-3.0](./LICENSE)。感谢 [cosZone](https://github.com/cosZone) 和 astro-koharu 的贡献者，以及带来设计灵感的 [Shoka](https://github.com/amehime/hexo-theme-shoka)。
- 除另有说明外，原创文章正文采用 [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/)。
- 图片、音乐、歌词、字体等第三方素材的权利归各自权利人所有。
