/* ============================================================
   Ant Colony Tycoon — icons.js
   Inline SVG icons instead of emoji. Emoji are a trap here: a
   headless preview (and plenty of Android/Linux embeds) has no
   emoji font and renders tofu boxes, and they never match the
   painted art anyway. These are tiny, themeable and always draw.
   ============================================================ */
(function () {
  const ACT = window.ACT;

  const wrap = (vb, body, cls) =>
    '<svg class="ic ' + (cls || '') + '" viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" ' +
    'aria-hidden="true" focusable="false">' + body + '</svg>';

  const I = (ACT.icons = {
    leaf: wrap('0 0 24 24',
      '<path d="M20.5 3.2C11 2.4 4.2 6.6 3.4 13.4c-.4 3.3.8 5.9 2.5 7.4l1.7-1.7c-1.2-1.2-2-3-1.7-5.4C6.5 8.6 11.5 5.2 19 5.4Z" fill="#3f7a2c"/>' +
      '<path d="M20.5 3.2C21.6 12.9 17 19.4 9.6 20.4c-1.6.2-3-.1-4.1-.6C10 13 14.6 7.4 20.5 3.2Z" fill="#6fbf4a"/>' +
      '<path d="M20.5 3.2C14.6 7.4 10 13 5.5 19.8c-.5-.3-.9-.6-1.3-1C9 11.4 14 6.3 20.5 3.2Z" fill="#2c5c1e" opacity=".55"/>'),

    shroom: wrap('0 0 24 24',
      '<path d="M9.4 12.6h5.2l-.5 6.2c-.1 1.5-.9 2.4-2.1 2.4s-2-.9-2.1-2.4Z" fill="#f0e2cc"/>' +
      '<path d="M12 13.4c1 0 1.9.2 2.6.5l-.5 5.9c-.1 1-.5 1.7-1.1 2.1Z" fill="#c8b193"/>' +
      '<path d="M3.2 12.9C3.2 7.7 7.1 3.6 12 3.6s8.8 4.1 8.8 9.3c0 1-1.4 1.4-3.1 1.4H6.3c-1.7 0-3.1-.4-3.1-1.4Z" fill="#c2521f"/>' +
      '<path d="M3.2 12.9C3.2 7.7 7.1 3.6 12 3.6c-1.9 2.4-3.2 6-3.4 10.7H6.3c-1.7 0-3.1-.4-3.1-1.4Z" fill="#e8763f"/>' +
      '<g fill="#faeed6"><ellipse cx="8" cy="8.6" rx="1.9" ry="1.6"/><ellipse cx="14.4" cy="7.2" rx="1.5" ry="1.3"/>' +
      '<ellipse cx="17.4" cy="11" rx="1.2" ry="1"/><ellipse cx="11.2" cy="11.4" rx="1.1" ry=".9"/></g>'),

    dew: wrap('0 0 24 24',
      '<path d="M12 2.2c3.6 4.6 6.6 8.3 6.6 11.6a6.6 6.6 0 0 1-13.2 0C5.4 10.5 8.4 6.8 12 2.2Z" fill="#e8961a"/>' +
      '<path d="M12 4.6c2.8 3.7 5.1 6.7 5.1 9.2a5.1 5.1 0 0 1-10.2 0c0-2.5 2.3-5.5 5.1-9.2Z" fill="#ffc247"/>' +
      '<path d="M9.6 9.4c.9-1.4 1.7-2.5 1.7-3.4 0-.5-.6-.4-1 .1-1.2 1.7-2.6 3.6-2.9 5.4-.2 1 .9 1.2 1.4.3Z" fill="#fff3c8"/>' +
      '<ellipse cx="14.6" cy="16.4" rx="1.5" ry="1.1" fill="#fff8dd" opacity=".8"/>'),

    swords: wrap('0 0 24 24',
      '<path d="M3 3.6h3.2l11 11-2.6 2.6-11-11Z" fill="#e8e2d2"/>' +
      '<path d="M21 3.6h-3.2l-11 11 2.6 2.6 11-11Z" fill="#cfc7b4"/>' +
      '<path d="M2.6 19.4 6 16l2.2 2.2-3.4 3.4a1.6 1.6 0 0 1-2.2-2.2Z" fill="#8a5a22"/>' +
      '<path d="M21.4 19.4 18 16l-2.2 2.2 3.4 3.4a1.6 1.6 0 0 0 2.2-2.2Z" fill="#8a5a22"/>'),

    video: wrap('0 0 24 24',
      '<rect x="2.4" y="6.4" width="15" height="12" rx="2.2" fill="#dff2ff"/>' +
      '<path d="M21.6 8.2v8.4l-4.2-2.6V10.8Z" fill="#9fc6e4"/>' +
      '<path d="M8.4 9.6 13.6 12.4 8.4 15.2Z" fill="#1b3f66"/>'),

    ant: wrap('0 0 24 24',
      '<g fill="#6b3d1c"><ellipse cx="17" cy="12" rx="5" ry="4"/><ellipse cx="11" cy="12" rx="3" ry="2.4"/>' +
      '<circle cx="6" cy="12" r="3.2"/></g>' +
      '<g stroke="#6b3d1c" stroke-width="1.5" stroke-linecap="round" fill="none">' +
      '<path d="M4 9.6 1.6 6.4M4 14.4 1.6 17.6M10 10 8.6 5.6M10 14 8.6 18.4M14 10 15.6 5.6M14 14 15.6 18.4"/></g>'),

    trophy: wrap('0 0 24 24',
      '<path d="M7 3h10v6a5 5 0 0 1-10 0Z" fill="#ffd166"/>' +
      '<path d="M7 4H4v2a4 4 0 0 0 3.4 3.9ZM17 4h3v2a4 4 0 0 1-3.4 3.9Z" fill="#e8a730"/>' +
      '<path d="M10.6 13.4h2.8V17h-2.8ZM7.6 17h8.8v3H7.6Z" fill="#c98a2a"/>'),

    warn: wrap('0 0 24 24',
      '<path d="M12 2.8 22.6 21H1.4Z" fill="#ffb03a"/>' +
      '<path d="M11 8.6h2v6.4h-2ZM11 16.6h2v2.2h-2Z" fill="#3b2200"/>'),

    box: wrap('0 0 24 24',
      '<path d="M2.6 7.4 12 3.2l9.4 4.2v9.2L12 20.8 2.6 16.6Z" fill="#c8925c"/>' +
      '<path d="M2.6 7.4 12 11.6v9.2L2.6 16.6Z" fill="#9a6c3c"/>' +
      '<path d="M12 11.6 21.4 7.4v9.2L12 20.8Z" fill="#e0aa72"/>' +
      '<path d="M7 5.3 16.6 9.5v3L7 8.3Z" fill="#7fd0ff" opacity=".85"/>')
  });

  /* Sized copy for inline use in a text run. */
  I.at = function (kind, px, style) {
    return I[kind].replace('<svg ',
      '<svg width="' + px + '" height="' + px + '" style="vertical-align:-' +
      Math.round(px * .16) + 'px;' + (style || '') + '" ');
  };
})();
