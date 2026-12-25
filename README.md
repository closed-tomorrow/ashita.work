# ashita.work

明日休業（Closed Tomorrow）的网站：<https://ashita.work>

下班，到家。中间那段路上，一个人能走出很多种人生。

## 改

没有依赖，也没有构建步骤。

- `public/index.html`：文字和样式，中英文成对
- `public/walk.js`：画面。`LIFE` 是每一段的颜色，`WHO` 是每一个人，`DRAW` 是每一个世界，`FRAG` 是纸和洇开的颜色
- `public/music.js` 和 `public/music/` 放着《绕到灯亮》。点「听着走」才加载音乐，切到后台暂停，打开作品后需要手动再开。
- `public/share.jpg`：分享到社交平台时的预览图

七岁那一段楼上有人招手的窗，和最后自己点亮的窗，是同一扇，别拆开。

音乐也记得这扇窗。七岁的招呼停在 E，灯亮时才回到 D。路上的钟琴随乐谱演奏，翻到歌手和孩子时只改变配器的轻重。`walk.js` 把画面位置和脚步交给 `music.js`，从音乐取回歌手的节拍。往回翻，曲子照常向前弹。

换录音时，`piano`、`steps`、`sky` 要同起同止，每层 88 BPM、128 拍，第一拍距文件开头 80 毫秒。`lamp` 单独放灯亮时的 8 拍，主曲退下后才响。四个文件都用 MP3。

本地看：

```sh
python3 -m http.server --directory public --bind 127.0.0.1 8000
```

改了文字以后重新裁一次字体，否则新出现的字会掉回系统字体：

```sh
uv run --with fonttools --with brotli python tools/cut-font.py ZhuqueFangsong-Regular.ttf
```

## 发布

```sh
npx wrangler deploy
```

站点是 Cloudflare Workers 上的静态文件，`wrangler.jsonc` 把它挂在 `ashita.work`。

## 字体

[朱雀仿宋](https://github.com/TrionesType/zhuque)，SIL Open Font License 1.1，见 `public/book-license.txt`。
