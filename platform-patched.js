/**
 * 玛卡巴卡云端剧场 Forward Widget
 * 聚合骨朵、豆瓣、精选剧场、热门番剧、芒果TV、FlixPatrol 与动画疯榜单
 */

WidgetMetadata = {
  id: "rex.platform.patched",
  title: "平台剧场（角标补丁版）",
  description: "骨朵、平台剧场、流媒体 TOP 10、爱优腾芒哔看点与动画疯人气榜（角标补丁版：补 TMDB 总集数/评分/当前集数，含英/西语/台/欧美动画派生频道）",
  author: "𝙈𝙖𝙠𝙠𝙖𝙋𝙖𝙠𝙠𝙖",
  site: "https://t.me/MakkaPakkaOvO",
  version: "2.2.4",
  requiredVersion: "0.0.1",

  modules: [
    {
      title: "豆瓣熱榜",
      description: "豆瓣實時熱門影劇綜",
      functionName: "loadDouban",
      type: "video",
      cacheDuration: 43200,
      params: [
        {
          name: "channel",
          title: "榜單分類",
          type: "enumeration",
          value: "tv",
          enumOptions: [
            { title: "全部劇集", value: "tv" },
            { title: "大陸劇集", value: "tv_domestic" },
            { title: "歐美劇集", value: "tv_american" },
            { title: "日本劇集", value: "tv_japanese" },
            { title: "南韓劇集", value: "tv_korean" },
            { title: "動漫番劇", value: "tv_animation" },
            { title: "紀錄片", value: "tv_documentary" },
            { title: "大陸綜藝", value: "show_domestic" },
            { title: "國外綜藝", value: "show_foreign" },
            { title: "英國劇集（補丁派生）", value: "tv_british" },
            { title: "西語劇集（補丁派生）", value: "tv_spanish" },
            { title: "台灣劇集（補丁派生）", value: "tv_taiwan" },
            { title: "歐美動畫（補丁派生）", value: "tv_us_animation" }
          ]
        },
        {
          name: "sort_type",
          title: "排序方式",
          type: "enumeration",
          value: "default",
          enumOptions: [
            { title: "默認原序", value: "default" },
            { title: "最近更新", value: "updated" },
            { title: "最近發佈", value: "recent" },
            { title: "熱度最高", value: "heat" },
            { title: "流行趨勢", value: "trending" },
            { title: "高分優先", value: "rating" }
          ]
        },
        {
          name: "page",
          title: "頁碼",
          type: "page",
          startPage: 1
        },
        { name: "language", title: "語言", type: "language", value: "zh-CN" },
        { name: "airing", title: "播出角標", type: "enumeration", value: "off",
          enumOptions: [{ title: "關閉（原榜單）", value: "off" }, { title: "顯示更新集數", value: "on" }] }
      ]
    },
    {
      title: "豆瓣熱榜-熱評",
      description: "豆瓣實時熱門，简介替换为该条目的豆瓣热评",
      functionName: "loadDoubanComments",
      type: "video",
      cacheDuration: 43200,
      params: [
        {
          name: "channel",
          title: "榜單分類",
          type: "enumeration",
          value: "tv",
          enumOptions: [
            { title: "全部劇集", value: "tv" },
            { title: "大陸劇集", value: "tv_domestic" },
            { title: "歐美劇集", value: "tv_american" },
            { title: "日本劇集", value: "tv_japanese" },
            { title: "南韓劇集", value: "tv_korean" },
            { title: "動漫番劇", value: "tv_animation" },
            { title: "紀錄片", value: "tv_documentary" },
            { title: "大陸綜藝", value: "show_domestic" },
            { title: "國外綜藝", value: "show_foreign" }
          ]
        },
        {
          name: "sort_type",
          title: "排序方式",
          type: "enumeration",
          value: "default",
          enumOptions: [
            { title: "默認原序", value: "default" },
            { title: "最近更新", value: "updated" },
            { title: "最近發佈", value: "recent" },
            { title: "熱度最高", value: "heat" },
            { title: "流行趨勢", value: "trending" },
            { title: "高分優先", value: "rating" }
          ]
        },
        {
          name: "page",
          title: "頁碼",
          type: "page",
          startPage: 1
        },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "各平臺劇場",
      description: "網路平臺劇場榜單",
      functionName: "loadTheater",
      type: "video",
      cacheDuration: 43200,
      params: [
        {
          name: "brand",
          title: "劇場品牌",
          type: "enumeration",
          value: "迷霧劇場",
          enumOptions: [
            { title: "迷霧劇場", value: "迷雾剧场" },
            { title: "白夜劇場", value: "白夜剧场" },
            { title: " X 劇場", value: "X剧场" },
            { title: "瑪卡的片單", value: "玛卡巴卡的悬疑剧" },
            { title: "橫屏短劇", value: "横屏短剧" },
            { title: "生花劇場", value: "生花剧场" },
            { title: "大家劇場", value: "大家剧场" },
            { title: "小逗劇場", value: "小逗剧场" },
            { title: "十分劇場", value: "十分剧场" },
            { title: "板凳單元", value: "板凳单元" },
            { title: "螢火單元", value: "萤火单元" },
            { title: "正午陽光", value: "正午阳光" },
            { title: "戀戀劇場", value: "恋恋剧场" },
            { title: "懸疑劇場", value: "悬疑剧场" },
            { title: "微塵劇場", value: "微尘剧场" }
          ]
        },
        {
          name: "status",
          title: "播出狀態",
          type: "enumeration",
          value: "all",
          enumOptions: [
            { title: "全部", value: "all" },
            { title: "已開播", value: "aired" },
            { title: "即將推出", value: "upcoming" }
          ]
        },
        {
          name: "sort_type",
          title: "排序方式",
          type: "enumeration",
          value: "default",
          enumOptions: [
            { title: "默認原序", value: "default" },
            { title: "最近更新", value: "updated" },
            { title: "最近發佈", value: "recent" },
            { title: "熱度最高", value: "heat" },
            { title: "流行趨勢", value: "trending" },
            { title: "高分優先", value: "rating" }
          ]
        },
        { name: "airing", title: "播出角標", type: "enumeration", value: "off",
          enumOptions: [{ title: "關閉（原榜單）", value: "off" }, { title: "顯示更新集數", value: "on" }] },
        {
          name: "page",
          title: "頁碼",
          type: "page",
          startPage: 1
        },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "熱門番劇",
      description: "Bangumi 實時熱榜",
      functionName: "loadBangumi",
      type: "video",
      cacheDuration: 43200,
      params: [
        {
          name: "genre",
          title: "番劇類型",
          type: "enumeration",
          value: "",
          enumOptions: [
            { title: "全部", value: "" },
            { title: "動作", value: "28" },
            { title: "冒險", value: "12" },
            { title: "動畫", value: "16" },
            { title: "喜劇", value: "35" },
            { title: "奇幻", value: "14" },
            { title: "劇情", value: "18" },
            { title: "科幻", value: "878" },
            { title: "懸疑", value: "9648" }
          ]
        },
        {
          name: "sort_type",
          title: "排序方式",
          type: "enumeration",
          value: "default",
          enumOptions: [
            { title: "默認原序", value: "default" },
            { title: "最近更新", value: "updated" },
            { title: "最近發佈", value: "recent" },
            { title: "熱度最高", value: "heat" },
            { title: "流行趨勢", value: "trending" },
            { title: "高分優先", value: "rating" }
          ]
        },
        {
          name: "page",
          title: "頁碼",
          type: "page",
          startPage: 1
        },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "芒果TV熱榜",
      description: "最新芒果TV熱播劇集與綜藝",
      functionName: "loadMangoTV",
      type: "video",
      cacheDuration: 43200,
      params: [
        {
          name: "sort_by",
          title: "類型",
          type: "enumeration",
          value: "tv",
          enumOptions: [
            { title: "全部劇集", value: "tv" },
            { title: "王牌綜藝", value: "show" }
          ]
        },
        {
          name: "sort_type",
          title: "排序方式",
          type: "enumeration",
          value: "default",
          enumOptions: [
            { title: "默認原序", value: "default" },
            { title: "最近更新", value: "updated" },
            { title: "最近發佈", value: "recent" },
            { title: "熱度最高", value: "heat" },
            { title: "流行趨勢", value: "trending" },
            { title: "高分優先", value: "rating" }
          ]
        },
        {
          name: "page",
          title: "頁碼",
          type: "page",
          startPage: 1
        },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "流媒體 TOP 10",
      description: "FlixPatrol 全球與主要地區榜單",
      functionName: "loadFlixPatrol",
      type: "video",
      cacheDuration: 3600,
      params: [
        {
          name: "country",
          title: "國家/地區",
          type: "enumeration",
          value: "united-states",
          enumOptions: [
            { title: "全球", value: "world" },
            { title: "美國", value: "united-states" },
            { title: "台灣", value: "taiwan" },
            { title: "香港", value: "hong-kong" },
            { title: "新加坡", value: "singapore" },
            { title: "韓國", value: "south-korea" },
            { title: "日本", value: "japan" }
          ]
        },
        {
          name: "platform",
          title: "流媒體平台",
          type: "enumeration",
          value: "netflix",
          enumOptions: [
            { title: "全部平台", value: "all" },
            { title: "Netflix", value: "netflix" },
            { title: "Disney+", value: "disney" },
            { title: "Apple TV", value: "apple-tv" },
            { title: "Amazon Prime", value: "amazon-prime" },
            { title: "HBO Max", value: "hbo-max" },
            { title: "Paramount+", value: "paramount-plus" },
            { title: "Hulu", value: "hulu" },
            { title: "Peacock", value: "peacock" }
          ]
        },
        {
          name: "chart",
          title: "榜單類型",
          type: "enumeration",
          value: "all",
          enumOptions: [
            { title: "電影 + 劇集", value: "all" },
            { title: "電影 TOP 10", value: "movies" },
            { title: "劇集 TOP 10", value: "tv" },
            { title: "綜合 TOP 10", value: "overall" },
            { title: "兒童電影", value: "kids_movies" },
            { title: "兒童劇集", value: "kids_tv" }
          ]
        },
        { name: "page", title: "頁碼", type: "page", startPage: 1 },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "流媒體 TOP 10（排名）",
      description: "FlixPatrol 真排名次，配合排名卡片使用",
      functionName: "loadFlixPatrolRanked",
      type: "video",
      cacheDuration: 3600,
      params: [
        {
          name: "country",
          title: "國家/地區",
          type: "enumeration",
          value: "united-states",
          enumOptions: [
            { title: "全球", value: "world" },
            { title: "美國", value: "united-states" },
            { title: "台灣", value: "taiwan" },
            { title: "香港", value: "hong-kong" },
            { title: "新加坡", value: "singapore" },
            { title: "韓國", value: "south-korea" },
            { title: "日本", value: "japan" }
          ]
        },
        {
          name: "platform",
          title: "流媒體平台",
          type: "enumeration",
          value: "netflix",
          enumOptions: [
            { title: "Netflix", value: "netflix" },
            { title: "Disney+", value: "disney" },
            { title: "Apple TV", value: "apple-tv" },
            { title: "Amazon Prime", value: "amazon-prime" },
            { title: "HBO Max", value: "hbo-max" },
            { title: "Paramount+", value: "paramount-plus" },
            { title: "Hulu", value: "hulu" },
            { title: "Peacock", value: "peacock" }
          ]
        },
        {
          name: "chart",
          title: "榜單類型",
          type: "enumeration",
          value: "tv",
          enumOptions: [
            { title: "劇集 TOP 10", value: "tv" },
            { title: "電影 TOP 10", value: "movies" }
          ]
        },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "爱优腾芒哔-看点",
      description: "爱奇艺/优酷/腾讯/芒果看点，动漫另含哔哩哔哩国创榜；带类型标签，可筛选排序",
      functionName: "loadQqTeaserMerged",
      type: "video",
      // 数据每天 11:30 更新；芒果现场抓取较慢，保持 12 小时缓存，需要时由用户手动清理。
      cacheDuration: 43200,
      params: [
        {
          name: "channel",
          title: "頻道",
          type: "enumeration",
          value: "tv",
          enumOptions: [
            { title: "電視劇", value: "tv" },
            { title: "電影", value: "movie" },
            { title: "動漫", value: "anime" },
            { title: "綜藝", value: "variety" }
          ]
        },
        {
          name: "tag",
          title: "類型標籤",
          type: "input",
          value: "all",
          placeholders: [
            { title: "全部標籤", value: "all" },
            { title: "古裝", value: "古裝" },
            { title: "懸疑", value: "懸疑" },
            { title: "愛情", value: "愛情" },
            { title: "喜劇", value: "喜劇" },
            { title: "都市", value: "都市" },
            { title: "家庭", value: "家庭" },
            { title: "動作", value: "動作" },
            { title: "科幻", value: "科幻" },
             { title: "動畫", value: "動畫" },
             { title: "哔哩哔哩国创", value: "哔哩哔哩国创" },
            { title: "遊戲節目", value: "遊戲節目" },
            { title: "真人秀", value: "真人秀" },
            { title: "紀錄", value: "紀錄" }
          ]
        },
        {
          name: "sort",
          title: "排序",
          type: "enumeration",
          value: "heat",
          enumOptions: [
            { title: "熱度優先", value: "heat" },
            { title: "最近更新", value: "updated" },
            { title: "最新上線", value: "new" },
            { title: "高分優先", value: "rating" }
          ]
        },
        { name: "page", title: "頁碼", type: "page", startPage: 1 },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "骨朵熱榜",
      description: "每日全網劇集、動漫、綜藝與電影榜單",
      functionName: "loadGuduo",
      type: "video",
      cacheDuration: 21600,
      params: [
        {
          name: "category",
          title: "榜單分類",
          type: "enumeration",
          value: "剧集",
          enumOptions: [
            { title: "陸劇", value: "剧集" },
            { title: "國漫", value: "动漫" },
            { title: "綜藝", value: "综艺" },
            { title: "電影", value: "电影" }
          ]
        },
        { name: "page", title: "頁碼", type: "page", startPage: 1 },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    },
    {
      title: "動畫瘋人氣榜",
      description: "GitHub 定時抓取的月人氣與年份榜",
      functionName: "loadAniGamer",
      type: "video",
      cacheDuration: 3600,
      params: [
        { name: "sort", title: "排序", type: "enumeration", value: "monthly", enumOptions: [{ title: "月人氣排行", value: "monthly" }, { title: "年份排序", value: "yearly" }] },
        { name: "filter", title: "篩選方式", type: "enumeration", value: "all", belongTo: { paramName: "sort", value: ["monthly"] }, enumOptions: [{ title: "全部", value: "all" }, { title: "屬性", value: "tags" }, { title: "類型", value: "categories" }, { title: "對象", value: "targets" }] },
        { name: "tag", title: "屬性", type: "enumeration", value: "動作", belongTo: { paramName: "filter", value: ["tags"] }, enumOptions: [{ title: "動作", value: "動作" }, { title: "冒險", value: "冒險" }, { title: "奇幻", value: "奇幻" }, { title: "異世界", value: "異世界" }, { title: "科幻", value: "科幻" }, { title: "校園", value: "校園" }, { title: "喜劇", value: "喜劇" }, { title: "戀愛", value: "戀愛" }, { title: "懸疑", value: "懸疑" }, { title: "運動", value: "運動" }, { title: "特攝", value: "特攝" }, { title: "BL", value: "BL" }, { title: "GL", value: "GL" }] },
        { name: "category", title: "類型", type: "enumeration", value: "電影", belongTo: { paramName: "filter", value: ["categories"] }, enumOptions: [{ title: "電影", value: "電影" }, { title: "OVA", value: "OVA" }, { title: "雙語", value: "雙語" }, { title: "泡麵番", value: "泡麵番" }, { title: "真人演出", value: "真人演出" }] },
        { name: "target", title: "對象", type: "enumeration", value: "闔家觀賞", belongTo: { paramName: "filter", value: ["targets"] }, enumOptions: [{ title: "闔家觀賞", value: "闔家觀賞" }, { title: "付費會員", value: "付費會員" }, { title: "年齡限制", value: "年齡限制" }] },
        { name: "page", title: "頁碼", type: "page", startPage: 1 },
        { name: "language", title: "語言", type: "language", value: "zh-CN" }
      ]
    }
  ]
};

// ============================================
// Handler Functions
// ============================================

const Utils = {
  emptyTips: [{ id: "empty", type: "text", title: "⚠️ 加载失败", description: "请检查网络连线" }],

  async fetch(filename) {
    const url = `https://raw.githubusercontent.com/MakkaPakka518/List/refs/heads/main/data/${filename}`;
    try {
      const resp = await Widget.http.get(url, { decodable: true });
      if (!resp?.data) return this.emptyTips;
      return typeof resp.data === "string" ? JSON.parse(resp.data) : resp.data;
    } catch (e) {
      console.error(`[Error] ${url}: ${e.message}`);
      return this.emptyTips;
    }
  },

  // 完全纯本地的同步排序逻辑，速度极快
  sortList(list, sortType) {
    if (!list || !Array.isArray(list) || list.length === 0) return list || [];
    if (!sortType || sortType === "default") return list;

    // 复制数组以防污染原数据
    return [...list].sort((a, b) => {
      switch (sortType) {
        case "updated":
          // 优先取爬虫抓好的 lastUpdateDate，如果没有则回退到 releaseDate (首播)
          const updateA = a.lastUpdateDate ? new Date(a.lastUpdateDate).getTime() : (a.releaseDate ? new Date(a.releaseDate).getTime() : 0);
          const updateB = b.lastUpdateDate ? new Date(b.lastUpdateDate).getTime() : (b.releaseDate ? new Date(b.releaseDate).getTime() : 0);
          return updateB - updateA;
        case "recent":
          const dateA = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
          const dateB = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
          return dateB - dateA;
        case "heat":
          const heatA = parseFloat(a.voteCount || a.vote_count) || 0;
          const heatB = parseFloat(b.voteCount || b.vote_count) || 0;
          return heatB - heatA;
        case "trending":
          const trendA = parseFloat(a.popularity) || 0;
          const trendB = parseFloat(b.popularity) || 0;
          return trendB - trendA;
        case "rating":
          const rateA = parseFloat(a.rating) || 0;
          const rateB = parseFloat(b.rating) || 0;
          return rateB - rateA;
        default:
          return 0;
      }
    });
  },

  paginate(list, pageNum, pageSize = 24) {
    if (!list || !Array.isArray(list)) return [];
    const p = parseInt(pageNum) || 1;
    const start = (p - 1) * pageSize;
    return list.slice(start, start + pageSize);
  },

  toVideoItem(item) {
    if (!item || item.type === "text") return item;
    const id = Number(item.tmdbId || item.id);
    if (!Number.isFinite(id) || id <= 0) return null;
    const mediaType = item.mediaType || "tv";
    if (!["movie", "tv"].includes(mediaType)) return null;
    return { id: `${mediaType}.${id}`, type: "tmdb" };
  },

  toVideoItems(list) {
    return (list || []).map(item => this.toVideoItem(item)).filter(Boolean);
  }
};


// ---- 角标补丁：TMDB 信息层（总集数/评分/当前集数/原产地，供首页角标模板与派生频道）----
function parseEpisodeState(value) {
  const s = String(value || "").trim();
  if (!s) return null;
  let m = /^S(\d{1,2})E(\d{1,4})$/i.exec(s);
  if (m) return { se: true, seSeason: Number(m[1]), seEpisode: Number(m[2]), unit: "集" };
  m = /^S(\d{1,2})\s*(?:更新至|更至)\s*(?:第\s*)?(\d+)\s*(?:集|话)$/i.exec(s);
  if (m) return { se: true, seSeason: Number(m[1]), seEpisode: Number(m[2]), unit: "集" };
  m = /^(\d+)\s*(集|期|话)全$/.exec(s);
  if (m) return { cur: Number(m[1]), total: Number(m[1]), ended: true, unit: m[2] === "期" ? "期" : "集" };
  m = /^全\s*(?:第\s*)?(\d+)\s*(集|期|话)$/.exec(s);
  if (m) return { cur: Number(m[1]), total: Number(m[1]), ended: true, unit: m[2] === "期" ? "期" : "集" };
  m = /^(?:更新至|更至)\s*(?:第\s*)?(\d+)\s*(集|期|话)$/.exec(s);
  if (m) return { cur: Number(m[1]), unit: m[2] === "期" ? "期" : "集" };
  m = /^共\s*(?:第\s*)?(\d+)\s*(集|期|话)$/.exec(s);
  if (m) return { total: Number(m[1]), unit: m[2] === "期" ? "期" : "集" };
  return null;
}

function parseEpisodeCur(value) {
  const st = parseEpisodeState(value);
  return st && st.cur > 0 && !st.ended ? st.cur : 0;
}

const TmdbInfo = {
  empty() { return { total: 0, ended: false, vote: 0, cur: 0, origin: [], lang: "", seasons: [] }; },
  key(id) { return "tmdbinfo:" + id; },
  read(id) {
    try {
      const v = Widget.storage.get(this.key(id));
      if (!v || typeof v !== "object" || !Array.isArray(v.seasons)) return null;
      const age = Date.now() - (Number(v.ts) || 0);
      const ttl = Number(v.total) > 0 ? 30 * 86400000 : 7 * 86400000;
      return age >= 0 && age < ttl ? v : null;
    } catch (e) { return null; }
  },
  write(id, info) {
    try { Widget.storage.set(this.key(id), Object.assign({}, info, { ts: Date.now() })); } catch (e) {}
  },
  cumulative(seasons, season, episode) {
    let sum = 0;
    for (const pair of seasons || []) {
      if (pair[0] > 0 && pair[0] < season) sum += pair[1];
    }
    return sum + (Number(episode) || 0);
  },
  async fetchOne(id) {
    const hit = this.read(id);
    if (hit) return hit;
    let info = this.empty();
    try {
      const d = await Widget.tmdb.get("tv/" + id, { params: { language: "zh-CN" } });
      if (!d || typeof d !== "object") return info;
      info.seasons = (Array.isArray(d.seasons) ? d.seasons : [])
        .map(x => [Math.floor(Number(x && x.season_number)) || 0, Math.floor(Number(x && x.episode_count)) || 0])
        .filter(pair => pair[0] > 0);
      info.total = Math.floor(Number(d.number_of_episodes)) || 0;
      if (!info.total) info.total = info.seasons.reduce((sum, pair) => sum + pair[1], 0);
      info.ended = /^(Ended|Canceled)$/i.test(String(d.status || ""));
      info.vote = Number(d.vote_average) || 0;
      const last = d.last_episode_to_air;
      if (last && Number(last.season_number) > 0 && Number(last.episode_number) > 0) {
        info.cur = this.cumulative(info.seasons, Number(last.season_number), Number(last.episode_number));
      }
      info.origin = (Array.isArray(d.origin_country) ? d.origin_country : []).map(c => String(c || "").toUpperCase()).filter(Boolean);
      info.lang = String(d.original_language || "").toLowerCase();
    } catch (e) {
      return info;
    }
    this.write(id, info);
    return info;
  },
  syncFirstLine(item, dur) {
    if (typeof item.description !== "string") { item.description = dur; return; }
    const lines = item.description.split("\n");
    if (parseEpisodeState(lines[0])) lines[0] = dur;
    else lines.unshift(dur);
    item.description = lines.join("\n");
  },
  // items: 已构建的 url 型条目；批量补总集数 tag、★评分 tag、当前集数回退与完结/共N集改写
  async apply(items) {
    const jobs = [];
    for (const it of items) {
      if (!it || it.mediaType !== "tv") continue;
      const m = /^(?:douban-airing|tmdb):tv:(\d+)$/.exec(String(it.link || it.id || ""));
      if (!m) continue;
      jobs.push(this.fetchOne(Number(m[1])).then(info => {
        // 评分回填：条目评分 > TMDB vote_average > 豆瓣评分
        let rating = Number(it.rating) > 0 ? Number(it.rating) : 0;
        if (!rating && info.vote > 0) rating = info.vote;
        if (!rating) { const dr = parseFloat(it.doubanRating); if (dr > 0) rating = dr; }
        if (rating > 0) it.rating = Math.round(rating * 10) / 10;
        // 当前集数：episodeText 解析 > SxxEyy 按季累计 > last_episode_to_air 累计
        const firstLine = typeof it.description === "string" ? it.description.split("\n")[0] : "";
        const st = parseEpisodeState(it.durationText) || parseEpisodeState(firstLine) || {};
        let cur = st.cur || 0;
        const unit = st.unit || "集";
        if (st.se) cur = this.cumulative(info.seasons, st.seSeason, st.seEpisode);
        if (!cur && !st.ended && info.cur > 0) cur = info.cur;
        const total = info.total > 0 ? info.total : (st.total || 0);
        const ended = info.ended || !!st.ended || (total > 0 && cur > 0 && cur >= total);
        let dur = "";
        if (ended) { const t = total > 0 ? total : cur; if (t > 0) dur = "全" + t + unit; }
        else if (st.se && it.durationText) dur = it.durationText;
        else if (cur > 0 && st.cur === cur && it.durationText) dur = it.durationText;
        else if (cur > 0) dur = "更新至" + cur + unit;
        else if (total > 0) dur = "共" + total + unit;
        if (dur) { it.durationText = dur; this.syncFirstLine(it, dur); }
        // genreTitle 末尾追加 ★评分 tag 与「总N集」tag（不污染 meta 前段类型）
        const sep = it.genreTitle && it.genreTitle.indexOf(" / ") >= 0 ? " / " : ",";
        let gt = it.genreTitle || "";
        if (rating > 0 && gt.indexOf("★") < 0) gt = gt ? gt + sep + "★" + (Math.round(rating * 10) / 10).toFixed(1) : "★" + (Math.round(rating * 10) / 10).toFixed(1);
        if (total > 0) gt = gt ? gt + sep + "总" + total + "集" : "总" + total + "集";
        if (gt) it.genreTitle = gt;
      }).catch(() => {}));
    }
    await Promise.all(jobs);
    return items;
  }
};

// 派生频道：豆瓣数据无地区字段，按 TMDB origin_country/original_language 从现有池过滤
const DERIVED_CHANNELS = {
  tv_british: {
    pools: ["tv_american", "tv"],
    pred: (raw, info) => info.origin.includes("GB")
  },
  tv_spanish: {
    pools: ["tv_american", "tv"],
    pred: (raw, info) => info.lang === "es" || info.origin.some(c => ["ES", "MX", "AR", "CO", "CL", "PE", "VE", "UY", "EC", "BO", "PY", "GT", "CU", "DO", "PR"].includes(c))
  },
  tv_taiwan: {
    pools: ["tv_domestic", "tv"],
    pred: (raw, info) => info.origin.includes("TW")
  },
  tv_us_animation: {
    pools: ["tv_animation", "tv"],
    pred: (raw, info) => /动画/.test(String(raw.genreTitle || "")) && info.origin.some(c => ["US", "GB", "CA", "AU", "FR", "DE", "IE"].includes(c))
  }
};

async function loadDerivedList(data, channel, sortType, page) {
  const cfg = DERIVED_CHANNELS[channel];
  const seen = new Set();
  const pool = [];
  for (const name of cfg.pools) {
    for (const raw of (Array.isArray(data && data[name]) ? data[name] : [])) {
      if (!raw || (raw.mediaType || "tv") !== "tv") continue;
      const key = "tv." + Number(raw.tmdbId || raw.id);
      if (seen.has(key)) continue;
      seen.add(key);
      pool.push(raw);
    }
  }
  const sorted = Utils.sortList(pool, sortType);
  const want = Math.max(1, parseInt(page, 10) || 1) * 24;
  const collected = [];
  let scanned = 0;
  for (let i = 0; i < sorted.length && collected.length < want && scanned < 144; i += 24) {
    const batch = sorted.slice(i, i + 24);
    scanned += batch.length;
    const infos = await Promise.all(batch.map(raw => TmdbInfo.fetchOne(Number(raw.tmdbId || raw.id))));
    batch.forEach((raw, j) => { if (cfg.pred(raw, infos[j])) collected.push(raw); });
  }
  return Utils.paginate(collected, page);
}

// 看点集数归一：保留可解析形态，剔除日期期号/评分串入/片长数字
function normalizeEpisodeText(value, mediaType) {
  const s = String(value || "").trim();
  if (!s || mediaType === "movie") return "";
  if (/^\d{4}-\d{1,2}-\d{1,2}期$/.test(s)) return "";
  if (/^S\d{1,2}E\d{1,4}$/i.test(s)) return s.toUpperCase();
  if (/^(?:更新至|更至)\s*(?:第\s*)?\d+\s*(?:集|期|话)$/.test(s)) return s;
  if (/^\d+\s*(?:集|期|话)全$/.test(s)) return s;
  if (/^全\s*(?:第\s*)?\d+\s*(?:集|期|话)$/.test(s)) return s;
  return "";
}

/**
 * 模块 1：加载豆瓣榜单
 */
async function loadDouban(params = {}) {
  const data = await Utils.fetch("douban-hot.json");
  if (data === Utils.emptyTips) return data;

  let page;
  if (DERIVED_CHANNELS[params.channel]) {
    page = await loadDerivedList(data, params.channel, params.sort_type, params.page);
  } else {
    let list = data?.[params.channel] || [];
    list = Utils.sortList(list, params.sort_type); // 直接同步调用，不再 await
    page = Utils.paginate(list, params.page);
  }
  if (params.airing !== "on") return Utils.toVideoItems(page);
  const airingItems = page.map(raw => {
    const item = Utils.toVideoItem(raw);
    if (!item || item.type !== "tmdb") return item;
    const { title, mediaType, description, genreTitle, releaseDate, posterPath, backdropPath, rating, episodeText, doubanRating } = raw;
    const link = `douban-airing:${item.id.replace(".", ":")}`;
    // 首页可能只收到年份；完整首播日和集数走已能透传的简介。
    const premiere = mediaType === "tv" && /^\d{4}-\d{2}-\d{2}$/.test(releaseDate) ? `首播：${releaseDate}` : "";
    return { id: link, link, type: "url", title, mediaType,
      description: episodeText || premiere ? [episodeText, premiere, description].filter(Boolean).join("\n") : description,
      genreTitle, releaseDate, posterPath, backdropPath, rating, doubanRating,
      ...(episodeText ? { durationText: episodeText } : {}) };
  }).filter(Boolean);
  return TmdbInfo.apply(airingItems);
}

/**
 * 模块 1B：豆瓣熱榜-熱評
 * 榜单与「豆瓣熱榜」完全一致；仅把 description 换成该条目的豆瓣热评。
 * 没有热评的条目保留原始简介，不影响任何历史榜单。
 */
async function loadDoubanComments(params = {}) {
  const data = await Utils.fetch("douban-hot.json");
  if (data === Utils.emptyTips) return data;

  let list = data?.[params.channel] || [];
  list = Utils.sortList(list, params.sort_type);
  const comments = data?.comments || {};
  // tmdb 类型会被宿主用官方简介覆盖 description；这里改用 url 类型自带字段，
  // 热评才能原样进入卡片，同时保留原始 tmdb ID 供详情页还原。
  return (Utils.paginate(list, params.page) || []).map(raw => {
    if (!raw || raw.type === "text") return raw;
    const mediaType = raw.mediaType || "tv";
    const tmdbId = Number(raw.tmdbId || raw.id);
    if (!Number.isFinite(tmdbId) || tmdbId <= 0) return null;
    if (!["movie", "tv"].includes(mediaType)) return null;
    const key = `${mediaType}.${tmdbId}`;
    const comment = comments[key];
    // 热评末尾带上豆瓣作者，卡片按“—— 昵称”显示；无作者时只放正文。
    const review = comment && comment.text
      ? comment.text + (comment.author ? ` —— ${comment.author}` : "")
      : "";
    return {
      id: `tmdb:${mediaType}:${tmdbId}`,
      type: "url",
      link: `tmdb:${mediaType}:${tmdbId}`,
      title: raw.title,
      description: review || raw.description || "",
      posterPath: raw.posterPath,
      backdropPath: raw.backdropPath,
      rating: raw.rating,
      mediaType,
      genreTitle: raw.genreTitle,
      releaseDate: raw.releaseDate
    };
  }).filter(Boolean);
}

/**
 * 热评条目的详情：还原成 tmdb 条目，交回 Rex 原生详情页。
 */
async function loadDetail(link) {
  const match = /^(?:tmdb|douban-airing):(movie|tv):(\d+)$/.exec(String(link || ""));
  if (!match) return null;
  const mediaType = match[1], tmdbId = match[2];
  const key = `${mediaType}.${tmdbId}`;
  const data = await Utils.fetch("douban-hot.json");
  if (data === Utils.emptyTips) return null;
  for (const channel of Object.keys(data)) {
    const list = data[channel];
    if (!Array.isArray(list)) continue;
    const raw = list.find(entry => `${entry.mediaType || "tv"}.${Number(entry.tmdbId || entry.id)}` === key);
    if (!raw) continue;
    return {
      id: tmdbId,
      type: "tmdb",
      title: raw.title,
      description: raw.description,
      posterPath: raw.posterPath,
      backdropPath: raw.backdropPath,
      rating: raw.rating,
      mediaType,
      genreTitle: raw.genreTitle,
      releaseDate: raw.releaseDate
    };
  }
  return { id: tmdbId, type: "tmdb", mediaType };
}

/**
 * 模块 2：加载精选剧场
 */
async function loadTheater(params = {}) {
  const data = await Utils.fetch("theater-data.json");
  if (data === Utils.emptyTips) return data;

  const brand = params.brand || "迷雾剧场";
  const status = params.status || "all";

  const brandData = data[brand];
  if (!brandData) return [];

  let list = [];
  if (status === "aired") {
    list = brandData.aired || [];
  } else if (status === "upcoming") {
    list = brandData.upcoming || [];
  } else {
    list = [...(brandData.upcoming || []), ...(brandData.aired || [])];
  }

  list = Utils.sortList(list, params.sort_type); // 同步调用
  const page = Utils.paginate(list, params.page);
  if (params.airing !== "on") return Utils.toVideoItems(page);
  const airingItems = page.map(raw => {
    if (!raw || (raw.mediaType || "tv") !== "tv") return Utils.toVideoItem(raw);
    const id = Number(raw.tmdbId || raw.id);
    if (!Number.isFinite(id) || id <= 0) return null;
    const link = `tmdb:tv:${id}`;
    const premiere = /^\d{4}-\d{2}-\d{2}$/.test(raw.releaseDate || "") ? `首播：${raw.releaseDate}` : "";
    return { id: link, link, type: "url", title: raw.title, mediaType: "tv",
      description: [premiere, raw.description].filter(Boolean).join("\n"),
      genreTitle: raw.genreTitle, releaseDate: raw.releaseDate,
      posterPath: raw.posterPath, backdropPath: raw.backdropPath,
      rating: raw.rating, doubanRating: raw.doubanRating };
  }).filter(Boolean);
  return TmdbInfo.apply(airingItems);
}

/**
 * 模块 3：加载热门番剧 (Bangumi)
 */
async function loadBangumi(params = {}) {
  const data = await Utils.fetch("bangumi-hot.json");
  if (data === Utils.emptyTips) return data;

  let list = data?.hot_anime || data?.items || [];

  if (params.genre && params.genre !== "") {
    const genreNames = { "28": "动作", "12": "冒险", "16": "动画", "35": "喜剧", "14": "奇幻", "18": "剧情", "878": "科幻", "9648": "悬疑" };
    const genreName = genreNames[params.genre];
    list = list.filter(item => genreName && String(item.genreTitle || "").includes(genreName));
  }

  list = Utils.sortList(list, params.sort_type); // 同步调用
  return Utils.toVideoItems(Utils.paginate(list, params.page));
}

/**
 * 模块 4：加载芒果TV热榜
 */
async function loadMangoTV(params = {}) {
  const data = await Utils.fetch("mgtv-hot.json");
  if (data === Utils.emptyTips) return data;

  const sort_by = params.sort_by || "tv";
  let list = data?.[sort_by] || [];

  list = Utils.sortList(list, params.sort_type); // 同步调用
  return Utils.toVideoItems(Utils.paginate(list, params.page));
}

/**
 * 模块 5：加载骨朵热榜
 */
async function loadGuduo(params = {}) {
  const data = await Utils.fetch("guduo-hot.json");
  if (data === Utils.emptyTips) return data;
  const list = data?.categories?.[params.category || "剧集"] || [];
  return Utils.toVideoItems(Utils.paginate(list, params.page));
}

/**
 * 模块 7：加载动画疯人气榜
 */
async function loadAniGamer(params = {}) {
  try {
    const data = await Utils.fetch("anigamer-hot.json");
    if (data === Utils.emptyTips || !data?.lists) throw new Error("动画疯榜单 JSON 格式不正确");
    const sort = params.sort === "yearly" ? "yearly" : "monthly";
    const filter = ["tags", "categories", "targets"].includes(params.filter) ? params.filter : "all";
    const values = { tags: ["動作", "冒險", "奇幻", "異世界", "科幻", "校園", "喜劇", "戀愛", "懸疑", "運動", "特攝", "BL", "GL"], categories: ["電影", "OVA", "雙語", "泡麵番", "真人演出"], targets: ["闔家觀賞", "付費會員", "年齡限制"] };
    const selectedValue = filter === "tags" ? params.tag : filter === "categories" ? params.category : params.target;
    const pageLimit = sort === "monthly" && filter !== "all" ? 3 : 5;
    const page = String(Math.min(pageLimit, Math.max(1, Number(params.page) || 1)));
    const list = sort === "monthly" && filter !== "all" && values[filter].includes(selectedValue)
      ? data.filters?.monthly?.[filter]?.[selectedValue]?.[page] || []
      : data.lists[sort]?.[page] || [];
    return Utils.toVideoItems(list);
  } catch (error) {
    let reason = error.message || String(error);
    const status = await Utils.fetch("anigamer-status.json");
    if (status !== Utils.emptyTips && status?.ok === false && status.reason) reason = status.reason;
    console.error("[loadAniGamer] 失败:", reason);
    throw new Error(`动画疯榜单更新失败：${reason}`);
  }
}

/**
 * 模块 6：加载 FlixPatrol 全球流媒体榜
 */
async function loadFlixPatrol(params = {}) {
  const allowedCountries = ["world", "united-states", "taiwan", "hong-kong", "singapore", "south-korea", "japan"];
  const country = allowedCountries.includes(params.country) ? params.country : "united-states";
  const data = await Utils.fetch(`flixpatrol/${country}.json`);
  if (data === Utils.emptyTips || !data?.platforms) return data === Utils.emptyTips ? data : [];

  const chart = ["all", "movies", "tv", "overall", "kids_movies", "kids_tv"].includes(params.chart) ? params.chart : "all";
  const collect = platform => {
    const charts = platform?.charts || {};
    return chart === "all" ? [...(charts.movies || []), ...(charts.tv || [])] : (charts[chart] || []);
  };
  let list = [];
  if (params.platform === "all") {
    for (const platform of Object.values(data.platforms)) list.push(...collect(platform));
  } else {
    const platform = data.platforms[params.platform || "netflix"];
    if (!platform) return [];
    list = collect(platform);
  }

  const unique = [];
  const seen = new Set();
  for (const item of list) {
    const key = `${item.mediaType || "tv"}:${item.tmdbId || item.id || item.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }
  return Utils.toVideoItems(Utils.paginate(unique, params.page, 24));
}

/**
 * 模块 8：FlixPatrol 排名版，把真实名次写进条目文字字段，供排名卡片读取。
 * 原「流媒體 TOP 10」入口保持不变。
 */
async function loadFlixPatrolRanked(params = {}) {
  try {
    const allowedCountries = ["world", "united-states", "taiwan", "hong-kong", "singapore", "south-korea", "japan"];
    const country = allowedCountries.includes(params.country) ? params.country : "united-states";
    const data = await Utils.fetch(`flixpatrol/${country}.json`);
    if (data === Utils.emptyTips) return data;
    if (!data?.platforms) throw new Error("FlixPatrol JSON 格式不正确");

    const allowedCharts = ["tv", "movies", "kids_tv", "kids_movies"];
    const chart = allowedCharts.includes(params.chart) ? params.chart : "tv";
    const platform = data.platforms[params.platform || "netflix"];
    if (!platform) return [];
    const list = (platform.charts?.[chart] || []).filter(item => Number(item.rank) > 0);
    if (!list.length) return [];

    const items = [];
    for (const raw of list.slice(0, 10)) {
      const tmdbId = Number(raw.tmdbId || raw.id);
      const mediaType = raw.mediaType === "movie" ? "movie" : "tv";
      if (!Number.isFinite(tmdbId) || tmdbId <= 0) continue;
      const link = `tmdb:${mediaType}:${tmdbId}`;
      items.push({
        id: link,
        link,
        type: "url",
        mediaType,
        title: raw.tmdbTitle || raw.title || "",
        posterPath: raw.posterPath || "",
        backdropPath: raw.backdropPath || "",
        releaseDate: raw.releaseDate || "",
        rating: raw.rating,
        description: String(raw.rank)
      });
    }
    return items;
  } catch (error) {
    console.error("[loadFlixPatrolRanked] 失败:", error.message || error);
    throw error;
  }
}

/**
 * 模块 9：爱优腾芒哔看点。爱优腾哔由 List 预抓并匹配，哔哩哔哩仅动漫国创，芒果现场抓取。
 * 原始条目先去重、合并标签，再筛选排序和分页，最后投影成卡片。
 */
function teaserTags(entry) {
  const tags = entry.tags || [];
  return Array.isArray(tags) ? tags : [];
}

const TEASER_LOW_AGE_TITLE = /(?:宝宝巴士|贝乐虎|儿歌|睡前故事|学龄前|亲子|早教|低幼|幼儿|启蒙|识字|红小豆|开心锤锤|叶罗丽|熊出没|喜羊羊|京剧猫|熊猫和小鼹鼠|不白吃|哆啦A梦|蜡笔小新|海绵宝宝|小猪佩奇|汪汪队|超级飞侠|巴啦啦小魔仙|大神探诸葛九九|诸葛九九|U探泰拉)/;
const TEASER_LIVE_ACTION_TITLE = /(?:大周第一婿|真假千金)/;
// 旧缓存没有 originCountry 时，先用已知非国产作品兜底；新抓取数据会走 TMDB 原产地字段。
const TEASER_NON_CN_TITLE = /(?:灌篮高手|鬼灭之刃|名侦探柯南|龙珠|奥特曼|神奇数字马戏团|海贼王|火影忍者|咒术回战|进击的巨人|间谍过家家|排球少年|黑子的篮球|数码宝贝|宝可梦|宠物小精灵)/;

function teaserIsLowAge(entry) {
  if (!entry) return false;
  const title = String(entry.displayTitle || entry.title || "");
  if (TEASER_LOW_AGE_TITLE.test(title)) return true;
  return teaserTags(entry).some(tag => /儿童|Kids|少儿/i.test(String(tag)));
}

function teaserTmdbIsAnime(entry) {
  const ids = entry && (entry.genreIds || entry.genre_ids) || [];
  return Array.isArray(ids) && ids.some(id => Number(id) === 16);
}

function teaserIsForeign(entry) {
  const regions = (entry && (entry.originCountry || entry.origin_country) || [])
    .map(code => String(code || "").trim()).filter(Boolean);
  if (regions.length && !regions.some(code => ["CN", "HK", "MO", "TW"].includes(code))) return true;
  return TEASER_NON_CN_TITLE.test(String(entry && (entry.displayTitle || entry.title) || ""));
}

function teaserMatches(entry, filter) {
  if (!filter || filter === "all") return true;
  const tags = teaserTags(entry);
  if (tags.includes(filter)) return true;
  return filter === entry.genre;
}

function teaserSort(list, sort) {
  const copy = list.slice();
  if (sort === "updated") {
    // 与豆瓣热榜「最近更新」同款：用 TMDB 的 lastUpdateDate（剧集为 last_air_date）。
    return copy.sort((a, b) => String(b.lastUpdateDate || b.releaseDate || "").localeCompare(String(a.lastUpdateDate || a.releaseDate || "")));
  }
  if (sort === "new") {
    return copy.sort((a, b) => String(b.releaseDate || "").localeCompare(String(a.releaseDate || "")));
  }
  if (sort === "rating") {
    return copy.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  }
  if (sort === "heat") {
    return copy.sort((a, b) => (Number(b.popularity) || 0) - (Number(a.popularity) || 0));
  }
  return copy;
}

async function loadQqTeaser(params = {}) {
  // 已导入的旧首页包仍绑定这个名称，使用同一个聚合入口。
  return loadQqTeaserMerged(params);
}

function teaserPriority(entry) {
  return (String(entry.teaser || "").trim() ? 5 : 0) + ({ qq: 4, iq: 3, bili: 2, yk: 1 }[entry.source] || 0);
}

function teaserDedupe(entries) {
  const seen = new Map();
  for (const entry of entries) {
    const id = Number(entry.tmdbId);
    if (!Number.isFinite(id) || id <= 0 || !(entry.posterPath || entry.backdropPath)) continue;
    const key = (entry.mediaType === "movie" ? "movie" : "tv") + "." + id;
    const current = seen.get(key);
    if (!current) { seen.set(key, entry); continue; }
    const primary = teaserPriority(entry) > teaserPriority(current) ? entry : current;
    const extra = primary === entry ? current : entry;
    const merged = Object.assign({}, primary);
    for (const field of Object.keys(extra)) {
      if (merged[field] == null || merged[field] === "" || (Array.isArray(merged[field]) && !merged[field].length)) merged[field] = extra[field];
    }
    merged.tags = Array.from(new Set(teaserTags(primary).concat(teaserTags(extra))));
    merged.alsoOn = Array.from(new Set((primary.alsoOn || []).concat(extra.alsoOn || [], [primary.source, extra.source]).filter(Boolean))).sort();
    merged.lastUpdateDate = [primary.lastUpdateDate || "", extra.lastUpdateDate || ""].sort().pop();
    seen.set(key, merged);
  }
  return Array.from(seen.values());
}

/* ---------------------------------------------------------------- 芒果TV 现场抓取
   芒果片库列表按地区返回不同内容，GitHub Actions 的海外 IP 看不到国内新剧，
   所以芒果不走 List 仓库，改在用户设备上现场抓（用户网络在国内，列表完整）。 */

var MG_API = "https://pianku.api.mgtv.com/rider/list/pcweb/v3";
var MG_CHANNELS = { tv: 2, movie: 3, variety: 1, anime: 50 };

function mgTitleClean(value) {
  return String(value || "")
    .replace(/普通话版?|国语版?|粤语版?|日语版?|中配版?|原声版?|未删减版?|修复版?|重映版?|英语版?|台配版?|港配版?/g, "")
    .replace(/第\s*[0-9一二三四五六七八九十百]+\s*[季期部篇]/g, "")
    .replace(/年番|完结季|完结篇|特别篇|加更篇|衍生篇|番外篇|总篇|精华篇|爽看版|精编版|加更版|会员版|悠享版|抢先版|完整版|导演剪辑版|速看版|高能版|纯享版|竖屏版|横屏版|特辑|大结局|升级版|重逢版/g, "")
    .replace(/[（(][^)）]*[)）]|\[[^\]]*\]|【[^】]*】/g, "")
    .replace(/[\s·・]*(?:更新|更新中)$/, "").replace(/[\s·・]+$/, "").trim();
}

async function mgFetchList(channelKey) {
  const channelId = MG_CHANNELS[channelKey];
  if (!channelId) return [];
  const res = await Widget.http.get(MG_API + "?allowedRC=1&platform=pcweb&channelId=" + channelId +
    "&pn=1&pc=30&hudong=1&_support=10000000&sort=c1", {
    headers: { "Referer": "https://www.mgtv.com/lib/" + channelId, "accept": "application/json" }
  });
  const body = res && res.data !== undefined ? res.data : res;
  if (typeof body === "string") { try { return JSON.parse(body).data.hitDocs || []; } catch (e) { return []; } }
  return (body && body.data && body.data.hitDocs) || [];
}

function mgPickTeaser(doc, channelKey) {
  const subtitle = String(doc.subtitle || "").trim();
  // 综艺/动漫的 subtitle 是原生短看点；电视剧/电影是演员名单，改截 story。
  if ((channelKey === "variety" || channelKey === "anime") && subtitle &&
      subtitle.indexOf(",") < 0 && subtitle.indexOf("，") < 0 && subtitle.length <= 20) {
    return subtitle;
  }
  const story = String(doc.story || "").trim();
  if (!story) return "";
  const clauses = story.split(/[，；。！？]/).map(s => s.trim()).filter(s => s.length >= 4);
  const full = clauses.filter(s => s.length <= 16);
  if (full.length) {
    let best = full.reduce((a, b) => b.length > a.length ? b : a);
    if (best.length < 10) {
      for (const part of clauses.slice(1)) {
        const joined = clauses[0] + "，" + part;
        if (joined.length <= 16) { best = joined; break; }
      }
    }
    return best + "。";
  }
  if (clauses.length) return clauses.reduce((a, b) => b.length < a.length ? b : a).slice(0, 15) + "…";
  return story.slice(0, 15) + "…";
}

async function mgMatch(entry, kind, requireChina = false) {
  const names = [mgTitleClean(entry.title)];
  for (const name of names) {
    try {
      const res = await Widget.tmdb.get("search/" + kind, { params: { query: name, language: "zh-CN", include_adult: "false" } });
      const year = String(entry.year || "");
      let best = null, bestScore = 0;
      for (const result of (res && res.results) || []) {
        if (!result || !result.id) continue;
        // 榜单只统计国产剧；黑沙这类重名会撞上海外剧（冰岛 Black Sands）。
        const regions = result.origin_country || [];
        if (requireChina && regions.length && !regions.some(r => ["CN", "HK", "MO", "TW"].includes(r))) continue;
        const titles = [result.name, result.title, result.original_name, result.original_title].filter(Boolean);
        let score = 0;
        for (const t of titles) {
          const a = name.replace(/[^\w\u4e00-\u9fa5]+/g, ""), b = t.replace(/[^\w\u4e00-\u9fa5]+/g, "");
          if (!a || !b) continue;
          const grams = s => { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); if (s.length === 1) o.add(s); return o; };
          const ga = grams(a), gb = grams(b);
          let shared = 0; for (const g of ga) if (gb.has(g)) shared++;
          if (ga.size && gb.size) score = Math.max(score, shared / (ga.size + gb.size - shared));
        }
        const date = String(result.first_air_date || result.release_date || "");
        if (year && date.slice(0, 4) === year) score += 0.5;
        score += Math.min(0.2, (result.popularity || 0) / 5000);
        if (score > bestScore) { bestScore = score; best = result; }
      }
      if (!best || bestScore < 0.72) continue;
      let origin = Array.isArray(best.origin_country) ? best.origin_country : [];
      if (requireChina && !origin.length) {
        try {
          const detail = await Widget.tmdb.get(kind + "/" + best.id, { params: { language: "zh-CN" } });
          origin = Array.isArray(detail.origin_country) ? detail.origin_country : [];
        } catch (detailError) {
          console.warn("[mgLive] TMDB detail failed:", detailError.message || detailError);
        }
      }
      if (requireChina && origin.length && !origin.some(r => ["CN", "HK", "MO", "TW"].includes(r))) continue;
      const poster = best.poster_path || "", backdrop = best.backdrop_path || "";
      if (!poster && !backdrop) continue;
      return {
        tmdbId: best.id, mediaType: kind,
        posterPath: poster, backdropPath: backdrop,
        genreIds: Array.isArray(best.genre_ids) ? best.genre_ids : [],
        originCountry: origin,
        releaseDate: String(best.first_air_date || best.release_date || ""),
        lastUpdateDate: entry.lastUpdateDate || String(best.first_air_date || best.release_date || ""),
        rating: best.vote_average || 0,
        popularity: best.popularity || 0,
      };
    } catch (error) {
      console.warn("[mgLive] TMDB search failed:", error.message || error);
    }
  }
  return null;
}

async function mgLiveEntries(channelKey) {
  const docs = await mgFetchList(channelKey);
  const kind = channelKey === "movie" ? "movie" : "tv";
  const entries = [];
  for (const doc of docs) {
    const title = mgTitleClean(doc.title);
    const cid = "mg" + String(doc.clipId || "");
    if (!title || entries.some(e => e.cid === cid)) continue;
    if (channelKey === "anime" && teaserIsLowAge({ title })) continue;
    entries.push({
      source: "mgtv", cid,
      title,
      teaser: mgPickTeaser(doc, channelKey),
      year: String(doc.year || ""),
      episodeText: String(doc.updateInfo || ""),
      lastUpdateDate: String(doc.se_updateTime || "").slice(0, 10),
      tags: String(doc.kind || "").split(/[,，、/|]/).map(s => s.trim()).filter(Boolean),
    });
  }
  const out = [];
  for (const entry of entries) {
    const hit = await mgMatch(entry, kind, channelKey === "anime");
    if (!hit) continue;
    if (channelKey === "anime") {
      const ids = (hit.genreIds || []).map(Number);
      if (!teaserTmdbIsAnime(hit) || ids.includes(10762) || teaserIsLowAge(Object.assign({}, entry, hit))) continue;
    }
    out.push(Object.assign({}, entry, hit));
  }
  return out;
}

async function loadQqTeaserMerged(params = {}) {
  try {
    const data = await Utils.fetch("qq-teaser.json");
    const allowed = ["tv", "movie", "variety", "anime"];
    const channel = allowed.includes(params.channel) ? params.channel : "tv";
    const base = data === Utils.emptyTips ? [] : (data.channels || {})[channel] || [];
    let mg = [];
    try {
      mg = await mgLiveEntries(channel);
    } catch (error) {
      console.error("[mgLive] 失败:", error.message || error);
    }
    if (data === Utils.emptyTips && !mg.length) return data;
    let merged = teaserDedupe(base.concat(mg));
    if (channel === "anime") merged = merged.filter(entry => !teaserIsLowAge(entry)
      && !teaserIsForeign(entry)
      && !TEASER_LIVE_ACTION_TITLE.test(String(entry.displayTitle || entry.title || "")));
    const filter = params.tag && params.tag !== "all" ? String(params.tag) : "";
    const sort = ["heat", "updated", "new", "rating"].includes(params.sort) ? params.sort : "heat";
    const sorted = teaserSort(merged.filter(entry => teaserMatches(entry, filter)), sort);
    const teaserItems = Utils.paginate(sorted, Math.max(1, parseInt(params.page, 10) || 1), 12).map(entry => {
      const mediaType = entry.mediaType === "movie" ? "movie" : "tv";
      const tmdbId = Number(entry.tmdbId);
      const link = `tmdb:${mediaType}:${tmdbId}`;
      const episodeText = normalizeEpisodeText(entry.episodeText, mediaType);
      const premiere = mediaType === "tv" && /^\d{4}-\d{2}-\d{2}$/.test(entry.releaseDate || "") ? `首播：${entry.releaseDate}` : "";
      return {
        id: link, link, type: "url", mediaType, tmdbId,
        title: mgTitleClean(entry.displayTitle || entry.title),
        description: [episodeText, premiere, entry.teaser || ""].filter(Boolean).join("\n"),
        posterPath: entry.posterPath || "",
        backdropPath: entry.backdropPath || entry.posterPath || "",
        releaseDate: entry.releaseDate || "",
        rating: Number(entry.rating) > 0 ? Number(entry.rating) : undefined,
        genreTitle: teaserTags(entry).join(" / "),
        ...(episodeText ? { durationText: episodeText } : {})
      };
    });
    return TmdbInfo.apply(teaserItems);
  } catch (error) {
    console.error("[loadQqTeaserMerged] 失败:", error.message || error);
    throw error;
  }
}
