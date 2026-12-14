// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

let timer: number | undefined;

export function showLoadingOverlay() {
  timer ??= window.setTimeout(() => {
    document.querySelector('.js-loading-overlay')?.classList.add('loading-overlay--visible');
  }, 5000);
}

export function hideLoadingOverlay() {
  window.clearTimeout(timer);
  timer = undefined;
  document.querySelector('.js-loading-overlay')?.classList.remove('loading-overlay--visible');
}
