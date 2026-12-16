# Spesifikasi Keamanan Firestore & TDD — Laras Etam v3.0

## 1. Data Invariants
1. **Isolasi Kepemilikan Mutlak**: Semua dokumen di bawah `/users/{uid}` (profil, `projects`, `bagian`, `settings`, `perangkat`) hanya dapat dibaca dan ditulis oleh pemilik terautentikasi (`request.auth.uid == uid`) dengan email terverifikasi (`request.auth.token.email_verified == true`).
2. **Integritas Relasi Subkoleksi (Master Gate)**: Dokumen `/users/{uid}/projects/{projectId}/bagian/{bagianId}` hanya boleh dibuat, dibaca, atau diubah jika dokumen induk `/users/{uid}/projects/{projectId}` benar-benar ada (`exists(...)`) dan `projectId` cocok.
3. **Anti-Shadow-Update**: Setiap `create` dan `update` wajib lolos `hasOnly(...)` dan helper `isValid[Entity](incoming())`. Field bayangan seperti `isAdmin`, `role`, atau `extraFlag` selalu ditolak (`PERMISSION_DENIED`).
4. **Integritas Temporal & Imutabilitas**: `createdAt == request.time` saat `create`, dan tidak boleh berubah saat `update` (`incoming().createdAt == existing().createdAt`). `updatedAt == request.time` pada setiap penulisan.
5. **Pencegahan ID Poisoning & Resource Exhaustion**: Semua parameter ID (`uid`, `projectId`, `bagianId`, `docId`, `perangkatId`, `shareId`) divalidasi dengan `^[a-zA-Z0-9_\-]+$` dan panjang `<= 128`. String memiliki batas panjang eksplisit dan array dibatasi ukuran maksimalnya.
6. **Berbagi Baca-Saja (OPSIONAL F21.1)**: `/shared/{shareId}` hanya mengizinkan `get` publik jika `isPublic == true`, melarang `list` agar tidak bisa di-scrape, dan mengunci penulisan/penghapusan ke `ownerUid == request.auth.uid` yang terverifikasi.

## 2. "Dirty Dozen" Attack Payloads
1. **Cross-Tenant Project Read**: Akun B membaca `/users/uidA/projects/proj1` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Project Write**: Akun B menulis `/users/uidA/projects/proj1` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Pengguna dengan `email_verified: false` mencoba membuat `/users/uidA/projects/proj1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: Mengirim `{ uid: "uidA", role: "admin", createdAt: serverTimestamp, updatedAt: serverTimestamp }` ke `/users/uidA` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Project**: Menambahkan field tak dikenal `isVerified: true` ke `/users/uidA/projects/proj1` -> `PERMISSION_DENIED`.
6. **Client-Forged Timestamp**: Mengirim `createdAt: new Date(0)` atau `updatedAt: "2020-01-01"` alih-alih `request.time` -> `PERMISSION_DENIED`.
7. **Immutable `createdAt` Tampering**: Mengubah `createdAt` pada operasi `update` proyek -> `PERMISSION_DENIED`.
8. **Invalid Enum Value**: Mengirim `laras: "diatonis"` atau `notasi: "midi"` ke proyek -> `PERMISSION_DENIED`.
9. **Oversized Title (Denial of Wallet)**: Mengirim `judul` sepanjang 500 karakter (>200) -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Mengirim `projectId` berisi karakter tidak valid (`../hack` atau panjang >128) -> `PERMISSION_DENIED`.
11. **Orphaned Subcollection Chunk**: Menulis `/users/uidA/projects/nonExistent/bagian/b1` saat proyek induk tidak ada -> `PERMISSION_DENIED`.
12. **Shared Score Hijack / Scraping**: Akun B menjalankan `list` pada `/shared` atau mengubah `ownerUid` dokumen `/shared/s1` milik Akun A -> `PERMISSION_DENIED`.
