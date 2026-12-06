# 动漫共和国 Rex 首页包

配合仓库根目录的动漫共和国模块（`dmghg.rex` 订阅，当前 v2.2.13）使用。在 Rex 里走「导入首页列表」选 `.rex` 文件即可，导入会新增一套首页、不影响现有首页；数据走线上模块自动更新。

## 文件

| 文件 | 说明 |
|---|---|
| `landscape/` | 横版角标首页包源码（zip 打包为 .rex 即导入包）：16:9 横版图，右上角集数（白字，如 14/18集）、右下角 TMDB 图标+评分分数（白色、无星号）、左上 NEW，副标题「年份 · 更新时间 · 类型」 |
| `poster/` | 竖版角标首页包源码（官方海报横滑口径）：2:3 竖版海报，右上角集数（白字，如 14/18集）、右下角 TMDB 图标+评分分数（白色、无星号）、左上 NEW，副标题「年份 · 更新时间」 |
| `landscape/rex-html/dmghg-badge.html` | 横版角标模板（自研，按 makka11 定高结构） |
| `poster/rex-html/dmghg-poster.html` | 竖版海报角标模板（自研，按官方海报横滑结构） |
| `makkapakka/` | MakkaPakka 分享首页（33 行）+ 我们的角标：12 行剧集榜换角标模板（国产/欧美/韩/日/英国/西语/台剧/横屏短剧/国漫热度/国产动漫/美漫/国产综艺），副标题「年份 · 类型」；TOP10 排名、巴哈姆特星级、纪录片热评、stack 多卡行保持原模板。平台剧场行改指补丁模块 `rex.platform.patched`（仓库根目录 `platform-patched.rex` 订阅，加密文件 `rex.platform-patched.js`）：豆瓣行补 TMDB 总集数/评分/当前集数，欧美/英国/西语/台剧/美漫行改走补丁派生频道（按 TMDB 原产地从豆瓣池过滤），看点行集数已恢复，横屏短剧行开播出角标。原模块（makkapakka_hub_list_2.0）不受影响、可并存 |
| `dmghg-home-landscape.rex` / `dmghg-home-poster.rex` / `dmghg-home-makkapakka.rex` | 三个可直接导入的首页包（与源码目录对应） |

打包：进对应目录把四个文件（rex-manifest.json、rex-home.json、rex-layout.json、rex-html/）压成 zip 并改后缀为 .rex。

## 角标数据口径（三套一致）

- 集数（右上、白字）：连载「{当前}/{总}集」（如 14/18集）；全部更新完「全{总}集」；未播/当前集数未知但有总集数「共{总}集」；总集数 >100 时不带「集」字（如 77/170、全170、共170）；总集数未知时连载「{当前}集」、完结「全{当前}集」（当前 >100 同样省「集」）；SxxEyy 原样；无集数隐藏。
- 评分（右下）：TMDB 官方小图标（blue_square_2 官方 SVG 内联，零网络请求）+ 白色分数（如图标+8.3），不带星号；无评分隐藏。
- 其余：左上 NEW（首播 0–2 天）、背景 #2A2835、点击逻辑不变。

模块条目（播出角标开启时）：`durationText`=「更新至N集/全N集/共N集（未播）」、`genreTitle`=「排期,★评分,原类型...,总N集」（总集数 tag 在末尾，动漫共和国模块 v2.2.13 与平台剧场补丁版同通道）、`description` 首行集数+「首播：」行+排期行。模板解析优先级：当前集数 durationText → 简介首行 → 类型 tag（Makka 版标题后缀优先）；总集数 genreTitle「总N集」tag → 完结/「共N集」形态 → 宿主透传字段（totalEpisodes 等）；评分 ★tag → 分数 tag → rating 字段；更新时间取排期 tag；年份取首播行/releaseDate。封面用 TMDB 主海报/主横版图（与 Rex 官方 rex-tmdb.js 同口径）。

## 平台剧场补丁版（rex.platform.patched v2.2.4）

基于 MakkaPakka 平台剧场 2.2.3 明文的 fork（入口标题不变、与原模块功能等价，仅数据补全；明文 `platform-patched.js` 另行保管）：

- 豆瓣热榜（airing 开）：按 tmdbId 批量 TMDB detail 补总集数（number_of_episodes，缺失时 seasons 求和、季 0 不计）、完结状态、评分回填（条目评分缺失/0 时用 TMDB vote_average，再缺用豆瓣评分）、当前集数回退（episodeText 缺失时按 last_episode_to_air 的季/集累计集号）；未播显示「共N集」。缓存 tmdbinfo:{id}（有数 30 天/无数 7 天），同批并行、热启动零增量。
- 派生频道（豆瓣数据无地区字段，按 TMDB origin_country/original_language 从豆瓣池过滤）：tv_british 英国、tv_spanish 西语、tv_taiwan 台湾、tv_us_animation 欧美动画；扫描上限 144 条/次、凑满一页即停，缓存命中后近零成本。
- 爱优腾芒哔看点：恢复 episodeText 并同补总集数/评分回填/集号回退。
- 各平台剧场：新增 airing 参数（默认关=原裸条目），开时补集数/总集数/评分。
- 骨朵热榜保持裸条目（无当前集数来源）。

## 模块要点（v2.2.13）

- 8 频道（国漫/日漫/剧场/美漫/特摄/少儿/动态漫/猜你想看）+ 搜索 + 播放资源，按最新更新时间新→旧（透传上游原生序）
- 播出角标默认开：副标题「集数 · 更新时间 · 评分」；关闭时副标题只留集数排期原文
- TMDB 绑定：search 胜者确定后补一次 detail（tv/{id}）取总集数（number_of_episodes，缺失时 seasons 集数求和、季 0 不计）与完结状态（status Ended/Canceled 或当前集数≥总集数，与 continu 完结判定取或）；总集数以「总N集」tag 追加在 genreTitle 末尾。缓存 v4（含总集数/完结字段），热启动零增量请求；detail 失败回退旧绑定总集数、不丢绑定
- 全部线路 app 软件解码（HEVC-in-TS）；详情分集倒序、默认最新集
