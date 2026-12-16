import { getPaperPixels } from '../model/paper';
import { Gatra, Score, Token } from '../model/types';
import { tokenToKridhamardawaRaw } from '../notasi/conversion';
import { KRIDHAMARDAWA_CREDIT } from '../notasi/kridhamardawa';
import { formatKeySignatureLabel, formatTempoDisplay } from '../notasi/teoriAngka';
import { canvasToPngBlob, triggerBlobDownload, triggerDataUrlDownload } from './downloadHelper';

interface PngRow {
  kind: 'section' | 'inst' | 'row-kepatihan' | 'row-angka';
  text?: string;
  chunk?: Gatra[];
}

export function downloadScorePngPages(score: Score): number {
  const px = getPaperPixels(score.kertas, score.orientasi, 150);
  const width = px.widthPx;
  const height = px.heightPx;
  const margin = Math.max(40, Math.round((score.marginMm ?? 15) * (150 / 25.4)));
  const perBaris = Math.max(1, score.gatraPerBaris || 4);

  const lines: PngRow[] = [];
  score.bagian.forEach((bag) => {
    lines.push({
      kind: 'section',
      text: `${bag.label}${bag.irama ? `  (Irama ${bag.irama})` : ''}`,
    });
    bag.instrumen.forEach((ins) => {
      const effectiveMode = ins.notasiTampil ?? score.notasi;
      lines.push({ kind: 'inst', text: ins.label });
      for (let i = 0; i < ins.gatra.length; i += perBaris) {
        const chunk = ins.gatra.slice(i, i + perBaris);
        if (effectiveMode === 'angka') {
          lines.push({ kind: 'row-angka', chunk });
        } else {
          const rowStr = chunk
            .map((g) =>
              g.sel
                .map((c) => {
                  const tok = c.lapisan?.[1];
                  return tokenToKridhamardawaRaw(tok) || '.';
                })
                .join(' ')
            )
            .join('   |   ');
          lines.push({ kind: 'row-kepatihan', text: rowStr });
        }
      }
    });
  });

  const rowsPerPage = 16;
  const totalPages = Math.max(1, Math.ceil(lines.length / rowsPerPage));
  const slug =
    (score.judul || 'partitur').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partitur';

  const drawAngkaToken = (
    ctx: CanvasRenderingContext2D,
    tok: Token | null | undefined,
    cx: number,
    cy: number
  ) => {
    const label = !tok
      ? '0'
      : tok.tipe === 'sela'
      ? '0'
      : tok.tipe === 'perpanjangan'
      ? '-'
      : tok.tipe === 'nada'
      ? String(tok.derajat ?? 1)
      : tokenToKridhamardawaRaw(tok) || '.';

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);

    if (!tok || tok.tipe !== 'nada') return;

    const oct = tok.oktaf ?? 0;
    if (oct > 0) {
      for (let o = 0; o < oct; o += 1) {
        ctx.beginPath();
        ctx.arc(cx, cy - 19 - o * 7, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (oct < 0) {
      for (let o = 0; o < Math.abs(oct); o += 1) {
        ctx.beginPath();
        ctx.arc(cx, cy + 19 + o * 7, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (tok.kromatik === 'naik') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 10);
      ctx.lineTo(cx + 8, cy - 10);
      ctx.stroke();
    } else if (tok.kromatik === 'turun') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 10);
      ctx.lineTo(cx + 8, cy + 10);
      ctx.stroke();
    } else if (tok.kromatik === 'pugar') {
      ctx.font = '13px sans-serif';
      ctx.fillText('♮', cx + 11, cy - 8);
    }

    if (tok.titik) {
      ctx.beginPath();
      ctx.arc(cx + 12, cy + 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (tok.titik === 2) {
        ctx.beginPath();
        ctx.arc(cx + 18, cy + 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const mods = tok.mod ?? [];
    const beamCount = mods.includes('L') || mods.includes('U2') ? 3 : mods.includes('K') ? 2 : mods.includes('J') ? 1 : 0;
    if (beamCount > 0) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      for (let b = 0; b < beamCount; b += 1) {
        const by = cy - 26 - b * 4;
        ctx.beginPath();
        ctx.moveTo(cx - 12, by);
        ctx.lineTo(cx + 12, by);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  };

  for (let p = 0; p < totalPages; p += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0F172A';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    let y = margin;
    if (p === 0) {
      ctx.font = 'bold 36px Georgia, serif';
      ctx.fillText(score.judul || 'Partitur Tanpa Judul', margin, y);
      y += 48;

      ctx.font = '18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#526075';
      const sub =
        score.notasi === 'angka'
          ? `${score.pengarang ? `${score.pengarang} • ` : ''}${formatKeySignatureLabel(score)} • Birama ${score.birama} • ${formatTempoDisplay(score.tempo, score.tempoIstilah)}`
          : `${score.pengarang ? `${score.pengarang} • ` : ''}Laras ${score.laras} Pathet ${score.pathet} • 1=${score.nadaDasar} • ${score.tempo} BPM`;
      ctx.fillText(sub, margin, y);
      y += 38;

      ctx.strokeStyle = '#E2E6EE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(width - margin, y);
      ctx.stroke();
      y += 28;
    }

    const pageSlice = lines.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    for (const line of pageSlice) {
      if (line.kind === 'section' && line.text) {
        y += 10;
        ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#18181B';
        ctx.fillText(line.text, margin, y);
        y += 34;
      } else if (line.kind === 'inst' && line.text) {
        ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#526075';
        ctx.fillText(line.text, margin, y);
        y += 28;
      } else if (line.kind === 'row-angka' && line.chunk) {
        const usableWidth = width - margin * 2;
        const barWidth = usableWidth / line.chunk.length;
        line.chunk.forEach((g, gi) => {
          const barLeft = margin + gi * barWidth;
          // Akor di atas birama
          const barChord = g.sel.find((c) => c.simbolAkor?.trim())?.simbolAkor;
          if (barChord) {
            ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = '#B45309';
            ctx.fillText(barChord, barLeft + 8, y - 4);
          }

          if (g.istirahatPenuh) {
            ctx.font = 'bold 24px Georgia, serif';
            ctx.fillStyle = '#0F172A';
            ctx.textAlign = 'center';
            ctx.fillText(')0(', barLeft + barWidth / 2, y + 20);
            ctx.textAlign = 'left';
          } else {
            const cellCount = Math.max(1, g.sel.length);
            const cellStep = (barWidth - 18) / cellCount;
            g.sel.forEach((c, ci) => {
              const cx = barLeft + 12 + ci * cellStep + cellStep / 2;
              drawAngkaToken(ctx, c.lapisan?.[1], cx, y + 32);
              if (c.lirik?.trim()) {
                ctx.font = '14px Georgia, serif';
                ctx.fillStyle = '#334155';
                ctx.textAlign = 'center';
                ctx.fillText(c.lirik.trim(), cx, y + 62);
                ctx.textAlign = 'left';
              }
            });
          }

          // Garis birama pemisah
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1.6;
          const rightX = barLeft + barWidth;
          ctx.beginPath();
          ctx.moveTo(rightX, y + 10);
          ctx.lineTo(rightX, y + 60);
          ctx.stroke();
        });
        y += 96;
      } else if (line.text) {
        ctx.font = '28px Kridhamardawa, "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(line.text, margin + 12, y);
        y += 46;
      }
    }

    // Footer wajib
    ctx.strokeStyle = '#E2E6EE';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margin, height - margin - 26);
    ctx.lineTo(width - margin, height - margin - 26);
    ctx.stroke();

    ctx.font = '13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#526075';
    ctx.fillText(KRIDHAMARDAWA_CREDIT.slice(0, 125), margin, height - margin - 16);
    ctx.fillText(`Halaman ${p + 1} / ${totalPages}`, width - margin - 120, height - margin - 16);

    const fileName = `${slug}-hal-${p + 1}.png`;
    const pageIndex = p;
    void canvasToPngBlob(canvas).then((blob) => {
      const delayMs = pageIndex * 160;
      window.setTimeout(() => {
        if (blob) {
          triggerBlobDownload(blob, fileName);
        } else {
          triggerDataUrlDownload(canvas.toDataURL('image/png'), fileName);
        }
      }, delayMs);
    });
  }

  return totalPages;
}
