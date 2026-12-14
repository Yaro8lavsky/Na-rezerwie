"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRODUCTS = exports.VERSION = void 0;
exports.round = round;
exports.validateContent = validateContent;
exports.capacity = capacity;
exports.stationThroughput = stationThroughput;
exports.freeCapacity = freeCapacity;
exports.listOffers = listOffers;
exports.liquidation = liquidation;
exports.createGame = createGame;
exports.takeStock = takeStock;
exports.cashRisk = cashRisk;
exports.liquidityOutlook = liquidityOutlook;
exports.apply = apply;
exports.currentEvent = currentEvent;
exports.validate = validate;
exports.save = save;
exports.load = load;
exports.listDevices = listDevices;
exports.technicalStatus = technicalStatus;
exports.networkStatus = networkStatus;
const economy_1998_json_1 = __importDefault(require("../config/economy_1998.json"));
const events_core_json_1 = __importDefault(require("../config/events_core.json"));
const opportunities_1 = require("./opportunities");
const tech = __importStar(require("./technical"));
const net = __importStar(require("./competition"));
const director = require('./story-director');
const recovery=require('./recovery');
const progression=require('./progression');
const gastro=require('./gastro');
const rivalBusiness=require('./rival-business');
exports.VERSION = '0.3.38';
const seasonal=require('./seasonal');
exports.seasonalStatus=seasonal.status;
exports.procurementStatus=procurementStatus;
exports.capitalStatus=director.capitalStatus;
exports.stationRegister=stationRegister;
exports.localPrice=localPrice;
exports.regionalStatus=director.regionalStatus;
exports.infraStatus=director.infraStatus;
exports.infraQuote=director.infraQuote;
exports.collectionStatus=director.collectionStatus;
exports.termStatus=director.termStatus;
exports.tenderStatus=director.tenderStatus;
exports.logisticsStatus=director.logisticsStatus;
exports.logisticsQuote=logisticsQuote;
exports.logisticsPlan=logisticsPlan;
exports.roadStatus=director.roadStatus;
exports.damageStatus=director.damageStatus;
exports.rivalStatus=rivalBusiness.status;
exports.staffStatus=director.staffStatus;
exports.coffeeStatus=director.coffeeStatus;
exports.gastroStatus=gastro.status;
exports.progressionStatus=progressionStatus;
exports.recoveryStatus=recovery.status;
exports.currentRecovery=recovery.choice;
exports.riskStatus=director.riskStatus;
exports.currentStory = director.choice;
exports.cashCaseStatus=director.cashCaseStatus;
exports.weekendStatus=director.weekendStatus;
exports.storyStatus = director.status;
exports.PRODUCTS = ['PRODUCT_001', 'PRODUCT_002', 'PRODUCT_003'];
const P = exports.PRODUCTS;
const config = economy_1998_json_1.default;
const O = config.operating;
const map = (fn) => Object.fromEntries(P.map(p => [p, fn(p)]));
const pc = (p) => config.products[P.indexOf(p)];
const MAX = 10_000_000_000;
function need(v, msg) { if (!v)
    throw Error(msg); }
