import { LayerNumber, Score } from '../model/types';
import { tokenToAngkaText, tokenToKridhamardawaRaw } from '../notasi/conversion';
import { KRIDHAMARDAWA_CREDIT } from '../notasi/kridhamardawa';
import { triggerBlobDownload } from './downloadHelper';

export function generateKridhamardawaTxt(score: Score): string {
  const lines: string[] = [
    `Judul     : ${score.judul}`,
    `Pengarang : ${score.pengarang || '-'}`,
    `Laras     : ${score.laras.toUpperCase()} | Pathet: ${score.pathet} | Tempo: ${score.tempo} BPM`,
    `Sumber    : ${score.sumber || '-'}`,
    `Kredit    : ${KRIDHAMARDAWA_CREDIT}`,
    '='.repeat(72),
    '',
  ];

  score.bagian.forEach((bag) => {
    lines.push(`[${bag.label}]${bag.irama ? ` (Irama ${bag.irama})` : ''}`);
    bag.instrumen.forEach((ins) => {
      lines.push(`  ${ins.label}:`);
      const perBaris = Math.max(1, score.gatraPerBaris || 4);
      for (let i = 0; i < ins.gatra.length; i += perBaris) {
        const chunk = ins.gatra.slice(i, i + perBaris);
        const rowText = chunk
          .map((g) => {
            const cells = g.sel
              .map((c) => {
                const tok = c.lapisan?.[1 as LayerNumber];
                const raw = tokenToKridhamardawaRaw(tok);
                return raw || ' ';
              })
              .join('');
            return cells;
          })
          .join('  ');
        lines.push(`    ${rowText}`);
      }
      lines.push('');
    });
  });

  return lines.join('\n');
}

export function generateGenericUnicodeTxt(score: Score): string {
  const lines: string[] = [
    `${score.judul} (${score.laras} ${score.pathet}, 1=${score.nadaDasar}, ${score.tempo} BPM)`,
    KRIDHAMARDAWA_CREDIT,
    '-'.repeat(72),
    '',
  ];

  score.bagian.forEach((bag) => {
    lines.push(`[${bag.label}]`);
    bag.instrumen.forEach((ins) => {
      lines.push(`  ${ins.label}:`);
      const perBaris = Math.max(1, score.gatraPerBaris || 4);
      for (let i = 0; i < ins.gatra.length; i += perBaris) {
        const chunk = ins.gatra.slice(i, i + perBaris);
        const row = chunk
          .map((g) =>
            g.sel.map((c) => tokenToAngkaText(c.lapisan?.[1]) || '•').join(' ')
          )
          .join('  |  ');
        lines.push(`    ${row}`);
      }
      lines.push('');
    });
  });

  return lines.join('\n');
}

export function downloadTextFile(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, fileName);
}
