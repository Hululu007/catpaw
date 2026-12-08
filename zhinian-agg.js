// 直连聚合 (zhinian-agg) — Rex 明文模块
// 聚合 CatPawPlay 猫爪源 dist_5 中的直连站（瓜子/咕噜/金牌/独播库/AniCh/剧下饭/
// 大师兄/韩小圈/囧次元/橘汁/稀饭/影探/星芽），多站合并、TMDB 绑定去重、真更新判定、
// 评分与集数角标（影视榜单同款最终版设定）、播放资源只留 1080p/4K。
//
// 文件结构注意: WidgetMetadata 必须是文件开头第一条声明且为纯字面量（官方静态校验
// manifest-parser 不求值任意 JS，引用变量会解析失败）；枚举选项等一律内联字面量。
// 角标恒显（不设播出角标开关，用户定版默认显示）；条目转 url 型自带字段并剥离全部
// TMDB 身份字段（宿主对 tmdb 型/tmdb 身份字段条目会覆盖自定义字段，见经验库 13.8）。
// 列表分页: layout 行 params 不写 page（宿主按翻页位置提供），模块 page 参数 startPage:1。
// cacheDuration: 频道 1800 / search 3600 / loadResource 300 / detail 600。
var WidgetMetadata = {
id: "rex.zhinian.agg",
title: "直连聚合",
version: "1.0.1",
requiredVersion: "0.0.7",
contentType: "video",
detailCacheDuration: 600,
description: "多直连站聚合：最新更新（TMDB 核实真更新、新剧优先）、热门、类型筛选与跨站搜索；条目带 TMDB 评分与更新集数角标，播放资源只保留 1080p 与 4K。（v1.0.1）",
author: "zhinian-agg",
modules: [
{id: "latest", title: "最新更新", functionName: "loadLatest", type: "video", cacheDuration: 1800, params: [
{name: "mediaKind", title: "类型", type: "enumeration", value: "all", enumOptions: [{title: "全部", value: "all"}, {title: "剧集", value: "tv"}, {title: "电影", value: "movie"}]},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "hot", title: "热门", functionName: "loadHot", type: "video", cacheDuration: 1800, params: [
{name: "mediaKind", title: "类型", type: "enumeration", value: "all", enumOptions: [{title: "全部", value: "all"}, {title: "剧集", value: "tv"}, {title: "电影", value: "movie"}]},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_drama", title: "剧情", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "剧情"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_action", title: "动作", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "动作"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_comedy", title: "喜剧", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "喜剧"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_romance", title: "爱情", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "爱情"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_scifi", title: "科幻", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "科幻"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_mystery", title: "悬疑犯罪", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "悬疑犯罪"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_anime", title: "动画", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "动画"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "genre_doc", title: "纪录片", functionName: "loadGenre", type: "video", cacheDuration: 1800, params: [
{name: "genreName", title: "类型", type: "constant", value: "纪录片"},
{name: "page", title: "页码", type: "page", startPage: 1}
]},
{id: "loadResource", title: "播放资源", functionName: "loadResource", type: "stream", cacheDuration: 300, params: [
{name: "link", title: "链接", type: "input"}
]}
],
search: {
id: "search",
title: "搜索",
functionName: "search",
cacheDuration: 3600,
params: [
{name: "keyword", title: "关键词", type: "input"},
{name: "page", title: "页码", type: "page", startPage: 1}
]
}
};

// ===== 常量 =====
var PAGE_SIZE = 24;
var POOL_TMDB_MAX = 72;
var TMDB_CONCURRENCY = 10;
var SITE_TIMEOUT_MS = 15000;
var TRUE_UPDATE_WINDOW_DAYS = 14;
var NEW_SHOW_WINDOW_DAYS = 90;
var GENRE_ALIASES = {
"悬疑犯罪": ["悬疑", "犯罪", "推理", "惊悚"],
"科幻": ["科幻", "Sci-Fi & Fantasy"],
"动作": ["动作", "Action & Adventure"],
"动画": ["动画"],
"纪录片": ["纪录片", "纪实"],
"剧情": ["剧情"],
"喜剧": ["喜剧"],
"爱情": ["爱情"]
};
var TMDB_GENRE_NAMES = {
28: "动作", 12: "冒险", 16: "动画", 35: "喜剧", 80: "犯罪", 99: "纪录片",
18: "剧情", 10751: "家庭", 14: "奇幻", 36: "历史", 27: "恐怖", 10402: "音乐",
9648: "悬疑", 10749: "爱情", 878: "科幻", 10770: "电视电影", 53: "惊悚",
10752: "战争", 37: "西部", 10759: "动作", 10762: "儿童", 10763: "新闻",
10764: "真人秀", 10765: "科幻", 10766: "肥皂剧", 10767: "脱口秀", 10768: "战争"
};

// ===== UTF-8 / Base64（自 dmghg 复用）=====
function utf8Encode(str) {
var bytes = [];
str = String(str);
for (var i = 0; i < str.length; i++) {
var c = str.charCodeAt(i);
if (c < 0x80) {
bytes.push(c);
} else if (c < 0x800) {
bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
} else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
var c2 = str.charCodeAt(i + 1);
if (c2 >= 0xdc00 && c2 <= 0xdfff) {
var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
i++;
} else {
bytes.push(0xef, 0xbf, 0xbd);
}
} else {
bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
}
}
return bytes;
}
function utf8Decode(bytes) {
var out = "";
var i = 0;
while (i < bytes.length) {
var b0 = bytes[i] & 0xff;
if (b0 < 0x80) {
out += String.fromCharCode(b0);
i += 1;
} else if (b0 >= 0xc0 && b0 < 0xe0 && i + 1 < bytes.length) {
out += String.fromCharCode(((b0 & 0x1f) << 6) | (bytes[i + 1] & 0x3f));
i += 2;
} else if (b0 >= 0xe0 && b0 < 0xf0 && i + 2 < bytes.length) {
out += String.fromCharCode(((b0 & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f));
i += 3;
} else if (b0 >= 0xf0 && i + 3 < bytes.length) {
var cp = ((b0 & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) | ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f);
cp -= 0x10000;
out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
i += 4;
} else {
out += "�";
i += 1;
}
}
return out;
}
var B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var B64_VAL = {};
for (var _bi = 0; _bi < B64_CHARS.length; _bi++) B64_VAL[B64_CHARS[_bi]] = _bi;
function b64Encode(bytes) {
var out = "";
for (var i = 0; i < bytes.length; i += 3) {
var b0 = bytes[i] & 0xff;
var has1 = i + 1 < bytes.length, has2 = i + 2 < bytes.length;
var b1 = has1? bytes[i + 1] & 0xff: 0;
var b2 = has2? bytes[i + 2] & 0xff: 0;
out += B64_CHARS[b0 >> 2];
out += B64_CHARS[((b0 & 0x03) << 4) | (b1 >> 4)];
out += has1? B64_CHARS[((b1 & 0x0f) << 2) | (b2 >> 6)]: "=";
out += has2? B64_CHARS[b2 & 0x3f]: "=";
}
return out;
}
function b64Decode(str) {
var s = String(str).replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/=]/g, "");
var bytes = [];
var buf = 0, bits = 0;
for (var i = 0; i < s.length; i++) {
var ch = s[i];
if (ch === "=") break;
var v = B64_VAL[ch];
if (v === undefined) continue;
buf = (buf << 6) | v;
bits += 6;
if (bits >= 8) { bits -= 8; bytes.push((buf >> bits) & 0xff);}
}
return bytes;
}
function b64UrlEncodeUtf8(str) {
return b64Encode(utf8Encode(str)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64UrlDecodeToUtf8(b64url) {
return utf8Decode(b64Decode(b64url));
}

// ===== 小工具 =====
function cleanText(s) { return String(s == null? "": s).replace(/[$#]/g, " ").trim();}
function stripHtml(s) { return String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();}
function pad2(n) { return (n < 10? "0": "") + n;}
function todayStr() {
var d = new Date();
return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}
function dateMs(s) {
var m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
if (!m) return 0;
return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
}
function daysAgo(s) {
var t = dateMs(s);
if (!t) return 99999;
return Math.floor((dateMs(todayStr()) - t) / 86400000);
}
function normTitle(s) {
return String(s || "").toLowerCase().replace(/[\s　·・:：,，.。!！?？'"'""''「」『』《》〈〉()（）\[\]\-—_/\\|]/g, "");
}
function stripTitleSuffix(title) {
var t = String(title || "").trim();
for (var i = 0; i < 3; i++) {
var nt = t.replace(/第[0-9一二三四五六七八九十百零]+[季部]/g, "")
.replace(/\s*第[0-9一二三四五六七八九十百零]+[篇章]\s*$/, "")
.replace(/\s*(年番|剧场版|特别篇|总集篇|最终季|OVA|SP|合集篇|合集|动态漫画|动态漫|动画合集|全集)\s*$/i, "")
.replace(/[·・\s]+$/, "")
.trim();
if (nt === t) break;
t = nt;
}
var q = t.replace(/\s+/g, "");
return q || String(title || "").replace(/\s+/g, "");
}
function parseYear(v) {
var m = String(v == null? "": v).match(/(19|20)\d{2}/);
return m? m[0]: "";
}
function parseUpstreamEp(remark) {
var s = String(remark || "");
var m = s.match(/(?:更新至|更至|更新到|第)\s*(\d+)\s*(?:集|话|期)/);
if (m) return Number(m[1]);
m = s.match(/(?:全|共)\s*(\d+)\s*(?:集|话|期)/);
if (m) return Number(m[1]);
m = s.match(/(\d+)\s*(?:集全|集完)/);
if (m) return Number(m[1]);
m = s.match(/S(\d+)E(\d+)/i);
if (m) return Number(m[2]);
return 0;
}
function upstreamEnded(remark) {
return /(已完结|完结|全\d+集|集全|已完|全集)/.test(String(remark || ""));
}
// 分辨率识别：4K / 1080 / low(720 及以下) / unknown
function detectRes(text) {
var s = String(text || "").toLowerCase();
if (/2160|4320|8k|4k|uhd|超高清/.test(s)) return "4K";
if (/1080|fhd|超清/.test(s)) return "1080p";
if (/720|576|540|480|360|240|标清|流畅|普清/.test(s)) return "low";
return "unknown";
}
function resRank(res) {
if (res === "4K") return 0;
if (res === "1080p") return 1;
if (res === "unknown") return 2;
return 3;
}
// 并发池：tasks 为函数数组，cap 上限并行，结果保序，单任务失败回 null
async function runPool(tasks, cap) {
var results = new Array(tasks.length);
var idx = 0;
async function worker() {
while (idx < tasks.length) {
var i = idx++;
try { results[i] = await tasks[i]();} catch (e) { results[i] = null;}
}
}
var workers = [];
var n = Math.min(cap || 6, tasks.length);
for (var w = 0; w < n; w++) workers.push(worker());
await Promise.all(workers);
return results;
}
// 软超时竞速：无 setTimeout 的环境直接 await（不假超时）
function raceTimeout(p, ms) {
if (typeof setTimeout!== "function" ||!(ms > 0)) return Promise.resolve(p);
return Promise.race([Promise.resolve(p), new Promise(function (resolve) { setTimeout(function () { resolve(null);}, ms);})]);
}
function storageGet(key) {
try {
if (typeof Widget!== "undefined" && Widget.storage) return Widget.storage.get(key);
} catch (e) {}
return null;
}
function storageSet(key, val) {
try {
if (typeof Widget!== "undefined" && Widget.storage) Widget.storage.set(key, val);
} catch (e) {}
}
// 通用 HTTP：返回 {status, text, json}；失败抛错由调用方熔断
async function httpReq(opts) {
var reqBody = opts.body;
if (opts.bodyBytes) {
reqBody = "";
opts.bodyBytes.forEach(function (b) { reqBody += String.fromCharCode(b & 0xff); });
}
var res = await Widget.http.request({
url: opts.url,
method: opts.method || "GET",
headers: opts.headers || {},
body: reqBody,
bodyBytes: opts.bodyBytes,
timeout: opts.timeout || 12,
decodable: false
});
var text = "";
if (res && typeof res.data === "string") text = res.data;
else if (res && res.data!= null) text = JSON.stringify(res.data);
var json = null;
try { json = JSON.parse(text);} catch (e) {}
return {status: (res && res.statusCode) || 0, text: text, json: json, headers: (res && res.headers) || {}};
}
function qs(params) {
var parts = [];
for (var k in params) {
var v = params[k];
if (v!== null && v!== undefined && v!== "") parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(v)));
}
return parts.length? "?" + parts.join("&"): "";
}

// ===== TMDB 层：打分匹配 + 集数/真更新信息 =====
// 匹配打分沿用 dmghg 定版（名称精确100>别名精确90>名称前缀60>别名前缀50>名称包含30>别名包含20；
// 同分比匹配长度→年份→popularity→搜索序；动画 genre 优先仅在标题含动画语境时不启用，聚合站影视混合故去掉）。
var TMDB_MATCH_VERSION = 1;
var TMDB_NEG_TTL_MS = 7 * 24 * 3600 * 1000;
function tmdbAvailable() {
    try { return typeof Widget !== "undefined" && !!Widget.tmdb; } catch (e) { return false; }
}
function tmdbTierRaw(nameNorm, strippedNorm) {
    if (!nameNorm || !strippedNorm) return 9;
    if (nameNorm === strippedNorm) return 0;
    var shorter = Math.min(nameNorm.length, strippedNorm.length);
    if (shorter < 2) return 9;
    if (nameNorm.indexOf(strippedNorm) === 0 || strippedNorm.indexOf(nameNorm) === 0) return 1;
    if (nameNorm.indexOf(strippedNorm) >= 0 || strippedNorm.indexOf(nameNorm) >= 0) return 2;
    return 9;
}
function tmdbNameTier(nameNorm, strippedNorm) {
    var tier = tmdbTierRaw(nameNorm, strippedNorm);
    if (tier <= 2) return tier;
    var fa = String(nameNorm || "").replace(/[ⅰ-ⅹ]/g, "");
    var fb = String(strippedNorm || "").replace(/[ⅰ-ⅹ]/g, "");
    if (fa === nameNorm && fb === strippedNorm) return 9;
    var ft = tmdbTierRaw(fa, fb);
    return ft === 0 ? 1 : ft;
}
function tmdbTierScore(tier, isAlt) {
    if (tier === 0) return isAlt ? 90 : 100;
    if (tier === 1) return isAlt ? 50 : 60;
    if (tier === 2) return isAlt ? 20 : 30;
    return 0;
}
function tmdbScoreOf(nameNorm, strippedNorm, isAlt) {
    var tier = tmdbNameTier(nameNorm, strippedNorm);
    var score = tmdbTierScore(tier, isAlt);
    if (!(score > 0)) return {score: 0, len: 0};
    return {score: score, len: Math.min(String(nameNorm || "").length, strippedNorm.length)};
}
function tmdbResultName(r) { return String((r && (r.name || r.title)) || ""); }
function tmdbResultOrig(r) { return String((r && (r.original_name || r.original_title)) || ""); }
function tmdbResultDate(r) { return String((r && (r.first_air_date || r.release_date)) || ""); }
function tmdbNameScore(r, strippedNorm) {
    var a = tmdbScoreOf(normTitle(tmdbResultName(r)), strippedNorm, false);
    var b = tmdbScoreOf(normTitle(tmdbResultOrig(r)), strippedNorm, false);
    if (b.score > a.score || (b.score === a.score && b.len > a.len)) return b;
    return a;
}
function tmdbYearHit(r, yearHint) {
    if (!yearHint) return 0;
    return tmdbResultDate(r).slice(0, 4) === String(yearHint) ? 1 : 0;
}
function tmdbBetter(a, b) {
    if (a.score !== b.score) return a.score > b.score;
    if (a.len !== b.len) return a.len > b.len;
    if (a.yearHit !== b.yearHit) return a.yearHit > b.yearHit;
    var pa = Number(a.r && a.r.popularity) || 0, pb = Number(b.r && b.r.popularity) || 0;
    if (pa !== pb) return pa > pb;
    return a.idx < b.idx;
}
function pickTmdbMatch(results, strippedNorm, yearHint) {
    var best = null;
    (results || []).slice(0, 10).forEach(function (r, idx) {
        if (!r || !(Number(r.id) > 0)) return;
        if (r.media_type && r.media_type !== "tv" && r.media_type !== "movie") return;
        var s = tmdbNameScore(r, strippedNorm);
        if (!(s.score > 0)) return;
        var cand = {r: r, score: s.score, len: s.len, yearHit: tmdbYearHit(r, yearHint), idx: idx};
        if (!best || tmdbBetter(cand, best)) best = cand;
    });
    return best;
}
async function tmdbAltScore(r, strippedNorm) {
    var mediaType = r.media_type === "movie" ? "movie" : "tv";
    var resp = await Widget.tmdb.get(mediaType + "/" + r.id + "/alternative_titles", {params: {language: "zh-CN"}});
    var list = (resp && (resp.results || resp.titles)) || [];
    var best = {score: 0, len: 0};
    list.forEach(function (t) {
        var s = tmdbScoreOf(normTitle(t && t.title), strippedNorm, true);
        if (s.score > best.score || (s.score === best.score && s.len > best.len)) best = s;
    });
    return best;
}
function tmdbTitleCacheRead(key) {
    var c = storageGet("tmdbtitle:" + key);
    if (!c || typeof c !== "object") return null;
    if (c.v !== TMDB_MATCH_VERSION) return null;
    return c;
}
function tmdbTitleCacheWrite(key, m) {
    storageSet("tmdbtitle:" + key, m);
}
// 解析单个标题 → {id, mediaType, title, posterPath, backdropPath, firstDate, rating, overview, genreIds, popularity} 或 {id:0}
async function resolveTmdbTitle(title, yearHint) {
    var stripped = stripTitleSuffix(title);
    var key = normTitle(stripped);
    if (!key) return {id: 0};
    var cached = tmdbTitleCacheRead(key);
    if (cached) {
        if (cached.id > 0) return cached;
        if (Date.now() - (cached.ts || 0) < TMDB_NEG_TTL_MS) return cached;
    }
    if (!tmdbAvailable()) return {id: 0, _noTmdb: true};
    var resp = await Widget.tmdb.get("search/multi", {params: {query: stripped, language: "zh-CN", page: 1, include_adult: false}});
    var results = ((resp && resp.results) || []).filter(function (r) { return r && (r.media_type === "tv" || r.media_type === "movie"); });
    var best = pickTmdbMatch(results, key, yearHint);
    if (!best || best.score < 100) {
        // 别名轮：名称无精确命中时并行查前 5 候选别名（防前缀抢先，经验库第 4 节）
        var cands = results.slice(0, 5);
        var altScores = await runPool(cands.map(function (r) {
            return function () { return tmdbAltScore(r, key); };
        }), TMDB_CONCURRENCY);
        cands.forEach(function (r, idx) {
            var s = altScores[idx];
            if (!s || !(s.score > 0)) return;
            var cand = {r: r, score: s.score, len: s.len, yearHit: tmdbYearHit(r, yearHint), idx: idx};
            if (!best || tmdbBetter(cand, best)) best = cand;
        });
    }
    if (!best || best.score < 30) {
        var neg = {v: TMDB_MATCH_VERSION, id: 0, ts: Date.now()};
        tmdbTitleCacheWrite(key, neg);
        return neg;
    }
    var r = best.r;
    var m = {
        v: TMDB_MATCH_VERSION,
        id: Number(r.id),
        mediaType: r.media_type === "movie" ? "movie" : "tv",
        title: tmdbResultName(r) || stripped,
        posterPath: String(r.poster_path || ""),
        backdropPath: String(r.backdrop_path || ""),
        firstDate: tmdbResultDate(r),
        rating: (typeof r.vote_average === "number" && r.vote_average > 0) ? Math.round(r.vote_average * 10) / 10 : 0,
        overview: stripHtml(r.overview || ""),
        genreIds: Array.isArray(r.genre_ids) ? r.genre_ids : [],
        popularity: Number(r.popularity) || 0,
        score: best.score,
        ts: Date.now()
    };
    tmdbTitleCacheWrite(key, m);
    return m;
}
// 总集数三口径取大（13.7 定版）
function tmdbTotalEpisodes(info) {
    if (!info) return 0;
    var byNumber = Math.floor(Number(info.number_of_episodes) || 0);
    var bySeasons = 0;
    var counts = {};
    (Array.isArray(info.seasons) ? info.seasons : []).forEach(function (s) {
        var n = Math.floor(Number(s && s.season_number));
        var c = Math.floor(Number(s && s.episode_count));
        if (isFinite(n) && isFinite(c) && c >= 0) {
            counts[n] = c;
            if (n > 0) bySeasons += c;
        }
    });
    var byLast = 0;
    var last = info.last_episode_to_air;
    if (last) {
        var ls = Math.floor(Number(last.season_number));
        var le = Math.floor(Number(last.episode_number));
        if (isFinite(ls) && isFinite(le)) {
            byLast = le;
            for (var sn = 1; sn < ls; sn++) byLast += counts[sn] || 0;
        }
    }
    return Math.max(byNumber, bySeasons, byLast);
}
function seasonCountsOf(info) {
    var counts = {};
    (Array.isArray(info && info.seasons) ? info.seasons : []).forEach(function (s) {
        var n = Math.floor(Number(s && s.season_number));
        var c = Math.floor(Number(s && s.episode_count));
        if (isFinite(n) && n >= 0 && isFinite(c) && c >= 0) counts[n] = c;
    });
    return counts;
}
// TMDB 集数信息：当前集数按分集 air_date≤今天累计（与 Rex 原生历同口径）；
// 缓存 tmdbinfo:{id}：连载 12h / 完结 30d / 失败不缓存。
async function fetchTmdbInfo(m) {
    var id = Number(m && m.id);
    if (!(id > 0)) return null;
    if (m.mediaType === "movie") {
        return {id: id, mediaType: "movie", firstDate: m.firstDate || "", rating: m.rating || 0, genreIds: m.genreIds || [], cur: 0, total: 0, ended: true, hasNext: false, lastAir: m.firstDate || "", seasons: {}};
    }
    var ck = "tmdbinfo:" + id;
    var cached = storageGet(ck);
    if (cached && cached.ts) {
        var ttl = cached.ended ? 30 * 24 * 3600 * 1000 : 12 * 3600 * 1000;
        if (Date.now() - cached.ts < ttl) return cached;
    }
    if (!tmdbAvailable()) return cached || null;
    var info = await Widget.tmdb.get("tv/" + id, {params: {language: "zh-CN"}});
    if (!info || !info.id) return cached || null;
    var counts = seasonCountsOf(info);
    var total = tmdbTotalEpisodes(info);
    var ended = info.status === "Ended" || info.status === "Canceled";
    var hasNext = !!info.next_episode_to_air;
    var last = info.last_episode_to_air || null;
    var cur = 0, lastAir = "";
    if (last && Number(last.season_number) >= 0) {
        var ls = Math.floor(Number(last.season_number));
        // 累计 last 所在季之前各季 + 本季已播（分集日期口径，含当天集）
        var before = 0;
        for (var sn = 1; sn < ls; sn++) before += counts[sn] || 0;
        // 速度优化：不再逐部拉 season 分集表。cur = last_episode_to_air 累计；
        // next_episode_to_air 的 air_date 已到（含当天）时至少该集已播，同季直接推进到其集号，
        // 跨季则按分季计数推进；上游集数在 buildItem 取大兜底 TMDB 数据滞后。
        cur = before + Math.floor(Number(last.episode_number) || 0);
        lastAir = String(last.air_date || "");
        var nxt = info.next_episode_to_air || null;
        var today = todayStr();
        if (nxt && /^\d{4}-\d{2}-\d{2}$/.test(String(nxt.air_date || "")) && String(nxt.air_date) <= today) {
            var ns = Math.floor(Number(nxt.season_number));
            var ne = Math.floor(Number(nxt.episode_number) || 0);
            if (ns === ls && ne > 0) {
                cur = Math.max(cur, before + ne);
            } else if (ns > ls && ne > 0) {
                var beforeN = 0;
                for (var sn2 = 1; sn2 < ns; sn2++) beforeN += counts[sn2] || 0;
                cur = Math.max(cur, beforeN + ne);
            }
            if (String(nxt.air_date) > lastAir) lastAir = String(nxt.air_date);
        }
    }
    if (!ended && total > 0 && cur >= total && !hasNext) ended = true;
    var genreIds = m.genreIds || [];
    if (Array.isArray(info.genres) && info.genres.length) genreIds = info.genres.map(function (g) { return Number(g && g.id) || 0; }).filter(Boolean);
    var out = {
        id: id, mediaType: "tv",
        firstDate: String(info.first_air_date || m.firstDate || ""),
        rating: (typeof info.vote_average === "number" && info.vote_average > 0) ? Math.round(info.vote_average * 10) / 10 : (m.rating || 0),
        genreIds: genreIds,
        cur: cur, total: total, ended: ended, hasNext: hasNext,
        lastAir: lastAir, seasons: counts, ts: Date.now()
    };
    storageSet(ck, out);
    return out;
}
// 真更新判定：剧集连载中且最近分集在窗口内（或有下一集排期且最近集在 30 天内）；
// 电影以首映 90 天内为新片。已完结老剧资源重传不算真更新。
function isTrueUpdate(info) {
    if (!info) return false;
    if (info.mediaType === "movie") return daysAgo(info.firstDate) <= NEW_SHOW_WINDOW_DAYS;
    if (info.ended) return false;
    if (daysAgo(info.lastAir) <= TRUE_UPDATE_WINDOW_DAYS) return true;
    if (info.hasNext && daysAgo(info.lastAir) <= 30) return true;
    if (daysAgo(info.firstDate) <= TRUE_UPDATE_WINDOW_DAYS) return true;
    return false;
}
function isNewShow(info) {
    if (!info) return false;
    return daysAgo(info.firstDate) <= NEW_SHOW_WINDOW_DAYS;
}
function genreNamesOf(info) {
    var names = [];
    ((info && info.genreIds) || []).forEach(function (gid) {
        var n = TMDB_GENRE_NAMES[gid];
        if (n && names.indexOf(n) < 0) names.push(n);
    });
    return names;
}
function genreMatch(info, genreName) {
    var aliases = GENRE_ALIASES[genreName] || [genreName];
    var names = genreNamesOf(info);
    return names.some(function (n) { return aliases.indexOf(n) >= 0; });
}

// ===== 聚合池：多站拉取 → 去重 → TMDB 绑定 → 真更新过滤/排序 =====
// 站点适配器接口（SITES，见文件后部）：
//   {key, name, list(sort, page)->{items, hasMore}, search(kw, page), detail(id), play(line)}
// 归一化条目：{site, id, title, year, poster, updatedAt(ms), remark, hot, typeText}
function siteByKey(key) {
    for (var i = 0; i < SITES.length; i++) if (SITES[i].key === key) return SITES[i];
    return null;
}
async function fetchSiteList(site, sort, page) {
    try {
        var r = await raceTimeout(site.list(sort, page), SITE_TIMEOUT_MS);
        if (!r || !Array.isArray(r.items)) return {items: [], ok: false};
        return {items: r.items, ok: true};
    } catch (e) {
        return {items: [], ok: false};
    }
}
async function fetchSiteSearch(site, kw, page) {
    try {
        var r = await raceTimeout(site.search(kw, page), SITE_TIMEOUT_MS);
        if (!r || !Array.isArray(r.items)) return {items: [], ok: false};
        return {items: r.items, ok: true};
    } catch (e) {
        return {items: [], ok: false};
    }
}
// 跨站去重：归一化标题+年份合并，refs 收集各站条目
function dedupeCandidates(rawItems) {
    var map = {};
    var order = [];
    rawItems.forEach(function (it) {
        if (!it || !it.title) return;
        var k = normTitle(stripTitleSuffix(it.title)) + "|" + (it.year || "");
        if (!map[k]) {
            map[k] = {
                title: it.title, year: it.year || "", poster: it.poster || "",
                updatedAt: it.updatedAt || 0, hot: it.hot || 0, remark: it.remark || "",
                typeText: it.typeText || "", refs: []
            };
            order.push(k);
        }
        var c = map[k];
        c.refs.push({site: it.site, id: String(it.id), title: it.title, remark: it.remark || ""});
        if ((it.updatedAt || 0) > c.updatedAt) { c.updatedAt = it.updatedAt; c.remark = it.remark || c.remark; }
        if ((it.hot || 0) > c.hot) c.hot = it.hot;
        if (!c.poster && it.poster) c.poster = it.poster;
        if (!c.year && it.year) c.year = it.year;
    });
    return order.map(function (k) { return map[k]; });
}
function upstreamEpOf(cand) {
    var ep = 0;
    (cand.refs || []).forEach(function (r) {
        var e = parseUpstreamEp(r.remark);
        if (e > ep) ep = e;
    });
    if (!ep) ep = parseUpstreamEp(cand.remark);
    return ep;
}
// 构建聚合池：kind = latest|hot|genre|search；返回 {items:[built], builtAt, partial}
async function buildPool(kind, opt) {
    opt = opt || {};
    var raw = [];
    var okCount = 0;
    if (kind === "search") {
        var sres = await runPool(SITES.map(function (s) {
            return function () { return fetchSiteSearch(s, opt.keyword, 1); };
        }), SITES.length);
        sres.forEach(function (r) { if (r && r.ok) { okCount++; raw = raw.concat(r.items); } });
    } else {
        var sort = kind === "hot" ? "hot" : "update";
        // 速度优化：第 1、2 页同一波并行拉取（更新池需第二页凑候选，真更新过滤后仍有量）
        var listTasks = SITES.map(function (s) {
            return function () { return fetchSiteList(s, sort, 1); };
        });
        if (kind === "latest" || kind === "genre") {
            SITES.forEach(function (s) {
                listTasks.push(function () { return fetchSiteList(s, "update", 2); });
            });
        }
        var lres = await runPool(listTasks, listTasks.length);
        lres.forEach(function (r, i) {
            if (r && r.ok) { if (i < SITES.length) okCount++; raw = raw.concat(r.items); }
        });
    }
    var cands = dedupeCandidates(raw);
    if (kind === "hot") cands.sort(function (a, b) { return (b.hot - a.hot) || (b.updatedAt - a.updatedAt); });
    else if (kind === "search") cands.sort(function (a, b) { return (b.hot - a.hot) || (b.updatedAt - a.updatedAt); });
    else cands.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    cands = cands.slice(0, POOL_TMDB_MAX);
    // TMDB 绑定（并发 6）
    var matches = await runPool(cands.map(function (c) {
        return function () { return resolveTmdbTitle(c.title, c.year); };
    }), TMDB_CONCURRENCY);
    var enriched = [];
    cands.forEach(function (c, i) {
        var m = matches[i];
        enriched.push({cand: c, match: (m && m.id > 0) ? m : null});
    });
    // TMDB 二次去重：同 id 合并 refs
    var byTmdb = {};
    var merged = [];
    enriched.forEach(function (e) {
        if (e.match) {
            var k = e.match.mediaType + ":" + e.match.id;
            if (byTmdb[k]) {
                var t = byTmdb[k];
                t.cand.refs = t.cand.refs.concat(e.cand.refs);
                if (e.cand.updatedAt > t.cand.updatedAt) t.cand.updatedAt = e.cand.updatedAt;
                if (e.cand.hot > t.cand.hot) t.cand.hot = e.cand.hot;
                return;
            }
            byTmdb[k] = e;
        }
        merged.push(e);
    });
    // 集数信息（仅 tv）
    var infos = await runPool(merged.map(function (e) {
        return function () { return e.match ? fetchTmdbInfo(e.match) : Promise.resolve(null); };
    }), TMDB_CONCURRENCY);
    merged.forEach(function (e, i) {
        e.info = infos[i] || null;
        if (e.match && e.info) {
            storageSet("tmdbrefs:" + e.match.id, e.cand.refs);
        }
    });
    // 过滤与排序
    var list = merged;
    if (kind === "latest") {
        list = list.filter(function (e) { return e.info && isTrueUpdate(e.info); });
        list.sort(function (a, b) {
            var na = isNewShow(a.info) ? 1 : 0, nb = isNewShow(b.info) ? 1 : 0;
            if (nb !== na) return nb - na;
            var la = dateMs(a.info.lastAir), lb = dateMs(b.info.lastAir);
            if (lb !== la) return lb - la;
            return b.cand.updatedAt - a.cand.updatedAt;
        });
    } else if (kind === "genre") {
        list = list.filter(function (e) { return e.info && genreMatch(e.info, opt.genreName); });
        list.sort(function (a, b) {
            var la = a.info ? dateMs(a.info.lastAir) : 0, lb = b.info ? dateMs(b.info.lastAir) : 0;
            if (lb !== la) return lb - la;
            return b.cand.updatedAt - a.cand.updatedAt;
        });
    } else if (kind === "hot") {
        list.sort(function (a, b) {
            var pa = (a.match && a.match.popularity) || 0, pb = (b.match && b.match.popularity) || 0;
            return (b.cand.hot - a.cand.hot) || (pb - pa) || (b.cand.updatedAt - a.cand.updatedAt);
        });
    }
    if (opt.mediaKind && opt.mediaKind !== "all") {
        list = list.filter(function (e) { return e.match && e.match.mediaType === opt.mediaKind; });
    }
    var built = list.map(function (e) { return buildItem(e); });
    return {items: built, builtAt: Date.now(), partial: okCount < SITES.length, rawCount: raw.length, candCount: cands.length};
}
async function getPool(kind, opt) {
    opt = opt || {};
    var cacheKey = "pool:" + kind + ":" + (opt.genreName || "") + ":" + (opt.keyword || "") + ":" + (opt.mediaKind || "all") + ":" + todayStr();
    var cached = storageGet(cacheKey);
    if (cached && cached.builtAt) {
        var ttl = cached.partial ? 300000 : 1800000;
        if (Date.now() - cached.builtAt < ttl) return cached;
    }
    var pool = await buildPool(kind, opt);
    storageSet(cacheKey, pool);
    return pool;
}
function pageSlice(pool, page) {
    var p = Math.max(1, Math.floor(Number(page) || 1));
    var start = (p - 1) * PAGE_SIZE;
    return (pool.items || []).slice(start, start + PAGE_SIZE);
}
// ===== 条目构建（角标形态，13.8 定版）=====
function buildItem(e) {
    var cand = e.cand, m = e.match, info = e.info;
    if (!m) {
        var ref0 = cand.refs[0] || {site: "", id: ""};
        var link0 = "zhinian:" + ref0.site + ":" + encodeURIComponent(ref0.id);
        var item0 = {id: link0, type: "url", link: link0, mediaType: "tv", title: cand.title};
        if (cand.poster) item0.coverUrl = cand.poster;
        var sub0 = [];
        if (cand.year) sub0.push(cand.year);
        if (cand.remark) sub0.push(cleanText(cand.remark));
        if (sub0.length) item0.subtitle = sub0.join(" · ");
        if (cand.typeText) item0.genreTitle = cleanText(cand.typeText).replace(/[,，、\/]/g, ",");
        return item0;
    }
    var link = "zhinianair:" + m.mediaType + ":" + m.id;
    var item = {id: link, type: "url", link: link, mediaType: m.mediaType, title: m.title || cand.title};
    if (m.posterPath) item.posterPath = m.posterPath;
    else if (cand.poster) item.coverUrl = cand.poster;
    if (m.backdropPath) item.backdropPath = m.backdropPath;
    else if (m.posterPath) item.backdropPath = "https://image.tmdb.org/t/p/w780" + m.posterPath;
    else if (cand.poster) item.backdropPath = cand.poster;
    var firstDate = (info && info.firstDate) || m.firstDate || "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(firstDate)) item.releaseDate = firstDate;
    var rating = (info && info.rating) || m.rating || 0;
    if (rating > 0) item.rating = Math.round(rating * 10) / 10;
    var gnames = genreNamesOf(info || {genreIds: m.genreIds});
    // 集数（tv）：TMDB 分集日期口径为主，上游集数取大防时区慢一集；完结/总集数护栏见 13.7
    var epText = "", emitTotal = 0;
    if (m.mediaType === "tv" && info) {
        var cur = Math.max(info.cur || 0, upstreamEpOf(cand));
        var total = info.total || 0;
        var ended = !!info.ended;
        if (!ended && total > 0 && cur >= total && !info.hasNext) ended = true;
        if (ended && total > 0) cur = Math.max(cur, total);
        if (cur >= 1) epText = ended ? ("全" + cur + "集") : ("更新至" + cur + "集");
        else if (total > 0) epText = "共" + total + "集";
        if (epText) item.durationText = epText;
        var emit = total > 0 && !(cur >= 1 && total < cur) && !(cur >= 1 && total === cur && !ended);
        if (emit) emitTotal = total;
    }
    // 副标题：年份 · 单类型 · 评分
    var subParts = [];
    var year = parseYear(firstDate) || cand.year || "";
    if (year) subParts.push(year);
    if (gnames.length) subParts.push(gnames[0]);
    if (rating > 0) subParts.push((Math.round(rating * 10) / 10).toFixed(1));
    if (subParts.length) item.subtitle = subParts.join(" · ");
    // description：首行集数、次行首播、其后简介
    var lines = [];
    if (epText) lines.push(epText);
    if (item.releaseDate) lines.push("首播：" + item.releaseDate);
    var desc = m.overview || "";
    if (desc) lines.push(desc.length > 300 ? desc.slice(0, 300) : desc);
    if (lines.length) item.description = lines.join("\n");
    // genreTitle：类型...,★评分,总N集（逗号分隔，★在总集数前）
    var gt = gnames.slice();
    if (rating > 0) gt.push("★" + (Math.round(rating * 10) / 10).toFixed(1));
    if (emitTotal > 0) gt.push("总" + emitTotal + "集");
    if (gt.length) item.genreTitle = gt.join(",");
    return item;
}
// ===== 入口 =====
async function loadLatest(params) {
    params = params || {};
    var pool = await getPool("latest", {mediaKind: params.mediaKind || "all"});
    return pageSlice(pool, params.page);
}
async function loadHot(params) {
    params = params || {};
    var pool = await getPool("hot", {mediaKind: params.mediaKind || "all"});
    return pageSlice(pool, params.page);
}
async function loadGenre(params) {
    params = params || {};
    var pool = await getPool("genre", {genreName: params.genreName || "剧情"});
    return pageSlice(pool, params.page);
}
function extractKeyword(params) {
    var v = params && params.keyword;
    if (typeof v === "string") return v.trim();
    if (v && typeof v === "object") {
        var inner = v.keyword || v.value || v.text || "";
        return typeof inner === "string" ? inner.trim() : "";
    }
    return "";
}
async function search(params) {
    params = params || {};
    var kw = extractKeyword(params);
    if (!kw) return [];
    var pool = await getPool("search", {keyword: kw});
    return pageSlice(pool, params.page);
}

// ===== 详情 =====
async function loadDetail(link) {
    var s = String(link || "");
    var airM = s.match(/^zhinianair:(tv|movie):(\d+)$/);
    if (airM) return await loadAiringDetail(airM[1], airM[2]);
    var m = s.match(/^zhinian:([a-z0-9_]+):(.+)$/i);
    if (m) {
        var site = siteByKey(m[1]);
        if (!site) return [];
        var id = m[2];
        try { id = decodeURIComponent(id); } catch (e) {}
        var detail = await raceTimeout(site.detail(id), SITE_TIMEOUT_MS);
        if (!detail) return [];
        return buildSiteDetail(site, id, detail);
    }
    return [];
}
async function loadAiringDetail(mediaType, tmdbId) {
    var item = {id: Number(tmdbId), type: "tmdb", mediaType: mediaType || "tv"};
    if (tmdbAvailable()) {
        try {
            var info = await Widget.tmdb.get((mediaType === "movie" ? "movie/" : "tv/") + tmdbId, {params: {language: "zh-CN"}});
            if (info && (info.name || info.title)) {
                item.title = String(info.name || info.title || "");
                if (info.poster_path) item.posterPath = String(info.poster_path);
                if (info.backdrop_path) item.backdropPath = String(info.backdrop_path);
                var air = String(info.first_air_date || info.release_date || "");
                if (/^\d{4}-\d{2}-\d{2}$/.test(air)) item.releaseDate = air;
                if (typeof info.vote_average === "number" && info.vote_average > 0) item.rating = Math.round(info.vote_average * 10) / 10;
                var desc = stripHtml(info.overview || "");
                if (desc) item.description = desc.length > 300 ? desc.slice(0, 300) : desc;
                if (Array.isArray(info.genres) && info.genres.length) {
                    var gt = info.genres.map(function (g) { return String((g && g.name) || ""); }).filter(Boolean).join(",");
                    if (gt) item.genreTitle = gt;
                }
            }
        } catch (e) {}
    }
    return item;
}
function parseEpName(name) {
    var s = String(name || "");
    var se = s.match(/S(\d{1,2})\s*E(\d{1,3})/i);
    if (se) return {season: Number(se[1]), ep: Number(se[2])};
    var m = s.match(/第\s*(\d+)\s*(?:集|话|期|回)/);
    if (m) return {season: 0, ep: Number(m[1])};
    m = s.match(/^(\d{1,4})(?:\s|$|[-.、])/);
    if (m) return {season: 0, ep: Number(m[1])};
    m = s.match(/(\d{1,4})\s*(?:集|话|期)/);
    if (m) return {season: 0, ep: Number(m[1])};
    if (/(正片|全集|电影|HD|完结)/i.test(s)) return {season: 0, ep: 1, movie: true};
    return {season: 0, ep: 0};
}
function buildSiteDetail(site, id, detail) {
    var eps = Array.isArray(detail.episodes) ? detail.episodes : [];
    var episodeItems = eps.map(function (ep, i) {
        var parsed = parseEpName(ep.name);
        return {
            id: "zhinian_" + site.key + "_" + id + "-" + i,
            type: "url",
            title: cleanText(ep.name) || ("第" + (i + 1) + "集"),
            episode: parsed.ep || (i + 1),
            link: "zhinianplay:" + b64UrlEncodeUtf8(JSON.stringify({s: site.key, id: String(id), ep: String(ep.name || ""), lines: (ep.lines || []).map(function (l) { return {n: String(l.name || ""), u: String(l.url || ""), r: String(l.res || "")}; })}))
        };
    });
    episodeItems.forEach(function (ep, i) { ep._ord = i; });
    episodeItems.sort(function (a, b) {
        if (b.episode !== a.episode) return b.episode - a.episode;
        return b._ord - a._ord;
    });
    episodeItems.forEach(function (ep) { delete ep._ord; });
    var year = parseYear(detail.year);
    var out = {
        id: "zhinian_" + site.key + "_" + String(id),
        type: "url",
        link: "zhinian:" + site.key + ":" + encodeURIComponent(String(id)),
        title: String(detail.title || ""),
        description: stripHtml(detail.desc || ""),
        backdropPaths: detail.poster ? [String(detail.poster)] : [],
        releaseDate: year ? year + "-01-01" : "",
        genreTitle: cleanText(detail.typeText || "").replace(/[,，、\/]/g, ","),
        episodeItems: episodeItems
    };
    if (detail.poster) out.coverUrl = String(detail.poster);
    return out;
}
// ===== 播放资源 =====
// 资源过滤：只留 1080p/4K；无法识别分辨率保留排后并注明；720p 及以下不展示。
function filterAndSortResources(list) {
    var kept = (list || []).filter(function (r) { return r && r.url && detectRes(r._resText || (r.name + " " + r.url)) !== "low"; });
    kept.forEach(function (r) {
        var res = detectRes(r._resText || (r.name + " " + r.url));
        r._res = res;
        if (res === "unknown") r.description = ((r.description ? r.description + " · " : "") + "分辨率未标注");
    });
    kept.sort(function (a, b) { return resRank(a._res) - resRank(b._res); });
    kept.forEach(function (r) { delete r._res; delete r._resText; });
    return kept;
}
async function resolveLines(site, lines) {
    var out = [];
    var tasks = (lines || []).map(function (l) {
        return async function () {
            var url = String(l.u || l.url || "");
            if (!url) return null;
            var playedRes = "";
            if (site.play && !/\.(m3u8|mp4|mkv|flv|ts)(\?|$)/i.test(url)) {
                var played = await raceTimeout(site.play({name: l.n || l.name || "", url: url}), 12000);
                if (played && played.url) { url = played.url; playedRes = String(played.res || ""); }
                else if (typeof played === "string") url = played;
                else return null;
            }
            return {
                name: site.name + (l.n || l.name ? " · " + cleanText(l.n || l.name) : ""),
                url: url,
                description: "",
                playerType: "app",
                _resText: playedRes + " " + (l.r || "") + " " + (l.n || l.name || "") + " " + url
            };
        };
    });
    var res = await runPool(tasks, TMDB_CONCURRENCY);
    res.forEach(function (r) { if (r) out.push(r); });
    return out;
}
function matchEpisode(episodes, season, episode, seasonCounts) {
    if (!episodes || !episodes.length) return null;
    var parsed = episodes.map(function (ep) { return {ep: ep, p: parseEpName(ep.name)}; });
    // 1) SxxEyy 精确
    for (var i = 0; i < parsed.length; i++) {
        if (parsed[i].p.season === season && parsed[i].p.ep === episode) return parsed[i].ep;
    }
    // 2) 累计集号
    var cum = episode;
    if (seasonCounts && season > 1) {
        cum = episode;
        for (var sn = 1; sn < season; sn++) cum += seasonCounts[sn] || 0;
        for (var j = 0; j < parsed.length; j++) {
            if (parsed[j].p.season === 0 && parsed[j].p.ep === cum) return parsed[j].ep;
        }
    }
    // 3) 直接集号（单季站或第一季）
    for (var k = 0; k < parsed.length; k++) {
        if (parsed[k].p.ep === episode && (parsed[k].p.season === 0 || parsed[k].p.season === season)) return parsed[k].ep;
    }
    // 4) 位置兜底：集名无数字（如 AniCh 集标题）时按升序位置取集
    var anyNumbered = parsed.some(function (x) { return x.p.ep > 0; });
    if (!anyNumbered) {
        var cumIdx = episode;
        if (seasonCounts && season > 1) {
            cumIdx = episode;
            for (var sn2 = 1; sn2 < season; sn2++) cumIdx += seasonCounts[sn2] || 0;
        }
        if (cumIdx >= 1 && cumIdx <= episodes.length) return episodes[cumIdx - 1];
    }
    return null;
}
async function resourcesForTmdb(tmdbId, mediaType, seriesName, season, episode) {
    var refs = storageGet("tmdbrefs:" + tmdbId);
    if (!Array.isArray(refs) || !refs.length) {
        // 回退：跨站搜索标题匹配
        var kw = seriesName || "";
        if (!kw && tmdbAvailable() && tmdbId) {
            try {
                var info = await Widget.tmdb.get((mediaType === "movie" ? "movie/" : "tv/") + tmdbId, {params: {language: "zh-CN"}});
                kw = String((info && (info.name || info.title)) || "");
            } catch (e) {}
        }
        if (!kw) return [];
        var sres = await runPool(SITES.map(function (s) {
            return function () { return fetchSiteSearch(s, kw, 1); };
        }), SITES.length);
        var raw = [];
        sres.forEach(function (r) { if (r && r.ok) raw = raw.concat(r.items); });
        var cands = dedupeCandidates(raw);
        var kwNorm = normTitle(stripTitleSuffix(kw));
        refs = [];
        cands.forEach(function (c) {
            var s = tmdbScoreOf(normTitle(stripTitleSuffix(c.title)), kwNorm, false);
            if (s.score >= 50) refs = refs.concat(c.refs);
        });
        if (refs.length) storageSet("tmdbrefs:" + tmdbId, refs);
    }
    if (!refs.length) return [];
    var seasonCounts = null;
    var cachedInfo = storageGet("tmdbinfo:" + tmdbId);
    if (cachedInfo && cachedInfo.seasons) seasonCounts = cachedInfo.seasons;
    var detailTasks = refs.slice(0, 8).map(function (ref) {
        return async function () {
            var site = siteByKey(ref.site);
            if (!site) return null;
            var detail = await raceTimeout(site.detail(ref.id), SITE_TIMEOUT_MS);
            if (!detail || !Array.isArray(detail.episodes)) return null;
            var ep = null;
            if (mediaType === "movie") ep = detail.episodes[0] || null;
            else ep = matchEpisode(detail.episodes, season || 1, episode || 1, seasonCounts);
            if (!ep) return null;
            return resolveLines(site, ep.lines || []);
        };
    });
    var results = await runPool(detailTasks, TMDB_CONCURRENCY);
    var all = [];
    results.forEach(function (r) { if (Array.isArray(r)) all = all.concat(r); });
    return filterAndSortResources(all);
}
async function loadResource(params) {
    params = params || {};
    try {
        var link = String(params.link || "");
        var pm = link.match(/^zhinianplay:(.+)$/);
        if (pm) {
            var payload = null;
            try { payload = JSON.parse(b64UrlDecodeToUtf8(pm[1])); } catch (e) {}
            if (!payload) return [];
            var site = siteByKey(payload.s);
            if (!site) return [];
            var lines = payload.lines || [];
            if (!lines.length) {
                var detail = await raceTimeout(site.detail(payload.id), SITE_TIMEOUT_MS);
                if (detail && Array.isArray(detail.episodes)) {
                    var ep = detail.episodes.filter(function (x) { return String(x.name || "") === String(payload.ep || ""); })[0] || detail.episodes[0];
                    if (ep) lines = (ep.lines || []).map(function (l) { return {n: l.name, u: l.url, r: l.res}; });
                }
            }
            var resolved = await resolveLines(site, lines);
            return filterAndSortResources(resolved);
        }
        var airM = link.match(/^zhinianair:(tv|movie):(\d+)$/);
        var tmdbId = Number(params.tmdbId || params.tmdb_id || (airM ? airM[2] : 0)) || 0;
        var mediaType = String(params.type || params.mediaType || (airM ? airM[1] : "") || "tv");
        if (mediaType !== "movie") mediaType = "tv";
        var season = Math.floor(Number(params.season) || 1);
        var episode = Math.floor(Number(params.episode) || 1);
        var seriesName = String(params.seriesName || params.title || "");
        if (tmdbId > 0) return await resourcesForTmdb(tmdbId, mediaType, seriesName, season, episode);
        return [];
    } catch (e) {
        return [];
    }
}


// ===== MD5 / AES（自 dmghg 复用）=====

// ===== MD5 =====
var MD5_K = [
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391
];
var MD5_S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
];
function md5hex(str) {
    var msg = utf8Encode(str);
    var origLen = msg.length;
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    var bitLenLo = (origLen << 3) >>> 0;
    var bitLenHi = Math.floor(origLen / 536870912) >>> 0;
    msg.push(bitLenLo & 0xff, (bitLenLo >> 8) & 0xff, (bitLenLo >> 16) & 0xff, (bitLenLo >> 24) & 0xff);
    msg.push(bitLenHi & 0xff, (bitLenHi >> 8) & 0xff, (bitLenHi >> 16) & 0xff, (bitLenHi >> 24) & 0xff);
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    function rotl(x, n) { return ((x << n) | (x >>> (32 - n))) | 0; }
    for (var chunk = 0; chunk < msg.length; chunk += 64) {
        var M = [];
        for (var j = 0; j < 16; j++) {
            var o = chunk + j * 4;
            M[j] = (msg[o] | (msg[o + 1] << 8) | (msg[o + 2] << 16) | (msg[o + 3] << 24)) | 0;
        }
        var A = a0, B = b0, C = c0, D = d0;
        for (var i = 0; i < 64; i++) {
            var F, g;
            if (i < 16) { F = (B & C) | (~B & D); g = i; }
            else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
            else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
            else { F = C ^ (B | ~D); g = (7 * i) % 16; }
            F = (F + A + MD5_K[i] + M[g]) | 0;
            A = D; D = C; C = B;
            B = (B + rotl(F, MD5_S[i])) | 0;
        }
        a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
    }
    function wordHex(w) {
        var s = "";
        for (var k = 0; k < 4; k++) s += ("0" + ((w >> (k * 8)) & 0xff).toString(16)).slice(-2);
        return s;
    }
    return wordHex(a0) + wordHex(b0) + wordHex(c0) + wordHex(d0);
}

// ===== AES (CBC, PKCS7) =====
var AES_SBOX = [
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
];
var AES_INV_SBOX = [
    0x52,0x09,0x6a,0xd5,0x30,0x36,0xa5,0x38,0xbf,0x40,0xa3,0x9e,0x81,0xf3,0xd7,0xfb,
    0x7c,0xe3,0x39,0x82,0x9b,0x2f,0xff,0x87,0x34,0x8e,0x43,0x44,0xc4,0xde,0xe9,0xcb,
    0x54,0x7b,0x94,0x32,0xa6,0xc2,0x23,0x3d,0xee,0x4c,0x95,0x0b,0x42,0xfa,0xc3,0x4e,
    0x08,0x2e,0xa1,0x66,0x28,0xd9,0x24,0xb2,0x76,0x5b,0xa2,0x49,0x6d,0x8b,0xd1,0x25,
    0x72,0xf8,0xf6,0x64,0x86,0x68,0x98,0x16,0xd4,0xa4,0x5c,0xcc,0x5d,0x65,0xb6,0x92,
    0x6c,0x70,0x48,0x50,0xfd,0xed,0xb9,0xda,0x5e,0x15,0x46,0x57,0xa7,0x8d,0x9d,0x84,
    0x90,0xd8,0xab,0x00,0x8c,0xbc,0xd3,0x0a,0xf7,0xe4,0x58,0x05,0xb8,0xb3,0x45,0x06,
    0xd0,0x2c,0x1e,0x8f,0xca,0x3f,0x0f,0x02,0xc1,0xaf,0xbd,0x03,0x01,0x13,0x8a,0x6b,
    0x3a,0x91,0x11,0x41,0x4f,0x67,0xdc,0xea,0x97,0xf2,0xcf,0xce,0xf0,0xb4,0xe6,0x73,
    0x96,0xac,0x74,0x22,0xe7,0xad,0x35,0x85,0xe2,0xf9,0x37,0xe8,0x1c,0x75,0xdf,0x6e,
    0x47,0xf1,0x1a,0x71,0x1d,0x29,0xc5,0x89,0x6f,0xb7,0x62,0x0e,0xaa,0x18,0xbe,0x1b,
    0xfc,0x56,0x3e,0x4b,0xc6,0xd2,0x79,0x20,0x9a,0xdb,0xc0,0xfe,0x78,0xcd,0x5a,0xf4,
    0x1f,0xdd,0xa8,0x33,0x88,0x07,0xc7,0x31,0xb1,0x12,0x10,0x59,0x27,0x80,0xec,0x5f,
    0x60,0x51,0x7f,0xa9,0x19,0xb5,0x4a,0x0d,0x2d,0xe5,0x7a,0x9f,0x93,0xc9,0x9c,0xef,
    0xa0,0xe0,0x3b,0x4d,0xae,0x2a,0xf5,0xb0,0xc8,0xeb,0xbb,0x3c,0x83,0x53,0x99,0x61,
    0x17,0x2b,0x04,0x7e,0xba,0x77,0xd6,0x26,0xe1,0x69,0x14,0x63,0x55,0x21,0x0c,0x7d
];
var AES_RCON = [0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36,0x6c,0xd8,0xab,0x4d];

function aesExpandKey(key) {
    var Nk = key.length / 4;
    var Nr = Nk + 6;
    var w = [];
    var i;
    for (i = 0; i < Nk * 4; i++) w[i] = key[i] & 0xff;
    for (i = Nk; i < 4 * (Nr + 1); i++) {
        var t0 = w[(i - 1) * 4], t1 = w[(i - 1) * 4 + 1], t2 = w[(i - 1) * 4 + 2], t3 = w[(i - 1) * 4 + 3];
        if (i % Nk === 0) {
            var r = t0;
            t0 = AES_SBOX[t1] ^ AES_RCON[i / Nk - 1];
            t1 = AES_SBOX[t2];
            t2 = AES_SBOX[t3];
            t3 = AES_SBOX[r];
        } else if (Nk > 6 && i % Nk === 4) {
            t0 = AES_SBOX[t0]; t1 = AES_SBOX[t1]; t2 = AES_SBOX[t2]; t3 = AES_SBOX[t3];
        }
        w[i * 4] = w[(i - Nk) * 4] ^ t0;
        w[i * 4 + 1] = w[(i - Nk) * 4 + 1] ^ t1;
        w[i * 4 + 2] = w[(i - Nk) * 4 + 2] ^ t2;
        w[i * 4 + 3] = w[(i - Nk) * 4 + 3] ^ t3;
    }
    return {w: w, Nr: Nr};
}
function aesXtime(x) { return ((x << 1) ^ ((x & 0x80) ? 0x1b : 0)) & 0xff; }
function aesMul(a, b) {
    var r = 0;
    while (b) { if (b & 1) r ^= a; a = aesXtime(a); b >>= 1; }
    return r & 0xff;
}
// MixColumns 乘法查表 (2/3/9/11/13/14), 避免逐位乘法
var AES_MUL = {};
[2, 3, 9, 11, 13, 14].forEach(function (c) {
    var t = [];
    for (var x = 0; x < 256; x++) t[x] = aesMul(x, c);
    AES_MUL[c] = t;
});
function aesAddRoundKey(s, w, round) {
    for (var i = 0; i < 16; i++) s[i] ^= w[round * 16 + i];
}
function aesEncryptBlock(block, ek) {
    var s = block.slice(0, 16);
    var Nr = ek.Nr, w = ek.w;
    aesAddRoundKey(s, w, 0);
    for (var round = 1; round < Nr; round++) {
        var i;
        for (i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
        var t = s.slice();
        for (i = 0; i < 4; i++) for (var r2 = 0; r2 < 4; r2++) s[r2 + i * 4] = t[r2 + ((i + r2) % 4) * 4];
        for (i = 0; i < 4; i++) {
            var a0 = s[i * 4], a1 = s[i * 4 + 1], a2 = s[i * 4 + 2], a3 = s[i * 4 + 3];
            s[i * 4] = AES_MUL[2][a0] ^ AES_MUL[3][a1] ^ a2 ^ a3;
            s[i * 4 + 1] = a0 ^ AES_MUL[2][a1] ^ AES_MUL[3][a2] ^ a3;
            s[i * 4 + 2] = a0 ^ a1 ^ AES_MUL[2][a2] ^ AES_MUL[3][a3];
            s[i * 4 + 3] = AES_MUL[3][a0] ^ a1 ^ a2 ^ AES_MUL[2][a3];
        }
        aesAddRoundKey(s, w, round);
    }
    for (var j = 0; j < 16; j++) s[j] = AES_SBOX[s[j]];
    var t2 = s.slice();
    for (var c = 0; c < 4; c++) for (var r3 = 0; r3 < 4; r3++) s[r3 + c * 4] = t2[r3 + ((c + r3) % 4) * 4];
    aesAddRoundKey(s, w, Nr);
    return s;
}
function aesDecryptBlock(block, ek) {
    var s = block.slice(0, 16);
    var Nr = ek.Nr, w = ek.w;
    aesAddRoundKey(s, w, Nr);
    for (var round = Nr - 1; round >= 1; round--) {
        var t = s.slice();
        for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) s[r + c * 4] = t[r + ((c - r + 4) % 4) * 4];
        for (var i = 0; i < 16; i++) s[i] = AES_INV_SBOX[s[i]];
        aesAddRoundKey(s, w, round);
        for (var col = 0; col < 4; col++) {
            var a0 = s[col * 4], a1 = s[col * 4 + 1], a2 = s[col * 4 + 2], a3 = s[col * 4 + 3];
            s[col * 4] = AES_MUL[14][a0] ^ AES_MUL[11][a1] ^ AES_MUL[13][a2] ^ AES_MUL[9][a3];
            s[col * 4 + 1] = AES_MUL[9][a0] ^ AES_MUL[14][a1] ^ AES_MUL[11][a2] ^ AES_MUL[13][a3];
            s[col * 4 + 2] = AES_MUL[13][a0] ^ AES_MUL[9][a1] ^ AES_MUL[14][a2] ^ AES_MUL[11][a3];
            s[col * 4 + 3] = AES_MUL[11][a0] ^ AES_MUL[13][a1] ^ AES_MUL[9][a2] ^ AES_MUL[14][a3];
        }
    }
    var t2 = s.slice();
    for (var c2 = 0; c2 < 4; c2++) for (var r2 = 0; r2 < 4; r2++) s[r2 + c2 * 4] = t2[r2 + ((c2 - r2 + 4) % 4) * 4];
    for (var j = 0; j < 16; j++) s[j] = AES_INV_SBOX[s[j]];
    aesAddRoundKey(s, w, 0);
    return s;
}
function aesCbcEncrypt(plainBytes, keyBytes, ivBytes) {
    var ek = aesExpandKey(keyBytes);
    var pad = 16 - (plainBytes.length % 16);
    var data = plainBytes.slice();
    for (var i = 0; i < pad; i++) data.push(pad);
    var out = [];
    var prev = ivBytes.slice(0, 16);
    for (var off = 0; off < data.length; off += 16) {
        var block = [];
        for (var j = 0; j < 16; j++) block.push(data[off + j] ^ prev[j]);
        var enc = aesEncryptBlock(block, ek);
        for (var k = 0; k < 16; k++) out.push(enc[k]);
        prev = enc;
    }
    return out;
}
function aesCbcDecrypt(cipherBytes, keyBytes, ivBytes) {
    var ek = aesExpandKey(keyBytes);
    var out = [];
    var prev = ivBytes.slice(0, 16);
    for (var off = 0; off + 16 <= cipherBytes.length; off += 16) {
        var block = cipherBytes.slice(off, off + 16);
        var dec = aesDecryptBlock(block, ek);
        for (var j = 0; j < 16; j++) out.push(dec[j] ^ prev[j]);
        prev = block;
    }
    if (out.length) {
        var pad = out[out.length - 1];
        if (pad >= 1 && pad <= 16 && pad <= out.length) {
            var ok = true;
            for (var k = out.length - pad; k < out.length; k++) if (out[k] !== pad) ok = false;
            if (ok) out = out.slice(0, out.length - pad);
        }
    }
    return out;
}
function aesEncryptB64(plain, keyStr, ivStr) {
    return b64Encode(aesCbcEncrypt(utf8Encode(plain), utf8Encode(keyStr), utf8Encode(ivStr)));
}
function aesDecryptB64ToUtf8(b64, keyBytes, ivBytes) {
    return utf8Decode(aesCbcDecrypt(b64Decode(b64), keyBytes, ivBytes));
}

// ===== SHA1（纯 JS）=====
function sha1hex(str) {
    var bytes = utf8Encode(str);
    var ml = bytes.length;
    var bitLenHi = Math.floor(ml / 0x20000000);
    var bitLenLo = (ml << 3) >>> 0;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    bytes.push((bitLenHi >>> 24) & 0xff, (bitLenHi >>> 16) & 0xff, (bitLenHi >>> 8) & 0xff, bitLenHi & 0xff);
    bytes.push((bitLenLo >>> 24) & 0xff, (bitLenLo >>> 16) & 0xff, (bitLenLo >>> 8) & 0xff, bitLenLo & 0xff);
    var h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
    function rol(x, n) { return ((x << n) | (x >>> (32 - n))) >>> 0; }
    var w = new Array(80);
    for (var i = 0; i < bytes.length; i += 64) {
        for (var t = 0; t < 16; t++) w[t] = ((bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3]) >>> 0;
        for (var t2 = 16; t2 < 80; t2++) w[t2] = rol((w[t2 - 3] ^ w[t2 - 8] ^ w[t2 - 14] ^ w[t2 - 16]) >>> 0, 1);
        var a = h0, b = h1, c = h2, d = h3, e = h4;
        for (var t3 = 0; t3 < 80; t3++) {
            var f, k;
            if (t3 < 20) { f = (b & c) | ((~b) & d); k = 0x5A827999; }
            else if (t3 < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
            else if (t3 < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
            else { f = b ^ c ^ d; k = 0xCA62C1D6; }
            var tmp = (rol(a, 5) + f + e + k + w[t3]) >>> 0;
            e = d; d = c; c = rol(b, 30); b = a; a = tmp;
        }
        h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    function hx(x) { var s = x.toString(16); while (s.length < 8) s = "0" + s; return s; }
    return hx(h0) + hx(h1) + hx(h2) + hx(h3) + hx(h4);
}
// AES-128-ECB 加密/解密（PKCS7），base64 出入
function aesEcbEncryptB64(plain, keyStr) {
    var keyBytes = utf8Encode(keyStr).slice(0, 16);
    var ek = aesExpandKey(keyBytes);
    var data = utf8Encode(plain);
    var pad = 16 - (data.length % 16);
    for (var i = 0; i < pad; i++) data.push(pad);
    var out = [];
    for (var j = 0; j < data.length; j += 16) {
        var enc = aesEncryptBlock(data.slice(j, j + 16), ek);
        for (var k = 0; k < 16; k++) out.push(enc[k]);
    }
    return b64Encode(out);
}
function aesEcbDecryptB64(b64, keyStr) {
    var keyBytes = utf8Encode(keyStr).slice(0, 16);
    var ek = aesExpandKey(keyBytes);
    var data = b64Decode(b64);
    var out = [];
    for (var j = 0; j + 16 <= data.length; j += 16) {
        var dec = aesDecryptBlock(data.slice(j, j + 16), ek);
        for (var k = 0; k < 16; k++) out.push(dec[k]);
    }
    if (out.length) {
        var pad = out[out.length - 1];
        if (pad > 0 && pad <= 16) out = out.slice(0, out.length - pad);
    }
    return utf8Decode(out);
}
function aesCbcEncryptHex(plain, keyStr, ivStr) {
    var cipher = aesCbcEncrypt(utf8Encode(plain), utf8Encode(keyStr).slice(0, 16), utf8Encode(ivStr).slice(0, 16));
    var hex = "";
    cipher.forEach(function (b) { hex += (b < 16 ? "0" : "") + b.toString(16); });
    return hex;
}

// ===== 站点适配器（由 dist_5 协议提取填充）=====

// ===== 站点适配器 =====
// 瓜子（网页通道，无认证）：POST JSON haiwaiapi.1fc8ab0.com/Pc
var GZ_BASE = "https://haiwaiapi.1fc8ab0.com/Pc";
var GZ_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Referer": "https://gz360.tv/",
    "Origin": "https://gz360.tv",
    "Content-Type": "application/json"
};
async function gzPost(path, body) {
    var r = await httpReq({url: GZ_BASE + path, method: "POST", headers: GZ_HEADERS, body: JSON.stringify(body || {})});
    if (!r.json || Number(r.json.code) !== 200) throw new Error("guazi code " + (r.json && r.json.code));
    return r.json.data;
}
function gzRemark(v) {
    var cont = String(v.vod_continu || "");
    var total = Number(v.d_total) || 0;
    var ended = !!v.is_end;
    if (v.new_continue) return String(v.new_continue);
    if (cont && !/^\d+$/.test(cont)) return cont;
    var n = Number(cont) || 0;
    var unit = String(v.t_id) === "3" ? "期" : "集";
    if (ended) return "全" + (total || n) + unit;
    if (n > 0) return "更新至" + n + unit;
    return String(v.vod_title || "");
}
function gzMapItem(v) {
    return {
        site: "guazi", id: String(v.vod_id), title: String(v.vod_name || ""),
        year: parseYear(v.vod_year || v.vod_filmtime), poster: String(v.vod_pic || ""),
        updatedAt: dateMs(v.vod_addtime) || 0, remark: gzRemark(v),
        hot: Number(v.vod_scroe) || 0, typeText: String(v.d_type || "")
    };
}
var guaziSite = {
    key: "guazi", name: "瓜子",
    list: async function (sort, page) {
        var sortVal = sort === "hot" ? "d_score" : "d_addtime";
        var data = await gzPost("/Search/GetConditionList", {tid: "0", "class": "0", area: "0", year: "0", sort: sortVal, keywords: "", page: page || 1, pageSize: 20});
        var list = (data && data.list) || [];
        return {items: list.map(gzMapItem), hasMore: list.length >= 20};
    },
    search: async function (kw, page) {
        var data = await gzPost("/Search/GetConditionList", {tid: "0", "class": "0", area: "0", year: "0", sort: "d_addtime", keywords: kw, page: page || 1, pageSize: 20});
        var list = (data && data.list) || [];
        return {items: list.map(gzMapItem), hasMore: list.length >= 20};
    },
    detail: async function (id) {
        var info = await gzPost("/Resource/GetVodInfo", {vod_id: id});
        var v = (info && info.vodInfo) || {};
        var pl = await gzPost("/Resource/GetOnePlayList", {vod_id: id, page: 1, pageSize: 0});
        var urls = ((pl && pl.urls) || []).filter(function (u) { return !(u.isApp === true || u.isApp === 1 || u.isApp === "1"); });
        var byName = {};
        var eps = [];
        urls.forEach(function (u) {
            var name = String(u.name || "");
            if (!byName[name]) { byName[name] = {name: name, lines: []}; eps.push(byName[name]); }
            byName[name].lines.push({name: "瓜子网页", url: String(u.url || ""), res: String(u.resolution || "")});
        });
        return {
            title: String(v.vod_name || ""), year: parseYear(v.vod_year), poster: String(v.pic || ""),
            desc: stripHtml(v.vod_use_content || v.vod_content || ""), typeText: String(v.d_type || ""),
            episodes: eps
        };
    },
    play: null
};
// 金牌：明文 GET + MD5→SHA1 签名头；播放 URL 绑 IP，现取现用
var JP_BASE = "https://m.vv3nwjk.com";
var JP_KEY = "cb808529bae6b6be45ecfab29a4889bc";
var JP_UA = "Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.91 Mobile Safari/537.36";
function jpEq(obj) {
    var parts = [];
    for (var k in obj) {
        var v = obj[k];
        if (v !== null && v !== undefined && v !== "") parts.push(k + "=" + v);
    }
    return parts.join("&");
}
async function jpGet(path, params) {
    var t = String(Date.now());
    var signed = {};
    for (var k in params) signed[k] = params[k];
    signed.key = JP_KEY;
    signed.t = t;
    var sign = sha1hex(md5hex(jpEq(signed)));
    var url = JP_BASE + path + "?" + jpEq(params);
    var r = await httpReq({url: url, headers: {"User-Agent": JP_UA, "Referer": JP_BASE + "/", "t": t, "sign": sign}});
    if (!r.json || Number(r.json.code) !== 200) throw new Error("jinpai code " + (r.json && r.json.code));
    return r.json.data;
}
function jpRemark(v) {
    if (v.vodRemarks) return String(v.vodRemarks);
    var serial = Number(v.vodSerial) || 0;
    var total = Number(v.vodTotal) || 0;
    if (Number(v.vodIsend) === 1 && (total || serial)) return "全" + (total || serial) + "集";
    if (serial > 0) return "更新至" + serial + "集";
    return "";
}
function jpMapItem(v) {
    return {
        site: "jinpai", id: String(v.vodId), title: String(v.vodName || ""),
        year: parseYear(v.vodYear || v.vodPubdate), poster: String(v.vodPic || ""),
        updatedAt: v.vodTimeAdd ? Number(v.vodTimeAdd) * 1000 : (Number(v.vodUpdated) ? Date.now() : 0),
        remark: jpRemark(v), hot: Number(v.vodHits) || Number(v.vodDoubanScore) || 0,
        typeText: String(v.vodClass || "")
    };
}
var jinpaiSite = {
    key: "jinpai", name: "金牌",
    list: async function (sort, page) {
        var sortVal = sort === "hot" ? "3" : "2";
        var mk = function (type1) { return {area: "", lang: "", pageNum: String(page || 1), pageSize: "30", sort: sortVal, sortBy: "1", type: "", type1: type1, v_class: "", year: ""}; };
        var results = await Promise.all([
            jpGet("/api/mw-movie/anonymous/video/list", mk("2")).catch(function () { return null; }),
            jpGet("/api/mw-movie/anonymous/video/list", mk("1")).catch(function () { return null; }),
            jpGet("/api/mw-movie/anonymous/video/list", mk("4")).catch(function () { return null; })
        ]);
        var items = [];
        var hasMore = false;
        results.forEach(function (data) {
            var list = (data && data.list) || [];
            if (list.length >= 30) hasMore = true;
            list.forEach(function (v) { items.push(jpMapItem(v)); });
        });
        if (!items.length) throw new Error("jinpai list empty");
        return {items: items, hasMore: hasMore};
    },
    search: async function (kw, page) {
        var data = await jpGet("/api/mw-movie/anonymous/video/searchByWordPageable", {keyword: kw, pageNum: String(page || 1), pageSize: "30"});
        var list = (data && data.list) || [];
        return {items: list.map(jpMapItem), hasMore: list.length >= 30};
    },
    detail: async function (id) {
        var v = await jpGet("/api/mw-movie/anonymous/video/detail", {id: id});
        var eps = ((v && v.episodeList) || []).map(function (e) {
            return {name: "第" + String(e.name || e.nid) + "集", lines: [{name: String(v.sourceName || "金牌线路"), url: "jinpaiplay:" + id + ":" + e.nid, res: ""}]};
        });
        return {
            title: String((v && v.vodName) || ""), year: parseYear(v && (v.vodYear || v.vodPubdate)),
            poster: String((v && v.vodPic) || ""), desc: stripHtml((v && v.vodContent) || ""),
            typeText: String((v && v.vodClass) || ""), episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^jinpaiplay:(\d+):(\d+)$/);
        if (!m) return null;
        var data = await jpGet("/api/mw-movie/anonymous/v2/video/episode/url", {clientType: "3", id: m[1], nid: m[2]});
        var list = (data && data.list) || [];
        var best = null;
        list.forEach(function (x) {
            var res = Number(x.resolution) || 0;
            if (!best || res > (Number(best.resolution) || 0)) best = x;
        });
        if (!best || !best.url) return null;
        return {url: String(best.url), res: String(best.resolution || "")};
    }
};

// ===== Protobuf 通用解析（wire format）=====
function pbParse(bytes) {
    var fields = {};
    var pos = 0;
    function readVarint() {
        var result = 0n;
        var shift = 0n;
        while (pos < bytes.length) {
            var b = bytes[pos++];
            result |= BigInt(b & 0x7f) << shift;
            if (!(b & 0x80)) break;
            shift += 7n;
        }
        return result;
    }
    while (pos < bytes.length) {
        var tag = readVarint();
        var fieldNum = Number(tag >> 3n);
        var wire = Number(tag & 7n);
        if (fieldNum === 0) break;
        var val;
        if (wire === 0) {
            var v = readVarint();
            val = {wire: 0, num: Number(v), big: v};
        } else if (wire === 2) {
            var len = Number(readVarint());
            var slice = bytes.slice(pos, pos + len);
            pos += len;
            val = {wire: 2, bytes: slice, str: utf8Decode(slice)};
        } else if (wire === 1) {
            var b8 = bytes.slice(pos, pos + 8);
            pos += 8;
            var dbl = 0;
            try {
                var buf = new ArrayBuffer(8);
                var dv = new DataView(buf);
                for (var i = 0; i < 8; i++) dv.setUint8(i, b8[i] || 0);
                dbl = dv.getFloat64(0, true);
            } catch (e) { dbl = 0; }
            val = {wire: 1, bytes: b8, dbl: dbl};
        } else if (wire === 5) {
            var b4 = bytes.slice(pos, pos + 4);
            pos += 4;
            val = {wire: 5, bytes: b4};
        } else {
            break;
        }
        if (!fields[fieldNum]) fields[fieldNum] = [];
        fields[fieldNum].push(val);
    }
    return fields;
}
function pbFirst(fields, n) { return fields[n] && fields[n][0]; }
function pbStr(fields, n) { var v = pbFirst(fields, n); return v ? String(v.str || "") : ""; }
function pbNum(fields, n) { var v = pbFirst(fields, n); return v ? Number(v.num || 0) : 0; }
function pbDbl(fields, n) { var v = pbFirst(fields, n); return v ? Number(v.dbl || 0) : 0; }
function pbMsgs(fields, n) {
    return (fields[n] || []).filter(function (v) { return v.wire === 2; }).map(function (v) { return pbParse(v.bytes); });
}
function textToBytesLatin1(text) {
    var out = [];
    var s = String(text || "");
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0xff);
    return out;
}
async function httpBytes(url, headers) {
    var r = await httpReq({url: url, headers: headers || {}, decodable: false});
    return textToBytesLatin1(r.text);
}
// 韩小圈：明文 JSON POST，列表内嵌分集直链
var HXQ_BASE = "https://hanxiaoquan.hanju.workers.dev";
var HXQ_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "Origin": HXQ_BASE,
    "Referer": HXQ_BASE + "/"
};
async function hxqPost(path, body) {
    var r = await httpReq({url: HXQ_BASE + path, method: "POST", headers: HXQ_HEADERS, body: JSON.stringify(body)});
    if (!r.json || !Array.isArray(r.json.data)) throw new Error("hanxiaoquan bad response");
    return r.json.data;
}
function hxqMapItem(v) {
    return {
        site: "hanxiaoquan", id: String(v.vod_id), title: String(v.vod_name || ""),
        year: parseYear(v.vod_year), poster: String(v.vod_pic || ""),
        updatedAt: 0, remark: String(v.vod_remarks || ""),
        hot: Number(v.vod_score) || 0, typeText: String(v.vod_class || "")
    };
}
var hanxiaoquanSite = {
    key: "hanxiaoquan", name: "韩小圈",
    list: async function (sort, page) {
        var cid = sort === "hot" ? "100" : "0";
        var data = await hxqPost("/api/list", {c_id: cid, page: String(page || 1)});
        return {items: data.map(hxqMapItem), hasMore: data.length >= 20};
    },
    search: async function (kw, page) {
        var data = await hxqPost("/api/search", {keyword: kw, page: String(page || 1)});
        return {items: data.map(hxqMapItem), hasMore: data.length >= 20};
    },
    detail: async function (id) {
        var r = await httpReq({url: HXQ_BASE + "/api/detail", method: "POST", headers: HXQ_HEADERS, body: JSON.stringify({b_id: String(id)})});
        var v = (r.json && r.json.data) || {};
        var eps = (v.vod_play_url || []).map(function (e) {
            return {name: String(e.t || ""), lines: [{name: "韩小圈", url: String(e.u || ""), res: ""}]};
        });
        return {
            title: String(v.vod_name || ""), year: parseYear(v.vod_year), poster: String(v.vod_pic || ""),
            desc: stripHtml(v.vod_content || ""), typeText: String(v.vod_class || ""), episodes: eps
        };
    },
    play: null
};

function fixMojibake(s) {
    s = String(s || "");
    if (!/[\u00c0-\u00ff][\u0080-\u00bf]/.test(s)) return s;
    var bytes = [];
    for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c > 255) return s;
        bytes.push(c);
    }
    var decoded = utf8Decode(bytes);
    return decoded.indexOf("\ufffd") >= 0 ? s : decoded;
}
// AniCh：recommend JSON + Protobuf 接口；/vod 返回 JSON 字节数组
var ANICH_HOSTS = ["https://anich.sends.eu.org", "https://eo.api.anich.sends.eu.org.cdn.cloudflare.net"];
var ANICH_HEADERS = {"User-Agent": "app.anich Android 1.5.23"};
async function anichGet(path, binary) {
    var lastErr = null;
    for (var i = 0; i < ANICH_HOSTS.length; i++) {
        try {
            var r = await httpReq({url: ANICH_HOSTS[i] + path, headers: ANICH_HEADERS, decodable: !binary});
            if (binary) {
                var bytes = textToBytesLatin1(r.text);
                if (bytes.length < 2) throw new Error("anich empty");
                return bytes;
            }
            if (r.json && !r.json.error) return r.json;
            throw new Error("anich error field");
        } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error("anich failed");
}
function anichRemark(ep, total, status) {
    if (status === "finale" || (total > 0 && ep >= total)) return "全" + (total || ep) + "集";
    if (ep > 0) return "更新至" + ep + "集";
    return "";
}
function anichMapProtoItem(f) {
    var ep = pbNum(f, 3), total = pbNum(f, 4);
    var tagline = pbStr(f, 8);
    return {
        site: "anich", id: String(pbNum(f, 1)), title: pbStr(f, 2),
        year: parseYear(tagline), poster: pbStr(f, 7),
        updatedAt: pbDbl(f, 6) || 0, remark: anichRemark(ep, total, pbStr(f, 5)),
        hot: 0, typeText: tagline
    };
}
var anichSite = {
    key: "anich", name: "AniCh",
    list: async function (sort, page) {
        if (sort === "hot") {
            var rec = await anichGet("/bangumi/recommend?nsfw=false&res=true", false);
            var items = [];
            ((rec && rec.data) || []).forEach(function (g) {
                (g.list || []).forEach(function (v) {
                    items.push({
                        site: "anich", id: String(v.id), title: String(v.title || ""),
                        year: parseYear(v.tagline), poster: String(v.image || ""),
                        updatedAt: Number(v.date) || 0, remark: anichRemark(Number(v.episode) || 0, Number(v.episodes_total) || 0, String(v.status || "")),
                        hot: 0, typeText: String(v.tagline || "")
                    });
                });
            });
            return {items: items, hasMore: false};
        }
        var bytes = await anichGet("/bangumi/latest?nsfw=false&res=true", true);
        var top = pbParse(bytes);
        if (!pbMsgs(top, 1).length) {
            var rec2 = await anichGet("/bangumi/recommend?nsfw=false&res=true", false);
            var items3 = [];
            ((rec2 && rec2.data) || []).forEach(function (g) {
                (g.list || []).forEach(function (v) {
                    items3.push({site: "anich", id: String(v.id), title: String(v.title || ""), year: parseYear(v.tagline), poster: String(v.image || ""), updatedAt: Number(v.date) || 0, remark: anichRemark(Number(v.episode) || 0, Number(v.episodes_total) || 0, String(v.status || "")), hot: 0, typeText: String(v.tagline || "")});
                });
            });
            return {items: items3, hasMore: false};
        }
        var items2 = pbMsgs(top, 1).map(function (f) {
            var ep = pbNum(f, 3);
            return {
                site: "anich", id: String(pbNum(f, 2)), title: pbStr(f, 7),
                year: 0, poster: pbStr(f, 6), updatedAt: pbDbl(f, 4) || 0,
                remark: ep > 0 ? "更新至" + ep + "集" : "", hot: 0, typeText: "动画"
            };
        }).filter(function (x) { return x.id && x.id !== "0" && x.title; });
        return {items: items2, hasMore: false};
    },
    search: async function (kw, page) {
        var bytes = await anichGet("/bangumi/search?keyword=" + encodeURIComponent(kw) + "&skip=0&nsfw=false&res=true", true);
        var top = pbParse(bytes);
        var items = pbMsgs(top, 1).map(anichMapProtoItem).filter(function (x) { return x.id && x.id !== "0" && x.title; });
        return {items: items, hasMore: false};
    },
    detail: async function (id) {
        var det = await anichGet("/bangumi/detail/" + encodeURIComponent(id), false);
        var d = det || {};
        var epBytes = await anichGet("/bangumi/episodes/" + encodeURIComponent(id), true);
        var top = pbParse(epBytes);
        var eps = pbMsgs(top, 1).map(function (f) {
            var sortNum = pbNum(f, 2);
            var title = pbStr(f, 8);
            return {
                name: title || ("第" + sortNum + "集"),
                lines: [{name: "AniCh", url: "anichvod:" + id + ":" + sortNum, res: ""}]
            };
        });
        return {
            title: fixMojibake(d.title || ""), year: d.airdate ? new Date(Number(d.airdate)).getFullYear() : 0,
            poster: String(d.image || ""), desc: fixMojibake(d.overview || ""),
            typeText: ((d.genres || []).join("/")), episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^anichvod:(\d+):(\d+)$/);
        if (!m) return null;
        var r = await anichGet("/vod/" + m[1] + "/" + m[2], false);
        var arr = Array.isArray(r) ? r : [];
        var top = pbParse(arr);
        var entries = pbMsgs(top, 1).map(function (f) {
            var deformed = pbStr(f, 1);
            var fixed = deformed.slice(0, 3) + deformed.slice(4);
            var url = utf8Decode(b64Decode(fixed.replace(/-/g, "+").replace(/_/g, "/")));
            return {url: url, caption: pbStr(f, 4), slug: pbStr(f, 5), desc: pbStr(f, 6)};
        }).filter(function (e) { return /^https?:\/\//.test(e.url) && !/\.html(\?|$)/i.test(e.url); });
        if (!entries.length) return null;
        entries.sort(function (a, b) {
            var ra = detectRes(a.caption + " " + a.desc), rb = detectRes(b.caption + " " + b.desc);
            var rank = {"4K": 0, "1080p": 1, "unknown": 2, "low": 3};
            if (rank[ra] !== rank[rb]) return rank[ra] - rank[rb];
            var na = Number((a.slug.match(/-(\d+)$/) || [])[1]) || 0;
            var nb = Number((b.slug.match(/-(\d+)$/) || [])[1]) || 0;
            return nb - na;
        });
        for (var i = 0; i < Math.min(entries.length, 2); i++) {
            try {
                var chk = await httpReq({url: entries[i].url, headers: {"Range": "bytes=0-1023"}, decodable: false, timeout: 5});
                if (chk.status > 0 && chk.status < 400) return {url: entries[i].url, res: entries[i].caption + " " + entries[i].desc};
            } catch (e) { /* 试下一个 */ }
        }
        return {url: entries[0].url, res: entries[0].caption + " " + entries[0].desc};
    }
};


function tryParseJson(text) {
    try { return JSON.parse(text); } catch (e) { return null; }
}
// ===== 通用加密补充 =====
function md5Bytes(str) {
    var hex = md5hex(str);
    var out = [];
    for (var i = 0; i < hex.length; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16));
    return out;
}
function aesEcbEncryptB64Key(plain, keyBytes) {
    var ek = aesExpandKey(keyBytes);
    var data = utf8Encode(plain);
    var pad = 16 - (data.length % 16);
    for (var i = 0; i < pad; i++) data.push(pad);
    var out = [];
    for (var j = 0; j < data.length; j += 16) {
        var enc = aesEncryptBlock(data.slice(j, j + 16), ek);
        for (var k = 0; k < 16; k++) out.push(enc[k]);
    }
    return b64Encode(out);
}

function aesEcbDecryptB64Key(b64, keyBytes) {
    var ek = aesExpandKey(keyBytes);
    var data = b64Decode(b64);
    var out = [];
    for (var j = 0; j + 16 <= data.length; j += 16) {
        var dec = aesDecryptBlock(data.slice(j, j + 16), ek);
        for (var k = 0; k < 16; k++) out.push(dec[k]);
    }
    if (out.length) {
        var pad = out[out.length - 1];
        if (pad > 0 && pad <= 16) out = out.slice(0, out.length - pad);
    }
    return utf8Decode(out);
}
function aesCbcDecryptB64Key(b64, keyBytes, ivBytes) {
    return utf8Decode(aesCbcDecrypt(b64Decode(b64), keyBytes, ivBytes));
}
function modexpBig(b, e, m) {
    if (m === 1n) return 0n;
    var r = 1n;
    b = b % m;
    while (e > 0n) {
        if (e & 1n) r = (r * b) % m;
        e >>= 1n;
        b = (b * b) % m;
    }
    return r;
}
function bytesToBig(bytes) {
    var v = 0n;
    for (var i = 0; i < bytes.length; i++) v = (v << 8n) | BigInt(bytes[i] & 0xff);
    return v;
}
function bigToBytes(v, len) {
    var out = new Array(len).fill(0);
    for (var i = len - 1; i >= 0; i--) { out[i] = Number(v & 0xffn); v >>= 8n; }
    return out;
}
function rsaCrtDecryptB64(b64, P, Q, DP, DQ, QI) {
    var data = b64Decode(b64);
    var p = BigInt("0x" + P), q = BigInt("0x" + Q), dp = BigInt("0x" + DP), dq = BigInt("0x" + DQ), qi = BigInt("0x" + QI);
    var out = [];
    for (var off = 0; off + 128 <= data.length; off += 128) {
        var c = bytesToBig(data.slice(off, off + 128));
        var m1 = modexpBig(c, dp, p);
        var m2 = modexpBig(c, dq, q);
        var h = (((m1 - m2) % p) + p) % p * qi % p;
        var m = m2 + q * h;
        var block = bigToBytes(m, 128);
        if (block[0] !== 0 || (block[1] !== 1 && block[1] !== 2)) throw new Error("rsa padding");
        var sep = -1;
        for (var i = 2; i < block.length; i++) { if (block[i] === 0) { sep = i; break; } }
        if (sep < 0) throw new Error("rsa separator");
        for (var j = sep + 1; j < block.length; j++) out.push(block[j]);
    }
    return utf8Decode(out);
}
function randomBytesArr(n) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(Math.floor(Math.random() * 256));
    return out;
}
// 星芽（短剧）：登录换 token，详情直给 mp4
var XY_BASE = "https://app.whjzjx.cn";
var XY_LOGIN = "https://u.shytkjgs.com/user/v3/account/login";
var XY_KEY = "B@ecf920Od8A4df7";
var xyToken = "";
var xyTokenAt = 0;
function xyHeaders() {
    var h = {"User-Agent": "okhttp/4.10.0", "platform": "1", "version_name": "3.9.2", "Referer": XY_BASE + "/"};
    if (xyToken) h.Authorization = xyToken;
    return h;
}
async function xyLogin() {
    var t = Date.now();
    var body = {first_install_time: t, last_update_time: t, install_first_open: true, package_name: "com.jz.xydj", device: md5hex(String(t)), timestamp: t};
    var enc = aesEcbEncryptB64(JSON.stringify(body), XY_KEY);
    var r = await httpReq({url: XY_LOGIN, method: "POST", headers: Object.assign(xyHeaders(), {"Content-Type": "application/json; charset=utf-8"}), body: enc});
    var tok = r.json && r.json.data && r.json.data.token;
    if (!tok) throw new Error("xingya login failed");
    xyToken = String(tok);
    xyTokenAt = Date.now();
}
async function xyGet(path, isPost, bodyObj) {
    if (!xyToken || Date.now() - xyTokenAt > 30 * 60 * 1000) await xyLogin();
    var opts = {url: XY_BASE + path, headers: xyHeaders()};
    if (isPost) { opts.method = "POST"; opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(bodyObj || {}); }
    var r = await httpReq(opts);
    if (!r.json || !r.json.data) {
        xyToken = "";
        await xyLogin();
        opts.headers = xyHeaders();
        if (isPost) opts.headers["Content-Type"] = "application/json";
        r = await httpReq(opts);
    }
    if (!r.json || !r.json.data) throw new Error("xingya bad response");
    return r.json.data;
}
function xyMapItem(v) {
    var t = v.theater || v;
    var total = Number(t.total) || 0, cur = Number(t.current_num) || 0;
    return {
        site: "xingya", id: String(t.id), title: String(t.title || ""),
        year: 0, poster: String(t.cover_url || ""), updatedAt: 0,
        remark: t.is_over ? ("全" + (total || cur) + "集") : (cur > 0 ? ("更新至" + cur + "集") : ""),
        hot: Number(t.from_data_score) || 0, typeText: "短剧"
    };
}
var xingyaSite = {
    key: "xingya", name: "星芽",
    list: async function (sort, page) {
        var cid = sort === "hot" ? "9" : "3";
        var data;
        if (cid === "9") {
            data = await xyGet("/cloud/v1/first_level_ranking/detail?id=1");
            var list = (data && data.list) || [];
            return {items: list.map(xyMapItem), hasMore: false};
        }
        data = await xyGet("/cloud/v2/theater/home_page?theater_class_id=" + cid + "&class2_ids=0&type=1&page_num=" + (page || 1) + "&page_size=24");
        var list2 = (data && data.list) || [];
        return {items: list2.map(xyMapItem), hasMore: list2.length >= 24};
    },
    search: async function (kw, page) {
        var data = await xyGet("/v3/search", true, {text: kw});
        var list = (data && data.theater && data.theater.search_data) || [];
        return {items: list.map(xyMapItem), hasMore: false};
    },
    detail: async function (id) {
        var d = await xyGet("/v2/theater_parent/detail?theater_parent_id=" + encodeURIComponent(id));
        var eps = (d.theaters || []).map(function (e) {
            var lines = [{name: "星芽", url: String(e.son_video_url || ""), res: ""}];
            if (e.son_video_h265_url) lines.push({name: "星芽H265", url: String(e.son_video_h265_url), res: ""});
            return {name: String(e.son_title || ("第" + e.num + "集")), lines: lines};
        });
        return {
            title: String(d.title || ""), year: 0, poster: String(d.cover_url || ""),
            desc: String(d.introduction || ""), typeText: "短剧", episodes: eps
        };
    },
    play: null
};
// 独播库：MacCMS myui 网页抓取，player_data 解码
var DBKU_BASE = "https://www.dbku.tv";
var DBKU_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "Referer": DBKU_BASE + "/"
};
async function dbkuGet(path) {
    var r = await httpReq({url: DBKU_BASE + path, headers: DBKU_HEADERS, decodable: false});
    return r.text;
}
function dbkuParseList(html) {
    var items = [];
    var re = /<a[^>]+class="[^"]*myui-vodlist__thumb[^"]*"[^>]*>/gi;
    var m;
    while ((m = re.exec(html)) !== null) {
        var tag = m[0];
        var href = (tag.match(/href="([^"]+)"/) || [])[1] || "";
        var title = (tag.match(/title="([^"]+)"/) || [])[1] || "";
        var pic = (tag.match(/data-original="([^"]+)"/) || [])[1] || "";
        var idm = href.match(/\/voddetail\/(\d+)\.html/);
        if (!idm) continue;
        var after = html.slice(m.index, m.index + 600);
        var picText = (after.match(/class="pic-text[^"]*"[^>]*>([^<]+)</) || [])[1] || "";
        items.push({
            site: "dbku", id: idm[1], title: stripHtml(title), year: 0,
            poster: pic, updatedAt: 0, remark: stripHtml(picText), hot: 0, typeText: ""
        });
    }
    return items;
}
var dbkuSite = {
    key: "dbku", name: "独播库",
    list: async function (sort, page) {
        var p = page || 1;
        var seg = ["2", "", sort === "hot" ? "hits" : "time", "", "", "", "", "", String(p), "", "", ""].join("-");
        var html = await dbkuGet("/vodshow/" + seg + ".html");
        var items = dbkuParseList(html);
        var pageMatch = html.match(/(\d+)\s*\/\s*(\d+)/);
        var hasMore = pageMatch ? p < Number(pageMatch[2]) : items.length >= 40;
        return {items: items, hasMore: hasMore};
    },
    search: async function (kw, page) {
        var html = await dbkuGet("/vodsearch/-------------.html?wd=" + encodeURIComponent(kw) + "&page=" + (page || 1));
        var items = dbkuParseList(html);
        return {items: items, hasMore: items.length >= 40};
    },
    detail: async function (id) {
        var html = await dbkuGet("/voddetail/" + encodeURIComponent(id) + ".html");
        var title = stripHtml((html.match(/<h1[^>]*class="title"[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "");
        var poster = (html.match(/property="og:image"[^>]*content="([^"]+)"/) || [])[1] || (html.match(/myui-content__thumb[\s\S]*?data-original="([^"]+)"/) || [])[1] || "";
        var desc = stripHtml((html.match(/id="desc"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || "");
        var year = parseYear((html.match(/年份[：:]\s*<[^>]*>?\s*(\d{4})/) || [])[1] || "");
        var epsMap = {};
        var eps = [];
        var re = /href="(\/vodplay\/(\d+)-(\d+)-(\d+)\.html)"[^>]*>([^<]+)</g;
        var m;
        while ((m = re.exec(html)) !== null) {
            var name = stripHtml(m[5]);
            if (!name) continue;
            if (!epsMap[name]) { epsMap[name] = {name: name, lines: []}; eps.push(epsMap[name]); }
            var lineName = "独播库" + (m[3] === "1" ? "" : m[3]);
            var exists = epsMap[name].lines.some(function (l) { return l.url === m[1]; });
            if (!exists) epsMap[name].lines.push({name: lineName, url: "dbkuplay:" + m[1], res: ""});
        }
        return {title: title, year: year, poster: poster, desc: desc, typeText: "", episodes: eps};
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^dbkuplay:(\/vodplay\/[\d-]+\.html)$/);
        if (!m) return null;
        var pageUrl = DBKU_BASE + m[1];
        var r = await httpReq({url: pageUrl, headers: Object.assign({}, DBKU_HEADERS, {Referer: pageUrl}), decodable: false});
        var jm = r.text.match(/player_data\s*=\s*(\{[\s\S]*?\})\s*<\/script>/);
        if (!jm) return null;
        var pd = tryParseJson(jm[1]);
        if (!pd || !pd.url) return null;
        var url = String(pd.url);
        var enc = String(pd.encrypt || "0");
        if (enc === "1") url = decodeURIComponent(url);
        else if (enc === "2") url = decodeURIComponent(utf8Decode(b64Decode(url)));
        if (!/^https?:\/\//.test(url)) return null;
        return {url: url, res: ""};
    }
};
// 大师兄：单端点 AES-CBC RPC + RSA CRT 解析响应
var DSX_URL = "http://app2.dsx.ac/ndsx.php/v7/logs";
var DSX_BUILD = "1791855838435";
var DSX_PKID = "com.zyx.cheyong";
var DSX_HEADERS = {"User-Agent": "Dart/3.13 (dart:io)", "Content-Type": "text/plain", "version": "2.0.0", "version-number": "220", "pk-id": DSX_PKID, "build-time": DSX_BUILD, "platform": "ios", "platform-version": "Version 27.2 (Build 24B5110a)"};
var DSX_RSA = {"p": "fbc7ab9d75533e39971e41b554990a57149ea3d115298d9d17630138a40f315339b7a69c6254dde2ffed520f5ad8c48fd2ef18ffd6c97ea0ca8d7329cf0146d5", "q": "f36bda059d298c1cf92fae597fcccc5ccb715e3935b485cb4185d20c6c19a3249ca195f4e604ebf1c26f08f75174e72764499d722ee2e10232f16e3aacd9f0fb", "dp": "7f28e1d0bd6f944eabb6d942c67e208dc85932ad273dfc4aa984141ad228e6257d51f670a6ecebbf78b81828af1e296fe5fd61a7dc87994f85dd189bb5f3941d", "dq": "6d86a9a2bd0464b6e4a83f9aa596509db02c6268fb712e8236093069c67a029e069bee0d333223b7b3f4a1e42612a3af65c079c756b15eecce5f3369d33c7ce1", "qi": "88911352f605c0254a3464d8333520eefdd06e5a985c1f88873714dfbb0764e9fa6b8e95e5e24369d6af22fb849a8c491d64f26e2fb566437b2de514838ca50b"};
async function dsxRpc(method, data) {
    var key = md5Bytes(DSX_BUILD + "^~!@#[-" + DSX_PKID);
    var iv = randomBytesArr(16);
    var plain = JSON.stringify({method: method, data: Object.assign({}, data || {}, {token: ""}), csrf: Date.now()});
    var cipher = aesCbcEncrypt(utf8Encode(plain), key, iv);
    var body = b64Encode(iv.concat(cipher)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    var r = await httpReq({url: DSX_URL, method: "POST", headers: DSX_HEADERS, body: body});
    if (!r.json || Number(r.json.code) !== 1) throw new Error("dashixiong code " + (r.json && r.json.code));
    return r.json;
}
function dsxMapItem(v) {
    return {
        site: "dashixiong", id: String(v.vod_id), title: String(v.vod_name || ""),
        year: parseYear(v.vod_year), poster: String(v.vod_pic || ""),
        updatedAt: v.vod_time ? Number(v.vod_time) * 1000 : 0,
        remark: String(v.vod_remarks || ""), hot: 0, typeText: String(v.type_name || "")
    };
}
function dsxParseEpisodes(urlStr) {
    return String(urlStr || "").split("#").filter(Boolean).map(function (part) {
        var idx = part.indexOf("$");
        if (idx < 0) return {name: part, code: ""};
        return {name: part.slice(0, idx), code: part.slice(idx + 1)};
    });
}
var dashixiongSite = {
    key: "dashixiong", name: "大师兄",
    list: async function (sort, page) {
        var r = await dsxRpc("video_list", {tid: 2, pg: page || 1, "class": "", area: "", year: "", lang: "", order: "time"});
        var list = r.data || [];
        return {items: list.map(dsxMapItem), hasMore: (page || 1) < (Number(r.pagecount) || 1)};
    },
    search: async function (kw, page) {
        var r = await dsxRpc("search", {text: kw, pg: page || 1});
        var list = r.data || [];
        return {items: list.map(dsxMapItem), hasMore: (page || 1) < (Number(r.pagecount) || 1)};
    },
    detail: async function (id) {
        var r = await dsxRpc("video_detail", {id: Number(id) || id, sign_md5: "", apk_path: "", apk_length: 0});
        var v = (r.data && r.data.vod_info) || {};
        var epsMap = {};
        var eps = [];
        (v.vod_url_with_player || []).forEach(function (pl) {
            dsxParseEpisodes(pl.url).forEach(function (ep) {
                if (!epsMap[ep.name]) { epsMap[ep.name] = {name: ep.name, lines: []}; eps.push(epsMap[ep.name]); }
                epsMap[ep.name].lines.push({
                    name: String(pl.name || pl.code || "大师兄"),
                    url: "dsxplay:" + b64UrlEncodeUtf8(JSON.stringify({code: ep.code, player: pl.code || "", parseApi: pl.parse_api || "", extra: pl.extra_parse_api || "", secret: pl.parse_secret || ""})),
                    res: ""
                });
            });
        });
        return {
            title: String(v.vod_name || ""), year: parseYear(v.vod_year), poster: String(v.vod_pic || ""),
            desc: stripHtml(v.vod_content || ""), typeText: String(v.type_name || ""), episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^dsxplay:(.+)$/);
        if (!m) return null;
        var payload = tryParseJson(b64UrlDecodeToUtf8(m[1]));
        if (!payload) return null;
        var code = String(payload.code || "");
        function extractUrl(obj) {
            if (!obj) return "";
            if (typeof obj === "string") return /^https?:\/\//.test(obj) ? obj : "";
            var u = obj.url || obj.playUrl || obj.link || "";
            if (u) return String(u);
            if (obj.data) return extractUrl(obj.data);
            return "";
        }
        if (payload.secret && payload.secret !== "0" && payload.secret !== "false") {
            var sr = await dsxRpc("secret_parse_api_url", {url: code, player_code: payload.player || ""});
            var su = extractUrl(sr.data || sr);
            if (su) return {url: su, res: ""};
        }
        var apis = [];
        if (payload.parseApi) apis.push(String(payload.parseApi));
        String(payload.extra || "").split(/\r?\n/).forEach(function (x) { if (x.trim()) apis.push(x.trim()); });
        var seen = {};
        apis = apis.filter(function (a) { if (seen[a]) return false; seen[a] = 1; return true; }).slice(0, 3);
        for (var i = 0; i < apis.length; i++) {
            try {
                var api = apis[i];
                var u2 = api.indexOf("{url}") >= 0 ? api.replace("{url}", encodeURIComponent(code)) : api + encodeURIComponent(code);
                var r2 = await httpReq({url: u2, headers: {"User-Agent": "Dart/3.13 (dart:io)"}, decodable: false, timeout: 8});
                var text = r2.text.trim();
                var obj = tryParseJson(text);
                if (!obj && /^[A-Za-z0-9+/=]+$/.test(text.slice(0, 200))) {
                    try { obj = tryParseJson(rsaCrtDecryptB64(text, DSX_RSA.p, DSX_RSA.q, DSX_RSA.dp, DSX_RSA.dq, DSX_RSA.qi)); } catch (e) { obj = null; }
                }
                var found = extractUrl(obj) || (/^https?:\/\//.test(text) ? text : "");
                if (found) return {url: found, res: ""};
            } catch (e) { /* 试下一个解析接口 */ }
        }
        if (/^https?:\/\//.test(code)) return {url: code, res: ""};
        return null;
    }
};
// 影探：MacCMS App API + lvdou+/ldmax 解密 + 解析接口（本机出口 403，国内网络预期可达）
var YT_BASE = "http://cms.lyyytv.cn";
var YT_KEY32 = "wP5bvxoc3yv7FoBQENFZuAF0EUYr4LTy";
var YT_HEADERS = {"User-Agent": "okhttp/4.12.0"};
async function ytGet(path, params) {
    var qs = Object.keys(params || {}).filter(function (k) { return params[k] !== "" && params[k] !== null && params[k] !== undefined; }).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var r = await httpReq({url: YT_BASE + path + (qs ? "?" + qs : ""), headers: YT_HEADERS});
    if (!r.json || (Number(r.json.code) !== 1 && Number(r.json.code) !== 200)) throw new Error("yingtan code " + (r.json && r.json.code));
    return r.json;
}
function ytMapItem(v) {
    return {
        site: "yingtan", id: String(v.vod_id), title: String(v.vod_name || ""),
        year: parseYear(v.vod_year), poster: String(v.vod_pic || ""),
        updatedAt: v.vod_time ? Number(v.vod_time) * 1000 : 0,
        remark: String(v.vod_remarks || ""), hot: 0, typeText: String(v.type_name || "")
    };
}
function ytNormalize(code) {
    var url = String(code || "");
    if (url.indexOf("lvdou+") === 0) {
        try {
            var dec = aesCbcDecryptB64Key(url.slice(6), utf8Encode(YT_KEY32.slice(0, 16)), utf8Encode(YT_KEY32.slice(16, 32)));
            if (/^https?:\/\//.test(dec)) url = dec;
        } catch (e) { /* 保留原值 */ }
    }
    var guard = 0;
    while (/^https?:\/\/ldmax\.cooom\//.test(url) && guard < 5) {
        guard++;
        var rest = url.replace(/^https?:\/\/ldmax\.cooom\//, "");
        var k = rest.slice(0, 16).split("").reverse().join("");
        try {
            var dec2 = aesCbcDecryptB64Key(rest.slice(16), utf8Encode(k), utf8Encode(k));
            if (/^https?:\/\//.test(dec2)) url = dec2; else break;
        } catch (e) { break; }
    }
    var m4k = url.match(/^https?:\/\/([a-z0-9]+4kjx)\.lyyyt[wv]\.cn\/d\/file\/([0-9a-f]{32,34})\//i);
    if (m4k) {
        url = "https://" + m4k[1] + ".lyyytv.cn/d/file/" + m4k[2].slice(-32) + "/v.mp4";
    }
    return url;
}
function ytIsDirect(url) {
    if (!/^https?:\/\//.test(url)) return false;
    if (/4kjx\.lyyyt[wv]\.cn/i.test(url)) return false;
    return /\.(m3u8|mpd|mp4|flv|avi|mkv|ts|mov|wmv|webm|m4v)(\?|#|$)/i.test(url);
}
var yingtanSite = {
    key: "yingtan", name: "影探",
    list: async function (sort, page) {
        var r = await ytGet("/api.php/app/video", {tid: 2, pg: page || 1, limit: 20, by: sort === "hot" ? "hits" : "time"});
        var list = r.list || [];
        return {items: list.map(ytMapItem), hasMore: (page || 1) < (Number(r.pagecount) || 1)};
    },
    search: async function (kw, page) {
        var r = await ytGet("/api.php/app/search", {text: kw, pg: page || 1});
        var list = r.list || [];
        return {items: list.map(ytMapItem), hasMore: (page || 1) < (Number(r.pagecount) || 1)};
    },
    detail: async function (id) {
        var r = await ytGet("/api.php/app/video_detail", {id: id});
        var v = r.data || {};
        var epsMap = {};
        var eps = [];
        function addLine(lineName, urlStr) {
            dsxParseEpisodes(urlStr).forEach(function (ep) {
                if (!epsMap[ep.name]) { epsMap[ep.name] = {name: ep.name, lines: []}; eps.push(epsMap[ep.name]); }
                epsMap[ep.name].lines.push({name: lineName, url: "ytplay:" + b64UrlEncodeUtf8(ep.code), res: ""});
            });
        }
        if (Array.isArray(v.vod_url_with_player) && v.vod_url_with_player.length) {
            v.vod_url_with_player.forEach(function (pl) { addLine(String(pl.name || "影探"), pl.url); });
        } else {
            var froms = String(v.vod_play_from || "").split("$$$");
            var urls = String(v.vod_play_url || "").split("$$$");
            urls.forEach(function (u, i) { addLine(froms[i] || "影探", u); });
        }
        return {
            title: String(v.vod_name || ""), year: parseYear(v.vod_year), poster: String(v.vod_pic || ""),
            desc: stripHtml(v.vod_content || ""), typeText: String(v.type_name || ""), episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^ytplay:(.+)$/);
        if (!m) return null;
        var code = b64UrlDecodeToUtf8(m[1]);
        var url = ytNormalize(code);
        if (ytIsDirect(url)) return {url: url, res: ""};
        var is4k = /4kjx/i.test(url) || /4k/i.test(String(line.name || ""));
        var combos = is4k ? [["4kzj", 10], ["fys", 16]] : [["fys", 13], ["yjy", 9], ["fys", 7], ["yjy", 7], ["fys", 5], ["yjy", 5], ["fys", 8], ["yjy", 8]];
        for (var round = 0; round < 2; round++) {
            for (var i = 0; i < combos.length; i++) {
                try {
                    var api = "http://" + combos[i][0] + ".lyyytv.cn/api/index?appid=10001&videoUrl=" + encodeURIComponent(url) + "&parsesId=" + combos[i][1];
                    var r = await httpReq({url: api, headers: {"User-Agent": "okhttp/4.12.0", "Accept-Encoding": "identity"}, decodable: false, timeout: 8});
                    var text = r.text.trim();
                    var candidate = "";
                    var obj = tryParseJson(text);
                    if (obj) candidate = String(obj.url || obj.playUrl || obj.link || (obj.data && (obj.data.url || obj.data.playUrl)) || "");
                    if (!candidate && text.indexOf("https://baidu.con/") === 0) {
                        var rest = text.slice("https://baidu.con/".length);
                        var k = rest.slice(0, 16);
                        try { candidate = aesCbcDecryptB64Key(rest.slice(16), utf8Encode(k), utf8Encode(k)); } catch (e) { candidate = ""; }
                    }
                    candidate = ytNormalize(candidate);
                    if (candidate && ytIsDirect(candidate) && candidate !== url) return {url: candidate, res: is4k ? "4K" : ""};
                } catch (e) { /* 试下一个组合 */ }
            }
        }
        if (/^https?:\/\//.test(url)) return {url: url, res: is4k ? "4K" : ""};
        return null;
    }
};
// 剧下饭：AES-256-ECB datasign 签名，8 域名故障转移（本机全超时，国内网络复测）
var JXF_HOSTS = ["http://manian.juxiafan.com", "http://195.225.24.128:6213", "http://jugaoqing.com", "http://jumianfei.com", "http://juyongjiu.com", "http://kuailezhuiju2.com", "http://zhuiju666.com", "http://194.147.100.155:7744"];
var JXF_KEY = "kZ6fT8oF6oM8eX6lF7eH2rJ3pW7gW0kC";
var jxfHost = "";
function jxfUrlEnc(v) {
    return encodeURIComponent(String(v)).replace(/[!'()*]/g, function (c) { return "%" + c.charCodeAt(0).toString(16).toUpperCase(); }).replace(/%20/g, "+");
}
function jxfSign(params, form) {
    var n = {};
    Object.keys(params).forEach(function (k) { n[k] = params[k]; });
    n.timestamp = String(Math.floor(Date.now() / 1000));
    var keys = Object.keys(n).sort();
    var s = keys.map(function (k) { return k + "=" + (form ? jxfUrlEnc(n[k]) : String(n[k])); }).join("&");
    var sign = aesEcbEncryptB64Key(s, utf8Encode(JXF_KEY));
    if (form) return s + "&datasign=" + jxfUrlEnc(sign);
    var body = {};
    keys.forEach(function (k) { body[k] = n[k]; });
    body.datasign = sign;
    return body;
}
async function jxfPost(path, params, form) {
    var hosts = jxfHost ? [jxfHost].concat(JXF_HOSTS.filter(function (h) { return h !== jxfHost; })) : JXF_HOSTS;
    var lastErr = null;
    for (var i = 0; i < hosts.length; i++) {
        try {
            var signed = jxfSign(params, form);
            var opts = {url: hosts[i] + path, method: "POST", headers: {"User-Agent": "okhttp/4.12.0"}, timeout: 5};
            if (form) { opts.headers["Content-Type"] = "application/x-www-form-urlencoded"; opts.body = signed; }
            else { opts.headers["Content-Type"] = "application/json;charset=UTF-8"; opts.body = JSON.stringify(signed); }
            var r = await httpReq(opts);
            if (!r.json || r.json.code === undefined) { lastErr = new Error("juxiafan no code"); continue; }
            if (Number(r.json.code) !== 200) throw new Error("juxiafan code " + r.json.code);
            jxfHost = hosts[i];
            return r.json.data;
        } catch (e) {
            if (/juxiafan code/.test(e.message)) throw e;
            lastErr = e;
        }
    }
    throw lastErr || new Error("juxiafan all hosts failed");
}
function jxfMapItem(v) {
    return {
        site: "juxiafan", id: String(v.id), title: String(v.name || ""),
        year: 0, poster: String(v.videoPic || ""), updatedAt: 0,
        remark: String(v.remarks || ""), hot: 0, typeText: ""
    };
}
var juxiafanSite = {
    key: "juxiafan", name: "剧下饭",
    list: async function (sort, page) {
        var data = await jxfPost("/api/v1/video/index", {typeId: 2, pageNum: page || 1}, false);
        var list = (data && data.list) || [];
        if (list.length < 10) {
            var data2 = await jxfPost("/api/v1/video/search", {typeId: 2, pageNum: page || 1, keyword: ""}, false);
            list = (data2 && data2.list) || list;
        }
        return {items: list.map(jxfMapItem), hasMore: (page || 1) < (Number(data && data.totalPage) || 1)};
    },
    search: async function (kw, page) {
        var data = await jxfPost("/api/v1/video/search", {keyword: kw, pageNum: page || 1}, false);
        var list = ((data && data.list) || []).slice().sort(function (a, b) { return Number(b.id) - Number(a.id); });
        return {items: list.map(jxfMapItem), hasMore: (page || 1) < (Number(data && data.totalPage) || 1)};
    },
    detail: async function (id) {
        var v = await jxfPost("/api/v1/video/videoDetails", {id: String(id)}, true);
        var epsMap = {};
        var eps = [];
        ((v && v.playerSource) || []).forEach(function (src) {
            (src.episodes || []).forEach(function (ep) {
                var name = String(ep.episodeName || "");
                if (!epsMap[name]) { epsMap[name] = {name: name, lines: []}; eps.push(epsMap[name]); }
                epsMap[name].lines.push({
                    name: String(src.sourceName || "剧下饭"),
                    url: "jxfplay:" + b64UrlEncodeUtf8(JSON.stringify({code: ep.playerCode || "", source: src.sourceCode || "", parseUrl: src.parseUrl || ""})),
                    res: ""
                });
            });
        });
        return {
            title: String((v && v.name) || ""), year: parseYear(v && v.year), poster: String((v && v.videoPic) || ""),
            desc: stripHtml((v && v.content) || ""), typeText: "", episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^jxfplay:(.+)$/);
        if (!m) return null;
        var payload = tryParseJson(b64UrlDecodeToUtf8(m[1]));
        if (!payload) return null;
        var code = String(payload.code || "");
        if (/^https?:\/\//.test(code)) return {url: code, res: ""};
        if (payload.parseUrl) {
            var r = await httpReq({url: String(payload.parseUrl) + code, headers: {"User-Agent": "okhttp/4.12.0"}, timeout: 8});
            var u = r.json && (r.json.url || (r.json.data && r.json.data.url));
            if (u) return {url: String(u), res: ""};
        }
        if (payload.source) {
            var data = await jxfPost("/api/v1/player/analysisUrl", {from: payload.source, code: code}, true);
            if (typeof data === "string" && /^https?:\/\//.test(data)) return {url: data, res: ""};
            if (data && data.url) return {url: String(data.url), res: ""};
        }
        return null;
    }
};


// ===== RSA 公钥加密（SPKI 解析 + PKCS#1 v1.5）=====
function derReadLen(bytes, pos) {
    var b = bytes[pos++];
    if (b < 0x80) return [b, pos];
    var n = b & 0x7f;
    var len = 0;
    for (var i = 0; i < n; i++) len = (len << 8) | bytes[pos++];
    return [len, pos];
}
function derReadTlv(bytes, pos) {
    var tag = bytes[pos++];
    var r = derReadLen(bytes, pos);
    return {tag: tag, len: r[0], start: r[1], end: r[1] + r[0]};
}
function rsaPubFromSpkiB64(b64) {
    var der = b64Decode(b64);
    var seq = derReadTlv(der, 0);
    var alg = derReadTlv(der, seq.start);
    var bit = derReadTlv(der, alg.end);
    var inner = der.slice(bit.start + 1, bit.end);
    var pkSeq = derReadTlv(inner, 0);
    var nTlv = derReadTlv(inner, pkSeq.start);
    var nBytes = inner.slice(nTlv.start, nTlv.end);
    if (nBytes[0] === 0) nBytes = nBytes.slice(1);
    var eTlv = derReadTlv(inner, nTlv.end);
    var eBytes = inner.slice(eTlv.start, eTlv.end);
    return {n: bytesToBig(nBytes), e: bytesToBig(eBytes), k: nBytes.length};
}
function rsaPubEncryptB64(plain, pubB64) {
    var pub = rsaPubFromSpkiB64(pubB64);
    var msg = utf8Encode(plain);
    var psLen = pub.k - msg.length - 3;
    if (psLen < 8) throw new Error("rsa msg too long");
    var block = [0, 2];
    for (var i = 0; i < psLen; i++) {
        var b = 0;
        while (b === 0) b = Math.floor(Math.random() * 256);
        block.push(b);
    }
    block.push(0);
    msg.forEach(function (b) { block.push(b); });
    var c = modexpBig(bytesToBig(block), pub.e, pub.n);
    return b64Encode(bigToBytes(c, pub.k));
}
// ===== Protobuf 编码 =====
function pbVarintBytes(v) {
    var x = BigInt(v);
    var out = [];
    while (x >= 0x80n) { out.push(Number((x & 0x7fn) | 0x80n)); x >>= 7n; }
    out.push(Number(x));
    return out;
}
function pbFieldStr(f, s) {
    var b = utf8Encode(String(s));
    return pbVarintBytes((f << 3) | 2).concat(pbVarintBytes(b.length)).concat(b);
}
function pbFieldInt(f, v) {
    return pbVarintBytes((f << 3) | 0).concat(pbVarintBytes(v));
}
function pbFieldBytes(f, b) {
    return pbVarintBytes((f << 3) | 2).concat(pbVarintBytes(b.length)).concat(b);
}
// 橘汁：域名发现 + 运行时公钥 + JSON/Proto 双轨
var JZ_AZ = ["http://tenxuncos.gexuanyi.top/az.txt", "http://oss.gexuanyi.top/az.txt", "http://oss2.gexuanyi.top/az.txt", "https://1844283286.cdn.123clouddisk.com/1844283286/yybfyynb/az.txt", "https://1848463092.cdn.123clouddisk.com/1848463092/cct/az.txt"];
var JZ_PUB0 = "MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCr8SzZhjYy+rsya1K09t8d2K50pWFoBkgUqMpKOiW+3IEVKd4eTdvg9RSOjQ82kypL6R9BnsmrS1V8s4PVDwjQbUtYhTPPC9Hz16qY7rpD6m0d2vr09/UpWQ5uOy9PR0QTrsioveZ+DIe9jc3C+zBCu/kZSY/R8stwJoiitki3gwIDAQAB";
var JZ_SIGKEY = "OC1A06E197EF10CF3F6058CA7A803B5E";
var JZ_CBCKEY = "ed5fdsgucxumegqa";
var JZ_PKG = "com.asjdhjhd.mgd.p3";
var JZ_VER = "3.0.7.1";
var JZ_UA = "okhttp/3.12.1";
var JZ_IZR = (function () {
    var enc = aesEcbEncryptB64Key("3A4A23871C21D1F00D75C58AB5F688F8######8F2E5859B53F5F488F7021A07B7EFA62EB8FEDBD~~~~~~com.asjdhjhd.mgd.p3>>>+++3071", utf8Encode("11GK2we32144LO&hilUITB)FMd1khdaF"));
    var enc2 = b64Encode(utf8Encode(enc));
    return (enc2.slice(0, 16) + enc2.slice(-16)).toUpperCase();
})();
var jzHost = "";
var jzHostAt = 0;
var jzRuntimeKey = "";
var jzRuntimeKeyAt = 0;
var jzDevice = "";
function jzRandStr(n) {
    var A = "1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    var out = "";
    for (var i = 0; i < n - 1; i++) out += A[Math.floor(Math.random() * A.length)];
    return out + "=";
}
function jzDeviceId() {
    if (!jzDevice) {
        jzDevice = randomBytesArr(8).map(function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("").toUpperCase();
    }
    return jzDevice;
}
function jzPubParamsObj() {
    var dev = jzDeviceId();
    return {country: "CN", vName: JZ_VER, cpuId: "MT6893Z%2FCZA", young: 0, facturer: "Xiaomi", pkg: JZ_PKG, uuid: dev, resolution: "1080x2272", mac: "02%3A00%3A00%3A00%3A00%3A00", abid: "397", model: "M2012K10C", plat: "android", udid: dev, dpi: "440", net: "1", lang: "zh", brand: "Redmi", density: "2.75", appName: encodeURIComponent("橘汁"), cpu: "arm64-v8a", chid: "10000", carrier: "%E8%81%94%E9%80%9A", _vOsCode: 30, vOs: "11", v: 1, tenantId: "*", vApp: JZ_VER.replace(/\./g, ""), device: 0, androidID: dev};
}
function jzPubParamsJson() {
    return JSON.stringify({paramsData: aesCbcEncryptHex(JSON.stringify(jzPubParamsObj()), JZ_CBCKEY, JZ_CBCKEY)});
}
function jzPubParamsProto() {
    var e = jzPubParamsObj();
    var ts = Date.now();
    var rand = jzRandStr(16);
    e.sig = rsaPubEncryptB64(String(ts) + rand + e.vApp, jzRuntimeKey);
    e.random_str = rand;
    e.timestamp = ts;
    var s = aesEcbEncryptB64Key(String(ts) + rand, utf8Encode(JZ_SIGKEY));
    e.sig2 = s.slice(0, 8);
    e.sig3 = s.slice(8);
    return JSON.stringify({paramsData: aesCbcEncryptHex(JSON.stringify(e), JZ_CBCKEY, JZ_CBCKEY)});
}
async function jzDiscover() {
    if (jzHost && Date.now() - jzHostAt < 10 * 60 * 1000) return jzHost;
    for (var i = 0; i < JZ_AZ.length; i++) {
        try {
            var r = await httpReq({url: JZ_AZ[i], headers: {"User-Agent": JZ_UA}, timeout: 8});
            if (r.json && r.json.domain && r.json.enabled !== false) {
                var host = String(r.json.domain).trim().replace(/^http:/i, "https:").replace(/\/+$/, "");
                if (host !== jzHost) { jzRuntimeKey = ""; jzRuntimeKeyAt = 0; }
                jzHost = host;
                jzHostAt = Date.now();
                return jzHost;
            }
        } catch (e) { /* 试下一个入口 */ }
    }
    if (jzHost) return jzHost;
    throw new Error("juzhi discover failed");
}
async function jzZoneKey() {
    if (jzRuntimeKey && Date.now() - jzRuntimeKeyAt < 30 * 60 * 1000) return jzRuntimeKey;
    var host = await jzDiscover();
    var ts = Date.now();
    var rand = jzRandStr(16);
    var body = pbFieldInt(1, ts).concat(pbFieldStr(2, rsaPubEncryptB64(String(ts) + rand, JZ_PUB0))).concat(pbFieldStr(3, rand)).concat(pbFieldStr(4, rand)).concat(pbFieldStr(5, rand));
    var params = jzPubParamsObj();
    params.vOs = "16";
    params._vOsCode = "36";
    var r = await httpReq({url: host + "/api/v5/find/app/zone", method: "POST", headers: {"User-Agent": JZ_UA, "Content-Type": "application/x-protobuf", "Accept": "application/x-protobuf", "publicParams": JSON.stringify(params)}, bodyBytes: body});
    var bytes = textToBytesLatin1(r.text);
    var env = pbParse(bytes);
    if (pbNum(env, 1) !== 200) throw new Error("juzhi zone code " + pbNum(env, 1));
    var payload = pbFirst(env, 3);
    var pf = pbParse(payload ? payload.bytes : []);
    var key = "";
    [2, 3, 4, 5].forEach(function (n) { key += pbStr(pf, n); });
    if (!key) throw new Error("juzhi zone empty key");
    jzRuntimeKey = key;
    jzRuntimeKeyAt = Date.now();
    return key;
}
function jzW(obj) {
    var plain = Object.keys(obj).filter(function (k) { return obj[k] !== null && obj[k] !== undefined && String(obj[k]) !== ""; }).map(function (k) { return k + "=" + obj[k]; }).join("&");
    var ts = Date.now();
    var rand8 = jzRandStr(8);
    var s = rand8 + aesEcbEncryptB64Key(plain + ts, utf8Encode(JZ_IZR));
    return pbFieldStr(1, s.slice(0, 20)).concat(pbFieldStr(2, s.slice(20))).concat(pbFieldStr(3, jzRandStr(20))).concat(pbFieldInt(4, ts)).concat(pbFieldStr(5, rand8));
}
async function jzProto(path, obj, retry) {
    var host = await jzDiscover();
    await jzZoneKey();
    try {
        var r = await httpReq({url: host + path, method: "POST", headers: {"User-Agent": JZ_UA, "Accept": "application/x-protobuf", "Content-Type": "application/x-protobuf", "publicParams": jzPubParamsProto(), "Referer": host + "/"}, bodyBytes: jzW(obj)});
        var bytes = textToBytesLatin1(r.text);
        var env = pbParse(bytes);
        if (pbNum(env, 1) !== 200) throw new Error("juzhi proto code " + pbNum(env, 1));
        var payload = pbFirst(env, 3);
        return payload ? payload.bytes : [];
    } catch (e) {
        if (!retry) {
            jzRuntimeKey = "";
            jzRuntimeKeyAt = 0;
            return jzProto(path, obj, true);
        }
        throw e;
    }
}
async function jzJsonGet(path) {
    var host = await jzDiscover();
    var r = await httpReq({url: host + path, headers: {"User-Agent": JZ_UA, "Accept": "application/json", "publicParams": jzPubParamsJson(), "Referer": host + "/"}});
    if (!r.json) throw new Error("juzhi json bad");
    var data = r.json.data;
    if (typeof data !== "string") return data;
    var t = data.trim();
    if (/^[[{]/.test(t)) return tryParseJson(t);
    return tryParseJson(aesEcbDecryptB64Key(aesEcbDecryptB64Key(t, utf8Encode(JZ_IZR)), utf8Encode(JZ_SIGKEY)));
}
function jzMapItem(f) {
    var picF = pbFirst(f, 2);
    var pic = "";
    if (picF) {
        var pf = pbParse(picF.bytes);
        pic = pbStr(pf, 2) || pbStr(pf, 1);
    }
    return {
        site: "juzhi", id: String(pbNum(f, 3)), title: pbStr(f, 5),
        year: pbNum(f, 14) || 0, poster: pic, updatedAt: 0,
        remark: pbStr(f, 13), hot: 0, typeText: pbStr(f, 15)
    };
}
function jzParseList(bytes) {
    var top = pbParse(bytes);
    return pbMsgs(top, 1).map(jzMapItem).filter(function (x) { return x.id && x.id !== "0" && x.title; });
}
var juzhiSite = {
    key: "juzhi", name: "橘汁",
    list: async function (sort, page) {
        var order = sort === "hot" ? "最热" : "最新";
        var bytes = await jzProto("/api/proto/v5/drama/category", {pagesize: "24", typeId1: "21", page: String(page || 1), vodOrderBy: order});
        var items = jzParseList(bytes);
        return {items: items, hasMore: items.length >= 24};
    },
    search: async function (kw, page) {
        var bytes = await jzProto("/api/proto/v5/drama/search", {searchKeys: kw, page: String(page || 1), pagesize: "24"});
        var items = jzParseList(bytes);
        return {items: items, hasMore: items.length >= 24};
    },
    detail: async function (id) {
        var bytes = await jzProto("/api/proto/v5/drama/getDetail", {id: String(id)});
        var f = pbParse(bytes);
        var picF = pbFirst(f, 2);
        var pic = "";
        if (picF) { var pf = pbParse(picF.bytes); pic = pbStr(pf, 1) || pbStr(pf, 2); }
        var epsMap = {};
        var eps = [];
        pbMsgs(f, 29).forEach(function (vf) {
            var name = pbStr(vf, 3) || pbStr(vf, 2) || "正片";
            var path = pbStr(vf, 4);
            var source = pbStr(vf, 9);
            var sourceCn = pbStr(vf, 10) || source || "橘汁";
            if (!epsMap[name]) { epsMap[name] = {name: name, lines: []}; eps.push(epsMap[name]); }
            epsMap[name].lines.push({name: sourceCn, url: "jzplay:" + b64UrlEncodeUtf8(JSON.stringify({source: source, path: path})), res: sourceCn});
        });
        return {
            title: pbStr(f, 9), year: pbNum(f, 18) || 0, poster: pic,
            desc: stripHtml(pbStr(f, 7) || pbStr(f, 6)), typeText: pbStr(f, 13), episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^jzplay:(.+)$/);
        if (!m) return null;
        var payload = tryParseJson(b64UrlDecodeToUtf8(m[1]));
        if (!payload) return null;
        var path = String(payload.path || "");
        if (/\.(mp4|m3u8|flv|mkv|avi|ts|mov|mpd|m4a|wmv)(\?.*)?$/i.test(path) && /^https?:\/\//.test(path)) return {url: path, res: ""};
        var bytes = await jzProto("/api/proto/v5/videoUsableUrl", {vodPlayFrom: payload.source || "", playUrl: path});
        var f = pbParse(bytes);
        var url = pbStr(f, 1);
        if (!url || !/^https?:\/\//.test(url)) return null;
        return {url: url, res: ""};
    }
};


// ===== SHA256（纯 JS）=====
function sha256Bytes(str) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var bytes = utf8Encode(str);
    var ml = bytes.length;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var bitLen = ml * 8;
    for (var i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) & 0xff);
    function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
        for (var t = 0; t < 16; t++) w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
        for (var t2 = 16; t2 < 64; t2++) {
            var s0 = (rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3)) >>> 0;
            var s1 = (rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10)) >>> 0;
            w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
        }
        var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
        for (var t3 = 0; t3 < 64; t3++) {
            var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
            var ch = ((e & f) ^ ((~e) & g)) >>> 0;
            var t1 = (h + S1 + ch + K[t3] + w[t3]) >>> 0;
            var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
            var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
            var t2v = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2v) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    var out = [];
    H.forEach(function (x) { out.push((x >>> 24) & 0xff, (x >>> 16) & 0xff, (x >>> 8) & 0xff, x & 0xff); });
    return out;
}
function aesCbcEncryptRaw(data, keyBytes, ivBytes) {
    var ek = aesExpandKey(keyBytes);
    var out = [];
    var prev = ivBytes.slice(0, 16);
    for (var j = 0; j + 16 <= data.length; j += 16) {
        var block = [];
        for (var k = 0; k < 16; k++) block.push(data[j + k] ^ prev[k]);
        var enc = aesEncryptBlock(block, ek);
        for (var k2 = 0; k2 < 16; k2++) out.push(enc[k2]);
        prev = enc;
    }
    return out;
}
function aesCbcDecryptRaw(data, keyBytes, ivBytes) {
    var ek = aesExpandKey(keyBytes);
    var out = [];
    var prev = ivBytes.slice(0, 16);
    for (var j = 0; j + 16 <= data.length; j += 16) {
        var chunk = data.slice(j, j + 16);
        var dec = aesDecryptBlock(chunk, ek);
        for (var k = 0; k < 16; k++) out.push(dec[k] ^ prev[k]);
        prev = chunk;
    }
    return out;
}
function rsaPubEncryptBytesB64(msgBytes, pubB64) {
    var pub = rsaPubFromSpkiB64(pubB64);
    var psLen = pub.k - msgBytes.length - 3;
    if (psLen < 8) throw new Error("rsa msg too long");
    var block = [0, 2];
    for (var i = 0; i < psLen; i++) {
        var b = 0;
        while (b === 0) b = Math.floor(Math.random() * 256);
        block.push(b);
    }
    block.push(0);
    msgBytes.forEach(function (b) { block.push(b); });
    var c = modexpBig(bytesToBig(block), pub.e, pub.n);
    return b64Encode(bigToBytes(c, pub.k));
}
function rsaPrivFromPem(pem) {
    var b64 = String(pem).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
    var der = b64Decode(b64);
    var seq = derReadTlv(der, 0);
    var ver = derReadTlv(der, seq.start);
    var second = derReadTlv(der, ver.end);
    var pkcs1 = der;
    var pkSeq = seq;
    if (second.tag === 0x30) {
        var oct = derReadTlv(der, second.end);
        pkcs1 = der.slice(oct.start, oct.end);
        pkSeq = derReadTlv(pkcs1, 0);
    }
    var pos = pkSeq.start;
    var v = derReadTlv(pkcs1, pos); pos = v.end;
    var nT = derReadTlv(pkcs1, pos); pos = nT.end;
    var nBytes = pkcs1.slice(nT.start, nT.end);
    if (nBytes[0] === 0) nBytes = nBytes.slice(1);
    var eT = derReadTlv(pkcs1, pos); pos = eT.end;
    var dT = derReadTlv(pkcs1, pos);
    var dBytes = pkcs1.slice(dT.start, dT.end);
    if (dBytes[0] === 0) dBytes = dBytes.slice(1);
    return {n: bytesToBig(nBytes), d: bytesToBig(dBytes), k: nBytes.length};
}
// 囧次元：远程加密配置 + igt 混合加密
var JIONG_CFG_URL = "https://js.z1i.cn/js/jiong.js";
var JIONG_ENC_PW = "anime_79bcadc9f3304f99bb8c3896bf826062e14644ff";
var JIONG_OAS_HEX = "637c777bf26b6fc53001672bfed7ab76ca82c97dfa5947f0add4a2af9ca472c0b7fd9326363ff7cc34a5e5f171d8311504c723c31896059a071280e2eb27b27509832c1a1b6e5aa0523bd6b329e32f8453d100ed20fcb15b6acbbe394a4c58cfd0efaafb434d338545f9027f503c9fa851a3408f929d38f5bcb6da2110fff3d2cd0c13ec5f974417c4a77e3d645d197360814fdc222a908846eeb814de5e0bdbe0323a0a4906245cc2d3ac629195e479e7c8376d8dd54ea96c56f4ea657aae08ba78252e1ca6b4c6e8dd741f4bbd8b8a703eb5664803f60e613557b986c11d9ee1f8981169d98e949b1e87e9ce5528df8ca1890dbfe6426841992d0fb054bb16";
var JIONG_B64_STD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var jiongCfg = null;
var jiongCfgAt = 0;
var jiongDevice = "";
var jiongParserKeys = [];
function jiongOas() {
    var out = [];
    for (var i = 0; i < JIONG_OAS_HEX.length; i += 2) out.push(parseInt(JIONG_OAS_HEX.slice(i, i + 2), 16));
    return out;
}
function jiongWIe(t) {
    var e = new Array(t.length);
    for (var r = 0; r < t.length; r += 16) for (var n = 0; n < 4; n++) for (var i = 0; i < 4; i++) e[r + n * 4 + i] = t[r + n + i * 4];
    return e;
}
function jiongQYr(t, key) {
    var r = jiongOas();
    var n = new Array(t.length);
    var i = 0;
    for (var a = 0; a < 256; a++) {
        i = (i + r[a] + key[a % key.length]) & 255;
        var tmp = r[a]; r[a] = r[i]; r[i] = tmp;
        r[i] ^= 102;
    }
    var s = 0;
    i = 0;
    for (var a2 = 0; a2 < t.length; a2++) {
        s = (s + 1) & 255;
        i = (i + r[s]) & 255;
        var tmp2 = r[s]; r[s] = r[i]; r[i] = tmp2;
        n[a2] = (t[a2] ^ r[(r[s] + r[i]) & 255] ^ ((a2 + 52) & 255)) & 255;
    }
    return n;
}
function jiongIgt(data, key, iv, decrypt) {
    var input = data.slice();
    if (decrypt) {
        if (!input.length || input.length % 16) throw new Error("igt len");
        input = jiongQYr(input, key);
    } else {
        var c = 16 - (input.length % 16);
        for (var i = 0; i < c; i++) input.push(c);
    }
    var key16 = key.slice(0, 16);
    var wiv = jiongWIe(iv);
    var wIn = jiongWIe(input);
    var processed = decrypt ? aesCbcDecryptRaw(wIn, key16, wiv) : aesCbcEncryptRaw(wIn, key16, wiv);
    var a = jiongWIe(processed);
    if (!decrypt) return jiongQYr(a, key);
    var pad = a[a.length - 1];
    if (!pad || pad > 16) throw new Error("igt pad");
    return a.slice(0, a.length - pad);
}
function jiongCustomB64Encode(bytes, alphabet) {
    var std = b64Encode(bytes);
    var out = "";
    for (var i = 0; i < std.length; i++) {
        var ch = std[i];
        if (ch === "=") { out += "="; continue; }
        var idx = JIONG_B64_STD.indexOf(ch);
        out += idx >= 0 ? alphabet[idx] : ch;
    }
    return out;
}
function jiongCustomB64Decode(str, alphabet) {
    var out = "";
    for (var i = 0; i < str.length; i++) {
        var ch = str[i];
        if (ch === "=") { out += "="; continue; }
        var idx = alphabet.indexOf(ch);
        out += idx >= 0 ? JIONG_B64_STD[idx] : ch;
    }
    return b64Decode(out);
}
function jiongParseStringLiteral(text, pos) {
    var quote = text[pos];
    var i = pos + 1;
    var out = "";
    while (i < text.length) {
        var ch = text[i];
        if (ch === "\\") {
            var nx = text[i + 1];
            if (nx === "n") { out += "\n"; i += 2; }
            else if (nx === "r") { out += "\r"; i += 2; }
            else if (nx === "t") { out += "\t"; i += 2; }
            else if (nx === "u") { out += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16)); i += 6; }
            else if (nx === "x") { out += String.fromCharCode(parseInt(text.slice(i + 2, i + 4), 16)); i += 4; }
            else { out += nx; i += 2; }
        } else if (ch === quote) {
            return {value: out, end: i + 1};
        } else {
            out += ch;
            i++;
        }
    }
    throw new Error("unterminated string");
}
function jiongExtractConfig(text) {
    var keys = ["JIONG_DEFAULT_HOST", "JIONG_API_PREFIX", "JIONG_APPID", "JIONG_APP_VERSION", "JIONG_CLIENT_VERSION", "JIONG_CUSTOM_B64", "JIONG_AUTH_KEY", "JIONG_AUTH_IV", "JIONG_REQUEST_PUBLIC_KEY", "JIONG_RESPONSE_PRIVATE_KEY", "JIONG_PARSER_BASE", "JIONG_PARSER_SALT", "JIONG_PARSER_AES_KEY", "JIONG_PARSER_AES_IV"];
    var cfg = {};
    keys.forEach(function (k) {
        var re = new RegExp("(?:^|[^A-Za-z0-9_$])" + k + "\\s*=\\s*");
        var m = re.exec(text);
        if (!m) return;
        var pos = m.index + m[0].length;
        var value = "";
        var guard = 0;
        while (pos < text.length && guard < 100) {
            guard++;
            while (pos < text.length && /\s/.test(text[pos])) pos++;
            var ch = text[pos];
            if (ch === '"' || ch === "'" || ch === "`") {
                var parsed = jiongParseStringLiteral(text, pos);
                value += parsed.value;
                pos = parsed.end;
            } else break;
            while (pos < text.length && /\s/.test(text[pos])) pos++;
            if (text[pos] === "+") { pos++; continue; }
            break;
        }
        cfg[k] = value;
    });
    return cfg;
}
async function jiongLoadConfig(force) {
    if (jiongCfg && !force && Date.now() - jiongCfgAt < 30 * 60 * 1000) return jiongCfg;
    var r = await httpReq({url: JIONG_CFG_URL, headers: {"User-Agent": "Mozilla/5.0"}});
    var text = r.text.trim();
    if (text.indexOf("ENC1:") === 0) {
        var cipher = b64Decode(text.slice(5));
        var key = sha256Bytes(JIONG_ENC_PW);
        var plain = aesCbcDecryptRaw(cipher.slice(16), key, cipher.slice(0, 16));
        var pad = plain[plain.length - 1];
        if (pad > 0 && pad <= 16) plain = plain.slice(0, plain.length - pad);
        text = utf8Decode(plain);
    }
    var cfg = jiongExtractConfig(text);
    if (!cfg.JIONG_DEFAULT_HOST || !cfg.JIONG_AUTH_KEY) throw new Error("jiong config incomplete");
    jiongCfg = cfg;
    jiongCfgAt = Date.now();
    return cfg;
}
function jiongCas(text, cfg) {
    var t = String(text || "").trim();
    var direct = tryParseJson(t);
    if (direct) return direct;
    var parts = t.split(".");
    if (parts.length !== 2) throw new Error("jiong cas format");
    var priv = rsaPrivFromPem(cfg.JIONG_RESPONSE_PRIVATE_KEY);
    var rsaBlock = jiongCustomB64Decode(parts[0], cfg.JIONG_CUSTOM_B64);
    var c = bytesToBig(rsaBlock);
    var m = modexpBig(c, priv.d, priv.n);
    var block = bigToBytes(m, priv.k);
    var sep = -1;
    for (var i = 2; i < block.length; i++) { if (block[i] === 0) { sep = i; break; } }
    if (sep < 0) throw new Error("jiong rsa sep");
    var K = block.slice(sep + 1);
    if (K.length !== 16) throw new Error("jiong key len " + K.length);
    var plain = jiongIgt(jiongCustomB64Decode(parts[1], cfg.JIONG_CUSTOM_B64), K, K.slice().reverse(), true);
    return tryParseJson(utf8Decode(plain));
}
async function jiongReq(path, params, bodyObj, retry) {
    var cfg = await jiongLoadConfig(!!retry);
    if (!jiongDevice) jiongDevice = randomBytesArr(16).map(function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
    var ts = String(Date.now());
    var nonce = String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
    var f = utf8Encode(jiongCustomB64Encode(utf8Encode("3.0.0.8-" + ts + "-Android-" + cfg.JIONG_CLIENT_VERSION + "-" + jiongDevice + "-" + nonce), cfg.JIONG_CUSTOM_B64));
    var headers = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "Dart/3.6 (dart:io)",
        "x-version": cfg.JIONG_APP_VERSION,
        "APPID": cfg.JIONG_APPID,
        "ts": ts,
        "Authentication": jiongCustomB64Encode(jiongIgt(f, utf8Encode(cfg.JIONG_AUTH_KEY), utf8Encode(cfg.JIONG_AUTH_IV), false), cfg.JIONG_CUSTOM_B64),
        "tcs": "2",
        "nonce": nonce
    };
    var body;
    if (bodyObj) {
        var A = randomBytesArr(16);
        var pubB64 = String(cfg.JIONG_REQUEST_PUBLIC_KEY).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
        var encA = rsaPubEncryptBytesB64(A, pubB64);
        var encAB = jiongCustomB64Encode(b64Decode(encA), cfg.JIONG_CUSTOM_B64);
        body = encAB + "." + jiongCustomB64Encode(jiongIgt(utf8Encode(JSON.stringify(bodyObj)), A, A.slice().reverse(), false), cfg.JIONG_CUSTOM_B64);
    }
    var base = String(cfg.JIONG_DEFAULT_HOST).replace(/\/+$/, "") + (cfg.JIONG_API_PREFIX ? "/" + String(cfg.JIONG_API_PREFIX).replace(/^\/+|\/+$/g, "") : "");
    var qs = Object.keys(params || {}).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    var r = await httpReq({url: base + path + (qs ? "?" + qs : ""), method: bodyObj ? "POST" : "GET", headers: headers, body: body, decodable: false});
    if ((r.status === 401 || r.status === 403) && !retry) return jiongReq(path, params, bodyObj, true);
    if (r.status !== 200) throw new Error("jiong http " + r.status);
    var parsed;
    try {
        parsed = jiongCas(r.text, cfg);
    } catch (e) {
        if (!retry) return jiongReq(path, params, bodyObj, true);
        throw e;
    }
    if (parsed && parsed.code !== undefined && [0, 200, 20000].indexOf(Number(parsed.code)) < 0 && parsed.success !== true) {
        if ((Number(parsed.code) === 401 || Number(parsed.code) === 403) && !retry) return jiongReq(path, params, bodyObj, true);
        throw new Error("jiong code " + parsed.code);
    }
    return parsed;
}
function jiongData(resp) {
    var e = resp && resp.data !== undefined ? resp.data : resp;
    if (typeof e === "string") { var p = tryParseJson(e); return p || e; }
    return e;
}
function jiongList(resp) {
    var e = jiongData(resp);
    if (Array.isArray(e)) return e;
    var keys = ["list", "items", "records", "videos", "results", "rows", "data"];
    for (var i = 0; i < keys.length; i++) if (e && Array.isArray(e[keys[i]])) return e[keys[i]];
    return [];
}
function jiongRemark(v) {
    var cont = String(v.continu || "");
    var cur = Number((cont.match(/(\d+)/) || [])[1]) || 0;
    var total = Number(v.total) || 0;
    if (Number(v.isend) === 1) return "全" + (total || cur) + "集";
    if (cur > 0) return "更新至" + cur + "集";
    return cont;
}
function jiongMapItem(v) {
    return {
        site: "jiong", id: String(v.id), title: String(v.name || ""),
        year: parseYear(v.year), poster: String(v.pic || ""),
        updatedAt: dateMs(v.updated_at) || 0, remark: jiongRemark(v),
        hot: Number(v.hits) || 0, typeText: String(v.type || "")
    };
}
var jiongSite = {
    key: "jiong", name: "囧次元",
    list: async function (sort, page) {
        var ch = await jiongReq("/app/channel", {"top-level": "true"});
        var chans = jiongList(ch);
        var chId = chans.length ? String(chans[0].id !== undefined ? chans[0].id : chans[0].key) : "1";
        var resp = await jiongReq("/app/video/list", {channel: chId, sort: sort === "hot" ? "hits" : "addtime", limit: 25, page: page || 1});
        var items = jiongList(resp).map(jiongMapItem);
        var total = Number(resp && resp.total) || Number(jiongData(resp) && jiongData(resp).total) || 0;
        return {items: items, hasMore: total ? (page || 1) * 25 < total : items.length >= 25};
    },
    search: async function (kw, page) {
        var resp = await jiongReq("/app/video/search", {key: kw, limit: 25, page: page || 1});
        var items = jiongList(resp).map(jiongMapItem);
        return {items: items, hasMore: items.length >= 25};
    },
    detail: async function (id) {
        var resp = await jiongReq("/app/video/detail", {id: id});
        var d = jiongData(resp) || {};
        var v = d.video || d.detail || d.item || d;
        var epsMap = {};
        var eps = [];
        var parts = v.parts || [];
        if (!parts.length && Number(v.total) > 0) {
            var names = [];
            for (var i = 1; i <= Number(v.total); i++) names.push(String(i));
            parts = [{play: "", part: names}];
        }
        parts.forEach(function (p) {
            (p.part || []).forEach(function (name) {
                var epName = String(name);
                if (!epsMap[epName]) { epsMap[epName] = {name: epName, lines: []}; eps.push(epsMap[epName]); }
                epsMap[epName].lines.push({
                    name: String(p.play_zh || p.play || "囧次元"),
                    url: "jiongplay:" + b64UrlEncodeUtf8(JSON.stringify({id: String(id), play: String(p.play || ""), part: epName})),
                    res: ""
                });
            });
        });
        return {
            title: String(v.name || ""), year: parseYear(v.year), poster: String(v.pic || ""),
            desc: stripHtml(v.content || ""), typeText: String(v.type || ""), episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^jiongplay:(.+)$/);
        if (!m) return null;
        var payload = tryParseJson(b64UrlDecodeToUtf8(m[1]));
        if (!payload) return null;
        var cfg = await jiongLoadConfig(false);
        var resp = await jiongReq("/app/video/play", {id: payload.id, play: payload.play, part: payload.part}, {code: 100666});
        var data = jiongData(resp);
        var arr = Array.isArray(data) ? data : [data];
        var f0 = arr[0] || {};
        var purl = String(f0.url || "");
        if (/^https?:\/\//.test(purl)) return {url: purl, res: ""};
        if (!purl) return null;
        var lua = String(f0.parse || f0.lua || f0.parser || "");
        function pick(re, fallback) { var mm = lua.match(re); return mm ? mm[1] : fallback; }
        var parserBase = pick(/["'](https?:\/\/[^"']+\?url=)["']/i, cfg.JIONG_PARSER_BASE);
        var salt = pick(/data\s*\.\.\s*["']([^"']+)["']\s*\.\.\s*ts/i, cfg.JIONG_PARSER_SALT);
        var luaKey = pick(/aes_key\s*=\s*["']([^"']+)["']/i, cfg.JIONG_PARSER_AES_KEY);
        var luaIv = pick(/aes_iv\s*=\s*["']([^"']+)["']/i, cfg.JIONG_PARSER_AES_IV);
        var ts = String(Date.now());
        var r = await httpReq({url: parserBase + purl + "&t=" + ts, headers: {"x-time": ts, "x-form": "Android", "x-sign1": md5hex(cfg.JIONG_CLIENT_VERSION + salt + ts), "x-sign2": md5hex(purl + salt + ts)}, decodable: false, timeout: 10});
        var parsed = tryParseJson(r.text.trim());
        if (!parsed) {
            var combos = [[luaKey, luaIv], [cfg.JIONG_PARSER_AES_KEY, cfg.JIONG_PARSER_AES_IV]].concat(jiongParserKeys);
            combos.push([luaKey, cfg.JIONG_PARSER_AES_IV], [cfg.JIONG_PARSER_AES_KEY, luaIv]);
            for (var i = 0; i < combos.length; i++) {
                try {
                    var dec = aesCbcDecryptB64Key(r.text.trim(), utf8Encode(combos[i][0]), utf8Encode(combos[i][1]));
                    parsed = tryParseJson(dec);
                    if (parsed) {
                        jiongParserKeys = [combos[i]];
                        break;
                    }
                } catch (e) { /* 试下一组密钥 */ }
            }
        }
        if (!parsed) return null;
        var addrs = parsed.data && parsed.data.playAddr;
        if (Array.isArray(addrs) && addrs.length) {
            function score(t) {
                var e = String(t.desc || "") + " " + String(t.title || "") + " " + String(t.name || "");
                var resScore = /8k/i.test(e) ? 4320 : (/4k/i.test(e) ? 2160 : (Number((e.match(/(\d{3,4})\s*p/i) || [])[1]) || 0));
                return Math.max(Number(t.height) || 0, Math.floor((Number(t.width) || 0) * 9 / 16), resScore);
            }
            var sorted = addrs.filter(function (n) { return n.addr || n.url; }).sort(function (a, b) { return score(b) - score(a); });
            var best = sorted[0];
            if (!best) return null;
            var z = String(best.addr || best.url);
            var domain = best.m3u8FileDomain || best.domain || "";
            var finalUrl = /^https?:\/\//.test(z) ? z : (domain ? String(domain).replace(/\/+$/, "") + "/" + z.replace(/^\//, "") : "");
            if (!finalUrl) return null;
            return {url: finalUrl, res: String(best.desc || best.title || "")};
        }
        var direct = parsed.url || (parsed.data && parsed.data.url) || "";
        if (direct) return {url: String(direct), res: ""};
        return null;
    }
};


// 稀饭动漫 Next：SSR 页面 + Supabase RPC/Edge Function
var XF_BASE = "https://next.xifanacg.com";
var XF_HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36", "Referer": XF_BASE + "/", "Accept-Language": "zh-CN,zh;q=0.9"};
var xfApi = null;
var xfApiAt = 0;
function xfExtractArray(html, key) {
    var needles = ['"' + key + '":[', '\\"' + key + '\\":['];
    for (var n = 0; n < needles.length; n++) {
        var idx = html.indexOf(needles[n]);
        if (idx < 0) continue;
        var start = html.indexOf("[", idx);
        var depth = 0;
        var inStr = false;
        var esc = false;
        for (var i = start; i < html.length; i++) {
            var ch = html[i];
            if (esc) { esc = false; continue; }
            if (ch === "\\") { esc = true; continue; }
            if (ch === '"') { inStr = !inStr; continue; }
            if (inStr) continue;
            if (ch === "[" || ch === "{") depth++;
            else if (ch === "]" || ch === "}") {
                depth--;
                if (depth === 0) {
                    var slice = html.slice(start, i + 1);
                    var parsed = tryParseJson(slice);
                    if (parsed) return parsed;
                    parsed = tryParseJson(slice.replace(/\\"/g, '"').replace(/\\\\/g, "\\"));
                    if (parsed) return parsed;
                    break;
                }
            }
        }
    }
    return null;
}
async function xfDiscover() {
    if (xfApi && Date.now() - xfApiAt < 60 * 60 * 1000) return xfApi;
    var r = await httpReq({url: XF_BASE + "/", headers: XF_HEADERS, decodable: false});
    var re = /["'](https?:\/\/[^"'\s\\]+)["']\s*,\s*["'](sb_publishable_[A-Za-z0-9_-]+)["']/;
    var m = r.text.match(re);
    if (!m) {
        var chunks = [];
        var cm;
        var chunkRe = /\/_next\/static\/chunks\/[A-Za-z0-9._-]+\.js/g;
        var seen = {};
        while ((cm = chunkRe.exec(r.text)) !== null && chunks.length < 40) {
            if (!seen[cm[0]]) { seen[cm[0]] = 1; chunks.push(cm[0]); }
        }
        for (var i = 0; i < chunks.length && !m; i++) {
            try {
                var cr = await httpReq({url: XF_BASE + chunks[i], headers: XF_HEADERS, decodable: false, timeout: 8});
                m = cr.text.match(re);
            } catch (e) { /* 继续扫下一个 chunk */ }
        }
    }
    if (!m) throw new Error("xifan discover failed");
    xfApi = {apiUrl: m[1].replace(/\/+$/, ""), key: m[2]};
    xfApiAt = Date.now();
    return xfApi;
}
async function xfRpc(name, body) {
    var api = await xfDiscover();
    var r = await httpReq({url: api.apiUrl + "/rest/v1/rpc/" + name, method: "POST", headers: {"apikey": api.key, "Authorization": "Bearer " + api.key, "Content-Type": "application/json", "Origin": XF_BASE, "Referer": XF_BASE + "/", "User-Agent": XF_HEADERS["User-Agent"]}, body: JSON.stringify(body)});
    if (r.status === 401) { xfApi = null; api = await xfDiscover(); r = await httpReq({url: api.apiUrl + "/rest/v1/rpc/" + name, method: "POST", headers: {"apikey": api.key, "Authorization": "Bearer " + api.key, "Content-Type": "application/json", "Origin": XF_BASE, "Referer": XF_BASE + "/", "User-Agent": XF_HEADERS["User-Agent"]}, body: JSON.stringify(body)}); }
    if (!Array.isArray(r.json)) throw new Error("xifan rpc bad");
    return r.json;
}
function xfMapItem(v) {
    var cur = Number(v.currentEpisodes !== undefined ? v.currentEpisodes : v.current_episodes) || 0;
    var total = Number(v.totalEpisodes !== undefined ? v.totalEpisodes : v.total_episodes) || 0;
    var finished = v.isFinished || v.is_finished;
    var cover = String(v.coverUrl || v.cover_url || "");
    var imgM = cover.match(/\/_next\/image\?url=([^&]+)/);
    if (imgM) cover = decodeURIComponent(imgM[1]);
    return {
        site: "xifannext", id: String(v.id), title: fixMojibake(v.title || ""),
        year: Number(v.releaseYear || v.release_year) || parseYear(v.releaseDate || v.release_date),
        poster: cover, updatedAt: dateMs(v.lastEpisodeDate) || dateMs(v.releaseDate || v.release_date) || 0,
        remark: finished ? ("全" + (total || cur) + "集") : (cur > 0 ? ("更新至" + cur + "集") : ""),
        hot: Number(v.viewCount || v.view_count) || Number(v.bangumiScore || v.bangumi_score) || 0,
        typeText: String(v.typeName || "动画")
    };
}
var xifannextSite = {
    key: "xifannext", name: "稀饭动漫",
    list: async function (sort, page) {
        if ((page || 1) > 1) return {items: [], hasMore: false};
        if (sort === "hot") {
            var r = await httpReq({url: XF_BASE + "/rankings?kind=trending_week", headers: XF_HEADERS, decodable: false});
            var sections = xfExtractArray(r.text, "sections") || [];
            var items = [];
            sections.forEach(function (sec) {
                if (sec.key === "all" || sec.key === "ongoing") (sec.items || []).forEach(function (v) { items.push(xfMapItem(v)); });
            });
            return {items: items, hasMore: false};
        }
        var r2 = await httpReq({url: XF_BASE + "/recent", headers: XF_HEADERS, decodable: false});
        var windows = xfExtractArray(r2.text, "windows") || [];
        var items2 = [];
        windows.forEach(function (w) {
            if (Number(w.days) === 14) (w.items || []).forEach(function (v) { items2.push(xfMapItem(v)); });
        });
        if (!items2.length && windows.length) (windows[0].items || []).forEach(function (v) { items2.push(xfMapItem(v)); });
        return {items: items2, hasMore: false};
    },
    search: async function (kw, page) {
        var rows = await xfRpc("search_animes", {search_term: kw, page_number: page || 1, items_per_page: 24, sort_by: "release_date", sort_order: "desc", filter_type_id: null, filter_meta_tags: null, filter_is_finished: null, filter_format: null, filter_release_year: null, filter_only_published: true});
        var items = rows.map(xfMapItem).filter(function (x) { return x.id && x.title; });
        var total = rows.length ? Number(rows[0].total_count) || 0 : 0;
        return {items: items, hasMore: total ? (page || 1) * 24 < total : items.length >= 24};
    },
    detail: async function (id) {
        var r = await httpReq({url: XF_BASE + "/anime/" + encodeURIComponent(id), headers: XF_HEADERS, decodable: false});
        var sources = xfExtractArray(r.text, "sources") || [];
        var title = stripHtml((r.text.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "");
        var ld = tryParseJson(((r.text.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1] || ""));
        if (ld && ld.name) title = String(ld.name);
        var epsMap = {};
        var eps = [];
        sources.forEach(function (src) {
            (src.episodes || []).forEach(function (ep) {
                var name = String(ep.title || ("第" + (ep.episode_number || "") + "集"));
                if (!epsMap[name]) { epsMap[name] = {name: name, lines: []}; eps.push(epsMap[name]); }
                epsMap[name].lines.push({
                    name: fixMojibake(src.name || src.code || "稀饭"),
                    url: "xfplay:" + b64UrlEncodeUtf8(JSON.stringify({animeId: String(id), episodeId: ep.id, sourceId: src.id, sourceCode: src.code || ""})),
                    res: ""
                });
            });
        });
        return {
            title: fixMojibake(title), year: ld ? parseYear(ld.datePublished) : 0,
            poster: ld ? String(ld.image || "") : "",
            desc: ld ? String(ld.description || "") : "",
            typeText: ld && ld.genre ? ld.genre.join("/") : "动画", episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^xfplay:(.+)$/);
        if (!m) return null;
        var payload = tryParseJson(b64UrlDecodeToUtf8(m[1]));
        if (!payload) return null;
        var api = await xfDiscover();
        var r = await httpReq({url: api.apiUrl + "/functions/v1/issue-web-playback", method: "POST", headers: {"apikey": api.key, "Authorization": "Bearer " + api.key, "Content-Type": "application/json", "Origin": XF_BASE, "Referer": XF_BASE + "/", "User-Agent": XF_HEADERS["User-Agent"]}, body: JSON.stringify({action: "fallback", episode_id: payload.episodeId, source_id: payload.sourceId})});
        var data = r.json || {};
        var url = "";
        if (Array.isArray(data.candidates)) {
            var hit = data.candidates.filter(function (c) { return String(c.source_id) === String(payload.sourceId) || String(c.source_code) === String(payload.sourceCode); })[0] || data.candidates[0];
            if (hit) url = String(hit.url || "");
        }
        if (!url) url = String(data.url || "");
        if (!url || !/^https?:\/\//.test(url)) return null;
        return {url: url, res: ""};
    }
};


// ===== SHA256 字节版 + HMAC =====
function sha256DigestBytes(input) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var bytes = input.slice();
    var ml = bytes.length;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var bitLen = ml * 8;
    for (var i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) & 0xff);
    function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
        for (var t = 0; t < 16; t++) w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
        for (var t2 = 16; t2 < 64; t2++) {
            var s0 = (rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3)) >>> 0;
            var s1 = (rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10)) >>> 0;
            w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
        }
        var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
        for (var t3 = 0; t3 < 64; t3++) {
            var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
            var ch = ((e & f) ^ ((~e) & g)) >>> 0;
            var t1 = (h + S1 + ch + K[t3] + w[t3]) >>> 0;
            var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
            var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
            var t2v = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2v) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    var out = [];
    H.forEach(function (x) { out.push((x >>> 24) & 0xff, (x >>> 16) & 0xff, (x >>> 8) & 0xff, x & 0xff); });
    return out;
}
function hmacSha256(keyBytes, msgBytes) {
    var key = keyBytes.slice();
    if (key.length > 64) key = sha256DigestBytes(key);
    while (key.length < 64) key.push(0);
    var ipad = key.map(function (b) { return b ^ 0x36; });
    var opad = key.map(function (b) { return b ^ 0x5c; });
    return sha256DigestBytes(opad.concat(sha256DigestBytes(ipad.concat(msgBytes))));
}
// ===== AES-256-GCM =====
function ghashMul(xBytes, hBytes) {
    var x = bytesToBig(xBytes);
    var h = bytesToBig(hBytes);
    var R = 0xe1000000000000000000000000000000n;
    var z = 0n;
    var v = h;
    for (var i = 0; i < 128; i++) {
        if ((x >> BigInt(127 - i)) & 1n) z ^= v;
        if (v & 1n) v = (v >> 1n) ^ R;
        else v = v >> 1n;
    }
    return bigToBytes(z, 16);
}
function aesGcmCrypt(keyBytes, nonce, data, decrypt) {
    var ek = aesExpandKey(keyBytes);
    var H = aesEncryptBlock(new Array(16).fill(0), ek);
    var j0 = nonce.slice(0, 12).concat([0, 0, 0, 1]);
    function ctrCrypt(input, startCounter) {
        var out = [];
        var counter = startCounter.slice();
        for (var off = 0; off < input.length; off += 16) {
            var ks = aesEncryptBlock(counter, ek);
            for (var i = 0; i < 16 && off + i < input.length; i++) out.push(input[off + i] ^ ks[i]);
            var cnum = ((counter[12] << 24) | (counter[13] << 16) | (counter[14] << 8) | counter[15]) >>> 0;
            cnum = (cnum + 1) >>> 0;
            counter[12] = (cnum >>> 24) & 0xff; counter[13] = (cnum >>> 16) & 0xff; counter[14] = (cnum >>> 8) & 0xff; counter[15] = cnum & 0xff;
        }
        return out;
    }
    var counter2 = j0.slice();
    counter2[15] = 2;
    var cipher, plain;
    if (decrypt) {
        plain = ctrCrypt(data, counter2);
        cipher = data;
    } else {
        cipher = ctrCrypt(data, counter2);
        plain = data;
    }
    var y = new Array(16).fill(0);
    for (var off2 = 0; off2 < cipher.length; off2 += 16) {
        for (var i2 = 0; i2 < 16; i2++) y[i2] ^= (cipher[off2 + i2] || 0);
        y = ghashMul(y, H);
    }
    var lenBlock = [0, 0, 0, 0, 0, 0, 0, 0];
    var bitLen = cipher.length * 8;
    for (var i3 = 7; i3 >= 0; i3--) lenBlock.push(Math.floor(bitLen / Math.pow(2, i3 * 8)) & 0xff);
    for (var i4 = 0; i4 < 16; i4++) y[i4] ^= lenBlock[i4];
    y = ghashMul(y, H);
    var s = aesEncryptBlock(j0, ek);
    var tag = y.map(function (b, idx) { return b ^ s[idx]; });
    return {data: decrypt ? plain : cipher, tag: tag};
}
// ===== zlib（deflate 存储块 + inflate 全解码）=====
function adler32(bytes) {
    var a = 1, b = 0;
    for (var i = 0; i < bytes.length; i++) {
        a = (a + bytes[i]) % 65521;
        b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
}
function deflateStored(bytes) {
    var out = [];
    if (!bytes.length) return [1, 0, 0, 255, 255];
    for (var off = 0; off < bytes.length; off += 65535) {
        var chunk = bytes.slice(off, off + 65535);
        var last = off + 65535 >= bytes.length ? 1 : 0;
        out.push(last);
        out.push(chunk.length & 0xff, (chunk.length >> 8) & 0xff);
        var nlen = 65535 - chunk.length;
        out.push(nlen & 0xff, (nlen >> 8) & 0xff);
        chunk.forEach(function (b) { out.push(b); });
    }
    return out;
}
function zlibDeflate(bytes) {
    var body = deflateStored(bytes);
    var ad = adler32(bytes);
    return [0x78, 0x01].concat(body).concat([(ad >>> 24) & 0xff, (ad >>> 16) & 0xff, (ad >>> 8) & 0xff, ad & 0xff]);
}
function inflateRaw(bytes) {
    var pos = 0;
    var bitBuf = 0;
    var bitCnt = 0;
    function bits(n) {
        while (bitCnt < n) {
            bitBuf |= (bytes[pos++] || 0) << bitCnt;
            bitCnt += 8;
        }
        var v = bitBuf & ((1 << n) - 1);
        bitBuf >>= n;
        bitCnt -= n;
        return v;
    }
    function buildHuff(lengths) {
        var maxBits = 0;
        lengths.forEach(function (l) { if (l > maxBits) maxBits = l; });
        var blCount = new Array(maxBits + 1).fill(0);
        lengths.forEach(function (l) { if (l) blCount[l]++; });
        var code = 0;
        var nextCode = new Array(maxBits + 1).fill(0);
        for (var b = 1; b <= maxBits; b++) {
            code = (code + blCount[b - 1]) << 1;
            nextCode[b] = code;
        }
        var table = {};
        lengths.forEach(function (l, sym) {
            if (l) {
                table[l + ":" + nextCode[l]] = sym;
                nextCode[l]++;
            }
        });
        return {table: table, maxBits: maxBits};
    }
    function decodeSym(huff) {
        var code = 0;
        for (var len = 1; len <= huff.maxBits; len++) {
            code = (code << 1) | bits(1);
            var sym = huff.table[len + ":" + code];
            if (sym !== undefined) return sym;
        }
        throw new Error("inflate bad code");
    }
    var LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    var LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    var DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    var DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    var out = [];
    var finalBlock = 0;
    while (!finalBlock) {
        finalBlock = bits(1);
        var btype = bits(2);
        if (btype === 0) {
            bitBuf = 0;
            bitCnt = 0;
            var len = (bytes[pos] || 0) | ((bytes[pos + 1] || 0) << 8);
            pos += 4;
            for (var i = 0; i < len; i++) out.push(bytes[pos++]);
        } else {
            var litHuff, distHuff;
            if (btype === 1) {
                var litLen = [];
                for (var i2 = 0; i2 < 288; i2++) litLen.push(i2 < 144 ? 8 : (i2 < 256 ? 9 : (i2 < 280 ? 7 : 8)));
                litHuff = buildHuff(litLen);
                distHuff = buildHuff(new Array(32).fill(5));
            } else if (btype === 2) {
                var hlit = bits(5) + 257;
                var hdist = bits(5) + 1;
                var hclen = bits(4) + 4;
                var order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
                var clen = new Array(19).fill(0);
                for (var i3 = 0; i3 < hclen; i3++) clen[order[i3]] = bits(3);
                var cHuff = buildHuff(clen);
                var lengths = [];
                while (lengths.length < hlit + hdist) {
                    var sym = decodeSym(cHuff);
                    if (sym < 16) lengths.push(sym);
                    else if (sym === 16) {
                        var rep = 3 + bits(2);
                        var prev = lengths[lengths.length - 1];
                        for (var r = 0; r < rep; r++) lengths.push(prev);
                    } else if (sym === 17) {
                        var rep2 = 3 + bits(3);
                        for (var r2 = 0; r2 < rep2; r2++) lengths.push(0);
                    } else {
                        var rep3 = 11 + bits(7);
                        for (var r3 = 0; r3 < rep3; r3++) lengths.push(0);
                    }
                }
                litHuff = buildHuff(lengths.slice(0, hlit));
                distHuff = buildHuff(lengths.slice(hlit));
            } else {
                throw new Error("inflate btype");
            }
            while (true) {
                var sym2 = decodeSym(litHuff);
                if (sym2 === 256) break;
                if (sym2 < 256) {
                    out.push(sym2);
                } else {
                    var li = sym2 - 257;
                    var length = LEN_BASE[li] + bits(LEN_EXTRA[li]);
                    var dsym = decodeSym(distHuff);
                    var dist = DIST_BASE[dsym] + bits(DIST_EXTRA[dsym]);
                    var start = out.length - dist;
                    for (var k = 0; k < length; k++) out.push(out[start + k]);
                }
            }
        }
    }
    return out;
}
function zlibInflate(bytes) {
    return inflateRaw(bytes.slice(2));
}
// ===== P-256 ECDH =====
var P256 = {
    p: BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
    a: BigInt("0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc"),
    b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
    gx: BigInt("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
    gy: BigInt("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"),
    n: BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551")
};
function p256Mod(x) {
    var r = x % P256.p;
    return r < 0n ? r + P256.p : r;
}
function p256Inv(x) {
    return modexpBig(p256Mod(x), P256.p - 2n, P256.p);
}
function p256Add(P, Q) {
    if (!P) return Q;
    if (!Q) return P;
    var lam;
    if (P.x === Q.x) {
        if (p256Mod(P.y + Q.y) === 0n) return null;
        lam = p256Mod((3n * P.x * P.x + P256.a) * p256Inv(2n * P.y));
    } else {
        lam = p256Mod((Q.y - P.y) * p256Inv(Q.x - P.x));
    }
    var x = p256Mod(lam * lam - P.x - Q.x);
    var y = p256Mod(lam * (P.x - x) - P.y);
    return {x: x, y: y};
}
function p256Mul(k, P) {
    var result = null;
    var addend = P;
    while (k > 0n) {
        if (k & 1n) result = p256Add(result, addend);
        addend = p256Add(addend, addend);
        k >>= 1n;
    }
    return result;
}
function p256KeyPair() {
    var priv = bytesToBig(randomBytesArr(32)) % (P256.n - 1n) + 1n;
    var pub = p256Mul(priv, {x: P256.gx, y: P256.gy});
    var pubBytes = [4].concat(bigToBytes(pub.x, 32)).concat(bigToBytes(pub.y, 32));
    return {priv: priv, pubBytes: pubBytes};
}
function p256Shared(priv, peerPubBytes) {
    var x = bytesToBig(peerPubBytes.slice(1, 33));
    var y = bytesToBig(peerPubBytes.slice(33, 65));
    var shared = p256Mul(priv, {x: x, y: y});
    return bigToBytes(shared.x, 32);
}


// 咕噜：ECDH 会话 + AES-256-GCM Protobuf RPC
var GULU_EP = "http://103.45.132.22:19987/app/bn/v2";
var GULU_UA = "Dalvik/2.1.0 (Linux; U; Android 11; Pixel 4)";
var GULU_RESOLVERS = [
    ["CO4K_", "https://co4k.1ljx.com:32010/api/?key=6db7285d-c228-4cee-918e-67a01ef7c3f8&url="],
    ["rose_", "https://co4k.1ljx.com:32010/api/?key=6db7285d-c228-4cee-918e-67a01ef7c3f8&url="],
    ["NBY-", "https://api.nbyjson.top:7788/api/?key=8LJohkjTZHC2F9ct48&url="],
    ["qsvip-", "https://jf.hxx2023.cc/api?key=Uw5rZokFSAywqcLN&url="],
    ["qingshan-", "https://jf.hxx2023.cc/api?key=Uw5rZokFSAywqcLN&url="],
    ["JP-", "http://111.170.58.215:4470/api.php?id="],
    ["xfy-", "http://172.247.189.48:7788/dsxt/api.php?user=xt&key=969632c8da19b3ef8c56e5b51011d5e0&j=19227eae77225a30&url="]
];
var GULU_SOURCE_NAMES = {dyttm3u8: "电影天堂", bfzym3u8: "暴风资源", lzm3u8: "量子资源", ffm3u8: "非凡资源", qq: "腾讯视频", qiyi: "爱奇艺", youku: "优酷", newxfyun: "咕噜4K", xfyun: "咕噜4K二线", CO4K: "咖啡4K超清", jplink: "金牌极速", rose: "玫瑰4K", NBY: "蚂蚁资源", qsvip: "旋风VIP", qingshan: "青山资源"};
var guluSession = null;
var guluSessionAt = 0;
async function guluPost(bodyBytes, headers, isText) {
    var h = {"User-Agent": GULU_UA, "X-Player-Page-Protection": "1"};
    Object.keys(headers || {}).forEach(function (k) { h[k] = headers[k]; });
    var opts = {url: GULU_EP, method: "POST", headers: h, decodable: false, timeout: 15};
    if (isText) opts.body = bodyBytes;
    else opts.bodyBytes = bodyBytes;
    var r = await httpReq(opts);
    return textToBytesLatin1(r.text);
}
async function guluRpc(sess, svc, method, payload, isAppinfo) {
    var ts = Date.now();
    var inner = pbFieldInt(1, ts).concat(pbFieldInt(2, svc)).concat(pbFieldInt(3, method)).concat(pbFieldStr(4, sess.device)).concat(pbFieldStr(5, "")).concat(pbFieldBytes(6, payload)).concat(pbFieldInt(7, ts));
    var nonce = randomBytesArr(12);
    var enc = aesGcmCrypt(sess.key, nonce, deflateStored(inner), false);
    var outer = pbFieldInt(1, ts).concat(pbFieldBytes(2, nonce.concat(enc.data).concat(enc.tag)));
    var respBytes = await guluPost(outer, {"Content-Type": "application/x-protobuf", "X-Session-Id": sess.id});
    var outerF = pbParse(respBytes);
    var d = pbFirst(outerF, 2);
    if (!d || d.bytes.length < 28) throw new Error("gulu bad resp");
    var cipher = d.bytes.slice(12, d.bytes.length - 16);
    var tag = d.bytes.slice(d.bytes.length - 16);
    var dec = aesGcmCrypt(sess.key, d.bytes.slice(0, 12), cipher, true);
    if (b64Encode(dec.tag) !== b64Encode(tag)) throw new Error("gulu gcm tag");
    var plain = inflateRaw(dec.data);
    var h = pbParse(plain);
    var code = pbNum(h, 2);
    if (code !== 0 && code !== 200) throw new Error("gulu rpc code " + code);
    var p = pbFirst(h, 4);
    return p ? p.bytes : [];
}
async function guluHandshake() {
    var kp = p256KeyPair();
    var hsKey = randomBytesArr(16).map(function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
    var iv = randomBytesArr(16);
    var plain = pbFieldBytes(1, kp.pubBytes).concat(pbFieldStr(2, "1.0.0")).concat(pbFieldBytes(3, pbFieldInt(1, 1).concat(pbFieldInt(2, 1)).concat(pbFieldInt(3, 1))));
    var keyBytes = utf8Encode(hsKey);
    var cipher = aesCbcEncryptRaw((function () { var z = zlibDeflate(plain); var pad = 16 - (z.length % 16); for (var i = 0; i < pad; i++) z.push(pad); return z; })(), keyBytes, iv);
    var bodyText = b64Encode(iv.concat(cipher));
    var respBytes = await guluPost(bodyText, {"Content-Type": "text/plain", "X-Handshake-Key": hsKey}, true);
    var respText = utf8Decode(respBytes).trim();
    var respRaw = b64Decode(respText);
    var dec = aesCbcDecryptRaw(respRaw.slice(16), keyBytes, respRaw.slice(0, 16));
    var pad2 = dec[dec.length - 1];
    if (pad2 > 0 && pad2 <= 16) dec = dec.slice(0, dec.length - pad2);
    var fields = pbParse(zlibInflate(dec));
    var sessionId = pbStr(fields, 1);
    var serverPubF = pbFirst(fields, 2);
    if (!sessionId || !serverPubF) throw new Error("gulu handshake parse");
    var shared = p256Shared(kp.priv, serverPubF.bytes);
    var inner = hmacSha256(utf8Encode(sessionId), shared);
    var sessionKey = hmacSha256(inner, utf8Encode("v2-session"));
    var sess = {id: sessionId, key: sessionKey, device: randomBytesArr(16).map(function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("")};
    var appinfo = pbFieldStr(1, "v2").concat(pbFieldStr(2, "android")).concat(pbFieldStr(3, "gulu")).concat(pbFieldBytes(4, pbFieldStr(1, "咕噜咕噜").concat(pbFieldStr(2, "2.3.0")).concat(pbFieldStr(3, "com.asjdhjhd.mgd.p5")).concat(pbFieldStr(4, "ac5255c0b1c436df1790e011b772bc1f")).concat(pbFieldStr(5, "20127"))));
    await guluRpc(sess, 1, 0, appinfo, true);
    guluSession = sess;
    guluSessionAt = Date.now();
    return sess;
}
async function guluCall(svc, method, payload) {
    if (!guluSession || Date.now() - guluSessionAt > 3 * 60 * 60 * 1000) await guluHandshake();
    try {
        return await guluRpc(guluSession, svc, method, payload);
    } catch (e) {
        guluSession = null;
        await guluHandshake();
        return guluRpc(guluSession, svc, method, payload);
    }
}
function guluMapItem(f) {
    var types = (f[17] || []).map(function (v) { return v.str || ""; }).filter(Boolean).slice(0, 2).join("、");
    return {
        site: "gulu", id: String(pbNum(f, 1)), title: pbStr(f, 3),
        year: pbNum(f, 2) || 0, poster: pbStr(f, 6) || pbStr(f, 7),
        updatedAt: 0, remark: pbStr(f, 11) || pbStr(f, 9) || pbStr(f, 20),
        hot: 0, typeText: types
    };
}
function guluParseList(bytes) {
    var top = pbParse(bytes);
    var fields = [66, 1];
    for (var i = 0; i < fields.length; i++) {
        var items = pbMsgs(top, fields[i]).map(guluMapItem).filter(function (x) { return x.id && x.id !== "0" && x.title; });
        if (items.length) return items;
    }
    return [];
}
var guluSite = {
    key: "gulu", name: "咕噜",
    list: async function (sort, page) {
        var typeId = sort === "hot" ? 9 : 9;
        var bytes = await guluCall(3, 66, pbFieldInt(1, typeId).concat(pbFieldInt(2, page || 1)));
        var items = guluParseList(bytes);
        return {items: items, hasMore: items.length >= 10};
    },
    search: async function (kw, page) {
        var payload = pbFieldStr(1, kw).concat(pbFieldInt(2, page || 1)).concat(pbFieldBytes(5, pbFieldInt(1, 1).concat(pbFieldInt(2, 0)).concat(pbFieldStr(3, "vod_hits_week"))));
        var bytes = await guluCall(3, 61, payload);
        var items = guluParseList(bytes);
        return {items: items, hasMore: items.length >= 10};
    },
    detail: async function (id) {
        var bytes = await guluCall(3, 62, pbFieldInt(1, BigInt(id)).concat(pbFieldStr(4, "APP_PLATFORM_ANDROID_TV")).concat(pbFieldInt(5, 0)));
        var f = pbParse(bytes);
        var types = (f[11] || []).map(function (v) { return v.str || ""; }).filter(Boolean).slice(0, 3).join("、");
        var epsMap = {};
        var eps = [];
        pbMsgs(f, 75).forEach(function (lf) {
            var source = pbStr(lf, 1);
            var lineName = GULU_SOURCE_NAMES[source] || source || "咕噜";
            pbMsgs(lf, 2).forEach(function (ef) {
                var num = pbNum(ef, 1);
                var url = pbStr(ef, 3);
                var title = pbStr(ef, 4);
                var name = title && !/^\d+$/.test(title) ? title : ("第" + num + "集");
                if (!epsMap[name]) { epsMap[name] = {name: name, lines: []}; eps.push(epsMap[name]); }
                epsMap[name].lines.push({name: lineName, url: "guluplay:" + b64UrlEncodeUtf8(JSON.stringify({source: source, url: url})), res: lineName});
            });
        });
        return {
            title: pbStr(f, 5), year: parseYear(pbStr(f, 30)), poster: pbStr(f, 13),
            desc: stripHtml(pbStr(f, 21) || pbStr(f, 6)), typeText: types, episodes: eps
        };
    },
    play: async function (line) {
        var m = String(line.url || "").match(/^guluplay:(.+)$/);
        if (!m) return null;
        var payload = tryParseJson(b64UrlDecodeToUtf8(m[1]));
        if (!payload) return null;
        var url = String(payload.url || "");
        if (/^https?:\/\//.test(url) && /\.(m3u8|mp4|mkv|flv|ts|mpd)(\?|#|$)/i.test(url)) return {url: url, res: ""};
        if ((payload.source === "pylg" || payload.source === "tocyyds") && typeof juzhiSite !== "undefined") {
            try {
                var viaJz = await juzhiSite.play({url: "jzplay:" + b64UrlEncodeUtf8(JSON.stringify({source: payload.source, path: url}))});
                if (viaJz && viaJz.url) return viaJz;
            } catch (e) { /* 落回解析接口 */ }
        }
        for (var i = 0; i < GULU_RESOLVERS.length; i++) {
            if (url.indexOf(GULU_RESOLVERS[i][0]) === 0) {
                var r = await httpReq({url: GULU_RESOLVERS[i][1] + encodeURIComponent(url), headers: {"User-Agent": "okhttp/4.1.0", "Referer": "https://glgl.tv/"}, timeout: 10});
                var resolved = r.json && (r.json.url || r.json.playUrl || "");
                if (resolved && /^https?:\/\//.test(String(resolved))) return {url: String(resolved), res: ""};
                return null;
            }
        }
        if (/^https?:\/\//.test(url) && !/\.html(\?|#|$)/i.test(url)) return {url: url, res: ""};
        return null;
    }
};

var SITES = [guaziSite, jinpaiSite, hanxiaoquanSite, anichSite, xingyaSite, dbkuSite, dashixiongSite, yingtanSite, juxiafanSite, juzhiSite, jiongSite, xifannextSite, guluSite];

