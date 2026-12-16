export const KRIDHAMARDAWA_CREDIT =
  'Simbol notasi kepatihan dalam aplikasi ini menggunakan font Kridhamardawa versi 1.0, © 2020 KHP Kridhamardawa Karaton Ngayogyakarta Hadiningrat. Tata letak tombol dan nama simbol mengacu pada Petunjuk Teknis Font Kridhamardawa.';

export type KridhamardawaCategory =
  | 'nada_rendah'
  | 'nada_tengah'
  | 'nada_tinggi'
  | 'plesedan'
  | 'kolotomik'
  | 'kendhang'
  | 'vokal_harga'
  | 'rebab'
  | 'lain_lain';

export interface KridhamardawaSymbol {
  id: string;
  category: KridhamardawaCategory;
  char: string;
  codepoints: string[];
  label: string;
}

export const KRIDHAMARDAWA_CATEGORY_LABELS: Record<KridhamardawaCategory, string> = {
  nada_rendah: 'Nada Rendah (Agĕng)',
  nada_tengah: 'Nada Tengah (Sedheng)',
  nada_tinggi: 'Nada Tinggi (Alit)',
  plesedan: 'Plèsèdan',
  kolotomik: 'Kolotomik',
  kendhang: 'Kendhang (28 Pukulan)',
  vokal_harga: 'Vokal & Harga',
  rebab: 'Rebab',
  lain_lain: 'Penanda & Lain-lain',
};

