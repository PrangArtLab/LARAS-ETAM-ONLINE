export type Laras = 'slendro' | 'pelog';

export type SistemNada =
  | 'diatonis_umum'
  | 'diatonis_minor'
  | 'pentatonik_mayor'
  | 'pentatonik_minor'
  | 'slendro'
  | 'pelog'
  | 'kustom';

export type Pathet = '' | 'nem' | 'sanga' | 'manyura' | 'lima' | 'barang' | 'bem';

export type Irama = '' | 'I' | 'II' | 'III' | 'IV';

export type NotationMode = 'angka' | 'kepatihan' | 'ganda' | 'gabungan' | 'umum';

export type PaperSize = 'A4' | 'A5' | 'A3' | 'B5' | 'Letter' | 'Legal' | 'F4';

export type LayerNumber = 1 | 2 | 3 | 4;

export type AppPage = 'home' | 'editor' | 'account' | 'settings' | 'about' | 'fonttest';

export type TimeSignatureMode = 'terukur' | 'kombinasi' | 'bebas';

export interface TimeSignatureSpec {
  mode: TimeSignatureMode;
  pembilang: number;
  penyebut: 1 | 2 | 4 | 8 | 16;
  pengelompokanKetuk: number[];
  tampilkanSimbol: 'angka' | 'common_C' | 'cut_C' | 'tersembunyi';
}

export type CustomAnchorRole =
  | 'notehead'
  | 'top_left'
  | 'top_center'
  | 'top_right'
  | 'bottom_left'
  | 'bottom_center'
  | 'bottom_right'
  | 'overlay'
  | 'extender';

export type CustomAudioActionType = 'none' | 'cent_shift' | 'gregel' | 'custom_wav';

export interface CustomAudioAction {
  type: CustomAudioActionType;
  centShift?: number;
  gregelDepthCents?: number;
  gregelRateHz?: number;
  wavDataUrl?: string;
  wavFileName?: string;
}

export interface CustomGlyphDef {
  id: string;
  nama: string;
  kode: string;
  anchor: CustomAnchorRole;
  svgPath: string;
  strokeWidth?: number;
  fillRule?: 'nonzero' | 'evenodd';
  filled?: boolean;
  shortcutKey?: string;
  audioAction: CustomAudioAction;
}

export interface CustomNotationPack {
  id: string;
  nama: string;
  pembuat?: string;
  tradisi?: string;
  versi: string;
  deskripsi?: string;
  glyphs: CustomGlyphDef[];
  diperbarui: string;
}

export type InstrumentType =
  // Gamelan Jawa Lengkap
  | 'balungan'
  | 'saron_demung'
  | 'saron_peking'
  | 'slenthem'
  | 'bonangan'
  | 'bonang_panerus'
  | 'gendheran'
  | 'gender_panerus'
  | 'gambangan'
  | 'sitheran'
  | 'celempung'
  | 'rebaban'
  | 'suling_jawa'
  | 'sindhen'
  | 'gerong'
  | 'kethuk_kempyang'
  | 'kenong'
  | 'kempul_gong_jawa'
  | 'bendhe'
  | 'bedug'
  | 'angklung_jawa'
  | 'kendhang_batangan_ciblon'
  | 'kendhang_tong'
  | 'kendhang_ageng'
  | 'kendhang_ketipung'
  | 'keprak_kecrek'
  // Gamelan Bali Lengkap
  | 'ugal_bali'
  | 'pemade_polos'
  | 'pemade_sangsih'
  | 'kantilan_polos'
  | 'kantilan_sangsih'
  | 'jublag'
  | 'jegogan'
  | 'reyong'
  | 'trompong'
  | 'kendang_lanang_bali'
  | 'kendang_wadon_bali'
  | 'ceng_ceng_ricik'
  | 'ceng_ceng_kopyak'
  | 'kajar_kempli'
  | 'gong_kempur_bali'
  | 'suling_bali'
  | 'rebab_bali'
  // Gamelan Sunda Lengkap
  | 'bonang_sunda'
  | 'cempres_sunda'
  | 'saron_sunda'
  | 'jengglong'
  | 'gambang_sunda'
  | 'kacapi_indung'
  | 'kacapi_rincik'
  | 'suling_sunda'
  | 'tarawangsa'
  | 'rebab_sunda'
  | 'juru_kawih'
  | 'kendang_sunda'
  | 'goong_sunda'
  // Gamelan Betawi Lengkap
  | 'gambang_betawi'
  | 'kromong_betawi'
  | 'tehyan'
  | 'kongahyan'
  | 'sukong'
  | 'bangsing_betawi'
  | 'terompet_betawi'
  | 'kecrek_ningnong_betawi'
  | 'kendang_gong_betawi'
  // Tradisi Kutai & Kalimantan Timur
  | 'gaus_kutai'
  | 'ketipung_kutai'
  | 'babon_kutai'
  | 'piul'
  | 'sampeq'
  | 'kelentangan'
  | 'gimar'
  // Instrumen Umum / Konvensional
  | 'piano'
  | 'gitar'
  | 'bass'
  | 'suling'
  | 'biola_umum'
  | 'vokal'
  | 'kendhangan';

