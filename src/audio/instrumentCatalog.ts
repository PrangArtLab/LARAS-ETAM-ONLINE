import type { InstrumentType } from '../model/types';

export type TimbreProfile =
  | 'piano_grand'
  | 'piano_electric'
  | 'harpsichord'
  | 'organ_pipe'
  | 'bowed_string'
  | 'bowed_folk' // Piul, Rebab, Erhu, Nyckelharpa
  | 'plucked_guitar'
  | 'plucked_lute' // Sampeq, Gambus, Oud, Sitar, Pipa, Guzheng, Kora
  | 'woodwind_flute' // Flute, Suling, Shakuhachi, Bansuri, Ney
  | 'woodwind_reed' // Oboe, Clarinet, Sax, Duduk, Zurna, Slompret
  | 'mouth_organ' // Kedire, Shō, Accordion, Harmonium
  | 'brass_horn'
  | 'gamelan_bronze' // Saron, Demung, Slenthem, Bonang, Gender, Kelentangan
  | 'gamelan_gong' // Gong Ageng, Kempul, Kenong, Kethuk, Genikng
  | 'wood_percussion' // Gambang, Jatung Utang, Marimba, Balafon, Angklung
  | 'membrane_drum' // Kendang, Gimar, Babon, Gendang Kutai, Rebana, Tar, Bedug, Taiko
  | 'metal_percussion' // Cymbals, Triangle, Kecer, Keprak, Kepyak
  | 'jews_harp' // Uding
  | 'vocal_choir'
  | 'synth_lead';

export type CatalogSection =
  | 'A. Orchestral & Western'
  | 'B. Gamelan Jawa'
  | 'C. Musik Tradisional Kaltim'
  | 'D. World & Ethnic';

export interface CatalogInstrument {
  id: string;
  name: string;
  section: CatalogSection;
  category: string;
  timbreProfile: TimbreProfile;
  transposeSemitones?: number;
  defaultDetuneCents?: number;
  sampleFolder?: string;
  sampleMap?: Record<string, string>;
}

const SALAMANDER_MAP: Record<string, string> = {
  A0: 'A0.mp3',
  C1: 'C1.mp3',
  'D#1': 'Ds1.mp3',
  'F#1': 'Fs1.mp3',
  A1: 'A1.mp3',
  C2: 'C2.mp3',
  'D#2': 'Ds2.mp3',
  'F#2': 'Fs2.mp3',
  A2: 'A2.mp3',
  C3: 'C3.mp3',
  'D#3': 'Ds3.mp3',
  'F#3': 'Fs3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
  C5: 'C5.mp3',
  'D#5': 'Ds5.mp3',
  'F#5': 'Fs5.mp3',
  A5: 'A5.mp3',
  C6: 'C6.mp3',
  'D#6': 'Ds6.mp3',
  'F#6': 'Fs6.mp3',
  A6: 'A6.mp3',
  C7: 'C7.mp3',
  'D#7': 'Ds7.mp3',
  'F#7': 'Fs7.mp3',
  A7: 'A7.mp3',
  C8: 'C8.mp3',
};

const item = (
  id: string,
  name: string,
  section: CatalogInstrument['section'],
  category: string,
  timbreProfile: TimbreProfile,
  extra?: Partial<CatalogInstrument>
): CatalogInstrument => ({
  id,
  name,
  section,
  category,
  timbreProfile,
  ...extra,
});

