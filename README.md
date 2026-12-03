# UCM — Update Compliance Manager

Tool operasional untuk mengimpor **WSUS Computers Tabular Report**, menghitung status compliance Windows Update, menyimpan history ke PostgreSQL, dan mengunduh laporan standar (format WU-COMP).

## Stack

- `apps/web` — Next.js + TypeScript + Tailwind
- `apps/api` — NestJS + TypeScript + Prisma
- `packages/compliance` — domain rules (Compliant / Non-compliant / Exception)
- PostgreSQL
- Docker: DB only di development, full stack di production

## Arsitektur singkat

```
Excel WSUS (adapter) → API parse → domain compliance → PostgreSQL snapshot
                                              ↘ generate laporan Excel standar
```

## Development (DB Docker / atau Postgres lokal)

### 1) Database

Opsi A — Docker (disarankan di mesin lokal Anda):

```bash
docker compose -f docker-compose.dev.yml up -d
```

Opsi B — Postgres lokal dengan user/db `ucm` / password `ucm`.

### 2) Environment

```bash
cp .env.example .env
# pastikan DATABASE_URL mengarah ke Postgres
```

### 3) Install & migrate

```bash
pnpm install
pnpm --filter @ucm/compliance build
pnpm --filter @ucm/api prisma:generate
pnpm --filter @ucm/api exec prisma migrate deploy
```

### 4) Jalankan API + Web

Terminal 1:

```bash
pnpm --filter @ucm/api start:dev
```

Terminal 2:

```bash
pnpm --filter @ucm/web dev
```

- Web: http://localhost:3848  
- API: http://localhost:3847/api/reports  

### 5) Uji import

Upload `samples/computers-tabular-sample.xlsx` (atau export Tabular Report dari WSUS Anda) di dashboard.

## Production (full Docker)

```bash
cp .env.example .env
docker compose up -d --build
```

Services:

- `db` — Postgres
- `api` — NestJS `:3847`
- `web` — Next.js `:3848`

## MVP Fase 1

- [x] Upload Computers Tabular Report (`.xlsx`)
- [x] Parse Needed / Installed / Failed / No Status
- [x] Simpan snapshot compliance ke PostgreSQL
- [x] Preview hasil di UI
- [x] Download laporan standar
- [x] History report tersimpan

Belum termasuk: auth kompleks, integrasi WSUS API, Update Report detail.