export type DeskTexture = 'klasik' | 'kertas' | 'kayu' | 'gelap';

export interface KempyungPair {
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  oktaf: -2 | -1 | 0 | 1 | 2;
}

export type DynamicMarking =
  | 'ppp'
  | 'pp'
  | 'p'
  | 'mp'
  | 'mf'
  | 'f'
  | 'ff'
  | 'fff'
  | 'cresc'
  | 'decresc';

export type ExpressionMarking =
  | 'staccato'
  | 'staccatissimo'
  | 'tenuto'
  | 'legato'
  | 'accent'
  | 'marcato'
  | 'pizzicato'
  | 'tremolo'
  | 'trill'
  | 'muted_pitet'
  | 'sforzando'
  | 'fermata'
  | 'arpeggio';

export interface StackedChordTone {
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  oktaf: -2 | -1 | 0 | 1 | 2;
  kromatik?: 'naik' | 'turun' | 'pugar';
}

export interface Token {
  tipe: 'nada' | 'sela' | 'perpanjangan' | 'penanda' | 'kendhang' | 'lirik' | 'teks' | 'kustom';
  derajat?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  oktaf?: -2 | -1 | 0 | 1 | 2;
  oktafAlt7?: boolean;
  kromatik?: 'naik' | 'turun' | 'pugar';
  titik?: 0 | 1 | 2;
  dinamik?: DynamicMarking;
  ekspresi?: ExpressionMarking;
  legato?: boolean;
  glissando?: boolean;
  trillSemitones?: 1 | 2;
  tie?: boolean;
  nadaTumpuk?: StackedChordTone[];
  isStandaloneDot?: boolean;
  simbolAkor?: string;
  tuplet?: 3 | 5 | 6;
  customGlyph?: {
    packId: string;
    glyphId: string;
  };
  kempyungPasangan?: KempyungPair;
  mod?: string[];
  plesedan?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | '';
  kolotomikPosisi?: 'atas' | 'bawah' | 'lane';
  offsetX?: number;
  offsetY?: number;
  kode?: string;
  teks?: string;
  catatan?: string;
  ditandaiMerah?: boolean;
}

export interface TextStyleConfig {
  tebal?: boolean;
  miring?: boolean;
  ukuran?: number;
  rata?: 'left' | 'center' | 'right';
}

export interface Cell {
  id: string;
  posisi: number;
  lapisan: Partial<Record<LayerNumber, Token | null>>;
  lirik?: string;
  simbolAkor?: string;
  jariRebab?: '' | 'a' | 'b' | 'c' | 'd';
  teksStaf?: string;
  teksSistem?: string;
  gayaTeks?: TextStyleConfig;
}

export interface Gatra {
  id: string;
  nomor: number;
  sel: Cell[];
  selKiri?: Cell[];
  biramaOverride?: TimeSignatureSpec;
  garisBirama?: 'tunggal' | 'ganda' | 'ulang_buka' | 'ulang_tutup';
  istirahatPenuh?: boolean;
  tempoOverride?: number;
  tempoIstilahOverride?: string;
  larasOverride?: Laras;
  pathetOverride?: Pathet;
  sistemNadaOverride?: SistemNada;
  namaTabuhan?: string;
  komentar?: string;
  systemBreak?: boolean;
  pageBreak?: boolean;
}

export interface TrackMidiConfig {
  gmProgram: number;
  midiChannel?: number;
  isPercussion: boolean;
  timbreFamily: string;
  octaveTranspose: number;
}

export interface InstrumentTrack {
  id: string;
  jenis: InstrumentType;
  catalogInstrumentId?: string;
  label: string;
  notasiTampil?: 'angka' | 'kepatihan' | 'ganda';
  lapisanAktif: LayerNumber;
  midiConfig?: TrackMidiConfig;
  gatra: Gatra[];
}

export interface ScoreSection {
  id: string;
  label: string;
  notasi?: 'kepatihan' | 'angka' | 'ganda';
  irama?: Irama;
  laras?: Laras;
  larasCampuran?: Laras[];
  sistemNada?: SistemNada;
  pathet?: Pathet;
  pathetCampuran?: Pathet[];
  tempo?: number;
  tempoIstilah?: string;
  biramaOverride?: TimeSignatureSpec;
  instrumen: InstrumentTrack[];
}

export interface BentukGendhing {
  nama?: string;
  gatraPerKenong: number;
  gatraPerKempul: number;
  gatraPerKethuk: number;
}

