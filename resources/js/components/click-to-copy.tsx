// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import * as React from 'react';
import BigButton from './big-button';

export default function ClickToCopy({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = React.useState<'ready' | 'copied' | 'manual'>('ready');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return <>
    <BigButton
      extraClasses={['click-to-copy']}
      icon={status === 'copied' ? 'fas fa-check' : 'fas fa-link'}
      text={status === 'copied' ? '链接已复制' : label}
      props={{ 'aria-live': 'polite', onClick: copy }}
    />
    {status === 'manual' && <label className='click-to-copy__manual'>
      请手动复制链接
      <input readOnly value={value} onFocus={event => event.currentTarget.select()} />
    </label>}
  </>;
}