export const KRIDHAMARDAWA_SYMBOLS: readonly KridhamardawaSymbol[] = [
  {
    id: 'nada_oktaf_rendah_1',
    category: 'nada_rendah',
    char: 'q',
    codepoints: ['U+0071'],
    label: 'Nada oktaf rendah 1',
  },
  {
    id: 'nada_oktaf_rendah_2',
    category: 'nada_rendah',
    char: 'w',
    codepoints: ['U+0077'],
    label: 'Nada oktaf rendah 2',
  },
  {
    id: 'nada_oktaf_rendah_3',
    category: 'nada_rendah',
    char: 'e',
    codepoints: ['U+0065'],
    label: 'Nada oktaf rendah 3',
  },
  {
    id: 'nada_oktaf_rendah_4',
    category: 'nada_rendah',
    char: 'r',
    codepoints: ['U+0072'],
    label: 'Nada oktaf rendah 4',
  },
  {
    id: 'nada_oktaf_rendah_5',
    category: 'nada_rendah',
    char: 't',
    codepoints: ['U+0074'],
    label: 'Nada oktaf rendah 5',
  },
  {
    id: 'nada_oktaf_rendah_6',
    category: 'nada_rendah',
    char: 'y',
    codepoints: ['U+0079'],
    label: 'Nada oktaf rendah 6',
  },
  {
    id: 'nada_oktaf_rendah_7',
    category: 'nada_rendah',
    char: 'u',
    codepoints: ['U+0075'],
    label: 'Nada oktaf rendah 7',
  },
  {
    id: 'nada_oktaf_rendah_7_alternatif',
    category: 'nada_rendah',
    char: '8',
    codepoints: ['U+0038'],
    label: 'Nada oktaf rendah 7 alternatif',
  },
  {
    id: 'nada_oktaf_tengah_1',
    category: 'nada_tengah',
    char: '1',
    codepoints: ['U+0031'],
    label: 'Nada oktaf tengah 1',
  },
  {
    id: 'nada_oktaf_tengah_2',
    category: 'nada_tengah',
    char: '2',
    codepoints: ['U+0032'],
    label: 'Nada oktaf tengah 2',
  },
  {
    id: 'nada_oktaf_tengah_3',
    category: 'nada_tengah',
    char: '3',
    codepoints: ['U+0033'],
    label: 'Nada oktaf tengah 3',
  },
  {
    id: 'nada_oktaf_tengah_4',
    category: 'nada_tengah',
    char: '4',
    codepoints: ['U+0034'],
    label: 'Nada oktaf tengah 4',
  },
  {
    id: 'nada_oktaf_tengah_5',
    category: 'nada_tengah',
    char: '5',
    codepoints: ['U+0035'],
    label: 'Nada oktaf tengah 5',
  },
  {
    id: 'nada_oktaf_tengah_6',
    category: 'nada_tengah',
    char: '6',
    codepoints: ['U+0036'],
    label: 'Nada oktaf tengah 6',
  },
  {
    id: 'nada_oktaf_tengah_7',
    category: 'nada_tengah',
    char: '7',
    codepoints: ['U+0037'],
    label: 'Nada oktaf tengah 7',
  },
  {
    id: 'nada_oktaf_tinggi_1',
    category: 'nada_tinggi',
    char: '!',
    codepoints: ['U+0021'],
    label: 'Nada oktaf tinggi 1',
  },
  {
    id: 'nada_oktaf_tinggi_2',
    category: 'nada_tinggi',
    char: '@',
    codepoints: ['U+0040'],
    label: 'Nada oktaf tinggi 2',
  },
  {
    id: 'nada_oktaf_tinggi_3',
    category: 'nada_tinggi',
    char: '#',
    codepoints: ['U+0023'],
    label: 'Nada oktaf tinggi 3',
  },
  {
    id: 'nada_oktaf_tinggi_4',
    category: 'nada_tinggi',
    char: '$',
    codepoints: ['U+0024'],
    label: 'Nada oktaf tinggi 4',
  },
  {
    id: 'nada_oktaf_tinggi_5',
    category: 'nada_tinggi',
    char: '%',
    codepoints: ['U+0025'],
    label: 'Nada oktaf tinggi 5',
  },
  {
    id: 'nada_oktaf_tinggi_6',
    category: 'nada_tinggi',
    char: '^',
    codepoints: ['U+005E'],
    label: 'Nada oktaf tinggi 6',
  },
  {
    id: 'nada_oktaf_tinggi_7',
    category: 'nada_tinggi',
    char: '&',
    codepoints: ['U+0026'],
    label: 'Nada oktaf tinggi 7',
  },
  {
    id: 'plesedan_1',
    category: 'plesedan',
    char: 'Q',
    codepoints: ['U+0051'],
    label: 'Plèsèdan 1',
  },
  {
    id: 'plesedan_2',
    category: 'plesedan',
    char: 'W',
    codepoints: ['U+0057'],
    label: 'Plèsèdan 2',
  },
  {
    id: 'plesedan_3',
    category: 'plesedan',
    char: 'E',
    codepoints: ['U+0045'],
    label: 'Plèsèdan 3',
  },
  {
    id: 'plesedan_4',
    category: 'plesedan',
    char: 'R',
    codepoints: ['U+0052'],
    label: 'Plèsèdan 4',
  },
  {
    id: 'plesedan_5',
    category: 'plesedan',
    char: 'T',
    codepoints: ['U+0054'],
    label: 'Plèsèdan 5',
  },
  {
    id: 'plesedan_6',
    category: 'plesedan',
    char: 'Y',
    codepoints: ['U+0059'],
    label: 'Plèsèdan 6',
  },
  {
    id: 'plesedan_7',
    category: 'plesedan',
    char: 'U',
    codepoints: ['U+0055'],
    label: 'Plèsèdan 7',
  },
  {
    id: 'kenong',
    category: 'kolotomik',
    char: 'n',
    codepoints: ['U+006E'],
    label: 'Kĕnòng',
  },
  {
    id: 'kempul',
    category: 'kolotomik',
    char: 'p',
    codepoints: ['U+0070'],
    label: 'Kĕmpùl',
  },
  {
    id: 'kempul_kenong',
    category: 'kolotomik',
    char: 'np',
    codepoints: ['U+006E', 'U+0070'],
    label: 'Kempul Kenong (urutan dua karakter)',
  },
  {
    id: 'kethuk',
    category: 'kolotomik',
    char: '=',
    codepoints: ['U+003D'],
    label: 'Kĕthùk',
  },
  {
    id: 'kempyang',
    category: 'kolotomik',
    char: '-',
    codepoints: ['U+002D'],
    label: 'Kĕmpyang',
  },
  {
    id: 'gong_hageng',
    category: 'kolotomik',
    char: 'g',
    codepoints: ['U+0067'],
    label: 'Gòng Hagĕng',
  },
  {
    id: 'gong_suwukan_1',
    category: 'kolotomik',
    char: ')',
    codepoints: ['U+0029'],
    label: 'Gòng Suwukan (1)',
  },
  {
    id: 'gong_suwukan_2',
    category: 'kolotomik',
    char: '(',
    codepoints: ['U+0028'],
    label: 'Gòng Suwukan (2)',
  },
  {
    id: 'gong_suwukan_3',
    category: 'kolotomik',
    char: 'G',
    codepoints: ['U+0047'],
    label: 'Gòng Suwukan (3)',
  },
  {
    id: 'kenong_japan',
    category: 'kolotomik',
    char: '+',
    codepoints: ['U+002B'],
    label: 'Kĕnòng Japan',
  },
  // 28 Simbol Pukulan Kendhang
  {
    id: 'kendhang_dlang_blang',
    category: 'kendhang',
    char: "'",
    codepoints: ['U+0027'],
    label: 'Dlang / Blang',
  },
  {
    id: 'kendhang_plak',
    category: 'kendhang',
    char: '"',
    codepoints: ['U+0022'],
    label: 'Plak',
  },
  {
    id: 'kendhang_lang',
    category: 'kendhang',
    char: ';',
    codepoints: ['U+003B'],
    label: 'Lang',
  },
  {
    id: 'kendhang_tlong_trong',
    category: 'kendhang',
    char: ':',
    codepoints: ['U+003A'],
    label: 'Tlòng / Tròng',
  },
  {
    id: 'kendhang_tlok',
    category: 'kendhang',
    char: 'b',
    codepoints: ['U+0062'],
    label: 'Tlòk',
  },
  {
    id: 'kendhang_dhen',
    category: 'kendhang',
    char: 'B',
    codepoints: ['U+0042'],
    label: 'Dhĕn',
  },
  {
    id: 'kendhang_dhah',
    category: 'kendhang',
    char: 'C',
    codepoints: ['U+0043'],
    label: 'Dhah (Agĕng)',
  },
  {
    id: 'kendhang_ndang',
    category: 'kendhang',
    char: 'D',
    codepoints: ['U+0044'],
    label: 'Ndang',
  },
  {
    id: 'kendhang_hen',
    category: 'kendhang',
    char: 'H',
    codepoints: ['U+0048'],
    label: 'Hĕn',
  },
  {
    id: 'kendhang_tak',
    category: 'kendhang',
    char: 'I',
    codepoints: ['U+0049'],
    label: 'Tak',
  },
  {
    id: 'kendhang_tlung_trung',
    category: 'kendhang',
    char: 'J',
    codepoints: ['U+004A'],
    label: 'Tlung / Trung',
  },
  {
    id: 'kendhang_ket',
    category: 'kendhang',
    char: 'K',
    codepoints: ['U+004B'],
    label: 'Kĕt',
  },
  {
    id: 'kendhang_lung',
    category: 'kendhang',
    char: 'L',
    codepoints: ['U+004C'],
    label: 'Lung',
  },
  {
    id: 'kendhang_ndout_ndot',
    category: 'kendhang',
    char: 'm',
    codepoints: ['U+006D'],
    label: 'Ndòut / Ndòt',
  },
  {
    id: 'kendhang_kret',
    category: 'kendhang',
    char: 'M',
    codepoints: ['U+004D'],
    label: 'Krĕt',
  },
  {
    id: 'kendhang_dlong',
    category: 'kendhang',
    char: 'N',
    codepoints: ['U+004E'],
    label: 'Dlòng',
  },
  {
    id: 'kendhang_tong',
    category: 'kendhang',
    char: 'O',
    codepoints: ['U+004F'],
    label: 'Tòng',
  },
  {
    id: 'kendhang_thung',
    category: 'kendhang',
    char: 'P',
    codepoints: ['U+0050'],
    label: 'Thung',
  },
  {
    id: 'kendhang_sut',
    category: 'kendhang',
    char: 'S',
    codepoints: ['U+0053'],
    label: 'Sut',
  },
  {
    id: 'kendhang_trang_tlang',
    category: 'kendhang',
    char: 'A',
    codepoints: ['U+0041'],
    label: 'Trang / Tlang',
  },
  {
    id: 'kendhang_dhet',
    category: 'kendhang',
    char: 'v',
    codepoints: ['U+0076'],
    label: 'Dhĕt',
  },
  {
    id: 'kendhang_dlok_ndlok',
    category: 'kendhang',
    char: 'V',
    codepoints: ['U+0056'],
    label: 'Dlòng / Ndlòk',
  },
  {
    id: 'kendhang_dhang_dhah',
    category: 'kendhang',
    char: 'X',
    codepoints: ['U+0058'],
    label: 'Dhang / Dhah (Kalìh)',
  },
  {
    id: 'kendhang_tok',
    category: 'kendhang',
    char: 'Z',
    codepoints: ['U+005A'],
    label: 'Tòk',
  },
  {
    id: 'kendhang_hut',
    category: 'kendhang',
    char: '*',
    codepoints: ['U+002A'],
    label: 'Hut',
  },
  {
    id: 'kendhang_ndong',
    category: 'kendhang',
    char: '_',
    codepoints: ['U+005F'],
    label: 'Ndòng',
  },
  {
    id: 'kendhang_ndak_ndag',
    category: 'kendhang',
    char: '{',
    codepoints: ['U+007B'],
    label: 'Ndak / Ndag',
  },
  {
    id: 'kendhang_teg',
    category: 'kendhang',
    char: '}',
    codepoints: ['U+007D'],
    label: 'Tĕg',
  },
  // Vokal & Harga
  {
    id: 'harga_1_2',
    category: 'vokal_harga',
    char: 'j',
    codepoints: ['U+006A'],
    label: 'Harga ½ Ketukan',
  },
  {
    id: 'harga_1_4',
    category: 'vokal_harga',
    char: 'k',
    codepoints: ['U+006B'],
    label: 'Harga ¼ Ketukan',
  },
  {
    id: 'harga_1_8',
    category: 'vokal_harga',
    char: 'l',
    codepoints: ['U+006C'],
    label: 'Harga ⅛ Ketukan',
  },
  {
    id: 'lengkung_buka',
    category: 'vokal_harga',
    char: 'z',
    codepoints: ['U+007A'],
    label: 'Lengkung buka (Vokal)',
  },
  {
    id: 'lengkung_tutup',
    category: 'vokal_harga',
    char: 'c',
    codepoints: ['U+0063'],
    label: 'Lengkung tutup (Vokal)',
  },
  {
    id: 'garis_bawah_vokal',
    category: 'vokal_harga',
    char: 'x',
    codepoints: ['U+0078'],
    label: 'Garis bawah vokal',
  },
  {
    id: 'gregel',
    category: 'vokal_harga',
    char: '`',
    codepoints: ['U+0060'],
    label: 'Grĕgĕl',
  },
  {
    id: 'jeda_vokal',
    category: 'vokal_harga',
    char: ',',
    codepoints: ['U+002C'],
    label: 'Jeda vokal / Napas',
  },
  // Rebab
  {
    id: 'kosok_maju',
    category: 'rebab',
    char: '?',
    codepoints: ['U+003F'],
    label: 'Kòsòk maju',
  },
  {
    id: 'kosok_mundur',
    category: 'rebab',
    char: '|',
    codepoints: ['U+007C'],
    label: 'Kòsòk mundùr',
  },
  // Lain-lain / Penanda
  {
    id: 'suwuk',
    category: 'lain_lain',
    char: 'f',
    codepoints: ['U+0066'],
    label: 'Suwùk (Penutup)',
  },
  {
    id: 'wiwitan',
    category: 'lain_lain',
    char: 's',
    codepoints: ['U+0073'],
    label: 'Wiwitan (Awal)',
  },
  {
    id: 'andhegan',
    category: 'lain_lain',
    char: 'a',
    codepoints: ['U+0061'],
    label: 'Andhĕgan (Jeda)',
  },
  {
    id: 'kembali_ke_tanda',
    category: 'lain_lain',
    char: 'o',
    codepoints: ['U+006F'],
    label: 'Kembali ke tanda',
  },
  {
    id: 'diperlambat',
    category: 'lain_lain',
    char: 'd',
    codepoints: ['U+0064'],
    label: 'Diperlambat',
  },
  {
    id: 'dipercepat',
    category: 'lain_lain',
    char: 'h',
    codepoints: ['U+0068'],
    label: 'Dipercepat',
  },
  {
    id: 'garis_pemisah',
    category: 'lain_lain',
    char: 'i',
    codepoints: ['U+0069'],
    label: 'Garis pemisah',
  },
  {
    id: 'menuju_ke',
    category: 'lain_lain',
    char: '<',
    codepoints: ['U+003C'],
    label: 'Menuju ke (⇒)',
  },
  {
    id: 'alternatif',
    category: 'lain_lain',
    char: '>',
    codepoints: ['U+003E'],
    label: 'Alternatif (⇘)',
  },
  {
    id: 'ulang_buka',
    category: 'lain_lain',
    char: '[',
    codepoints: ['U+005B'],
    label: 'Ulang buka ([)',
  },
  {
    id: 'ulang_tutup',
    category: 'lain_lain',
    char: ']',
    codepoints: ['U+005D'],
    label: 'Ulang tutup (])',
  },
  {
    id: 'geter_nitir',
    category: 'lain_lain',
    char: '~',
    codepoints: ['U+007E'],
    label: 'Gĕtĕr / Nitìr',
  },
] as const;

