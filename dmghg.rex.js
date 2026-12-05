// 动漫共和国 (dmghg) — Rex 明文模块
// 上游: http://bkbfdm.cenmo.fun
// 接口: /pc/video/list、/pc/video/search、/pc/video/detail、/pc/video/play
// 请求认证: AES-CBC 加密 authentication 头; 响应: RSA+AES 混合解密; 播放: 多步签名解析
// 纯 JS 实现 AES/MD5/Base64/UTF-8/RSA, 仅依赖 Widget.http 与 BigInt。

// 排序选项: enumeration 默认取第一个 -> 最新更新
// 上游 sort 语义 (2026-12-05 实测, 与猫爪原模块筛选定义一致):
// addtime=按剧集更新时间倒序(网站最新更新, 前列全是连载番);
// hits=热度; default=综合排序(id 升序目录序, 完结番扎堆)。无 sort 参数= default。
// updated_at 是条目记录刷新时间, 全站条目每分钟批量刷新, 不能用作更新排序依据。
// 参数名用 sortBy 而非 sort: v2.1.0 的「最新更新」取值是 default, Rex 持久保存了该值,
// v2.1.1 里 default 变成了「综合排序」, 旧保存值被读成目录序导致完结番排前列。
// 改名后旧保存值不再被读取, 新参数无保存值 -> 默认最新更新。loadList 另做白名单防呆。
var SORT_OPTIONS = [
    {title: "最新更新", value: "addtime"},
    {title: "热门", value: "hits"},
    {title: "综合排序", value: "default"}
];

var WidgetMetadata = {
    id: "rex.dmghg",
    title: "动漫共和国",
    version: "2.2.0",
    requiredVersion: "0.0.7",
    contentType: "video",
    description: "动漫共和国视频源：日漫、国漫、剧场、美漫、特摄等分类浏览、搜索与播放。（诊断版）",
    author: "dmghg",
    modules: [
        // 今日更新放首页首位: 全部频道今日 0-24 点更新合并成一个列表 (含已过时刻的, 如凌晨 01:00 更新的番),
        // 按排期时刻升序, 今天不更新的不显示。
        // addtime 按真实发布时间排序, 今天尚未到更新时刻的番 (上次更新在 7 天前) 会被整周更新压到后面
        // (实测周六 10:54 凡人修仙传年番在国漫第 44 位), 故本入口按 continu 排期捞回今日全部条目再按时刻排。
        {id: "today", title: "今日更新", functionName: "loadToday", type: "video", cacheDuration: 600, params: [
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch21", title: "国漫", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "21"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch20", title: "日漫", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "20"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch22", title: "剧场", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "22"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch23", title: "美漫", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "23"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch25", title: "特摄", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "25"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch32", title: "少儿", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "32"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch26", title: "动态漫", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "26"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch27", title: "猜你想看", functionName: "loadList", type: "video", cacheDuration: 600, params: [
            {name: "channel", title: "频道", type: "constant", value: "27"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: SORT_OPTIONS},
            {name: "page", title: "页码", type: "page"}
        ]},
        {
            id: "loadResource",
            title: "播放资源",
            functionName: "loadResource",
            type: "stream",
            params: [
                {name: "link", title: "链接", type: "input"}
            ]
        }
    ],
    // 搜索入口声明与官方指南搜索示例对齐 (只有 id/title/functionName/params, 不带 type/cacheDuration):
    // v2.2.0 三项合并修复主页聚合搜不到 (用户删掉同源复思模块后仍搜不到, 排除跨模块去重;
    // 剩余最可能是聚合只认 TMDB 型条目且做关键词相关性过滤, url 型条目与无关标题的旧诊断标记
    // 都被过滤): (1) search 条目 TMDB 型优先 (见搜索节 TMDB 解析); (2) params 声明 keyword
    // 输入参数, 覆盖聚合按声明参数注入关键词的可能 (keyword 不设 placeholders/默认值, 防示例值
    // 或默认空值干扰注入; 已知风险: 模块页搜过的值可能被 Rex 保存并覆盖主页注入值, 观察点是
    // 主页搜出旧关键词结果, 提取逻辑的多别名+空值防御可防空字符串覆盖); (3) 诊断标记改
    // url 型且标题含关键词 (见诊断条目节)。
    search: {
        id: "search",
        title: "搜索",
        functionName: "search",
        params: [
            {name: "keyword", title: "关键词", type: "input"},
            {name: "page", title: "页码", type: "page"}
        ]
    }
};

// ===== 常量 =====
var BASE = "http://bkbfdm.cenmo.fun";
var PAGE_SIZE = 24;
var AUTH_KEY = "ziISjqkXPsGUMRNGyWigxDGtJbfTdcGv";
var AUTH_IV = "WonrnVkxeIxDcFbv";
var RSA_N_HEX = "bdb1e04c2ec2e43729b1cec63c366d0f967da905e884e6f9743bf2b760319059cc3454ac4c5aefb30ff98e405010da311651c936e0ff9bcb22b4d593f1e08612db4eab0223aa14df2cbd3c692790787c0eb63d61e33b7839a1a9933279552d8c478c016c06ec77dfa2996181be1778b67c641294af31d166f05bb4a2458b52cb36f3a1aca6c5cf4394f4bbec321332fb71f7bda9f1364e5b008d988055ac958828f89ee543d224c4418b873a2abe39f3f56f822ce77aefc91140c8dee0bdfb7133d38c6a2a31a9d588cb570640e6c1ac5eac2566d85be351933ce97b8cf91498b29cff8bace433dfabb99834b1e8b4ab63052ea093d1f63f166f012bcab2791d";
var RSA_D_HEX = "11b2607c7af84f961ddbaab0afb95c1f5228d2f5ec2549ef07baf7ffc7879831e86d116129966a3a48493dce1e2a1450f40619417768213ea8343aa09cb6178bf6cdb602731550f12919566370ff775e0b7950ecaae847650901eaeb908a33bf9c852134d4c886be644aeedfcdbe1ed2d773f68fcc70575ac51da912626e8700a8e68844ff3d4ea3e3c2d8e1a25d1b95a019b819672405d3e2d57c8aff99c83667049173750340e72f3aa548c052caa156cf792541c2972bd285a038cb2f49216b552acb3e58bf9603fed19e0bb8c366b2e67d2ac93973855da1d95d7879c9f90bada851933e625c43f43ea815a6ee0b1ad55142d9df6c590b90d332c630c279";

// ===== UTF-8 =====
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
        var b = bytes[i] & 0xff;
        var cp;
        if (b < 0x80) { cp = b; i += 1; }
        else if ((b & 0xe0) === 0xc0) { cp = ((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f); i += 2; }
        else if ((b & 0xf0) === 0xe0) { cp = ((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f); i += 3; }
        else if ((b & 0xf8) === 0xf0) { cp = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) | ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f); i += 4; }
        else { cp = 0xfffd; i += 1; }
        if (cp < 0x10000) out += String.fromCharCode(cp);
        else { cp -= 0x10000; out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff)); }
    }
    return out;
}