function integer(x, min = 0, max = MAX) { need(typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max, 'Nieprawidłowa liczba'); }
const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
function round(n, d) { need(d > 0n, 'Mianownik'); const a = n < 0n ? -n : n; const v = Number((a + d / 2n) / d) * (n < 0n ? -1 : 1); integer(v, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER); return v; }
const ratio = (a, b, d) => round(BigInt(a) * BigInt(b), BigInt(d));
const mul = (a, b) => ratio(a, b, 1);
const scale = (v, bs) => round(bs.reduce((a, b) => a * BigInt(b), BigInt(v)), 10000n ** BigInt(bs.length));
const sum = (a) => a.reduce((x, y) => x + y, 0);
const prod = (p) => typeof p === 'string' && P.includes(p);
const fields = ['condition', 'reputation', 'morale', 'staff', 'cash', 'credit_remaining', 'day', 'coffee', 'fuel_blocked', 'throughput_shortage', ...['rel.NPC_001', 'rel.NPC_002', 'rel.NPC_003'], ...P.flatMap(p => ['quantity', 'free_capacity', 'inventory_cost_above_market', 'projected_shortage'].map(k => k + '.' + p))];
const groups = ['all_demand', 'shop_demand', 'all_throughput'];
const deltaFields = ['condition', 'reputation', 'morale', 'staff', 'rel.NPC_001', 'rel.NPC_002', 'rel.NPC_003'];
function validateContent(raw) { need(Array.isArray(raw), 'Karty'); const list = raw; const ids = new Set(); for (const c of list) {
    need(typeof c.id === 'string' && !ids.has(c.id), 'ID karty');
    ids.add(c.id);
    need(typeof c.title === 'string' && ['weighted', 'scheduled', 'calendar'].includes(c.delivery), 'Karta');
    integer(c.cooldown, 0, 365);
    if (c.delivery === 'weighted')
        integer(c.weight, 1, 10000);
    need(Array.isArray(c.conditions) && Array.isArray(c.on_present), 'Reguły');
    for (const q of c.conditions) {
        need(fields.includes(q.field) && ['eq', 'lt', 'gte', 'gt', 'lte'].includes(q.operator), 'Predykat');
        need(typeof q.value === 'boolean' || Number.isSafeInteger(q.value), 'Wartość predykatu');
    }
    for (const o of ['A', 'B']) {
        need(typeof c.options?.[o]?.label === 'string' && Array.isArray(c.options[o].effects), 'Opcja');
    }
    for (const e of [...c.on_present, ...c.options.A.effects, ...c.options.B.effects]) {
        switch (e.op) {
            case 'expense':
            case 'borrow':
                integer(e.amount, 1);
                break;
            case 'delta':
                need(deltaFields.includes(e.field ?? ''), 'Pole delta');
                integer(e.amount, -100, 100);
                break;
            case 'flag':
                need(e.field === 'fuel_blocked' && e.value === true, 'Flaga');
                break;
            case 'modifier':
                need(groups.includes(e.target ?? ''), 'Modyfikator');
                integer(e.bps, 1, 30000);
                integer(e.days, 1, 365);
                break;
            case 'schedule_event':
                need(typeof e.event_id === 'string' && list.some(x => x.id === e.event_id && x.delivery === 'scheduled'), 'Cel kolejki');
                integer(e.delay, 1, 365);
                break;
            case 'schedule_repair':
                integer(e.days, 1, 365);
                integer(e.condition_points, 1, 100);
                break;
            case 'order':
                need(prod(e.product_id), 'Produkt');
                integer(e.quantity, 1, pc(e.product_id).capacity);
                need(e.quantity % pc(e.product_id).order_step === 0, 'Krok');
                integer(e.price_bps, 1, 30000);
                integer(e.surcharge ?? 0, 0, 10000);
                break;
            case 'price_adjust':
                need(prod(e.product_id), 'Produkt');
                integer(e.amount, -10000, 10000);
                break;
            case 'invest_coffee':
                need(e.amount === 90000, 'Koszt kawy');
                integer(e.days, 1, 365);
                break;
            case 'fact':
                need(typeof e.code === 'string', 'Fakt');
                break;
            default: throw Error('Nieobsługiwana operacja ' + e.op);
        }
    }
} need(ids.has('EVT_031') && ids.has('EVT_050'), 'Brak kart obowiązkowych'); return [...list].sort((a, b) => a.id.localeCompare(b.id)); }
const cards = validateContent(events_core_json_1.default);
const getCard = (id) => { const c = cards.find(x => x.id === id); need(c, 'Nieznana karta'); return c; };
function draw(s, k, n) { integer(n, 1, MAX); s.rng[k] = (Math.imul(s.rng[k], 1664525) + 1013904223) >>> 0; return Number(BigInt(s.rng[k]) * BigInt(n) >> 32n); }
function book(s, type, amount, cashDelta = 0) { integer(amount); integer(s.cash + cashDelta); s.cash += cashDelta; s.ledger.push({ seq: s.ledger.length + 1, actionSeq: s.actionSeq, day: s.day, type, cashDelta, amount }); }
function spend(s, type, amount) { need(s.cash >= amount, 'Brak gotówki'); book(s, type, amount, -amount); }
function expense(s, amount) { spend(s, 'expense', amount); s.expensesToday += amount; }
function mandatory(s, type, amount) { const paid = Math.min(s.cash, amount); book(s, type, amount, -paid); s.payableDue += amount - paid; }
function fact(s, type, eventId, option, effects = []) { s.facts.push({ id: s.facts.length + 1, day: s.day, type, ...(eventId !== undefined ? { eventId } : {}), ...(option !== undefined ? { option } : {}), actualEffects: structuredClone(effects), actorIds: [], witnessIds: [], visibility: 'public' }); }
function capacity(s, p) { return (tech.tank(s.technical, p)?.capacity ?? pc(p).capacity) + (p === P[2] && s.opportunities.upgrades.some(u => u.kind === 'SHELVES' && u.installed) ? 200 : 0); }
function stationThroughput(s) { validate(s); return { fuel: throughput(s), shop: throughput(s, true) }; }
function freeCapacity(s, p) { return capacity(s, p) - s.stock[p].quantity - sum(s.pendingOrders.filter(x => x.productId === p).map(x => x.quantity)); }
function order(s, p, q, bps = 10000, surcharge = 0, quotedUnit) { need(prod(p), 'Produkt'); integer(q, 1, freeCapacity(s, p)); need(q % pc(p).order_step === 0, 'Krok zamówienia'); const unit = quotedUnit ?? (ratio(s.market[p].unitCost, bps, 10000) + surcharge); const cost = mul(q, unit); spend(s, 'order_prepayment', cost); s.pendingOrders.push({ id: s.ledger.length, productId: p, quantity: q, unitCost: unit, paidCost: cost, dueDay: s.day + O.order_lead_days }); return s.pendingOrders.at(-1); }
function borrow(s, a) { integer(a, 1, s.creditLimit - s.debt); need(a % O.credit_draw_step === 0, 'Krok kredytu'); s.debt += a; book(s, 'borrow', a, a); }
function price(s, p) { const m = s.market[p]; m.price = Math.max(1, m.unitCost + m.margin + m.adjust); }
function mod(s, k) { return [...s.modifiers.filter(m => m.target === k).map(m => m.bps),...director.weekendModifiers(s,k),...director.warModifiers(s,k),...director.roadModifiers(s,k)]; }
const MARKETING={FLYERS:{label:'Ulotki ORBITY',cost:8000,days:3,fuel:10800,shop:10000},PRESS:{label:'Lokalna prasa',cost:15000,days:5,fuel:11200,shop:10000},SHOP:{label:'Promocja sklepu',cost:6000,days:3,fuel:10000,shop:12000}};
function marketingStatus(s){
 const q=s.network.marketing;if(!q)return null;
 const last=q.at(-1),active=last&&s.day<last.day+MARKETING[last.kind].days?{...last,...MARKETING[last.kind],end:last.day+MARKETING[last.kind].days-1}:null;
 const nextDay=last?last.day+MARKETING[last.kind].days+3:1;
 return {active,nextDay,cost:sum(q.map(x=>MARKETING[x.kind].cost)),history:structuredClone(q),offers:Object.entries(MARKETING).map(([id,o])=>({id,...o,available:s.phase==='DECISION'&&s.day>=nextDay&&s.day+o.days-1<=s.progression.horizon&&!s.payableDue&&s.cash-o.cost>=cashRisk(s).totalDue+300000}))};
}
function marketingFactor(s,p){const last=s.network.marketing?.at(-1),o=last&&MARKETING[last.kind];return o&&s.day>=last.day&&s.day<last.day+o.days?(p===P[2]?o.shop:o.fuel):10000;}
function marketingStart(s,kind){const q=marketingStatus(s),o=q?.offers.find(x=>x.id===kind);need(o?.available,'Kampania niedostępna lub brak rezerwy');spend(s,'marketing_campaign',o.cost);s.expensesToday+=o.cost;const seq=s.ledger.length,factId=storyFact(s,'marketing_started',{kind,cost:o.cost,seq},['NPC_002']);s.network.marketing.push({kind,day:s.day,seq,factId});}
function validateMarketing(s){const q=s.network.marketing,ls=s.ledger.filter(l=>l.type==='marketing_campaign'),fs=s.facts.filter(f=>f.type==='marketing_started');if(q===undefined){need(!ls.length&&!fs.length,'Marketing bez historii');return;}need(Array.isArray(q)&&s.progression.horizon===365&&q.length===ls.length&&q.length===fs.length,'Historia marketingu');for(const [i,x] of q.entries()){const o=MARKETING[x.kind],l=ls[i],f=fs[i],prev=q[i-1];need(o&&Number.isSafeInteger(x.day)&&x.day>=1&&x.day<=s.day&&x.day+o.days-1<=s.progression.horizon&&(!prev||x.day>=prev.day+MARKETING[prev.kind].days+3)&&l.seq===x.seq&&l.day===x.day&&l.amount===o.cost&&l.cashDelta===-o.cost&&f.id===x.factId&&f.day===x.day&&f.story?.kind===x.kind&&f.story?.cost===o.cost&&f.story?.seq===x.seq,'Rozliczenie marketingu');need((s.dailyReports[x.day-1]?.expenses??s.expensesToday)>=o.cost,'Koszt marketingu w wyniku');}}
exports.marketingStatus=marketingStatus;
function customerLoyalty(s) {
 const enabled=s.network.loyalty===1;
 const days=s.dailyReports.filter(r=>r.day<s.day).slice(-14);
 const score=enabled?clamp(50+days.reduce((total,r)=>{
  const fuel=P.slice(0,2).map(p=>r.sales[p]);
  const demand=sum(fuel.map(x=>x.demand)),sold=sum(fuel.map(x=>x.sold));
  if(!demand)return total;
  const pct=Math.round(100*sold/demand);
  return total+(pct>=95?4:pct>=85?1:pct>=70?-3:-6);
 },0),0,100):50;
 return {enabled,score,days:days.length,factor:10000+(score-50)*20};
}
exports.customerLoyalty=customerLoyalty;
function demand(s, p, noise = 10000, includeInfra=true) { const c = pc(p), m = s.market[p]; const ref = p === P[2] ? m.unitCost + c.margin_choices[1] : s.network.rival.prices[p]; const pf = clamp(10000 - ratio(p === P[2] ? config.market.elasticity_shop_bps : config.market.elasticity_fuel_bps, m.price - ref, ref), 2500, 18000); return scale(c.base_demand + (p===P[2]&&includeInfra?director.infraShopBonus(s):0) + (p === P[2] && s.assets.coffee && !s.gastro.enabled ? 20 : 0) + (p === P[2] && s.opportunities.upgrades.some(u => u.kind === 'SHELVES' && u.installed) ? 12 : 0), [pf, 9000 + 20 * s.reputation, Math.min(11000, 9000 + ratio(s.morale, 1000, 60)), p === P[2] ? 10000 : Math.min(11000, 8000 + ratio(s.condition, 2000, 70)), noise, p!==P[2]&&s.network.rivalBusiness.closed?11000:10000, (p===P[2]?10000:customerLoyalty(s).factor),seasonal.traffic(s,p),seasonal.actionFactor(s,p),marketingFactor(s,p),...mod(s, 'all_demand'),p===P[2]?10000:director.regionalFactor(s), ...(p === P[2] ? mod(s, 'shop_demand') : [])]); }
function throughput(s, shop = false,includeInfra=true) { const bonus = (shop&&includeInfra?director.infraShopBonus(s):0) + (shop && s.opportunities.upgrades.some(u => u.installed && u.kind === 'SHELVES') ? 20 : 0); return round(BigInt((shop ? O.base_shop_throughput : tech.fuelCapacity(s.technical, s.day)) + bonus) * BigInt(s.staff) * BigInt(seasonal.throughput(s)) * mod(s, 'all_throughput').reduce((a, b) => a * BigInt(b), 1n), 4n * 10000n ** BigInt(mod(s, 'all_throughput').length+1)); }
function fuelBlockedFor(s, p) { return p !== P[2] && (s.fuel_blocked || !tech.operational(tech.tank(s.technical, p), s.day) || tech.fuelCapacity(s.technical, s.day) === 0); }
function techSnapshot(s) { return { fuelCapacity: P.slice(0, 2).every(p => fuelBlockedFor(s, p)) ? 0 : throughput(s), blockedProducts: P.slice(0, 2).filter(p => fuelBlockedFor(s, p)), offlineDevices: s.technical.devices.filter(d => !tech.operational(d, s.day)).map(d => d.id) }; }
function field(s, f) { const [k, p] = f.split('.'); switch (k) {
    case 'cash':
    case 'condition':
    case 'reputation':
    case 'morale':
    case 'staff':
    case 'day':
    case 'fuel_blocked': return s[k];
    case 'credit_remaining': return s.creditLimit - s.debt;
    case 'coffee': return s.assets.coffee || s.assets.coffeeDue !== null || director.coffeeRental(s);
    case 'rel': return s.relations[p];
    case 'throughput_shortage': return P.slice(0, 2).some(p => fuelBlockedFor(s, p) && Math.min(demand(s, p), s.stock[p].quantity) > 0) || sum(P.slice(0, 2).map(p => Math.min(demand(s, p), s.stock[p].quantity))) > throughput(s) || Math.min(demand(s, P[2]), s.stock[P[2]].quantity) > throughput(s, true);
    default:
        need(prod(p), 'Pole produktu');
        switch (k) {
            case 'quantity': return s.stock[p].quantity;
            case 'free_capacity': return freeCapacity(s, p);
            case 'inventory_cost_above_market': return s.stock[p].quantity > 0 && s.stock[p].totalCost > mul(s.stock[p].quantity, s.market[p].unitCost);
            case 'projected_shortage': return demand(s, p) > s.stock[p].quantity;
            default: throw Error('Pole ' + f);
        }
} }
function eligible(s, c) { return c.conditions.every(q => { const x = field(s, q.field); if (q.operator === 'eq')
    return x === q.value; need(typeof x === 'number' && typeof q.value === 'number', 'Porównanie'); switch (q.operator) {
    case 'lt': return x < q.value;
    case 'gte': return x >= q.value;
    case 'gt': return x > q.value;
    case 'lte': return x <= q.value;
    default: return false;
} }); }
function effects(s, es) { for (const e of es) {
    switch (e.op) {
        case 'expense':
            expense(s, e.amount);
            break;
        case 'borrow':
            borrow(s, e.amount);
            break;
        case 'delta': {
            const f = e.field;
            if (f.startsWith('rel.')) {
                const k = f.slice(4);
                s.relations[k] = clamp(s.relations[k] + e.amount, -10, 10);
            }
            else {
                const k = f;
                if (k === 'condition') {
                    tech.deltaAll(s.technical, e.amount);
                    syncCondition(s);
                }
                else
                    s[k] = clamp(s[k] + e.amount, k === 'staff' ? 2 : 0, k === 'staff' ? 6 : 100);
            }
            break;
        }
        case 'flag':
            s.fuel_blocked = true;
            break;
        case 'modifier':
            s.modifiers.push({ target: e.target, bps: e.bps, until: s.day + e.days - 1 });
            break;
        case 'schedule_event':
            s.eventQueue.push({ id: e.event_id, dueDay: s.day + e.delay, seq: s.actionSeq });
            break;
        case 'schedule_repair':
            need(s.fuel_blocked && !s.repairQueue.some(r => r.unblock), 'Naprawa już zlecona');
            s.repairQueue.push({ dueDay: s.day + e.days, points: e.condition_points, unblock: true });
            break;
        case 'order':
            need(prod(e.product_id), 'Produkt');
            order(s, e.product_id, e.quantity, e.price_bps, e.surcharge);
            break;
        case 'price_adjust': {
            need(prod(e.product_id), 'Produkt');
            s.market[e.product_id].adjust += e.amount;
            price(s, e.product_id);
            break;
        }
        case 'invest_coffee':
            need(!s.assets.coffee && s.assets.coffeeDue === null, 'Kawa już zamówiona');
            need(!s.payableDue,'Najpierw ureguluj zaległości');spend(s, 'capex', e.amount);
            s.assets.equipmentValue += e.amount;
            s.assets.coffeeDue = s.day + e.days;
            break;
        case 'fact':
            fact(s, e.code);
            break;
        default: throw Error('Operacja');
    }
} }
function select(s) { let c; if (s.day === 1)
    c = getCard('EVT_031');
else if (s.day === 29)
    c = getCard('EVT_050');
else {
    s.eventQueue.sort((a, b) => a.dueDay - b.dueDay || a.id.localeCompare(b.id) || a.seq - b.seq);
    while (s.eventQueue.length && s.eventQueue[0].dueDay <= s.day) {
        const q = s.eventQueue.shift();
        const candidate = getCard(q.id);
        if (eligible(s, candidate)) {
            c = candidate;
            break;
        }
        fact(s, 'scheduled_cancelled', q.id);
    }
    if (!c) {
        const pool = cards.filter(x => x.delivery === 'weighted' && x.id !== 'EVT_063' && eligible(s, x) && s.day >= (s.cooldowns[x.id] ?? -1000) + x.cooldown);
        let r = draw(s, 'event', 12 + sum(pool.map(x => x.weight)));
        if (r >= 12) {
            r -= 12;
            for (const x of pool) {
                if (r < x.weight) {
                    c = x;
                    break;
                }
                r -= x.weight;
            }
        }
    }
} if(c){const probe=structuredClone(s);try{effects(probe,c.on_present);if(!['A','B'].some(k=>{try{effects(structuredClone(probe),c.options[k].effects);return true}catch{return false}})){fact(s,'event_unavailable',c.id);c=undefined;}}catch{fact(s,'event_unavailable',c.id);c=undefined;}}
if (c) {
    s.pendingEvent = c.id;
    s.cooldowns[c.id] = s.day;
    effects(s, c.on_present);
    fact(s, 'present', c.id, undefined, c.on_present);
} }
function marketFact(s, type, o, amount, quality) { fact(s, type); const f = s.facts.at(-1); f.detail = { offerId: o.id, label: opportunities_1.labels[o.kind], amount, ...(quality === undefined ? {} : { quality }) }; f.witnessIds = ['NPC_001', 'NPC_002', 'NPC_003']; }
function openOpportunities(s) { for (const o of s.opportunities.offers)
    if (o.status === 'OPEN' && o.expires < s.day) {
        o.status = 'EXPIRED';
        marketFact(s, 'offer_expired', o, 0);
    } else if(o.status==='OPEN'&&o.bargain&&opportunities_1.rivalBuys(s.seed,o,s.day)){o.status='RIVAL_SOLD';o.bargain.lostDay=s.day;marketFact(s,'offer_rival_bought',o,o.price);o.bargain.lostFact=s.facts.at(-1).id;} for (const u of s.opportunities.upgrades)
    if (!u.installed && u.dueDay <= s.day) {
        u.installed = true;
        if (u.kind === 'DISPENSER') {
            tech.install(s.technical, u.offerId, u.quality, s.day);
            syncCondition(s);
        }
        marketFact(s, 'offer_installed', s.opportunities.offers.find(o => o.id === u.offerId), u.cost, u.quality);
    } for (const o of (0, opportunities_1.newOffers)(s.seed, s.day)) {
    if (o.kind === 'FUEL')
        o.price = ratio(s.market[P[0]].unitCost, 88 + (0, opportunities_1.roll)(s.seed, s.day, 13, 9), 100) * 1000;
    if(s.opportunities.bargaining===1&&opportunities_1.featured(o.created)){o.bargain={ask:o.price,response:null,lostDay:null,lostFact:null,purchase:null};marketFact(s,'offer_featured',o,o.price);o.bargain.offerFact=s.facts.at(-1).id;}
    s.opportunities.offers.push(o);
} }
function marketAction(s, a) {
    const o = s.opportunities.offers.find(x => x.id === a.offerId);
    need(o && o.status === 'OPEN' && s.day <= o.expires, 'Oferta niedostępna');
    if (a.type === 'offer_decline') {
        o.status = 'DECLINED';
        return;
    }
    if (a.type === 'offer_inspect') {
        need(o.kind === 'DISPENSER' && !o.inspected, 'Oględziny niedostępne');
        expense(s, opportunities_1.INSPECTION);
        o.inspected = true;
        marketFact(s, 'offer_inspected', o, opportunities_1.INSPECTION, o.quality);
        return;
    }
    if (a.type === 'offer_negotiate') {
        need(!o.negotiated, 'Negocjacje już zakończone');
        if(o.bargain){const pct=a.discount??5;need([5,10,15].includes(pct),'Dopuszczalna kontroferta: 5, 10 lub 15%');const r=opportunities_1.respond(s.seed,o,pct);o.negotiated=true;o.price=r.price;if(r.outcome==='WITHDRAWN')o.status='WITHDRAWN';marketFact(s,r.outcome==='WITHDRAWN'?'offer_withdrawn':'offer_negotiated',o,o.bargain.ask-r.price);const f=s.facts.at(-1);f.detail.bargain={pct,...r};o.bargain.response={day:s.day,pct,...r,factId:f.id};return;}
        const pct = clamp(3 + (0, opportunities_1.roll)(s.seed, o.created, 20 + ['DISPENSER', 'SHELVES', 'FUEL'].indexOf(o.kind), 9) + s.relations.NPC_001, 0, 20);
        const old = o.price;
        o.negotiated = true;
        if ((0, opportunities_1.roll)(s.seed, o.created, 30 + ['DISPENSER', 'SHELVES', 'FUEL'].indexOf(o.kind), 100) < clamp(15 - s.relations.NPC_001, 5, 25)) {
            o.status = 'WITHDRAWN';
            marketFact(s, 'offer_withdrawn', o, 0);
            return;
        }
        o.price = o.kind === 'FUEL' ? ratio(old / 1000, 100 - pct, 100) * 1000 : ratio(old, 100 - pct, 100);
        o.negotiated = true;
        marketFact(s, 'offer_negotiated', o, old - o.price);
        return;
    }
    const purchaseStart=s.ledger.length;
    if (o.kind === 'FUEL') {
        if(o.bargain)need(s.day<s.progression.horizon&&!s.payableDue&&s.cash-o.price>=cashRisk(s).totalDue+300000,'Ochrona rezerwy lub termin dostawy');
        order(s, P[0], 1000, 10000, 0, o.price / 1000);
        marketFact(s, 'offer_bought', o, o.price);
    }
    else {
        need(!s.payableDue,'Najpierw ureguluj zaległości');need(!s.opportunities.upgrades.some(u => u.kind === o.kind), 'Modernizacja tego typu już zakupiona');
        const cost = o.price;
        need(s.cash >= cost + (o.kind === 'DISPENSER' && !o.inspected ? 120000 : o.repairCost), 'Brak rezerwy na zakup i uruchomienie');
        spend(s, 'capex', cost);
        s.assets.equipmentValue += cost;
        const repair = o.repairCost;
        if (repair > 0) { // repair must be affordable; transaction is atomic
            expense(s, repair);
        }
        s.opportunities.upgrades.push({ kind: o.kind, offerId: o.id, cost: cost + repair, dueDay: s.day + (repair > 0 ? 2 : 1), quality: Math.max(o.quality, 75), installed: false });
        marketFact(s, 'offer_bought', o, cost + repair, o.quality);
    }
    o.status = 'BOUGHT';
    if(o.bargain)o.bargain.purchase={day:s.day,seq:purchaseStart+1,factId:s.facts.at(-1).id};
}
function listOffers(s) { validate(s); return s.opportunities.offers.filter(o => o.status === 'OPEN' && o.expires >= s.day && s.phase === 'DECISION').map(o => ({ id: o.id, kind: o.kind, label: opportunities_1.labels[o.kind], expires: o.expires, price: o.price, bargain:o.bargain?{ask:o.bargain.ask,response:o.bargain.response?structuredClone(o.bargain.response):null}:null, featured:!!o.bargain, created:o.created, negotiated: o.negotiated, inspected: o.inspected, riskReserve: o.kind === 'DISPENSER' && !o.inspected ? 120000 : 0, quality: o.inspected || o.kind !== 'DISPENSER' ? o.quality : null, repairCost: o.inspected || o.kind !== 'DISPENSER' ? o.repairCost : null, available: s.phase === 'DECISION' && s.cash >= o.price + (o.kind === 'DISPENSER' ? (o.inspected ? o.repairCost : 120000) : 0) && (o.kind === 'FUEL' ? freeCapacity(s, P[0]) >= 1000&&(!o.bargain||s.day<s.progression.horizon&&!s.payableDue&&s.cash-o.price>=cashRisk(s).totalDue+300000) : !s.payableDue&&!s.opportunities.upgrades.some(u => u.kind === o.kind)) })); }
function storyFact(s,type,detail,witnesses){fact(s,type);const f=s.facts.at(-1);f.story=detail;f.visibility='private';f.actorIds=[...witnesses];f.witnessIds=[...witnesses];return f.id;}
function localPrice(s,stationId,p){const m=s.network.localMargins?.[stationId]?.[p];return m===undefined?s.market[p].price:Math.max(1,s.market[p].unitCost+m+s.market[p].adjust);}
function stationRegister(s){const r=director.regionalStatus(s),b=s.network.branch,rows=s.dailyReports.slice(-14),items=[{id:'STATION_001',active:true,stock:s.stock,orders:s.pendingOrders,reportKey:null},...(b?[{id:L.stationId,active:branchActive(s),stock:b.stock,orders:b.orders,reportKey:'branch'}]:[]),...(r?.route==='BUY'?[{id:'STATION_003',active:r.active,closed:!!r.exitDay,stock:r.stock,orders:r.orders.filter(o=>o.delivered===null),reportKey:'regional'}]:[])];return items.map(x=>{const reports=x.reportKey?rows.map(r=>r[x.reportKey]).filter(Boolean):rows.map(r=>({sales:r.sales,contribution:sum(P.map(p=>r.sales[p].revenue-r.sales[p].cogs))-O.fixed_per_day-(r.payroll-(r.branch?.payroll??0)-(r.regional?.payroll??0))}));return {id:x.id,active:x.active,closed:!!x.closed,prices:Object.fromEntries(P.slice(0,2).map(p=>[p,localPrice(s,x.id,p)])),margins:{...(s.network.localMargins?.[x.id]??{})},stock:structuredClone(x.stock),incoming:Object.fromEntries(P.slice(0,2).map(p=>[p,sum(x.orders.filter(o=>o.productId===p).map(o=>o.quantity))])),days:reports.length,litres:sum(reports.map(r=>sum(P.slice(0,2).map(p=>r.sales[p].sold)))),contribution:sum(reports.map(r=>r.contribution))};});}
function transportFree(s,p,stationId){if(!prod(p))return 0;if(stationId==='STATION_001')return freeCapacity(s,p);if(stationId==='STATION_003')return director.regionalFree(s,p);if(stationId!==L.stationId||!branchActive(s))return 0;const b=s.network.branch;return branchCapacity(p)-b.stock[p].quantity-sum(b.orders.filter(o=>o.productId===p).map(o=>o.quantity));}
function branchOrder(s,p,q,unit=s.market[p]?.unitCost){need(branchActive(s)&&P.slice(0,2).includes(p)&&s.day<s.progression.horizon,'Oddział lub paliwo niedostępne');integer(q,1,transportFree(s,p,L.stationId));need(q%pc(p).order_step===0,'Krok zamówienia');const cost=mul(q,unit);spend(s,'branch_order_prepayment',cost);const o={productId:p,quantity:q,unitCost:unit,cost,dueDay:s.day+1,ledgerSeq:s.ledger.length};s.network.branch.orders.push(o);return {...o,id:o.ledgerSeq};}
function logisticsQuote(s,p,q,stationId='STATION_001'){const v=director.logisticsQuote(s,p,q,transportFree(s,p,stationId),stationId);if(v.available&&stationId===L.stationId&&s.cash-v.cost<s.network.branch.reserve+cashRisk(s).totalDue)return {...v,available:false,reason:'Ochrona rezerwy oddziału i płatności'};if(v.available&&stationId==='STATION_003'&&s.cash-v.cost<300000+cashRisk(s).totalDue)return {...v,available:false,reason:'Ochrona rezerwy punktu i płatności'};return v;}
function logisticsPlan(s){const out=[];for(const site of stationRegister(s).filter(x=>x.active)){const stationId=site.id;for(const p of P.slice(0,2)){const i=P.indexOf(p),last=s.dailyReports.at(-1),demand=Math.max(1,stationId==='STATION_002'?(last?.branch?.sales[p].demand??L.dailyFuelDemand[i]):stationId==='STATION_003'?(last?.regional?.sales[p].demand??[460,540][i]):(last?.sales[p].demand??pc(p).base_demand)),stock=site.stock[p].quantity,incoming=site.incoming[p],free=transportFree(s,p,stationId),cover=stock/demand,target=Math.max(0,Math.ceil((2*demand-stock-incoming)/500)*500),quantity=Math.min(7500,Math.floor(free/500)*500,target);out.push({stationId,productId:p,stock,incoming,free,cover,quantity,quote:quantity>0?logisticsQuote(s,p,quantity,stationId):null});}}return out.sort((a,b)=>a.cover-b.cover||a.stationId.localeCompare(b.stationId)||a.productId.localeCompare(b.productId));}
function storyHooks(s){return {liquidation:()=>liquidation(s),spend:(...a)=>spend(s,...a),order:(p,q,unit,stationId)=>stationId===L.stationId?branchOrder(s,p,q,unit):stationId==='STATION_003'?director.regionalOrder(s,p,q,unit,storyHooks(s)):order(s,p,q,10000,0,unit),canDeliver:o=>director.logisticsCanDeliver(s,o),delivered:o=>director.logisticsDelivered(s,o,storyHooks(s)),localPrice:(id,p)=>localPrice(s,id,p),public:type=>{fact(s,type);return s.facts.at(-1).id;},damage:id=>{const d=s.technical.devices.find(x=>x.id===id);need(d?.kind==='DISPENSER'&&tech.operational(d,s.day),'Dystrybutor niedostępny');d.fault=true;d.condition=Math.min(44,d.condition);syncCondition(s);technicalFact(s,{type:'collision_damage',device:d,amount:0,automatic:false});return s.facts.at(-1).id;},lowMargins:()=>{for(const p of P.slice(0,2)){s.market[p].margin=pc(p).margin_choices[0];price(s,p);}},gastro:a=>gastro.act(s,a,{spend:(...args)=>spend(s,...args)}),book:(...a)=>book(s,...a),emit:(...a)=>storyFact(s,...a),expense:(type,n)=>{spend(s,type,n);s.expensesToday+=n;},income:(type,n)=>{book(s,type,n,n);s.storyIncomeToday+=n;},mandatory:(...a)=>mandatory(s,...a)};}
function payArrears(s){const n=Math.min(s.cash,s.payableDue);if(n){book(s,'arrears_payment',n,-n);s.payableDue-=n;}}
function recoveryHooks(s){return {emit:(...a)=>storyFact(s,...a),capital:n=>book(s,'recovery_capital',n,n),fee:n=>{book(s,'recovery_fee',n,0);s.payableDue+=n;s.expensesToday+=n;},pay:()=>payArrears(s)};}
function open(s) { gastro.open(s);recovery.open(s,recoveryHooks(s));director.open(s,storyHooks(s));tech.openTechnical(s.technical, s.day, s.seed, e => technicalFact(s, e)); syncCondition(s); for (const o of s.pendingOrders.filter(x => x.dueDay <= s.day)) {
    if(!director.logisticsCanDeliver(s,o)){o.dueDay=s.day+1;continue;}
    const tank = tech.tank(s.technical, o.productId);
    if (tank && !tech.operational(tank, s.day)) {
        o.dueDay = s.day + 1;
        fact(s, 'delivery_delayed');
        s.facts.at(-1).delivery = { orderId: o.id, productId: o.productId, quantity: o.quantity, deviceId: tank.id, newDueDay: o.dueDay };
        continue;
    }
    const q = s.stock[o.productId];
    q.quantity += o.quantity;
    q.totalCost += o.paidCost;
    book(s, 'delivery_transfer', o.paidCost); director.logisticsDelivered(s,o,storyHooks(s));
} s.pendingOrders = s.pendingOrders.filter(x => x.dueDay > s.day); for (const r of s.repairQueue.filter(x => x.dueDay <= s.day)) {
    tech.deltaAll(s.technical, r.points);
    syncCondition(s);
    if (r.unblock)
        s.fuel_blocked = false;
    fact(s, 'repair_received');
} s.repairQueue = s.repairQueue.filter(x => x.dueDay > s.day); if (s.assets.coffeeDue !== null && s.assets.coffeeDue <= s.day) {
    s.assets.coffee = true;
    s.assets.coffeeDue = null;
} s.modifiers = s.modifiers.filter(m => m.until >= s.day); const common = draw(s, 'market', 601) - 300; for (const p of P) {
    const m = s.market[p];
    m.unitCost = ratio(pc(p).initial_cost, clamp(10000 + common + draw(s, 'market', 301) - 150, 9000, 11000), 10000);
    m.adjust = 0;
    price(s, p);
} s.network.rival = rivalBusiness.prices(s.seed,s.day,fuelValues(s,'unitCost'),s.day===1?null:s.network.rival,s.network.rivalBusiness);const rb=s.network.rivalBusiness,rm=rivalBusiness.strategy(s.seed,s.day,rb);if(rm==='WAR'&&rb.history.at(-1)?.mode!=='WAR')fact(s,'rival_price_war');director.warOpen(s,storyHooks(s),rm); openOpportunities(s); runAuto(s); director.damageOpen(s,storyHooks(s)); openBranch(s);director.regionalRestock(s,storyHooks(s),cashRisk(s).totalDue); select(s); }
function liquidation(s) { return director.regionalValue(s) + director.infraValue(s) + director.logisticsValue(s) + branchValue(s) + gastro.value(s) + s.cash + ratio(director.status(s).unpaid+director.tenderUnpaid(s),8500,10000) + ratio(sum(P.map(p => s.stock[p].totalCost)) + sum(s.pendingOrders.map(o => o.paidCost)), 8500, 10000) + round(BigInt(s.assets.equipmentValue) * 6500n * BigInt(s.condition), 1000000n) - s.debt - director.termBalance(s) - s.payableDue; }
function createGame(seed = 1,horizon=config.campaign.days,options={}) { integer(seed, 0, 0xffffffff); const i = config.initial; const s = { director:director.init(1,'DECISION'),network: { rival: net.rivalDay(seed, 1, { PRODUCT_001: pc(P[0]).initial_cost, PRODUCT_002: pc(P[1]).initial_cost }, null, { PRODUCT_001: 20, PRODUCT_002: 20 }), branch: null }, technical: tech.initTechnical(i.condition), opportunities: { offers: [], upgrades: [] }, schemaVersion: 1, rulesVersion: exports.VERSION, contentVersion: '0.2', campaignId: 'ERA_01', seed, rng: { market: (seed ^ 0x9E3779B9) >>> 0, demand: (seed ^ 0x85EBCA6B) >>> 0, event: (seed ^ 0xC2B2AE35) >>> 0 }, day: 1, phase: 'DECISION', cash: i.cash, debt: i.debt, creditLimit: i.credit_limit, payableDue: 0, condition: i.condition, reputation: i.reputation, morale: i.morale, staff: i.staff, relations: { ...i.relations }, stationId: 'STATION_001', stock: map(p => ({ quantity: pc(p).initial_quantity, totalCost: mul(pc(p).initial_quantity, pc(p).initial_cost) })), market: map(p => ({ unitCost: pc(p).initial_cost, price: pc(p).retail_reference, margin: pc(p).margin_choices[1], adjust: 0 })), pendingOrders: [], assets: { equipmentValue: i.owned_equipment_value, coffee: false, coffeeDue: null }, repairQueue: [], modifiers: [], eventQueue: [], pendingEvent: null, cooldowns: {}, facts: [], ledger: [], dailyReports: [], actionSeq: 0, fuel_blocked: false, maintenanceDay: 0, storyIncomeToday:0, expensesToday: 0 }; s.recovery=recovery.init(s);s.progression=progression.init(horizon);seasonal.init(s,options.seasonal!==false);if(s.seasonal&&options.bargaining!==false)s.opportunities.bargaining=1;s.gastro=gastro.init();if(horizon===365&&options.marketing!==false)s.network.marketing=[];if(horizon===365&&options.loyalty!==false)s.network.loyalty=1;if(horizon===365&&options.competitiveTender!==false)s.network.competitiveTender=1;s.network.rivalBusiness=rivalBusiness.initial(s.seed,s.day,horizon===365&&options.reactiveRival!==false?3:2);open(s); validate(s); return s; }
function takeStock(q, sold) { integer(sold, 0, q.quantity); if (!sold)
    return 0; const cost = sold === q.quantity ? q.totalCost : ratio(q.totalCost, sold, q.quantity); q.quantity -= sold; q.totalCost -= cost; return cost; }
