import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Copy, Sparkles } from 'lucide-react';
import {
  KRIDHAMARDAWA_CATEGORY_LABELS,
  KRIDHAMARDAWA_CREDIT,
  KRIDHAMARDAWA_SYMBOLS,
  KridhamardawaCategory,
} from '../notasi/kridhamardawa';

interface FontTestViewProps {
  nativeFontLoaded: boolean;
  useNativeFont: boolean;
  enableSs01: boolean;
  onToggleSs01: (val: boolean) => void;
  onBack: () => void;
}

const CATEGORIES: KridhamardawaCategory[] = [
  'nada_rendah',
  'nada_tengah',
  'nada_tinggi',
  'plesedan',
  'kolotomik',
  'kendhang',
  'vokal_harga',
  'rebab',
  'lain_lain',
];

export function FontTestView({
  nativeFontLoaded,
  useNativeFont,
  enableSs01,
  onToggleSs01,
  onBack,
}: FontTestViewProps) {
  const [customText, setCustomText] = useState('=2 n6 p5 03 )6 j35 k.12 l3561');
  const [copied, setCopied] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'semua' | KridhamardawaCategory>('semua');

  const fontClass =
    nativeFontLoaded && useNativeFont
      ? `font-kridhamardawa kridhamardawa-liga ${enableSs01 ? 'kridhamardawa-ss01' : ''}`
      : 'font-mono-tabular';

  const samples = [
    { judul: 'Oktaf Sedheng', raw: '1 2 3 4 5 6 7' },
    { judul: 'Oktaf Alit (q w e r t y u · 87)', raw: 'q w e r t y u 87' },
    { judul: 'Oktaf Ageng (! @ # $ % ^ & · 97)', raw: '! @ # $ % ^ & 97' },
    { judul: 'Kolotomik Kethuk / Kenong / Kempul / Gong', raw: '=2 n6 p5 03 np )6' },
    { judul: 'Tanda Harga (J ½, K ¼, L ⅛)', raw: 'j35 k.12 l3561' },
    { judul: 'Plèsèdan Kěnòng & Kěmpùl (Q..U)', raw: 'nY5 pY3 gnW5' },
    { judul: 'Kempyung & Gembyung (ss02)', raw: '2/5 3/6 1/5' },
    { judul: 'Vokal & Rěbab (z x c · ? |)', raw: 'z2x3x2c1 ?j23 |j12' },
    { judul: 'Kěndhang & Penanda (28 glif + f s a o)', raw: "' B C D P f s a o" },
  ];

  const visibleSymbols =
    activeCategory === 'semua'
      ? KRIDHAMARDAWA_SYMBOLS
      : KRIDHAMARDAWA_SYMBOLS.filter((s) => s.category === activeCategory);

  const handleCopyText = () => {
    void navigator.clipboard.writeText(customText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-5xl w-full mx-auto space-y-6 text-xs px-safe">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] hover:border-[#d4af37]"
        >
          <ArrowLeft className="w-4 h-4 text-[#d4af37]" />
          <span>Kembali</span>
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 font-medium min-h-[40px]">
            <input
              type="checkbox"
              checked={enableSs01}
              onChange={(e) => onToggleSs01(e.target.checked)}
              className="accent-[#d4af37]"
            />
            <span>Aktifkan ss01 (Kolotomik Tanpa Angka)</span>
          </label>
        </div>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#d4af37]" />
            <h1 className="font-display text-xl font-bold text-[#0f172a] dark:text-[#f3d06b]">
              Kode Karakter Font Kridhamardawa v1.0 &amp; Pratinjau Langsung
            </h1>
          </div>
          <span className="text-[11px] text-[#475569] dark:text-[#9eb0ce]">
            Karaton Ngayogyakarta Hadiningrat
          </span>
        </div>

        <p className="text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
          Font resmi <code>Kridhamardawa.otf</code> disematkan langsung ke aplikasi dan dipadukan dengan renderer vektor agar seluruh simbol Kepatihan tetap tajam di desktop, tablet, dan ponsel.
        </p>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#0f172a] dark:text-[#f1f5fb]">Ketik Kode Karakter Notasi:</span>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] hover:border-[#d4af37]"
            >
              <Copy className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>{copied ? 'Tersalin!' : 'Salin Teks'}</span>
            </button>
          </div>
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#050a14] text-[#0f172a] dark:text-[#f1f5fb] font-mono text-sm focus:outline-none focus:border-[#d4af37]"
            placeholder="Ketik string notasi..."
          />
          <div className="p-4 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#fdfaf3] text-[#0f172a] min-h-[70px] flex items-center">
            <div className={`text-3xl ${fontClass}`}>
              {customText || '(Ketik sesuatu di atas)'}
            </div>
          </div>
        </div>
      </div>

      {/* Contoh Uji */}
      <div className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f3d06b]">
            Uji Karakter &amp; Ligatur Standar Kridhamardawa
          </h2>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#15803D]/15 text-[#15803D] dark:text-[#7CC79A]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {nativeFontLoaded && useNativeFont
                ? 'Font Embedded Kridhamardawa Aktif'
                : 'Renderer Vektor Notasi Bawaan Aktif'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {samples.map((s) => (
            <div
              key={s.judul}
              className="rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] p-3.5 space-y-1.5"
            >
              <div className="text-[11px] text-[#475569] dark:text-[#9eb0ce]">{s.judul}</div>
              <div className="font-mono-tabular text-[11px] opacity-75">Input: {s.raw}</div>
              <div
                className={`text-2xl py-1 ${fontClass} ${
                  s.judul.includes('ss02') ? 'kridhamardawa-ss02' : ''
                }`}
              >
                {s.raw}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabel Lengkap KRIDHAMARDAWA_SYMBOLS (9 Kategori) */}
      <div className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f3d06b]">
            Katalog Lengkap Simbol Kridhamardawa ({visibleSymbols.length})
          </h2>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setActiveCategory('semua')}
              className={`px-2.5 py-1 rounded-lg border text-[11px] ${
                activeCategory === 'semua'
                  ? 'bg-[#d4af37] text-[#050a14] border-[#d4af37] font-bold'
                  : 'border-[#cbd5e6] dark:border-[#1f355e] text-[#475569] dark:text-[#9eb0ce]'
              }`}
            >
              Semua ({KRIDHAMARDAWA_SYMBOLS.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] ${
                  activeCategory === cat
                    ? 'bg-[#d4af37] text-[#050a14] border-[#d4af37] font-bold'
                    : 'border-[#cbd5e6] dark:border-[#1f355e] text-[#475569] dark:text-[#9eb0ce]'
                }`}
              >
                {KRIDHAMARDAWA_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-white dark:bg-[#091224]">
              <tr className="border-b border-[#cbd5e6] dark:border-[#1f355e] text-[#475569] dark:text-[#9eb0ce]">
                <th className="py-2 px-3">Kategori</th>
                <th className="py-2 px-3">Label Simbol</th>
                <th className="py-2 px-3">Char</th>
                <th className="py-2 px-3">Codepoint</th>
                <th className="py-2 px-3">Glif Font</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cbd5e6]/70 dark:divide-[#1f355e]/70">
              {visibleSymbols.map((sym) => (
                <tr key={sym.id} className="hover:bg-[#f3f6fb] dark:hover:bg-[#0f1c36]">
                  <td className="py-2 px-3 text-[11px] text-[#475569] dark:text-[#9eb0ce]">
                    {KRIDHAMARDAWA_CATEGORY_LABELS[sym.category]}
                  </td>
                  <td className="py-2 px-3 font-medium text-[#0f172a] dark:text-[#f1f5fb]">
                    {sym.label}
                  </td>
                  <td className="py-2 px-3 font-mono font-bold text-[#8f6505] dark:text-[#f3d06b]">
                    {sym.char}
                  </td>
                  <td className="py-2 px-3 font-mono text-[11px] text-[#475569] dark:text-[#9eb0ce]">
                    {sym.codepoints.join(', ')}
                  </td>
                  <td className={`py-2 px-3 text-xl ${fontClass}`}>{sym.char}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-center text-[11px] text-[#475569] dark:text-[#9eb0ce] pb-4">
        {KRIDHAMARDAWA_CREDIT}
      </div>
    </main>
  );
}