export function getKridhamardawaSymbolsByCategory(
  category: KridhamardawaCategory
): KridhamardawaSymbol[] {
  return KRIDHAMARDAWA_SYMBOLS.filter((s) => s.category === category);
}

export function findKridhamardawaSymbol(idOrChar: string): KridhamardawaSymbol | undefined {
  return KRIDHAMARDAWA_SYMBOLS.find((s) => s.id === idOrChar || s.char === idOrChar);
}

export interface SymbolDescriptor {
  kode: string;
  karakterFont: string;
  label: string;
  tombol: string;
  posisi?: string;
  keterangan?: string;
}

export const KOLOTOMIK_SYMBOLS: SymbolDescriptor[] = [
  { kode: 'N', karakterFont: 'n', label: 'Kĕnòng', tombol: 'N', posisi: 'atas nada' },
  { kode: 'P', karakterFont: 'p', label: 'Kĕmpùl', tombol: 'P', posisi: 'atas nada' },
  { kode: '=', karakterFont: '=', label: 'Kĕthùk', tombol: '=', posisi: 'atas nada' },
  { kode: '-', karakterFont: '-', label: 'Kĕmpyang', tombol: '-', posisi: 'atas nada' },
  { kode: 'G', karakterFont: 'g', label: 'Gòng Hagĕng', tombol: 'G', posisi: 'mengitari nada' },
  { kode: 'S0', karakterFont: ')', label: 'Gòng Suwukan (1)', tombol: 'Shift+0', posisi: 'sisi kanan nada' },
  { kode: 'S9', karakterFont: '(', label: 'Gòng Suwukan (2)', tombol: 'Shift+9', posisi: 'mengitari nada' },
  { kode: 'SG', karakterFont: 'G', label: 'Gòng Suwukan (3)', tombol: 'Shift+G', posisi: 'dua lengkung' },
  { kode: 'SJ', karakterFont: '+', label: 'Kĕnòng Japan', tombol: 'Shift+=', posisi: 'atas nada' },
];

