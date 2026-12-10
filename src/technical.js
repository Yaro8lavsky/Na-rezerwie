"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.label = exports.TECH_RULES = void 0;
exports.initTechnical = initTechnical;
exports.aggregate = aggregate;
exports.deltaAll = deltaAll;
exports.operational = operational;
exports.tank = tank;
exports.fuelCapacity = fuelCapacity;
exports.quote = quote;
exports.jobReason = jobReason;
exports.install = install;
exports.startJob = startJob;
exports.repairOffers = repairOffers;

exports.openTechnical = openTechnical;
exports.autoTechnical = autoTechnical;
const technical_1998_json_1 = __importDefault(require("../config/technical_1998.json"));
const opportunities_1 = require("./opportunities");
exports.TECH_RULES = technical_1998_json_1.default;
const label = (d) => `${d.kind === 'DISPENSER' ? 'Dystrybutor' : 'Zbiornik'} ${d.id}${d.kind === 'TANK' ? (d.product === 'PRODUCT_001' ? ' PB95' : ' ON') : ''}`;
exports.label = label;
function initTechnical(condition) { return { devices: technical_1998_json_1.default.devices.map(d => ({ ...d, kind: d.kind, product: d.product, condition, fault: false, sourceOfferId: null, job: null })), auto: false, reserve: technical_1998_json_1.default.defaultReserve, lastAutoDay: 0 }; }
function aggregate(t) { return Math.round(t.devices.reduce((s, d) => s + d.condition, 0) / t.devices.length); }
function deltaAll(t, n) { for (const d of t.devices)
    d.condition = Math.max(0, Math.min(100, d.condition + n)); }
function operational(d, day) { return !d.fault && !d.job && d.condition > technical_1998_json_1.default.faultHardThreshold && day <= d.dueDay; }
function tank(t, p) { return t.devices.find(d => d.kind === 'TANK' && d.product === p); }
function fuelCapacity(t, day) { return t.devices.filter(d => d.kind === 'DISPENSER' && operational(d, day)).reduce((n, d) => n + d.capacity, 0); }
function quote(d, kind) { return kind === 'inspection' ? technical_1998_json_1.default.inspectionCost[d.kind] : technical_1998_json_1.default.repairBase + Math.max(technical_1998_json_1.default.repairMinPoints, technical_1998_json_1.default.repairTarget - d.condition) * technical_1998_json_1.default.repairCost[d.kind]; }
function jobReason(d, kind) { if (d.job)
    return 'Urządzenie już w serwisie'; if (kind === 'inspection' && (d.fault || d.condition <= technical_1998_json_1.default.faultHardThreshold))
    return 'Najpierw naprawa'; if (kind === 'repair' && !d.fault && d.condition >= technical_1998_json_1.default.repairTarget)
    return 'Naprawa nie jest potrzebna'; return null; }
function install(t, offerId, quality, day) { if (t.devices.some(d => d.sourceOfferId === offerId))
    throw Error('Duplikat urządzenia'); t.devices.push({ id: `DISP_${offerId}`, kind: 'DISPENSER', product: 'BOTH', year: technical_1998_json_1.default.upgradeDispenser.year, capacity: technical_1998_json_1.default.upgradeDispenser.capacity, condition: quality, dueDay: day + technical_1998_json_1.default.upgradeDispenser.inspectionOffset, fault: false, sourceOfferId: offerId, job: null }); }