// ===== Base64 =====
var B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var B64_VAL = {};
for (var b64i = 0; b64i < B64_CHARS.length; b64i++) B64_VAL[B64_CHARS[b64i]] = b64i;
function b64Encode(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
        var b0 = bytes[i] & 0xff;
        var has1 = i + 1 < bytes.length, has2 = i + 2 < bytes.length;
        var b1 = has1 ? bytes[i + 1] & 0xff : 0;
        var b2 = has2 ? bytes[i + 2] & 0xff : 0;
        out += B64_CHARS[b0 >> 2];
        out += B64_CHARS[((b0 & 0x03) << 4) | (b1 >> 4)];
        out += has1 ? B64_CHARS[((b1 & 0x0f) << 2) | (b2 >> 6)] : "=";
        out += has2 ? B64_CHARS[b2 & 0x3f] : "=";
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
        if (bits >= 8) { bits -= 8; bytes.push((buf >> bits) & 0xff); }
    }
    return bytes;
}
function b64UrlEncodeUtf8(str) {
    return b64Encode(utf8Encode(str)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64UrlDecodeToUtf8(b64url) {
    return utf8Decode(b64Decode(b64url));
}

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

// ===== RSA (BigInt 窗口法 modexp, PKCS#1 v1.5) =====
var RSA_N_BIG = BigInt("0x" + RSA_N_HEX);
var RSA_D_BIG = BigInt("0x" + RSA_D_HEX);
// 固定窗口 w=5: 预计算 b^0..b^31, 指数按 5 位窗口从高位处理。
// 2048 位指数下乘法次数由约 1024 降至约 440, 结果与逐位平方乘一致。
function modexp(b, e, m) {
    if (m === 1n) return 0n;
    b = b % m;
    if (e === 0n) return 1n;
    var W = 5, WSIZE = 32;
    var table = [1n];
    for (var i = 1; i < WSIZE; i++) table.push((table[i - 1] * b) % m);
    var bits = e.toString(2);
    var r = 1n;
    var pos = 0;
    var firstLen = bits.length % W;
    if (firstLen) {
        r = table[parseInt(bits.slice(0, firstLen), 2)];
        pos = firstLen;
    }
    while (pos < bits.length) {
        for (var s = 0; s < W; s++) r = (r * r) % m;
        var wv = parseInt(bits.slice(pos, pos + W), 2);
        if (wv) r = (r * table[wv]) % m;
        pos += W;
    }
    return r;
}
function hexToBytes(hex) {
    var a = [];
    for (var i = 0; i < hex.length; i += 2) a.push(parseInt(hex.substr(i, 2), 16));
    return a;
}
function rsaDecryptKeyBytes(b64) {
    var bytes = b64Decode(b64);
    var c = 0n;
    for (var i = 0; i < bytes.length; i++) c = (c << 8n) | BigInt(bytes[i]);
    var m = modexp(c, RSA_D_BIG, RSA_N_BIG);
    var mhex = m.toString(16).padStart(512, "0");
    var mb = hexToBytes(mhex);
    var j = 2;
    while (j < mb.length && mb[j] !== 0) j++;
    return mb.slice(j + 1);
}

// ===== 上游接口 =====
function apiDecrypt(body) {
    var txt = String(body == null ? "" : body).trim();
    try { return JSON.parse(txt); } catch (e) {}
    var parts = txt.split(".");
    if (parts.length !== 2) throw new Error("接口响应解密失败");
    var keyBytes = rsaDecryptKeyBytes(parts[0]);
    var ivBytes = keyBytes.slice().reverse();
    return JSON.parse(aesDecryptB64ToUtf8(parts[1], keyBytes, ivBytes));
}
async function apiGet(path, params, timeoutSec) {
    var ts = String(Date.now());
    var plainB64 = b64Encode(utf8Encode("0.1.0-" + ts + "-3-1.0.0-win32"));
    var auth = aesEncryptB64(plainB64, AUTH_KEY, AUTH_IV);
    var url = BASE + path;
    var qs = [];
    for (var k in params) {
        var v = params[k];
        if (v !== null && v !== undefined && v !== "") qs.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(v)));
    }
    if (qs.length) url += "?" + qs.join("&");
    var res = await Widget.http.request({
        url: url,
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json",
            "x-version": "2024-09-24",
            "appid": "4150439554430627",
            "system": "3",
            "requrl": BASE,
            "ts": ts,
            "authentication": auth
        },
        timeout: timeoutSec || 15,
        decodable: false
    });
    var obj = apiDecrypt(res.data);
    if (Number(obj && obj.code) !== 20000) throw new Error("接口请求未成功(code " + (obj && obj.code) + ")");
    return obj.data;
}

