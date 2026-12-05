// 懂片帝信息模块 Rex v1.2.0
// 信息模块：懂片帝片库更新目录 + TMDB 日历，不提供播放。
// v1.2.0: 国漫/日漫/电视剧/电影/综艺五入口改走上游追剧日历 actual 事件 (available_at 真实更新时刻新→旧连续列表)，
// 只保留 TMDB 绑定条目，排除 AI 剧/动态漫；纪录片入口删除；短剧保持浏览列表。
// 数据源: dongpiandi.ai 官方 /v1 目录接口 (HMAC-SHA256 签名直连, 协议见 PROTOCOL.md)
// 形态: 按动漫共和国 v2.2.3 定版经验库 (EXPERIENCE.md) — TMDB 型优先、统一打分匹配、缓存版本失效。
var WidgetMetadata = {
    id: "rex.dongpiandi.info",
    title: "懂片帝更新",
    version: "1.2.0",
    requiredVersion: "0.0.7",
    contentType: "video",
    detailCacheDuration: 600,
    description: "信息模块：懂片帝片库更新目录 + TMDB 日历，不提供播放。国漫/日漫/电视剧/电影/综艺按上游追剧日历的真实更新时刻新到旧连续呈现，只含 TMDB 已绑定的条目（排除 AI 剧/动态漫）；点开 TMDB 条目可看播出日历与观看记录。",
    author: "dongpiandi",
    site: "https://dongpiandi.ai",
    modules: [
        {id: "guoman", title: "国漫", functionName: "loadCalendarList", type: "video", cacheDuration: 600, params: [
            {name: "boundKind", title: "类别", type: "constant", value: "guoman"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "latest"}, {title: "热播", value: "trending"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "riman", title: "日漫", functionName: "loadCalendarList", type: "video", cacheDuration: 600, params: [
            {name: "boundKind", title: "类别", type: "constant", value: "riman"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "latest"}, {title: "热播", value: "trending"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "series", title: "电视剧", functionName: "loadCalendarList", type: "video", cacheDuration: 600, params: [
            {name: "boundKind", title: "类别", type: "constant", value: "series"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "latest"}, {title: "热播", value: "trending"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "movie", title: "电影", functionName: "loadCalendarList", type: "video", cacheDuration: 600, params: [
            {name: "boundKind", title: "类别", type: "constant", value: "movie"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "latest"}, {title: "热播", value: "trending"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "variety", title: "综艺", functionName: "loadCalendarList", type: "video", cacheDuration: 600, params: [
            {name: "boundKind", title: "类别", type: "constant", value: "variety"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "latest"}, {title: "热播", value: "trending"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "shortdrama", title: "短剧", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "kind", title: "分类", type: "constant", value: "short_drama"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "latest"}, {title: "热播", value: "trending"}]},
            {name: "page", title: "页码", type: "page"}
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
            {name: "page", title: "页码", type: "page"}
        ]
    }
};

// ===== 常量 =====
var BASE = "https://dongpiandi.ai";
var SIGN_KEY = "8b9a908a05eac640e1ee06f52acaa741bfe4ba9e004eeffdbeb635e532e06666";
var PAGE_LIMIT = 20;
var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
var KIND_LABELS = {movie: "电影", series: "电视剧", anime: "动漫", variety: "综艺", short_drama: "短剧", documentary: "纪录片", sports: "体育"};

// 日历管线 (五入口): 结果缓存 600s / 未完成 60s 下轮续; 往前翻天上限 7 天; 总预算 20s
var CAL_CACHE_TTL_MS = 600 * 1000;
var CAL_INCOMPLETE_TTL_MS = 60 * 1000;
var CAL_BUDGET_MS = 20000;
var CAL_MAX_DAYS = 7;
var CAL_DAY_PAGES_MAX = 10;
var CAL_META_BROWSE_PAGES = 12;
var CAL_DETAIL_BATCH = 12;
var CAL_RESOLVE_GROUP = 20;
var CAL_META_TTL_MS = 30 * 24 * 3600 * 1000;
var CAL_META_MISSING_TTL_MS = 24 * 3600 * 1000;
// AI 剧/动态漫标记 (实测字段证据见 PROTOCOL.md): genres 命中或标题含动态漫/动态漫画
var MARK_GENRES = { "动态漫": 1, "漫剧": 1, "AI动漫": 1, "AI剧": 1, "AI短剧": 1, "AI漫剧": 1, "短剧": 1, "沙雕": 1 };

// ===== 基础工具 =====
function utf8Encode(str) {
    var bytes = [];
    var s = String(str == null ? "" : str);
    for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c < 0x80) bytes.push(c);
        else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
        else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
            var c2 = s.charCodeAt(i + 1);
            if (c2 >= 0xdc00 && c2 <= 0xdfff) {
                var cp = 0x10000 + ((c - 0xd800) * 0x400) + (c2 - 0xdc00);
                bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
                i++;
            } else bytes.push(0xef, 0xbf, 0xbd);
        } else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return bytes;
}
function utf8Decode(bytes) {
    var out = "", i = 0;
    while (i < bytes.length) {
        var b = bytes[i] & 0xff;
        if (b < 0x80) { out += String.fromCharCode(b); i += 1; }
        else if (b >= 0xc2 && b <= 0xdf && i + 1 < bytes.length) { out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f)); i += 2; }
        else if (b >= 0xe0 && b <= 0xef && i + 2 < bytes.length) { out += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f)); i += 3; }
        else if (b >= 0xf0 && b <= 0xf4 && i + 3 < bytes.length) {
            var cp = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) | ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f);
            cp -= 0x10000;
            out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
            i += 4;
        } else { out += "�"; i += 1; }
    }
    return out;
}
var B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var B64_VAL = {};
(function () { for (var i = 0; i < B64_CHARS.length; i++) B64_VAL[B64_CHARS.charAt(i)] = i; })();
function b64Encode(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
        var b0 = bytes[i] & 0xff, b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0, b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0;
        out += B64_CHARS.charAt(b0 >> 2) + B64_CHARS.charAt(((b0 & 3) << 4) | (b1 >> 4)) +
            (i + 1 < bytes.length ? B64_CHARS.charAt(((b1 & 15) << 2) | (b2 >> 6)) : "=") +
            (i + 2 < bytes.length ? B64_CHARS.charAt(b2 & 63) : "=");
    }
    return out;
}
function b64Decode(str) {
    var s = String(str || "").replace(/[^A-Za-z0-9+/=]/g, "");
    var bytes = [];
    for (var i = 0; i < s.length; i += 4) {
        var v0 = B64_VAL[s.charAt(i)] || 0, v1 = B64_VAL[s.charAt(i + 1)] || 0;
        var c2 = s.charAt(i + 2), c3 = s.charAt(i + 3);
        var v2 = c2 === "=" || c2 === "" ? 0 : (B64_VAL[c2] || 0);
        var v3 = c3 === "=" || c3 === "" ? 0 : (B64_VAL[c3] || 0);
        bytes.push(((v0 << 2) | (v1 >> 4)) & 0xff);
        if (c2 !== "=" && c2 !== "") bytes.push((((v1 & 15) << 4) | (v2 >> 2)) & 0xff);
        if (c3 !== "=" && c3 !== "") bytes.push((((v2 & 3) << 6) | v3) & 0xff);
    }
    return bytes;
}
function b64UrlEncodeUtf8(str) {
    return b64Encode(utf8Encode(str)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64UrlDecodeToUtf8(b64url) {
    var s = String(b64url || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return utf8Decode(b64Decode(s));
}
function cleanText(s) { return String(s == null ? "" : s).replace(/[$#]/g, " ").replace(/\s+/g, " ").trim(); }
function stripHtml(s) { return cleanText(String(s == null ? "" : s).replace(/<[^>]*>/g, " ")); }
function randHex(bytes) {
    var out = "";
    for (var i = 0; i < bytes; i++) {
        var v = Math.floor(Math.random() * 256) ^ ((Date.now() >> (i % 4) * 8) & 0xff);
        out += (v & 0xff).toString(16).padStart(2, "0");
    }
    return out;
}

// ===== SHA-256 / HMAC-SHA256 (纯 JS, Rex 无 CryptoJS) =====
var SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];
function sha256Bytes(input) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var bytes = input.slice();
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    // 64 位长度 (本场景 < 2^32 位, 高 32 位为 0)
    bytes.push(0, 0, 0, 0, (bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff);
    function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
        for (var t = 0; t < 16; t++) {
            w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
        }
        for (var t2 = 16; t2 < 64; t2++) {
            var s0 = (rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3)) >>> 0;
            var s1 = (rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10)) >>> 0;
            w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
        }
        var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
        for (var t3 = 0; t3 < 64; t3++) {
            var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
            var ch = ((e & f) ^ (~e & g)) >>> 0;
            var temp1 = (h + S1 + ch + SHA256_K[t3] + w[t3]) >>> 0;
            var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
            var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
            var temp2 = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    var out = [];
    H.forEach(function (x) { out.push((x >>> 24) & 0xff, (x >>> 16) & 0xff, (x >>> 8) & 0xff, x & 0xff); });
    return out;
}
function bytesToHex(bytes) {
    return bytes.map(function (b) { return (b & 0xff).toString(16).padStart(2, "0"); }).join("");
}
function hmacSha256Hex(keyStr, msgStr) {
    var key = utf8Encode(keyStr);
    if (key.length > 64) key = sha256Bytes(key);
    while (key.length < 64) key.push(0);
    var ipad = key.map(function (b) { return b ^ 0x36; });
    var opad = key.map(function (b) { return b ^ 0x5c; });
    var inner = sha256Bytes(ipad.concat(utf8Encode(msgStr)));
    return bytesToHex(sha256Bytes(opad.concat(inner)));
}

// ===== 接口层: 签名 + 在途去重 + 重试一次 (仅目录类 GET 接口) =====
function signHeaders(method, pathWithQuery) {
    var ts = String(Date.now());
    var nonce = randHex(16);
    var sig = hmacSha256Hex(SIGN_KEY, method + "\n" + pathWithQuery + "\n" + ts + "\n" + nonce);
    return {
        "x-ai-movie-client-name": "movie-search-frontend",
        "x-ai-movie-client-version": "1.0.0",
        "x-ai-movie-build-version": "dongpiandi-v2026.11.30.3-dongpiandi-brand-cacdac1c5edc-web",
        "x-ai-movie-timestamp": ts,
        "x-ai-movie-nonce": nonce,
        "x-ai-movie-signature": sig,
        "Accept": "application/json",
        "User-Agent": UA
    };
}
function buildQuery(params) {
    var parts = [];
    Object.keys(params || {}).forEach(function (k) {
        var v = params[k];
        if (v === undefined || v === null || v === "") return;
        parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(v)));
    });
    return parts.length ? "?" + parts.join("&") : "";
}
var API_INFLIGHT = {};
async function apiGet(path, params) {
    var fullPath = path + buildQuery(params);
    if (API_INFLIGHT[fullPath]) return API_INFLIGHT[fullPath];
    var p = (async function () {
        var lastErr = null;
        for (var attempt = 0; attempt < 2; attempt++) {
            try {
                var r = await Widget.http.request({
                    url: BASE + fullPath,
                    method: "GET",
                    timeout: 10,
                    headers: signHeaders("GET", fullPath)
                });
                return r.data;
            } catch (e) {
                lastErr = e;
                var msg = String((e && e.message) || e);
                if (/^HTTP 4/.test(msg)) throw e;
            }
        }
        throw lastErr || new Error("请求失败");
    })();
    API_INFLIGHT[fullPath] = p;
    try { return await p; } finally { delete API_INFLIGHT[fullPath]; }
}
// browse 专用: 上游偶发整页空快照, 空页重试一次
async function browseGet(params) {
    var data = await apiGet("/v1/browse/catalog", params);
    var cards = data && Array.isArray(data.cards) ? data.cards : [];
    // 上游偶发空响应: 最多再试 2 次
    for (var i = 0; i < 2 && !cards.length; i++) {
        var retry = await apiGet("/v1/browse/catalog", params).catch(function () { return null; });
        if (retry && Array.isArray(retry.cards) && retry.cards.length) return retry;
    }
    return data;
}
function storageAvailable() {
    return typeof Widget !== "undefined" && Widget && Widget.storage && typeof Widget.storage.get === "function" && typeof Widget.storage.set === "function";
}
function tmdbAvailable() {
    return typeof Widget !== "undefined" && Widget && Widget.tmdb && typeof Widget.tmdb.get === "function";
}
function storageRead(key) {
    if (!storageAvailable()) return null;
    var v = null;
    try { v = Widget.storage.get(key); } catch (e) { return null; }
    if (v == null) return null;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { return null; } }
    return v && typeof v === "object" ? v : null;
}
function storageWrite(key, value) {
    if (!storageAvailable()) return;
    try { Widget.storage.set(key, value); } catch (e) {}
}

// ===== 标题归一化与匹配 (复用 dmghg 定版规则) =====
var TRAD2SIMP = {};
(function () {
var trad = "東賊傳復龍戰術師劍靈樂機動畫國萬雙門開關進遠運邊達選遺鄉鐵銀銅鏡長間隊險隱雜離難雲電霧靜響頂順須預領風飛飯館馬驅騎驗髮鬥鳥鳴鷹麗麥黃點齊齒龜俠獵獸醫藥衛裝製複規視覺覽話語說誰調談請論諸諾謀謂謎謝證識譯議護變讓豐貝負財貨質購賞賢賣賜賴趨跡躍車軍軒輕較載輔輝輻輸轟辯農迴週遊過遙遜遞鄰鄭醜釋鑄鑽閉閒閣閱闖闢陞陳陽際隸隻雞";
var simp = "东贼传复龙战术师剑灵乐机动画国万双门开关进远运边达选遗乡铁银铜镜长间队险隐杂离难云电雾静响顶顺须预领风飞饭馆马驱骑验发斗鸟鸣鹰丽麦黄点齐齿龟侠猎兽医药卫装制复规视觉览话语说谁调谈请论诸诺谋谓谜谢证识译议护变让丰贝负财货质购赏贤卖赐赖趋迹跃车军轩轻较载辅辉辐输轰辩农回周游过遥逊递邻郑丑释铸钻闭闲阁阅闯辟升陈阳际隶只鸡";
for (var i = 0; i < trad.length && i < simp.length; i++) TRAD2SIMP[trad.charAt(i)] = simp.charAt(i);
})();
function normTitle(s) {
return String(s == null? "": s).replace(/[\s·：:（）()\[\]《》「」『』・\-—_~～!！?？,，.。/、|｜"'’‘“”]/g, "").replace(/./g, function (c) { return TRAD2SIMP[c] || c;}).toLowerCase();
}
function matchTier(titleNorm, kwNorm) {
if (!kwNorm) return 3;
if (titleNorm === kwNorm) return 0;
if (titleNorm.indexOf(kwNorm) === 0) return 1;
if (titleNorm.indexOf(kwNorm) >= 0) return 2;
return 3;
}
// TMDB 查询词: 去季号 (任意位置) 与后缀。TMDB 按整剧聚合, 季/篇变体绑同一条目。
function stripTitleSuffix(title) {
var t = String(title || "").trim();
for (var i = 0; i < 3; i++) {
var nt = t.replace(/第[0-9一二三四五六七八九十百零]+[季部]/g, "")
.replace(/\s*第[0-9一二三四五六七八九十百零]+[篇章]\s*$/, "")
.replace(/\s*(剧场版|特别篇|总集篇|最终季|OVA|SP|真人版|短剧版|特别版)\s*$/i, "")
.replace(/\s*\(\s*(真人版|特别版|短剧版)\s*\)\s*$/, "")
.trim();
if (nt === t) break;
t = nt;
}
var q = t.replace(/\s+/g, "");
return q || String(title || "").replace(/\s+/g, "");
}
var KEYWORD_ALIASES = ["keyword", "searchKeyword", "key", "q", "query", "text", "title", "name", "input", "wd", "kw", "searchText", "value"];
var NON_KEYWORD_KEYS = {page: 1, offset: 1, kind: 1, sortBy: 1, sort: 1, language: 1, timezone: 1, userId: 1, configId: 1, type: 1, id: 1, link: 1, actionId: 1, itemId: 1, count: 1, folder: 1};
function keywordFromValue(v, depth) {
if (v == null) return "";
depth = depth || 0;
if (depth > 3) return "";
if (Array.isArray(v)) {
for (var i = 0; i < v.length; i++) { var s = keywordFromValue(v[i], depth + 1); if (s) return s;}
return "";
}
if (typeof v === "object") return keywordFromValue(v.value!= null? v.value: (v.text!= null? v.text: v.keyword), depth + 1);
return String(v).trim();
}
function extractKeyword(params) {
if (params == null) return "";
if (typeof params === "string" || typeof params === "number") return String(params).trim();
if (typeof params!== "object") return "";
var scopes = [params];
if (params.params && typeof params.params === "object") scopes.push(params.params);
if (params.query && typeof params.query === "object") scopes.push(params.query);
if (params.data && typeof params.data === "object") scopes.push(params.data);
var i, s;
for (i = 0; i < scopes.length; i++) {
for (var a = 0; a < KEYWORD_ALIASES.length; a++) {
s = keywordFromValue(scopes[i][KEYWORD_ALIASES[a]]);
if (s) return decodeKeyword(s);
}
}
for (i = 0; i < scopes.length; i++) {
for (var k in scopes[i]) {
if (NON_KEYWORD_KEYS[k] || KEYWORD_ALIASES.indexOf(k) >= 0) continue;
s = keywordFromValue(scopes[i][k]);
if (s) return decodeKeyword(s);
}
}
return "";
}
function decodeKeyword(s) {
if (/%[0-9a-fA-F]{2}/.test(s)) {
try { return decodeURIComponent(s).trim();} catch (e) {}
}
return s;
}
function pageNumOf(params) {
var n = Math.floor(Number(params && params.page));
return isFinite(n) && n >= 1? n: 1;
}

// ===== TMDB 匹配 (统一打分: 名称精确100 > 别名精确90 > 名称前缀60 > 别名前缀50 > 包含) =====
// 同分决胜: 匹配长度 -> 年份一致 (电影年份权重高, 同名新旧作决胜) -> 动漫 genre 16 (仅 anime 分类)
// -> popularity -> 搜索序。别名精确必须高于名称前缀 (海贼王/海贼王女教训)。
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
function tmdbNameScore(r, strippedNorm, mediaType) {
    var name = mediaType === "movie" ? (r && r.title) : (r && r.name);
    var orig = mediaType === "movie" ? (r && r.original_title) : (r && r.original_name);
    var a = tmdbScoreOf(normTitle(name), strippedNorm, false);
    var b = tmdbScoreOf(normTitle(orig), strippedNorm, false);
    if (b.score > a.score || (b.score === a.score && b.len > a.len)) return b;
    return a;
}
function tmdbYearOf(r, mediaType) {
    var d = String((mediaType === "movie" ? (r && r.release_date) : (r && r.first_air_date)) || "");
    return /^\d{4}/.test(d) ? d.slice(0, 4) : "";
}
function tmdbYearHit(r, yearHint, mediaType) {
    if (!yearHint) return 0;
    return tmdbYearOf(r, mediaType) === String(yearHint) ? 1 : 0;
}
function tmdbGenreHit(r, kindHint) {
    if (kindHint !== "anime") return 0;
    var g = r && r.genre_ids;
    return (Array.isArray(g) && g.indexOf(16) >= 0) ? 1 : 0;
}
function tmdbBetter(a, b) {
    if (a.score !== b.score) return a.score > b.score;
    if (a.len !== b.len) return a.len > b.len;
    if (a.yearHit !== b.yearHit) return a.yearHit > b.yearHit;
    if (a.genreHit !== b.genreHit) return a.genreHit > b.genreHit;
    var pa = Number(a.r && a.r.popularity) || 0, pb = Number(b.r && b.r.popularity) || 0;
    if (pa !== pb) return pa > pb;
    return a.idx < b.idx;
}
async function resolveTmdbQuery(query, mediaType, yearHint, kindHint) {
    if (!tmdbAvailable() || !query) return null;
    var strippedNorm = normTitle(query);
    if (strippedNorm.length < 2) return null;
    var searchPath = mediaType === "movie" ? "search/movie" : "search/tv";
    // 搜索不带年份参数 (年份只作打分决胜): 带年份过滤时查无结果需重试, 冷解析调用数翻倍
    var body = await Widget.tmdb.get(searchPath, {params: {query: query, page: 1, language: "zh-CN"}});
    var results = (body && Array.isArray(body.results)) ? body.results : [];
    var best = null;
    results.slice(0, 10).forEach(function (r, idx) {
        if (!r || !(Number(r.id) > 0)) return;
        var s = tmdbNameScore(r, strippedNorm, mediaType);
        if (!(s.score > 0)) return;
        var cand = {r: r, score: s.score, len: s.len, yearHit: tmdbYearHit(r, yearHint, mediaType), genreHit: tmdbGenreHit(r, kindHint), idx: idx};
        if (!best || tmdbBetter(cand, best)) best = cand;
    });
    if (best && best.score >= 100) return best.r;
    var cands = results.filter(function (r) { return r && Number(r.id) > 0; }).slice(0, 5);
    await Promise.all(cands.map(function (r, idx) {
        var altPath = (mediaType === "movie" ? "movie/" : "tv/") + r.id + "/alternative_titles";
        return Widget.tmdb.get(altPath, {params: {}}).then(function (alt) {
            var titles = [];
            if (alt && Array.isArray(alt.results)) titles = alt.results;
            else if (alt && Array.isArray(alt.titles)) titles = alt.titles;
            var bs = {score: 0, len: 0};
            titles.forEach(function (t) {
                var s = tmdbScoreOf(normTitle(t && t.title), strippedNorm, true);
                if (s.score > bs.score || (s.score === bs.score && s.len > bs.len)) bs = s;
            });
            if (bs.score > 0) {
                var cand = {r: r, score: bs.score, len: bs.len, yearHit: tmdbYearHit(r, yearHint, mediaType), genreHit: tmdbGenreHit(r, kindHint), idx: idx};
                if (!best || tmdbBetter(cand, best)) best = cand;
            }
        }).catch(function () {});
    }));
    return best ? best.r : null;
}
function buildTmdbItem(base, m, mediaType) {
    var item = {
        id: Number(m.id),
        type: "tmdb",
        mediaType: mediaType,
        title: base.title
    };
    if (base.subtitle) item.subtitle = base.subtitle;
    var poster = String(m.poster_path || "").trim();
    if (poster) item.posterPath = poster;
    else if (base.coverUrl) item.coverUrl = base.coverUrl;
    var air = String((mediaType === "movie" ? m.release_date : m.first_air_date) || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(air)) item.releaseDate = air;
    else if (base.releaseDate) item.releaseDate = base.releaseDate;
    if (typeof m.vote_average === "number" && m.vote_average > 0) item.rating = m.vote_average;
    var desc = stripHtml(m.overview);
    if (desc) item.description = desc.length > 300 ? desc.slice(0, 300) : desc;
    else if (base.description) item.description = base.description;
    if (base.genreTitle) item.genreTitle = base.genreTitle;
    if (typeof base._upd === "number") item._upd = base._upd;
    if (typeof base._heat === "number") item._heat = base._heat;
    if (base._vid) item._vid = base._vid;
    return item;
}
function withTimeoutMs(p, ms) {
    if (typeof setTimeout !== "function" || !(ms > 0)) return Promise.resolve(null);
    return Promise.race([p, new Promise(function (resolve) { setTimeout(function () { resolve(null); }, ms); })]);
}
var TMDB_NEG_TTL_MS = 7 * 24 * 3600 * 1000;
var TMDB_RESOLVE_BUDGET_MS = 2500;
var TMDB_RESOLVE_BATCH = 12;
var TMDB_MATCH_VERSION = 1;
function tmdbCacheRead(key) {
    if (!storageAvailable()) return null;
    var v = null;
    try { v = Widget.storage.get("tmdbtitle:" + key); } catch (e) { return null; }
    if (v == null) return null;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { return null; } }
    if (!v || typeof v !== "object" || typeof v.id !== "number") return null;
    if (v.v !== TMDB_MATCH_VERSION) return null;
    return v;
}
function tmdbCacheWrite(key, m, mediaType) {
    if (!storageAvailable()) return;
    try {
        if (m && Number(m.id) > 0) {
            Widget.storage.set("tmdbtitle:" + key, {
                v: TMDB_MATCH_VERSION,
                id: Number(m.id), ts: Date.now(),
                posterPath: String(m.poster_path || ""),
                releaseDate: String((mediaType === "movie" ? m.release_date : m.first_air_date) || ""),
                rating: typeof m.vote_average === "number" ? m.vote_average : 0,
                overview: String(m.overview || "").slice(0, 300)
            });
        } else {
            Widget.storage.set("tmdbtitle:" + key, {v: TMDB_MATCH_VERSION, id: 0, ts: Date.now()});
        }
    } catch (e) {}
}
function cachedToMatch(c) {
    return {id: c.id, poster_path: c.posterPath || "", first_air_date: c.releaseDate || "", release_date: c.releaseDate || "", vote_average: c.rating || 0, overview: c.overview || ""};
}
// 输入 url 型条目数组 (条目带 _kind/_mediaType 内部字段), 返回 {items 同序数组 (命中换 tmdb 型), complete 是否全部解析完成}
// complete=false 表示预算内未解析完: 未完成条目保持 url 型返回, 已完成查询的缓存已写入, 下轮打开续解析 (不会永久缺席)
async function resolveTmdbFull(items, budgetMs) {
    if (!items || !items.length) return {items: items || [], complete: true};
    var budget = (typeof budgetMs === "number" && budgetMs > 0) ? budgetMs : TMDB_RESOLVE_BUDGET_MS;
    var deadline = Date.now() + budget;
    var perItem = items.map(function (it) {
        var mediaType = it && it._mediaType === "movie" ? "movie" : "tv";
        var q = stripTitleSuffix(it && it.title);
        var yearHint = /^\d{4}/.test(String((it && it.releaseDate) || "")) ? String(it.releaseDate).slice(0, 4) : "";
        return {item: it, mediaType: mediaType, kindHint: (it && it._kind) || "", q: q, key: mediaType + ":" + normTitle(q), yearHint: yearHint, match: null, resolved: false};
    });
    var toQuery = {};
    perItem.forEach(function (p) {
        if (!p.key || normTitle(p.q).length < 2) { p.resolved = true; return; }
        var c = tmdbCacheRead(p.key);
        if (c) {
            if (c.id > 0) { p.match = cachedToMatch(c); p.resolved = true; return; }
            if (Date.now() - (Number(c.ts) || 0) < TMDB_NEG_TTL_MS) { p.resolved = true; return; }
        }
        if (!toQuery[p.key]) toQuery[p.key] = {q: p.q, mediaType: p.mediaType, yearHint: p.yearHint, kindHint: p.kindHint};
        else if (!toQuery[p.key].yearHint && p.yearHint) toQuery[p.key].yearHint = p.yearHint;
    });
    var queryKeys = Object.keys(toQuery);
    if (queryKeys.length && tmdbAvailable()) {
        var results = {};
        for (var b = 0; b < queryKeys.length; b += TMDB_RESOLVE_BATCH) {
            var batch = queryKeys.slice(b, b + TMDB_RESOLVE_BATCH);
            await Promise.all(batch.map(function (key) {
                var remain = deadline - Date.now();
                if (remain <= 50) { results[key] = {done: false}; return null; }
                var tq = toQuery[key];
                var p = resolveTmdbQuery(tq.q, tq.mediaType, tq.yearHint, tq.kindHint).then(function (m) { return {done: true, m: m}; }).catch(function () { return {done: true, m: null, err: true}; });
                if (typeof setTimeout === "function") {
                    return withTimeoutMs(p, remain).then(function (r) { results[key] = r || {done: false}; });
                }
                return p.then(function (r) { results[key] = r; });
            }));
            if (deadline - Date.now() <= 50) break;
        }
        perItem.forEach(function (p) {
            if (p.resolved) return;
            var r = results[p.key];
            if (r && r.done) {
                p.resolved = true;
                p.match = r.m;
                if (r.err) p.err = true;
                if (!r.err) tmdbCacheWrite(p.key, r.m, p.mediaType);
            }
        });
    }
    var complete = perItem.every(function (p) { return p.resolved && !p.err; });
    var outItems = perItem.map(function (p) {
        var out = p.match ? buildTmdbItem(p.item, p.match, p.mediaType) : p.item;
        return out;
    });
    return {items: outItems, complete: complete};
}
async function resolveTmdb(items, budgetMs) {
    var r = await resolveTmdbFull(items, budgetMs);
    return r.items;
}
function stripInternal(item) {
    if (!item || typeof item !== "object") return item;
    var out = {};
    Object.keys(item).forEach(function (k) { if (k.charAt(0) !== "_") out[k] = item[k]; });
    return out;
}

// ===== 条目映射与列表 =====
function mediaTypeOfKind(kind) {
    return kind === "movie" ? "movie" : "tv";
}
function mapCard(c, withKindLabel) {
    var kind = String((c && c.content_kind) || "");
    var title = cleanText(c && c.title);
    var remarks = cleanText(c && c.remarks);
    var year = String((c && c.year) || "");
    var subtitleParts = [];
    if (withKindLabel && KIND_LABELS[kind]) subtitleParts.push(KIND_LABELS[kind]);
    if (remarks) subtitleParts.push(remarks);
    else if (/^\d{4}$/.test(year)) subtitleParts.push(year);
    var item = {
        id: "dpd_" + String(c.id),
        type: "url",
        title: title,
        link: "dpd:" + String(c.id),
        _kind: kind,
        _mediaType: mediaTypeOfKind(kind)
    };
    if (subtitleParts.length) item.subtitle = subtitleParts.join(" · ");
    if (c && c.poster_url) item.coverUrl = String(c.poster_url);
    if (/^\d{4}$/.test(year)) item.releaseDate = year + "-01-01";
    var genres = (c && Array.isArray(c.genres)) ? c.genres.filter(Boolean) : [];
    if (genres.length) item.genreTitle = String(genres[0]);
    return item;
}
function sortParamsOf(params) {
    var sortBy = String((params && params.sortBy) || "latest");
    if (sortBy === "trending") return {sort: "trending", window: "day"};
    return {intent: "latest_catalog"};
}
async function browseList(params, kind, withKindLabel) {
    var page = pageNumOf(params);
    var q = sortParamsOf(params);
    q.page = page;
    q.limit = PAGE_LIMIT;
    if (kind) q.kind = kind;
    var data = await browseGet(q);
    var cards = (data && Array.isArray(data.cards)) ? data.cards : [];
    var seen = {};
    var items = [];
    cards.forEach(function (c) {
        if (!c || !c.id || !c.title) return;
        if (seen[String(c.id)]) return;
        seen[String(c.id)] = 1;
        items.push(mapCard(c, withKindLabel));
    });
    // TMDB 型优先 (体育类条目 TMDB 无对应, 跳过解析保速度; 其余解析)
    var resolved;
    if (kind === "sports") resolved = items;
    else resolved = await resolveTmdb(items);
    return resolved.map(stripInternal);
}
function isMarkedTitle(title) {
    return /动态漫|动态漫画/.test(String(title || ""));
}
function isMarkedGenres(genres) {
    return (Array.isArray(genres) ? genres : []).some(function (g) { return !!MARK_GENRES[String(g)]; });
}
function isMarkedCard(c) {
    return isMarkedTitle(c && c.title) || isMarkedGenres(c && c.genres);
}
// ===== 五入口 (国漫/日漫/电视剧/电影/综艺): 追剧日历 actual 事件管线 =====
// 按日往前取 actual 事件 (forecast.kind=actual 且 available_at 非空), available_at 新→旧连续列表 (跨天衔接, 不限今日);
// 国漫/日漫拆分与 AI 剧/动态漫排除走元数据联表 (日历事件无 area/language/genres):
//   storage 缓存 calmeta:v1:{variantId} (30 天) → 浏览卡片补 (上限 12 页) → 详情补 (并行 12);
// 联表只对 TMDB 绑定成功的条目做 (先绑定后分类, 最终集合与先分类后绑定一致, 联表量大降);
// TMDB 只留绑定条目; 凑满一页 20 条为止, 往前上限 7 天, 总预算 20s;
// 预算未完成时结果缓存只写 60s, 下轮打开续 (元数据/TMDB 缓存已落盘, 已绑定不永久缺席)。
// 分页: 第 1 页为最近 20 条绑定事件, 后续页继续往前翻; 结果缓存键含页码与当日日期水位, 跨日不串页。
function animeOriginOf(c) {
    var genres = (c && Array.isArray(c.genres)) ? c.genres.map(String) : [];
    var area = String((c && c.area) || "");
    if (area === "日本") return "JP";
    var isCn = ["中国大陆", "中国", "香港", "台湾", "中国香港", "中国台湾"].indexOf(area) >= 0 || genres.indexOf("国产动漫") >= 0 || genres.indexOf("国创(B站)") >= 0 || genres.indexOf("国漫") >= 0;
    var isJp = genres.indexOf("日本动漫") >= 0 || String((c && c.language) || "") === "日语";
    if (isCn && !isJp) return "CN";
    if (isJp) return "JP";
    return "";
}
function calKindOf(boundKind) {
    return (boundKind === "guoman" || boundKind === "riman") ? "anime" : boundKind;
}
function fmtUpdatedAt(iso) {
    var t = Date.parse(String(iso || ""));
    if (!isFinite(t)) return "";
    var p = cstParts(t);
    var md = p.date.slice(5).split("-");
    return Number(md[0]) + "月" + Number(md[1]) + "日 " + p.time;
}
function isActualEvent(e) {
    if (!e || !e.variant_id || !e.title) return false;
    if (!e.forecast || e.forecast.kind !== "actual") return false;
    return isFinite(Date.parse(String(e.available_at || "")));
}
// 同一作品多日多次更新只计最近一次: 按 variant 去重保留最新时刻; 排序新→旧, 同刻热度高者在前, 再以 variant id 定序保确定性
function mergeCalendarEvents(events) {
    var byVid = {};
    (events || []).forEach(function (e) {
        if (!e || !e._vid) return;
        var cur = byVid[e._vid];
        if (!cur || e._upd > cur._upd || (e._upd === cur._upd && (e._heat || 0) > (cur._heat || 0))) byVid[e._vid] = e;
    });
    var out = Object.keys(byVid).map(function (k) { return byVid[k]; });
    out.sort(function (a, b) {
        if (b._upd !== a._upd) return b._upd - a._upd;
        if ((b._heat || 0) !== (a._heat || 0)) return (b._heat || 0) - (a._heat || 0);
        return a._vid < b._vid ? -1 : (a._vid > b._vid ? 1 : 0);
    });
    return out;
}
function parseQueryString(qs) {
    var out = {};
    String(qs || "").split("&").forEach(function (pair) {
        if (!pair) return;
        var i = pair.indexOf("=");
        var k = i >= 0 ? pair.slice(0, i) : pair;
        var v = i >= 0 ? pair.slice(i + 1) : "";
        try { out[decodeURIComponent(k)] = decodeURIComponent(v); } catch (e) { out[k] = v; }
    });
    return out;
}
async function fetchCalendarDay(kind, date, weekday, deadline) {
    var events = [];
    var resp = await apiGet("/v1/watch-calendar", {week: date, sort: "heat", kind: kind, weekday: weekday, limit: 50});
    var pages = 0;
    var completeDay = true;
    while (resp && pages < CAL_DAY_PAGES_MAX) {
        pages++;
        var day = null;
        (Array.isArray(resp.days) ? resp.days : []).forEach(function (d) { if (d && d.weekday === weekday) day = d; });
        var group = day && day.groups ? day.groups[kind] : null;
        if (!group) break;
        (Array.isArray(group.preview) ? group.preview : []).forEach(function (e) { events.push(e); });
        var more = group.more_url;
        if (!more) break;
        if (deadline && Date.now() >= deadline) { completeDay = false; break; }
        var qi = String(more).indexOf("?");
        var path = qi >= 0 ? String(more).slice(0, qi) : String(more);
        var params = parseQueryString(qi >= 0 ? String(more).slice(qi + 1) : "");
        resp = await apiGet(path, params);
    }
    return {events: events, completeDay: completeDay};
}
function calMetaRead(vid) {
    var v = storageRead("calmeta:v1:" + vid);
    if (!v || v.v !== 1) return null;
    var ttl = v.missing ? CAL_META_MISSING_TTL_MS : CAL_META_TTL_MS;
    if (Date.now() - (Number(v.ts) || 0) >= ttl) return null;
    return v;
}
function calMetaWrite(vid, meta) {
    storageWrite("calmeta:v1:" + vid, meta);
}
function metaFromCard(c) {
    return {
        v: 1, ts: Date.now(),
        area: String((c && c.area) || ""),
        language: String((c && c.language) || ""),
        genres: (c && Array.isArray(c.genres)) ? c.genres.map(String) : [],
        kind: String((c && c.content_kind) || "")
    };
}
// 为候选事件补元数据: 缓存 → 浏览卡片 (上限 CAL_META_BROWSE_PAGES 页, 连续两批零命中停) → 详情 (并行批)
// 返回 {meta: {vid: meta}, complete: 是否全部补齐}
async function ensureCalendarMeta(vids, kind, deadline) {
    var meta = {};
    var misses = [];
    vids.forEach(function (vid) {
        var m = calMetaRead(vid);
        if (m) meta[vid] = m;
        else misses.push(vid);
    });
    var complete = true;
    if (misses.length) {
        var missSet = {};
        misses.forEach(function (vid) { missSet[vid] = 1; });
        // 浏览补页耗尽标记 (1h): 同 kind 短期内不再重复拉浏览页, 缺口直走详情
        var browseDone = storageRead("calmeta:browseDone:" + kind);
        var browseFresh = browseDone && Date.now() - (Number(browseDone.ts) || 0) < 3600 * 1000;
        var zeroBatches = 0;
        var browseNaturalStop = false;
        for (var base = 1; !browseFresh && base <= CAL_META_BROWSE_PAGES && misses.length && Date.now() < deadline; base += 4) {
            var pageNums = [];
            for (var pp = base; pp <= Math.min(CAL_META_BROWSE_PAGES, base + 3); pp++) pageNums.push(pp);
            var datas = await Promise.all(pageNums.map(function (p) {
                return browseGet({intent: "latest_catalog", kind: kind, page: p, limit: PAGE_LIMIT}).catch(function () { return null; });
            }));
            var hits = 0;
            datas.forEach(function (data) {
                (data && Array.isArray(data.cards) ? data.cards : []).forEach(function (c) {
                    if (!c || !c.id) return;
                    var m = metaFromCard(c);
                    calMetaWrite(String(c.id), m);
                    if (missSet[String(c.id)]) { meta[String(c.id)] = m; delete missSet[String(c.id)]; hits++; }
                });
            });
            misses = Object.keys(missSet);
            if (!misses.length) { browseNaturalStop = true; break; }
            if (hits === 0) { zeroBatches++; if (zeroBatches >= 2) { browseNaturalStop = true; break; } } else zeroBatches = 0;
            if (base + 3 >= CAL_META_BROWSE_PAGES) browseNaturalStop = true;
        }
        if (browseNaturalStop) storageWrite("calmeta:browseDone:" + kind, {ts: Date.now()});
        if (misses.length && Date.now() >= deadline) complete = false;
        for (var b = 0; b < misses.length; b += CAL_DETAIL_BATCH) {
            if (Date.now() >= deadline) { complete = false; break; }
            var batch = misses.slice(b, b + CAL_DETAIL_BATCH);
            await Promise.all(batch.map(function (vid) {
                return apiGet("/v1/catalog/" + encodeURIComponent(vid)).then(function (det) {
                    if (det && det.id) {
                        var m = metaFromCard(det);
                        calMetaWrite(vid, m);
                        meta[vid] = m;
                    } else {
                        calMetaWrite(vid, {v: 1, ts: Date.now(), missing: 1, area: "", language: "", genres: [], kind: ""});
                        meta[vid] = calMetaRead(vid);
                    }
                }).catch(function (e) {
                    var msg = String((e && e.message) || e);
                    if (/^HTTP 4/.test(msg)) {
                        calMetaWrite(vid, {v: 1, ts: Date.now(), missing: 1, area: "", language: "", genres: [], kind: ""});
                        meta[vid] = calMetaRead(vid);
                    } else {
                        complete = false;
                    }
                });
            }));
        }
        vids.forEach(function (vid) { if (!meta[vid]) complete = false; });
    }
    return {meta: meta, complete: complete};
}
function calEventKept(e, meta, boundKind) {
    if (isMarkedTitle(e && e.title)) return false;
    if (!meta || meta.missing) return false;
    if (isMarkedGenres(meta.genres)) return false;
    if (boundKind === "guoman") return animeOriginOf(meta) === "CN";
    if (boundKind === "riman") return animeOriginOf(meta) === "JP";
    return true;
}
function mapCalendarEvent(e, kind) {
    var label = cleanText(e.latest_episode_label);
    var when = fmtUpdatedAt(e.available_at);
    var parts = [];
    if (label) parts.push(label);
    if (when) parts.push(when);
    var item = {
        id: "dpd_" + String(e.variant_id),
        type: "url",
        title: cleanText(e.title),
        link: "dpd:" + String(e.variant_id),
        _kind: kind,
        _mediaType: mediaTypeOfKind(kind),
        _vid: String(e.variant_id),
        _upd: Date.parse(String(e.available_at)),
        _heat: Number(e.heat_score) || 0
    };
    if (parts.length) item.subtitle = parts.join(" · ");
    if (e.poster_url) item.coverUrl = String(e.poster_url);
    var year = String(e.year || "");
    if (/^\d{4}$/.test(year)) item.releaseDate = year + "-01-01";
    return item;
}
async function loadCalendarList(params) {
    params = params || {};
    var boundKind = String(params.boundKind || "");
    if (["guoman", "riman", "series", "movie", "variety"].indexOf(boundKind) < 0) boundKind = "guoman";
    var sortBy = String(params.sortBy || "latest") === "trending" ? "trending" : "latest";
    var page = pageNumOf(params);
    var today = cstParts(Date.now()).date;
    var cacheKey = "callist:v3:" + boundKind + ":" + sortBy + ":" + page + ":" + today;
    var cached = storageRead(cacheKey);
    if (cached && Array.isArray(cached.items) && Date.now() - (Number(cached.ts) || 0) < (Number(cached.ttl) || CAL_CACHE_TTL_MS)) {
        return cached.items;
    }
    var kind = calKindOf(boundKind);
    var need = page * PAGE_LIMIT;
    var bound = [];
    var seenVid = {};
    var seenTmdb = {};
    var complete = true;
    var deadline = Date.now() + CAL_BUDGET_MS;
    var stopAll = false;
    for (var d = 0; d < CAL_MAX_DAYS && !stopAll; d++) {
        if (bound.length >= need) break;
        var dayInfo = cstParts(Date.now() - d * 86400000);
        var dayRes = null;
        try {
            dayRes = await fetchCalendarDay(kind, dayInfo.date, dayInfo.weekday, deadline);
        } catch (e) {
            complete = false;
            break;
        }
        if (!dayRes.completeDay) complete = false;
        var fresh = [];
        dayRes.events.forEach(function (e) {
            if (!isActualEvent(e)) return;
            var vid = String(e.variant_id);
            if (seenVid[vid]) return;
            seenVid[vid] = 1;
            if (isMarkedTitle(e.title)) return;
            fresh.push(e);
        });
        if (!fresh.length) { if (!dayRes.completeDay) break; continue; }
        // 先按时刻序解析 TMDB, 只对绑定成功的条目做元数据联表分类 (联表量从全部候选降到绑定子集);
        // 最终集合与「先分类后绑定」一致: 绑定 ∧ 分类保留, 按时刻序取前 need。
        var cands = mergeCalendarEvents(fresh.map(function (e) { return mapCalendarEvent(e, kind); }));
        var dayDone = false;
        for (var g = 0; g < cands.length && !dayDone; g += CAL_RESOLVE_GROUP) {
            var remain = deadline - Date.now();
            if (remain <= 100) { complete = false; stopAll = true; break; }
            var group = cands.slice(g, g + CAL_RESOLVE_GROUP);
            var r = await resolveTmdbFull(group, remain);
            if (!r.complete) complete = false;
            var boundCands = r.items.filter(function (out) { return out && out.type === "tmdb"; });
            if (boundCands.length) {
                var metaRes = await ensureCalendarMeta(boundCands.map(function (out) { return out._vid; }), kind, deadline);
                if (!metaRes.complete) complete = false;
                boundCands.forEach(function (out) {
                    var meta = metaRes.meta[out._vid];
                    if (!calEventKept({title: out.title}, meta, boundKind)) return;
                    if (seenTmdb[out.id]) return;
                    seenTmdb[out.id] = 1;
                    var genres = (meta && Array.isArray(meta.genres)) ? meta.genres.filter(Boolean) : [];
                    if (genres.length && !out.genreTitle) out.genreTitle = String(genres[0]);
                    bound.push(out);
                });
            }
            if (bound.length >= need) {
                var threshold = bound[need - 1]._upd;
                var nextCand = cands[g + CAL_RESOLVE_GROUP];
                if (!nextCand || nextCand._upd < threshold) dayDone = true;
            }
        }
        if (!dayRes.completeDay) break;
    }
    bound = mergeCalendarEvents(bound);
    if (sortBy === "trending") {
        bound.sort(function (a, b) {
            if ((b._heat || 0) !== (a._heat || 0)) return (b._heat || 0) - (a._heat || 0);
            return b._upd - a._upd;
        });
    }
    var slice = bound.slice((page - 1) * PAGE_LIMIT, page * PAGE_LIMIT).map(stripInternal);
    storageWrite(cacheKey, {ts: Date.now(), ttl: complete ? CAL_CACHE_TTL_MS : CAL_INCOMPLETE_TTL_MS, items: slice});
    return slice;
}
async function loadList(params) {
    params = params || {};
    var kind = String(params.kind || "variety");
    if (!KIND_LABELS[kind]) kind = "variety";
    return browseList(params, kind, false);
}

// ===== 北京时间工具 (详情更新时刻展示用) =====
function cstParts(ms) {
    var d = new Date(ms + 8 * 3600 * 1000);
    var iso = d.toISOString();
    var dow = d.getUTCDay();
    return {date: iso.slice(0, 10), time: iso.slice(11, 16), weekday: dow === 0 ? 7 : dow};
}
function cstDateOf(iso) {
    var t = Date.parse(String(iso || ""));
    if (!isFinite(t)) return "";
    return cstParts(t).date;
}

// ===== 搜索: 多页合并 + 归一化重排 + 强匹配早退 + TMDB 投机预热 =====
function searchTierOf(c, kwNorm) {
    var tier = matchTier(normTitle(c && c.title), kwNorm);
    if (tier > 0 && normTitle(stripTitleSuffix(c && c.title)) === kwNorm) tier = 0;
    if (tier > 0 && c && Array.isArray(c.aliases)) {
        for (var i = 0; i < c.aliases.length; i++) {
            if (normTitle(c.aliases[i]) === kwNorm) { tier = 0; break; }
        }
    }
    return tier;
}
var PREWARM_DONE = {};
function prewarmTmdb(keyword) {
    if (!tmdbAvailable()) return;
    var q = stripTitleSuffix(keyword);
    if (normTitle(q).length < 2) return;
    ["tv", "movie"].forEach(function (mt) {
        var key = mt + ":" + normTitle(q);
        if (PREWARM_DONE[key] || tmdbCacheRead(key)) return;
        PREWARM_DONE[key] = 1;
        resolveTmdbQuery(q, mt, "", mt === "tv" ? "anime" : "movie").then(function (m) {
            if (m) tmdbCacheWrite(key, m, mt);
        }).catch(function () {});
    });
}
async function search(params) {
    var keyword = extractKeyword(params);
    if (!keyword) return [];
    var page = pageNumOf(params);
    var kwNorm = normTitle(keyword);
    prewarmTmdb(keyword);
    var seen = {};
    var scored = [];
    var idxBase = 0;
    var queryText = keyword;
    for (var p = 1; p <= 3; p++) {
        var data = await browseGet({q: queryText, page: p, limit: PAGE_LIMIT});
        var cards = (data && Array.isArray(data.cards)) ? data.cards : [];
        if (p === 1 && !cards.length) {
            // 上游对「流浪地球2」这类尾随数字的词返回空, 退到去尾随数字的基词再查, 重排仍按原词
            var base = keyword.replace(/[0-9０-９]+$/, "");
            if (base && base !== keyword) {
                queryText = base;
                data = await browseGet({q: queryText, page: p, limit: PAGE_LIMIT});
                cards = (data && Array.isArray(data.cards)) ? data.cards : [];
            }
        }
        var pageStrong = false;
        cards.forEach(function (c, idx) {
            if (!c || !c.id || !c.title) return;
            if (seen[String(c.id)]) return;
            seen[String(c.id)] = 1;
            var tier = searchTierOf(c, kwNorm);
            if (tier === 0) pageStrong = true;
            scored.push({item: mapCard(c, true), tier: tier, idx: idxBase + idx});
        });
        idxBase += cards.length;
        if (!cards.length) break;
        if (pageStrong && scored.length >= 15) break;
        var pg = data && data.pagination;
        if (pg && pg.has_more === false) break;
    }
    scored.sort(function (a, b) { return a.tier !== b.tier ? a.tier - b.tier : a.idx - b.idx; });
    var items = scored.map(function (s) { return s.item; });
    var slice = items.slice((page - 1) * PAGE_LIMIT, page * PAGE_LIMIT);
    var resolved = await resolveTmdb(slice);
    return resolved.map(stripInternal);
}

// ===== 详情: 只返回元数据 (更新状态/集数作文字信息), 不返回分集播放链接 =====
async function loadDetail(link) {
    var m = String(link || "").match(/dpd:([A-Za-z0-9_-]+)/);
    var id = m ? m[1] : String(link || "").trim();
    if (!id || id === "0") throw new Error("详情 ID 无效");
    var s = await apiGet("/v1/catalog/" + encodeURIComponent(id));
    if (!s || !s.id) return [];
    var year = String(s.year || "");
    var progress = cleanText(s.episode_progress_text || s.remarks);
    var recent = (s && typeof s.recent_update === "object" && s.recent_update) ? s.recent_update : {};
    var recentText = cleanText(recent.display_text);
    var recentDate = cstDateOf(recent.last_updated_at);
    var recentTime = recentDate ? cstParts(Date.parse(String(recent.last_updated_at))).time : "";
    var infoParts = [];
    if (recentText) infoParts.push(recentText + (recentDate ? "（" + recentDate + " " + recentTime + "）" : ""));
    else if (progress) infoParts.push(progress);
    var cur = Math.floor(Number(s.current_episode_count || s.available_episode_count || s.episode_count));
    var total = Math.floor(Number(s.total_episode_count));
    if (isFinite(cur) && cur > 0 && String(s.content_kind || "") !== "movie") {
        infoParts.push(isFinite(total) && total > cur ? "已更新 " + cur + " / 共 " + total + " 集" : "共 " + cur + " 集");
    }
    var statusText = String(s.update_status || "");
    if (statusText === "ongoing") infoParts.push("连载中");
    else if (statusText === "completed" || s.is_completed === true) infoParts.push("已完结");
    var metaLine = [KIND_LABELS[String(s.content_kind || "")] || "", cleanText(s.area), cleanText(s.language), /^\d{4}$/.test(year) ? year : ""].filter(Boolean).join(" · ");
    if (metaLine) infoParts.push(metaLine);
    var desc = stripHtml(s.description);
    var description = (infoParts.length ? infoParts.join("\n") + (desc ? "\n\n" : "") : "") + desc;
    var detail = {
        id: "dpd_" + String(s.id),
        type: "url",
        link: "dpd:" + String(s.id),
        title: String(s.title || ""),
        description: description,
        releaseDate: /^\d{4}$/.test(year) ? year + "-01-01" : "",
        genreTitle: (Array.isArray(s.genres) && s.genres[0]) ? String(s.genres[0]) : (KIND_LABELS[String(s.content_kind || "")] || "")
    };
    if (progress) detail.subtitle = progress;
    else if (recentText) detail.subtitle = recentText;
    if (s.poster_url) detail.coverUrl = String(s.poster_url);
    var backdrops = [];
    if (s.backdrop_url) backdrops.push(String(s.backdrop_url));
    if (s.poster_url && backdrops.indexOf(String(s.poster_url)) < 0) backdrops.push(String(s.poster_url));
    if (backdrops.length) detail.backdropPaths = backdrops;
    var genres = Array.isArray(s.genres) ? s.genres.filter(Boolean) : [];
    if (genres.length) detail.genreItems = genres.map(function (g) { return {id: String(g), title: String(g)}; });
    var peoples = [];
    (Array.isArray(s.directors) ? s.directors : []).forEach(function (n) { if (n) peoples.push({id: "dir:" + String(n), title: String(n), role: "导演"}); });
    (Array.isArray(s.actors) ? s.actors : []).forEach(function (n) { if (n) peoples.push({id: "act:" + String(n), title: String(n), role: "演员"}); });
    if (peoples.length) detail.peoples = peoples;
    var seasons = Array.isArray(s.seasons) ? s.seasons : [];
    var selectedSeason = null;
    seasons.forEach(function (v) { if (v && String(v.variant_id || v.id) === String(s.id)) selectedSeason = v; });
    if (selectedSeason && Math.floor(Number(selectedSeason.season_number)) >= 1) detail.season = Math.floor(Number(selectedSeason.season_number));
    var variants = Array.isArray(s.variants) ? s.variants : [];
    if (variants.length > 1) {
        detail.relatedItems = variants.filter(function (v) { return v && (v.variant_id || v.id) && String(v.variant_id || v.id) !== String(s.id); }).map(function (v) {
            var vid = String(v.variant_id || v.id);
            var it = {
                id: "dpd_" + vid,
                type: "url",
                title: cleanText(v.title) || cleanText(v.season_label) || detail.title,
                link: "dpd:" + vid
            };
            var cnt = Math.floor(Number(v.available_episode_count));
            var sub = [cleanText(v.season_label), isFinite(cnt) && cnt > 0 ? "共 " + cnt + " 集" : ""].filter(Boolean).join(" · ");
            if (sub) it.subtitle = sub;
            if (detail.coverUrl) it.coverUrl = detail.coverUrl;
            return it;
        });
    }
    return detail;
}

// ===== 资源入口: 信息模块恒无资源 (播放由用户其他模块/媒体库提供) =====
async function loadResource(params) {
    return [];
}
