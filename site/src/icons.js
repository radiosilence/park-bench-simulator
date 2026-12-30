// Flat drawings for the margin, cut from the same few papers as the view.
const wrap = (body, box = "0 0 46 40") => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  orange: wrap(`<circle cx="21" cy="21" r="13" fill="#f08a24"/><path d="M21 8a13 13 0 0 1 0 26 17 17 0 0 0 0-26" fill="#b8602a"/><path d="M33 31c5-1 8-4 9-8 2 6-2 12-9 12-4 0-3-4 0-4" fill="#f6dba8"/><circle cx="19" cy="12" r="1.4" fill="#5c7a3c"/>`),
  tea: wrap(`<path d="M11 13h13v22H11z" fill="#c9473a"/><path d="M20 13h4v22h-4z" fill="#8a3440"/><path d="M12 7h11l1 6H11z" fill="#efe2c4"/><path d="M14 2h7v5h-7z" fill="#24384c"/><path d="M28 23h12l-2 12h-8z" fill="#efe2c4"/><path d="M36 23h4l-2 12h-3z" fill="#a9b0aa"/><path d="M29 23h10v2H29z" fill="#b9722f"/>`),
  crossword: wrap(`<path d="M9 5h25v31H9z" fill="#efe2c4"/><path d="M12 8h5v5h-5zM22 8h5v5h-5zM17 13h5v5h-5zM27 13h4v5h-4zM12 18h5v5h-5zM22 18h5v5h-5z" fill="#24384c"/><path d="M12 27h19v1.6H12zM12 31h13v1.6H12z" fill="#9aa4a6"/><path d="M41 12l-9 19-3 2 1-4 8-18z" fill="#e0a32e"/>`),
  chapter: wrap(`<path d="M3 10h40v24H3z" fill="#3f7f86"/><path d="M5 8c7-2 13-1 18 2v22c-5-3-11-4-18-2z" fill="#fffaf0"/><path d="M41 8c-7-2-13-1-18 2v22c5-3 11-4 18-2z" fill="#e6dcc2"/><path d="M9 14l10 1M9 19l10 1M9 24l8 1M27 15l10-1M27 20l10-1M27 25l7-1" stroke="#9aa4a6" stroke-width="1.5"/>`),
  doze: wrap(`<ellipse cx="23" cy="28" rx="21" ry="7" fill="#dfc48a"/><path d="M12 27c0-11 3-17 11-17s11 6 11 17c-6 3-16 3-22 0" fill="#ecd6a0"/><path d="M12 22h22l.3 5c-7 3-15.600 3-22.600 0z" fill="#a8483a"/><path d="M28 11c4 2 6 7 6 16-2 1-4 1.600-7 2 2-6 3-12 1-18" fill="#24384c" opacity=".35"/>`),
  bench: `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M17 33l-5-7h10z" fill="#fbf7ec"/><circle cx="17" cy="15" r="13.500" fill="#fbf7ec"/><path d="M9 10h16v2.200H9zM9 13.400h16v2.200H9zM8 17h18v2.400H8zM10 19h2v4h-2zM22 19h2v4h-2z" fill="#24384c"/></svg>`,
};
