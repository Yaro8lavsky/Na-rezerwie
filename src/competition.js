"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clamp = exports.FUEL = exports.RULES = void 0;
exports.rivalDay = rivalDay;
exports.leaseWindow = leaseWindow;
const competition_1998_json_1 = __importDefault(require("../config/competition_1998.json"));
const opportunities_1 = require("./opportunities");
exports.RULES = competition_1998_json_1.default;
exports.FUEL = ['PRODUCT_001', 'PRODUCT_002'];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
exports.clamp = clamp;
function rivalDay(seed, day, costs, previous, playerMargins) {
    const margins = {}, prices = {};
    for (const [i, p] of exports.FUEL.entries()) {
        const r = exports.RULES.rival;
        const prev = previous?.margins[p] ?? r.openingMargin;
        const target = (0, exports.clamp)(playerMargins[p] - 2 + (0, opportunities_1.roll)(seed, day, 501 + i, 5) - 2, r.minMargin, r.maxMargin);
        margins[p] = previous ? (0, exports.clamp)(prev + (0, exports.clamp)(target - prev, -r.reactionStep, r.reactionStep), r.minMargin, r.maxMargin) : r.openingMargin;
        prices[p] = costs[p] + margins[p];
    }
    return { id: exports.RULES.rival.id, day, margins, prices };
}
function leaseWindow(day) { if(day>=31){const created=31+Math.floor((day-31)/7)*7;return day<=created+5?{created,expires:created+5}:null;}const l = exports.RULES.lease; return day >= l.offerDay && day <= l.expires ? { created: l.offerDay, expires: l.expires } : day >= l.secondOfferDay && day <= l.secondExpires ? { created: l.secondOfferDay, expires: l.secondExpires } : null; }

