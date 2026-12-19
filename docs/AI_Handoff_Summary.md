# AI Handoff Summary — DrillSim ZR

Dokumen ini adalah ringkasan konteks proyek untuk melanjutkan percakapan dengan AI lain. Histori lengkap seluruh percakapan (101 turn) tersedia di `docs/AI_Chat_Full_History.md`.

---

## 1. Ringkasan Project (`drillsim_zr`)

- **Workspace:** `C:\xampp\htdocs\drillsim_zr`
- **Backend:** Rust (`backend/`), bind ke `BACKEND_ADDR=0.0.0.0:3000` (binary debug: `backend\target\debug\drillsim-backend.exe`). Lihat `docs/config run.md` dan `docs/Update Progress.md`.
- **Frontend:** React + Vite + TypeScript + Tailwind (`frontend/`, dev server port `5173`), memanggil backend via `VITE_API_BASE_URL` di `frontend/.env`. Struktur modular per console berada di `frontend/src/components/`.
- **Desain FigCraft:** `C:\xampp\htdocs\drillsim_zr\assets\*.figcraft` — semua kanvas utama console berukuran seragam **`1024 × 576`**.

---

## 2. Penamaan & Urutan Menu Halaman Student (Final)

- Layout halaman Student menampilkan **full console saja** (header/panel tambahan di luar console dihapus) dan disesuaikan agar **tanpa scroll** (viewport-fitted).
- Urutan & penamaan final setelah seluruh rename (termasuk kode, file, dan referensi terkait):
  1. **`Surface Graphics`** *(sebelumnya: Hoisting)*
  2. **`Standpipe and Choke Manifolds`** *(sebelumnya: Choke Manifold / Manifold Screen)*
  3. **`Surface BOP Control`** *(sebelumnya: BOP / BOP Screen)*
  4. **`Remote Choke`** *(sebelumnya: Super Choke / Remote Choke Control Panel)*
  5. **`Mud Pump & Tank Line Up`** *(sebelumnya: MudPump, ditempatkan di slot Accumulator)*

---

## 3. Status Implementasi Setiap Modul

| Modul (Menu Student) | File FigCraft (`assets/`) | Folder Frontend (`frontend/src/components/`) | Status |
|---|---|---|---|
| **Remote Choke** | `Super Choke.figcraft` | `remote-choke/` | Selesai (FigCraft, OpenDesign, Frontend Student) |
| **Surface BOP Control** | `Blowout Preventer.figcraft` | `surface-bop-control/` | Selesai (FigCraft, OpenDesign, Frontend Student) |
| **Standpipe and Choke Manifolds** | `Choke Manifold.figcraft` | `standpipe-and-choke-manifolds/` | Selesai (FigCraft, OpenDesign, Frontend Student) |
| **Mud Pump & Tank Line Up** | `Mud Pump and Tank Line Up.figcraft` | `mud-pump-tank-line-up/` | Selesai (FigCraft, OpenDesign, Frontend Student) |
| **Surface Graphics** | `Surface Graphics.figcraft` | *(belum ada)* | **Desain FigCraft terbaru selesai; belum ke OpenDesign & Frontend** |

### Detail per Modul

- **Remote Choke** (`assets/Super Choke.figcraft` → `frontend/src/components/remote-choke/`):
  - Semua nilai awal dimulai dari `0` (LCD tanpa angka bayangan/ghost, jarum DP & Casing Pressure di `0`, knob ke kiri, choke position ke close, switch ke off).
  - Tuas Open/Close **spring-return** (hold klik mengarah ke open/close, dilepas kembali ke tengah).
  - Tanpa outline/kotak putih atau oranye saat tombol diklik.
  - Toggle switch menggunakan model **P2** dengan transisi smooth.
  - Knob putar Pump 1 SPM & Pump 2 SPM rentang `0–120`, mendukung drag cursor (step `1`) dan tombol `-5`/`+5` (step `5`), sinkron dengan LCD.
  - LCD 7-segment model digital tanpa ghost digits.

- **Surface BOP Control** (`assets/Blowout Preventer.figcraft` → `frontend/src/components/surface-bop-control/`):
  - Tombol 3D model referensi dengan outer border hitam dipertahankan.
  - Saat aktif/diklik: hijau untuk **OPEN**, merah untuk **CLOSE**.
  - Nilai awal seluruh LCD merah diset ke `0` (tombol tidak mengubah nilai LCD).

- **Standpipe and Choke Manifolds** (`assets/Choke Manifold.figcraft` → `frontend/src/components/standpipe-and-choke-manifolds/`):
  - Pipa merah 3D ber-flange baut sesuai referensi, termasuk sambungan manifold yang sudah dirapikan.
  - Valve hijau terang (`#00FF00`) dan abu-abu dengan outline hitam luar-dalam serta jari-jari ber-outline hitam, interaktif diklik.
  - Gambar MP 1 & MP 2 mengikuti referensi terbaru; `display_kill_line` dihapus.
  - LCD Tap 1–4 diperpanjang untuk menampung hingga 4 digit (`1000`-an) dengan font angka digital kuning.

