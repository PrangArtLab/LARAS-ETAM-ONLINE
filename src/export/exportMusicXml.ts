import {
  Gatra,
  Score,
  TuningMap,
} from '../model/types';
import { getEffectiveSistemNada } from '../model/migration';
import { resolveEffectiveSectionTimeSignature, resolveSectionNotation } from '../model/notationContext';
import { calculateTokenBeats } from '../notasi/teoriAngka';
import { DEFAULT_TUNING, getNoteFrequency } from '../notasi/tuning';
import { triggerBlobDownload } from './downloadHelper';

const DIVISIONS = 480;

const STEP_MAP: Array<{ step: string; baseAlter: number }> = [
  { step: 'C', baseAlter: 0 },
  { step: 'C', baseAlter: 1 },
  { step: 'D', baseAlter: 0 },
  { step: 'D', baseAlter: 1 },
  { step: 'E', baseAlter: 0 },
  { step: 'F', baseAlter: 0 },
  { step: 'F', baseAlter: 1 },
  { step: 'G', baseAlter: 0 },
  { step: 'G', baseAlter: 1 },
  { step: 'A', baseAlter: 0 },
  { step: 'A', baseAlter: 1 },
  { step: 'B', baseAlter: 0 },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function freqToMusicXmlPitch(freqHz: number): { step: string; alter: number; octave: number } {
  const safeFreq = Math.max(20, freqHz);
  const midiFloat = 69 + 12 * Math.log2(safeFreq / 440);
  const nearestMidi = Math.round(midiFloat);
  const microCentsOffset = midiFloat - nearestMidi; // dalam semitone (-0.5 .. +0.5)
  const octave = Math.floor(nearestMidi / 12) - 1;
  const pitchClass = ((nearestMidi % 12) + 12) % 12;
  const mapped = STEP_MAP[pitchClass] ?? { step: 'C', baseAlter: 0 };
  const totalAlter = Number((mapped.baseAlter + microCentsOffset).toFixed(2));
  return { step: mapped.step, alter: totalAlter, octave };
}

function beatsToXmlType(beats: number): { type: string; dots: number } {
  if (beats >= 3.5) return { type: 'whole', dots: 0 };
  if (beats >= 2.75) return { type: 'half', dots: 1 };
  if (beats >= 1.75) return { type: 'half', dots: 0 };
  if (beats >= 1.35) return { type: 'quarter', dots: 1 };
  if (beats >= 0.85) return { type: 'quarter', dots: 0 };
  if (beats >= 0.65) return { type: 'eighth', dots: 1 };
  if (beats >= 0.4) return { type: 'eighth', dots: 0 };
  if (beats >= 0.2) return { type: '16th', dots: 0 };
  return { type: '32nd', dots: 0 };
}

export function generateMusicXml(score: Score, tuning: TuningMap = DEFAULT_TUNING): string {
  const firstBag = score.bagian[0];
  const tracks = firstBag?.instrumen ?? [];
  const lines: string[] = [];

  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">'
  );
  lines.push('<score-partwise version="4.0">');
  lines.push('  <work>');
  lines.push(`    <work-title>${escapeXml(score.judul || 'Partitur Tanpa Judul')}</work-title>`);
  lines.push('  </work>');
  lines.push('  <identification>');
  if (score.pengarang) {
    lines.push(`    <creator type="composer">${escapeXml(score.pengarang)}</creator>`);
  }
  if (score.penulisLirik) {
    lines.push(`    <creator type="lyricist">${escapeXml(score.penulisLirik)}</creator>`);
  }
  if (score.hakCipta) {
    lines.push(`    <rights>${escapeXml(score.hakCipta)}</rights>`);
  }
  lines.push('    <encoding>');
  lines.push('      <software>Laras Etam Studio</software>');
  lines.push('    </encoding>');
  lines.push('  </identification>');

  lines.push('  <part-list>');
  tracks.forEach((tr, idx) => {
    const pid = `P${idx + 1}`;
    lines.push(`    <score-part id="${pid}">`);
    lines.push(`      <part-name>${escapeXml(tr.label || tr.jenis)}</part-name>`);
    lines.push('    </score-part>');
  });
  lines.push('  </part-list>');

  tracks.forEach((_tr, trackIdx) => {
    const pid = `P${trackIdx + 1}`;
    lines.push(`  <part id="${pid}">`);

    let measureNumber = 1;
    let prevSigKey = '';
    let prevTempo = score.tempo || 60;
    let prevLaras = score.laras;
    let prevPathet = score.pathet;
    let activeTieOpen = false;

    score.bagian.forEach((bag, bi) => {
      const trackInSec = bag.instrumen[trackIdx] ?? bag.instrumen[0];
      if (!trackInSec) return;

      const secNotasi = resolveSectionNotation(score, bag);
      const isAngkaSec = secNotasi === 'angka';
      let currentLaras = bag.laras ?? score.laras;
      let currentSistem = getEffectiveSistemNada(score, bi);
      let currentPathet = bag.pathet ?? score.pathet;
      let currentTempo = bag.tempo ?? score.tempo ?? 60;

      trackInSec.gatra.forEach((gtr: Gatra) => {
        if (gtr.tempoOverride && gtr.tempoOverride >= 10) {
          currentTempo = gtr.tempoOverride;
        }
        if (gtr.larasOverride) {
          currentLaras = gtr.larasOverride;
          if (!gtr.sistemNadaOverride) {
            currentSistem = gtr.larasOverride === 'slendro' ? 'slendro' : 'pelog';
          }
        }
        if (gtr.sistemNadaOverride) {
          currentSistem = gtr.sistemNadaOverride;
        }
        if (gtr.pathetOverride !== undefined && !isAngkaSec) {
          currentPathet = gtr.pathetOverride;
        }

        const effSpec = resolveEffectiveSectionTimeSignature(score, bag, gtr);
        const sigKey = `${effSpec.pembilang}/${effSpec.penyebut}`;

        lines.push(`    <measure number="${measureNumber}">`);

        if (measureNumber === 1 || sigKey !== prevSigKey) {
          prevSigKey = sigKey;
          lines.push('      <attributes>');
          if (measureNumber === 1) {
            lines.push(`        <divisions>${DIVISIONS}</divisions>`);
            lines.push('        <key>');
            lines.push('          <fifths>0</fifths>');
            lines.push('        </key>');
          }
          lines.push('        <time>');
          lines.push(`          <beats>${effSpec.pembilang}</beats>`);
          lines.push(`          <beat-type>${effSpec.penyebut}</beat-type>`);
          lines.push('        </time>');
          if (measureNumber === 1) {
            lines.push('        <clef>');
            lines.push('          <sign>G</sign>');
            lines.push('          <line>2</line>');
            lines.push('        </clef>');
          }
          lines.push('      </attributes>');
        }

        if (measureNumber === 1 || currentTempo !== prevTempo) {
          prevTempo = currentTempo;
          lines.push('      <direction placement="above">');
          lines.push('        <direction-type>');
          lines.push('          <metronome>');
          lines.push('            <beat-unit>quarter</beat-unit>');
          lines.push(`            <per-minute>${Math.round(currentTempo)}</per-minute>`);
          lines.push('          </metronome>');
          lines.push('        </direction-type>');
          lines.push(`        <sound tempo="${Math.round(currentTempo)}"/>`);
          lines.push('      </direction>');
        }

        if (
          !isAngkaSec &&
          (measureNumber === 1 || currentLaras !== prevLaras || currentPathet !== prevPathet)
        ) {
          prevLaras = currentLaras;
          prevPathet = currentPathet;
          const label = [
            currentLaras === 'slendro' ? 'Sléndro' : 'Pélog',
            currentPathet ? `Pathet ${currentPathet}` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          if (label) {
            lines.push('      <direction placement="above">');
            lines.push('        <direction-type>');
            lines.push(`          <words>${escapeXml(label)}</words>`);
            lines.push('        </direction-type>');
            lines.push('      </direction>');
          }
        }

        if (gtr.istirahatPenuh) {
          const barBeats = effSpec.pembilang * (4 / effSpec.penyebut);
          const xmlDur = Math.max(1, Math.round(barBeats * DIVISIONS));
          lines.push('      <note>');
          lines.push('        <rest measure="yes"/>');
          lines.push(`        <duration>${xmlDur}</duration>`);
          lines.push('        <type>whole</type>');
          lines.push('      </note>');
        } else {
          gtr.sel.forEach((cell) => {
            const tok = cell.lapisan?.[1];
            if (tok?.dinamik) {
              lines.push('      <direction placement="below">');
              lines.push('        <direction-type>');
              if (tok.dinamik === 'cresc' || tok.dinamik === 'decresc') {
                const wedgeType = tok.dinamik === 'cresc' ? 'crescendo' : 'diminuendo';
                lines.push(`          <wedge type="${wedgeType}"/>`);
              } else {
                lines.push('          <dynamics>');
                lines.push(`            <${tok.dinamik}/>`);
                lines.push('          </dynamics>');
              }
              lines.push('        </direction-type>');
              lines.push('      </direction>');
            }

            const rawBeats = tok ? calculateTokenBeats(tok) : 1;
            const denomScale = effSpec.penyebut === 8 ? 0.5 : effSpec.penyebut === 2 ? 2 : 1;
            const beats = Math.max(0.125, rawBeats * denomScale);
            const xmlDur = Math.max(1, Math.round(beats * DIVISIONS));
            const { type, dots } = beatsToXmlType(beats);

            if (!tok || tok.tipe === 'sela') {
              activeTieOpen = false;
              lines.push('      <note>');
              lines.push('        <rest/>');
              lines.push(`        <duration>${xmlDur}</duration>`);
              lines.push(`        <type>${type}</type>`);
              if (dots > 0) lines.push('        <dot/>');
              lines.push('      </note>');
              return;
            }

            if (tok.tipe === 'nada' && tok.derajat) {
              const freq = getNoteFrequency(
                tok.derajat,
                tok.oktaf ?? 0,
                currentLaras,
                currentPathet,
                score.nadaDasar,
                tuning,
                {
                  sistemNada: currentSistem,
                  kromatik: tok.kromatik,
                }
              );
              const pitch = freqToMusicXmlPitch(freq);
              const stopTie = activeTieOpen;
              const startTie = Boolean(tok.tie);
              activeTieOpen = startTie;

              lines.push('      <note>');
              lines.push('        <pitch>');
              lines.push(`          <step>${pitch.step}</step>`);
              if (Math.abs(pitch.alter) > 0.001) {
                lines.push(`          <alter>${pitch.alter}</alter>`);
              }
              lines.push(`          <octave>${pitch.octave}</octave>`);
              lines.push('        </pitch>');
              lines.push(`        <duration>${xmlDur}</duration>`);
              if (stopTie) lines.push('        <tie type="stop"/>');
              if (startTie) lines.push('        <tie type="start"/>');
              lines.push(`        <type>${type}</type>`);
              if (dots > 0) lines.push('        <dot/>');

              const hasNotations =
                stopTie ||
                startTie ||
                tok.ekspresi === 'staccato' ||
                tok.ekspresi === 'staccatissimo' ||
                tok.ekspresi === 'accent' ||
                tok.ekspresi === 'tenuto' ||
                tok.ekspresi === 'fermata';
              if (hasNotations) {
                lines.push('        <notations>');
                if (stopTie) lines.push('          <tied type="stop"/>');
                if (startTie) lines.push('          <tied type="start"/>');
                if (tok.ekspresi === 'fermata') lines.push('          <fermata type="upright"/>');
                if (
                  tok.ekspresi === 'staccato' ||
                  tok.ekspresi === 'staccatissimo' ||
                  tok.ekspresi === 'accent' ||
                  tok.ekspresi === 'tenuto'
                ) {
                  lines.push('          <articulations>');
                  if (tok.ekspresi === 'staccato') lines.push('            <staccato/>');
                  if (tok.ekspresi === 'staccatissimo') lines.push('            <staccatissimo/>');
                  if (tok.ekspresi === 'accent') lines.push('            <accent/>');
                  if (tok.ekspresi === 'tenuto') lines.push('            <tenuto/>');
                  lines.push('          </articulations>');
                }
                lines.push('        </notations>');
              }

              if (cell.lirik) {
                lines.push('        <lyric number="1">');
                lines.push('          <syllabic>single</syllabic>');
                lines.push(`          <text>${escapeXml(cell.lirik)}</text>`);
                lines.push('        </lyric>');
              }
              lines.push('      </note>');
              return;
            }

            // Fallback untuk perpanjangan / penanda / kendhang sebagai unpitched/rest note
            lines.push('      <note>');
            lines.push('        <rest/>');
            lines.push(`        <duration>${xmlDur}</duration>`);
            lines.push(`        <type>${type}</type>`);
            lines.push('      </note>');
          });
        }

        if (gtr.garisBirama === 'ganda' || gtr.garisBirama === 'ulang_tutup') {
          lines.push('      <barline location="right">');
          lines.push(`        <bar-style>${gtr.garisBirama === 'ganda' ? 'light-light' : 'light-heavy'}</bar-style>`);
          if (gtr.garisBirama === 'ulang_tutup') {
            lines.push('        <repeat direction="backward"/>');
          }
          lines.push('      </barline>');
        }

        lines.push('    </measure>');
        measureNumber += 1;
      });
    });

    lines.push('  </part>');
  });

  lines.push('</score-partwise>');
  return lines.join('\n');
}

export function downloadScoreMusicXml(score: Score, tuning: TuningMap = DEFAULT_TUNING): void {
  const xml = generateMusicXml(score, tuning);
  const slug =
    (score.judul || 'partitur').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partitur';
  const blob = new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml;charset=utf-8' });
  triggerBlobDownload(blob, `${slug}.musicxml`);
}
