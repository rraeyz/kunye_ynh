"""Run with python3 tests/test_snapshot.py. No running Docker or YunoHost needed."""
import sqlite3
import subprocess
import tempfile
import unittest
from pathlib import Path


class SnapshotTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="kunye test ")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        directory = self.root / "prisma"
        directory.mkdir()
        self.db = directory / "dev.db"
        self.snapshot = directory / "backup-snapshot.db"

    def backup(self, docker="return 1"):
        return subprocess.run(
            ["bash", "-ec", """
            source scripts/_common.sh
            data_dir=$1
            app=kunye
            docker() { """ + docker + """; }
            snapshot_database
            """, "test", str(self.root)],
            cwd=Path(__file__).resolve().parents[1], capture_output=True, timeout=10)

    def test_wal(self):
        db = sqlite3.connect(self.db)
        self.addCleanup(db.close)
        db.execute("pragma journal_mode=wal")
        db.execute("create table records(value)")
        db.execute("pragma wal_checkpoint(truncate)")
        db.execute("insert into records values(42)")
        db.commit()
        db.execute("insert into records values(99)")
        for docker in ["return 1", "return 0", 'echo partial > "$data_dir/prisma/${5##*/}"; return 1']:
            result = self.backup(docker)
            self.assertEqual(result.returncode, 0, result.stderr)
            copy = sqlite3.connect(self.snapshot)
            self.assertEqual(copy.execute("select * from records").fetchall(), [(42,)])
            copy.close()
            self.assertEqual(self.snapshot.stat().st_mode & 0o777, 0o600)

    def test_failed_backup_preserves_previous_snapshot(self):
        self.snapshot.write_bytes(b"previous")
        for value in [None, b"", b"damaged"]:
            if value is not None:
                self.db.write_bytes(value)
            self.assertNotEqual(self.backup().returncode, 0)
            self.assertEqual(self.snapshot.read_bytes(), b"previous")

    def test_docker_success(self):
        self.db.write_bytes(b"fixture")
        result = self.backup('echo verified > "$data_dir/prisma/${5##*/}"')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.snapshot.read_text(), "verified\n")


if __name__ == "__main__":
    unittest.main()
