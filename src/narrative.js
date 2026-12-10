"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NPCS = exports.STORY_VERSION = void 0;
exports.validateStory = validateStory;
exports.getNarrative = getNarrative;
const engine_1 = require("./engine");
const events_core_json_1 = __importDefault(require("../config/events_core.json"));
const story_1998_json_1 = __importDefault(require("../config/story_1998.json"));
exports.STORY_VERSION = '0.2.0';
exports.NPCS = ['NPC_001', 'NPC_002', 'NPC_003'];
const names = { NPC_001: 'Ryszard „Rysiek” Kocur', NPC_002: 'Lucyna „Lusia” Kwiatkowska', NPC_003: 'Janusz „Majster” Śrubka' };
const moods = { NPC_001: ['confident', 'nervous', 'angry', 'reassuring'], NPC_002: ['neutral', 'skeptical', 'irritated', 'sarcastic'], NPC_003: ['neutral', 'shocked', 'facepalm', 'satisfied'] };
const content = story_1998_json_1.default;
const cardMap = new Map(events_core_json_1.default.map(c => [c.id, c]));
function need(v, msg) { if (!v)
    throw Error(msg); }
function validateStory() { need(Object.keys(content).length === events_core_json_1.default.length, 'Liczba kart narracji'); for (const c of events_core_json_1.default) {
    const v = content[c.id];
    need(v && v.audience.length > 0 && new Set(v.audience).size === v.audience.length && v.audience.every(n => exports.NPCS.includes(n)), 'Odbiorcy ' + c.id);
    for (const opt of ['A', 'B']) {
        need(v[opt].length > 0 && v[opt].length <= 2, 'Dialog ' + c.id);
        for (const l of v[opt])
            need(v.audience.includes(l.npc) && moods[l.npc].includes(l.mood) && l.text.trim().length > 0, 'Linia ' + c.id);
    }
} return { cards: events_core_json_1.default.length, options: events_core_json_1.default.length * 2, lines: Object.values(content).reduce((n, c) => n + c.A.length + c.B.length, 0) }; }
validateStory();
const image = (npc) => `interview/${npc.toLowerCase()}_interview_1998.webp`;
const portrait = (npc, mood) => `portrait/${npc.toLowerCase()}_${mood}_1998.webp`;
// Replay scheduled-event facts without mutating economic state. Queue order is due day, event ID, then creation order.
function links(facts) {
    const result = new Map();
    const active = new Map();
    const queue = [];
    for (const f of facts) {
        if ((f.type === 'present' || f.type === 'scheduled_cancelled') && f.eventId) {
            const c = cardMap.get(f.eventId);
            if (c?.delivery === 'scheduled') {
                queue.sort((a, b) => a.due - b.due || a.id.localeCompare(b.id) || a.factId - b.factId);
                const i = queue.findIndex(q => q.id === f.eventId && q.due <= f.day);
                if (i >= 0) {
                    const q = queue.splice(i, 1)[0];
                    result.set(f.id, q.factId);
                }
            }
            if (f.type === 'present')
                active.set(f.eventId, f.id);
        }
        if (f.type === 'decision' && f.eventId) {
            const present = active.get(f.eventId);
            if (present !== undefined && result.has(present))
                result.set(f.id, result.get(present));
            active.delete(f.eventId);
            for (const e of f.actualEffects)
                if (e.op === 'schedule_event' && e.event_id && e.delay)
                    queue.push({ id: e.event_id, due: f.day + e.delay, factId: f.id });
        }
    }
    return result;
}
function audience(f) { if (f.type === 'repair_received')
    return ['NPC_003']; if ((f.type !== 'present' && f.type !== 'decision') || !f.eventId)
    return []; const base = content[f.eventId]?.audience ?? []; if (f.visibility === 'public')
    return base; return base.filter(n => f.actorIds.includes(n) || f.witnessIds.includes(n)); }
