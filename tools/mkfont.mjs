import opentype from 'opentype.js';
import fs from 'fs';
const [src, out] = process.argv.slice(2);
const buf = fs.readFileSync(src);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const round = Math.round, scale = 100000 / ((font.unitsPerEm || 2048) * 72);
const glyphs = {};
for (const ch of '0123456789,.$+xXMk%- ') {
  const g = font.charToGlyph(ch); const t = { ha: round(g.advanceWidth * scale), x_min: round((g.xMin||0) * scale), x_max: round((g.xMax||0) * scale), o: '' };
  for (const c of g.path.commands) { const ty = c.type.toLowerCase() === 'c' ? 'b' : c.type.toLowerCase(); t.o += ty + ' ';
    if (c.x !== undefined) t.o += round(c.x * scale) + ' ' + round(c.y * scale) + ' ';
    if (c.x1 !== undefined) t.o += round(c.x1 * scale) + ' ' + round(c.y1 * scale) + ' ';
    if (c.x2 !== undefined) t.o += round(c.x2 * scale) + ' ' + round(c.y2 * scale) + ' '; }
  glyphs[ch] = t;
}
fs.writeFileSync(out, JSON.stringify({ glyphs, familyName: font.getEnglishName('fullName'), ascender: round(font.ascender * scale), descender: round(font.descender * scale), underlinePosition: 0, underlineThickness: 0, boundingBox: { xMin: font.tables.head.xMin, xMax: font.tables.head.xMax, yMin: font.tables.head.yMin, yMax: font.tables.head.yMax }, resolution: 1000 }));
console.log(out, fs.statSync(out).size);