export const FULL_INSTRUMENT_CATALOG: CatalogInstrument[] = [
  // =========================================================================
  // A. ORCHESTRAL & WESTERN INSTRUMENTS
  // =========================================================================
  // 1. Strings – Instrumen Gesek
  item('violin', 'Violin', 'A. Orchestral & Western', '1. Strings', 'bowed_string'),
  item('violin_1', 'Violin I', 'A. Orchestral & Western', '1. Strings', 'bowed_string'),
  item('violin_2', 'Violin II', 'A. Orchestral & Western', '1. Strings', 'bowed_string'),
  item('viola', 'Viola', 'A. Orchestral & Western', '1. Strings', 'bowed_string'),
  item('cello', 'Violoncello (Cello)', 'A. Orchestral & Western', '1. Strings', 'bowed_string'),
  item('double_bass', 'Double Bass (Contrabass)', 'A. Orchestral & Western', '1. Strings', 'bowed_string', { transposeSemitones: -12 }),
  item('harp', 'Harp', 'A. Orchestral & Western', '1. Strings', 'plucked_lute'),
  item('viola_da_gamba', 'Viola da Gamba', 'A. Orchestral & Western', '1. Strings', 'bowed_folk'),
  item('baroque_violin', 'Baroque Violin', 'A. Orchestral & Western', '1. Strings', 'bowed_string', { defaultDetuneCents: -30 }),
  item('baroque_cello', 'Baroque Cello', 'A. Orchestral & Western', '1. Strings', 'bowed_string', { defaultDetuneCents: -30 }),
  item('viola_damore', "Viola d'Amore", 'A. Orchestral & Western', '1. Strings', 'bowed_folk'),
  item('lirone', 'Lirone', 'A. Orchestral & Western', '1. Strings', 'bowed_folk'),
  item('nyckelharpa', 'Nyckelharpa', 'A. Orchestral & Western', '1. Strings', 'bowed_folk'),

  // 2. Plucked Strings – Instrumen Petik
  item('classical_guitar', 'Classical Guitar', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_guitar', { transposeSemitones: -12 }),
  item('acoustic_guitar', 'Acoustic Guitar', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_guitar', { transposeSemitones: -12 }),
  item('electric_guitar', 'Electric Guitar', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_guitar', { transposeSemitones: -12 }),
  item('electric_bass', 'Electric Bass', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_guitar', { transposeSemitones: -12 }),
  item('double_bass_pizz', 'Double Bass (Pizzicato)', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_guitar', { transposeSemitones: -12 }),
  item('banjo', 'Banjo', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('mandolin', 'Mandolin', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('ukulele', 'Ukulele', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_guitar'),
  item('lute', 'Lute', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('theorbo', 'Theorbo', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('oud_west', 'Oud', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('qanun_west', 'Qanun', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('sitar_west', 'Sitar', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('tanpura_west', 'Tanpura', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('koto_west', 'Koto', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('shamisen_west', 'Shamisen', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('pipa_west', 'Pipa', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),
  item('guzheng_west', 'Guzheng', 'A. Orchestral & Western', '2. Plucked Strings', 'plucked_lute'),

  // 3. Woodwinds – Instrumen Tiup Kayu
  item('piccolo', 'Piccolo', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute', { transposeSemitones: 12 }),
  item('flute', 'Flute', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('alto_flute', 'Alto Flute', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute', { transposeSemitones: -5 }),
  item('bass_flute', 'Bass Flute', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute', { transposeSemitones: -12 }),
  item('recorder_soprano', 'Recorder Soprano', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute', { transposeSemitones: 12 }),
  item('recorder_alto', 'Recorder Alto', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('recorder_tenor', 'Recorder Tenor', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('recorder_bass', 'Recorder Bass', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('oboe', 'Oboe', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed'),
  item('english_horn', 'English Horn', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -7 }),
  item('oboe_damore', "Oboe d'Amore", 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -3 }),
  item('clarinet_eb', 'Clarinet in E♭', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: 3 }),
  item('clarinet_bb', 'Clarinet in B♭', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -2 }),
  item('clarinet_a', 'Clarinet in A', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -3 }),
  item('bass_clarinet', 'Bass Clarinet', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -14 }),
  item('basset_horn', 'Basset Horn', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -7 }),
  item('contrabass_clarinet', 'Contrabass Clarinet', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -26 }),
  item('bassoon', 'Bassoon', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed'),
  item('contrabassoon', 'Contrabassoon', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -12 }),
  item('sax_soprano', 'Soprano Saxophone', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -2 }),
  item('sax_alto', 'Alto Saxophone', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -9 }),
  item('sax_tenor', 'Tenor Saxophone', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -14 }),
  item('sax_baritone', 'Baritone Saxophone', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -21 }),
  item('sax_bass', 'Bass Saxophone', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed', { transposeSemitones: -26 }),
  item('shakuhachi_west', 'Shakuhachi', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('sho_west', 'Shō', 'A. Orchestral & Western', '3. Woodwinds', 'mouth_organ'),
  item('bansuri_west', 'Bansuri', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('ney_west', 'Ney', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('duduk_west', 'Duduk', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed'),
  item('zurna_west', 'Zurna', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_reed'),
  item('tin_whistle_west', 'Tin Whistle', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('pan_flute_west', 'Pan Flute', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('quena_west', 'Quena', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),
  item('suling_west', 'Suling', 'A. Orchestral & Western', '3. Woodwinds', 'woodwind_flute'),

  // 4. Brass – Instrumen Tiup Logam
  item('trumpet_c', 'Trumpet in C', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('trumpet_bb', 'Trumpet in B♭', 'A. Orchestral & Western', '4. Brass', 'brass_horn', { transposeSemitones: -2 }),
  item('piccolo_trumpet', 'Piccolo Trumpet', 'A. Orchestral & Western', '4. Brass', 'brass_horn', { transposeSemitones: 10 }),
  item('cornet', 'Cornet', 'A. Orchestral & Western', '4. Brass', 'brass_horn', { transposeSemitones: -2 }),
  item('flugelhorn', 'Flugelhorn', 'A. Orchestral & Western', '4. Brass', 'brass_horn', { transposeSemitones: -2 }),
  item('french_horn', 'French Horn', 'A. Orchestral & Western', '4. Brass', 'brass_horn', { transposeSemitones: -7 }),
  item('mellophone', 'Mellophone', 'A. Orchestral & Western', '4. Brass', 'brass_horn', { transposeSemitones: -7 }),
  item('alto_trombone', 'Alto Trombone', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('tenor_trombone', 'Tenor Trombone', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('bass_trombone', 'Bass Trombone', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('euphonium', 'Euphonium', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('baritone_horn', 'Baritone Horn', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('tuba', 'Tuba', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('sousaphone', 'Sousaphone', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('cornett', 'Cornett', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('sackbut', 'Sackbut', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),
  item('serpent', 'Serpent', 'A. Orchestral & Western', '4. Brass', 'brass_horn'),

  // 5. Keyboard – Instrumen Papan Nada
  item('piano', 'Piano', 'A. Orchestral & Western', '5. Keyboard', 'piano_grand', {
    sampleFolder: 'https://tonejs.github.io/audio/salamander/',
    sampleMap: SALAMANDER_MAP,
  }),
  item('grand_piano', 'Grand Piano', 'A. Orchestral & Western', '5. Keyboard', 'piano_grand', {
    sampleFolder: 'https://tonejs.github.io/audio/salamander/',
    sampleMap: SALAMANDER_MAP,
  }),
  item('upright_piano', 'Upright Piano', 'A. Orchestral & Western', '5. Keyboard', 'piano_grand'),
  item('electric_piano', 'Electric Piano', 'A. Orchestral & Western', '5. Keyboard', 'piano_electric'),
  item('harpsichord', 'Harpsichord', 'A. Orchestral & Western', '5. Keyboard', 'harpsichord'),
  item('clavichord', 'Clavichord', 'A. Orchestral & Western', '5. Keyboard', 'harpsichord'),
  item('celesta', 'Celesta', 'A. Orchestral & Western', '5. Keyboard', 'gamelan_bronze'),
  item('pipe_organ', 'Pipe Organ', 'A. Orchestral & Western', '5. Keyboard', 'organ_pipe'),
  item('hammond_organ', 'Hammond Organ', 'A. Orchestral & Western', '5. Keyboard', 'organ_pipe'),
  item('accordion', 'Accordion', 'A. Orchestral & Western', '5. Keyboard', 'mouth_organ'),
  item('bandoneon', 'Bandoneon', 'A. Orchestral & Western', '5. Keyboard', 'mouth_organ'),
  item('harmonium', 'Harmonium', 'A. Orchestral & Western', '5. Keyboard', 'mouth_organ'),
  item('clavinet', 'Clavinet', 'A. Orchestral & Western', '5. Keyboard', 'harpsichord'),
  item('concertina', 'Concertina', 'A. Orchestral & Western', '5. Keyboard', 'mouth_organ'),

  // 6. Percussion – Instrumen Perkusi
  item('timpani', 'Timpani', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('snare_drum', 'Snare Drum', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('bass_drum', 'Bass Drum', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('tenor_drum', 'Tenor Drum', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('cymbals', 'Cymbals', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('suspended_cymbal', 'Suspended Cymbal', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('triangle', 'Triangle', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('tambourine', 'Tambourine', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('castanets', 'Castanets', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('woodblock', 'Woodblock', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('claves', 'Claves', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('cowbell', 'Cowbell', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('gong_west', 'Gong', 'A. Orchestral & Western', '6. Percussion', 'gamelan_gong'),
  item('tam_tam', 'Tam-tam', 'A. Orchestral & Western', '6. Percussion', 'gamelan_gong'),
  item('marimba', 'Marimba', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('xylophone', 'Xylophone', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('vibraphone', 'Vibraphone', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('glockenspiel', 'Glockenspiel', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('tubular_bells', 'Tubular Bells', 'A. Orchestral & Western', '6. Percussion', 'gamelan_gong'),
  item('crotales', 'Crotales', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('chimes', 'Chimes', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('congas', 'Congas', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('bongos', 'Bongos', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('timbales', 'Timbales', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('tom_toms', 'Tom-toms', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('drum_set', 'Drum Set', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('djembe_west', 'Djembe', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('talking_drum_west', 'Talking Drum', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('shekere_west', 'Shekere', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('udu_west', 'Udu', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('mbira_west', 'Mbira', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('balafon_west', 'Balafon', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('cajon_west', 'Cajón', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('steelpan_west', 'Steelpan', 'A. Orchestral & Western', '6. Percussion', 'gamelan_bronze'),
  item('maracas_west', 'Maracas', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('guiro_west', 'Güiro', 'A. Orchestral & Western', '6. Percussion', 'wood_percussion'),
  item('bodhran_west', 'Bodhrán', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('darbuka_west', 'Darbuka', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('riqq_west', 'Riqq', 'A. Orchestral & Western', '6. Percussion', 'metal_percussion'),
  item('daf_west', 'Daf', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),
  item('tabla_west', 'Tabla', 'A. Orchestral & Western', '6. Percussion', 'membrane_drum'),

  // 7. Singers & Choir – Instrumen Vokal
  item('soprano', 'Soprano', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('mezzo_soprano', 'Mezzo-Soprano', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('alto', 'Alto', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('contralto', 'Contralto', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('countertenor', 'Countertenor', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('tenor', 'Tenor', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('baritone', 'Baritone', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('bass_voice', 'Bass', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('voice', 'Voice', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('spoken_voice', 'Spoken Voice', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('choir', 'Choir', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('satb_choir', 'SATB Choir', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('childrens_choir', "Children's Choir", 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('male_choir', 'Male Choir', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),
  item('female_choir', 'Female Choir', 'A. Orchestral & Western', '7. Singers & Choir', 'vocal_choir'),

  // 8. Electronic Instruments – Instrumen Elektronik
  item('synthesizer', 'Synthesizer', 'A. Orchestral & Western', '8. Electronic', 'synth_lead'),
  item('analog_synth', 'Analog Synth', 'A. Orchestral & Western', '8. Electronic', 'synth_lead'),
  item('digital_synth', 'Digital Synth', 'A. Orchestral & Western', '8. Electronic', 'piano_electric'),
  item('lead_synth', 'Lead Synth', 'A. Orchestral & Western', '8. Electronic', 'synth_lead'),
  item('pad_synth', 'Pad Synth', 'A. Orchestral & Western', '8. Electronic', 'vocal_choir'),
  item('bass_synth', 'Bass Synth', 'A. Orchestral & Western', '8. Electronic', 'synth_lead', { transposeSemitones: -12 }),
  item('synth_strings', 'Synth Strings', 'A. Orchestral & Western', '8. Electronic', 'bowed_string'),
  item('synth_brass', 'Synth Brass', 'A. Orchestral & Western', '8. Electronic', 'brass_horn'),
  item('synth_choir', 'Synth Choir', 'A. Orchestral & Western', '8. Electronic', 'vocal_choir'),
  item('electronic_keyboard', 'Electronic Keyboard', 'A. Orchestral & Western', '8. Electronic', 'piano_electric'),
  item('sampler_inst', 'Sampler', 'A. Orchestral & Western', '8. Electronic', 'piano_electric'),
  item('sequencer_inst', 'Sequencer', 'A. Orchestral & Western', '8. Electronic', 'synth_lead'),

  // =========================================================================
  // B. GAMELAN JAWA
  // =========================================================================
  // 9. Balungan
  item('demung', 'Demung', 'B. Gamelan Jawa', '9. Balungan', 'gamelan_bronze', { transposeSemitones: -12 }),
  item('saron_barung', 'Saron Barung', 'B. Gamelan Jawa', '9. Balungan', 'gamelan_bronze'),
  item('saron_peking', 'Saron Peking', 'B. Gamelan Jawa', '9. Balungan', 'gamelan_bronze', { transposeSemitones: 12 }),
  item('saron_panerus', 'Saron Panerus', 'B. Gamelan Jawa', '9. Balungan', 'gamelan_bronze', { transposeSemitones: 12 }),
  item('slenthem', 'Slenthem', 'B. Gamelan Jawa', '9. Balungan', 'gamelan_gong', { transposeSemitones: -12 }),
  item('saron_panembung', 'Saron Panembung', 'B. Gamelan Jawa', '9. Balungan', 'gamelan_bronze', { transposeSemitones: -12 }),

  // 10. Bonang
  item('bonang_panembung', 'Bonang Panembung', 'B. Gamelan Jawa', '10. Bonang', 'gamelan_bronze', { transposeSemitones: -12 }),
  item('bonang_barung', 'Bonang Barung', 'B. Gamelan Jawa', '10. Bonang', 'gamelan_bronze'),
  item('bonang_panerus', 'Bonang Panerus', 'B. Gamelan Jawa', '10. Bonang', 'gamelan_bronze', { transposeSemitones: 12 }),

  // 11. Gender
  item('gender_barung', 'Gender Barung', 'B. Gamelan Jawa', '11. Gender', 'gamelan_bronze'),
  item('gender_panerus', 'Gender Panerus', 'B. Gamelan Jawa', '11. Gender', 'gamelan_bronze', { transposeSemitones: 12 }),

  // 12. Kolotomik
  item('gong_ageng', 'Gong Ageng', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_gong', { transposeSemitones: -24 }),
  item('gong_suwukan', 'Gong Suwukan', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_gong', { transposeSemitones: -19 }),
  item('kempul', 'Kempul', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_gong', { transposeSemitones: -12 }),
  item('kenong', 'Kenong', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_gong'),
  item('kethuk', 'Kethuk', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_bronze'),
  item('kempyang', 'Kempyang', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_bronze', { transposeSemitones: 7 }),
  item('kecer', 'Kecer', 'B. Gamelan Jawa', '12. Kolotomik', 'metal_percussion'),
  item('bendhe', 'Bendhe', 'B. Gamelan Jawa', '12. Kolotomik', 'gamelan_gong'),

  // 13. Penerus Melodi & Elaborasi
  item('gambang', 'Gambang', 'B. Gamelan Jawa', '13. Penerus Melodi & Elaborasi', 'wood_percussion'),
  item('rebab', 'Rebab', 'B. Gamelan Jawa', '13. Penerus Melodi & Elaborasi', 'bowed_folk'),
  item('siter', 'Siter', 'B. Gamelan Jawa', '13. Penerus Melodi & Elaborasi', 'plucked_lute'),
  item('celempung', 'Celempung', 'B. Gamelan Jawa', '13. Penerus Melodi & Elaborasi', 'plucked_lute', { transposeSemitones: -12 }),
  item('suling_jawa', 'Suling (Gamelan)', 'B. Gamelan Jawa', '13. Penerus Melodi & Elaborasi', 'woodwind_flute'),
  item('kemanak', 'Kemanak', 'B. Gamelan Jawa', '13. Penerus Melodi & Elaborasi', 'gamelan_bronze'),

  // 14. Kendang
  item('kendang_ageng', 'Kendang Ageng', 'B. Gamelan Jawa', '14. Kendang', 'membrane_drum', { transposeSemitones: -7 }),
  item('kendang_ciblon', 'Kendang Ciblon', 'B. Gamelan Jawa', '14. Kendang', 'membrane_drum'),
  item('kendang_kensang_sabet', 'Kendang Sabet', 'B. Gamelan Jawa', '14. Kendang', 'membrane_drum'),
  item('kendang_ketipung', 'Kendang Ketipung', 'B. Gamelan Jawa', '14. Kendang', 'membrane_drum', { transposeSemitones: 5 }),

  // 15. Instrumen Tambahan & Pendukung
  item('angklung_jawa', 'Angklung', 'B. Gamelan Jawa', '15. Tambahan & Pendukung', 'wood_percussion'),
  item('bedug_jawa', 'Bedug', 'B. Gamelan Jawa', '15. Tambahan & Pendukung', 'membrane_drum', { transposeSemitones: -12 }),
  item('keprak', 'Keprak', 'B. Gamelan Jawa', '15. Tambahan & Pendukung', 'wood_percussion'),
  item('kepyak', 'Kepyak', 'B. Gamelan Jawa', '15. Tambahan & Pendukung', 'metal_percussion'),
  item('slompret', 'Slompret', 'B. Gamelan Jawa', '15. Tambahan & Pendukung', 'woodwind_reed'),

  // =========================================================================
  // C. MUSIK TRADISIONAL KALIMANTAN TIMUR
  // =========================================================================
  // 16. Instrumen Petik
  item('gambus_kutai', 'Gambus Kutai', 'C. Musik Tradisional Kaltim', '16. Instrumen Petik', 'plucked_lute'),
  item('sampeq', 'Sampeq', 'C. Musik Tradisional Kaltim', '16. Instrumen Petik', 'plucked_lute'),

  // 17. Instrumen Gesek
  item('piul', 'Piul', 'C. Musik Tradisional Kaltim', '17. Instrumen Gesek', 'bowed_folk'),

  // 18. Instrumen Pukul Bernada
  item('jatung_utang', 'Jatung Utang', 'C. Musik Tradisional Kaltim', '18. Instrumen Pukul Bernada', 'wood_percussion'),
  item('kelentangan', 'Kelentangan', 'C. Musik Tradisional Kaltim', '18. Instrumen Pukul Bernada', 'gamelan_bronze'),
  item('gong_kaltim', 'Gong (Kaltim)', 'C. Musik Tradisional Kaltim', '18. Instrumen Pukul Bernada', 'gamelan_gong', { transposeSemitones: -12 }),
  item('genikng', 'Genikng', 'C. Musik Tradisional Kaltim', '18. Instrumen Pukul Bernada', 'gamelan_gong'),

  // 19. Instrumen Pukul Ritmis
  item('gimar', 'Gimar', 'C. Musik Tradisional Kaltim', '19. Instrumen Pukul Ritmis', 'membrane_drum'),
  item('babon', 'Babon Kutai', 'C. Musik Tradisional Kaltim', '19. Instrumen Pukul Ritmis', 'membrane_drum', { transposeSemitones: -5 }),
  item('gendang_kutai', 'Gendang Kutai', 'C. Musik Tradisional Kaltim', '19. Instrumen Pukul Ritmis', 'membrane_drum'),
  item('rebana', 'Rebana', 'C. Musik Tradisional Kaltim', '19. Instrumen Pukul Ritmis', 'membrane_drum', { transposeSemitones: 4 }),
  item('tar', 'Tar', 'C. Musik Tradisional Kaltim', '19. Instrumen Pukul Ritmis', 'membrane_drum', { transposeSemitones: 7 }),
  item('bedug_kaltim', 'Bedug (Kaltim)', 'C. Musik Tradisional Kaltim', '19. Instrumen Pukul Ritmis', 'membrane_drum', { transposeSemitones: -12 }),

  // 20. Instrumen Tiup
  item('suling_tradisional_kaltim', 'Suling Tradisional', 'C. Musik Tradisional Kaltim', '20. Instrumen Tiup', 'woodwind_flute'),

  // 21. Instrumen Tradisional Lainnya
  item('kedire', 'Kedire', 'C. Musik Tradisional Kaltim', '21. Instrumen Lainnya', 'mouth_organ'),
  item('uding', 'Uding', 'C. Musik Tradisional Kaltim', '21. Instrumen Lainnya', 'jews_harp'),

  // =========================================================================
  // D. WORLD & ETHNIC INSTRUMENTS
  // =========================================================================
  // 22. Instrumen Asia
  item('erhu', 'Erhu', 'D. World & Ethnic', '22. Instrumen Asia', 'bowed_folk'),
  item('guzheng', 'Guzheng', 'D. World & Ethnic', '22. Instrumen Asia', 'plucked_lute'),
  item('pipa', 'Pipa', 'D. World & Ethnic', '22. Instrumen Asia', 'plucked_lute'),
  item('koto', 'Koto', 'D. World & Ethnic', '22. Instrumen Asia', 'plucked_lute'),
  item('shamisen', 'Shamisen', 'D. World & Ethnic', '22. Instrumen Asia', 'plucked_lute'),
  item('shakuhachi', 'Shakuhachi', 'D. World & Ethnic', '22. Instrumen Asia', 'woodwind_flute'),
  item('sho', 'Shō', 'D. World & Ethnic', '22. Instrumen Asia', 'mouth_organ'),
  item('taiko', 'Taiko', 'D. World & Ethnic', '22. Instrumen Asia', 'membrane_drum', { transposeSemitones: -12 }),
  item('tabla', 'Tabla', 'D. World & Ethnic', '22. Instrumen Asia', 'membrane_drum'),
  item('sitar', 'Sitar', 'D. World & Ethnic', '22. Instrumen Asia', 'plucked_lute'),
  item('tanpura', 'Tanpura', 'D. World & Ethnic', '22. Instrumen Asia', 'plucked_lute'),
  item('bansuri', 'Bansuri', 'D. World & Ethnic', '22. Instrumen Asia', 'woodwind_flute'),
  item('angklung_world', 'Angklung', 'D. World & Ethnic', '22. Instrumen Asia', 'wood_percussion'),
  item('kulintang', 'Kulintang', 'D. World & Ethnic', '22. Instrumen Asia', 'gamelan_bronze'),

  // 23. Instrumen Timur Tengah
  item('oud', 'Oud', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'plucked_lute'),
  item('qanun', 'Qanun', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'plucked_lute'),
  item('ney', 'Ney', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'woodwind_flute'),
  item('duduk', 'Duduk', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'woodwind_reed'),
  item('darbuka', 'Darbuka', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'membrane_drum'),
  item('riqq', 'Riqq', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'metal_percussion'),
  item('daf', 'Daf', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'membrane_drum'),
  item('santur', 'Santur', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'plucked_lute'),
  item('zurna', 'Zurna', 'D. World & Ethnic', '23. Instrumen Timur Tengah', 'woodwind_reed'),

  // 24. Instrumen Eropa Tradisional
  item('bagpipes', 'Bagpipes', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'woodwind_reed'),
  item('tin_whistle', 'Tin Whistle', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'woodwind_flute'),
  item('bodhran', 'Bodhrán', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'membrane_drum'),
  item('hurdy_gurdy', 'Hurdy-Gurdy', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'bowed_folk'),
  item('nyckelharpa_eu', 'Nyckelharpa', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'bowed_folk'),
  item('concertina_eu', 'Concertina', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'mouth_organ'),
  item('crumhorn', 'Crumhorn', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'woodwind_reed'),
  item('sackbut_eu', 'Sackbut', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'brass_horn'),
  item('shawm', 'Shawm', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'woodwind_reed'),
  item('dulcian', 'Dulcian', 'D. World & Ethnic', '24. Instrumen Eropa Tradisional', 'woodwind_reed'),

  // 25. Instrumen Afrika
  item('djembe', 'Djembe', 'D. World & Ethnic', '25. Instrumen Afrika', 'membrane_drum'),
  item('talking_drum', 'Talking Drum', 'D. World & Ethnic', '25. Instrumen Afrika', 'membrane_drum'),
  item('shekere', 'Shekere', 'D. World & Ethnic', '25. Instrumen Afrika', 'metal_percussion'),
  item('kora', 'Kora', 'D. World & Ethnic', '25. Instrumen Afrika', 'plucked_lute'),
  item('mbira', 'Mbira', 'D. World & Ethnic', '25. Instrumen Afrika', 'gamelan_bronze'),
  item('balafon', 'Balafon', 'D. World & Ethnic', '25. Instrumen Afrika', 'wood_percussion'),
  item('udu', 'Udu', 'D. World & Ethnic', '25. Instrumen Afrika', 'membrane_drum'),

  // 26. Instrumen Amerika
  item('pan_flute', 'Pan Flute', 'D. World & Ethnic', '26. Instrumen Amerika', 'woodwind_flute'),
  item('quena', 'Quena', 'D. World & Ethnic', '26. Instrumen Amerika', 'woodwind_flute'),
  item('charango', 'Charango', 'D. World & Ethnic', '26. Instrumen Amerika', 'plucked_lute'),
  item('cajon', 'Cajón', 'D. World & Ethnic', '26. Instrumen Amerika', 'wood_percussion'),
  item('steelpan', 'Steelpan', 'D. World & Ethnic', '26. Instrumen Amerika', 'gamelan_bronze'),
  item('maracas', 'Maracas', 'D. World & Ethnic', '26. Instrumen Amerika', 'metal_percussion'),
  item('guiro', 'Güiro', 'D. World & Ethnic', '26. Instrumen Amerika', 'wood_percussion'),
];

export const CATALOG_BY_ID: Record<string, CatalogInstrument> = Object.fromEntries(
  FULL_INSTRUMENT_CATALOG.map((inst) => [inst.id, inst])
);

export const ALL_CATALOG_SECTIONS: CatalogSection[] = [
  'A. Orchestral & Western',
  'B. Gamelan Jawa',
  'C. Musik Tradisional Kaltim',
  'D. World & Ethnic',
];

export const LEGACY_TO_CATALOG_ID: Record<InstrumentType, string> = {
  // Gamelan Jawa
  balungan: 'saron_barung',
  saron_demung: 'demung',
  saron_peking: 'saron_peking',
  slenthem: 'slenthem',
  bonangan: 'bonang_barung',
  bonang_panerus: 'bonang_panerus',
  gendheran: 'gender_barung',
  gender_panerus: 'gender_panerus',
  gambangan: 'gambang',
  sitheran: 'siter',
  celempung: 'celempung',
  rebaban: 'rebab',
  suling_jawa: 'suling_jawa',
  sindhen: 'female_choir',
  gerong: 'male_choir',
  kethuk_kempyang: 'kethuk',
  kenong: 'kenong',
  kempul_gong_jawa: 'gong_ageng',
  bendhe: 'bendhe',
  bedug: 'bedug_jawa',
  angklung_jawa: 'angklung_jawa',
  kendhang_batangan_ciblon: 'kendang_ciblon',
  kendhang_tong: 'kendang_kensang_sabet',
  kendhang_ageng: 'kendang_ageng',
  kendhang_ketipung: 'kendang_ketipung',
  keprak_kecrek: 'keprak',
  // Gamelan Bali
  ugal_bali: 'saron_barung',
  pemade_polos: 'gender_barung',
  pemade_sangsih: 'gender_barung',
  kantilan_polos: 'gender_panerus',
  kantilan_sangsih: 'gender_panerus',
  jublag: 'demung',
  jegogan: 'slenthem',
  reyong: 'bonang_barung',
  trompong: 'bonang_barung',
  kendang_lanang_bali: 'kendang_ciblon',
  kendang_wadon_bali: 'kendang_ageng',
  ceng_ceng_ricik: 'kecer',
  ceng_ceng_kopyak: 'cymbals',
  kajar_kempli: 'kethuk',
  gong_kempur_bali: 'gong_ageng',
  suling_bali: 'suling_jawa',
  rebab_bali: 'rebab',
  // Gamelan Sunda
  bonang_sunda: 'bonang_barung',
  cempres_sunda: 'saron_barung',
  saron_sunda: 'saron_barung',
  jengglong: 'kenong',
  gambang_sunda: 'gambang',
  kacapi_indung: 'harp',
  kacapi_rincik: 'siter',
  suling_sunda: 'suling_jawa',
  tarawangsa: 'rebab',
  rebab_sunda: 'rebab',
  juru_kawih: 'female_choir',
  kendang_sunda: 'kendang_ciblon',
  goong_sunda: 'gong_ageng',
  // Gamelan Betawi
  gambang_betawi: 'gambang',
  kromong_betawi: 'bonang_barung',
  tehyan: 'erhu',
  kongahyan: 'erhu',
  sukong: 'cello',
  bangsing_betawi: 'suling_jawa',
  terompet_betawi: 'slompret',
  kecrek_ningnong_betawi: 'kecer',
  kendang_gong_betawi: 'kendang_ageng',
  // Tradisi Kutai & Kaltim
  gaus_kutai: 'gambus_kutai',
  ketipung_kutai: 'kendang_ketipung',
  babon_kutai: 'babon',
  piul: 'piul',
  sampeq: 'sampeq',
  kelentangan: 'kelentangan',
  gimar: 'gimar',
  // Instrumen Umum
  piano: 'piano',
  gitar: 'classical_guitar',
  bass: 'electric_bass',
  suling: 'flute',
  biola_umum: 'violin',
  vokal: 'choir',
  kendhangan: 'kendang_ciblon',
};

export function resolveCatalogInstrument(idOrLegacy: string | undefined): CatalogInstrument | undefined {
  if (!idOrLegacy) return undefined;
  if (idOrLegacy === 'kendang_sabet') return CATALOG_BY_ID['kendang_kensang_sabet'];
  if (CATALOG_BY_ID[idOrLegacy]) return CATALOG_BY_ID[idOrLegacy];
  const mappedId = LEGACY_TO_CATALOG_ID[idOrLegacy as InstrumentType];
  return mappedId ? CATALOG_BY_ID[mappedId] : undefined;
}

export function resolveLegacyInstrumentType(catalogId: string): InstrumentType {
  // Cek apakah sudah merupakan legacy id valid
  if (catalogId in LEGACY_TO_CATALOG_ID) {
    return catalogId as InstrumentType;
  }
  const inst = CATALOG_BY_ID[catalogId];
  if (!inst) return 'balungan';

  // Pemetaan balik spesifik
  switch (inst.id) {
    case 'demung':
    case 'saron_panembung':
      return 'saron_demung';
    case 'saron_barung':
      return 'balungan';
    case 'saron_peking':
    case 'saron_panerus':
      return 'saron_peking';
    case 'slenthem':
      return 'slenthem';
    case 'bonang_barung':
    case 'bonang_panembung':
      return 'bonangan';
    case 'bonang_panerus':
      return 'bonang_panerus';
    case 'gender_barung':
      return 'gendheran';
    case 'gender_panerus':
      return 'gender_panerus';
    case 'gong_ageng':
    case 'gong_suwukan':
    case 'kempul':
    case 'gong_kaltim':
    case 'genikng':
      return 'kempul_gong_jawa';
    case 'kenong':
      return 'kenong';
    case 'kethuk':
    case 'kempyang':
      return 'kethuk_kempyang';
    case 'kecer':
    case 'kepyak':
      return 'keprak_kecrek';
    case 'bendhe':
      return 'bendhe';
    case 'gambang':
    case 'jatung_utang':
      return 'gambangan';
    case 'rebab':
      return 'rebaban';
    case 'siter':
      return 'sitheran';
    case 'celempung':
      return 'celempung';
    case 'suling_jawa':
    case 'suling_tradisional_kaltim':
      return 'suling_jawa';
    case 'kendang_ageng':
      return 'kendhang_ageng';
    case 'kendang_ciblon':
    case 'kendang_kensang_sabet':
    case 'gendang_kutai':
      return 'kendhang_batangan_ciblon';
    case 'kendang_ketipung':
      return 'kendhang_ketipung';
    case 'angklung_jawa':
    case 'angklung_world':
      return 'angklung_jawa';
    case 'bedug_jawa':
    case 'bedug_kaltim':
      return 'bedug';
    case 'gambus_kutai':
      return 'gaus_kutai';
    case 'sampeq':
      return 'sampeq';
    case 'piul':
      return 'piul';
    case 'kelentangan':
      return 'kelentangan';
    case 'gimar':
      return 'gimar';
    case 'babon':
      return 'babon_kutai';
    case 'piano':
    case 'grand_piano':
    case 'upright_piano':
    case 'electric_piano':
    case 'harpsichord':
    case 'clavichord':
    case 'pipe_organ':
    case 'hammond_organ':
    case 'clavinet':
      return 'piano';
    case 'classical_guitar':
    case 'acoustic_guitar':
    case 'electric_guitar':
    case 'ukulele':
      return 'gitar';
    case 'electric_bass':
    case 'double_bass':
    case 'double_bass_pizz':
    case 'bass_synth':
      return 'bass';
    default:
      break;
  }

  // Fallback berdasarkan TimbreProfile
  switch (inst.timbreProfile) {
    case 'piano_grand':
    case 'piano_electric':
    case 'harpsichord':
    case 'organ_pipe':
      return 'piano';
    case 'plucked_guitar':
      return 'gitar';
    case 'plucked_lute':
      return inst.section === 'B. Gamelan Jawa' ? 'sitheran' : 'sampeq';
    case 'bowed_string':
    case 'bowed_folk':
      return inst.section === 'B. Gamelan Jawa' ? 'rebaban' : 'biola_umum';
    case 'woodwind_flute':
    case 'woodwind_reed':
    case 'mouth_organ':
    case 'brass_horn':
      return inst.section === 'B. Gamelan Jawa' ? 'suling_jawa' : 'suling';
    case 'gamelan_bronze':
      return 'balungan';
    case 'gamelan_gong':
      return 'kempul_gong_jawa';
    case 'wood_percussion':
      return 'gambangan';
    case 'membrane_drum':
    case 'metal_percussion':
    case 'jews_harp':
      return 'kendhangan';
    case 'vocal_choir':
      return 'vokal';
    case 'synth_lead':
    default:
      return 'piano';
  }
}

export function isCatalogTwoHands(inst: CatalogInstrument): boolean {
  if (inst.timbreProfile === 'piano_grand' || inst.timbreProfile === 'piano_electric' || inst.timbreProfile === 'harpsichord' || inst.timbreProfile === 'organ_pipe') {
    return true;
  }
  const twoHandsIds = new Set([
    'bonang_barung',
    'bonang_panerus',
    'bonang_panembung',
    'gender_barung',
    'gender_panerus',
    'gambang',
    'siter',
    'celempung',
    'kelentangan',
    'marimba',
    'harp',
    'guzheng',
    'guzheng_west',
    'qanun',
    'qanun_west',
    'santur',
  ]);
  return twoHandsIds.has(inst.id);
}

export function inferGmProgramForCatalog(inst: CatalogInstrument): {
  gmProgram: number;
  isPercussion: boolean;
  percussionMidiNote?: number;
} {
  if (inst.timbreProfile === 'membrane_drum' || inst.timbreProfile === 'metal_percussion') {
    return { gmProgram: 0, isPercussion: true, percussionMidiNote: 60 };
  }
  switch (inst.timbreProfile) {
    case 'piano_grand':
      return { gmProgram: 0, isPercussion: false };
    case 'piano_electric':
      return { gmProgram: 4, isPercussion: false };
    case 'harpsichord':
      return { gmProgram: 6, isPercussion: false };
    case 'organ_pipe':
      return { gmProgram: 19, isPercussion: false };
    case 'bowed_string':
      return { gmProgram: 40, isPercussion: false };
    case 'bowed_folk':
      return { gmProgram: 110, isPercussion: false };
    case 'plucked_guitar':
      return { gmProgram: 24, isPercussion: false };
    case 'plucked_lute':
      return { gmProgram: 46, isPercussion: false };
    case 'woodwind_flute':
      return { gmProgram: 73, isPercussion: false };
    case 'woodwind_reed':
      return { gmProgram: 68, isPercussion: false };
    case 'mouth_organ':
      return { gmProgram: 21, isPercussion: false };
    case 'brass_horn':
      return { gmProgram: 56, isPercussion: false };
    case 'gamelan_bronze':
      return { gmProgram: 11, isPercussion: false };
    case 'gamelan_gong':
      return { gmProgram: 47, isPercussion: false };
    case 'wood_percussion':
      return { gmProgram: 12, isPercussion: false };
    case 'jews_harp':
      return { gmProgram: 105, isPercussion: false };
    case 'vocal_choir':
      return { gmProgram: 52, isPercussion: false };
    case 'synth_lead':
    default:
      return { gmProgram: 80, isPercussion: false };
  }
}
