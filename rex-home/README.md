# 动漫共和国 Rex 首页包

配合仓库根目录的动漫共和国模块（`dmghg.rex` 订阅，当前 v2.2.12）使用。在 Rex 里走「导入首页列表」选 `.rex` 文件即可，导入会新增一套首页、不影响现有首页；数据走线上模块自动更新。

## 文件

| 文件 | 说明 |
|---|---|
| `landscape/` | 横版角标首页包源码（zip 打包为 .rex 即导入包）：16:9 横版图，右上角集数数字（金色）、右下角 ★评分（白色）、左上 NEW，副标题「年份 · 更新时间 · 类型」 |
| `poster/` | 竖版角标首页包源码（官方海报横滑口径）：2:3 竖版海报，右上角集数数字（金色）、右下角评分分数（白色，不带星号）、左上 NEW，副标题「年份 · 更新时间」 |
| `landscape/rex-html/dmghg-badge.html` | 横版角标模板（自研，按 makka11 定高结构） |
| `poster/rex-html/dmghg-poster.html` | 竖版海报角标模板（自研，按官方海报横滑结构） |
| `makkapakka/` | MakkaPakka 分享首页（33 行）+ 我们的角标：带集数/评分数据的 6 行换角标模板（集数右上金色、评分右下白色、副标题「年份 · 类型」），其余行原样；韩剧/日剧两行加了 airing=on 参数以透传集数。需已装他的平台剧场等模块。注：国产动漫/国产综艺两行集数暂不出数（他的模块投影丢弃了 episodeText，评分正常） |
| `dmghg-home-landscape.rex` / `dmghg-home-poster.rex` / `dmghg-home-makkapakka.rex` | 三个可直接导入的首页包（与源码目录对应） |

打包：进对应目录把四个文件（rex-manifest.json、rex-home.json、rex-layout.json、rex-html/）压成 zip 并改后缀为 .rex。

## 角标数据口径

模块条目（播出角标开启时）：`durationText`=「更新至N集/全N集」、`genreTitle`=「排期,★评分,原类型...」、`description` 首行集数+「首播：」行+排期行。模板解析优先级：集数 durationText → 简介首行 → 类型 tag；评分 ★tag → rating 字段；更新时间取排期 tag；年份取首播行/releaseDate。封面用 TMDB 主海报/主横版图（与 Rex 官方 rex-tmdb.js 同口径）。

## 模块要点（v2.2.12）

- 8 频道（国漫/日漫/剧场/美漫/特摄/少儿/动态漫/猜你想看）+ 搜索 + 播放资源，按最新更新时间新→旧（透传上游原生序）
- 播出角标默认开：副标题「集数 · 更新时间 · 评分」；关闭时副标题只留集数排期原文
- TMDB 绑定只走一次 search 请求，冷启动 24 条一波并行，缓存后零请求
- 全部线路 app 软件解码（HEVC-in-TS）；详情分集倒序、默认最新集
