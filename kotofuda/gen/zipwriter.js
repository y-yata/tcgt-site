// 自動で作ったファイル（tools/build.js が src/utils/zipFormat.ts から作る）。直接直さない
(function () {
const exports = {};
"use strict";
// src/utils/zipFormat.ts
// ZIP を**少しずつ書き出す**ための組み立て部品（無圧縮格納＝store のみ）。
//
// なぜ自前で書くか:
//   JSZip の `generateAsync` は ZIP 全体をメモリ上に作る。カード一式は数百MB になるので
//   確実に落ちる（取り込み側で同じ問題を踏んだ・`ZipReader.ts` の注記）。
//   ここではエントリを1つずつ `sink` に流し、最後に中央ディレクトリを書く。
//   メモリに載るのは常に1エントリぶん（画像1枚＝数百KB）だけ。
//
// 圧縮しない理由: 中身のほとんどは JPEG で、もう圧縮されている。Deflate しても
//   ほぼ縮まず、時間だけかかる。
//
// 対応範囲: **ZIP64 は書かない**（4GB 未満・65,535 エントリ未満）。超えたら例外にする。
//   読む側の `ZipReader.ts` も ZIP64 非対応なので、ここで止めておけば読めない ZIP は作らない。
//
// React / RN / expo に依存しない（`scripts/test-game.js` から Node で直接テストする）。
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZipStreamBuilder = exports.ZipTooLargeError = exports.dosDateTime = exports.encodeUtf8 = exports.crc32 = void 0;
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++)
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();
/** CRC-32（ZIP と同じもの）。 */
const crc32 = (data) => {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++)
        crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
};
exports.crc32 = crc32;
/**
 * UTF-8 へ変換する。Hermes の TextEncoder を当てにしない（版によって無い）。
 * サロゲートペアも扱う。
 */
const encodeUtf8 = (text) => {
    const out = [];
    for (let i = 0; i < text.length; i++) {
        let code = text.charCodeAt(i);
        if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
            const low = text.charCodeAt(i + 1);
            if (low >= 0xdc00 && low <= 0xdfff) {
                code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
                i++;
            }
        }
        if (code < 0x80)
            out.push(code);
        else if (code < 0x800)
            out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
        else if (code < 0x10000)
            out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        else
            out.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
    return Uint8Array.from(out);
};
exports.encodeUtf8 = encodeUtf8;
/** MS-DOS 形式の日時（ZIP のヘッダーが使う）。1980 年より前は 1980 年に丸める。 */
const dosDateTime = (date) => {
    const year = Math.max(1980, date.getFullYear());
    return {
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
        date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    };
};
exports.dosDateTime = dosDateTime;
const MAX_32 = 0xffffffff;
const MAX_ENTRIES = 0xffff;
/** 汎用フラグ bit 11 = ファイル名は UTF-8。立てないと日本語名が化ける展開ソフトがある */
const FLAG_UTF8 = 0x0800;
class ZipTooLargeError extends Error {
    constructor() {
        super('ZIP_TOO_LARGE');
        this.name = 'ZipTooLargeError';
    }
}
exports.ZipTooLargeError = ZipTooLargeError;
/**
 * 無圧縮の ZIP を、書いた順に `sink` へ流す。
 * `sink` は受け取ったバイト列をそのまま末尾に書き足せばよい（ファイルでもメモリでも）。
 */
class ZipStreamBuilder {
    constructor(sink, now = new Date()) {
        this.sink = sink;
        this.offset = 0;
        this.entries = [];
        this.stamp = (0, exports.dosDateTime)(now);
    }
    /** 書いたバイト数（＝次のエントリの位置）。 */
    get bytesWritten() {
        return this.offset;
    }
    get entryCount() {
        return this.entries.length;
    }
    write(bytes) {
        this.sink(bytes);
        this.offset += bytes.length;
    }
    /** 1エントリぶん（ローカルヘッダー＋中身）を書く。 */
    addEntry(path, data) {
        const name = (0, exports.encodeUtf8)(path);
        if (this.entries.length + 1 >= MAX_ENTRIES)
            throw new ZipTooLargeError();
        // ローカルヘッダー＋中身＋あとで書く中央ディレクトリの分まで 4GB に収まるか
        if (this.offset + 30 + name.length + data.length + 46 + name.length + 22 > MAX_32) {
            throw new ZipTooLargeError();
        }
        const crc = (0, exports.crc32)(data);
        const header = new Uint8Array(30 + name.length);
        const v = new DataView(header.buffer);
        v.setUint32(0, 0x04034b50, true);
        v.setUint16(4, 20, true); // 展開に必要なバージョン 2.0
        v.setUint16(6, FLAG_UTF8, true);
        v.setUint16(8, 0, true); // 格納（無圧縮）
        v.setUint16(10, this.stamp.time, true);
        v.setUint16(12, this.stamp.date, true);
        v.setUint32(14, crc, true);
        v.setUint32(18, data.length, true);
        v.setUint32(22, data.length, true);
        v.setUint16(26, name.length, true);
        v.setUint16(28, 0, true);
        header.set(name, 30);
        this.entries.push({ name, crc, size: data.length, offset: this.offset });
        this.write(header);
        this.write(data);
    }
    /** 中央ディレクトリと終端レコードを書いて閉じる。 */
    finish() {
        const cdOffset = this.offset;
        for (const e of this.entries) {
            const rec = new Uint8Array(46 + e.name.length);
            const v = new DataView(rec.buffer);
            v.setUint32(0, 0x02014b50, true);
            v.setUint16(4, 20, true); // 作成したバージョン
            v.setUint16(6, 20, true); // 展開に必要なバージョン
            v.setUint16(8, FLAG_UTF8, true);
            v.setUint16(10, 0, true);
            v.setUint16(12, this.stamp.time, true);
            v.setUint16(14, this.stamp.date, true);
            v.setUint32(16, e.crc, true);
            v.setUint32(20, e.size, true);
            v.setUint32(24, e.size, true);
            v.setUint16(28, e.name.length, true);
            // 30: extra 長 / 32: コメント長 / 34: ディスク番号 / 36: 内部属性 は 0
            v.setUint32(38, 0, true); // 外部属性
            v.setUint32(42, e.offset, true);
            rec.set(e.name, 46);
            this.write(rec);
        }
        const cdSize = this.offset - cdOffset;
        const end = new Uint8Array(22);
        const v = new DataView(end.buffer);
        v.setUint32(0, 0x06054b50, true);
        v.setUint16(8, this.entries.length, true);
        v.setUint16(10, this.entries.length, true);
        v.setUint32(12, cdSize, true);
        v.setUint32(16, cdOffset, true);
        this.write(end);
    }
}
exports.ZipStreamBuilder = ZipStreamBuilder;

window.ZipWriter = exports;
})();
