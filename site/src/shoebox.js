import { shoebox, bin, paintBack, bothSides, linkTo, fileName } from "./cards.js";
import { PLACES } from "./afternoons.js";
import { shortDate, tallyWords } from "./words.js";

const $ = (id) => document.getElementById(id), dialog = $("shoebox"), urls = new Map();
const picture = (card) => { if (!urls.has(card.id)) urls.set(card.id, URL.createObjectURL(card.front)); return urls.get(card.id); };
const name = (card) => `${PLACES[card.place]}, ${shortDate(card.date)}, ${card.warm} minutes`;

export async function openShoebox() {
  const cards = await shoebox();
  dialog.innerHTML = `<header><h2>The shoebox</h2><button class="line" type="button" data-do="close">Lid on</button></header>
    ${cards.length ? `<div class="spread">${cards.map((c, i) => `<button type="button" data-card="${i}" style="--lean:${((c.id % 7) - 3) * 0.55}deg"><img src="${picture(c)}" alt="${name(c)}">${tallyWords(c.tally) ? `<small>${tallyWords(c.tally)}</small>` : ""}</button>`).join("")}</div>` : `<p>Empty, apart from some string. At the end of an afternoon you can keep a postcard of it, and it goes in here.</p>`}`;
  dialog.onclick = (ev) => {
    const b = ev.target.closest("button");
    if (b?.dataset.do === "close") dialog.close();
    if (b?.dataset.card) showCard(cards[+b.dataset.card]);
  };
  if (!dialog.open) dialog.showModal();
}

/** One card, both sides. */
export function showCard(card) {
  dialog.innerHTML = `<header><h2>${PLACES[card.place]}, ${shortDate(card.date)}</h2><button class="line" type="button" data-do="close">Lid on</button></header>
    <div class="sides"><img src="${picture(card)}" alt="${name(card)}"></div>
    <div class="row"><button class="plain" type="button" data-do="save">Save the picture</button><button class="line" type="button" data-do="link">${navigator.share ? "Send it" : "Copy a link to this afternoon"}</button><button class="line" type="button" data-do="all">All the cards</button><button class="line quiet" type="button" data-do="bin">Bin it</button></div>`;
  const back = paintBack(card);
  back.setAttribute("role", "img");
  back.setAttribute("aria-label", `The back. ${card.back.lines.join(" ")}`);
  dialog.querySelector(".sides").append(back);
  let sure = false;
  dialog.onclick = async (ev) => {
    const b = ev.target.closest("button"), act = b?.dataset.do;
    if (act === "close") dialog.close();
    if (act === "all") openShoebox();
    if (act === "save") { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(await bothSides(card)), download: fileName(card) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    if (act === "link") {
      const url = linkTo(card), files = [new File([await bothSides(card)], fileName(card), { type: "image/jpeg" })];
      try { if (navigator.share) await navigator.share(navigator.canShare?.({ files }) ? { files, url } : { url }); else { await navigator.clipboard.writeText(url); b.textContent = "Copied"; } } catch (error) { if (error.name !== "AbortError") b.textContent = "That didn't work"; }
    }
    if (act === "bin") { if (!sure) { sure = true; b.textContent = "Really bin it"; } else { await bin(card.id); openShoebox(); } }
  };
  if (!dialog.open) dialog.showModal();
}
