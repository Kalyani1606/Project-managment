# Project Hub — PostgreSQL Setup & University Linux Migration Guide

Project Hub is configured with **PostgreSQL** via Prisma (`prisma/schema.prisma`) and portable SQL migrations (`prisma/migrations/`).

---

## 1. Local Windows PostgreSQL Configuration

- **Engine**: PostgreSQL 19 (`localhost:5432`)
- **Database**: `projecthub` (`UTF8`)
- **Dedicated Role**: `projecthub_user` (credentials stored only in gitignored `.env`)
- **Initial Migration**: `prisma/migrations/20261206033229_init_postgresql/migration.sql`
- **Legacy Backup**: `prisma/dev.db` was preserved untouched; all records were migrated non-destructively into PostgreSQL.

Useful scripts in `Project-managment/`:
```bash
npm run prisma:generate       # Regenerate Prisma Client after schema edits
npm run prisma:migrate:dev    # Create & apply a new migration in local development
npm run prisma:migrate:deploy # Apply committed migrations cleanly in production
npm run prisma:studio         # Open Prisma Studio UI against PostgreSQL
```

---

## 2. Migrating to Your University Linux Server

### Step A — Install PostgreSQL & Create Role/DB on Linux (Ubuntu/Debian example)
```bash
sudo apt update && sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable --now postgresql

sudo -u postgres psql <<'EOF'
CREATE USER projecthub_user WITH PASSWORD 'REPLACE_WITH_STRONG_LINUX_PASSWORD';
CREATE DATABASE projecthub OWNER projecthub_user ENCODING 'UTF8';
GRANT ALL PRIVILEGES ON DATABASE projecthub TO projecthub_user;
EOF
```

### Step B — Deploy Code & Configure `.env` on Linux
```bash
git clone https://github.com/Kalyani1606/Project-managment.git
cd Project-managment
npm ci
cp .env.example .env
```

Edit `.env` (`chmod 600 .env`) and set the Linux `DATABASE_URL`:
```env
DATABASE_URL="postgresql://projecthub_user:REPLACE_WITH_STRONG_LINUX_PASSWORD@127.0.0.1:5432/projecthub?schema=public"
```

### Step C — Choose Fresh Setup OR Full Data Transfer from Windows

#### Option 1: Clean Schema + Seed Data (recommended if starting fresh)
```bash
npx prisma generate
npx prisma migrate deploy
npm run seed
```

#### Option 2: Transfer All Existing Windows Data to Linux (`pg_dump` / `pg_restore`)
1. **On Windows** (non-destructive export using `--no-owner --no-privileges` for cross-OS portability):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\export-postgres-backup.ps1
   ```
   Copy the generated `backups\projecthub_*.dump` file to Linux (`scp`).

2. **On Linux**:
   ```bash
   pg_restore --no-owner --no-privileges -U projecthub_user -h 127.0.0.1 -d projecthub projecthub_*.dump
   npx prisma generate
   npx prisma migrate deploy
   ```

### Step D — Build & Start on Linux
```bash
npm run build
npm run start
```