export const HARGA_SYMBOLS: SymbolDescriptor[] = [
  { kode: 'J', karakterFont: 'j', label: '½ Ketukan', tombol: 'J', keterangan: 'Ligature tanda harga ½' },
  { kode: 'K', karakterFont: 'k', label: '¼ Ketukan', tombol: 'K', keterangan: 'Ligature tanda harga ¼' },
  { kode: 'L', karakterFont: 'l', label: '⅛ Ketukan', tombol: 'L', keterangan: 'Ligature tanda harga ⅛' },
  { kode: 'U2', karakterFont: 'l', label: '1/16 Ketukan (Angka)', tombol: 'Alt+_', keterangan: 'Garis bawah ganda not angka' },
];

export const VOKAL_SYMBOLS: SymbolDescriptor[] = [
  { kode: 'Z', karakterFont: 'z', label: 'Lengkung buka', tombol: 'Z', posisi: 'bawah nada' },
  { kode: 'C', karakterFont: 'c', label: 'Lengkung tutup', tombol: 'C', posisi: 'bawah nada' },
  { kode: 'X', karakterFont: 'x', label: 'Garis bawah vokal', tombol: 'X', posisi: 'bawah nada' },
  { kode: '`', karakterFont: '`', label: 'Grĕgĕl', tombol: '`', posisi: 'bawah nada' },
  { kode: ',', karakterFont: ',', label: 'Jeda vokal', tombol: ',', posisi: 'bawah nada' },
];

