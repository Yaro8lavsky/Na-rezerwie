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

