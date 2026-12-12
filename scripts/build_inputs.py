"""Compare the front-end build inputs with Git's canonical blob bytes."""
import hashlib
import io
import subprocess

BUILD_PATHS = ('resources/js', 'resources/css', 'resources/fonts', 'package.json', 'package-lock.json', 'webpack.config.js', 'tsconfig.json', '.node-version')


def tracked_inputs(root):
    files = subprocess.check_output(['git', 'ls-files', '-z', '--', *BUILD_PATHS], cwd=root)
    return [name.decode() for name in files.split(b'\0') if name]


def committed_hashes(root, names, *, verify_checkout=False, revision='HEAD'):
    """Return SHA-256 in input order, optionally checking the checkout with Git's text filters."""
    names = list(names)
    if not names:
        raise ValueError('Missing front-end build inputs')
    # Resolve all paths from a single tree, including staged deletions that ls-files would omit.
    tree = subprocess.check_output(['git', 'ls-tree', '-rz', revision, '--', *BUILD_PATHS], cwd=root)
    blobs = {}
    for entry in tree.split(b'\0'):
        if not entry:
            continue
        meta, path = entry.split(b'\t', 1)
        mode, kind, oid = meta.split()
        if kind != b'blob' or mode == b'120000':
            raise ValueError(f'Expected a committed file: {path.decode()}')
        blobs[path.decode()] = oid
    if set(blobs) != set(names):
        raise ValueError(f'Build input list differs from commit: {sorted(set(blobs) ^ set(names))}')

    if verify_checkout:
        # Git applies path-specific clean filters such as Windows CRLF conversion.
        working = subprocess.check_output(['git', 'hash-object', '--', *names], cwd=root).splitlines()
        for name, oid in zip(names, working, strict=True):
            if blobs[name] != oid:
                raise ValueError(f'Build input differs from commit: {name}')

    ids = b''.join(blobs[name] + b'\n' for name in names)
    stream = io.BytesIO(subprocess.check_output(['git', 'cat-file', '--batch'], cwd=root, input=ids))
    result = {}
    for name in names:
        oid, kind, size = stream.readline().split()
        if oid != blobs[name] or kind != b'blob':
            raise ValueError(f'Unexpected Git object: {name}')
        # Binary fonts and other inputs can contain newlines or NULs.
        length = int(size)
        content = stream.read(length)
        if len(content) != length or stream.read(1) != b'\n':
            raise ValueError(f'Incomplete Git blob: {name}')
        result[name] = hashlib.sha256(content).hexdigest()
    if stream.read(1):
        raise ValueError('Unexpected data after Git blobs')
    return result