export const REBAB_SYMBOLS: SymbolDescriptor[] = [
  { kode: 'KM', karakterFont: '?', label: 'Kòsòk maju', tombol: 'Shift+/', posisi: 'atas nada' },
  { kode: 'KD', karakterFont: '|', label: 'Kòsòk mundùr', tombol: 'Shift+\\', posisi: 'atas nada' },
];

export const PENANDA_SYMBOLS: SymbolDescriptor[] = [
  { kode: 'F', karakterFont: 'f', label: 'Suwùk', tombol: 'F', keterangan: 'Penutupan (swk)' },
  { kode: 'S', karakterFont: 's', label: 'Wiwitan', tombol: 'S', keterangan: 'Penanda awal' },
  { kode: 'A', karakterFont: 'a', label: 'Andhĕgan', tombol: 'A', keterangan: 'Jeda / andhĕgan' },
  { kode: 'O', karakterFont: 'o', label: 'Kembali ke tanda', tombol: 'O', keterangan: 'Lompat balik' },
  { kode: 'D', karakterFont: 'd', label: 'Diperlambat', tombol: 'D', keterangan: 'Tempo bertahap turun' },
  { kode: 'H', karakterFont: 'h', label: 'Dipercepat', tombol: 'H', keterangan: 'Tempo bertahap naik' },
  { kode: 'I', karakterFont: 'i', label: 'Garis pemisah', tombol: 'I', keterangan: 'Pemisah notasi' },
  { kode: 'MENUJU', karakterFont: '<', label: 'Menuju ke (⇒)', tombol: 'Shift+,' },
  { kode: 'ALT', karakterFont: '>', label: 'Alternatif (⇘)', tombol: 'Shift+.' },
  { kode: 'ULANG-BUKA', karakterFont: '[', label: 'Ulang buka ([)', tombol: '[' },
  { kode: 'ULANG-TUTUP', karakterFont: ']', label: 'Ulang tutup (])', tombol: ']' },
  { kode: 'GETER', karakterFont: '~', label: 'Gĕtĕr / Nitìr', tombol: 'Shift+`' },
];