function allocate(a, b, limit) { const t = a + b; if (t <= limit)
    return [a, b]; const x = BigInt(a) * BigInt(limit), y = BigInt(b) * BigInt(limit), d = BigInt(t); let aa = Number(x / d), bb = Number(y / d); if (aa + bb < limit) {
    if (x % d >= y % d)
        aa++;
    else
        bb++;
} return [aa, bb]; }
function installmentDay(day){return O.principal_due_days.includes(day);}
function progressionStatus(s){const q=cashRisk(s);return progression.status(s,q.operatingDue,Math.min(s.debt,O.principal_installment)+q.termNextAmount);}
function evaluateProgress(s){const q=cashRisk(s);progression.evaluate(s,q.operatingDue,Math.min(s.debt,O.principal_installment)+q.termNextAmount,(...a)=>storyFact(s,...a));}
function cashRisk(s) { const principalDue = installmentDay(s.day) ? Math.min(s.debt, O.principal_installment) : 0; const operatingDue = mul(s.staff, O.staff_cost_per_day) + director.staffDailyPay(s) + O.fixed_per_day + recovery.mobility(s)  + branchDailyCost(s) + director.infraFixed(s) + director.regionalFixed(s) + ratio(s.debt, O.annual_interest_bps, 365 * 10000); const nextInstallmentDay = O.principal_due_days.find(d => d >= s.day&&d<=s.progression.horizon) ?? null; const riskFine=director.riskLiability(s),termDue=director.termDue(s)?.amount??0,termNext=director.termStatus(s)?.next;return { operatingDue, principalDue,riskFine,termDue,termNextAmount:termNext?.amount??0,termNextDay:termNext?.day??null,termBalance:director.termBalance(s),arrears:s.payableDue, totalDue: operatingDue + principalDue+riskFine+termDue+s.payableDue, nextInstallmentDay, nextInstallmentAmount: nextInstallmentDay === null ? 0 : Math.min(s.debt, O.principal_installment), cashBeforeSales: s.cash, shortfallBeforeSales: Math.max(0, operatingDue + principalDue+riskFine+termDue+s.payableDue - s.cash), creditRemaining: s.creditLimit - s.debt, reserveWarning: s.cash < config.initial.reserve_warning }; }
// Read-only liquidity stress scenario; no RNG, sales forecast or policy changes.
function liquidityOutlook(s){
 const q=cashRisk(s),days=s.phase==='DECISION'?Math.min(7,s.progression.horizon-s.day+1):0,rows=[];
 let debt=s.debt,cash=s.cash;
 const term=director.termStatus(s),schedule=term?.plan?.schedule??[],paid=new Set((term?.paid??[]).map(x=>x.index));
 const stock=P.map(p=>{const c=pc(p),incoming=sum(s.pendingOrders.filter(o=>o.productId===p&&o.dueDay<=s.day+1).map(o=>o.quantity)),target=Math.min(capacity(s,p),c.base_demand*2),needed=Math.max(0,target-s.stock[p].quantity-incoming),quantity=days>1?Math.floor(Math.min(freeCapacity(s,p),Math.ceil(needed/c.order_step)*c.order_step)/c.order_step)*c.order_step:0;return {productId:p,quantity,amount:quantity*s.market[p].unitCost};});
 const restock=sum(stock.map(x=>x.amount));
 const nonInterest=q.operatingDue-ratio(s.debt,O.annual_interest_bps,365*10000);
 for(let i=0;i<days;i++){
  const day=s.day+i,operating=nonInterest+ratio(debt,O.annual_interest_bps,365*10000),principal=installmentDay(day)?Math.min(debt,O.principal_installment):0;
  const termDue=sum(schedule.filter(x=>x.day===day&&!paid.has(x.index)).map(x=>x.amount)),other=i===0?q.arrears+q.riskFine:0,total=operating+principal+termDue+other;
  debt-=principal;cash-=total;rows.push({day,operating,principal,termDue,other,total,balance:cash});
 }
 const obligations=sum(rows.map(x=>x.total)),shortfall=Math.max(0,obligations+restock-s.cash),firstShortfall=rows.find(x=>x.balance<0)?.day??null;
 return {days,rows,obligations,restock,stock,shortfall,firstShortfall,remainingAfterRestock:s.cash-obligations-restock,level:!days?'TERMINAL':q.arrears||q.shortfallBeforeSales>0?'CRITICAL':shortfall>0?'WATCH':'COVERED'};
}
// Optional routine procurement, same prepaid inventory pipeline as manual orders.
function procurementQuote(s,p,cash=s.cash){const q=s.procurement??{enabled:false,days:3,reserve:300000},c=pc(p),incoming=sum(s.pendingOrders.filter(o=>o.productId===p).map(o=>o.quantity)),target=Math.min(capacity(s,p),s.seasonal?Math.ceil(c.base_demand*q.days*Math.max(...Array.from({length:q.days},(_,i)=>seasonal.traffic(s,p,s.day+i)*seasonal.actionFactor(s,p,s.day+i)/100000000))) : c.base_demand*q.days),protectedCash=cashRisk(s).totalDue+q.reserve,blocked=p!==P[2]&&fuelBlockedFor(s,p),unit=s.market[p].unitCost,qty=blocked||s.payableDue||s.day>=s.progression.horizon?0:Math.floor(Math.min(freeCapacity(s,p),Math.max(0,target-s.stock[p].quantity-incoming),Math.max(0,cash-protectedCash)/unit)/c.order_step)*c.order_step;return {productId:p,quantity:qty,unit,amount:qty*unit,target,protectedCash,incoming,blocked};}
function procurementStatus(s){const policy=s.procurement??{enabled:false,days:3,reserve:300000};let cash=s.cash;const plan=P.map(p=>{const v=procurementQuote(s,p,cash);cash-=v.amount;return v;});const facts=s.facts.filter(f=>f.type==="procurement_order");return {...policy,available:s.phase==="DECISION"&&s.progression.act>=2,plan,orders:facts.length,total:sum(facts.map(f=>f.story.amount)),last:facts.slice(-3)};}
function procure(s){if(!s.procurement?.enabled||s.progression.act<2)return;for(const p of P){const v=procurementQuote(s,p);if(!v.quantity)continue;const before=s.cash,o=order(s,p,v.quantity);storyFact(s,"procurement_order",{...v,orderId:o.id,cashBefore:before,policyReserve:s.procurement.reserve,policyDays:s.procurement.days},["NPC_002"]);}}
function validateProcurement(s){const q=s.procurement,fs=s.facts.filter(f=>f.type==="procurement_order");if(q!==undefined){need(q&&typeof q.enabled==="boolean"&&[2,3,4].includes(q.days)&&[300000,500000,750000].includes(q.reserve)&&s.progression.act>=2,"Polityka zatowarowania");}else need(!fs.length,"Brak polityki zatowarowania");const ids=new Set(),days=new Set();for(const f of fs){const a=f.story,l=s.ledger[a?.orderId-1],k=f.day+":"+a?.productId;need(P.includes(a?.productId)&&!ids.has(a.orderId)&&!days.has(k)&&f.day<s.progression.horizon&&s.progression.unlocks.some(x=>x.act===2&&x.day<f.day)&&[2,3,4].includes(a.policyDays)&&[300000,500000,750000].includes(a.policyReserve)&&Number.isSafeInteger(a.quantity)&&a.quantity>0&&a.quantity%pc(a.productId).order_step===0&&Number.isSafeInteger(a.unit)&&a.unit>0&&a.amount===a.quantity*a.unit&&Number.isSafeInteger(a.cashBefore)&&Number.isSafeInteger(a.protectedCash)&&a.protectedCash>=a.policyReserve&&a.cashBefore-a.amount>=a.protectedCash&&!a.blocked&&l?.type==="order_prepayment"&&l.day===f.day&&l.amount===a.amount&&l.cashDelta===-a.amount,"Automatyczne zamówienie");ids.add(a.orderId);days.add(k);}}
function close(s) { need(!s.pendingEvent, 'Rozwiąż kartę dnia');need(!director.choice(s),'Rozstrzygnij historię dnia');need(!recovery.choice(s),'Wybierz plan ratunkowy'); director.staffDelegate(s,{quote:reserve=>{const p=P[2],c=pc(p),incoming=sum(s.pendingOrders.filter(o=>o.productId===p).map(o=>o.quantity)),target=Math.min(c.capacity,c.base_demand*2),protectedCash=cashRisk(s).totalDue+reserve,quantity=Math.floor(Math.min(80,freeCapacity(s,p),Math.max(0,target-s.stock[p].quantity-incoming),Math.floor(Math.max(0,s.cash-protectedCash)/s.market[p].unitCost))/c.order_step)*c.order_step;return {quantity,amount:quantity*s.market[p].unitCost,protected:protectedCash};},order:q=>order(s,P[2],q),emit:(...a)=>storyFact(s,...a)});procure(s); const noises=map(p=>9000+draw(s,'demand',2001)),d=map(p=>demand(s,p,noises[p]));const baseShopDemand=demand(s,P[2],noises[P[2]],false),baseShopLimit=throughput(s,true,false); const avail = map(p => Math.min(d[p], s.stock[p].quantity)); const snapshot = techSnapshot(s); const blockedFor = (p) => fuelBlockedFor(s, p); const tenderContract=director.tenderActive(s),c=director.active(s)??tenderContract,limit=throughput(s),fleetFirst=tenderContract?tenderContract.priority==='TENDER':s.director.priority==='FLEET';const reserved=c&&fleetFirst&&!blockedFor(P[1])?Math.min(c.litres,s.stock[P[1]].quantity,limit):0;const [a,b]=allocate(blockedFor(P[0])?0:avail[P[0]],blockedFor(P[1])?0:Math.min(avail[P[1]],s.stock[P[1]].quantity-reserved),limit-reserved);const fleetSold=c&&!blockedFor(P[1])?Math.min(c.litres,s.stock[P[1]].quantity-b,limit-a-b):0; const shopLimit=throughput(s,true), food=gastro.sell(s,shopLimit,a+b+fleetSold,[...mod(s,'all_demand'),...mod(s,'shop_demand')].reduce((n,b)=>n*b/10000,1),{book:(...a)=>book(s,...a)});const sold = { [P[0]]: a, [P[1]]: b, [P[2]]: Math.min(avail[P[2]], shopLimit-(food?.sold??0)) }; const sales = map(p => { const n = sold[p]; const revenue = mul(n, s.market[p].price); const cogs = takeStock(s.stock[p], n); book(s, 'sales', revenue, revenue); book(s, 'cogs', cogs); const blocked = blockedFor(p); return { demand: d[p], sold: n, revenue, cogs, lostDemand: d[p] - n, lost: { stock: blocked ? 0 : d[p] - avail[p], blocked: blocked ? d[p] : 0, throughput: blocked ? 0 : avail[p] - n } }; }); const contractCost=takeStock(s.stock[P[1]],fleetSold),fleet=tenderContract?null:director.sell(s,fleetSold,contractCost,(...a)=>book(s,...a),(...a)=>storyFact(s,...a)),tender=tenderContract?director.tenderSettle(s,fleetSold,contractCost,storyHooks(s)):null;const infra=director.infraSettle(s,storyHooks(s),{demand:d[P[2]],sold:sales[P[2]].sold,cogs:sales[P[2]].cogs,price:s.market[P[2]].price,baseline:Math.min(avail[P[2]],baseShopDemand,Math.max(0,baseShopLimit-(food?.sold??0)))});const branch = closeBranch(s),regional=director.regionalSettle(s,storyHooks(s));const previousRival=s.network.rivalBusiness.closed;const rivalResult=rivalBusiness.settle(s);if(rivalResult.closed&&!previousRival)fact(s,'rival_closed');if(rivalResult.invest)fact(s,'rival_upgrade'); const revenue = sum(P.map(p => sales[p].revenue)) + (branch?.revenue ?? 0)+(fleet?.revenue??0)+ (food?.revenue??0)+(tender?.revenue??0)+(infra?.revenue??0)+(regional?.revenue??0), cogs = sum(P.map(p => sales[p].cogs)) + (branch?.cogs ?? 0)+(fleet?.cogs??0)+(food?.cogs??0)+(tender?.cogs??0)+(infra?.cogs??0)+(regional?.cogs??0); const payroll = mul(s.staff, O.staff_cost_per_day) + director.staffDailyPay(s)  + (branch?.payroll ?? 0)+(regional?.payroll??0), fixed = O.fixed_per_day + recovery.mobility(s) + (branch?.fixed ?? 0)+(infra?.fixed??0)+(regional?.fixed??0), interest = ratio(s.debt, O.annual_interest_bps, 365 * 10000); const otherIncome=s.storyIncomeToday, riskFine=director.riskLiability(s), expenses = s.expensesToday+riskFine+(director.termDue(s)?.interest??0), profit = revenue + otherIncome - cogs - payroll - fixed - interest - expenses, taxProxy = ratio(Math.max(0, profit), O.tax_proxy_bps, 10000); payArrears(s);mandatory(s, 'payroll', payroll);director.payRisk(s,storyHooks(s)); mandatory(s, 'fixed', fixed); mandatory(s, 'interest', interest); mandatory(s, 'tax_proxy', taxProxy); const principalDue = installmentDay(s.day) ? Math.min(s.debt, O.principal_installment) : 0; const principalPaid = Math.min(s.cash, principalDue); if (principalDue > 0) {
    s.debt -= principalDue;
    mandatory(s, 'principal_due', principalDue);
    fact(s, 'principal_due');
} const term=director.termSettle(s,storyHooks(s));if (s.day % O.wear_interval_days === 0 && a + b + fleetSold > 0) {
    for (const d of s.technical.devices)
        if (tech.operational(d, s.day) && (d.kind === 'DISPENSER' || sold[d.product] > 0 || (d.product===P[1]&&fleetSold>0)))
            d.condition = Math.max(0, d.condition - O.wear_per_day);
    syncCondition(s);
    fact(s, 'equipment_wear');
} s.dailyReports.push({ ...(food?{gastro:food}:{}),otherIncome,riskFine,fleet,...(tender?{tender}:{}),...(term?{term}:{}),...(infra?{infra}:{}),...(regional?{regional}:{}),branch, rival: structuredClone(s.network.rival), technical: snapshot, day: s.day, sales, revenue, cogs, payroll, fixed, interest, principalDue, principalPaid, expenses, profit, taxProxy, cash: s.cash, debt: s.debt, payableDue: s.payableDue, liquidation: liquidation(s) }); fact(s, 'day_closed');const failed=recovery.close(s,recoveryHooks(s));if(!failed)evaluateProgress(s);director.capitalFinish(s,storyHooks(s),failed);s.expensesToday = 0;s.storyIncomeToday=0; s.day++; if (failed)
    s.phase = 'INSOLVENT';
else if (s.day > s.progression.horizon)
    s.phase = 'FINISHED';
else
    open(s); }