- **Mud Pump & Tank Line Up** (`assets/Mud Pump and Tank Line Up.figcraft` → `frontend/src/components/mud-pump-tank-line-up/`):
  - Jarak pipa dan flange diperlebar mengikuti referensi.
  - Button OPEN/CLOSE diganti set steering valve ber-flange mengikuti aset Choke Manifold.
  - Transfer Pump memakai ikon pompa sentrifugal (ON hijau, OFF abu-abu gelap).
  - Popup/screen **Active Mud System** dan **Reserve Mud System** terhubung ke ikon tangki (gaya UI disamakan dengan Active Mud System).
  - Implementasi akhir mengikuti hasil edit manual user di FigCraft lalu diteruskan ke OpenDesign dan Frontend Student.

- **Surface Graphics** (`assets/Surface Graphics.figcraft`):
  - **Desain FigCraft terbaru sudah selesai dan tersimpan**, mencakup seluruh revisi:
    - **Lampu Alarm:** tersedia state **OFF** dan **ON (menyala)** merah terang dengan efek glow.
    - **Toggle Inhibit:** interaktif (OFF atas / ON bawah), model persis `switch_p2`/`switch_p1` dari `Super Choke.figcraft`.
    - **Dial Return Flow & Pit Deviation:** 3 jarum runcing (biru, hitam, merah) bertemu di tengah tanpa pivot cap; semua minor ticks dihapus (hanya major ticks).
    - **Tombol Reset:** model `btn_strokes_reset` dari `Super Choke.figcraft`, diwarnai oranye (`#EE7B08`) dengan state Default dan Pressed.
    - **12 Layar LCD:** mengikuti model `Super Choke.figcraft` dengan angka digital merah **tanpa ghost/shadow**, dan **list bingkai diubah menjadi warna putih** (gradasi putih ke abu-abu tipis di bagian atas agar tetap timbul).
    - **15 Tombol:** semuanya berbentuk tombol timbul 3D bevel abu-abu (state Default, Pressed, dan ON hijau untuk toggle); label diperbarui menjadi:
      - `Auto Drill OFF` (abu-abu)
      - `Rotary/TDS Speed` (abu-abu)
      - `Pump 1 Control - PUMP OFF` (abu-abu)
      - `Pump 2 Control - PUMP OFF` (abu-abu)
      - Label `Connect / Disconnect TDS (Push & hold - 2s)` dirapikan menjadi 2 baris.
    - **Frame preview state:** `surface_graphics_states_preview` di sebelah kanan kanvas (`x: 1060`) menampilkan berdampingan Alarm OFF/ON, Inhibit OFF/ON, Reset Default/Pressed, dan Button Default/Pressed/ON.
    - **Thumbnail kartu `Choke Line` (`card_choke_manifold`):** diambil sebagai vektor langsung dari referensi `Choke Manifold.figcraft` sesuai crop contoh, **kedua LCD PSI dihapus**, **background dibuat transparan** (`fills: []`, `strokes: []`) menyatu dengan warna kartu (`#B8B5B7`), dan pipa atas degasser diperpanjang serta disambungkan ke `choke_top_riser` memakai siku 3D `elbow_degasser_choke_tr`.
  - **Langkah berikutnya (belum dilakukan):** implementasi `Surface Graphics.figcraft` ke OpenDesign dan ke Frontend Student (`frontend/src/components/surface-graphics/` + wiring di `StudentSimulatorPage.tsx`).

---

## 4. Cara Menjalankan & Catatan Penting

- Panduan lengkap menjalankan Backend, Frontend, dan Auto-Commit ada di `docs/config run.md` dan `docs/Update Progress.md`:
  - **Backend:** `cd backend` → `cargo run -p drillsim-backend` (atau binary `.\backend\target\debug\drillsim-backend.exe`)
  - **Frontend:** `cd frontend` → `npm install` → `npm run dev -- --host 0.0.0.0` (akses `http://localhost:5173`)
  - **Auto-Commit:** `powershell -ExecutionPolicy Bypass -File .\scripts\auto-commit.ps1`
- **Peringatan Auto-Commit:** jika `scripts/auto-commit.ps1` sedang aktif, **jangan menaruh file sementara/scratch di dalam folder `C:\xampp\htdocs\drillsim_zr\`** karena akan ikut ter-commit otomatis setiap beberapa detik.
- **Jangan mengubah file `.figcraft` referensi lain** (`Super Choke.figcraft`, `Choke Manifold.figcraft`, dll.) saat mengedit console tertentu.
- **Histori lengkap percakapan:** `docs/AI_Chat_Full_History.md` (101 turn).