// 28 pukulan kendhang dari Petunjuk Teknis Font Kridhamardawa hlm. 12–13
export const KENDHANG_STROKES: SymbolDescriptor[] = [
  { kode: 'dlang', karakterFont: '\'', label: 'Dlang / Blang', tombol: '\'' },
  { kode: 'dhen', karakterFont: 'B', label: 'Dhĕn', tombol: 'Shift+B' },
  { kode: 'dhah', karakterFont: 'C', label: 'Dhah (Agĕng)', tombol: 'Shift+C' },
  { kode: 'dhang', karakterFont: 'X', label: 'Dhang / Dhah (Kalìh)', tombol: 'Shift+X' },
  { kode: 'dhet', karakterFont: 'v', label: 'Dhĕt', tombol: 'V' },
  { kode: 'dlong', karakterFont: 'N', label: 'Dlòng', tombol: 'Shift+N' },
  { kode: 'ket', karakterFont: 'K', label: 'Kĕt', tombol: 'Shift+K' },
  { kode: 'kret', karakterFont: 'M', label: 'Krĕt', tombol: 'Shift+M' },
  { kode: 'lang', karakterFont: ';', label: 'Lang', tombol: ';' },
  { kode: 'lung', karakterFont: 'L', label: 'Lung', tombol: 'Shift+L' },
  { kode: 'tak', karakterFont: 'I', label: 'Tak', tombol: 'Shift+I' },
  { kode: 'tong', karakterFont: 'O', label: 'Tòng', tombol: 'Shift+O' },
  { kode: 'tok', karakterFont: 'Z', label: 'Tòk', tombol: 'Shift+Z' },
  { kode: 'teg', karakterFont: '}', label: 'Tĕg', tombol: 'Shift+]' },
  { kode: 'thung', karakterFont: 'P', label: 'Thung', tombol: 'Shift+P' },
  { kode: 'tlung', karakterFont: 'J', label: 'Tlung / Trung', tombol: 'Shift+J' },
  { kode: 'trang', karakterFont: 'A', label: 'Trang / Tlang', tombol: 'Shift+A' },
  { kode: 'tlong', karakterFont: ':', label: 'Tlòng / Tròng', tombol: 'Shift+;' },
  { kode: 'tlok', karakterFont: 'b', label: 'Tlòk', tombol: 'B' },
  { kode: 'sut', karakterFont: 'S', label: 'Sut', tombol: 'Shift+S' },
  { kode: 'hut', karakterFont: '*', label: 'Hut', tombol: 'Shift+8' },
  { kode: 'hen', karakterFont: 'H', label: 'Hĕn', tombol: 'Shift+H' },
  { kode: 'ndak', karakterFont: '{', label: 'Ndak / Ndag', tombol: 'Shift+[' },
  { kode: 'ndong', karakterFont: '_', label: 'Ndòng', tombol: 'Shift+-' },
  { kode: 'ndang', karakterFont: 'D', label: 'Ndang', tombol: 'Shift+D' },
  { kode: 'ndout', karakterFont: 'm', label: 'Ndòut / Ndòt', tombol: 'M' },
  { kode: 'dlok', karakterFont: 'V', label: 'Dlòk / Ndlòk', tombol: 'Shift+V' },
  { kode: 'plak', karakterFont: '"', label: 'Plak', tombol: 'Shift+\'' },
];