function apply(old, a) { validate(old); need(old.phase === 'DECISION', 'Kampania zakończona'); need(a&&typeof a==='object','Nieprawidłowa akcja'); need(a.expectedDay===undefined||a.expectedDay===old.day,'Nieaktualny dzień decyzji'); need(a.expectedActionSeq===undefined||a.expectedActionSeq===old.actionSeq,'Nieaktualny stan decyzji'); const s = structuredClone(old); s.actionSeq++; switch (a.type) {
    case 'gastro_enable':case 'gastro_price':case 'gastro_equipment':case 'gastro_buy':gastro.act(s,a,{spend:(...args)=>spend(s,...args)});break;
    case 'staff_policy':director.staffPolicy(s,a,storyHooks(s));break;
    case 'recovery_action':recovery.act(s,a.option,recoveryHooks(s));break;
    case 'story_choice':director.choose(s,a,storyHooks(s));break;
    case 'infra_order':case 'infra_margin':case 'infra_service':director.infraAction(s,a,storyHooks(s));break;
    case 'tender_priority':director.tenderPriority(s,a.priority);break;
    case 'fleet_priority':need(director.active(s)&&['FLEET','RETAIL'].includes(a.priority),'Brak kontraktu lub polityki');s.director.priority=a.priority;break;
    case 'lease_station':
        leaseStation(s);
        break;
    case 'branch_reserve':
        need(s.network.branch, 'Brak drugiej stacji');
        integer(a.reserve, 0, MAX);
        s.network.branch.reserve = a.reserve;
        break;
    case 'device_repair':
    case 'device_inspect': {
        const d = s.technical.devices.find(x => x.id === a.deviceId);
        need(d, 'Nieznane urządzenie');
        const kind=a.type==='device_repair'?'repair':'inspection';
        const offer=kind==='repair'?tech.repairOffers(s.technical,d,s.day,s.cash,s.phase).find(o=>o.providerId===(a.providerId??(d.kind==='TANK'?'NPC_006':'NPC_003'))):null;
        if(kind==='repair')need(offer&&offer.available,offer?.reason??'Wykonawca nie obsługuje urządzenia');
        tech.startJob(d, kind, s.day, false, n => expense(s, n), e => technicalFact(s, e),offer);
        break;
    }
    case 'technical_policy':
        integer(a.reserve, 0, MAX);
        need(typeof a.enabled === 'boolean', 'Polityka');
        s.technical.auto = a.enabled;
        s.technical.reserve = a.reserve;
        runAuto(s);
        break;
    case 'offer_buy':
    case 'offer_decline':
    case 'offer_inspect':
    case 'offer_negotiate':
        marketAction(s, a);
        break;
    case 'marketing_start':marketingStart(s,a.kind);break;
    case 'margin':
        need(prod(a.productId) && pc(a.productId).margin_choices.includes(a.margin), 'Marża');
        s.market[a.productId].margin = a.margin;
        price(s, a.productId);
        break;
    case 'truck_service':
        director.truckAction(s,a.option,storyHooks(s));
        break;
    case 'station_margin':{const id=a.stationId,p=a.productId;need(P.slice(0,2).includes(p)&&[L.stationId,'STATION_003'].includes(id)&&(id===L.stationId?branchActive(s):director.regionalActive(s))&&(a.margin===null||pc(p).margin_choices.includes(a.margin)),'Lokalna marża');s.network.localMargins??={};s.network.localMargins[id]??={};if(a.margin===null)delete s.network.localMargins[id][p];else s.network.localMargins[id][p]=a.margin;break;}
    case 'regional_fuel_policy':director.regionalPolicy(s,a.manual);break;
    case 'regional_fuel_order':{need(P.slice(0,2).includes(a.productId)&&Number.isSafeInteger(a.quantity)&&a.quantity>0,'Paliwo regionalne');const u=s.market[a.productId].unitCost;need(s.cash-a.quantity*u>=300000+cashRisk(s).totalDue,'Ochrona rezerwy punktu');director.regionalOrder(s,a.productId,a.quantity,u,storyHooks(s));break;}
    case 'regional_close':director.regionalClose(s,storyHooks(s));break;
    case 'procurement_policy':need(s.progression.act>=2&&typeof a.enabled==='boolean'&&[2,3,4].includes(a.days)&&[300000,500000,750000].includes(a.reserve),'Polityka zatowarowania');s.procurement={enabled:a.enabled,days:a.days,reserve:a.reserve};break;
    case 'branch_fuel_policy':
        need(branchActive(s)&&typeof a.manual==='boolean','Polityka zatowarowania');s.network.branch.manualFuel=a.manual;break;
    case 'branch_fuel_order': {
        need(branchActive(s)&&P.slice(0,2).includes(a.productId),'Oddział niedostępny');integer(a.quantity,1,transportFree(s,a.productId,L.stationId));const cost=mul(a.quantity,s.market[a.productId].unitCost);need(s.cash-cost>=s.network.branch.reserve+cashRisk(s).totalDue,'Ochrona rezerwy oddziału i płatności');branchOrder(s,a.productId,a.quantity);break;
    }
    case 'transport_order': {
        const stationId=a.stationId??'STATION_001',v=logisticsQuote(s,a.productId,a.quantity,stationId);need(v.available,v.reason);director.logisticsDispatch(s,a.productId,a.quantity,transportFree(s,a.productId,stationId),storyHooks(s),stationId); }
        break;
    case 'order':
        order(s, a.productId, a.quantity);
        break;
    case 'borrow':
        borrow(s, a.amount);
        break;
    case 'repay':
        integer(a.amount, 1, s.debt);
        spend(s, 'repay', a.amount);
        s.debt -= a.amount;
        break;
    case 'maintenance':
        integer(a.points, 1, 10);
        need(s.maintenanceDay !== s.day, 'Konserwacja już zlecona');
        expense(s, mul(a.points, O.maintenance_cost_per_point));
        s.maintenanceDay = s.day;
        s.repairQueue.push({ dueDay: s.day + 1, points: a.points, unblock: false });
        break;
    case 'resolve': {
        need(s.pendingEvent && (a.option === 'A' || a.option === 'B'), 'Brak karty/opcja');
        const c = getCard(s.pendingEvent);
        need(a.eventId===undefined||a.eventId===c.id,'Nieaktualna karta zdarzenia');
        const es = c.options[a.option].effects;
        effects(s, es);
        fact(s, 'decision', c.id, a.option, es);
        s.pendingEvent = null;
        break;
    }
    case 'close':
        close(s);
        break;
    default: throw Error('Nieznana akcja');
} validate(s); return s; }
function currentEvent(s) { if (!s.pendingEvent)
    return null; const c = getCard(s.pendingEvent); return { id: c.id, title: c.title, options: ['A', 'B'].map(option => { let reason = null; try {
        apply(s, { type: 'resolve', option });
    }
    catch (e) {
        reason = e.message;
    } return { option, label: c.options[option].label, available: reason === null, reason }; }) }; }
