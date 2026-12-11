"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INSPECTION = exports.labels = void 0;
exports.roll = roll;
exports.newOffers = newOffers;
exports.labels = { DISPENSER: 'Używany dystrybutor paliwa', SHELVES: 'Komplet regałów sklepowych', FUEL: 'Partia 1000 l PB95' };
exports.INSPECTION = 15000;
function roll(seed, day, salt, n) { let x = (seed ^ Math.imul(day, 0x9e3779b9) ^ Math.imul(salt, 0x85ebca6b)) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0; return ((x ^ (x >>> 16)) >>> 0) % n; }
function newOffers(seed, day) { if (day < 2 || (day - 2) % 3 !== 0)
    return []; const kinds = ['DISPENSER', 'SHELVES', 'FUEL']; return kinds.map((kind, i) => { const quality = kind === 'DISPENSER' ? 45 + roll(seed, day, 10, 51) : 100; return { id: `OFFER_${day}_${kind}`, kind, created: day, expires: day + 2, price: kind === 'DISPENSER' ? (1800 + roll(seed, day, 11, 1201)) * 100 : kind === 'SHELVES' ? (500 + roll(seed, day, 12, 401)) * 100 : 0, quality, repairCost: quality < 75 ? (75 - quality) * 4000 : 0, inspected: false, negotiated: false, status: 'OPEN' }; }); }


// Featured offers: one seller encounter every three weeks in the late year.
// The seller's reservation price is deterministic, not shown to the player.
const KINDS=["DISPENSER","SHELVES","FUEL"];
function featured(day){return day>=182&&day<=350&&(day-182)%21===0;}
function discounted(o,pct){const unit=o.kind==="FUEL"?1000:1;return Math.max(unit,Math.floor(o.bargain.ask/unit*(100-pct)/100)*unit);}
function respond(seed,o,pct){const i=KINDS.indexOf(o.kind),max=4+roll(seed,o.created,1900+i,9);if(pct<=max)return {outcome:"ACCEPTED",price:discounted(o,pct)};if(pct>max+5)return {outcome:"WITHDRAWN",price:o.bargain.ask};return {outcome:"COUNTER",price:discounted(o,max)};}
function rivalBuys(seed,o,day){return day>o.created&&day<=o.expires&&roll(seed,day,1910+KINDS.indexOf(o.kind),100)<(o.bargain.response?.outcome==="COUNTER"?45:25);}
exports.featured=featured;exports.respond=respond;exports.rivalBuys=rivalBuys;exports.discounted=discounted;
