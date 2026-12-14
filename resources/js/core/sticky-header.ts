// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import { fadeToggle } from 'utils/fade';

export default class StickyHeader {
  constructor() {
    $(window).on('scroll resize', this.update);
    $(document).on('turbo:load', this.update);
  }

  get headerHeight() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navbar-height'));
  }

  private readonly update = () => {
    const sticky = document.querySelector<HTMLElement>('.js-pinned-header-sticky');
    if (sticky == null) return;

    const marker = document.querySelector('.js-sticky-header');
    const visible = marker != null
      && marker.getBoundingClientRect().top < this.headerHeight + sticky.getBoundingClientRect().height;

    document.body.classList.toggle('js-header-is-pinned', window.pageYOffset > 30 || visible);
    if (marker != null) fadeToggle(sticky, visible);
  };
}
