"use strict";
// Usta Qani ishga tushirgichi. GitHub'ga faqat Usta-Qani.zip yuklansa ham ishlaydi:
// zipni (Node'ning o'zi bilan, tashqi dastursiz) ochadi va asosiy serverni (app/server.js) ishga tushiradi.
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const ZIP = path.join(__dirname, "Usta-Qani.zip"), OUT = path.join(__dirname, "app");

function unzip(file, out) {
  const b = fs.readFileSync(file);
  let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (b.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("zip fayl buzilgan");
  const n = b.readUInt16LE(e + 10); let p = b.readUInt32LE(e + 16);
  const list = [];
  for (let k = 0; k < n; k++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("zip fayl buzilgan (katalog)");
    const method = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20);
    const nl = b.readUInt16LE(p + 28), el = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), off = b.readUInt32LE(p + 42);
    list.push({ name: b.toString("utf8", p + 46, p + 46 + nl).replace(/\\/g, "/"), method, csize, off });
    p += 46 + nl + el + cl;
  }
  // zip ichida bitta umumiy papka bo'lsa, uni hisobga olmaymiz
  const srv = list.filter(f => /(^|\/)server\.js$/.test(f.name)).sort((a, b) => a.name.length - b.name.length)[0];
  const prefix = srv ? srv.name.slice(0, srv.name.length - "server.js".length) : "";
  fs.rmSync(out, { recursive: true, force: true });
  for (const f of list) {
    if (!f.name.startsWith(prefix) || f.name.endsWith("/")) continue;
    const dest = path.join(out, f.name.slice(prefix.length));
    if (!dest.startsWith(out + path.sep)) continue;
    const s = f.off + 30 + b.readUInt16LE(f.off + 26) + b.readUInt16LE(f.off + 28);
    const raw = b.subarray(s, s + f.csize);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, f.method === 0 ? raw : zlib.inflateRawSync(raw));
  }
}

if (fs.existsSync(ZIP)) {
  try { unzip(ZIP, OUT); console.log("Usta-Qani.zip ochildi"); } catch (e) { console.error("Zip ochilmadi:", e.message); }
}
if (!fs.existsSync(path.join(OUT, "server.js"))) { console.error("XATO: Usta-Qani.zip topilmadi yoki ichida server.js yo'q."); process.exit(1); }
process.chdir(OUT);
require(path.join(OUT, "server.js"));