// Reconcile prepaid goods, transfers and consumption against the same cash ledger.
// Regional stock has its own replay validator; these two pools never include it.
function validateInventoryLedger(s){
 const initial=sum(P.map(p=>mul(pc(p).initial_quantity,pc(p).initial_cost)));
 const main={initial,orders:0,orderCount:0,transfers:0,transferCount:0,cogs:0},branch={initial:0,orders:0,orderCount:0,transfers:0,transferCount:0,cogs:0};
 const reportDays=s.dailyReports.length,days=Array.from({length:reportDays},()=>({sales:0,cogs:0,branch_sales:0,branch_cogs:0,fleet_cogs:0,tender_cogs:0}));
 for(const l of s.ledger){
  switch(l.type){
   case 'order_prepayment':case 'branch_order_prepayment':{
    const v=l.type==='order_prepayment'?main:branch;need(l.cashDelta===-l.amount,'Przedpłata magazynowa');v.orders+=l.amount;v.orderCount++;break;
   }
   case 'branch_initial_stock':need(l.cashDelta===-l.amount,'Zatowarowanie oddziału');branch.initial+=l.amount;break;
   case 'delivery_transfer':case 'branch_delivery_transfer':{
    const v=l.type==='delivery_transfer'?main:branch;need(l.cashDelta===0,'Rozładunek nie jest płatnością');v.transfers+=l.amount;v.transferCount++;break;
   }
   case 'cogs':case 'branch_cogs':case 'fleet_cogs':case 'tender_cogs':{
    const v=l.type==='branch_cogs'?branch:main;need(l.cashDelta===0&&days[l.day-1],'Koszt sprzedanego zapasu');v.cogs+=l.amount;days[l.day-1][l.type]+=l.amount;break;
   }
   case 'sales':case 'branch_sales':need(l.cashDelta===l.amount&&days[l.day-1],'Wpływy ze sprzedaży');days[l.day-1][l.type]+=l.amount;break;
  }
 }
 for(const [i,r] of s.dailyReports.entries()){
  const d=days[i];need(d.sales===sum(P.map(p=>r.sales[p].revenue))&&d.cogs===sum(P.map(p=>r.sales[p].cogs))&&d.branch_sales===(r.branch?.revenue??0)&&d.branch_cogs===(r.branch?.cogs??0)&&d.fleet_cogs===(r.fleet?.cogs??0)&&d.tender_cogs===(r.tender?.cogs??0),'Rozliczenie sprzedaży i kosztu magazynowego');
 }
 function reconcile(v,stock,orders,costKey){
  const pending=sum(orders.map(o=>o[costKey])),value=sum(P.map(p=>stock?.[p]?.totalCost??0));
  need(v.orderCount===v.transferCount+orders.length&&v.orders===v.transfers+pending,'Niezgodność dostaw z księgą');
  need(v.initial+v.transfers-v.cogs===value,'Niezgodność wartości magazynu z księgą');
 }
 reconcile(main,s.stock,s.pendingOrders,'paidCost');
 reconcile(branch,s.network.branch?.stock,s.network.branch?.orders??[],'cost');
}
function validate(s) { need(s && s.schemaVersion === 1 && s.rulesVersion === exports.VERSION && s.contentVersion === '0.2' && s.campaignId === 'ERA_01' && s.stationId === 'STATION_001', 'Wersja zapisu lub kampania'); validateOpportunities(s); validateTechnical(s); validateNetwork(s);need(s.network.competitiveTender===undefined||s.network.competitiveTender===1,'Wersja przetargu');need(s.network.loyalty===undefined||s.network.loyalty===1,'Wersja lojalności');rivalBusiness.validate(s);director.validate(s);recovery.validate(s);progression.validate(s);gastro.validate(s);validateProcurement(s);validateMarketing(s); integer(s.seed, 0, 0xffffffff); for (const k of ['market', 'demand', 'event'])
    integer(s.rng[k], 0, 0xffffffff); integer(s.day, 1, s.progression.horizon+1); need(['DECISION', 'FINISHED', 'INSOLVENT'].includes(s.phase), 'Faza'); integer(s.cash); integer(s.debt, 0, s.creditLimit); need(s.creditLimit === config.initial.credit_limit, 'Limit'); integer(s.payableDue); need(s.phase === 'INSOLVENT' ? s.payableDue > 0 && s.cash === 0 : s.phase==='FINISHED'?s.payableDue===0:true, 'Wypłacalność'); need(s.phase === 'FINISHED' ? s.day === s.progression.horizon+1 : s.phase === 'DECISION' ? s.day <= s.progression.horizon : true, 'Dzień'); for (const k of ['condition', 'reputation', 'morale'])
    integer(s[k], 0, 100); integer(s.staff, 2, 6); for (const k of ['NPC_001', 'NPC_002', 'NPC_003'])
    integer(s.relations[k], -10, 10); integer(s.actionSeq); integer(s.expensesToday);integer(s.storyIncomeToday);need(s.storyIncomeToday===sum(s.ledger.filter(l=>['risk_return','cash_shortage_return','damage_indemnity'].includes(l.type)&&l.day===s.day).map(l=>l.amount)),'Przychód pozaoperacyjny'); integer(s.maintenanceDay, 0, s.day); need(typeof s.fuel_blocked === 'boolean', 'Blokada'); need(Array.isArray(s.pendingOrders) && Array.isArray(s.ledger) && Array.isArray(s.dailyReports) && Array.isArray(s.facts) && Array.isArray(s.repairQueue) && Array.isArray(s.modifiers) && Array.isArray(s.eventQueue), 'Kolejki'); for (const p of P) {
    const q = s.stock[p], m = s.market[p];
    integer(q.quantity, 0, capacity(s, p));
    integer(q.totalCost);
    need(q.quantity !== 0 || q.totalCost === 0, 'Zapas zerowy');
    integer(m.unitCost, 1, 10000);
    integer(m.adjust, -10000, 10000);
    need(pc(p).margin_choices.includes(m.margin) && m.price === Math.max(1, m.unitCost + m.margin + m.adjust), 'Cena');
    need(freeCapacity(s, p) >= 0, 'Pojemność');
} const seen = new Set(); for (const o of s.pendingOrders) {
    integer(o.id, 1, s.ledger.length);
    need(!seen.has(o.id) && prod(o.productId), 'Dostawa');
    seen.add(o.id);
    integer(o.quantity, 1, capacity(s, o.productId));
    integer(o.unitCost, 1, 10000);
    need(o.paidCost === mul(o.quantity, o.unitCost) && o.quantity % pc(o.productId).order_step === 0, 'Koszt dostawy');
    const row=s.ledger[o.id-1];need(row?.type==='order_prepayment'&&row.amount===o.paidCost&&row.cashDelta===-o.paidCost&&row.day<o.dueDay,'Księga dostawy');
    integer(o.dueDay, 1, 400);
    need(o.dueDay >= s.day, 'Termin dostawy');
} integer(s.assets.equipmentValue); need(typeof s.assets.coffee === 'boolean' && !(s.assets.coffee && s.assets.coffeeDue !== null), 'Kawa'); if (s.assets.coffeeDue !== null)
    integer(s.assets.coffeeDue, s.day, 400); for (const r of s.repairQueue) {
    integer(r.dueDay, s.day, 400);
    integer(r.points, 1, 100);
    need(typeof r.unblock === 'boolean', 'Naprawa');
} need(s.repairQueue.filter(r => r.unblock).length <= 1, 'Duplikat naprawy'); for (const m of s.modifiers) {
    need(groups.includes(m.target), 'Modyfikator');
    integer(m.bps, 1, 30000);
    integer(m.until, 1, 400);
} for (const q of s.eventQueue) {
    need(getCard(q.id).delivery === 'scheduled', 'Kolejka kart');
    integer(q.dueDay, 1, 400);
    integer(q.seq, 0, s.actionSeq);
} for (const [id, d] of Object.entries(s.cooldowns)) {
    getCard(id);
    integer(d, 1, s.day);
} if (s.pendingEvent !== null) {
    getCard(s.pendingEvent);
    need(s.phase === 'DECISION', 'Karta terminalna');
} need(s.dailyReports.length === s.day - 1, 'Historia'); for (let i = 0; i < s.dailyReports.length; i++) {
    const r = s.dailyReports[i];
    integer(r.principalDue, 0, O.principal_installment);
    integer(r.principalPaid, 0, r.principalDue);
    need((O.principal_due_days.includes(r.day) || r.principalDue === 0) && r.principalDue - r.principalPaid <= r.payableDue, 'Rata');
    need(r.technical && Array.isArray(r.technical.offlineDevices) && Array.isArray(r.technical.blockedProducts) && r.technical.blockedProducts.every(p => p === P[0] || p === P[1]), 'Raport techniczny');
    integer(r.technical.fuelCapacity);
    validateRival(r.rival, r.day);
    if (r.branch)
        validateBranchReport(r.branch);
    need(r.revenue === sum(P.map(p => r.sales[p].revenue)) + (r.branch?.revenue ?? 0)+(r.fleet?.revenue??0)+(r.gastro?.revenue??0)+(r.tender?.revenue??0)+(r.infra?.revenue??0)+(r.regional?.revenue??0) && r.cogs === sum(P.map(p => r.sales[p].cogs)) + (r.branch?.cogs ?? 0)+(r.fleet?.cogs??0)+(r.gastro?.cogs??0)+(r.tender?.cogs??0)+(r.infra?.cogs??0)+(r.regional?.cogs??0), 'Raport skonsolidowany');
    need(r.day === i + 1 && r.profit === r.revenue + (r.otherIncome??0) - r.cogs - r.fixed - r.payroll - r.interest - r.expenses, 'Raport');
    for (const p of P) {
        const x = r.sales[p];
        for (const k of ['demand', 'sold', 'revenue', 'cogs', 'lostDemand'])
            integer(x[k]);
        need(x.demand - x.sold === x.lostDemand && x.lostDemand === x.lost.stock + x.lost.blocked + x.lost.throughput, 'Popyt');
    }
} let cash = config.initial.cash; for (let i = 0; i < s.ledger.length; i++) {
    const l = s.ledger[i];
    need(l.seq === i + 1, 'Księga');
    integer(l.actionSeq, 0, s.actionSeq);
    integer(l.day, 1, s.day);
    integer(l.amount);
    integer(l.cashDelta, -MAX, MAX);
    cash += l.cashDelta;
    integer(cash);
} need(cash === s.cash, 'Niezgodność gotówki z księgą'); validateInventoryLedger(s); for (let i = 0; i < s.facts.length; i++) {
    const f = s.facts[i];
    need(f.id === i + 1 && typeof f.type === 'string' && Array.isArray(f.actualEffects) && Array.isArray(f.actorIds) && Array.isArray(f.witnessIds) && ['public', 'private'].includes(f.visibility), 'Fakt');
    integer(f.day, 1, s.day);
} }
function save(s) { validate(s); return JSON.stringify(s); }
function load(raw) { const s = JSON.parse(raw); if(s && ['0.3.4','0.3.5','0.3.6','0.3.7','0.3.8','0.3.9','0.3.10','0.3.11','0.3.12','0.3.13','0.3.14','0.3.15','0.3.16','0.3.17','0.3.18','0.3.19','0.3.20','0.3.21','0.3.22','0.3.23','0.3.24','0.3.25','0.3.26','0.3.27','0.3.28','0.3.29','0.3.30','0.3.31','0.3.32','0.3.33','0.3.34','0.3.35','0.3.36','0.3.37'].includes(s.rulesVersion) && s.schemaVersion===1){s.rulesVersion=exports.VERSION;if(!s.network.rivalBusiness)s.network.rivalBusiness=rivalBusiness.initial(s.seed,s.day);if(!s.gastro)s.gastro=gastro.init();if(!s.director)s.director=director.init(s.day,s.phase);else director.migrate(s);s.storyIncomeToday??=0;if(!s.recovery)s.recovery=recovery.init(s);if(!s.progression){s.progression=progression.init(60);if(s.phase!=='INSOLVENT')evaluateProgress(s);if(s.phase==='FINISHED'&&s.day===31){s.phase='DECISION';open(s);}}} validate(s); return s; }
function validateBargain(s,o){const b=o.bargain;if(!b){need(o.status!=='RIVAL_SOLD'&&!(s.opportunities.bargaining===1&&opportunities_1.featured(o.created)),'Brak historii oferty');return;}const f=s.facts[b.offerFact-1];need(s.opportunities.bargaining===1&&s.seasonal&&opportunities_1.featured(o.created)&&Number.isSafeInteger(b.ask)&&b.ask>0&&f?.type==='offer_featured'&&f.day===o.created&&f.detail?.offerId===o.id&&f.detail.amount===b.ask,'Oferta wyróżniona');if(o.kind!=='FUEL')need(b.ask===opportunities_1.newOffers(s.seed,o.created).find(x=>x.kind===o.kind).price,'Cena wyjściowa');else {const r=s.dailyReports[o.created-1]?.rival??(o.created===s.day?s.network.rival:null);need(r&&b.ask===ratio(r.prices[P[0]]-r.margins[P[0]],88+opportunities_1.roll(s.seed,o.created,13,9),100)*1000,'Cena wyjściowa paliwa');}const r=b.response;if(r){const expected=opportunities_1.respond(s.seed,o,r.pct),ff=s.facts[r.factId-1];need([5,10,15].includes(r.pct)&&r.day>=o.created&&r.day<=o.expires&&r.day<=s.day&&r.outcome===expected.outcome&&r.price===expected.price&&o.price===r.price&&o.negotiated&&ff?.type===(r.outcome==='WITHDRAWN'?'offer_withdrawn':'offer_negotiated')&&ff.day===r.day&&ff.detail?.offerId===o.id&&ff.detail.amount===b.ask-r.price&&JSON.stringify(ff.detail.bargain)===JSON.stringify({pct:r.pct,...expected}),'Kontroferta');need((r.outcome==='WITHDRAWN')===(o.status==='WITHDRAWN'),'Odpowiedź sprzedawcy');}else need(!o.negotiated&&o.price===b.ask&&o.status!=='WITHDRAWN','Cena bez negocjacji');if(o.status==='RIVAL_SOLD'){const ff=s.facts[b.lostFact-1];need(b.lostDay<=s.day&&opportunities_1.rivalBuys(s.seed,o,b.lostDay)&&(!r||r.day<b.lostDay)&&ff?.type==='offer_rival_bought'&&ff.day===b.lostDay&&ff.detail?.offerId===o.id&&ff.detail.amount===o.price,'Zakup przez rywala');}else need(b.lostDay===null&&b.lostFact===null,'Nieaktualna sprzedaż rywala');if(o.status==='BOUGHT'){const p=b.purchase,l=s.ledger[p?.seq-1],ff=s.facts[p?.factId-1];need(p&&p.day>=o.created&&p.day<=o.expires&&p.day<=s.day&&(!r||r.day<=p.day)&&l?.type===(o.kind==='FUEL'?'order_prepayment':'capex')&&l.day===p.day&&l.amount===o.price&&l.cashDelta===-o.price&&ff?.type==='offer_bought'&&ff.day===p.day&&ff.detail?.offerId===o.id&&ff.detail.amount===o.price+(o.kind==='FUEL'?0:o.repairCost),'Zakup wynegocjowany');}else need(b.purchase===null,'Nieaktualny zakup');}
function validateOpportunities(s) { need(s.opportunities && Array.isArray(s.opportunities.offers) && Array.isArray(s.opportunities.upgrades), 'Rynek ofert'); need(s.opportunities.bargaining===undefined||s.opportunities.bargaining===1&&s.seasonal&&s.progression.horizon===365,'Tryb negocjacji');const ids = new Set(); for (const o of s.opportunities.offers) {
    need(!ids.has(o.id) && ['DISPENSER', 'SHELVES', 'FUEL'].includes(o.kind) && o.id === `OFFER_${o.created}_${o.kind}`, 'ID oferty');
    ids.add(o.id);
    integer(o.created, 2, s.progression.horizon);
    need(o.created <= s.day && o.expires === o.created + 2, 'Termin oferty');
    integer(o.price, 1);
    integer(o.quality, 45, 100);
    integer(o.repairCost);
    need(typeof o.inspected === 'boolean' && typeof o.negotiated === 'boolean' && ['OPEN', 'BOUGHT', 'DECLINED', 'EXPIRED', 'WITHDRAWN','RIVAL_SOLD'].includes(o.status), 'Stan oferty');
    need(o.kind !== 'FUEL' || o.price % 1000 === 0, 'Cena partii');
    need(o.repairCost === (o.quality < 75 ? (75 - o.quality) * 4000 : 0), 'Koszt naprawy');
    validateBargain(s,o);
} const kinds = new Set(); for (const u of s.opportunities.upgrades) {
    const o = s.opportunities.offers.find(x => x.id === u.offerId);
    need(o && o.status === 'BOUGHT' && o.kind === u.kind && !kinds.has(u.kind), 'Modernizacja');
    kinds.add(u.kind);
    need(u.cost === o.price + o.repairCost && u.quality === Math.max(o.quality, 75), 'Koszt modernizacji');
    integer(u.dueDay, 3, s.progression.horizon+2);
    need(typeof u.installed === 'boolean' && (u.installed ? u.dueDay <= s.day : u.dueDay >= s.day), 'Termin modernizacji');
} }
function syncCondition(s) { s.condition = tech.aggregate(s.technical); }
function technicalFact(s, e) { fact(s, e.type); const f = s.facts.at(-1); f.device = { deviceId: e.device.id, label: tech.label(e.device), amount: e.amount, condition: e.device.condition, automatic: e.automatic, ...((e.job??e.device.job)?.providerId?{providerId:(e.job??e.device.job).providerId,dueDay:(e.job??e.device.job).dueDay}:{}) }; f.witnessIds = ['NPC_002', 'NPC_003']; }
function runAuto(s) { tech.autoTechnical(s.technical, s.day, () => s.cash, n => expense(s, n), e => technicalFact(s, e)); }
function listDevices(s) { validate(s); return s.technical.devices.map(d => ({ ...structuredClone(d), label: tech.label(d), operational: tech.operational(d, s.day), daysRemaining: d.dueDay - s.day, status: d.job ? 'SERVICE' : d.fault || d.condition <= tech.TECH_RULES.faultHardThreshold ? 'FAULT' : d.dueDay < s.day ? 'OVERDUE' : 'READY', repairOffers:tech.repairOffers(s.technical,d,s.day,s.cash,s.phase), actions: ['repair', 'inspection'].map(kind => { const cost = tech.quote(d, kind); const reason = s.phase !== 'DECISION' ? 'Kampania zakończona' : tech.jobReason(d, kind) ?? (s.cash < cost ? 'Brak gotówki' : null); return { kind, cost, available: reason === null, reason }; }), history: s.facts.filter(f => f.device?.deviceId === d.id || d.sourceOfferId && f.detail?.offerId === d.sourceOfferId).map(f => structuredClone(f)) })); }
function validateTechnical(s) { const t = s.technical; need(t && Array.isArray(t.devices) && typeof t.auto === 'boolean', 'Kartoteka'); integer(t.reserve); integer(t.lastAutoDay, 0, s.day); const ids = new Set(); const bases = tech.TECH_RULES.devices; need(t.devices.length === bases.length + s.opportunities.upgrades.filter(u => u.kind === 'DISPENSER' && u.installed).length, 'Liczba urządzeń'); for (const d of t.devices) {
    need(typeof d.id === 'string' && !ids.has(d.id), 'ID urządzenia');
    ids.add(d.id);
    const base = bases.find(b => b.id === d.id);
    if (base) {
        need(d.kind === base.kind && d.product === base.product && d.year === base.year && d.capacity === base.capacity && d.sourceOfferId === null, 'Urządzenie bazowe');
    }
    else {
        const u = s.opportunities.upgrades.find(u => u.kind === 'DISPENSER' && u.installed && u.offerId === d.sourceOfferId);
        need(u && d.id === `DISP_${u.offerId}` && d.kind === 'DISPENSER' && d.product === 'BOTH' && d.capacity === tech.TECH_RULES.upgradeDispenser.capacity && d.year === tech.TECH_RULES.upgradeDispenser.year, 'Powiązanie z zakupem');
    }
    integer(d.condition, 0, 100);
    integer(d.dueDay, 1, s.progression.horizon+400);
    need(typeof d.fault === 'boolean', 'Awaria');
    if (d.job !== null) {
        need(d.job && ['repair', 'inspection'].includes(d.job.kind) && typeof d.job.automatic === 'boolean', 'Zlecenie');
        integer(d.job.dueDay, s.day, 400);
        integer(d.job.cost, 1);
         if(d.job.providerId!==undefined){
          const c=tech.CONTRACTORS.find(c=>c.id===d.job.providerId);
          need(d.job.kind==='repair'&&c&&c.kinds.includes(d.kind)&&d.job.target===c.target,'Wykonawca');
          integer(d.job.orderedDay,1,s.day);integer(d.job.startDay,d.job.orderedDay,d.job.dueDay);integer(d.job.partsDay,d.job.startDay,d.job.dueDay-1);
          need(d.job.dueDay===d.job.partsDay+c.work,'Harmonogram');
         }
    }
} need(bases.every(b => ids.has(b.id)) && s.condition === tech.aggregate(t), 'Niespójny stan techniczny'); }
function technicalStatus(s) { validate(s); return { ...techSnapshot(s), auto: s.technical.auto, reserve: s.technical.reserve, lastAutoDay: s.technical.lastAutoDay, deliveryRisks: s.pendingOrders.filter(o => { const d = tech.tank(s.technical, o.productId); return d && (!tech.operational(d, s.day) || d.dueDay < o.dueDay); }).map(o => structuredClone(o)), condition: s.condition }; }
// NR-004D: one corporate ledger and clock. The branch is a managed lease, not yet a full editable station.
const L = net.RULES.lease;
const fuelValues = (s, k) => ({ PRODUCT_001: s.market.PRODUCT_001[k], PRODUCT_002: s.market.PRODUCT_002[k] });
const branchActive = (s) => !!s.network.branch && s.day >= s.network.branch.openDay;
const branchDailyCost = (s) => branchActive(s) ? config.expansion.rent_per_day + L.dailyStaff * O.staff_cost_per_day : 0;
const branchCapacity = (p) => p === P[2] ? L.shopCapacity : L.fuelCapacity;
const branchTarget = (p) => p === P[2] ? L.targetShop : L.targetFuel;
function networkFact(s, type, amount, productId, quantity) { fact(s, type); const f = s.facts.at(-1); f.network = { stationId: L.stationId, amount, ...(productId ? { productId, quantity } : {}) }; f.witnessIds = ['NPC_001', 'NPC_002', 'NPC_003']; }
function leaseQuote(s) { const window = net.leaseWindow(s.day); const quantities = map(p => p === P[2] ? L.initialShop : L.initialFuel); const cost = sum(P.map(p => mul(quantities[p], s.market[p].unitCost))); const deposit = config.expansion.deposit, reserve = config.expansion.reserve_min; const reason = s.phase !== 'DECISION' ? 'Kampania zakończona' : s.payableDue>0?'Najpierw ureguluj zaległości':s.network.branch ? 'Umowa już zawarta' : !window ? 'Brak aktualnej oferty' : s.progression.horizon>30&&s.progression.act<2?'Najpierw odblokuj rozdział Drugi szyld':s.day+L.openingDelay>s.progression.horizon?'Otwarcie poza horyzontem pilotażu':s.cash < deposit + cost + reserve ? 'Brak środków i rezerwy' : null; return { stationId: L.stationId, window, quantities, stockCost: cost, deposit, reserve, requiredCash: deposit + cost + reserve, openDay: s.day + L.openingDelay, dailyRent: config.expansion.rent_per_day, dailyPayroll: L.dailyStaff * O.staff_cost_per_day, available: reason === null, reason }; }
function leaseStation(s) { const q = leaseQuote(s); need(q.available, q.reason ?? 'Oferta'); spend(s, 'branch_deposit', q.deposit); spend(s, 'branch_initial_stock', q.stockCost); s.network.branch = { stationId: L.stationId, contractDay: s.day, openDay: q.openDay, deposit: q.deposit, reserve: q.reserve, stock: map(p => ({ quantity: q.quantities[p], totalCost: mul(q.quantities[p], s.market[p].unitCost) })), orders: [], lastOrderDay: 0 }; networkFact(s, 'branch_leased', q.deposit + q.stockCost); }
function openBranch(s) { const b = s.network.branch; if (!b || !branchActive(s))
    return; if (s.day === b.openDay)
    networkFact(s, 'branch_opened', 0); for (const o of b.orders.filter(x => x.dueDay <= s.day)) {
    if(!director.logisticsCanDeliver(s,{id:o.ledgerSeq})){o.dueDay=s.day+1;continue;}
    b.stock[o.productId].quantity += o.quantity;
    b.stock[o.productId].totalCost += o.cost;
    book(s, 'branch_delivery_transfer', o.cost);director.logisticsDelivered(s,{...o,id:o.ledgerSeq},storyHooks(s));
} b.orders = b.orders.filter(o => o.dueDay > s.day); if (b.lastOrderDay === s.day || s.day >= s.progression.horizon)
    return; b.lastOrderDay = s.day; const reserved = b.reserve + cashRisk(s).totalDue; for (const p of P) {
    if(b.manualFuel&&p!==P[2])continue;
    const step = pc(p).order_step;
    const due = sum(b.orders.filter(o => o.productId === p).map(o => o.quantity));
    const wanted = Math.min(scale(branchTarget(p),[director.roadFactor(s,'branch'),seasonal.traffic(s,p)]) - b.stock[p].quantity - due, branchCapacity(p) - b.stock[p].quantity - due);
    const qty = Math.min(Math.floor(Math.max(0, wanted) / step), Math.floor(Math.max(0, s.cash - reserved) / (s.market[p].unitCost * step))) * step;
    if (qty <= 0)
        continue;
    const cost = mul(qty, s.market[p].unitCost);
    spend(s, 'branch_order_prepayment', cost);
    b.orders.push({ productId: p, quantity: qty, unitCost: s.market[p].unitCost, cost, dueDay: s.day + 1, ledgerSeq: s.ledger.length });
} }
function closeBranch(s) { const b = s.network.branch; if (!b || !branchActive(s))
    return null; const ds = map(p => { const i = P.indexOf(p); const base = i === 2 ? L.dailyShopDemand : L.dailyFuelDemand[i]; const reference = i === 2 ? s.market[p].unitCost + pc(p).margin_choices[1] : s.network.rival.prices[p]; const factor = clamp(10000 - ratio(i === 2 ? config.market.elasticity_shop_bps : config.market.elasticity_fuel_bps, localPrice(s,L.stationId,p) - reference, reference), 2500, 18000); return scale(base, [factor, 9000 + (0, opportunities_1.roll)(s.seed, s.day, 610 + i, 2001),director.roadFactor(s,'branch'),seasonal.traffic(s,p)]); }); const available = map(p => Math.min(ds[p], b.stock[p].quantity)); const [a, c] = allocate(available[P[0]], available[P[1]], L.dailyFuelThroughput); const sold = { [P[0]]: a, [P[1]]: c, [P[2]]: Math.min(available[P[2]], L.dailyShopThroughput) }; const sales = map(p => { const n = sold[p], revenue = mul(n, localPrice(s,L.stationId,p)), cogs = takeStock(b.stock[p], n); book(s, 'branch_sales', revenue, revenue); book(s, 'branch_cogs', cogs); return { demand: ds[p], sold: n, revenue, cogs, lostDemand: ds[p] - n, lost: { stock: ds[p] - available[p], blocked: 0, throughput: available[p] - n } }; }); const revenue = sum(P.map(p => sales[p].revenue)), cogs = sum(P.map(p => sales[p].cogs)), fixed = config.expansion.rent_per_day, payroll = L.dailyStaff * O.staff_cost_per_day; return { stationId: L.stationId, sales, revenue, cogs, fixed, payroll, contribution: revenue - cogs - fixed - payroll }; }
