import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { migrateScoreToCurrentVersion } from '../model/migration';
import { Score } from '../model/types';
import { getFirebaseApp } from './firebaseClient';

const MAX_DOCUMENT_BYTES = 700 * 1024;
let cachedFirestore: Firestore | null = null;
const pendingScoreWrites = new Map<string, Promise<void>>();

// Cache daftar partitur Firestore untuk menghemat kuota pembacaan saat refresh
interface FirestoreListCache {
  uid: string;
  timestamp: number;
  scores: Score[];
}
let memoryListCache: FirestoreListCache | null = null;
const CACHE_TTL_MS = 90_000; // 90 detik

// Catatan partitur yang disimpan inline tanpa subkoleksi (menghemat 2 read tiap simpan)
const knownInlineProjectIds = new Set<string>();

export function invalidateFirestoreScoresCache(): void {
  memoryListCache = null;
}

function getFirestoreDb(): Firestore {
  if (!cachedFirestore) {
    cachedFirestore = getFirestore(getFirebaseApp());
  }
  return cachedFirestore;
}

function assertValidDocumentId(id: string): void {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    throw new Error('ID partitur tidak valid untuk disimpan di Firebase.');
  }
}

function byteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function getProjectRef(uid: string, scoreId: string) {
  assertValidDocumentId(uid);
  assertValidDocumentId(scoreId);
  return doc(getFirestoreDb(), 'users', uid, 'projects', scoreId);
}