// ===== 小工具 =====
function cleanText(s) { return String(s == null ? "" : s).replace(/[$#]/g, " ").trim(); }
function randHex(n) {
    var s = "", c = "0123456789abcdef";
    for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * 16)];
    return s;
}
// 条目映射 (列表/搜索/今日更新共用)。字段按 Rex 指南「返回数据」: id/type 必填,
// 自有条目 type "url" + 稳定 id + link, 详情由 loadDetail(link) 提供。
// id 加模块命名空间前缀 dmghg_: 纯数字 id 可能与 TMDB id 冲突, 主页聚合按 id 合并时会被吞;
// loadDetail 只读 link, 改 id 不影响详情与播放。
// 可选字段只在有值时写入: 空字符串的 coverUrl 等可能被严格解码的主页聚合整组丢弃
// (指南: 字段类型写错时整组数据可能被丢弃), 无图时省略 coverUrl 而非写 ""。
function stripHtml(s) {
    return String(s == null ? "" : s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function mapItem(o) {
    if (!o || o.id == null || String(o.id) === "" || !o.name) return null;
    var item = {
        id: "dmghg_" + String(o.id),
        type: "url",
        link: "dmghg:" + String(o.id),
        title: String(o.name),
        mediaType: "tv"
    };
    var subtitle = String(o.continu || "").trim();
    if (subtitle) item.subtitle = subtitle;
    var pic = String(o.pic || "").trim();
    if (pic) item.coverUrl = pic;
    var desc = stripHtml(o.content);
    if (desc) item.description = desc.length > 300 ? desc.slice(0, 300) : desc;
    var year = String(o.year || "").trim();
    if (/^\d{4}$/.test(year)) item.releaseDate = year + "-01-01";
    var genre = String(o.type || "").trim();
    if (genre) item.genreTitle = genre;
    return item;
}
function parseEpisodeNumber(name, fallback) {
    var m = String(name).match(/(\d+(?:\.\d+)?)/);
    if (m) {
        var n = Math.floor(Number(m[1]));
        if (n > 0) return n;
    }
    return fallback;
}

// ===== 列表 / 搜索 =====
async function loadList(params) {
    params = params || {};
    var channel = String(params.channel || "20");
    var page = Number(params.page) || 1;
    // 只读 sortBy; 旧版保存的 sort 参数一律忽略 (其 default 值在旧版意为最新更新,
    // 新版意为综合排序, 读它会把目录序当成默认列表)。未知值按最新更新处理。
    var sort = String(params.sortBy || "addtime");
    if (sort !== "addtime" && sort !== "hits" && sort !== "default") sort = "addtime";
    // 直接透传上游原生顺序, 不做任何页内重排
    var data = await apiGet("/pc/video/list", {channel: channel, page: page, limit: PAGE_SIZE, sort: sort});
    var items = (data && Array.isArray(data.items) ? data.items : []).map(mapItem).filter(Boolean);
    return items;
}
// ===== 搜索 =====
// 上游搜索实测 (2026-12-05): 标题包含匹配 (另有别名匹配, 如搜海贼王返回航海王剧场版),
// total 字段为总条数, limit=40 可用。匹配对空格敏感: "凡人 修仙传" 返回 0 条,
// "凡人修仙传年番" (标题带空格而关键词无空格) 也返回 0 条。故关键词变体 + 归一化重排兜底。
// Rex 主页搜索只取各模块第 1 页聚合, 故第 1 页合并上游多页并按匹配质量重排,
// 保证带后缀的目标 (如「凡人修仙传 年番」之于「凡人修仙传」) 排在前列; page>1 返回 [] 防翻页重复。
// v2.1.8 加固 (主页聚合特有静默丢弃防御): 函数名与指南示例一致 (search); 关键词多别名+嵌套+
// URL 解码+未知字符串字段兜底提取; 全链路软超时 (预算内分段推进, 超时返回已有结果, 永不抛错);
// 返回条数封顶 30, 避免大结果集拖慢聚合。
// v2.2.0: 结果条目 TMDB 型优先 (见 TMDB 解析节), 诊断标记改 url 型标题含关键词的诊断条目。
var SEARCH_LIMIT = 40;
var SEARCH_MAX_PAGES = 4;
var SEARCH_MAX_RESULTS = 30;
var SEARCH_BUDGET_MS = 4000;
// 归一化: 去空白与标点、繁体折简体后比较, 使「凡人修仙传」能前缀匹配「凡人修仙传 年番」,
// TMDB 繁体名 (如海賊王/凡人修仙傳) 也能与简体标题对齐。折叠表只收动漫标题高频繁体字。
var TRAD2SIMP = {};
(function () {
    var trad = "東賊傳復龍戰術師劍靈樂機動畫國萬雙門開關進遠運邊達選遺鄉鐵銀銅鏡長間隊險隱雜離難雲電霧靜響頂順須預領風飛飯館馬驅騎驗髮鬥鳥鳴鷹麗麥黃點齊齒龜俠獵獸醫藥衛裝製複規視覺覽話語說誰調談請論諸諾謀謂謎謝證識譯議護變讓豐貝負財貨質購賞賢賣賜賴趨跡躍車軍軒輕較載輔輝輻輸轟辯農迴週遊過遙遜遞鄰鄭醜釋鑄鑽閉閒閣閱闖闢陞陳陽際隸隻雞";
    var simp = "东贼传复龙战术师剑灵乐机动画国万双门开关进远运边达选遗乡铁银铜镜长间队险隐杂离难云电雾静响顶顺须预领风飞饭馆马驱骑验发斗鸟鸣鹰丽麦黄点齐齿龟侠猎兽医药卫装制复规视觉览话语说谁调谈请论诸诺谋谓谜谢证识译议护变让丰贝负财货质购赏贤卖赐赖趋迹跃车军轩轻较载辅辉辐输轰辩农回周游过遥逊递邻郑丑释铸钻闭闲阁阅闯辟升陈阳际隶只鸡";
    for (var i = 0; i < trad.length && i < simp.length; i++) TRAD2SIMP[trad.charAt(i)] = simp.charAt(i);
})();
function normTitle(s) {
    return String(s == null ? "" : s).replace(/[\s·：:（）()【】\[\]《》「」『』・\-—_~～!！?？,，.。/、|｜"'’‘“”]/g, "").replace(/./g, function (c) { return TRAD2SIMP[c] || c; }).toLowerCase();
}
// 是否连载中 (isend 字段恒为 0 不可用, 以 continu 排期文本判定)
function isAiring(o) {
    return /更|连载/.test(String((o && o.continu) || ""));
}
// 匹配分级: 0 完全相等 / 1 关键词为标题前缀 / 2 标题包含关键词 / 3 其他 (别名命中等)
function matchTier(titleNorm, kwNorm) {
    if (!kwNorm) return 3;
    if (titleNorm === kwNorm) return 0;
    if (titleNorm.indexOf(kwNorm) === 0) return 1;
    if (titleNorm.indexOf(kwNorm) >= 0) return 2;
    return 3;
}
// 关键词提取: App 按契约注入 params.keyword; 其余别名/嵌套/未知字段兜底只防调用方差异,
// 含旧版保存参数把 keyword 覆盖成空字符串时从其他字段找回关键词的情形。
var KEYWORD_ALIASES = ["keyword", "searchKeyword", "key", "q", "query", "text", "title", "name", "input", "wd", "kw", "searchText", "value"];
var NON_KEYWORD_KEYS = {page: 1, offset: 1, channel: 1, sortBy: 1, sort: 1, language: 1, timezone: 1, userId: 1, configId: 1, type: 1, id: 1, link: 1, actionId: 1, itemId: 1, count: 1, folder: 1};
function keywordFromValue(v, depth) {
    if (v == null) return "";
    depth = depth || 0;
    if (depth > 3) return "";
    if (Array.isArray(v)) {
        for (var i = 0; i < v.length; i++) { var s = keywordFromValue(v[i], depth + 1); if (s) return s; }
        return "";
    }
    if (typeof v === "object") return keywordFromValue(v.value != null ? v.value : (v.text != null ? v.text : v.keyword), depth + 1);
    return String(v).trim();
}
function extractKeyword(params) {
    if (params == null) return "";
    if (typeof params === "string" || typeof params === "number") return String(params).trim();
    if (typeof params !== "object") return "";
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
    // 兜底: 已知键之外的第一个非空字符串值 (如 keyword 被保存值覆盖成 "" 而真词在别的字段)
    for (i = 0; i < scopes.length; i++) {
        for (var k in scopes[i]) {
            if (NON_KEYWORD_KEYS[k] || KEYWORD_ALIASES.indexOf(k) >= 0) continue;
            s = keywordFromValue(scopes[i][k]);
            if (s) return decodeKeyword(s);
        }
    }
    return "";
}
// 主页聚合可能传 URL 编码的关键词; 含 %XX 时尝试解码, 失败保留原词
function decodeKeyword(s) {
    if (/%[0-9a-fA-F]{2}/.test(s)) {
        try { return decodeURIComponent(s).trim(); } catch (e) {}
    }
    return s;
}
// 拉一页搜索 (失败重试一次, 抗上游瞬时抖动; 超时 10 秒, 不让单请求拖垮聚合)
async function searchPage(key, page) {
    try {
        return await apiGet("/pc/video/search", {key: key, page: page, limit: SEARCH_LIMIT}, 10);
    } catch (e) {
        return await apiGet("/pc/video/search", {key: key, page: page, limit: SEARCH_LIMIT}, 10);
    }
}
// ===== 搜索条目 TMDB 型解析 (v2.2.0) =====
// 主页聚合大概率只认 TMDB 型条目 (url 型被忽略) 并按 TMDB id 跨模块合并, 且对条目做关键词
// 相关性过滤。命中 TMDB 的条目返回 type:"tmdb" + 数字 id 并保留 link: Rex 打开 TMDB 详情时
// 会调 loadDetail(link) 把我们的分集合并进详情页 (指南详情节), 播放资源则走 loadResource
// 的 TMDB 上下文路径。未命中/超时/失败降级 url 型 (模块内搜索仍可达)。
function tmdbAvailable() {
    return typeof Widget !== "undefined" && Widget && Widget.tmdb && typeof Widget.tmdb.get === "function";
}
function storageAvailable() {
    return typeof Widget !== "undefined" && Widget && Widget.storage && typeof Widget.storage.get === "function" && typeof Widget.storage.set === "function";
}
// TMDB 查询词: 标题去后缀 (年番/第X季/剧场版等) 与空格, 如「凡人修仙传 年番」->「凡人修仙传」
function stripTitleSuffix(title) {
    var t = String(title || "").trim();
    for (var i = 0; i < 3; i++) {
        var nt = t.replace(/\s*第[0-9一二三四五六七八九十百零]+[季部篇章]\s*$/, "")
                  .replace(/\s*(年番|剧场版|特别篇|总集篇|最终季|OVA|SP)\s*$/i, "")
                  .trim();
        if (nt === t) break;
        t = nt;
    }
    var q = t.replace(/\s+/g, "");
    return q || String(title || "").replace(/\s+/g, "");
}
// TMDB 名称匹配分级: 0 归一化完全相等 / 1 任一方向前缀 (短边至少 2 字, 防短词误配) / 9 不命中
function tmdbNameTier(nameNorm, strippedNorm) {
    if (!nameNorm || !strippedNorm) return 9;
    if (nameNorm === strippedNorm) return 0;
    var shorter = Math.min(nameNorm.length, strippedNorm.length);
    if (shorter >= 2 && (nameNorm.indexOf(strippedNorm) === 0 || strippedNorm.indexOf(nameNorm) === 0)) return 1;
    return 9;
}
function pickTmdbMatch(results, strippedNorm) {
    var best = null;
    (results || []).slice(0, 5).forEach(function (r, idx) {
        if (!r || !(Number(r.id) > 0)) return;
        var tier = Math.min(tmdbNameTier(normTitle(r.name), strippedNorm), tmdbNameTier(normTitle(r.original_name), strippedNorm));
        if (tier > 1) return;
        if (!best || tier < best.tier) best = {r: r, tier: tier, idx: idx};
    });
    return best ? best.r : null;
}
// 解析一个查询词的 TMDB 条目: search/tv 名称匹配优先; 名称对不上时查前两个候选的替代标题
// (如海贼王之于航海王、东京复仇者之于 Tokyo Revengers)。任何失败返回 null。
async function resolveTmdb(query) {
    if (!tmdbAvailable() || !query) return null;
    var strippedNorm = normTitle(query);
    if (strippedNorm.length < 2) return null;
    var body = await Widget.tmdb.get("search/tv", {params: {query: query, page: 1, language: "zh-CN"}});
    var results = (body && Array.isArray(body.results)) ? body.results : [];
    var hit = pickTmdbMatch(results, strippedNorm);
    if (hit) return hit;
    var cands = results.filter(function (r) { return r && Number(r.id) > 0; }).slice(0, 2);
    for (var i = 0; i < cands.length; i++) {
        try {
            var alt = await Widget.tmdb.get("tv/" + cands[i].id + "/alternative_titles", {params: {}});
            var titles = (alt && Array.isArray(alt.results)) ? alt.results : [];
            for (var j = 0; j < titles.length; j++) {
                if (tmdbNameTier(normTitle(titles[j] && titles[j].title), strippedNorm) <= 1) return cands[i];
            }
        } catch (e) {}
    }
    return null;
}
function buildTmdbItem(base, m) {
    var item = {
        id: Number(m.id),
        type: "tmdb",
        mediaType: "tv",
        title: base.title,
        link: base.link
    };
    if (base.subtitle) item.subtitle = base.subtitle;
    var poster = String(m.poster_path || "").trim();
    if (poster) item.posterPath = poster;
    else if (base.coverUrl) item.coverUrl = base.coverUrl;
    var air = String(m.first_air_date || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(air)) item.releaseDate = air;
    if (typeof m.vote_average === "number" && m.vote_average > 0) item.rating = m.vote_average;
    var desc = stripHtml(m.overview);
    if (desc) item.description = desc.length > 300 ? desc.slice(0, 300) : desc;
    else if (base.description) item.description = base.description;
    if (base.genreTitle) item.genreTitle = base.genreTitle;
    return item;
}
function withTimeoutMs(p, ms) {
    if (typeof setTimeout !== "function" || !(ms > 0)) return Promise.resolve(null);
    return Promise.race([p, new Promise(function (resolve) { setTimeout(function () { resolve(null); }, ms); })]);
}
// ===== 诊断条目 (v2.2.0) =====
// 旧 TMDB 型标记 A/B (搏击俱乐部/黑客帝国) 标题与关键词无关, 会被主页聚合的相关性过滤掉,
// 且可能被 TMDB id 去重, 测不出东西。改为 url 型条目且标题含关键词:
//   年番 TMDB 卡出现 = 修复; 只有诊断条目 = url 型能过聚合, 问题在 TMDB 解析;
//   什么都没有 = 聚合未调用 (再查声明/contentType 方向)。
// 诊断条目只出现在 search 返回中, 不影响列表/详情/播放; link 复用首条正常结果的 link
// (点开即首条详情), 无结果时用哑 link dmghg:0 (loadDetail 返回 [])。
function diagParamsKeys(params) {
    if (params && typeof params === "object") {
        var ks = [];
        for (var k in params) ks.push(k);
        return ks.length ? ks.join(",") : "(无键)";
    }
    return "(params类型:" + (params == null ? "null" : typeof params) + ")";
}
function diagItemEmpty(params, reason) {
    var keys = diagParamsKeys(params);
    return {
        id: "dmghg_diag",
        type: "url",
        mediaType: "tv",
        title: "动漫共和国诊断：keyword为空",
        subtitle: "params键: " + keys + " | " + reason,
        link: "dmghg:0",
        description: "诊断条目: 聚合调用了动漫共和国搜索, 但关键词为空。params键: " + keys + " | " + reason
    };
}
function diagItemResults(keyword, n, m, firstLink) {
    return {
        id: "dmghg_diag",
        type: "url",
        mediaType: "tv",
        title: keyword + " 动漫共和国诊断",
        subtitle: "正常结果 " + n + " 条 · TMDB型 " + m + " 条",
        link: firstLink || "dmghg:0",
        description: "诊断条目: 聚合调用了动漫共和国搜索, 关键词「" + keyword + "」返回正常结果 " + n + " 条, 其中 TMDB 型 " + m + " 条。"
    };
}
async function search(params) {
    // 页码: 缺失/0/负数/非数字一律按第 1 页; 第 1 页已合并全部结果, page>1 返回 [] 防翻页重复
    var pageNum = Math.floor(Number(params && params.page));
    if (!isFinite(pageNum) || pageNum < 1) pageNum = 1;
    var keyword = extractKeyword(params);
    if (!keyword) {
        searchDebugLog("(空)", pageNum, 0);
        return [diagItemEmpty(params, "keyword为空")];
    }
    var kwNorm = normTitle(keyword);
    if (!kwNorm) {
        searchDebugLog(keyword, pageNum, 0);
        return [diagItemEmpty(params, "keyword归一化后为空")];
    }
    if (pageNum > 1) return [];
    // 关键词变体: 原词 -> 去空格 -> 最长词元 (上游对空格敏感, 变体只在前一变体零结果时启用)
    var variants = [keyword];
    var noSpace = keyword.replace(/\s+/g, "");
    if (noSpace && noSpace !== keyword) variants.push(noSpace);
    var tokens = keyword.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
        var longest = tokens.slice().sort(function (a, b) { return b.length - a.length; })[0];
        if (variants.indexOf(longest) < 0) variants.push(longest);
    }
    var deadline = Date.now() + SEARCH_BUDGET_MS;
    function timeLeft() { return Date.now() < deadline; }
    // 结果池渐进累积: 任一阶段超时/失败都保留已得结果, 最终统一重排输出
    var seen = {}, pool = [], orderSeq = 0;
    function addRaw(items, onlyContains) {
        (items || []).forEach(function (o) {
            if (!o || o.id == null || String(o.id) === "" || !o.name) return;
            var id = String(o.id);
            if (seen[id]) return;
            var tier = matchTier(normTitle(o.name), kwNorm);
            if (onlyContains && tier > 2) return;
            seen[id] = 1;
            pool.push({o: o, idx: orderSeq++, tier: tier});
        });
    }
    async function runVariant(key) {
        var first = await searchPage(key, 1);
        var items = (first && Array.isArray(first.items)) ? first.items : [];
        addRaw(items, false);
        var total = Number(first && first.total) || items.length;
        var pages = Math.min(Math.ceil(total / SEARCH_LIMIT), SEARCH_MAX_PAGES);
        if (pages > 1 && timeLeft()) {
            var reqs = [];
            for (var p = 2; p <= pages; p++) {
                reqs.push(searchPage(key, p).then(function (d) {
                    if (d && Array.isArray(d.items)) addRaw(d.items, false);
                }).catch(function () {}));
            }
            await Promise.all(reqs);
        }
        return items.length;
    }
    async function runSearch() {
        for (var vi = 0; vi < variants.length; vi++) {
            if (vi > 0 && !timeLeft()) break;
            var got = 0;
            try { got = await runVariant(variants[vi]); } catch (e) { got = 0; }
            if (got > 0 || pool.length > 0) break;
        }
        // 兜底: 主搜索无包含匹配时, 扫国漫/日漫 addtime 前 4 页按归一化包含补充
        var hasContains = pool.some(function (p) { return p.tier <= 2; });
        if (!hasContains && timeLeft()) {
            var scanReqs = [];
            ["21", "20"].forEach(function (ch) {
                for (var p = 1; p <= 4; p++) {
                    scanReqs.push(apiGet("/pc/video/list", {channel: ch, page: p, limit: PAGE_SIZE, sort: "addtime"}, 8).then(function (d) {
                        if (d && Array.isArray(d.items)) addRaw(d.items, true);
                    }).catch(function () {}));
                }
            });
            await Promise.all(scanReqs);
        }
    }
    // 软超时: 预算耗尽即返回已有结果 (setTimeout 不可用时靠各阶段 deadline 检查兜底)
    var budgetHit = new Promise(function (resolve) {
        if (typeof setTimeout === "function") setTimeout(function () { resolve("timeout"); }, SEARCH_BUDGET_MS);
    });
    try {
        await Promise.race([runSearch().catch(function () {}), budgetHit]);
    } catch (e) {}
    // 重排: 匹配分级优先, 同级连载中优先, 再按上游原序; 封顶返回条数
    var finalPool = pool.slice();
    finalPool.sort(function (a, b) {
        if (a.tier !== b.tier) return a.tier - b.tier;
        var aa = isAiring(a.o) ? 0 : 1, bb = isAiring(b.o) ? 0 : 1;
        if (aa !== bb) return aa - bb;
        return a.idx - b.idx;
    });
    var entries = finalPool.slice(0, SEARCH_MAX_RESULTS).map(function (p) {
        var base = mapItem(p.o);
        return base ? {o: p.o, base: base, q: stripTitleSuffix(p.o.name)} : null;
    }).filter(Boolean);
    // TMDB 解析: 按查询词去重并行, 受剩余软超时预算约束; 超时/失败降级 url 型
    var tmdbMatches = {};
    var remainMs = deadline - Date.now();
    if (entries.length && remainMs > 300 && tmdbAvailable() && typeof setTimeout === "function") {
        var seenQ = {}, queries = [];
        entries.forEach(function (e) { if (e.q && !seenQ[e.q]) { seenQ[e.q] = 1; queries.push(e.q); } });
        await Promise.all(queries.map(function (q) {
            return withTimeoutMs(resolveTmdb(q).catch(function () { return null; }), remainMs).then(function (m) { tmdbMatches[q] = m; });
        }));
    }
    var tmdbCount = 0;
    var result = entries.map(function (e) {
        var m = tmdbMatches[e.q];
        if (m) { tmdbCount++; return buildTmdbItem(e.base, m); }
        return e.base;
    });
    searchDebugLog(keyword, pageNum, result.length);
    // 诊断条目 (v2.2.0): url 型追加在正常结果之后, 标题含关键词过相关性过滤
    result.push(diagItemResults(keyword, result.length, tmdbCount, result.length ? result[0].link : ""));
    return result;
}
// 诊断日志: 仅在 Rex 打开 JS 调试日志时可见 (指南: App 默认不记录 console 输出)。
// 主页搜索若仍异常, 可在模块调试台确认 App 实际传入的关键词与本模块返回条数。
function searchDebugLog(keyword, pageNum, count) {
    try {
        if (typeof console !== "undefined" && console.log) console.log("[dmghg search] keyword=" + keyword + " page=" + pageNum + " results=" + count);
    } catch (e) {}
}
// 兼容别名 (旧版函数名; 元数据 functionName 已按指南示例改为 search)
var searchVideos = search;

// ===== 今日更新 =====
// 语义: 全部频道今日 0-24 点全部更新合并为一个列表 (已过更新时刻的也包含, 如凌晨 01:00 更新的番),
// 按排期时刻升序, 同时刻按频道顺序 (国漫→日漫→剧场→美漫→特摄→少儿→动态漫→猜你想看) 再按该频道
// addtime 原序; 无时刻条目 (无排期/完结但今日已发布) 排在有时刻条目之后, 组内同规则。
// 跨频道按 id 去重 (猜你想看等频道与主频道重复时保留首次出现)。
// continu 排期文本样例 (2026-12-05 国漫+日漫 384 条审计):
//   周排期: "10#周六01:00更"、"203|周六11:00更"、"165|周三六10:00更"、"400|二六10:00更"、
//           "15|四五六10:00更"、"10|周三 09:00更"、"14|周三日10:00 更"、"40|四日上午9：00更"、
//           "04|周四10:00点更"、"43#周日"、"35|周日更新"、"4#周六" (后三者无时刻)
//   日期首播: "12月5日18:00首播3集"
//   停更: "9#11.28停更#周六23:00更"、"8#11月29停更一次#周日01:00更"、"6#11.30停更一周#周一22:30更"、
//         "288#停更13周|周四19:40更"、"1180#休播中|周日23:30更"
//   完结: "12全"、"18全（合集）"、"15全 4k"、"4K 12全"、"27全#4K全集"
//   无排期: "11"、"160|正在连载中"、"2|连载中"、"OVA"、"9#未完待续"
var WEEKDAY_CHARS = {"日": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6};
// 停更是否仍在生效: 带起始日期的停更按窗口判定 (一次/一周/无时长=7天, N周=7N天), 窗口过后排期恢复;
// 无起始日期的停更/休播视为仍在停更。
function hiatusActive(cont, now) {
    if (!/停更|休播/.test(cont)) return false;
    var m = cont.match(/(\d{1,2})月(\d{1,2})(?:日)?\s*停更/) || cont.match(/(\d{1,2})\.(\d{1,2})\s*停更/);
    if (!m) return true;
    var y = now.getFullYear();
    var start = new Date(y, Number(m[1]) - 1, Number(m[2]));
    if (start.getTime() - now.getTime() > 183 * 86400000) start = new Date(y - 1, Number(m[1]) - 1, Number(m[2]));
    var wm = cont.match(/停更\s*(\d+)\s*周/);
    var weeks = wm ? Number(wm[1]) : 1;
    var today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return today0 < start.getTime() + weeks * 7 * 86400000;
}
// 星期解析: 星期字必须出现在排期模式内, 不能见字就收 (「日语 1080P」里的「日」是语言不是周日,
// 剧场/少儿频道的 continu 多为「语言+清晰度」, 见字就收会把整表误判成周日排期)。
// 模式一: 「周」后跟星期字串 (可带 、，, 空格分隔), 如 周六/周三六/周三日/每周六;
//         「周」取第一个其后紧跟星期字的 (避开「停更13周」里的周)。
// 模式二: 无「周」时, 排期段去掉 上午/下午/凌晨/晚上 与分隔符后须全为星期字, 如 二六/四五六/六日一二。
function parseWeekdays(seg) {
    var days = [];
    function add(d) { if (days.indexOf(d) < 0) days.push(d); }
    function isSep(c) { return c === "、" || c === "，" || c === "," || c === " "; }
    for (var zi = seg.indexOf("周"); zi >= 0; zi = seg.indexOf("周", zi + 1)) {
        var j = zi + 1;
        while (j < seg.length && isSep(seg[j])) j++;
        if (j >= seg.length || WEEKDAY_CHARS[seg[j]] === undefined) continue;
        for (; j < seg.length; j++) {
            var c = seg[j];
            if (WEEKDAY_CHARS[c] !== undefined) { add(WEEKDAY_CHARS[c]); continue; }
            if (isSep(c)) continue;
            break;
        }
        return days;
    }
    var s = seg.replace(/上午|下午|凌晨|晚上|晚/g, "").replace(/[、，,\s]/g, "");
    if (!s) return days;
    for (var k = 0; k < s.length; k++) {
        if (WEEKDAY_CHARS[s[k]] === undefined) return [];
        add(WEEKDAY_CHARS[s[k]]);
    }
    return days;
}
function parseSchedule(item, now) {
    now = now || new Date();
    var cont = String((item && item.continu) || "");
    if (Number(item && item.isend) === 1 || /\d+\s*全/.test(cont)) return {kind: "finished", minutes: null, hiatusActive: false};
    var hia = hiatusActive(cont, now);
    var minutes = null;
    var tm = cont.match(/(\d{1,2})[:：](\d{2})/);
    if (tm) {
        var hh = Number(tm[1]), mm = Number(tm[2]);
        var pre = cont.slice(Math.max(0, tm.index - 3), tm.index);
        if (/下午|晚上|晚/.test(pre) && hh < 12) hh += 12;
        if (/凌晨|上午/.test(pre) && hh === 12) hh = 0;
        minutes = hh * 60 + mm;
    }
    var dm = cont.match(/(\d{1,2})月(\d{1,2})日/);
    if (dm) return {kind: "date", month: Number(dm[1]), day: Number(dm[2]), minutes: minutes, hiatusActive: hia};
    // 星期字取排期段: 时刻之前最后一个 # 或 | 之后 (避开停更日期里的「一次」等干扰字)
    var seg = tm ? cont.slice(0, tm.index) : cont;
    var cut = Math.max(seg.lastIndexOf("#"), seg.lastIndexOf("|"));
    if (cut >= 0) seg = seg.slice(cut + 1);
    var days = parseWeekdays(seg);
    if (!days.length) return {kind: "none", minutes: null, hiatusActive: hia};
    return {kind: "week", days: days, minutes: minutes, hiatusActive: hia};
}
// 今日更新合并的频道顺序 (同刻 tie-break 与去重保留顺序均按此序, 与首页频道顺序一致)
// 只统计国漫/日漫/剧场/美漫 (用户不看动态漫等频道; 各频道自己的标签页不受影响)
var TODAY_CHANNELS = [
    {id: "21", title: "国漫"},
    {id: "20", title: "日漫"},
    {id: "22", title: "剧场"},
    {id: "23", title: "美漫"}
];
// 扫单个频道的 addtime 页并挑出今日条目 (头部发布区边界按频道独立判定)
async function pickTodayFromChannel(ch, chOrder, now, today, todayMonth, todayDay) {
    // addtime 按真实发布时间倒序: 今天已更新的在头部, 今天待更新的 (上次更新在 7 天前)
    // 排在整周更新之后 (实测可深至第 70 位; 停更一周后恢复的更深), 故并行扫前 5 页,
    // 末页仍有今日排期条目则续扫, 上限 12 页覆盖整周深度
    async function fetchPages(from, to) {
        var reqs = [];
        for (var p = from; p <= to; p++) reqs.push(apiGet("/pc/video/list", {channel: ch.id, page: p, limit: PAGE_SIZE, sort: "addtime"}));
        var datas = await Promise.all(reqs);
        var out = [];
        datas.forEach(function (d) { (d && Array.isArray(d.items) ? d.items : []).forEach(function (it) { out.push(it); }); });
        return out;
    }
    function lastPageHasToday(list) {
        return list.slice(-PAGE_SIZE).some(function (it) {
            var sch = parseSchedule(it, now);
            return sch.kind === "week" && sch.days.indexOf(today) >= 0;
        });
    }
    var items = await fetchPages(1, 5);
    var fetched = 5;
    while (fetched < 12 && lastPageHasToday(items)) {
        var next = Math.min(fetched + 3, 12);
        items = items.concat(await fetchPages(fetched + 1, next));
        fetched = next;
    }
    // 头部发布区: addtime 头部是今天已发布条目组成的连续前缀。排期明确指向今天之前
    // (周排期不含今天 / 首播日期已过) 的条目出现即标志头部结束; 完结/无排期条目本身
    // 不能证明发布时间, 不触发边界 (今日完结的番也在头部内, 应算今日更新)。
    // 补充判定 (无排期/完结条目按头部前缀算今日) 只在头部可信时启用:
    //  - 该频道扫描内须有排期证据 (周排期或日期条目): 猜你想看/剧场等频道条目全无排期,
    //    头部边界无从建立, 启用补充会把整表误判为今日 (实测 246 条洪水);
    //  - 边界条目须为昨日发布 (周排期最近发布日距今 1 天 / 首播日期为昨日): 边界若是数日前
    //    发布的条目, 前缀横跨多日, 其中的无排期条目不能证明是今日更新;
    //  - 无边界 (扫描范围内仍全在今日区块) 时补充可用。
    var schs = items.map(function (it) { return parseSchedule(it, now); });
    var hasScheduleEvidence = schs.some(function (s) { return s.kind === "week" || s.kind === "date"; });
    var boundarySch = null;
    for (var bi = 0; bi < schs.length; bi++) {
        var bs = schs[bi];
        if (bs.kind === "week" && bs.days.indexOf(today) < 0) { boundarySch = bs; break; }
        if (bs.kind === "date" && (bs.month < todayMonth || (bs.month === todayMonth && bs.day < todayDay))) { boundarySch = bs; break; }
    }
    var supplementAllowed = hasScheduleEvidence;
    if (boundarySch) {
        var dist = 99;
        if (boundarySch.kind === "week") {
            boundarySch.days.forEach(function (d) { var dd = (today - d + 7) % 7; if (dd > 0 && dd < dist) dist = dd; });
        } else {
            var yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            dist = (boundarySch.month === yest.getMonth() + 1 && boundarySch.day === yest.getDate()) ? 1 : 99;
        }
        supplementAllowed = dist === 1;
    }
    var seen = {};
    var picked = [];
    var headActive = true;
    items.forEach(function (it, idx) {
        if (!it || !it.id || !it.name || seen[it.id]) return;
        seen[it.id] = true;
        var sch = schs[idx];
        if (sch.kind === "week" && sch.days.indexOf(today) < 0) headActive = false;
        if (sch.kind === "date" && (sch.month < todayMonth || (sch.month === todayMonth && sch.day < todayDay))) headActive = false;
        if (sch.hiatusActive) return;
        if (sch.kind === "week") {
            if (sch.days.indexOf(today) >= 0) picked.push({item: it, minutes: sch.minutes, idx: idx, chOrder: chOrder, chTitle: ch.title});
            return;
        }
        if (sch.kind === "date") {
            if (sch.month === todayMonth && sch.day === todayDay) picked.push({item: it, minutes: sch.minutes, idx: idx, chOrder: chOrder, chTitle: ch.title});
            return;
        }
        // 完结/无排期: 头部发布区内视为今日已发布 (含今日完结的番); 头部不可信的频道不启用此补充
        if (headActive && supplementAllowed) picked.push({item: it, minutes: null, idx: idx, chOrder: chOrder, chTitle: ch.title});
    });
    return picked;
}
// 今日更新卡片副标题: 频道名 + 排期文本 (去掉 continu 的集数前缀, 如 "203|周六11:00更" -> "周六11:00更")
function todaySubtitle(chTitle, continu) {
    var s = String(continu || "").replace(/^\s*\d+\s*[#|]\s*/, "");
    if (/^\d+$/.test(s)) s = "更新至" + s + "集";
    return s ? chTitle + " · " + s : chTitle;
}
async function loadToday(params) {
    params = params || {};
    var page = Number(params.page) || 1;
    if (page > 1) return [];
    var now = new Date();
    var today = now.getDay();
    var todayMonth = now.getMonth() + 1, todayDay = now.getDate();
    // 4 个频道并行扫描 (单频道内页与页亦并行), 任一频道失败不拖垮整表
    var perChannel = await Promise.all(TODAY_CHANNELS.map(function (ch, i) {
        return pickTodayFromChannel(ch, i, now, today, todayMonth, todayDay).catch(function () { return []; });
    }));
    // 按频道顺序合并并按 id 去重 (猜你想看等频道会与主频道重复, 保留首次出现)
    var seen = {};
    var merged = [];
    perChannel.forEach(function (list) {
        list.forEach(function (p) {
            if (seen[p.item.id]) return;
            seen[p.item.id] = true;
            merged.push(p);
        });
    });
    // 排期时刻升序; 同时刻按频道顺序、再按该频道 addtime 原序; 无时刻条目排尾组 (组内同规则)
    merged.sort(function (a, b) {
        var am = a.minutes == null ? 100000 : a.minutes;
        var bm = b.minutes == null ? 100000 : b.minutes;
        if (am !== bm) return am - bm;
        if (a.chOrder !== b.chOrder) return a.chOrder - b.chOrder;
        return a.idx - b.idx;
    });
    return merged.map(function (p) {
        var m = mapItem(p.item);
        if (m) m.subtitle = todaySubtitle(p.chTitle, p.item.continu);
        return m;
    }).filter(Boolean);
}

// ===== 详情 =====
// 从上游 detail 的 parts 构建分集表: 按集名去重 (同名集出现在多个 play 组时合并组),
// 每集含解析集号、原始 part 字符串与含该集的 play 组。loadDetail 与 loadResource 的
// TMDB 上下文路径共用。
function buildEpisodes(detail) {
    var byName = {}, eps = [];
    (detail && Array.isArray(detail.parts) ? detail.parts : []).forEach(function (u) {
        if (!u || !u.play || !Array.isArray(u.part)) return;
        var gname = cleanText(u.play_zh || u.play);
        u.part.forEach(function (l) {
            if (typeof l !== "string" || !l.trim()) return;
            var name = cleanText(l);
            if (!byName[name]) {
                byName[name] = {name: name, part: l, episode: parseEpisodeNumber(name, eps.length + 1), groups: []};
                eps.push(byName[name]);
            }
            byName[name].groups.push({play: String(u.play), name: gname});
        });
    });
    return eps;
}
async function loadDetail(link) {
    var m = String(link || "").match(/dmghg:(\d+)/) || String(link || "").match(/(\d+)/);
    var id = m ? m[1] : "";
    if (!id) throw new Error("详情 ID 无效");
    if (id === "0") return []; // 诊断条目哑 link
    var s = await apiGet("/pc/video/detail", {id: id});
    if (!s || !s.id) return [];
    // 把含该集的 play 组编码进 link, loadResource 可免去重复拉 detail (旧 link 无 g 时回退拉 detail)
    var episodeItems = buildEpisodes(s).map(function (ep, i) {
        return {
            id: "dmghg_" + id + "-" + i,
            type: "url",
            title: ep.name,
            episode: ep.episode,
            link: "dmghgplay:" + b64UrlEncodeUtf8(JSON.stringify({id: id, part: ep.part, g: ep.groups.map(function (g) { return {p: g.play, n: g.name}; })}))
        };
    });
    // 分集倒序: 最新集排第一 (Rex 详情按数组顺序展示, 点开即最新集);
    // episode 保持真实集号不变 (连播按集号递进); 同集号按上游原序靠后者优先; 只有 1 集时顺序不变
    episodeItems.forEach(function (ep, i) { ep._ord = i; });
    episodeItems.sort(function (a, b) {
        if (b.episode !== a.episode) return b.episode - a.episode;
        return b._ord - a._ord;
    });
    episodeItems.forEach(function (ep) { delete ep._ord; });
    var year = String(s.year || "");
    var detail = {
        id: "dmghg_" + String(s.id),
        type: "url",
        link: "dmghg:" + String(s.id),
        title: String(s.name || ""),
        description: String(s.content || ""),
        backdropPaths: s.pic ? [String(s.pic)] : [],
        releaseDate: /^\d{4}$/.test(year) ? year + "-01-01" : "",
        genreTitle: String(s.type || ""),
        episodeItems: episodeItems
    };
    if (s.pic) detail.coverUrl = String(s.pic);
    return detail;
}

// ===== 播放解析 =====
function Sd(str, key) {
    var m = String(str).match(new RegExp("\\b" + key + "\\s*=\\s*[\"']([^\"']*)[\"']"));
    if (m) return m[1];
    var m2 = String(str).match(new RegExp("\\b" + key + "\\s*=\\s*([^,\\s\\}]+)"));
    return m2 ? m2[1] : "";
}
function ndt(str, key) {
    var m = String(str).match(new RegExp("\\b" + key + "\\s*=\\s*\\{([\\s\\S]*?)\\}"));
    if (!m) throw new Error("播放规则缺少配置 " + key);
    return m[1];
}
function iUr(str, key, def) {
    var m = String(str).match(new RegExp("\\b" + key + "\\s*=\\s*(\\d+)"));
    return m ? parseInt(m[1], 10) : def;
}
async function resolvePlayLine(t, groupName) {
    var parseStr = String(t.parse || "");
    var url = String(t.url || "").trim();
    if (!url) throw new Error("该线路未提供播放地址");
    if (Number(t.ps) === 0 && /^https?:\/\//i.test(url)) {
        return [{
            name: (groupName ? groupName + " " : "") + (cleanText(t.resolution || "") || "默认"),
            url: url,
            description: cleanText(t.resolution || ""),
            customHeaders: t.lua_header || {},
            playerType: "app"
        }];
    }
    if (parseStr.indexOf("wrap_md5_id") < 0 || parseStr.indexOf("build_api_client_headers") < 0 || !/^(?:new-)?[a-f0-9]{32}$/i.test(url)) {
        throw new Error("暂不支持此线路的播放解析规则");
    }
    var aesKey = Sd(parseStr, "MD5_AES_KEY"), aesIv = Sd(parseStr, "MD5_AES_IV");
    if (aesKey.length !== 16 || aesIv.length !== 16) throw new Error("播放规则的 AES 参数无效");
    var authCfg = ndt(parseStr, "API_AUTH_CONFIG");
    var headCfg = ndt(parseStr, "API_HEADER_AUTH");
    var path = "/" + Sd(authCfg, "PATH").replace(/^\/+|\/+$/g, "");
    var c = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
    var u = url.replace(/^new-/, "").toLowerCase().split("").reverse().join("");
    var x = md5hex(c + ":" + u + ":" + aesKey + ":" + aesIv).slice(0, 2);
    var l = aesEncryptB64(c + "-" + u.slice(0, 16) + x + u.slice(16), aesKey, aesIv);
    var d = Math.floor(Date.now() / 1000);
    var f = d + iUr(authCfg, "EXPIRE", 600);
    var p = randHex(16);
    var h = md5hex([path, f, p, "0", Sd(authCfg, "KEY")].join("-"));
    var m = "sign=" + [f, p, "0", h].join("-");
    function g(k, O, P) {
        var B = randHex(20);
        var q = P ? d + P : 0;
        var G = [path, l, m].concat(q ? [q] : []).concat(O).concat([B, k]);
        return "v1:" + (q ? q + ":" : "") + B + ":" + md5hex(G.join("|"));
    }
    var y = g(Sd(headCfg, "KEY"), [], iUr(headCfg, "EXPIRE", 600));
    var b = g(Sd(headCfg, "EXTRA_KEY"), [y]);
    var A = g(Sd(headCfg, "CHECK_KEY"), [y, b]);
    var E = Sd(parseStr, "API_ENDPOINT") + encodeURIComponent(l) + "&" + m;
    if (!/^https?:\/\//i.test(E)) throw new Error("播放解析地址无效");
    var headers = {"Accept": "*/*"};
    headers[Sd(headCfg, "HEADER")] = y;
    headers[Sd(headCfg, "EXTRA_HEADER")] = b;
    headers[Sd(headCfg, "PROBE_HEADER")] = Sd(headCfg, "PROBE_KEY");
    headers[Sd(headCfg, "CHECK_HEADER")] = A;
    var res = await Widget.http.request({url: E, method: "GET", headers: headers, timeout: 15, decodable: false});
    var C;
    try { C = JSON.parse(String(res.data)); } catch (e) { throw new Error("播放解析响应格式异常"); }
    if (Number(C && C.code) !== 0 || !Array.isArray(C.data && C.data.playAddr)) {
        throw new Error("上游未返回可播放的媒体地址(code " + (C && C.code) + ")");
    }
    function decField(v) {
        try {
            var out = aesDecryptB64ToUtf8(v, utf8Encode(aesIv), utf8Encode(aesKey));
            return out || v;
        } catch (e) { return v; }
    }
    var T = [];
    C.data.playAddr.forEach(function (k) {
        try {
            if (typeof k.m3u8FileDomain !== "string" || typeof k.addr !== "string") return;
            var O = decField(k.m3u8FileDomain) + decField(k.addr);
            if (!/^https?:\/\//i.test(O)) return;
            var desc = cleanText([k.desc, k.title].filter(Boolean).join(" "));
            T.push({
                name: (groupName ? groupName + " " : "") + (desc || "默认"),
                url: O,
                description: desc,
                customHeaders: {},
                playerType: "app"
            });
        } catch (e) {}
    });
    if (!T.length) throw new Error("上游未返回可播放的媒体地址");
    return T;
}
// 探测 m3u8 编码: master 播放列表的 CODECS 可判 H.264/HEVC; 媒体列表无此信息返回 ""
// 只探 URL 带 m3u8 的线路: 对 MP4 直链发请求会整文件下载直到超时 (实测白等约 8 秒),
// 且 MP4 无 CODECS 可读, 探测无收益。带 Range 只取头部, 超时 3 秒, 失败按未知处理。
async function probePlaylistCodec(url) {
    if (!/m3u8/i.test(String(url))) return "";
    try {
        var res = await Widget.http.request({url: url, method: "GET", headers: {"Accept": "*/*", "Range": "bytes=0-65535"}, timeout: 3, decodable: false});
        var txt = String(res.data || "");
        if (txt.indexOf("#EXT-X-STREAM-INF") < 0) return "";
        var codecs = [];
        var re = /CODECS="([^"]+)"/g, m;
        while ((m = re.exec(txt))) codecs.push(m[1].toLowerCase());
        var joined = codecs.join(",");
        if (/avc1|avc3/.test(joined)) return "h264";
        if (/hev1|hvc1/.test(joined)) return "hevc";
        return "";
    } catch (e) { return ""; }
}
// 线路排序: H.264 优先, HEVC 靠后。全部线路 playerType="app" (软件解码)。
// 背景 (2026-12-05 真机 + 探针实测):
// - 4K 线为 HEVC-in-TS, 系统播放器 (AVFoundation HLS) 解不出视频轨; 软件解码可播 (真机已证)。
// - 1080P 线老集为 H.264 High L5.0 8bit (PMT 0x1b), 新集 (202/203 实测) 上游已换 HEVC (0x24),
//   与 4K 线同为 HEVC-in-TS; 系统播放器对这组投递特征 (http 列表 + AES-128 加密分片 /
//   moov 在尾 MP4) 不可靠, 软件解码不受影响。故全部线路走软件解码,
//   排序仍让 H.264 线居首 (软件解码负担最轻; 媒体列表无 CODECS 时按名称启发)。
async function rankLines(lines) {
    var scored = await Promise.all(lines.map(async function (line, i) {
        var codec = await probePlaylistCodec(line.url);
        var name = String(line.name || "") + " " + String(line.description || "");
        var hevcName = /4k|2160|超清/i.test(name);
        var rank;
        if (codec === "h264") rank = 0;
        else if (codec === "hevc") rank = 3;
        else if (hevcName) rank = 2;
        else rank = 1;
        line.playerType = "app";
        return {line: line, rank: rank, idx: i};
    }));
    scored.sort(function (a, b) { return (a.rank - b.rank) || (a.idx - b.idx); });
    return scored.map(function (s) { return s.line; });
}
// 线路解析共用: 给定 dmghg id + part (+可选 groups, 缺失时拉 detail 枚举含该 part 的组),
// 各组 play 请求与组内线路解析全部并行, 去重后排序。无线路时抛错 (dmghgplay 路径保留抛错;
// TMDB 路径由调用方捕获转 [])。
function groupsForPart(detail, part) {
    return (detail && Array.isArray(detail.parts) ? detail.parts : []).filter(function (u) {
        return u && u.play && Array.isArray(u.part) && u.part.indexOf(part) >= 0;
    }).map(function (u) { return {play: String(u.play), name: cleanText(u.play_zh || u.play)}; });
}
async function resolveLines(id, part, groups) {
    var gs = groups;
    if (!gs || !gs.length) {
        var detail = await apiGet("/pc/video/detail", {id: id});
        gs = groupsForPart(detail, part);
    }
    if (!gs.length) throw new Error("此剧集暂无可用线路");
    var lastErr = null;
    var perGroup = await Promise.all(gs.map(async function (group) {
        try {
            var lines = await apiGet("/pc/video/play", {id: id, play: group.play, part: part});
            var perLine = await Promise.all((Array.isArray(lines) ? lines : []).map(function (ln) {
                return resolvePlayLine(ln, group.name).catch(function (e) { if (!lastErr) lastErr = e; return []; });
            }));
            return perLine.flat();
        } catch (e) { if (!lastErr) lastErr = e; return []; }
    }));
    var out = perGroup.flat();
    var seen = {}, uniq = [];
    out.forEach(function (x) { if (x && x.url && !seen[x.url]) { seen[x.url] = 1; uniq.push(x); } });
    if (!uniq.length) throw lastErr || new Error("此剧集暂无可用线路");
    return await rankLines(uniq);
}
// ===== TMDB 上下文映射 (v2.2.0 主修) =====
// Rex 在 TMDB 详情页列出播放资源时调用 loadResource 并传入上下文 (id/type/seriesName/
// episodeName/tmdbId/season/episode/link/airDate/runtime), link 不是 dmghgplay:。
// 旧实现对非 dmghgplay link 直接抛错, 动漫共和国永远不出现在 TMDB 详情的播放资源里
// (用户主页能搜到 TMDB 卡片并打开详情, 但播放资源只有其他源)。映射流程:
// 剧名 -> 上游搜索归一化匹配 -> dmghg 条目 -> 季集映射 -> resolveLines。
// 任何未命中/异常返回 [] (资源入口抛错可能被 App 标记模块异常)。
function epCountOf(o) {
    var m = String((o && o.continu) || "").match(/^(\d+)/);
    return m ? Number(m[1]) : 0;
}
// 在上游搜索结果里按归一化分级挑条目: 完全相等>前缀>包含, 同级连载中优先、集数多优先
function pickDmghgEntry(items, seriesNorm) {
    var best = null;
    (items || []).forEach(function (o, idx) {
        if (!o || o.id == null || String(o.id) === "" || !o.name) return;
        var tier = matchTier(normTitle(o.name), seriesNorm);
        if (tier > 2) return;
        var cand = {o: o, tier: tier, airing: isAiring(o) ? 0 : 1, eps: epCountOf(o), idx: idx};
        if (!best || cand.tier < best.tier ||
            (cand.tier === best.tier && (cand.airing < best.airing ||
                (cand.airing === best.airing && (cand.eps > best.eps ||
                    (cand.eps === best.eps && cand.idx < best.idx)))))) best = cand;
    });
    return best ? best.o : null;
}
async function searchDmghgEntry(key, seriesNorm) {
    var d = await searchPage(key, 1);
    var items = (d && Array.isArray(d.items)) ? d.items : [];
    var hit = pickDmghgEntry(items, seriesNorm);
    if (hit) return hit;
    var total = Number(d && d.total) || items.length;
    if (total > SEARCH_LIMIT) {
        var d2 = await searchPage(key, 2).catch(function () { return null; });
        if (d2 && Array.isArray(d2.items)) return pickDmghgEntry(d2.items, seriesNorm);
    }
    return null;
}
async function tmdbSeriesNames(tmdbId, type) {
    if (!tmdbAvailable()) return null;
    var path = (type === "movie" ? "movie/" : "tv/") + tmdbId;
    var body = await Widget.tmdb.get(path, {params: {language: "zh-CN"}});
    if (!body || (body.id == null && !body.name && !body.title)) return null;
    return {
        name: String(body.name || body.title || ""),
        original: String(body.original_name || body.original_title || "")
    };
}
async function mapTmdbToDmghg(params) {
    var tmdbId = String(params.tmdbId || "").trim();
    var type = String(params.type || "").trim();
    if (!tmdbId && /^\d+$/.test(String(params.id || ""))) tmdbId = String(params.id);
    var season = Math.floor(Number(params.season));
    if (!isFinite(season) || season < 1) season = 1;
    var episode = Math.floor(Number(params.episode));
    if (!isFinite(episode) || episode < 1) episode = parseEpisodeNumber(String(params.episodeName || ""), 0);
    var seriesName = String(params.seriesName || "").trim();
    var originalName = "";
    var detail = null, entryId = "";
    // 缓存: tmdb:{id} -> dmghg id。命中仍拉 detail 校验: 有剧名参考时标题归一化须一致才用;
    // 无剧名参考时以 tmdbId 本身为身份 (缓存只在成功匹配后写入), 仍须 detail 存在。
    if (tmdbId && storageAvailable()) {
        var cached = "";
        try { cached = String(Widget.storage.get("tmdb:" + tmdbId) || ""); } catch (e) {}
        if (/^\d+$/.test(cached)) {
            var cd = await apiGet("/pc/video/detail", {id: cached}).catch(function () { return null; });
            if (cd && cd.id && (!seriesName || matchTier(normTitle(cd.name), normTitle(seriesName)) <= 2)) {
                detail = cd;
                entryId = cached;
            }
        }
    }
    if (!entryId) {
        if (!seriesName && tmdbId) {
            var names = await tmdbSeriesNames(tmdbId, type).catch(function () { return null; });
            if (names) { seriesName = names.name; originalName = names.original; }
        }
        if (!seriesName && !originalName) return null;
        var entry = null;
        // season>1 先试「剧名 第{season}季」变体 (上游常按季拆条目), 未命中回退本体
        if (season > 1 && seriesName) {
            var variant = seriesName + " 第" + season + "季";
            entry = await searchDmghgEntry(variant, normTitle(variant));
        }
        if (!entry && seriesName) entry = await searchDmghgEntry(seriesName, normTitle(seriesName));
        if (!entry && originalName && originalName !== seriesName) entry = await searchDmghgEntry(originalName, normTitle(originalName));
        if (!entry) return null;
        entryId = String(entry.id);
        if (tmdbId && storageAvailable()) {
            try { Widget.storage.set("tmdb:" + tmdbId, entryId); } catch (e) {}
        }
    }
    if (!detail) detail = await apiGet("/pc/video/detail", {id: entryId});
    if (!detail || !detail.id) return null;
    var eps = buildEpisodes(detail);
    if (!eps.length) return null;
    var chosen = null;
    if (type === "movie") {
        // 电影取正片 part; 无正片字样时取集号最小的 part
        chosen = eps.filter(function (e) { return /正片/.test(e.name); })[0] ||
            eps.slice().sort(function (a, b) { return a.episode - b.episode; })[0];
    } else if (episode >= 1) {
        // 按解析集号精确匹配 (TMDB S1E203 <-> dmghg 第203集); 未命中不猜
        chosen = eps.filter(function (e) { return e.episode === episode; })[0] || null;
        if (!chosen) return null;
    } else {
        // 无集号信息取最新集
        chosen = eps.slice().sort(function (a, b) { return b.episode - a.episode; })[0];
    }
    if (!chosen) return null;
    return {id: entryId, part: chosen.part, groups: chosen.groups, episode: chosen.episode, title: String(detail.name || "")};
}
async function loadResource(params) {
    params = params || {};
    var link = String(params.link || params.url || "");
    if (link.indexOf("dmghgplay:") === 0) {
        var obj = JSON.parse(b64UrlDecodeToUtf8(link.slice(10)));
        if (!/^\d+$/.test(String(obj.id)) || typeof obj.part !== "string" || !obj.part) {
            throw new Error("播放链接无效, 请重新打开详情");
        }
        // 新 link 自带含该集的 play 组 (g), 免拉 detail; 旧 link 无 g 时 resolveLines 回退拉 detail
        var groups = [];
        if (Array.isArray(obj.g) && obj.g.length) {
            groups = obj.g.filter(function (g) { return g && g.p; }).map(function (g) {
                return {play: String(g.p), name: cleanText(g.n || g.p)};
            });
        }
        return await resolveLines(String(obj.id), obj.part, groups);
    }
    // TMDB 上下文路径: 任何未命中/异常返回 []
    try {
        var mapped = await mapTmdbToDmghg(params);
        if (!mapped) return [];
        return await resolveLines(mapped.id, mapped.part, mapped.groups);
    } catch (e) { return []; }
}
