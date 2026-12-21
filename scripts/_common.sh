#!/bin/bash

#=================================================
# COMMON VARIABLES AND HELPERS
#=================================================

# Kaynak kodun çekildiği repo (eski adı personal-linktree_ynh; GitHub eski adresi de yönlendirir)
source_repo="https://github.com/rraeyz/kunye_ynh.git"
source_branch="main"

# Kaynak kodu GitHub'dan çekip install_dir'e kopyalar.
# install_dir'deki docker-compose.yml şablondan yeniden üretildiği için korunmaz.
fetch_app_source() {
    local tmp_dir
    [ -n "${install_dir:-}" ] || ynh_die --message="install_dir tanımlı değil"
    tmp_dir=$(mktemp -d)

    # --quiet: git ilerleme mesajlarını stderr'e yazar, YunoHost bunları "Warning" olarak gösteriyordu
    git clone --quiet --depth 1 --branch "$source_branch" "$source_repo" "$tmp_dir/src"
    rm -rf "$tmp_dir/src/.git"
    # Repodaki docker-compose.yml düz Docker kurulumu içindir; YunoHost kendi dosyasını conf/ şablonundan
    # üretir. Kopyalanırsa üretilen dosyanın üstüne yazıp "manually modified" uyarısına yol açıyordu.
    rm -f "$tmp_dir/src/docker-compose.yml"

    mkdir -p "$install_dir"
    # Eski dosyaları temizle (silinen dosyalar build'e karışmasın), sonra yenisini kopyala
    find "$install_dir" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
    cp -a "$tmp_dir/src/." "$install_dir/"

    rm -rf "$tmp_dir"
}

# Uygulama /api/health'e yanıt verene kadar bekler (en fazla ~3 dakika)
wait_for_app() {
    local i
    for i in $(seq 1 90); do
        if curl --silent --fail --max-time 3 "http://127.0.0.1:$port/api/health" > /dev/null; then
            return 0
        fi
        sleep 2
    done
    ynh_print_warn --message="Uygulama 3 dakika içinde yanıt vermedi. Logları kontrol edin: docker logs $app"
    return 0
}

# Günlük database yedeği (cron). Çalışan SQLite dosyası cp/cat ile değil, container içindeki
# db-backup.js (SQLite çevrimiçi yedekleme API'si) ile tutarlı şekilde kopyalanır.
# Yedekler $data_dir/backup altında, son 7 gün saklanır.
setup_backup_cron() {
    mkdir -p "$data_dir/backup"
    cat > "/etc/cron.daily/$app-backup" << EOF2
#!/bin/bash
set -e
stamp=\$(date +%Y%m%d)
docker exec $app node /app/db-backup.js /app/prisma/backups/db-\$stamp.db
mv -f "$data_dir/prisma/backups/db-\$stamp.db" "$data_dir/backup/db-\$stamp.db"
find "$data_dir/backup" -name "db-*.db" -mtime +7 -delete
EOF2
    chmod +x "/etc/cron.daily/$app-backup"
}

# YunoHost yedeği için database'in tutarlı anlık kopyasını $data_dir/prisma/backup-snapshot.db'ye alır.
# Docker kullanılamazsa WAL içindeki kayıtları da SQLite üzerinden al.
snapshot_database() {
    local snapshot="$data_dir/prisma/backup-snapshot.db"
    local source_db="$data_dir/prisma/dev.db"
    if [ ! -s "$source_db" ]; then
        echo "Kaynak veritabanı yok veya boş: $source_db" >&2
        return 1
    fi
    local candidate="backup-snapshot-$$.db"
    if docker exec "$app" node /app/db-backup.js "/app/prisma/$candidate" 2>/dev/null &&
        [ -s "$data_dir/prisma/$candidate" ]; then
        mv -f "$data_dir/prisma/$candidate" "$snapshot" || return 1
        return 0
    fi
    rm -f "$data_dir/prisma/$candidate"
    echo "Docker yedeği alınamadı, SQLite ile yeniden deneniyor." >&2
    python3 - "$source_db" "$snapshot" <<'PY'
import os
import sqlite3
import sys
import tempfile
import time
from contextlib import closing
from pathlib import Path

source, target = map(Path, sys.argv[1:])
deadline = time.monotonic() + 120

def check_timeout(status, remaining, total):
    if time.monotonic() > deadline:
        raise TimeoutError("SQLite yedekleme süresi aşıldı")

with tempfile.TemporaryDirectory(dir=target.parent) as folder:
    tmp = Path(folder) / "snapshot.db"
    with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        with closing(sqlite3.connect(tmp)) as out:
            db.backup(out, pages=256, progress=check_timeout)
            if out.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise RuntimeError("Yedek bütünlük kontrolünden geçemedi")
    os.chmod(tmp, 0o600)
    os.replace(tmp, target)
PY
}
