# 自定义歌单和同步歌词

## 博客 R2 目录

存储桶为 `meowwow520-github-io`，公开地址为 `https://r2.meowwow520.moe/`。从桶根目录开始按用途分类。

| 目录 | 用途 |
| --- | --- |
| `posts/<文章标识>/` | 文章封面和插图。新文章使用 frontmatter 的 `link`，译文共用原文目录 |
| `albums/yuri/` | 相册，保留原始文件名和署名 |
| `site/avatars/current.webp` | 当前博主头像，独立于 Friends 页和首页封面 |
| `site/avatars/history/` | 博主的历史头像，沿用旧桶 `assets/handers/` 中的文件名 |
| `site/friends/` | Friends 页的友链图片，与博主头像分开管理 |
| `site/headers/` | 页头图片 |
| `music/<曲目标识>/` | 每首歌单独成组，使用 `audio.mp3`、`cover.jpg` 和 `lyrics.lrc` 或 `lyrics.ttml` |

新增目录用小写英文、数字和短横线。文件扩展名应与实际格式一致。上传后先检查公开地址，再更新引用。歌词跨域读取需要允许博客域名和本地预览来源。

## 添加曲目

在 [歌单页](../../src/pages/music.md) 的 `{% media audio %}` 和 `{% endmedia %}` 之间追加一组曲目。也可以在文章或写作室里插入完整的音频块。

```yaml
- title: 我的录音
  list:
    - name: 清晨
      artist: 示例作者
      url: https://media.example.com/audio/morning.mp3
      cover: https://media.example.com/art/morning.webp
      lrc: https://media.example.com/lyrics/morning.lrc
    - name: 傍晚
      url: /audio/evening.mp3
      lrc: |
        [00:00.00]片头
        [00:05.50]第一段
    - https://media.example.com/audio/night.mp3
```

只需提供可公开播放的音频地址。省略曲名时会显示文件名。封面和歌词均可省略，歌词读取失败时仍可播放音频。LRC 使用 UTF-8 编码，支持一行多个时间戳和毫秒偏移量，例如 `[offset:+250]` 将歌词提前 250 毫秒。

全站播放器使用 [站点配置](../../config/site.yaml) 的 `bgm.audio`。把上面的列表整体缩进四个空格，追加到该位置即可。歌单页和全站播放器分别配置，`bgm.enabled: false` 只关闭全站播放器。修改站点配置后，重启预览或重新构建。

## 逐词歌词

歌单页、文章里的播放器和全站播放器共用 `lrc` 字段。可以填写站内路径、公开直链或 YAML 多行文本。播放器根据文件内容识别格式，不要求网址带扩展名。

- **增强型 LRC** 用尖括号标记每个词的开始时间，行末可加一个空时间戳指定末词的结束时间。也支持在词之间使用方括号的 ESLyric 写法。
- **TTML** 用 `p` 标记歌词行，用 `span` 标记词，支持绝对时间 `begin`、`end` 和时长 `dur`。可以在行内写 `ttm:role="x-translation"`，也可以用元数据中的 `translation` 和 `text for` 关联歌词行的 `itunes:key`。当前只显示主唱和译文。
- **明文 YRC 和 QRC** 支持以 `[开始毫秒,时长毫秒]` 开头的歌词行。请先将加密或封装的文件导出为明文。

例如，下面两条曲目分别使用 TTML 文件和内嵌的增强型 LRC。英文单词之间的空格要写在时间戳前或后。同一时间戳的译文另起一行，显示在原文下方。

```yaml
- name: 站台
  url: /audio/platform.mp3
  lrc: /audio/platform.ttml
- name: 清晨
  url: /audio/morning.mp3
  lrc: |
    [00:01.00]<00:01.00>Morning <00:02.00>light<00:03.50>
    [00:01.00]晨光
    [00:04.00]<00:04.00>第一<00:04.80>班车<00:06.00>
```

逐词时间缺少结束标记时，播放器使用下一个词或下一句的开始时间。普通 LRC 只整句高亮。启用“减少动态效果”后，逐词高亮会直接切换，关闭扫光、上浮与滚动过渡。

## 使用 Cloudflare R2

1. 给自己有权公开的文件配置[公开访问地址](https://developers.cloudflare.com/r2/buckets/public-buckets/)。填写文件直链，避免使用临时签名地址。所有地址和内嵌歌词都会出现在网页中，请勿填写密钥。
2. 如果歌词和博客域名不同，在 R2 的 [CORS 设置](https://developers.cloudflare.com/r2/buckets/cors/) 中允许博客来源使用 `GET`。若要本地测试，也加入实际预览来源，例如 `http://127.0.0.1:4321`。
3. 在浏览器检查文件是否能正常播放、显示封面和读取歌词。直链由浏览器直接加载，只有网易云和 QQ 音乐链接需要 Meting 服务。两种来源可以放在同一份列表中。
