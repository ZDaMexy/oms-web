"""Use a throw-away Git repository to exercise both release input checks."""
import hashlib
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest

from build_inputs import committed_hashes, tracked_inputs

checked_build = runpy.run_path(str(Path(__file__).with_name('build-production.py')))['checked_build']


class BuildInputsTest(unittest.TestCase):
    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.root)

    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.git('init', '-q', '--template=')
        self.git('config', 'core.autocrlf', 'false')
        self.text = 'resources/js/谱面 links.ts'
        self.binary = 'resources/fonts/fixture.woff2'
        self.files = {self.text: b'first\r\nsecond\r\n', self.binary: b'\0\xff\r\n\0blob 3\nabc\n', 'tsconfig.json': b''}
        (self.root / '.gitattributes').write_bytes(b'*.ts text eol=crlf\n*.woff2 -text\n')
        for name, data in self.files.items():
            path = self.root / name
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(data)
        self.git('add', '--', '.gitattributes', *self.files)
        self.git('-c', 'user.name=QA', '-c', 'user.email=qa@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture')
        self.revision = self.git('rev-parse', 'HEAD').decode().strip()
        self.expected = {name: hashlib.sha256(self.git('show', 'HEAD:' + name)).hexdigest() for name in self.files}

    def test_clean_filters_binary_and_unusual_names(self):
        self.assertCountEqual(tracked_inputs(self.root), self.files)
        self.assertNotEqual(self.expected[self.text], hashlib.sha256(self.files[self.text]).hexdigest())
        self.assertEqual(self.expected[self.binary], hashlib.sha256(self.files[self.binary]).hexdigest())
        result = committed_hashes(self.root, self.files, verify_checkout=True)
        self.assertEqual(result, self.expected)
        self.assertEqual(list(result), list(self.files))

    def test_working_change_and_staged_deletion(self):
        (self.root / self.text).write_bytes(b'different\r\n')
        with self.assertRaisesRegex(ValueError, 'differs from commit'):
            committed_hashes(self.root, self.files, verify_checkout=True)
        self.git('rm', '-q', '--cached', '--', self.binary)
        with self.assertRaisesRegex(ValueError, 'input list'):
            committed_hashes(self.root, tracked_inputs(self.root))

    def test_only_a_successful_matching_receipt_is_accepted(self):
        path = self.root / 'artifacts/production/compiled-inputs.json'
        path.parent.mkdir(parents=True)
        assets = {'public/assets/test.js': hashlib.sha256(b'ok').hexdigest()}
        receipt = {'passed': True, 'inputs': self.expected, 'assets': assets}
        raw = json.dumps(receipt, indent=2).encode()
        path.write_bytes(raw)
        self.assertEqual(checked_build(self.root, self.revision), (assets, hashlib.sha256(raw).hexdigest()))
        for change in ({'passed': False}, {'passed': 'false'}, {'inputs': {**self.expected, self.text: '0' * 64}},
                       {'inputs': {self.binary: self.expected[self.binary]}}):
            with self.subTest(change=change):
                path.write_bytes(json.dumps({**receipt, **change}).encode())
                with self.assertRaises(ValueError):
                    checked_build(self.root, self.revision)

    def test_compile_does_not_relabel_an_existing_receipt(self):
        scripts = self.root / 'scripts'
        scripts.mkdir()
        for name in ('compile-production.py', 'build_inputs.py'):
            shutil.copyfile(Path(__file__).with_name(name), scripts / name)
        receipt = self.root / 'artifacts/production/compiled-inputs.json'
        receipt.parent.mkdir(parents=True)
        old = json.dumps({'passed': False, 'inputs': self.expected, 'assets': {'app.js': 'old'}}).encode()
        receipt.write_bytes(old)
        result = subprocess.run([sys.executable, '-OO', '-B', str(scripts / 'compile-production.py'), '--record-existing'],
                                cwd=self.root, capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('--record-existing', result.stderr)
        self.assertEqual(receipt.read_bytes(), old)
        self.assertEqual(list(receipt.parent.iterdir()), [receipt])


if __name__ == '__main__':
    unittest.main()
