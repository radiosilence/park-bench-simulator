// node pipeline/buses.mjs [folder]  fetches the timetable of every route that runs along Rushey Green from TfL and writes pipeline/buses.json.
// `folder` keeps the replies as they came, and is read instead of asking again. Then run pipeline/catford.mjs, which puts the times into the scene.
import fs from "node:fs";
import path from "node:path";
import { pack } from "../site/src/sim/buses.js";

const API = "https://api.tfl.gov.uk", folder = process.argv[2], wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Each route with the first stop of the drawn road it calls at northbound and southbound. The 75 and the 185 come from Catford Road and go back to it. */
const FOREST = ["490013282H", "490009111HN"], WHOLE = ["490015150W", "490009111HN"];
const ROUTES = { 47: WHOLE, 54: WHOLE, 75: FOREST, 136: WHOLE, 185: FOREST, 199: WHOLE, 208: WHOLE, N136: WHOLE, N199: WHOLE };
/** What the blind says for the last stop of the timetable, in the lines it is set in. */
const BLINDS = {
  "Shoreditch": "SHOREDITCH", "Catford Garage": "CATFORD|GARAGE", "Plumstead Road / Burrage Road": "WOOLWICH", "Elmers End Interchange": "ELMERS END", "Lewisham Station": "LEWISHAM", "Fairfield Halls": "CROYDON",
  "Elephant & Castle / Newington Causeway": "ELEPHANT|& CASTLE", "Grove Park Station": "GROVE PARK", "Victoria Station": "VICTORIA", "Canada Water Bus Station": "CANADA|WATER", "Orpington / Perry Hall Road": "ORPINGTON",
  "Conduit Street / Hamleys Toy Store": "OXFORD|CIRCUS", "Chislehurst War Memorial": "CHISLEHURST", "Trafalgar Square / Charing Cross Stn": "TRAFALGAR|SQUARE", "St Mary Cray Station": "ST MARY|CRAY",
};
/** The kinds of day that TfL's names for its timetables stand for: m is Monday to Thursday, f Friday, n and g the same in the school holidays, s Saturday and u Sunday. */
const DAYS = { "Daily": "mfngsu", "Monday to Sunday": "mfngsu", "Monday to Friday": "mfng", "Monday to Thursday": "mn", "Friday": "fg", "Mon-Fri Schooldays": "mf", "Mon-Fri Non-Schooldays": "ng", "Saturday": "s", "Sunday": "u" };
/** Whether a stop is on the drawn road. A route is followed until it has left it. */
const near = ({ lat, lon }) => lat > 51.4425 && lat < 51.4575 && lon > -0.0215 && lon < -0.012;

async function ask(name, url) {
  const file = folder && path.join(folder, `${name}.json`);
  if (file && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const reply = await fetch(API + url);
  if (!reply.ok) throw new Error(`${reply.status} from ${url}`);
  const text = await reply.text();
  if (file) { fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(file, text); }
  await wait(1200);
  return JSON.parse(text);
}

const stops = new Map(), routes = [];
for (const [number, firsts] of Object.entries(ROUTES)) for (const [way, first] of firsts.entries()) {
  const { timetable, stops: named, stations } = await ask(`${number}-${way}`, `/Line/${number}/Timetable/${first}`), names = new Map([...stations, ...named].map((s) => [s.id, s]));
  if (timetable.routes.length !== 1) throw new Error(`${number} has ${timetable.routes.length} timetables from ${first}`);
  const [{ stationIntervals, schedules }] = timetable.routes;
  for (const { id, intervals } of stationIntervals) {
    const last = names.get(intervals.at(-1).stopId).name, to = BLINDS[last];
    if (!to) throw new Error(`no blind for ${last}`);
    const run = [[first, 0], ...intervals.map((i) => [i.stopId, i.timeToArrival])], out = run.findIndex(([s]) => !near(names.get(s))), calls = run.slice(0, out), days = {};
    for (const { name, knownJourneys } of schedules) {
      const kinds = DAYS[name.trim()], times = knownJourneys.filter((j) => String(j.intervalId) === String(id)).map((j) => +j.hour * 60 + +j.minute);
      if (!kinds) throw new Error(`the ${number} has a timetable for "${name}"`);
      if (times.length) days[pack(times)] = (days[pack(times)] ?? "") + kinds;
    }
    for (const [s] of calls) if (!stops.has(s)) stops.set(s, { id: s, lat: names.get(s).lat, lon: names.get(s).lon });
    routes.push({ number, way, to, calls, days: Object.fromEntries(Object.entries(days).map(([times, kinds]) => [kinds, times])) });
  }
}
// The timetables leave out the letters of the stops.
for (const s of await ask("stops", `/StopPoint/${[...stops.keys()].join(",")}`)) for (const one of [s, ...(s.children ?? [])]) { const at = stops.get(one.naptanId ?? one.id); if (at) Object.assign(at, { name: one.commonName, letter: one.stopLetter ?? "", lat: one.lat, lon: one.lon }); }
for (const s of stops.values()) if (!s.name) throw new Error(`no name for ${s.id}`);
const list = [...stops.values()], date = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(import.meta.dirname, "buses.json"), `${JSON.stringify({ date, stops: list, routes: routes.map((r) => ({ ...r, calls: r.calls.map(([s, m]) => [list.findIndex((o) => o.id === s), m]) })) }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
console.log(date, list.length, "stops", routes.length, "ways", list.map((s) => `${s.letter} ${s.name}`).join(", "));
