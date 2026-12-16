import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { KRIDHAMARDAWA_SYMBOLS } from '../src/notasi/kridhamardawa';
import { OFFICIAL_GLYPH_CHAR } from '../src/notasi/glyphMap';

const glyphRoot = path.resolve(process.cwd(), 'src/notasi/glyphs');

function glyphFileName(char: string): string {
  const hex = char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0');
  return `U+${hex}.svg`;
}

test('every official glyph mapping points to a symbol in the Kridhamardawa table', () => {
  const chars = new Set(KRIDHAMARDAWA_SYMBOLS.map((symbol) => symbol.char));
  for (const [key, char] of Object.entries(OFFICIAL_GLYPH_CHAR)) {
    assert.ok(chars.has(char!), `glyph "${key}" memetakan karakter "${char}" yang tidak ada di tabel simbol`);
  }
});

test('every official glyph mapping has an SVG asset for both regular and bold weights', () => {
  for (const [key, char] of Object.entries(OFFICIAL_GLYPH_CHAR)) {
    for (const weight of ['regular', 'bold']) {
      const file = path.join(glyphRoot, weight, glyphFileName(char!));
      assert.ok(fs.existsSync(file), `aset SVG untuk "${key}" (${weight}) tidak ditemukan: ${file}`);
    }
  }
});

test('bundled glyph SVGs are real SVG documents, not HTML error pages', () => {
  for (const weight of ['regular', 'bold']) {
    const dir = path.join(glyphRoot, weight);
    for (const file of fs.readdirSync(dir)) {
      const text = fs.readFileSync(path.join(dir, file), 'utf8');
      assert.ok(text.startsWith('<svg'), `${weight}/${file} bukan SVG`);
    }
  }
});