function mem(f, parent) { return { factId: f.id, day: f.day, kind: f.type === 'decision' ? 'decision' : f.type === 'repair_received' ? 'repair' : 'event', title: f.eventId ? cardMap.get(f.eventId)?.title ?? f.eventId : 'Zakończono pracę serwisową', ...(f.option ? { option: f.option } : {}), ...(parent !== undefined ? { parentFactId: parent } : {}) }; }
function make(id, day, l, factIds, kind) { return { id, day, npc: l.npc, name: names[l.npc], mood: l.mood, text: l.text, factIds, image: image(l.npc), portrait: portrait(l.npc, l.mood), kind }; }
function getNarrative(s) {
    (0, engine_1.validate)(s);
    const parents = links(s.facts);
    const memories = Object.fromEntries(exports.NPCS.map(n => [n, []]));
    const interviews = [];
    let lastCatch = -100;
    for (const f of s.facts) {
        if (f.network) {
            const d = f.network;
            const previous = s.facts.filter(x => x.id < f.id && x.network?.stationId === d.stationId);
            let l;
            if (f.type === 'branch_leased')
                l = { npc: 'NPC_002', mood: 'skeptical', text: `Druga stacja: kaucja i pierwszy zapas kosztowały ${(d.amount / 100).toFixed(2).replace('.', ',')} zł. Teraz proszę pamiętać o czynszu i wypłatach.` };
            if (f.type === 'branch_opened')
                l = { npc: 'NPC_001', mood: 'confident', text: 'Druga stacja gotowa do sprzedaży. Teraz mamy sieć. Dwie to też sieć.' };
            if (l) {
                for (const npc of exports.NPCS)
                    if (f.witnessIds.includes(npc))
                        memories[npc].push({ factId: f.id, day: f.day, kind: 'network', title: d.stationId, ...(previous.length ? { parentFactId: previous.at(-1).id } : {}) });
                interviews.push(make(`N${f.id}`, f.day, l, [...previous.slice(-1).map(x => x.id), f.id], 'network'));
            }
            continue;
        }
        if (f.device && f.type.startsWith('tech_')) {
            const d = f.device;
            const related = s.facts.filter(x => x.id < f.id && x.device?.deviceId === d.deviceId);
            const money = (d.amount / 100).toFixed(2).replace('.', ',') + ' zł';
            let l;
            if (f.type === 'tech_fault')
                l = { npc: 'NPC_003', mood: 'facepalm', text: `${d.label}: awaria. Stan ${d.condition}/100. Nie włączamy, dopóki nie naprawimy.` };
            if (f.type === 'tech_overdue')
                l = { npc: 'NPC_003', mood: 'neutral', text: `${d.label}: termin badania minął. Urządzenie nie może pracować.` };
            if (f.type === 'tech_repair_ordered' || f.type === 'tech_inspection_ordered')
                l = { npc: 'NPC_002', mood: 'skeptical', text: `${d.automatic ? 'Automatyczne zlecenie' : 'Zlecenie'}: ${d.label}, koszt ${money}. Zapisane w księdze.` };
            if (f.type === 'tech_repair_done' || f.type === 'tech_inspection_done')
                l = { npc: 'NPC_003', mood: 'satisfied', text: `${d.label}: ${f.type === 'tech_repair_done' ? 'naprawa zakończona' : 'badanie zakończone'}. ${f.type === 'tech_repair_done' ? 'Stan ' + d.condition + '/100.' : 'Termin odnowiony.'}` };
            if (l) {
                for (const npc of exports.NPCS)
                    if (f.witnessIds.includes(npc))
                        memories[npc].push({ factId: f.id, day: f.day, kind: 'technical', title: d.label, ...(related.length ? { parentFactId: related.at(-1).id } : {}) });
                interviews.push(make(`T${f.id}`, f.day, l, [...related.slice(-1).map(x => x.id), f.id], 'technical'));
            }
            continue;
        }
        if (f.detail && f.type.startsWith('offer_')) {
            const d = f.detail;
            const id = d.offerId;
            const related = s.facts.filter(x => x.id < f.id && x.detail?.offerId === id);
            const money = (n) => (n / 100).toFixed(2).replace('.', ',') + ' zł';
            let l;
            if (f.type === 'offer_inspected')
                l = { npc: 'NPC_003', mood: 'neutral', text: `${d.label}. Stan: ${d.quality}/100. Oględziny kosztowały ${money(d.amount)}. Teraz przynajmniej wiadomo, co kupujemy.` };
            if (f.type === 'offer_negotiated')
                l = { npc: 'NPC_001', mood: 'confident', text: `Wynegocjowałem ${money(d.amount)} mniej. Rozmowa to też narzędzie pracy.` };
            if (f.type === 'offer_withdrawn')
                l = { npc: 'NPC_001', mood: 'nervous', text: 'Sprzedający nie chciał dalej rozmawiać. Widać nie jest zainteresowany prawdziwym biznesem.' };
            if (f.type === 'offer_bought')
                l = { npc: 'NPC_002', mood: 'skeptical', text: `${d.label}: wydatek ${money(d.amount)}${related.some(x => x.type === 'offer_inspected') ? ', po wcześniejszych oględzinach' : ''}. Proszę mi tylko zostawić pieniądze na ratę.` };
            if (f.type === 'offer_installed')
                l = { npc: 'NPC_003', mood: 'satisfied', text: `${d.label}: gotowe do pracy. Tym razem proszę już niczego nie poprawiać.` };
            if (l) {
                for (const npc of exports.NPCS)
                    if (f.witnessIds.includes(npc))
                        memories[npc].push({ factId: f.id, day: f.day, kind: 'opportunity', title: d.label, ...(related.length ? { parentFactId: related.at(-1).id } : {}) });
                interviews.push(make(`O${f.id}`, f.day, l, [...related.slice(-1).map(x => x.id), f.id], 'opportunity'));
            }
            continue;
        }
        for (const n of audience(f)) {
            const parent = parents.get(f.id);
            const known = parent !== undefined && memories[n].some(m => m.factId === parent);
            memories[n].push(mem(f, known ? parent : undefined));
        }
        if (f.type !== 'decision' || !f.eventId || !f.option || !content[f.eventId])
            continue;
        const ls = content[f.eventId][f.option];
        for (const [i, l] of ls.entries()) {
            if (!audience(f).includes(l.npc))
                continue;
            const p = parents.get(f.id);
            const prior = p !== undefined && memories[l.npc].some(m => m.factId === p) ? s.facts[p - 1] : undefined;
            let text = l.text;
            const ids = [f.id];
            if (prior) {
                ids.unshift(prior.id);
                if (f.eventId === 'EVT_002')
                    text = `${prior.day}. dnia ${prior.eventId === 'EVT_001' ? (prior.option === 'A' ? 'zlecono diagnostykę' : 'wybrano oczekiwanie na wycenę') : 'odłożono decyzję o naprawie'}. ${text}`;
                if (f.eventId === 'EVT_032')
                    text = `Reklamacja z dnia ${prior.day}: ${prior.option === 'A' ? 'wybrano obsługę reklamacji' : 'wybrano samodzielną kontrolę dokumentów'}. ${text}`;
            }
            if (l.npc === 'NPC_003' && l.mood === 'facepalm' && f.day - lastCatch >= 7) {
                text += ' Dzieci po dzieciach!';
                lastCatch = f.day;
            }
            interviews.push(make(`F${f.id}-${i}`, f.day, { ...l, text }, ids, 'decision'));
        }
    }
    if (s.phase !== 'DECISION') {
        const r = s.dailyReports.at(-1);
        const endFact = [...s.facts].reverse().find(f => f.type === 'day_closed' && f.day === r.day);
        const failed = s.phase === 'INSOLVENT';
        const lines = failed ? [{ npc: 'NPC_001', mood: 'nervous', text: 'Nie zbankrutowaliśmy. Zakończyliśmy działalność w dotychczasowej formule.' }, { npc: 'NPC_002', mood: 'irritated', text: `To jest bankructwo. Nieuregulowane zobowiązania: ${(r.payableDue / 100).toFixed(2).replace('.', ',')} zł.` }, { npc: 'NPC_003', mood: 'facepalm', text: r.day - lastCatch >= 7 ? 'Dzieci po dzieciach!' : 'Na dzisiaj chyba wystarczy.' }] : [{ npc: 'NPC_002', mood: 'neutral', text: `Kampania zakończona. Gotówka: ${(r.cash / 100).toFixed(2).replace('.', ',')} zł. Teraz poproszę o sprawdzenie zadłużenia i majątku.` }, { npc: 'NPC_001', mood: 'confident', text: 'Pilotaż zakończony. O dalszym rozwoju zdecydują wyniki, nie sam kalendarz.' }];
        for (const [i, l] of lines.entries())
            interviews.push(make(`END-${r.day}-${i}`, r.day, l, endFact ? [endFact.id] : [], 'terminal'));
    }
    return { version: exports.STORY_VERSION, characters: exports.NPCS.map(n => ({ id: n, name: names[n], relationship: s.relations[n], memory: memories[n] })), interviews };
}

