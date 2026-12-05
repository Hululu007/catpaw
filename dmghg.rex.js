// 动漫共和国 (dmghg) — Rex 明文模块
// 上游: http://bkbfdm.cenmo.fun
// 接口: /pc/video/list、/pc/video/search、/pc/video/detail、/pc/video/play
// 请求认证: AES-CBC 加密 authentication 头; 响应: RSA+AES 混合解密; 播放: 多步签名解析
// 纯 JS 实现 AES/MD5/Base64/UTF-8/RSA, 仅依赖 Widget.http 与 BigInt。
//
// 文件结构注意: WidgetMetadata 必须是文件开头第一条声明且为纯字面量 (官方静态校验
// manifest-parser 不求值任意 JS, 引用变量会解析失败); 排序选项等一律内联字面量。
// 排序语义 (2026-12-05 实测): addtime=最新更新 (默认), hits=热门, default=综合排序;
// 参数名 sortBy, 未知值回落 addtime (旧版 sort 保存值不得再读, 见 loadList)。
// cacheDuration 取值 (v2.2.3 按性能实测调优; 指南语义为「结果缓存秒数」, 默认 86400):
// 旧值 600 使相隔 >10 分钟的打开全是冷启动 (上游 20+ 请求 + TMDB 冷解析, 真机约 10 秒)。
// today=600: 与函数内按日期键控的 storage 缓存 600 秒对齐, 新集最迟 10 分钟可见 (用户重视实时性);
// 频道列表=1800 (addtime 序 30 分钟内变化有限); search=3600 (旧为默认 86400, 新番入库太慢);
// loadResource=300 (重复点播同一集走缓存, 播放 URL 实测约 29 分钟仍返回 206, 5 分钟陈旧安全);
// detailCacheDuration=600 (默认 60, 详情分集 10 分钟内基本不变)。
var WidgetMetadata = {
    id: "rex.dmghg",
    title: "动漫共和国",
    version: "2.2.4",
    requiredVersion: "0.0.7",
    contentType: "video",
    detailCacheDuration: 600,
    description: "动漫共和国视频源：日漫、国漫、剧场、美漫、特摄等分类浏览、搜索与播放。",
    author: "dmghg",
    modules: [
        {id: "today", title: "今日更新", functionName: "loadToday", type: "video", cacheDuration: 600, params: [
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch21", title: "国漫", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "21"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch20", title: "日漫", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "20"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch22", title: "剧场", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "22"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch23", title: "美漫", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "23"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch25", title: "特摄", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "25"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch32", title: "少儿", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "32"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch26", title: "动态漫", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "26"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
            {name: "page", title: "页码", type: "page"}
        ]},
        {id: "ch27", title: "猜你想看", functionName: "loadList", type: "video", cacheDuration: 1800, params: [
            {name: "channel", title: "频道", type: "constant", value: "27"},
            {name: "sortBy", title: "排序", type: "enumeration", enumOptions: [{title: "最新更新", value: "addtime"}, {title: "热门", value: "hits"}, {title: "综合排序", value: "default"}]},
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
// RSA CRT 加速 (v2.2.3): 每个上游响应都要做一次 1024 位私钥模幂, 实测约 28ms/次
// (本机 VM; 手机 JS 引擎更慢), 今日更新 14-23 个响应串行解密是冷开慢的重要成分。
// 由 (e=65537, d, N) 可分解出 p、q (ed-1 的平方根因子法), 验证 p*q=N 后用 CRT 做
// 两次 512 位模幂, 约快 3 倍。参数派生一次后存 Widget.storage 复用; 派生或校验失败
// 一律回退原窗口法, 结果与原实现逐字节一致 (测试含等价断言)。
function gcdBig(a, b) { while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
function modInvBig(a, m) {
    var b0 = m, x0 = 0n, x1 = 1n, aa = ((a % m) + m) % m;
    if (m === 1n) return 0n;
    while (aa > 1n) {
        var q = aa / b0;
        var t = b0; b0 = aa % b0; aa = t;
        t = x0; x0 = x1 - q * x0; x1 = t;
    }
    if (x1 < 0n) x1 += m;
    return x1;
}
function rsaCrtDerive() {
    var e = 65537n, d = RSA_D_BIG, n = RSA_N_BIG;
    var k = e * d - 1n;
    if (k <= 0n) return null;
    var r = k, t = 0;
    while ((r & 1n) === 0n) { r >>= 1n; t++; }
    var bases = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n, 53n];
    for (var bi = 0; bi < bases.length; bi++) {
        var x = modexp(bases[bi], r, n);
        if (x === 1n || x === n - 1n) continue;
        for (var i = 0; i < t; i++) {
            var y = (x * x) % n;
            if (y === 1n) {
                var p = gcdBig(x - 1n, n);
                if (p > 1n && p < n) {
                    var q = n / p;
                    if (p * q === n) {
                        if (p < q) { var tmp = p; p = q; q = tmp; }
                        var crt = {p: p, q: q, dp: d % (p - 1n), dq: d % (q - 1n), qinv: modInvBig(q, p)};
                        // 自检: CRT 解密 e 加密的探针值须还原
                        if (rsaCrtApply(modexp(42n, e, n), crt) === 42n) return crt;
                        return null;
                    }
                }
                break;
            }
            if (y === n - 1n) break;
            x = y;
        }
    }
    return null;
}
function rsaCrtApply(c, crt) {
    var m1 = modexp(c % crt.p, crt.dp, crt.p);
    var m2 = modexp(c % crt.q, crt.dq, crt.q);
    var h = (crt.qinv * (m1 - m2)) % crt.p;
    if (h < 0n) h += crt.p;
    return m2 + h * crt.q;
}
var RSA_CRT = undefined; // undefined=未解析, false=派生失败走原法, 对象=CRT 参数
var RSA_DECRYPTS = 0;
function rsaCrtFromStorage() {
    if (!storageAvailable()) return null;
    var v = null;
    try { v = Widget.storage.get("rsacrt:v1"); } catch (e) { return null; }
    if (v == null) return null;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { return null; } }
    if (!v || !v.p || !v.q || !v.dp || !v.dq || !v.qinv) return null;
    try {
        var crt = {p: BigInt("0x" + v.p), q: BigInt("0x" + v.q), dp: BigInt("0x" + v.dp), dq: BigInt("0x" + v.dq), qinv: BigInt("0x" + v.qinv)};
        if (crt.p * crt.q !== RSA_N_BIG) return null;
        if (rsaCrtApply(modexp(42n, 65537n, RSA_N_BIG), crt) !== 42n) return null;
        return crt;
    } catch (e) { return null; }
}
function rsaCrtToStorage(crt) {
    if (!storageAvailable()) return;
    try {
        Widget.storage.set("rsacrt:v1", {p: crt.p.toString(16), q: crt.q.toString(16), dp: crt.dp.toString(16), dq: crt.dq.toString(16), qinv: crt.qinv.toString(16)});
    } catch (e) {}
}
function rsaDecryptBig(c) {
    if (RSA_CRT === undefined) RSA_CRT = rsaCrtFromStorage();
    if (!RSA_CRT && RSA_CRT !== false) {
        // 首次派生约需数次模幂, 单请求调用不值得: 本次运行第 3 次解密起才派生
        RSA_DECRYPTS++;
        if (RSA_DECRYPTS >= 3) {
            var der = null;
            try { der = rsaCrtDerive(); } catch (e) { der = null; }
            if (der) { RSA_CRT = der; rsaCrtToStorage(der); }
            else RSA_CRT = false;
        }
    }
    if (RSA_CRT) {
        // storage 被清空 (用户清模块数据) 时回写参数, 免下次运行重新派生
        if (storageAvailable()) {
            var has = false;
            try { has = Widget.storage.get("rsacrt:v1") != null; } catch (e) {}
            if (!has) rsaCrtToStorage(RSA_CRT);
        }
        return rsaCrtApply(c, RSA_CRT);
    }
    return modexp(c, RSA_D_BIG, RSA_N_BIG);
}
function rsaDecryptKeyBytes(b64) {
    var bytes = b64Decode(b64);
    var c = 0n;
    for (var i = 0; i < bytes.length; i++) c = (c << 8n) | BigInt(bytes[i]);
    var m = rsaDecryptBig(c);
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
// 在途请求去重 (v2.2.3): 同一入口内相同 path+params 的并发请求合并为一次
// (认证头含时间戳, 但同参响应等价)。仅合并在途请求, 完成即清除, 不做结果缓存。
var API_INFLIGHT = {};
async function apiGet(path, params, timeoutSec) {
    var key = path + "|" + JSON.stringify(params || {});
    if (API_INFLIGHT[key]) return API_INFLIGHT[key];
    var p = apiGetOnce(path, params, timeoutSec);
    API_INFLIGHT[key] = p;
    try { return await p; } finally { if (API_INFLIGHT[key] === p) delete API_INFLIGHT[key]; }
}
// 失败重试一次 (上游单请求 p90 约 1.9 秒且偶有瞬时失败; 重试只在失败路径付出代价)
async function apiGetRetry(path, params, timeoutSec) {
    try { return await apiGet(path, params, timeoutSec); }
    catch (e) { return await apiGet(path, params, timeoutSec); }
}
async function apiGetOnce(path, params, timeoutSec) {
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
    // 直接透传上游原生顺序, 不做任何页内重排; 条目 TMDB 型优先 (v2.2.1, 共享解析器带缓存)
    // v2.2.4 实测依据: sort=addtime 为上游按内部入库时刻 (真实更新时间) 的降序, 头部即今日/昨日
    // 实际更新 (周六 18:55 实测: 当日 18:40 档条目居首、10:00/11:00 档次之、昨日档在后,
    // 排期档位逆序仅 4/41); 列表唯一时间字段 updated_at 是批量同步戳 (头部含完结/昨日条目
    // 全部约等于请求时刻, 与原生序逆序 105/199), 按它重排等于按同步秒数洗牌, 故不重排。
    var data = await apiGetRetry("/pc/video/list", {channel: channel, page: page, limit: PAGE_SIZE, sort: sort}, 10);
    var items = (data && Array.isArray(data.items) ? data.items : []).map(mapItem).filter(Boolean);
    return await resolveTmdb(items);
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
// v2.2.0: 结果条目 TMDB 型优先 (见 TMDB 解析节); v2.2.1 改纯 TMDB 身份 (不带 link),
// 解析走共享解析器 (storage 缓存), 诊断条目已移除。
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
    return await apiGetRetry("/pc/video/search", {key: key, page: page, limit: SEARCH_LIMIT}, 10);
}
// ===== TMDB 型条目解析 (v2.2.0 搜索引入, v2.2.1 扩展到列表/今日更新) =====
// Rex 主页与 TMDB 详情页带播出日历与按 TMDB id 的观看记录; url 型条目走自有详情没有这些。
// 故列表/今日更新/搜索条目统一 TMDB 型优先: 命中 TMDB 的返回纯 TMDB 身份 (不带 link,
// 点开走 TMDB 详情页, 播放资源由 loadResource 的 TMDB 上下文映射提供线路);
// 未命中/超时/失败降级 url 型 (带 link, loadDetail 兜底出分集)。
function tmdbAvailable() {
    return typeof Widget !== "undefined" && Widget && Widget.tmdb && typeof Widget.tmdb.get === "function";
}
function storageAvailable() {
    return typeof Widget !== "undefined" && Widget && Widget.storage && typeof Widget.storage.get === "function" && typeof Widget.storage.set === "function";
}
// TMDB 查询词: 标题去季号与后缀 (年番/剧场版等) 与空格, 如「凡人修仙传 年番」->「凡人修仙传」。
// 季号任意位置都剥 (无职转生 第三季 ～…～ 的第三季在中间, 只剥词尾会漏); TMDB 条目按全季聚合。
function stripTitleSuffix(title) {
    var t = String(title || "").trim();
    for (var i = 0; i < 3; i++) {
        var nt = t.replace(/第[0-9一二三四五六七八九十百零]+[季部]/g, "")
                  .replace(/\s*第[0-9一二三四五六七八九十百零]+[篇章]\s*$/, "")
                  .replace(/\s*(年番|剧场版|特别篇|总集篇|最终季|OVA|SP)\s*$/i, "")
                  .trim();
        if (nt === t) break;
        t = nt;
    }
    var q = t.replace(/\s+/g, "");
    return q || String(title || "").replace(/\s+/g, "");
}
// TMDB 名称匹配分级: 0 归一化完全相等 / 1 任一方向前缀 (短边至少 2 字, 防短词误配) /
// 2 任一方向包含 (短边至少 2 字) / 9 不命中。罗马数字折叠兜底: 剔除 ⅰ-ⅹ 后再比
// (无职转生Ⅱ 与无职转生同条目, 折叠相等按前缀级计, 不冒充精确)。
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
// 统一打分 (v2.2.2): 名称精确 100 > 别名精确 90 > 名称前缀 60 > 别名前缀 50 >
// 名称包含 30 > 别名包含 20。同分依次比: 匹配长度 (更具体者优先, 如龙珠超比鲁斯
// 应绑龙珠超而非龙珠) -> 首播年份与上游年份一致 (重制版/同名新旧作决胜) ->
// 动画类型优先 (本站全为动画) -> TMDB popularity -> 搜索序。
// 背景: v2.2.1 名称前缀先命中即返回, 别名精确轮不到——查「海贼王」时 37854 名称
// 「航海王」不命中、别名「海贼王」精确命中, 却被无关的「海贼王女」(106480) 前缀抢先。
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
function tmdbNameScore(r, strippedNorm) {
    var a = tmdbScoreOf(normTitle(r && r.name), strippedNorm, false);
    var b = tmdbScoreOf(normTitle(r && r.original_name), strippedNorm, false);
    if (b.score > a.score || (b.score === a.score && b.len > a.len)) return b;
    return a;
}
function tmdbYearHit(r, yearHint) {
    if (!yearHint) return 0;
    var air = String((r && r.first_air_date) || "");
    return air.slice(0, 4) === String(yearHint) ? 1 : 0;
}
// 本站全为动画: 同分时动画条目 (genre 16) 优先于真人剧 (择天记动画 vs 择天记电视剧)
function tmdbGenreHit(r) {
    var g = r && r.genre_ids;
    return (Array.isArray(g) && g.indexOf(16) >= 0) ? 1 : 0;
}
function tmdbBetter(a, b) {
    // a/b: {r, score, len, yearHit, genreHit, idx}; 返回 a 是否优于 b
    if (a.score !== b.score) return a.score > b.score;
    if (a.len !== b.len) return a.len > b.len;
    if (a.yearHit !== b.yearHit) return a.yearHit > b.yearHit;
    if (a.genreHit !== b.genreHit) return a.genreHit > b.genreHit;
    var pa = Number(a.r && a.r.popularity) || 0, pb = Number(b.r && b.r.popularity) || 0;
    if (pa !== pb) return pa > pb;
    return a.idx < b.idx;
}
function pickTmdbMatch(results, strippedNorm, yearHint) {
    var best = null;
    (results || []).slice(0, 10).forEach(function (r, idx) {
        if (!r || !(Number(r.id) > 0)) return;
        var s = tmdbNameScore(r, strippedNorm);
        if (!(s.score > 0)) return;
        var cand = {r: r, score: s.score, len: s.len, yearHit: tmdbYearHit(r, yearHint), genreHit: tmdbGenreHit(r), idx: idx};
        if (!best || tmdbBetter(cand, best)) best = cand;
    });
    return best ? best.r : null;
}
// 解析一个查询词的 TMDB 条目 (网络解析, 不带缓存): 名称与替代标题统一打分取最高
// (替代标题如海贼王之于航海王、东京复仇者之于 Tokyo Revengers)。失败返回 null。
// 名称已有精确命中时别名不可能反超 (90<100), 跳过别名请求省流量;
// 否则并行查前 5 个候选的替代标题 (TMDB 搜索按相关性排序, 别名精确命中者必在前列)。
async function resolveTmdbQuery(query, yearHint) {
    if (!tmdbAvailable() || !query) return null;
    var strippedNorm = normTitle(query);
    if (strippedNorm.length < 2) return null;
    var body = await Widget.tmdb.get("search/tv", {params: {query: query, page: 1, language: "zh-CN"}});
    var results = (body && Array.isArray(body.results)) ? body.results : [];
    var best = null;
    results.slice(0, 10).forEach(function (r, idx) {
        if (!r || !(Number(r.id) > 0)) return;
        var s = tmdbNameScore(r, strippedNorm);
        if (!(s.score > 0)) return;
        var cand = {r: r, score: s.score, len: s.len, yearHit: tmdbYearHit(r, yearHint), genreHit: tmdbGenreHit(r), idx: idx};
        if (!best || tmdbBetter(cand, best)) best = cand;
    });
    if (best && best.score >= 100) return best.r;
    var cands = results.filter(function (r) { return r && Number(r.id) > 0; }).slice(0, 5);
    await Promise.all(cands.map(function (r, idx) {
        return Widget.tmdb.get("tv/" + r.id + "/alternative_titles", {params: {}}).then(function (alt) {
            var titles = (alt && Array.isArray(alt.results)) ? alt.results : [];
            var bs = {score: 0, len: 0};
            titles.forEach(function (t) {
                var s = tmdbScoreOf(normTitle(t && t.title), strippedNorm, true);
                if (s.score > bs.score || (s.score === bs.score && s.len > bs.len)) bs = s;
            });
            if (bs.score > 0) {
                var cand = {r: r, score: bs.score, len: bs.len, yearHit: tmdbYearHit(r, yearHint), genreHit: tmdbGenreHit(r), idx: idx};
                if (!best || tmdbBetter(cand, best)) best = cand;
            }
        }).catch(function () {});
    }));
    return best ? best.r : null;
}
function buildTmdbItem(base, m) {
    // 纯 TMDB 身份, 不带 link: 点开走 TMDB 详情页 (播出日历/观看记录齐全),
    // 播放资源由 loadResource 的 TMDB 上下文映射提供 (v2.2.0 已实测通)。
    var item = {
        id: Number(m.id),
        type: "tmdb",
        mediaType: "tv",
        title: base.title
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
// ===== 共享 TMDB 解析器 (v2.2.1): 列表/今日更新/搜索共用 =====
// Widget.storage 缓存: 键 tmdbtitle:{归一化去后缀标题} -> {v, id, ts, posterPath, firstAirDate,
// rating, overview}; id>0 命中直接用 (TMDB id 稳定, 不过期); id=0 为无匹配, 7 天内不重查。
// v 为匹配器版本 (v2.2.2 起): 读时版本不符视为未缓存并重查覆盖——旧版匹配器写下的
// 错误映射 (如海贼王->106480) 靠此失效, 键结构不变, 每标题仅多一次重查。
// 未缓存标题每批 12 个并行解析 (v2.2.3 由 8 提到 12: 冷解析轮次 3->2, 实测省约 0.6 秒;
// 再大收益递减且 TMDB 代理并发压力上升)、按查询词去重、软超时约 2.5s:
// 超时未解析条目降级 url 型 (不写负缓存)。
var TMDB_NEG_TTL_MS = 7 * 24 * 3600 * 1000;
var TMDB_RESOLVE_BUDGET_MS = 2500;
var TMDB_RESOLVE_BATCH = 12;
var TMDB_MATCH_VERSION = 2;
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
function tmdbCacheWrite(key, m) {
    if (!storageAvailable()) return;
    try {
        if (m && Number(m.id) > 0) {
            Widget.storage.set("tmdbtitle:" + key, {
                v: TMDB_MATCH_VERSION,
                id: Number(m.id), ts: Date.now(),
                posterPath: String(m.poster_path || ""),
                firstAirDate: String(m.first_air_date || ""),
                rating: typeof m.vote_average === "number" ? m.vote_average : 0,
                overview: String(m.overview || "").slice(0, 300)
            });
        } else {
            Widget.storage.set("tmdbtitle:" + key, {v: TMDB_MATCH_VERSION, id: 0, ts: Date.now()});
        }
    } catch (e) {}
}
function cachedToMatch(c) {
    return {id: c.id, poster_path: c.posterPath || "", first_air_date: c.firstAirDate || "", vote_average: c.rating || 0, overview: c.overview || ""};
}
// 输入 mapItem 产出的 url 型条目数组, 返回同序数组 (命中换 tmdb 型, 未命中原样)。
async function resolveTmdb(items, budgetMs) {
    if (!items || !items.length) return items || [];
    var budget = (typeof budgetMs === "number" && budgetMs > 0) ? budgetMs : TMDB_RESOLVE_BUDGET_MS;
    var deadline = Date.now() + budget;
    var perItem = items.map(function (it) {
        var q = stripTitleSuffix(it && it.title);
        var yearHint = /^\d{4}/.test(String((it && it.releaseDate) || "")) ? String(it.releaseDate).slice(0, 4) : "";
        return {item: it, q: q, key: normTitle(q), yearHint: yearHint, match: null, resolved: false};
    });
    var toQuery = {}; // key -> {q, yearHint}
    perItem.forEach(function (p) {
        if (!p.key || p.key.length < 2) { p.resolved = true; return; }
        var c = tmdbCacheRead(p.key);
        if (c) {
            if (c.id > 0) { p.match = cachedToMatch(c); p.resolved = true; return; }
            if (Date.now() - (Number(c.ts) || 0) < TMDB_NEG_TTL_MS) { p.resolved = true; return; }
        }
        if (!toQuery[p.key]) toQuery[p.key] = {q: p.q, yearHint: p.yearHint};
        else if (!toQuery[p.key].yearHint && p.yearHint) toQuery[p.key].yearHint = p.yearHint;
    });
    var queryKeys = Object.keys(toQuery);
    // 注意: Rex 脚本环境不保证有 setTimeout (官方 runner 的 vm 只有桥接函数, 无定时器),
    // 解析不能以 setTimeout 为前提: 有则软超时竞速, 无则直接 await (TMDB 经 Rex 代理, 调用有界)。
    if (queryKeys.length && tmdbAvailable()) {
        var results = {};
        // 每批 8 个并行, 批间检查预算: 预算耗尽后剩余标题直接降级 url 型 (不写负缓存)
        for (var b = 0; b < queryKeys.length; b += TMDB_RESOLVE_BATCH) {
            var batch = queryKeys.slice(b, b + TMDB_RESOLVE_BATCH);
            await Promise.all(batch.map(function (key) {
                var remain = deadline - Date.now();
                if (remain <= 50) { results[key] = {done: false}; return null; }
                var p = resolveTmdbQuery(toQuery[key].q, toQuery[key].yearHint).then(function (m) { return {done: true, m: m}; }).catch(function () { return {done: true, m: null, err: true}; });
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
                // 请求抛错不写负缓存 (瞬时故障不应让该标题 7 天内都降级 url 型)
                if (!r.err) tmdbCacheWrite(p.key, r.m);
            }
        });
    }
    return perItem.map(function (p) { return p.match ? buildTmdbItem(p.item, p.match) : p.item; });
}
async function search(params) {
    // 页码: 缺失/0/负数/非数字一律按第 1 页; 第 1 页已合并全部结果, page>1 返回 [] 防翻页重复
    var pageNum = Math.floor(Number(params && params.page));
    if (!isFinite(pageNum) || pageNum < 1) pageNum = 1;
    var keyword = extractKeyword(params);
    if (!keyword) {
        searchDebugLog("(空)", pageNum, 0);
        return [];
    }
    var kwNorm = normTitle(keyword);
    if (!kwNorm) {
        searchDebugLog(keyword, pageNum, 0);
        return [];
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
    // TMDB 投机预热 (v2.2.3): 关键词本身常是目标条目的 TMDB 查询词 (凡人修仙传/海贼王),
    // 与上游搜索并行解析并写缓存, 最终 resolveTmdb 直接命中, 省一轮串行等待。
    // 缓存已命中时不投机 (二次搜索零 TMDB 查询的既有行为不变)。
    var specPromise = null;
    var specQuery = stripTitleSuffix(keyword);
    var specKey = normTitle(specQuery);
    if (tmdbAvailable() && specKey.length >= 2 && !tmdbCacheRead(specKey)) {
        specPromise = resolveTmdbQuery(specQuery, "").then(function (m) { tmdbCacheWrite(specKey, m); }).catch(function () {});
    }
    async function runSearch() {
        // 变体第 1 页并行 (v2.2.3): 旧逻辑变体串行且前一变体零结果才启用下一变体,
        // 带空格关键词白等一个 RTT。现并行拉各变体第 1 页合并入池 (按 id 去重),
        // 主变体取原词 (有结果时) 否则首个有结果的变体, 后续分页只跟主变体。
        var firsts = await Promise.all(variants.map(function (v) {
            return searchPage(v, 1).catch(function () { return null; });
        }));
        var primary = -1, primaryTotal = 0;
        firsts.forEach(function (d, vi) {
            var items = (d && Array.isArray(d.items)) ? d.items : [];
            addRaw(items, false);
            if (items.length > 0 && (primary < 0 || vi === 0)) {
                primary = vi;
                primaryTotal = Number(d && d.total) || items.length;
            }
        });
        if (primary >= 0 && timeLeft()) {
            var pages = Math.min(Math.ceil(primaryTotal / SEARCH_LIMIT), SEARCH_MAX_PAGES);
            // 早退: 第 1 页强匹配 (相等/前缀) 已填满返回上限时, 后续页改变不了前 30 名构成
            var strong = pool.filter(function (p) { return p.tier <= 1; }).length;
            if (strong >= SEARCH_MAX_RESULTS) pages = 1;
            if (pages > 1) {
                var reqs = [];
                for (var p = 2; p <= pages; p++) {
                    reqs.push(searchPage(variants[primary], p).then(function (d) {
                        if (d && Array.isArray(d.items)) addRaw(d.items, false);
                    }).catch(function () {}));
                }
                // 流水线重叠: 拉后续页的同时预热第 1 页标题的 TMDB 缓存 (按标题缓存,
                // 与最终排序无关), 最终 resolveTmdb 对这些标题直接命中缓存。
                var warmBases = pool.slice(0, SEARCH_LIMIT).map(function (p) { return mapItem(p.o); }).filter(Boolean);
                var warm = resolveTmdb(warmBases, Math.max(0, deadline - Date.now())).catch(function () {});
                await Promise.all([Promise.all(reqs), warm]);
            }
        }
        // 兜底: 主搜索无包含匹配时, 扫国漫/日漫 addtime 前 3 页 (limit 40, 共 120 条) 按归一化包含补充
        var hasContains = pool.some(function (p) { return p.tier <= 2; });
        if (!hasContains && timeLeft()) {
            var scanReqs = [];
            ["21", "20"].forEach(function (ch) {
                for (var p = 1; p <= 3; p++) {
                    scanReqs.push(apiGet("/pc/video/list", {channel: ch, page: p, limit: 40, sort: "addtime"}, 8).then(function (d) {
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
    var bases = finalPool.slice(0, SEARCH_MAX_RESULTS).map(function (p) { return mapItem(p.o); }).filter(Boolean);
    // 等投机预热落缓存 (受剩余预算约束; 无 setTimeout 时不阻塞, 最终解析自行查询)
    if (specPromise && typeof setTimeout === "function") {
        await withTimeoutMs(specPromise, Math.max(0, deadline - Date.now()));
    }
    // TMDB 解析 (共享解析器, 带 storage 缓存): 受搜索剩余软超时预算约束, 超时/失败降级 url 型
    var result = await resolveTmdb(bases, Math.max(0, deadline - Date.now()));
    searchDebugLog(keyword, pageNum, result.length);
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
// 按排期时刻降序 (最新时刻在前, v2.2.4 用户定版: 18:00 在 11:00 前、1 点在 0 点前), 同时刻按频道顺序 (国漫→日漫→剧场→美漫→特摄→少儿→动态漫→猜你想看) 再按该频道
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
// 今日更新扫描页大小: 上游 list 的 limit 上限为 40 (实测 48 起返回 code 40000)。
// v2.2.3 由 24 改 40: 首波 4 页=160 条一波覆盖 (实测今日条目最深 98 位),
// 请求数 23->16 且少一波等待; 末页仍有今日排期条目则 +2 页续扫, 上限 10 页 (400 条,
// 深于旧上限 12x24=288, 停更恢复的深位条目覆盖不降)。
var TODAY_PAGE_LIMIT = 40;
// 扫单个频道的 addtime 页并挑出今日条目 (头部发布区边界按频道独立判定)
async function pickTodayFromChannel(ch, chOrder, now, today, todayMonth, todayDay) {
    // addtime 按真实发布时间倒序: 今天已更新的在头部, 今天待更新的 (上次更新在 7 天前)
    // 排在整周更新之后 (实测可深至第 98 位; 停更一周后恢复的更深), 故并行扫前 4 页,
    // 末页仍有今日排期条目则续扫, 上限 10 页覆盖整周深度
    // 单页失败重试一次; 首页失败则整频道放弃 (头部无从建立), 深页失败按缺口处理:
    // 序列出现断层时补充判定 (无排期条目按头部算今日) 不可信, 关闭补充只保留排期证据条目。
    async function fetchPage(p) {
        try {
            var d = await apiGetRetry("/pc/video/list", {channel: ch.id, page: p, limit: TODAY_PAGE_LIMIT, sort: "addtime"}, 8);
            return (d && Array.isArray(d.items)) ? d.items : [];
        } catch (e) { return null; }
    }
    async function fetchPages(from, to) {
        var reqs = [];
        for (var p = from; p <= to; p++) reqs.push(fetchPage(p));
        var pages = await Promise.all(reqs);
        if (from === 1 && pages[0] === null) throw new Error("频道首页拉取失败");
        var out = [], gap = false;
        pages.forEach(function (pg) {
            if (pg === null) { gap = true; return; }
            pg.forEach(function (it) { out.push(it); });
        });
        return {items: out, gap: gap};
    }
    function lastPageHasToday(list) {
        return list.slice(-TODAY_PAGE_LIMIT).some(function (it) {
            var sch = parseSchedule(it, now);
            return sch.kind === "week" && sch.days.indexOf(today) >= 0;
        });
    }
    var firstWave = await fetchPages(1, 4);
    var items = firstWave.items;
    var scanGap = firstWave.gap;
    var fetched = 4;
    while (fetched < 10 && lastPageHasToday(items)) {
        var next = Math.min(fetched + 2, 10);
        var more = await fetchPages(fetched + 1, next);
        items = items.concat(more.items);
        scanGap = scanGap || more.gap;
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
    var supplementAllowed = hasScheduleEvidence && !scanGap;
    if (boundarySch) {
        var dist = 99;
        if (boundarySch.kind === "week") {
            boundarySch.days.forEach(function (d) { var dd = (today - d + 7) % 7; if (dd > 0 && dd < dist) dist = dd; });
        } else {
            var yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            dist = (boundarySch.month === yest.getMonth() + 1 && boundarySch.day === yest.getDate()) ? 1 : 99;
        }
        supplementAllowed = dist === 1 && !scanGap;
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
// 今日更新结果缓存 (v2.2.3): 按日期键控存 storage, 600 秒内重复打开零请求。
// v2.2.4 排序改降序, 缓存键升 v2 使旧升序结果不串扰。
// 日期键保证跨天不串 (键含年月日, 昨日缓存今日读不到); 今日列表含全天排期 (未到时刻的
// 也在列), 日内变化只有上游新增/改排期, 30 分钟陈旧可接受。Rex 侧 cacheDuration=900
// 是第一层, 本缓存是 Rex 缓存过期/会话级失效时的第二层。
var TODAY_CACHE_TTL_MS = 600 * 1000;
function todayDateKey(now) {
    return now.getFullYear() + "-" + (now.getMonth() + 1) + "-" + now.getDate();
}
function todayCacheRead(now) {
    if (!storageAvailable()) return null;
    var v = null;
    try { v = Widget.storage.get("todaycache:v2:" + todayDateKey(now)); } catch (e) { return null; }
    if (v == null) return null;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { return null; } }
    if (!v || !Array.isArray(v.items) || !(Date.now() - (Number(v.ts) || 0) < TODAY_CACHE_TTL_MS)) return null;
    return v.items;
}
function todayCacheWrite(now, items) {
    if (!storageAvailable()) return;
    try {
        Widget.storage.set("todaycache:v2:" + todayDateKey(now), {ts: Date.now(), items: items});
        // 清理昨日缓存键, 防按日累积
        if (typeof Widget.storage.remove === "function") {
            var yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            Widget.storage.remove("todaycache:v2:" + todayDateKey(yest));
        }
    } catch (e) {}
}
async function loadToday(params) {
    params = params || {};
    var page = Number(params.page) || 1;
    if (page > 1) return [];
    var now = new Date();
    var cachedItems = todayCacheRead(now);
    if (cachedItems) return cachedItems;
    var today = now.getDay();
    var todayMonth = now.getMonth() + 1, todayDay = now.getDate();
    // 4 个频道并行扫描 (单频道内页与页亦并行), 任一频道失败不拖垮整表;
    // 流水线重叠 (v2.2.3): 每频道挑完即刻做 TMDB 解析, 与其他频道拉取并行,
    // 冷 TMDB 延迟大部分被上游拉取时间掩盖 (旧逻辑全部拉完才统一解析)。
    var perChannel = await Promise.all(TODAY_CHANNELS.map(async function (ch, i) {
        try {
            var picked = await pickTodayFromChannel(ch, i, now, today, todayMonth, todayDay);
            var wrapped = [];
            picked.forEach(function (p) {
                var m = mapItem(p.item);
                if (!m) return;
                m.subtitle = todaySubtitle(p.chTitle, p.item.continu);
                wrapped.push({item: m, minutes: p.minutes, idx: p.idx, chOrder: p.chOrder, rawId: String(p.item.id)});
            });
            var resolved = await resolveTmdb(wrapped.map(function (w) { return w.item; }), 2000);
            resolved.forEach(function (r, j) { wrapped[j].item = r; });
            return wrapped;
        } catch (e) { return []; }
    }));
    // 按频道顺序合并并按 id 去重 (猜你想看等频道会与主频道重复, 保留首次出现)
    var seen = {};
    var merged = [];
    perChannel.forEach(function (list) {
        list.forEach(function (p) {
            if (seen[p.rawId]) return;
            seen[p.rawId] = true;
            merged.push(p);
        });
    });
    // 排期时刻降序 (最新在前); 同时刻按频道顺序、再按该频道 addtime 原序; 无时刻条目排尾组 (组内同规则)
    merged.sort(function (a, b) {
        var am = a.minutes == null ? -1 : a.minutes;
        var bm = b.minutes == null ? -1 : b.minutes;
        if (am !== bm) return bm - am;
        if (a.chOrder !== b.chOrder) return a.chOrder - b.chOrder;
        return a.idx - b.idx;
    });
    var items = merged.map(function (p) { return p.item; });
    todayCacheWrite(now, items);
    return items;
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
    if (id === "0") return []; // 哑 link 守卫 (历史诊断条目遗留, 无害)
    var s = await apiGetRetry("/pc/video/detail", {id: id}, 10);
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
    var res = await Widget.http.request({url: E, method: "GET", headers: headers, timeout: 10, decodable: false});
    var C;
    // decodable:false 时真机 data 为字符串; 容错已解析对象形态 (离线回放/运行时差异)
    try { C = (res.data && typeof res.data === "object") ? res.data : JSON.parse(String(res.data)); } catch (e) { throw new Error("播放解析响应格式异常"); }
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
// 且 MP4 无 CODECS 可读, 探测无收益。带 Range 只取头部 16KB (CODECS 在首个 STREAM-INF
// 行附近), 超时 2 秒, 失败按未知处理。rankLines 另加 900ms 软上限: 全部线路均为软件
// 解码 (playerType=app), 探测只影响默认排序, 不值得为慢 CDN 白等 1.6 秒 (v2.2.3 实测)。
async function probePlaylistCodec(url) {
    if (!/m3u8/i.test(String(url))) return "";
    try {
        var res = await Widget.http.request({url: url, method: "GET", headers: {"Accept": "*/*", "Range": "bytes=0-16383"}, timeout: 2, decodable: false});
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
    // 单线路无排序可言, 跳过探测直接返回 (省一次 CDN 往返)
    if (!lines || lines.length <= 1) {
        (lines || []).forEach(function (line) { line.playerType = "app"; });
        return lines || [];
    }
    var scored = await Promise.all(lines.map(async function (line, i) {
        var codec = "";
        if (typeof setTimeout === "function") {
            codec = await withTimeoutMs(probePlaylistCodec(line.url), 900) || "";
        } else {
            codec = await probePlaylistCodec(line.url);
        }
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
        var detail = await apiGetRetry("/pc/video/detail", {id: id}, 10);
        gs = groupsForPart(detail, part);
    }
    if (!gs.length) throw new Error("此剧集暂无可用线路");
    var lastErr = null;
    var perGroup = await Promise.all(gs.map(async function (group) {
        try {
            var lines = await apiGetRetry("/pc/video/play", {id: id, play: group.play, part: part}, 10);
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
// ===== TMDB 上下文映射 (v2.2.0 主修, v2.2.1 季集三级策略) =====
// Rex 在 TMDB 详情页列出播放资源时调用 loadResource 并传入上下文 (id/type/seriesName/
// episodeName/tmdbId/season/episode/link/airDate/runtime), link 不是 dmghgplay:。
// 旧实现对非 dmghgplay link 直接抛错, 动漫共和国永远不出现在 TMDB 详情的播放资源里
// (用户主页能搜到 TMDB 卡片并打开详情, 但播放资源只有其他源)。映射流程:
// 剧名 -> 上游搜索归一化匹配 -> dmghg 条目候选 -> 季集三级映射 -> resolveLines。
// 季集三级: 一级季变体/分篇条目内季内集号; 二级 TMDB 季集数累计集号 (含分篇区间);
// 三级直接集号 (累计数据缺失时降级)。任何未命中/异常返回 [] (资源入口抛错可能被 App 标记模块异常)。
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
async function tmdbTvInfo(tmdbId, type) {
    if (!tmdbAvailable()) return null;
    var path = (type === "movie" ? "movie/" : "tv/") + tmdbId;
    var body = await Widget.tmdb.get(path, {params: {language: "zh-CN"}});
    if (!body || (body.id == null && !body.name && !body.title)) return null;
    var counts = null;
    if (Array.isArray(body.seasons)) {
        counts = [];
        body.seasons.forEach(function (s) {
            var n = Math.floor(Number(s && s.season_number));
            var c = Math.floor(Number(s && s.episode_count));
            if (isFinite(n) && n >= 0 && isFinite(c) && c >= 0) counts[n] = c;
        });
        if (counts.length) tmdbSeasonsCacheWrite(tmdbId, counts); else counts = null;
    }
    return {
        name: String(body.name || body.title || ""),
        original: String(body.original_name || body.original_title || ""),
        seasons: counts
    };
}
// TMDB 季集数缓存: 键 tmdbseasons:{id} -> 按季号索引的集数数组 (counts[季号]=集数, 0 为特别篇不计入累计)
function tmdbSeasonsCacheRead(tmdbId) {
    if (!storageAvailable()) return null;
    var v = null;
    try { v = Widget.storage.get("tmdbseasons:" + tmdbId); } catch (e) { return null; }
    if (v == null) return null;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { return null; } }
    if (!Array.isArray(v) || !v.length) return null;
    return v;
}
function tmdbSeasonsCacheWrite(tmdbId, counts) {
    if (!storageAvailable()) return;
    try { Widget.storage.set("tmdbseasons:" + tmdbId, counts); } catch (e) {}
}
async function tmdbSeasonCounts(tmdbId) {
    if (!tmdbId) return null;
    var cached = tmdbSeasonsCacheRead(tmdbId);
    if (cached) return cached;
    var info = await tmdbTvInfo(tmdbId, "tv").catch(function () { return null; });
    return info ? info.seasons : null;
}
// 累计集号: TMDB 多季番集号按季重置 (海贼王 S2E1 实为连续第 62 集), dmghg 侧多为连续编号。
// counts 缺季 (详情取不到/季数据不全) 返回 null, 调用方降级到直接集号匹配。
function cumulativeEpisode(counts, season, episode) {
    if (!(episode >= 1)) return null;
    if (!(season > 1)) return episode;
    if (!Array.isArray(counts)) return null;
    var sum = 0;
    for (var n = 1; n < season; n++) {
        var c = counts[n];
        if (typeof c !== "number" || !isFinite(c) || c < 0) return null;
        sum += c;
    }
    return sum + episode;
}
function findEp(eps, n) {
    if (!(n >= 1)) return null;
    var hit = (eps || []).filter(function (e) { return e.episode === n; });
    return hit.length ? hit[0] : null;
}
function epSpan(eps) {
    var min = 0, max = 0;
    (eps || []).forEach(function (e) {
        if (e.episode >= 1) {
            if (!min || e.episode < min) min = e.episode;
            if (e.episode > max) max = e.episode;
        }
    });
    return {min: min, max: max};
}
// 分篇/分季条目判定: 标题 = 本体名 + 篇/章/第X季 后缀 (圣夜决战篇/天竺篇/第2季),
// 排除真人版/剧场版等独立作品 (海贼王(真人版)第一季 不是海贼王的第 2 季)
function isArcEntry(o, baseNorm) {
    var tn = normTitle(o && o.name);
    if (!baseNorm || tn.indexOf(baseNorm) !== 0 || tn.length <= baseNorm.length) return false;
    var rem = tn.slice(baseNorm.length);
    if (/真人|剧场|电影|特别|番外|ova|sp/.test(rem)) return false;
    return /(篇|章)$/.test(rem) || /第[0-9一二三四五六七八九十百零]+[季部]$/.test(rem);
}
async function collectDmghgCandidates(key, seriesNorm) {
    var out = [];
    function add(list) {
        (list || []).forEach(function (o) {
            if (!o || o.id == null || String(o.id) === "" || !o.name) return;
            var tier = matchTier(normTitle(o.name), seriesNorm);
            if (tier > 2) return;
            var id = String(o.id);
            if (out.some(function (c) { return String(c.o.id) === id; })) return;
            out.push({o: o, idx: out.length, tier: tier});
        });
    }
    var d = await searchPage(key, 1);
    var items = (d && Array.isArray(d.items)) ? d.items : [];
    add(items);
    var total = Number(d && d.total) || items.length;
    if (total > SEARCH_LIMIT) {
        var d2 = await searchPage(key, 2).catch(function () { return null; });
        if (d2 && Array.isArray(d2.items)) add(d2.items);
    }
    return out;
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
    // 季集数单次调用内备忘 (缓存路径与全量路径各需一次, storage 不可用时避免重复拉 TMDB 详情)
    var seasonCountsMemo = null, seasonCountsDone = false;
    async function seasonCountsOnce() {
        if (!seasonCountsDone) {
            seasonCountsDone = true;
            seasonCountsMemo = await tmdbSeasonCounts(tmdbId).catch(function () { return null; });
        }
        return seasonCountsMemo;
    }
    function pack(loaded, ep, via, cum) {
        return {id: String(loaded.o.id), part: ep.part, groups: ep.groups, episode: ep.episode, title: String(loaded.detail.name || ""), via: via, cum: cum || null};
    }
    function moviePick(eps) {
        return eps.filter(function (e) { return /正片/.test(e.name); })[0] ||
            eps.slice().sort(function (a, b) { return a.episode - b.episode; })[0] || null;
    }
    function latestPick(eps) {
        return eps.slice().sort(function (a, b) { return b.episode - a.episode; })[0] || null;
    }
    // 条目缓存快速路径: tmdb:{id} -> dmghg 主条目 id。命中仍拉 detail 校验标题;
    // 快速路径只做累计/直接集号命中 (分篇区间需候选全量, 未命中落到下面)。
    var cachedLoaded = null;
    if (tmdbId && storageAvailable()) {
        var cached = "";
        try { cached = String(Widget.storage.get("tmdb:" + tmdbId) || ""); } catch (e) {}
        if (/^\d+$/.test(cached)) {
            var cd = await apiGetRetry("/pc/video/detail", {id: cached}, 10).catch(function () { return null; });
            if (cd && cd.id && (!seriesName || matchTier(normTitle(cd.name), normTitle(seriesName)) <= 2)) {
                var ceps = buildEpisodes(cd);
                cachedLoaded = {o: {id: cached, name: String(cd.name || "")}, detail: cd, eps: ceps};
                if (type === "movie") {
                    var mp = moviePick(ceps);
                    if (mp) return pack(cachedLoaded, mp, "movie", null);
                } else if (episode >= 1) {
                    var cum0 = season > 1 ? cumulativeEpisode(await seasonCountsOnce(), season, episode) : episode;
                    var ep0 = cum0 ? findEp(ceps, cum0) : null;
                    if (ep0) return pack(cachedLoaded, ep0, season > 1 ? "cumulative" : "direct", cum0);
                } else {
                    var lp = latestPick(ceps);
                    if (lp) return pack(cachedLoaded, lp, "latest", null);
                }
                if (!seriesName) seriesName = String(cd.name || "");
            }
        }
    }
    if (!seriesName && tmdbId) {
        var info = await tmdbTvInfo(tmdbId, type).catch(function () { return null; });
        if (info) { seriesName = info.name; originalName = info.original; }
    }
    if (!seriesName && !originalName) return null;
    // 季变体搜索与候选收集并行 (v2.2.3): 两者互不依赖, 旧逻辑串行白等一个 RTT
    var variantPromise = null;
    if (season > 1 && seriesName) {
        var variantKey = seriesName + " 第" + season + "季";
        variantPromise = searchDmghgEntry(variantKey, normTitle(variantKey)).catch(function () { return null; });
    }
    var baseNorm = normTitle(seriesName || originalName);
    var cands = await collectDmghgCandidates(seriesName || originalName, baseNorm);
    if (!cands.length && originalName && originalName !== seriesName) {
        baseNorm = normTitle(originalName);
        cands = await collectDmghgCandidates(originalName, baseNorm);
    }
    if (!cands.length) return null;
    var mainO = pickDmghgEntry(cands.map(function (c) { return c.o; }), baseNorm);
    if (!mainO) return null;
    var mainCand = cands.filter(function (c) { return String(c.o.id) === String(mainO.id); })[0];
    if (tmdbId && storageAvailable()) {
        try { Widget.storage.set("tmdb:" + tmdbId, String(mainO.id)); } catch (e) {}
    }
    // 季变体条目: 「剧名 第{season}季」搜索命中 (上游按季拆条目时; 已在上方并行启动)
    var variantO = variantPromise ? await variantPromise : null;
    // 条目序列: 本体 (标题与剧名归一化相等) + 分篇条目 (按年份升序、同年按搜索序逆序即时间正序)
    var exactBase = null;
    cands.forEach(function (c) { if (c.tier === 0 && !exactBase) exactBase = c; });
    if (mainCand && mainCand.tier === 0) exactBase = mainCand;
    var arcs = exactBase ? cands.filter(function (c) {
        return String(c.o.id) !== String(exactBase.o.id) && isArcEntry(c.o, baseNorm);
    }) : [];
    arcs.sort(function (a, b) {
        var ya = parseInt(a.o.year, 10) || 9999, yb = parseInt(b.o.year, 10) || 9999;
        if (ya !== yb) return ya - yb;
        return b.idx - a.idx;
    });
    var seqCands = exactBase ? [exactBase].concat(arcs) : [mainCand];
    // 加载详情: 主条目 + 季变体 + 序列条目 (上限 8, 并行)
    var loadIds = {};
    var toLoad = [];
    function queueLoad(o) {
        if (!o) return;
        var id = String(o.id);
        if (loadIds[id] || toLoad.length >= 8) return;
        loadIds[id] = 1;
        toLoad.push(o);
    }
    queueLoad(mainO);
    queueLoad(variantO);
    seqCands.forEach(function (c) { queueLoad(c.o); });
    var loadedById = {};
    if (cachedLoaded) loadedById[String(cachedLoaded.o.id)] = cachedLoaded;
    await Promise.all(toLoad.map(function (o) {
        var id = String(o.id);
        if (loadedById[id]) return null;
        return apiGetRetry("/pc/video/detail", {id: id}, 10).then(function (detail) {
            if (detail && detail.id) loadedById[id] = {o: o, detail: detail, eps: buildEpisodes(detail)};
        }).catch(function () {});
    }));
    var mainLoaded = loadedById[String(mainO.id)];
    if (!mainLoaded || !mainLoaded.eps.length) return null;
    if (type === "movie") {
        var mpick = moviePick(mainLoaded.eps);
        return mpick ? pack(mainLoaded, mpick, "movie", null) : null;
    }
    if (!(episode >= 1)) {
        var lpick = latestPick(mainLoaded.eps);
        return lpick ? pack(mainLoaded, lpick, "latest", null) : null;
    }
    var seqLoaded = seqCands.map(function (c) { return loadedById[String(c.o.id)] || null; });
    var seasonLoaded = (variantO && loadedById[String(variantO.id)]) || (season > 1 ? seqLoaded[season - 1] : null) || null;
    var cum = season > 1 ? cumulativeEpisode(await seasonCountsOnce(), season, episode) : episode;
    var chosen = null, chosenLoaded = null, via = "";
    // 一级: 季变体/分篇条目内按季内集号匹配 (东京复仇者 S2E1 -> 圣夜决战篇第1集)
    if (season > 1 && seasonLoaded) {
        chosen = findEp(seasonLoaded.eps, episode);
        if (chosen) { chosenLoaded = seasonLoaded; via = "variant"; }
    }
    // 二级: 累计集号全局匹配 (海贼王 S2E1 -> 连续第62集; TMDB 单季时 cum=episode)
    if (!chosen && cum) {
        var order = [mainLoaded].concat(seqLoaded.filter(Boolean));
        var seenId = {};
        for (var i = 0; i < order.length; i++) {
            var lid = String(order[i].o.id);
            if (seenId[lid]) continue;
            seenId[lid] = 1;
            chosen = findEp(order[i].eps, cum);
            if (chosen) { chosenLoaded = order[i]; via = season > 1 ? "cumulative" : "direct"; break; }
        }
    }
    // 二级续: 累计集号落分篇区间 (TMDB 单季连续编号、dmghg 按篇拆条目且集号重置:
    // 东京复仇者 S1E25 -> 圣夜决战篇第1集)。区间按序列各条目最大集号累加。
    if (!chosen && cum && seqLoaded.length > 1) {
        var start = 1, rangeOk = true;
        for (var j = 0; j < seqLoaded.length; j++) {
            var se = seqLoaded[j];
            if (!se) { rangeOk = false; break; }
            var span = epSpan(se.eps);
            if (span.min > 1 || !(span.max >= 1)) { rangeOk = false; break; }
            if (cum >= start && cum < start + span.max) {
                chosen = findEp(se.eps, cum - start + 1);
                if (chosen) { chosenLoaded = se; via = "range"; }
                break;
            }
            start += span.max;
        }
        if (!rangeOk) chosen = null;
    }
    // 三级: 直接集号匹配 (累计数据缺失时的降级, 与 v2.2.0 行为一致)
    if (!chosen) {
        chosen = findEp(mainLoaded.eps, episode);
        if (chosen) { chosenLoaded = mainLoaded; via = "direct"; }
    }
    if (!chosen || !chosenLoaded) return null;
    return pack(chosenLoaded, chosen, via, cum);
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
