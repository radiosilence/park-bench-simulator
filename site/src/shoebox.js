import { shoebox, bin, paintBack, bothSides, linkTo, fileName } from "./cards.js";
import { PLACES } from "./afternoons.js";
import { shortDate, tallyWords, escaped } from "./words.js";
import { recall } from "./store.js";
import { CAST, byId } from "./sim/cast.js";
import { GIFT_ICONS } from "./icons.js";
import { giftWords, standing } from "./birdwords.js";

const $ = (id) => document.getElementById(id), dialog = $("shoebox"), urls = new Map();
const picture = (card) => { if (!urls.has(card.id)) urls.set(card.id, URL.createObjectURL(card.front)); return urls.get(card.id); };
const name = (card) => escaped(`${PLACES[card.place]}, ${shortDate(card.date)}, ${card.warm + card.after} minutes`), tally = (card) => escaped(tallyWords(card.tally));
const forget = (id) => { URL.revokeObjectURL(urls.get(id)); urls.delete(id); };
dialog.addEventListener("close", () => { if (dialog.open) return; dialog.innerHTML = ""; for (const id of [...urls.keys()]) forget(id); });

/** The birds that have eaten out of your hand, near enough, and the tin of things the crows have brought. */
function birds() {
  const { known = {}, tin = [] } = recall("birds", {}), met = CAST.filter((b) => known[b.id]?.n);
  if (!met.length) return "";
  const kept = tin.reduce((all, { k, by }) => { const key = `${k} ${by}`; all.set(key, { k, by, n: (all.get(key)?.n ?? 0) + 1 }); return all; }, new Map());
  return `<section class="tin"><div><h3>Who comes</h3><ul>${met.map((b) => `<li><b>${b.name}</b>, ${b.kind}, ${PLACES[b.place]}. ${standing(known[b.id].t).replace(/^./, (c) => c.toUpperCase())}. <span>${b.seen.replace(/^./, (c) => c.toUpperCase())}. ${b.habit}</span></li>`).join("")}</ul></div>
    ${kept.size ? `<div><h3>The tin</h3><ul class="things">${[...kept.values()].map(({ k, by, n }) => `<li>${GIFT_ICONS[k]}<span>${giftWords(k).replace(/^./, (c) => c.toUpperCase())}${n > 1 ? `, ${n} of them` : ""}, from ${byId[by].name}</span></li>`).join("")}</ul></div>` : ""}</section>`;
}

export async function openShoebox() {
  const cards = await shoebox();
  dialog.innerHTML = `<header><h2>The shoebox</h2><button class="line" type="button" data-do="close">Lid on</button></header>
    ${cards.length ? `<div class="spread">${cards.map((c, i) => `<button type="button" data-card="${i}" style="--lean:${((c.id % 7) - 3) * 0.55}deg"><img src="${picture(c)}" alt="${name(c)}">${tally(c) ? `<small>${tally(c)}</small>` : ""}</button>`).join("")}</div>` : `<p>Empty, apart from some string. At the end of an afternoon you can keep a postcard of it, and it goes in here.</p>`}${birds()}`;
  dialog.onclick = (ev) => {
    const b = ev.target.closest("button");
    if (b?.dataset.do === "close") dialog.close();
    if (b?.dataset.card) showCard(cards[+b.dataset.card]);
  };
  if (!dialog.open) dialog.showModal();
}

/** One card, both sides. */
export function showCard(card) {
  dialog.innerHTML = `<header><h2>${escaped(`${PLACES[card.place]}, ${shortDate(card.date)}`)}</h2><button class="line" type="button" data-do="close">Lid on</button></header>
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
    if (act === "bin") { if (!sure) { sure = true; b.textContent = "Really bin it"; } else { await bin(card.id); forget(card.id); openShoebox(); } }
  };
  if (!dialog.open) dialog.showModal();
}