export const ALL_SYMBOLS_LOOKUP: SymbolDescriptor[] = [
  ...KOLOTOMIK_SYMBOLS,
  ...HARGA_SYMBOLS,
  ...VOKAL_SYMBOLS,
  ...REBAB_SYMBOLS,
  ...PENANDA_SYMBOLS,
  ...KENDHANG_STROKES,
];

const MOD_TO_FONT_CHAR: Record<string, string> = {
  N: 'n',
  P: 'p',
  G: 'g',
  '=': '=',
  '-': '-',
  S0: ')',
  S9: '(',
  SG: 'G',
  SJ: '+',
  J: 'j',
  K: 'k',
  L: 'l',
  U2: 'l',
  Z: 'z',
  C: 'c',
  X: 'x',
  '`': '`',
  ',': ',',
  F: 'f',
  S: 's',
  A: 'a',
  O: 'o',
  D: 'd',
  H: 'h',
  I: 'i',
  MENUJU: '<',
  ALT: '>',
  'ULANG-BUKA': '[',
  'ULANG-TUTUP': ']',
  GETER: '~',
  KM: '?',
  KD: '|',
};

export const PLESEDAN_FONT_CHARS: Record<number, string> = {
  1: 'Q',
  2: 'W',
  3: 'E',
  4: 'R',
  5: 'T',
  6: 'Y',
  7: 'U',
};

export function getPlesedanFontChar(degree: number | '' | undefined): string {
  if (!degree) return '';
  return PLESEDAN_FONT_CHARS[degree] ?? '';
}

export function mapModToKridhamardawaChar(modCode: string): string {
  return MOD_TO_FONT_CHAR[modCode] ?? modCode;
}

export function getKendhangFontChar(kode: string): string {
  const found = KENDHANG_STROKES.find((s) => s.kode === kode);
  return found ? found.karakterFont : kode;
}
