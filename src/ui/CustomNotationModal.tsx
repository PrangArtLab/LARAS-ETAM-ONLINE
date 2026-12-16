import React, { useRef, useState } from 'react';
import {
  Download,
  PenTool,
  Plus,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  CustomAnchorRole,
  CustomAudioAction,
  CustomGlyphDef,
  CustomNotationPack,
} from '../model/types';
import { genId } from '../model/migration';
import {
  CUSTOM_ANCHOR_LABELS,
  exportNpackJson,
  parseNpackJson,
  SVG_SHAPE_TEMPLATES,
} from '../notasi/customNotation';

interface CustomNotationModalProps {
  packs: CustomNotationPack[];
  onSavePacks: (packs: CustomNotationPack[]) => void;
  onInsertGlyph: (glyphId: string, attachToActiveNote: boolean) => void;
  onEmbedPackInScore: (pack: CustomNotationPack) => void;
  onNotify: (type: 'info' | 'warning' | 'error', msg: string) => void;
  onClose: () => void;
}

export function CustomNotationModal({
  packs,
  onSavePacks,
  onInsertGlyph,
  onEmbedPackInScore,
  onNotify,
  onClose,
}: CustomNotationModalProps) {
  const [selectedPackId, setSelectedPackId] = useState<string>(packs[0]?.id ?? '');
  const activePack = packs.find((p) => p.id === selectedPackId) ?? packs[0] ?? null;
  const [selectedGlyphId, setSelectedGlyphId] = useState<string>(
    activePack?.glyphs[0]?.id ?? ''
  );
  const [attachMode, setAttachMode] = useState<boolean>(false);

  const importRef = useRef<HTMLInputElement>(null);
  const audioSampleRef = useRef<HTMLInputElement>(null);
  const svgCanvasRef = useRef<SVGSVGElement>(null);
  const [drawingPoints, setDrawingPoints] = useState<Array<[number, number]>>([]);

  const activeGlyph =
    activePack?.glyphs.find((g) => g.id === selectedGlyphId) ?? activePack?.glyphs[0] ?? null;

  const updatePack = (packId: string, updater: (p: CustomNotationPack) => CustomNotationPack) => {
    const next = packs.map((p) =>
      p.id === packId
        ? { ...updater(p), diperbarui: new Date().toISOString() }
        : p
    );
    onSavePacks(next);
  };

  const updateGlyph = (patch: Partial<CustomGlyphDef>) => {
    if (!activePack || !activeGlyph) return;
    updatePack(activePack.id, (p) => ({
      ...p,
      glyphs: p.glyphs.map((g) => (g.id === activeGlyph.id ? { ...g, ...patch } : g)),
    }));
  };

  const handleAddPack = () => {
    const newGlyph: CustomGlyphDef = {
      id: genId('glyph'),
      kode: 'SIM1',
      nama: 'Simbol Baru',
      svgPath: SVG_SHAPE_TEMPLATES[0].path,
      anchor: 'notehead',
      strokeWidth: SVG_SHAPE_TEMPLATES[0].filled ? 0 : 70,
      audioAction: { type: 'none' },
    };
    const newPack: CustomNotationPack = {
      id: genId('npack'),
      versi: '1.0.0',
      nama: `Paket Simbol #${packs.length + 1}`,
      pembuat: 'Komposer',
      deskripsi: 'Simbol notasi daerah / eksperimental kustom',
      glyphs: [newGlyph],
      diperbarui: new Date().toISOString(),
    };
    const next = [newPack, ...packs];
    onSavePacks(next);
    setSelectedPackId(newPack.id);
    setSelectedGlyphId(newGlyph.id);
  };

  const handleAddGlyph = () => {
    if (!activePack) return;
    const newGlyph: CustomGlyphDef = {
      id: genId('glyph'),
      kode: `K${activePack.glyphs.length + 1}`,
      nama: `Simbol ${activePack.glyphs.length + 1}`,
      svgPath: SVG_SHAPE_TEMPLATES[1].path,
      anchor: 'top_center',
      strokeWidth: SVG_SHAPE_TEMPLATES[1].filled ? 0 : 70,
      audioAction: { type: 'none' },
    };
    updatePack(activePack.id, (p) => ({
      ...p,
      glyphs: [...p.glyphs, newGlyph],
    }));
    setSelectedGlyphId(newGlyph.id);
  };

  const handleDeleteGlyph = (glyphId: string) => {
    if (!activePack || activePack.glyphs.length <= 1) return;
    const remaining = activePack.glyphs.filter((g) => g.id !== glyphId);
    updatePack(activePack.id, (p) => ({ ...p, glyphs: remaining }));
    if (selectedGlyphId === glyphId && remaining[0]) {
      setSelectedGlyphId(remaining[0].id);
    }
  };

  const handleExportPack = () => {
    if (!activePack) return;
    exportNpackJson(activePack);
    onNotify('info', `Paket "${activePack.nama}" (.npack.json) berhasil diekspor.`);
  };

  const handleImportPack = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = parseNpackJson(raw);
      const exists = packs.some((p) => p.id === parsed.id);
      const next = exists
        ? packs.map((p) => (p.id === parsed.id ? parsed : p))
        : [parsed, ...packs];
      onSavePacks(next);
      setSelectedPackId(parsed.id);
      if (parsed.glyphs[0]) setSelectedGlyphId(parsed.glyphs[0].id);
      onNotify('info', `Paket "${parsed.nama}" (${parsed.glyphs.length} simbol) berhasil diimpor.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal membaca berkas .npack.json.');
    }
  };

  const handleUploadWav = async (file: File) => {
    if (file.size > 1_200_000) {
      onNotify('warning', 'Ukuran audio disarankan ≤ 1 MB agar partitur tetap ringan.');
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        updateGlyph({
          audioAction: { type: 'custom_wav', wavDataUrl: dataUrl, wavFileName: file.name },
        });
        onNotify('info', `Sampel audio "${file.name}" dipasang ke simbol.`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Gambar bebas di kanvas SVG 1000x1000
  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>): [number, number] => {
    const rect = svgCanvasRef.current?.getBoundingClientRect();
    if (!rect) return [500, 500];
    const x = Math.max(0, Math.min(1000, Math.round(((e.clientX - rect.left) / rect.width) * 1000)));
    const y = Math.max(0, Math.min(1000, Math.round(((e.clientY - rect.top) / rect.height) * 1000)));
    return [x, y];
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrawingPoints([getSvgCoords(e)]);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drawingPoints.length === 0) return;
    const pt = getSvgCoords(e);
    const last = drawingPoints[drawingPoints.length - 1];
    if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 14) {
      setDrawingPoints((prev) => [...prev, pt]);
    }
  };

  const handleCanvasPointerUp = () => {
    if (drawingPoints.length >= 2 && activeGlyph) {
      const strokeD =
        `M ${drawingPoints[0][0]} ${drawingPoints[0][1]} ` +
        drawingPoints
          .slice(1)
          .map(([x, y]) => `L ${x} ${y}`)
          .join(' ');
      const combined = activeGlyph.svgPath ? `${activeGlyph.svgPath} ${strokeD}` : strokeD;
      updateGlyph({
        svgPath: combined,
        strokeWidth: activeGlyph.strokeWidth && activeGlyph.strokeWidth > 0 ? activeGlyph.strokeWidth : 64,
      });
    }
    setDrawingPoints([]);
  };

  const draftStrokeD =
    drawingPoints.length >= 2
      ? `M ${drawingPoints[0][0]} ${drawingPoints[0][1]} ` +
        drawingPoints
          .slice(1)
          .map(([x, y]) => `L ${x} ${y}`)
          .join(' ')
      : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Notasi Kustom (.npack)"
      className="no-print fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl text-xs overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <div>
              <h2 className="font-display text-lg font-bold">
                Studio Notasi Kustom (.npack Vector Glyphs)
              </h2>
              <p className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                Rancang simbol vektor 1000×1000, titik jangkar penempatan, pintasan, dan aksi audio mikronada.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Impor .npack</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json,.npack.json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportPack(f);
                e.target.value = '';
              }}
            />
            {activePack && (
              <button
                type="button"
                onClick={handleExportPack}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor .npack</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup studio notasi kustom"
              className="p-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Kolom Kiri: Daftar Paket & Simbol */}
          <div className="lg:col-span-4 border-r border-[#E2E6EE] dark:border-[#1f355e] p-4 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wider text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                Paket Simbol (.npack)
              </span>
              <button
                type="button"
                onClick={handleAddPack}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
              >
                <Plus className="w-3 h-3" />
                <span>Paket Baru</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {packs.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPackId(p.id);
                    if (p.glyphs[0]) setSelectedGlyphId(p.glyphs[0].id);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                    activePack?.id === p.id
                      ? 'border-[#18181B] bg-[#18181B]/10 dark:border-[#d4af37]'
                      : 'border-[#E2E6EE] dark:border-[#1f355e] hover:bg-[#F5F7FA] dark:hover:bg-[#0f1c36]'
                  }`}
                >
                  <div className="font-semibold truncate">{p.nama}</div>
                  <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                    {p.glyphs.length} simbol · {p.pembuat || 'Anonim'}
                  </div>
                </button>
              ))}
            </div>

            {activePack && (
              <div className="pt-3 border-t border-[#E2E6EE] dark:border-[#1f355e] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase tracking-wider text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                    Daftar Simbol
                  </span>
                  <button
                    type="button"
                    onClick={handleAddGlyph}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Simbol</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {activePack.glyphs.map((g) => (
                    <div
                      key={g.id}
                      className={`rounded-lg border p-2 flex items-center justify-between gap-1 ${
                        activeGlyph?.id === g.id
                          ? 'border-[#18181B] bg-[#18181B]/10 dark:border-[#d4af37]'
                          : 'border-[#E2E6EE] dark:border-[#1f355e]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedGlyphId(g.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        <svg viewBox="0 0 1000 1000" className="w-5 h-5 shrink-0">
                          <path
                            d={g.svgPath}
                            fill={g.strokeWidth && g.strokeWidth > 0 ? 'none' : 'currentColor'}
                            stroke={g.strokeWidth && g.strokeWidth > 0 ? 'currentColor' : 'none'}
                            strokeWidth={g.strokeWidth ?? 0}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{g.nama}</div>
                          <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce] truncate">
                            {g.kode}
                          </div>
                        </div>
                      </button>
                      {activePack.glyphs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteGlyph(g.id)}
                          className="p-0.5 text-[#DC2626]"
                          title="Hapus simbol"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onEmbedPackInScore(activePack);
                    onNotify('info', `Paket "${activePack.nama}" disematkan di dalam partitur aktif.`);
                  }}
                  className="w-full py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-semibold"
                >
                  Sematkan Paket di Partitur Ini
                </button>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Editor Vektor 1000x1000 & Aksi Audio */}
          <div className="lg:col-span-8 p-5 overflow-y-auto space-y-4">
            {activePack && activeGlyph ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-medium">Nama Paket</span>
                    <input
                      type="text"
                      value={activePack.nama}
                      onChange={(e) =>
                        updatePack(activePack.id, (p) => ({ ...p, nama: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-medium">Nama Simbol</span>
                    <input
                      type="text"
                      value={activeGlyph.nama}
                      onChange={(e) => updateGlyph({ nama: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 block">
                      <span className="font-medium">Kode</span>
                      <input
                        type="text"
                        value={activeGlyph.kode}
                        onChange={(e) => updateGlyph({ kode: e.target.value.toUpperCase() })}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-medium">Pintasan</span>
                      <input
                        type="text"
                        value={activeGlyph.shortcutKey ?? ''}
                        placeholder="Alt+G"
                        onChange={(e) => updateGlyph({ shortcutKey: e.target.value || undefined })}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
                      />
                    </label>
                  </div>
                </div>

                {/* Kanvas Vektor + Pengaturan Bentuk */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-5 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold">Kanvas Gambar 1000×1000</span>
                      <button
                        type="button"
                        onClick={() => updateGlyph({ svgPath: '' })}
                        className="text-[#DC2626] hover:underline"
                      >
                        Bersihkan Path
                      </button>
                    </div>
                    <svg
                      ref={svgCanvasRef}
                      viewBox="0 0 1000 1000"
                      onPointerDown={handleCanvasPointerDown}
                      onPointerMove={handleCanvasPointerMove}
                      onPointerUp={handleCanvasPointerUp}
                      className="w-full aspect-square rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] cursor-crosshair touch-none"
                    >
                      {/* Kisi 4x4 + garis pusat */}
                      {[250, 500, 750].map((pos) => (
                        <g key={pos} opacity={pos === 500 ? 0.35 : 0.15}>
                          <line x1={pos} y1={0} x2={pos} y2={1000} stroke="currentColor" strokeWidth="3" />
                          <line x1={0} y1={pos} x2={1000} y2={pos} stroke="currentColor" strokeWidth="3" />
                        </g>
                      ))}
                      {activeGlyph.svgPath && (
                        <path
                          d={activeGlyph.svgPath}
                          fill={
                            activeGlyph.strokeWidth && activeGlyph.strokeWidth > 0
                              ? 'none'
                              : 'currentColor'
                          }
                          stroke={
                            activeGlyph.strokeWidth && activeGlyph.strokeWidth > 0
                              ? 'currentColor'
                              : 'none'
                          }
                          strokeWidth={activeGlyph.strokeWidth ?? 0}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {draftStrokeD && (
                        <path
                          d={draftStrokeD}
                          fill="none"
                          stroke="#18181B"
                          strokeWidth={55}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                    </svg>
                    <p className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                      Seret tetikus/pena di atas kotak untuk menggambar goresan baru atau pilih bentuk dasar di kanan.
                    </p>
                  </div>

                  <div className="md:col-span-7 space-y-3">
                    <div className="space-y-1">
                      <span className="font-medium block">Bentuk Dasar Siap Pakai</span>
                      <div className="flex flex-wrap gap-1.5">
                        {SVG_SHAPE_TEMPLATES.map((tpl) => {
                          const sw = tpl.filled ? 0 : 70;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() =>
                                updateGlyph({
                                  svgPath: tpl.path,
                                  strokeWidth: sw,
                                })
                              }
                              className="px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] inline-flex items-center gap-1"
                            >
                              <svg viewBox="0 0 1000 1000" className="w-3.5 h-3.5">
                                <path
                                  d={tpl.path}
                                  fill={tpl.filled ? 'currentColor' : 'none'}
                                  stroke={tpl.filled ? 'none' : 'currentColor'}
                                  strokeWidth={sw}
                                />
                              </svg>
                              <span>{tpl.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1 block">
                        <span className="font-medium">Titik Jangkar (Anchor)</span>
                        <select
                          value={activeGlyph.anchor}
                          onChange={(e) => {
                            if (!e.target.value) return;
                            updateGlyph({ anchor: e.target.value as CustomAnchorRole });
                          }}
                          className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                        >
                          <option value="">Tidak memilih</option>
                          {(Object.keys(CUSTOM_ANCHOR_LABELS) as CustomAnchorRole[]).map((role) => (
                            <option key={role} value={role}>
                              {CUSTOM_ANCHOR_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 block">
                        <span className="font-medium">
                          Ketebalan Garis ({activeGlyph.strokeWidth ? `${activeGlyph.strokeWidth}px` : 'Isi Padat'})
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={110}
                          step={5}
                          value={activeGlyph.strokeWidth ?? 0}
                          onChange={(e) => updateGlyph({ strokeWidth: Number(e.target.value) })}
                          className="w-full accent-[#18181B]"
                        />
                      </label>
                    </div>

                    <label className="space-y-1 block">
                      <span className="font-medium">SVG Path (`d`)</span>
                      <textarea
                        rows={2}
                        value={activeGlyph.svgPath}
                        onChange={(e) => updateGlyph({ svgPath: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular text-[11px]"
                      />
                    </label>

                    {/* Konfigurasi Aksi Audio */}
                    <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] p-3 space-y-2">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <Volume2 className="w-3.5 h-3.5 text-[#18181B] dark:text-[#d4af37]" />
                        <span>Perilaku Audio Simbol</span>
                      </div>
                      <select
                        value={activeGlyph.audioAction.type}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          const t = e.target.value as CustomAudioAction['type'];
                          if (t === 'none') updateGlyph({ audioAction: { type: 'none' } });
                          else if (t === 'cent_shift')
                            updateGlyph({ audioAction: { type: 'cent_shift', centShift: 50 } });
                          else if (t === 'gregel')
                            updateGlyph({
                              audioAction: {
                                type: 'gregel',
                                gregelRateHz: 6.2,
                                gregelDepthCents: 28,
                              },
                            });
                          else
                            updateGlyph({
                              audioAction: { type: 'custom_wav', wavDataUrl: '' },
                            });
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224]"
                      >
                        <option value="">Tidak memilih</option>
                        <option value="none">Visual Saja (Tanpa Modifikasi Audio)</option>
                        <option value="cent_shift">Geser Nada Mikro (Cent Shift)</option>
                        <option value="gregel">Modulasi Vibrato / Gregel (LFO)</option>
                        <option value="custom_wav">Putar Sampel Audio Khusus (.wav / .mp3)</option>
                      </select>

                      {activeGlyph.audioAction.type === 'cent_shift' && (
                        <label className="flex items-center justify-between gap-2">
                          <span>Pergeseran Cent (-200 s.d. +200):</span>
                          <input
                            type="number"
                            min={-200}
                            max={200}
                            value={activeGlyph.audioAction.centShift ?? 0}
                            onChange={(e) =>
                              updateGlyph({
                                audioAction: {
                                  type: 'cent_shift',
                                  centShift: Number(e.target.value) || 0,
                                },
                              })
                            }
                            className="w-24 px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] font-mono-tabular text-right"
                          />
                        </label>
                      )}

                      {activeGlyph.audioAction.type === 'gregel' && (
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1">
                            <span>Kecepatan LFO (Hz)</span>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              step={0.2}
                              value={activeGlyph.audioAction.gregelRateHz ?? 6.2}
                              onChange={(e) =>
                                updateGlyph({
                                  audioAction: {
                                    type: 'gregel',
                                    gregelRateHz: Number(e.target.value) || 6,
                                    gregelDepthCents:
                                      activeGlyph.audioAction.type === 'gregel'
                                        ? (activeGlyph.audioAction.gregelDepthCents ?? 25)
                                        : 25,
                                  },
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] font-mono-tabular"
                            />
                          </label>
                          <label className="space-y-1">
                            <span>Kedalaman (Cent)</span>
                            <input
                              type="number"
                              min={5}
                              max={100}
                              value={activeGlyph.audioAction.gregelDepthCents ?? 28}
                              onChange={(e) =>
                                updateGlyph({
                                  audioAction: {
                                    type: 'gregel',
                                    gregelRateHz:
                                      activeGlyph.audioAction.type === 'gregel'
                                        ? (activeGlyph.audioAction.gregelRateHz ?? 6)
                                        : 6,
                                    gregelDepthCents: Number(e.target.value) || 25,
                                  },
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] font-mono-tabular"
                            />
                          </label>
                        </div>
                      )}

                      {activeGlyph.audioAction.type === 'custom_wav' && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                            {activeGlyph.audioAction.wavDataUrl
                              ? (activeGlyph.audioAction.wavFileName || 'Sampel audio terpasang')
                              : 'Belum ada berkas audio'}
                          </span>
                          <button
                            type="button"
                            onClick={() => audioSampleRef.current?.click()}
                            className="px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] hover:border-[#18181B]"
                          >
                            Unggah Audio...
                          </button>
                          <input
                            ref={audioSampleRef}
                            type="file"
                            accept="audio/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadWav(f);
                              e.target.value = '';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tombol Sisipkan ke Sel Aktif */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E6EE] dark:border-[#1f355e]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={attachMode}
                      onChange={(e) => setAttachMode(e.target.checked)}
                    />
                    <span>Sematkan sebagai aksen di atas nada sel aktif (tidak menimpa angka)</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3.5 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onInsertGlyph(activeGlyph.id, attachMode);
                        onClose();
                      }}
                      className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
                    >
                      Sisipkan ke Sel Aktif
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-[#526075] dark:text-[#9eb0ce]">
                Pilih atau buat paket simbol terlebih dahulu.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