// NR-010A: prices in grosz, all times on the shared campaign clock.
const CONTRACTORS = [
 {id:'NPC_003',name:'Janusz Śrubka',specialty:'Mechanika i drobny serwis',kinds:['DISPENSER'],price:85,wait:0,work:2,parts:2,target:78},
 {id:'NPC_004',name:'Marek Mikrometr',specialty:'Dystrybutory i pomiary',kinds:['DISPENSER'],price:135,wait:0,work:1,parts:1,target:96},
 {id:'NPC_005',name:'Bogdan Korkowski',specialty:'Elektryka i sterowanie',kinds:['DISPENSER'],price:105,wait:2,work:1,parts:2,target:87,electrical:true},
 {id:'NPC_006',name:'Roman Beczka',specialty:'Zbiorniki i instalacje',kinds:['TANK'],price:125,wait:2,work:2,parts:3,target:94},
 {id:'NPC_007',name:'Czesław Fuszerka',specialty:'Tania naprawa mechaniczna',kinds:['DISPENSER'],price:55,wait:0,work:2,parts:3,target:60,mechanical:true}
];
exports.CONTRACTORS=CONTRACTORS;
function repairOffers(t,d,day,cash,phase='DECISION'){
 const severe=d.condition<=45, electrical=d.kind==='DISPENSER' && (d.year%3===0);
 return CONTRACTORS.filter(c=>c.kinds.includes(d.kind)&&(!c.electrical||electrical)&&(!c.mechanical||!electrical||!d.fault)).map(c=>{
  const busyUntil=Math.max(day,...t.devices.filter(x=>x.job?.providerId===c.id).map(x=>x.job.dueDay));
  const startDay=Math.max(day+c.wait,busyUntil), partsDays=severe?c.parts:0, partsDay=startDay+partsDays, dueDay=partsDay+c.work;
  const cost=Math.max(1,Math.round(quote(d,'repair')*c.price/100)+(severe?12000:0));
  const reason=phase!=='DECISION'?'Kampania zakończona':jobReason(d,'repair')??(cash<cost?'Brak gotówki':null);
  return {providerId:c.id,name:c.name,specialty:c.specialty,cost,startDay,partsDay,dueDay,partsDays,target:c.target,available:reason===null,reason};
 });
}
function startJob(d, kind, day, automatic, charge, emit, offer) { const reason = jobReason(d, kind); if (reason)
    throw Error(reason); const cost = offer ? offer.cost : quote(d, kind); charge(cost); d.job = { kind, dueDay: offer ? offer.dueDay : day + (kind === 'repair' ? technical_1998_json_1.default.repairDays : technical_1998_json_1.default.inspectionDays), cost, automatic, ...(offer?{providerId:offer.providerId,startDay:offer.startDay,partsDay:offer.partsDay,target:offer.target,orderedDay:day}:{}) }; emit({ type: kind === 'repair' ? 'tech_repair_ordered' : 'tech_inspection_ordered', device: d, amount: cost, automatic }); }
function openTechnical(t, day, seed, emit) { for (const [i, d] of t.devices.entries()) {
    if (d.job && d.job.dueDay <= day) {
        const j = d.job;
        d.job = null;
        if (j.kind === 'repair') {
            d.condition = Math.max(d.condition, j.target ?? technical_1998_json_1.default.repairTarget);
            d.fault = false;
        }
        else
            d.dueDay = day + technical_1998_json_1.default.inspectionInterval[d.kind];
        emit({ type: j.kind === 'repair' ? 'tech_repair_done' : 'tech_inspection_done', device: d, amount: j.cost, automatic: j.automatic, job:j });
    }
    if (d.dueDay + 1 === day)
        emit({ type: 'tech_overdue', device: d, amount: 0, automatic: false });
    if (!d.job && !d.fault && day >= technical_1998_json_1.default.faultMinDay && day <= d.dueDay && (d.condition <= technical_1998_json_1.default.faultHardThreshold || (d.condition <= technical_1998_json_1.default.faultThreshold && (0, opportunities_1.roll)(seed, day, 1000 + i, 100) < Math.min(technical_1998_json_1.default.faultChanceMax, technical_1998_json_1.default.faultChanceBase + technical_1998_json_1.default.faultThreshold - d.condition)))) {
        d.fault = true;
        d.condition = Math.max(0, d.condition - technical_1998_json_1.default.faultDamage);
        emit({ type: 'tech_fault', device: d, amount: 0, automatic: false });
    }
} }
function autoTechnical(t, day, cash, charge, emit) { if (!t.auto || t.lastAutoDay === day)
    return; const candidates = t.devices.flatMap(d => { const kind = d.fault || d.condition <= technical_1998_json_1.default.autoRepairBelow ? 'repair' : d.dueDay - day <= technical_1998_json_1.default.autoLeadDays ? 'inspection' : null; return kind && !jobReason(d, kind) ? [{ d, kind, priority: d.fault || d.condition <= technical_1998_json_1.default.faultHardThreshold ? 0 : d.dueDay < day ? 1 : kind === 'inspection' ? 2 : 3 }] : []; }).sort((a, b) => a.priority - b.priority || a.d.dueDay - b.d.dueDay || a.d.id.localeCompare(b.d.id)); const c = candidates.map(x=>({...x,offer:x.kind==='repair'?repairOffers(t,x.d,day,cash()).find(o=>o.providerId===(x.d.kind==='TANK'?'NPC_006':'NPC_003')):null})).find(x => (x.kind!=='repair'||x.offer?.available)&&cash()-(x.offer?.cost??quote(x.d,x.kind))>=t.reserve); if (c) {
    startJob(c.d, c.kind, day, true, charge, emit,c.offer);
    t.lastAutoDay = day;
} }