export interface EngravingRules {
  jarakMinSimbolPx: number;
  hindariTabrakanLirik: boolean;
  kolotomikDalamKotak: boolean;
  tampilkanNomorGatra: boolean;
  resetNomorGatraPerBagian: boolean;
  jarakAntarBarisPx: number;
  jarakAntarSistemPx: number;
  lineHeightMode: 'otomatis' | '0.7' | '0.8' | '1.0';
  cetakHitamPutih: boolean;
  gayaStafPreset: string;
  fontJudul: 'serif' | 'sans';
  tampilkanHeaderPathet?: boolean;
  tampilkanKreditFont?: boolean;
  tampilkanTandaBirama?: boolean;
  tampilkanTempoPadaSheet?: boolean;
}

export interface Score {
  id: string;
  versi: number;
  judul: string;
  subjudul?: string;
  pengarang?: string;
  penulisLirik?: string;
  arranger?: string;
  hakCipta?: string;
  sumber?: string;
  notasi: NotationMode;
  inputAktif?: 'angka' | 'kepatihan';
  laras: Laras;
  larasCampuran?: Laras[];
  sistemNada?: SistemNada;
  pathet: Pathet;
  pathetCampuran?: Pathet[];
  irama: Irama;
  nadaDasar: string;
  tandaKunci?: {
    jumlah: number;
    jenis: 'natural' | 'kres' | 'mol';
  };
  tandaKunciKepatihan?: string;
  modeTonic?: 'mayor' | 'minor';
  tempo: number;
  tempoIstilah?: string;
  birama: string;
  biramaSpec?: TimeSignatureSpec;
  gatraPerBaris: number;
  kertas: PaperSize;
  orientasi?: 'portrait' | 'landscape';
  marginMm?: number;
  tampilkanGarisMargin?: boolean;
  tampilkanHeaderCetak?: boolean;
  tampilkanNomorHalaman?: boolean;
  bentukGendhing: BentukGendhing;
  aturanUkiran?: EngravingRules;
  bagian: ScoreSection[];
  embeddedCustomPacks?: CustomNotationPack[];
  dibuat: string;
  diperbarui: string;
}

export interface CellAddress {
  bagianIdx: number;
  instrumenIdx: number;
  gatraIdx: number;
  selIdx: number;
  barisTangan?: 'kanan' | 'kiri';
}

export interface ValidationIssue {
  id: string;
  tingkat: 'galat' | 'peringatan';
  kode: string;
  pesan: string;
  lokasi: CellAddress;
}

export interface EditorShortcutMap {
  save: string;
  print: string;
  findReplace: string;
  gotoGatra: string;
  focusMode: string;
  playPause: string;
  stop: string;
}

export interface PlaybackDictionary {
  andheganPauseSec: number;
  iramaMultipliers: Record<string, number>;
  lambatFactor: number;
  cepatFactor: number;
}

export interface EditorPreferences {
  tema: 'light' | 'dark';
  saatMulai: 'beranda' | 'partiturTerakhir' | 'partiturKosong';
  notasiDefault: NotationMode;
  larasDefault: Laras;
  pathetDefault: Pathet;
  tempoDefault: number;
  kertasDefault: PaperSize;
  zoomDefault: number;
  layoutKeyboard: 'US';
  kualitasAudio: 'rendah' | 'standar' | 'tinggi';
  modeInputDurasi: 'durasiSebelumNada' | 'nadaSebelumDurasi';
  aktifkanSs01: boolean;
  pengingatLarasBaris: boolean;
  istirahatPanjangOtomatis: boolean;
  tampilkanStatusBar: boolean;
  tampilkanPenandaTersembunyi?: boolean;
  deskTexture?: DeskTexture;
  posisiGarisDurasi?: 'bawah' | 'atas';
  gayaOktaf?: 'titik' | 'garis';
  ukuranHurufNotasi?: 'kecil' | 'sedang' | 'besar';
  pintasan: EditorShortcutMap;
  kamusPemutaran: PlaybackDictionary;
}

export interface TuningMap {
  slendro: Record<1 | 2 | 3 | 5 | 6, number>;
  pelog: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, number>;
  kustom?: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, number>;
}

export interface PerangkatProfile {
  id: string;
  nama: string;
  keterangan?: string;
  tuning: TuningMap;
  diperbarui: string;
}

export interface MixerChannelState {
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  reverbSend: number;
  soundProfile: string;
}

export type MixerStateMap = Partial<Record<InstrumentType, MixerChannelState>> &
  Record<string, MixerChannelState>;

export interface MotifItem {
  id: string;
  nama: string;
  laras: Laras;
  gatra: Gatra;
  dibuatPada: string;
}

export interface ScoreVersionSnapshot {
  id: string;
  scoreId: string;
  nama: string;
  dibuatPada: string;
  score: Score;
}