async function persistScore(uid: string, score: Score): Promise<void> {
  const projectRef = getProjectRef(uid, score.id);
  const serializedScore = JSON.parse(JSON.stringify(score)) as Score;
  const inline = byteLength(serializedScore) <= MAX_DOCUMENT_BYTES;
  const { bagian: scoreSections, ...scoreWithoutSections } = serializedScore;
  const bagian = inline ? [] : scoreSections;
  const isi = inline ? serializedScore : scoreWithoutSections;

  if (byteLength(isi) > MAX_DOCUMENT_BYTES) {
    throw new Error('Metadata partitur terlalu besar untuk disimpan di Firestore.');
  }
  if (bagian.some((section) => byteLength(section) > MAX_DOCUMENT_BYTES)) {
    throw new Error('Salah satu bagian partitur melebihi batas ukuran dokumen Firestore.');
  }
  if (bagian.length > 100) {
    throw new Error('Firestore hanya dapat menyimpan maksimal 100 bagian per partitur.');
  }

  const bagianIds = bagian.map((section) => section.id);
  bagianIds.forEach(assertValidDocumentId);

  // Jalur cepat hemat kuota: Jika partitur inline dan sudah diketahui inline,
  // lakukan setDoc dengan merge tanpa perlu getDoc awal dan tanpa getDocs subkoleksi.
  // Ini memangkas 2 operasi baca (read) pada setiap auto-save!
  const wasInline = knownInlineProjectIds.has(score.id);

  if (inline && wasInline) {
    const projectData = {
      judul: score.judul,
      versi: score.versi,
      notasi: score.notasi,
      laras: score.laras,
      pathet: score.pathet,
      isi,
      updatedAt: serverTimestamp(),
    };
    await setDoc(projectRef, projectData, { merge: true });

    if (memoryListCache && memoryListCache.uid === uid) {
      const existingIdx = memoryListCache.scores.findIndex((s) => s.id === score.id);
      if (existingIdx >= 0) {
        memoryListCache.scores[existingIdx] = score;
      } else {
        memoryListCache.scores.unshift(score);
      }
    }
    return;
  }

  // Dokumen baru atau dokumen berukuran besar (>700KB)
  const existingProject = await getDoc(projectRef);
  const existingData = existingProject.data();

  const projectData = {
    judul: score.judul,
    versi: score.versi,
    notasi: score.notasi,
    laras: score.laras,
    pathet: score.pathet,
    isi,
    ...(inline ? {} : { chunkedBagian: true, bagianIds }),
    createdAt: existingData?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(projectRef, projectData);
  if (inline) {
    knownInlineProjectIds.add(score.id);
  } else {
    knownInlineProjectIds.delete(score.id);
  }

  // Hanya periksa subkoleksi bagian jika sebelumnya chunked atau sekarang chunked
  if (existingData?.chunkedBagian === true || !inline) {
    const sectionCollection = collection(projectRef, 'bagian');
    const existingSections = await getDocs(sectionCollection);
    const currentIds = new Set(bagianIds);
    const batch = writeBatch(getFirestoreDb());

    for (const sectionDoc of existingSections.docs) {
      if (!currentIds.has(sectionDoc.id)) batch.delete(sectionDoc.ref);
    }

    bagian.forEach((section, index) => {
      const sectionRef = doc(sectionCollection, section.id);
      batch.set(sectionRef, {
        projectId: score.id,
        bagianId: section.id,
        urutan: index,
        data: section,
        updatedAt: serverTimestamp(),
      });
    });

    if (bagian.length > 0 || existingSections.size > 0) {
      await batch.commit();
    }
  }

  if (memoryListCache && memoryListCache.uid === uid) {
    const existingIdx = memoryListCache.scores.findIndex((s) => s.id === score.id);
    if (existingIdx >= 0) {
      memoryListCache.scores[existingIdx] = score;
    } else {
      memoryListCache.scores.unshift(score);
    }
  }
}

export async function saveScoreToFirestore(uid: string, score: Score): Promise<void> {
  const projectKey = `${uid}/${score.id}`;
  const previousWrite = pendingScoreWrites.get(projectKey);
  const currentWrite = (previousWrite ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => persistScore(uid, score));
  pendingScoreWrites.set(projectKey, currentWrite);

  try {
    await currentWrite;
  } finally {
    if (pendingScoreWrites.get(projectKey) === currentWrite) {
      pendingScoreWrites.delete(projectKey);
    }
  }
}

export async function listScoresFromFirestore(uid: string, forceFresh = false): Promise<Score[]> {
  assertValidDocumentId(uid);
  const now = Date.now();
  if (
    !forceFresh &&
    memoryListCache &&
    memoryListCache.uid === uid &&
    now - memoryListCache.timestamp < CACHE_TTL_MS
  ) {
    return memoryListCache.scores;
  }

  const projects = await getDocs(collection(getFirestoreDb(), 'users', uid, 'projects'));

  const scores = await Promise.all(
    projects.docs.map(async (projectDoc) => {
      const data = projectDoc.data();
      const projectData = data.isi as Record<string, unknown>;
      let rawScore: Record<string, unknown>;

      if (data.chunkedBagian === true) {
        knownInlineProjectIds.delete(projectDoc.id);
        const sectionsSnapshot = await getDocs(collection(projectDoc.ref, 'bagian'));
        const sectionById = new Map(
          sectionsSnapshot.docs.map((sectionDoc) => [
            sectionDoc.id,
            sectionDoc.data().data as Score['bagian'][number],
          ])
        );
        const orderedIds = Array.isArray(data.bagianIds)
          ? (data.bagianIds as string[])
          : [];
        rawScore = {
          ...projectData,
          bagian: orderedIds
            .map((id) => sectionById.get(id))
            .filter((section): section is Score['bagian'][number] => Boolean(section)),
        };
      } else {
        knownInlineProjectIds.add(projectDoc.id);
        rawScore = projectData;
      }

      const updatedAt =
        typeof data.updatedAt?.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : undefined;
      const score = migrateScoreToCurrentVersion({
        ...rawScore,
        id: projectDoc.id,
        ...(updatedAt ? { diperbarui: updatedAt } : {}),
      });
      return score;
    })
  );

  memoryListCache = { uid, timestamp: now, scores };
  return scores;
}

export async function deleteScoreFromFirestore(uid: string, scoreId: string): Promise<void> {
  await pendingScoreWrites.get(`${uid}/${scoreId}`)?.catch(() => undefined);
  const wasInline = knownInlineProjectIds.has(scoreId);
  knownInlineProjectIds.delete(scoreId);
  const projectRef = getProjectRef(uid, scoreId);

  if (!wasInline) {
    const sections = await getDocs(collection(projectRef, 'bagian'));
    if (sections.size > 0) {
      const batch = writeBatch(getFirestoreDb());
      sections.docs.forEach((sectionDoc) => batch.delete(sectionDoc.ref));
      batch.delete(projectRef);
      await batch.commit();
      if (memoryListCache && memoryListCache.uid === uid) {
        memoryListCache.scores = memoryListCache.scores.filter((s) => s.id !== scoreId);
      }
      return;
    }
  }

  await deleteDoc(projectRef);
  if (memoryListCache && memoryListCache.uid === uid) {
    memoryListCache.scores = memoryListCache.scores.filter((s) => s.id !== scoreId);
  }
}

export async function deleteUserScoresFromFirestore(uid: string): Promise<void> {
  assertValidDocumentId(uid);
  invalidateFirestoreScoresCache();
  knownInlineProjectIds.clear();
  const pendingWrites = [...pendingScoreWrites.entries()]
    .filter(([key]) => key.startsWith(`${uid}/`))
    .map(([, write]) => write.catch(() => undefined));
  await Promise.all(pendingWrites);
  const db = getFirestoreDb();
  const projects = await getDocs(collection(db, 'users', uid, 'projects'));
  for (const projectDoc of projects.docs) {
    await deleteScoreFromFirestore(uid, projectDoc.id);
  }

  const userRef = doc(db, 'users', uid);
  if ((await getDoc(userRef)).exists()) await deleteDoc(userRef);
}