function branchValue(s) { const b = s.network.branch; return b ? ratio(b.deposit, L.depositRecoveryBps, 10000) + ratio(sum(P.map(p => b.stock[p].totalCost)) + sum(b.orders.map(o => o.cost)), 8500, 10000) : 0; }
function networkStatus(s) { validate(s); const b = s.network.branch; return { rival: structuredClone(s.network.rival), comparison: net.FUEL.map(p => ({ productId: p, player: s.market[p].price, rival: s.network.rival.prices[p], difference: s.market[p].price - s.network.rival.prices[p] })), lease: leaseQuote(s), branch: b ? { ...structuredClone(b), active: branchActive(s), dailyCost: branchDailyCost(s), estimatedLiquidation: branchValue(s), reports: s.dailyReports.flatMap(r => r.branch ? [{ day: r.day, ...structuredClone(r.branch) }] : []) } : null, regional:director.regionalStatus(s),stations: 1 + Number(branchActive(s))+Number(director.regionalActive(s)) }; }
function validateRival(r, day) { need(r && r.id === net.RULES.rival.id && r.day === day, 'Rywal'); for (const p of net.FUEL) {
    integer(r.margins[p], net.RULES.rival.minMargin, net.RULES.rival.maxMargin);
    integer(r.prices[p], 1, 10030);
} }
function validateBranchReport(r) { need(r.stationId === L.stationId, 'Raport stacji'); for (const p of P) {
    const x = r.sales[p];
    for (const k of ['demand', 'sold', 'revenue', 'cogs', 'lostDemand'])
        integer(x[k]);
    need(x.demand - x.sold === x.lostDemand && x.lostDemand === x.lost.stock + x.lost.blocked + x.lost.throughput && x.lost.blocked === 0, 'Popyt stacji');
} need(r.revenue === sum(P.map(p => r.sales[p].revenue)) && r.cogs === sum(P.map(p => r.sales[p].cogs)) && r.fixed === config.expansion.rent_per_day && r.payroll === L.dailyStaff * O.staff_cost_per_day && r.contribution === r.revenue - r.cogs - r.fixed - r.payroll, 'Wynik stacji'); }
function validateNetwork(s) { const n = s.network; need(n && typeof n === 'object', 'Sieć');if(n.localMargins!==undefined){need(n.localMargins&&typeof n.localMargins==='object'&&!Array.isArray(n.localMargins),'Ceny lokalne');for(const [id,ms] of Object.entries(n.localMargins)){need([L.stationId,'STATION_003'].includes(id)&&ms&&typeof ms==='object'&&!Array.isArray(ms)&&(id===L.stationId?!!n.branch:director.regionalStatus(s)?.route==='BUY'),'Lokalizacja cen');for(const [p,m] of Object.entries(ms))need(P.slice(0,2).includes(p)&&pc(p).margin_choices.includes(m),'Marża lokalna');}} validateRival(n.rival, s.phase === 'DECISION' ? s.day : s.day - 1); for (const p of net.FUEL)
    need(n.rival.prices[p] === s.market[p].unitCost + n.rival.margins[p], 'Cena rywala'); const b = n.branch; if (!b) {
    need(!s.dailyReports.some(r => r.branch) && !s.ledger.some(l => l.type.startsWith('branch_')), 'Raport bez stacji');
    return;
} need(b.stationId === L.stationId && leaseWindowValid(b.contractDay) && b.contractDay <= s.day && b.openDay === b.contractDay + L.openingDelay && b.deposit === config.expansion.deposit, 'Umowa dzierżawy'); integer(b.reserve); need(b.manualFuel===undefined||typeof b.manualFuel==='boolean','Polityka paliwowa oddziału'); integer(b.lastOrderDay, 0, s.day); need(Array.isArray(b.orders), 'Dostawy stacji'); for (const p of P) {
    const q = b.stock[p];
    integer(q.quantity, 0, branchCapacity(p));
    integer(q.totalCost);
    need(q.quantity !== 0 || q.totalCost === 0, 'Zapas stacji');
    need(q.quantity + sum(b.orders.filter(o => o.productId === p).map(o => o.quantity)) <= branchCapacity(p), 'Pojemność stacji');
} const seen = new Set(); for (const o of b.orders) {
    need(prod(o.productId) && !seen.has(o.ledgerSeq), 'Dostawa stacji');
    seen.add(o.ledgerSeq);
    integer(o.quantity, 1, branchCapacity(o.productId));
    integer(o.unitCost, 1, 10000);
    need(o.cost === mul(o.quantity, o.unitCost) && o.quantity % pc(o.productId).order_step === 0, 'Koszt dostawy stacji');
    integer(o.dueDay, s.day, 400);
    const row = s.ledger[o.ledgerSeq - 1];
    need(row?.type === 'branch_order_prepayment' && row.amount === o.cost && row.cashDelta === -o.cost, 'Księga dostawy stacji');
} need(s.ledger.filter(x => x.type === 'branch_deposit').length === 1 && s.ledger.some(x => x.type === 'branch_deposit' && x.amount === b.deposit && x.cashDelta === -b.deposit && x.day === b.contractDay) && s.ledger.filter(x => x.type === 'branch_initial_stock').length === 1 && s.ledger.some(x => x.type === 'branch_initial_stock' && x.cashDelta === -x.amount && x.day === b.contractDay), 'Księga umowy'); for (const r of s.dailyReports)
    need(Boolean(r.branch) === (r.day >= b.openDay), 'Historia stacji'); }
function leaseWindowValid(day) { return Number.isSafeInteger(day) && net.leaseWindow(day) !== null; }

