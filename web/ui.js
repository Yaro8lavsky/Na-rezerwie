'use strict';
const {engine:E,story:N,news:NTV,config:C}=window.NR;const P=E.PRODUCTS;const names=['PB95','ON','Towar sklepowy'];const name=p=>names[P.indexOf(p)]||p;const unit=p=>p===P[2]?'szt.':'l';const fmt=n=>(n/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł';const num=n=>n.toLocaleString('pl-PL');const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const attr=esc;const key='na-rezerwie:0.3.4:campaign';const root=document.querySelector('#app');let s,tab='station',message='',isError=false,storageOK=true,interviewId=null;const asset=p=>window.NR_ASSETS['assets/1998/'+p]||'';const date=d=>new Date(Date.UTC(1998,1,d)).toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});const done=()=>s.phase!=='DECISION';const tabs=[['station','Stacja'],['supply','Hurtownia'],['shop','Sklep'],['market','Giełda'],['service','Serwis'],['finance','Finanse'],['network','Ekspansja'],['city','Miasto'],['ntv','NTV'],['story','Rozmowy'],['reports','Raporty']];const backgrounds={station:'station_001_exterior_1998_blankboard',supply:'station_001_rysiek_office_1998',shop:'station_001_shop_1998',market:'station_001_rysiek_office_1998',service:'npc_003_workshop_1998',finance:'station_001_lusia_office_1998',network:'station_001_rysiek_office_1998',story:'station_001_rysiek_office_1998',reports:'station_001_lusia_office_1998'};
// Keep a previous verified checkpoint. Never replace an unreadable save on startup.
const backupKey=key+':backup',damagedKey=key+':damaged';
let saveBase=null,saveLocked=false,saveNotice='';
function fresh(seed){return E.createGame(seed,365)}
function readSave(raw){if(raw===null)return null;try{return E.load(raw)}catch{return null}}
function persist(replace=false){
 try{
  if(saveLocked&&!replace)throw Error('Odzyskiwanie zapisu');
  const raw=E.save(s),current=localStorage.getItem(key);
  if(!replace&&current!==saveBase)throw Error('Zapis zmienił się w innej karcie. Wyeksportuj bieżącą grę.');
  if(current!==null&&current!==raw){
   if(readSave(current))localStorage.setItem(backupKey,current);
   else localStorage.setItem(damagedKey,current);
  }
  localStorage.setItem(key,raw);saveBase=raw;storageOK=true;saveNotice='';return true;
 }catch(e){storageOK=false;saveNotice='Nie zapisano gry lokalnie. Ostatni zapis pozostaje bez zmian; użyj eksportu. '+e.message;return false;}
}
function boot(){
 let restoredCheckpoint=false;
 saveLocked=false;storageOK=true;saveNotice='';message='';isError=false;
 try{
  const primary=localStorage.getItem(key),backup=localStorage.getItem(backupKey);saveBase=primary;
  const a=readSave(primary),b=a?null:readSave(backup);
  if(a){s=a;message='Wczytano ostatni zapis.';}
  else if(b){s=b;restoredCheckpoint=true;const restored=persist();message=restored?'Odzyskano poprzednią kopię zapisu. Sprawdź dzień kampanii.':'Odczytano kopię, ale nie udało się odtworzyć zapisu lokalnego.';isError=!restored;}
  else if(primary===null&&backup===null){s=fresh(42);persist();}
  else{saveLocked=true;storageOK=false;saveNotice='Nie można odczytać zapisu ani kopii. Zachowano oba pliki lokalne.';s=null;}
 }catch(e){saveLocked=true;storageOK=false;saveNotice='Brak dostępu do pamięci lokalnej. Nie nadpisano żadnego zapisu.';s=null;}
 if(!saveLocked)guideLoad(restoredCheckpoint);render();
}
function replaceCampaign(next){s=next;saveLocked=false;tab='station';interviewId=null;const ok=persist(true);guideLoad(true);return ok;}
function saveWarning(){return !storageOK?'<div role="alert" class="notice error">'+esc(saveNotice||'Zapis lokalny niedostępny. Wyeksportuj kampanię.')+(s?' '+button('Eksportuj bieżący stan','export',{},false,'small'):'')+'</div>':'';}
function recoveryScreen(){
 return '<main class="day-shell"><section class="panel"><h2>Odzyskiwanie kampanii</h2>'+saveWarning()+'<p>Nie rozpoczęto nowej gry automatycznie. Możesz pobrać surowe dane do odzyskania, wczytać poprawny plik lub świadomie rozpocząć nową kampanię.</p><div class="actions">'+button('Pobierz zapis główny','export-raw',{slot:'primary'})+button('Pobierz kopię','export-raw',{slot:'backup'})+button('Wczytaj poprawny zapis','import')+button('Nowa gra','new')+'</div>'+(message?'<p role="status">'+esc(message)+'</p>':'')+'</section></main>';
}
function downloadSave(raw,filename){const blob=new Blob([raw],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

const button=(text,action,args={},disabled=false,cls='')=>`<button class="${cls}" data-action="${attr(action)}" data-args="${attr(JSON.stringify(args))}" ${disabled?'disabled':''}>${esc(text)}</button>`;const a=(text,type,args={},disabled=false,cls='')=>button(text,'engine',{type,...args,expectedDay:s.day,expectedActionSeq:s.actionSeq},disabled||done(),cls);const mini=(label,value)=>`<div class="mini"><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`;const head=(title,caption='')=>`<div class="panelhead"><h2>${esc(title)}</h2>${caption?`<span class="chip">${esc(caption)}</span>`:''}</div>`;const table=(cols,rows)=>`<div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function scene(story){if(tab==='city')return townMap();if(tab==='ntv')return newsScene();const it=tab==='story'?(story.interviews.find(x=>x.id===interviewId)||story.interviews.at(-1)):null;let src=it?asset(it.image):sceneSource(tab);return `<div class="scene"><img src="${src}" alt="${esc(it?it.name:tabs.find(t=>t[0]===tab)[1])}">${tab==='station'&&src===asset('background/station_001_exterior_1998_blankboard.webp')?`<svg viewBox="0 0 1000 562.5" aria-label="Ceny na pylonie"><g fill="#d5d0bd" stroke="#625e54" stroke-width=".45"><rect x="215.1" y="221.8" width="27.4" height="15.7"/><rect x="215.1" y="246.2" width="27.4" height="15.7"/></g><g font-family="monospace" font-size="13.5" font-weight="bold" text-anchor="middle" fill="#292921"><text x="228.8" y="234.1">${(s.market[P[0]].price/100).toFixed(2).replace('.',',')}</text><text x="228.8" y="258.5">${(s.market[P[1]].price/100).toFixed(2).replace('.',',')}</text></g></svg>`:''}${it?'<div class="rec">ROZMOWA &nbsp; / &nbsp; '+esc(date(it.day))+'</div>':''}<div class="scene-tag">${esc(it?it.name:'ORBITA / '+tabs.find(t=>t[0]===tab)[1].toUpperCase())}</div></div>${it?`<div class="panel"><div class="row"><img class="portrait" src="${asset(it.portrait)}" alt=""><div><strong>${esc(it.name)}</strong><div class="muted">Rozmowa • dzień ${it.day}</div></div></div><p class="quote">„${esc(it.text)}”</p></div>`:''}`}
// Imported images are optional until their exact verified path is registered.
const optionalArt=(path,fallback)=>asset(path)||asset(fallback);
function sceneSource(t){
 if(t==='station'){
  if(s.phase==='INSOLVENT'&&asset('scenes/ast_089_orbita_bankruptcy_1998.webp'))return asset('scenes/ast_089_orbita_bankruptcy_1998.webp');
  const car=E.recoveryStatus(s).car;
  if(car.status==='SOLD')return asset('scenes/ast_026_orbita_forecourt_1998.webp')||asset('background/station_001_rysiek_office_1998.webp');
 }
 if(t==='shop')return s.assets.coffee&&E.gastroStatus(s).items.find(x=>x.id==='HOTDOG').ready&&asset('scenes/ast_034_shop_upgraded_1998.webp')?asset('scenes/ast_034_shop_upgraded_1998.webp'):optionalArt('scenes/ast_033_shop_basic_1998.webp','background/station_001_shop_1998.webp');
 if(t==='finance')return optionalArt('scenes/ast_077_manager_office_1998.webp','background/station_001_lusia_office_1998.webp');
 if(t==='network')return optionalArt('scenes/ast_064_naftomax_1998.webp','background/station_001_rysiek_office_1998.webp');
 return asset('background/'+backgrounds[t]+'.webp');
}
const townLocations=[
 ['station','ORBITA',25,78,'Ceny i dostępność paliw'],
 ['network','NAFTOMAX',24,19,'Ceny konkurencji i rozwój'],
 ['finance','Bank',49,30,'Finanse i kredyty'],
 ['service','Serwis',78,44,'Naprawy i badania'],
 ['supply','Hurtownia paliw',92,38,'Zamówienia i dostawy'],
 ['shop','Sklep ORBITY',38,82,'Towar i wyposażenie'],
 ['market','Giełda',49,83,'Oferty i negocjacje'],
 ['ntv','NTV',69,25,'Lokalne wiadomości']
];
function townMap(){
 const src=asset('scenes/ast_079_niedorzecze_map_1998.webp');
 const pins=townLocations.map(([t,l,x,y])=>'<button class="town-pin" style="left:'+x+'%;top:'+y+'%" data-action="tab" data-args="'+attr(JSON.stringify({tab:t}))+'">'+esc(l)+'</button>').join('');
 const schematic='<svg viewBox="0 0 1000 562.5" role="img" aria-label="Schemat Niedorzecza" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="563" fill="#d9d4bf"/><g fill="#b9c3a2"><rect x="20" y="20" width="170" height="180" rx="8"/><rect x="790" y="8" width="180" height="125" rx="8"/><rect x="15" y="365" width="120" height="180" rx="8"/></g><g stroke="#787e76" stroke-width="54" fill="none"><path d="M-20 305L1040 305M350 -30L350 590M650 -30L650 590"/></g><g stroke="#eee5cd" stroke-width="2" stroke-dasharray="14 12" fill="none"><path d="M0 305H1000M350 0V563M650 0V563"/></g><g fill="#b6a48b" stroke="#766d5d"><rect x="165" y="65" width="155" height="100"/><rect x="170" y="385" width="150" height="110"/><rect x="410" y="95" width="170" height="105"/><rect x="700" y="90" width="110" height="105"/><rect x="715" y="210" width="140" height="65"/><rect x="865" y="175" width="115" height="100"/><rect x="415" y="405" width="160" height="90"/></g><g font-family="Arial" font-size="21" fill="#514b3d"><text x="20" y="28">NIEDORZECZE</text><text x="20" y="52" font-size="13">Schemat nawigacyjny · 1998</text></g></svg>';
 return '<div class="town-map"><div class="town-visual">'+(src?'<img src="'+attr(src)+'" alt="Mapa Niedorzecza">':schematic)+pins+'</div><p class="muted">'+(src?'Wybierz miejsce na mapie.':'Mapa schematyczna; ilustracja zostanie użyta po imporcie zasobów.')+'</p></div>';
}
function city(){return head('Niedorzecze','Mapa i lokacje')+roadPanel()+'<p>Wybierz cel. Przejście nie zużywa dnia ani gotówki.</p><div class="location-grid">'+townLocations.map(([t,l,x,y,desc])=>'<div class="section"><strong>'+esc(l)+'</strong><p class="muted">'+esc(desc)+'</p>'+button('Otwórz','tab',{tab:t},false,'small')+'</div>').join('')+'</div>';}
function newsScene(){
 const src=asset('scenes/ast_083_ntv_studio_1998.webp');
 return src?'<div class="scene"><img src="'+attr(src)+'" alt="Ryszarda Rozgłos w studiu NTV"></div>':'<div class="ntv-fallback"><strong>NTV</strong><span>WIADOMOŚCI NIEDORZECZE · 1998</span></div>';
}
function ntv(){const list=NTV.getNews(s);return head('Wiadomości NTV','Ryszarda Rozgłos')+(list.length?list.map(n=>'<article class="section"><span class="muted">'+esc(date(n.day))+'</span><h3>'+esc(n.title)+'</h3><p>'+esc(n.body)+'</p></article>').join(''):'<p>Nie ma jeszcze nowych wiadomości dotyczących ORBITY.</p>')+'<p class="note">Serwis pokazuje wybrane publiczne wydarzenia. Prywatne rozmowy nie trafiają automatycznie do telewizji.</p>';}
function eventPanel(){const ev=E.currentEvent(s);if(!ev||done())return '';return `<section class="panel event">${head('Zdarzenie dnia',ev.id)}<h3>${esc(ev.title)}</h3><div class="actions">${ev.options.map(o=>a(o.label,'resolve',{option:o.option,eventId:ev.id},!o.available)).join('')}</div>${ev.options.filter(o=>!o.available).map(o=>`<p class="muted">${esc(o.option)}: ${esc(o.reason)}</p>`).join('')}<p class="muted">Rozstrzygnij przed zakończeniem dnia. Pozostałe decyzje nadal są dostępne.</p></section>`}
function product(p,idx){const m=s.market[p],q=s.stock[p],conf=C.products[idx];return `<div class="section"><div class="row spread"><h3>${name(p)}</h3><strong class="money">${fmt(m.price)} / ${unit(p)}</strong></div><div class="bar"><span style="width:${100*q.quantity/E.capacity(s,p)}%"></span></div><div class="row spread muted"><span>Zapas: ${num(q.quantity)} / ${num(E.capacity(s,p))} ${unit(p)}</span><span>Hurt: ${fmt(m.unitCost)}</span></div><div class="actions"><span class="muted">Marża:</span>${conf.margin_choices.map(v=>a(`${v} gr${v===m.margin?' ✓':''}`,'margin',{productId:p,margin:v},false,v===m.margin?'small primary':'small')).join('')}</div></div>`}
function orderForm(p,idx){const m=s.market[p],q=s.stock[p],step=C.products[idx].order_step,max=Math.min(E.freeCapacity(s,p),Math.floor(s.cash/m.unitCost));const maxstep=Math.max(0,Math.floor(max/step)*step);return `<div class="section"><div class="row spread"><h3>${name(p)}</h3><strong>${fmt(m.unitCost)} / ${unit(p)}</strong></div><p class="muted">Zapas ${num(q.quantity)} ${unit(p)} · wolne miejsce z uwzględnieniem zamówień: ${num(E.freeCapacity(s,p))} ${unit(p)}</p><form data-form="order" data-day="${s.day}" data-seq="${s.actionSeq}" data-p="${p}" class="row"><label>Ilość <input aria-label="Ilość ${name(p)}" type="number" name="qty" min="${step}" step="${step}" max="${maxstep}" value="${Math.min(maxstep,idx===2?50:1000)}" required ${done()||maxstep<step?'disabled':''}></label><button ${done()||maxstep<step?'disabled':''}>Zamów</button><output class="muted" data-cost="${m.unitCost}">${fmt(Math.min(maxstep,idx===2?50:1000)*m.unitCost)}</output></form></div>`}
function orders(){const rows=[...s.pendingOrders.map(o=>['ORBITA 1',name(o.productId),num(o.quantity)+' '+unit(o.productId),fmt(o.paidCost),date(o.dueDay)]),...(s.network.branch?.orders??[]).map(o=>['ORBITA 2',name(o.productId),num(o.quantity)+' '+unit(o.productId),fmt(o.cost),date(o.dueDay)]),...(E.regionalStatus(s)?.orders??[]).filter(o=>o.delivered===null).map(o=>['ORBITA 3',name(o.productId),num(o.quantity)+' l',fmt(o.cost),date(o.due)+' (plan)'])];return rows.length?table(['Punkt','Towar','Ilość','Opłacono','Dostawa'],rows):'<p class="muted">Brak zamówień w drodze.</p>'}
function infraPanel(withActions=false){const q=E.infraStatus(s);if(!q?.project)return '';const r=q.rules,label=q.project==='LPG'?'l':q.project==='WASH'?'myć':q.project==='PARK'?'postojów':'szt.';return '<section class="section"><h3>'+esc(r.name)+'</h3>'+art(q.project==='LPG'?'pump':q.project==='SHOP'?'shop':q.project==='PARK'?'truck':'cash')+'<p>'+esc(s.day<q.openDay?'Budowa do '+date(q.openDay):q.job?'Serwis do '+date(q.job.due):q.ready?'Działa':'Wyłączona · wymaga serwisu')+'</p><div class="split">'+mini('Nakład',fmt(r.capex))+mini('Stan',q.condition+' / 100')+mini('Koszt stały/d',fmt(r.fixed))+mini('Wkład operacyjny',fmt(q.contribution))+mini('Sprzedano',num(q.project==='SHOP'?q.extraSold:q.sold)+' '+label)+mini('Do zwrotu nakładu',fmt(Math.max(0,r.capex-q.contribution)))+'</div>'+(q.project==='LPG'?'<p>Zapas LPG '+num(q.stock.quantity)+' / '+num(q.stockCapacity)+' l · w drodze '+num(q.incoming)+' l · cena '+fmt(q.lpgPrice)+'/l</p>':'')+(q.project==='SHOP'?'<p>Szacowany dodatkowy wolumen względem tej samej sprzedaży bez rozbudowy. Towar i sprzedaż pozostają w głównym sklepie.</p>':'')+(withActions&&!done()?'<div class="actions">'+a('Serwis · '+fmt(r.service),'infra_service',{},!q.serviceAvailable,'small')+'</div>'+(q.project==='LPG'?'<div class="actions">'+[15,20,25].map(m=>a('Marża '+m+' gr'+(q.margin===m?' ✓':''),'infra_margin',{margin:m},q.margin===m||s.day<q.openDay,'small')).join('')+'</div>'+[500,1000,2000].map(n=>{const v=E.infraQuote(s,n);return '<div class="row spread"><span>'+num(n)+' l · '+fmt(v.cost)+(v.reason?' · '+esc(v.reason):'')+'</span>'+a('Zamów LPG','infra_order',{quantity:n},!v.available,'small')+'</div>'}).join(''):''):'')+'</section>';}
function station(){const t=E.stationThroughput(s),st=E.technicalStatus(s);return head('Ceny i zapasy','STATION_001')+inventoryAlerts()+ownerPulse()+marketingPanel()+infraPanel(true)+P.slice(0,2).map(product).join('')+`<div class="split">${mini('Przepustowość paliw',num(t.fuel)+' l/d')}${mini('Pracownicy',s.staff+' osób')}</div>${st.blockedProducts.length||s.fuel_blocked?`<p class="alert">Ograniczenia sprzedaży: ${esc(st.blockedProducts.map(name).join(', ')||'paliwa zablokowane')}</p>`:''}<div class="actions">${button('Zamów paliwo','tab',{tab:'supply'})}${button('Sprawdź urządzenia','tab',{tab:'service'})}</div>`}
function truckPanel(){const q=E.logisticsStatus(s)?.truck;if(!q)return '';return '<div class="section"><h3>Jelcz · stan techniczny</h3>'+mini('Stan pojazdu',q.condition+' / 100')+'<div class="bar '+(q.fault?'low':'')+'"><span style="width:'+q.condition+'%"></span></div><p>'+esc(q.job?'Serwis do '+date(q.job.due):q.fault?'Awaria · pojazd wyłączony':'Sprawny · zużycie zależy od kursów')+'</p><p>Koszty serwisu '+fmt(q.serviceCost)+' · zastępstwa '+fmt(q.replacementCost)+'</p><div class="actions">'+a((q.fault?'Naprawa':'Przegląd zapobiegawczy')+' · '+fmt(q.service.cost),'truck_service',{option:'REPAIR'},!q.service.available,'small')+(q.fault?a('Transport zastępczy · '+fmt(q.replacement.cost),'truck_service',{option:'REPLACE'},!q.replacement.available,'small'):'')+'</div><p class="muted">Zwykła dostawa hurtowni pozostaje dostępna. Zastępstwo przewozi już opłacony ładunek.</p></div>';}
function siteName(id){return 'ORBITA '+Number(id.slice(-3));}
function centralLogistics(){const n=E.stationRegister(s),plan=E.logisticsPlan(s),active=['OWN','RENT'].includes(E.logisticsStatus(s)?.route),b=s.network.branch,q=E.regionalStatus(s);if(n.length<2)return '';return '<section class="section"><h3>Dyspozytornia ORBITY</h3>'+table(['Punkt / paliwo','Zapas / w drodze','Pokrycie'],plan.map(r=>[siteName(r.stationId)+' · '+name(r.productId),num(r.stock)+' / '+num(r.incoming)+' l',r.cover.toFixed(1)+' d']))+'<div class="actions">'+(b&&s.day>=b.openDay?a((b.manualFuel?'Auto':'Ręcznie')+' · ORBITA 2','branch_fuel_policy',{manual:!b.manualFuel},done(),'small'):'')+(q?.active?a((q.manualFuel?'Auto':'Ręcznie')+' · ORBITA 3','regional_fuel_policy',{manual:!q.manualFuel},done(),'small'):'')+'</div>'+(done()?'':plan.filter(r=>r.quantity>0).map(r=>'<div class="section"><strong>'+esc(siteName(r.stationId)+' · '+name(r.productId))+'</strong><p>'+num(r.quantity)+' l</p><div class="actions">'+(active&&r.quote?a('Baryłka · '+fmt(r.quote.cost),'transport_order',{stationId:r.stationId,productId:r.productId,quantity:r.quantity},!r.quote.available,'small'):'')+(r.stationId!=='STATION_001'?a('Hurtownia · '+fmt(r.quantity*s.market[r.productId].unitCost),r.stationId==='STATION_002'?'branch_fuel_order':'regional_fuel_order',{productId:r.productId,quantity:r.quantity},s.day>=E.progressionStatus(s).horizon||s.cash-r.quantity*s.market[r.productId].unitCost<(r.stationId==='STATION_002'?b.reserve:300000)+E.cashRisk(s).totalDue,'small'):'')+'</div>'+(r.quote&&!r.quote.available&&active?'<p class="muted">'+esc(r.quote.reason)+'</p>':'')+'</div>').join(''))+'</section>';}
function stationRegisterPanel(){const sites=E.stationRegister(s);return '<section class="section"><h3>Wyniki lokalizacji · ostatnie 14 dni</h3>'+table(['Punkt','Dni','PB95 / ON','Wkład detaliczny'],sites.map(x=>[siteName(x.id)+(x.closed?' · zamknięta':x.active?'':' · przygotowanie'),x.days,num(x.litres)+' l',fmt(x.contribution)]))+'<p class="muted">Stacja macierzysta: detaliczna marża na paliwie i towarze minus bazowe koszty stałe i płace; bez kontraktów, gastronomii, infrastruktury i kosztów centrali. Oddziały: wynik ich działalności. Nie jest to pełny skonsolidowany zysk.</p>'+sites.filter(x=>x.active&&x.id!=='STATION_001').map(x=>'<div class="section"><h3>'+siteName(x.id)+' · ceny lokalne</h3>'+P.slice(0,2).map(p=>'<p>'+esc(name(p))+' · '+fmt(x.prices[p])+'/l</p><div class="actions">'+[null,10,20,30].map(m=>a(m===null?'Wspólna':m+' gr','station_margin',{stationId:x.id,productId:p,margin:m},done()||(x.margins[p]??null)===m,'small')).join('')+'</div>').join('')+'</div>').join('')+'</section>';}
function collectionPanel(){const q=E.collectionStatus(s);if(!q)return '';const names={AGREE:'Ugoda',LEGAL:'Windykacja',DISCOUNT:'Sprzedaż wierzytelności',WAIT:'Oczekiwanie'};return '<section class="section"><h3>Czek bez pokrycia · '+esc(q.settlement?'Rozliczono':q.route?names[q.route]:'Po terminie')+'</h3><div class="split">'+mini('Nominał faktury',fmt(q.amount))+mini('Należność otwarta',fmt(q.unpaid))+mini('Wpływ gotówki',fmt(q.settlement?.amount??0))+mini('Odpis i koszt windykacji',fmt((q.settlement?.loss??0)+q.fee))+'</div><p>Pierwotny termin '+date(q.started)+(q.expectedDay?' · spodziewane rozliczenie '+date(q.expectedDay):'')+'</p>'+(q.expectedDay>E.progressionStatus(s).horizon&&!q.settlement?'<p class="alert">Termin po zakończeniu kampanii. Należność pozostanie otwarta.</p>':'')+'</section>';}
function tenderPanel(){const q=E.tenderStatus(s);if(!q)return '';const states={OFFER:'Oferta',BID:'Oczekiwanie na wynik',RESULT:'Wynik przetargu',ACTIVE:'Realizacja',REVIEW:'Rozliczenie',DONE:q.result==='WON'?'Zakończony':q.result==='LOST'?'Przegrany':'Odmowa'};return '<section class="section"><h3>Przetarg paliwowy · '+esc(states[q.stage])+'</h3>'+(q.bid?'<div class="split">'+mini('Cena stała',fmt(q.bid.price)+'/l')+mini('Wolumen dzienny',num(q.bid.litres)+' l')+mini('Wykonano',num(q.sold)+' / '+num(q.bid.litres*7)+' l')+mini('Kary',fmt(q.penalty))+mini('Należność',fmt(q.unpaid))+mini('Wynik przed kosztami stałymi i transportem',fmt(q.revenue-q.cogs-q.penalty-(q.collection?.settlement?.loss??0)-(q.collection?.fee??0)))+'</div>'+(q.result==='WON'?'<p>Realizacja: '+date(q.start)+' – '+date(q.end)+' · płatność '+date(q.paymentDay)+ (q.collection?.settlement?' · rozliczono wierzytelność':q.collection?' · po terminie':q.paidDay?' · opłacono':'')+'</p>':'')+(q.active&&!done()?'<p>ON na stacji: '+num(s.stock[P[1]].quantity)+' l. Za każdy brakujący litr kara 12 gr. Priorytet dotyczy tej samej przepustowości i zapasu co detal.</p><div class="actions">'+['TENDER','RETAIL'].map(p=>a((p==='TENDER'?'Priorytet kontraktu':'Priorytet detalu')+(q.priority===p?' ✓':''),'tender_priority',{priority:p},q.priority===p,'small')).join('')+'</div>':''):'')+'</section>';}
function logisticsPanel(withOrders=false){const q=E.logisticsStatus(s);if(!q)return '';const active=['OWN','RENT'].includes(q.route);return '<section class="section"><h3>Baryłka · transport paliwa</h3>'+art('truck')+'<p>'+esc(q.route==='OWN'?'Jelcz ORBITY · własność firmy':q.route==='RENT'?'Wynajem z kierowcą':q.route==='DECLINE'?'Zwykła dostawa hurtowni':'Oferta do rozpatrzenia')+'</p>'+(active?'<div class="split">'+mini('Ładowność',num(q.capacity)+' l')+mini('Kurs z kierowcą',fmt(q.tripFee))+mini('Dostarczono',num(q.litres)+' l')+mini('Oszczędność na zamówieniach',fmt(q.saving))+'</div><p>'+esc(q.busy?'Kierowca zajęty. Poczekaj na rozładunek.':'Kierowca dostępny.')+' Odbiór własny: 9 gr/l mniej niż zwykła dostawa. Jeden produkt na kurs.</p>'+(q.route==='OWN'?'<p>Zakup: '+fmt(q.buy)+' · modelowa wartość likwidacyjna: '+fmt(q.assetValue)+'. Oszczędność kursów nie uwzględnia zakupu ani serwisu.</p>'+truckPanel():'')+(withOrders&&!done()?P.slice(0,2).map(p=>'<h3>'+esc(name(p))+'</h3>'+[1000,2500,5000,7500].map(n=>{const v=E.logisticsQuote(s,p,n);return '<div class="row spread"><span>'+num(n)+' l · razem '+fmt(v.cost)+'<br><small>Różnica wobec dostawy: '+fmt(v.saving)+(v.reason?' · '+esc(v.reason):'')+'</small></span>'+a('Zleć kurs','transport_order',{productId:p,quantity:n},!v.available,'small')+'</div>'}).join('')).join(''):'')+(q.trips.length?'<p>Ostatni kurs: '+esc(name(q.trips.at(-1).productId))+' · '+num(q.trips.at(-1).quantity)+' l · '+siteName(q.trips.at(-1).stationId)+' · '+esc(q.trips.at(-1).delivered===null?'w drodze':'rozładowany '+date(q.trips.at(-1).delivered))+'.</p>':''):'')+'</section>';}
function seasonalPanel(){const q=E.seasonalStatus(s);if(!q)return '';const e=q.active,next=q.next,delta=v=>(v>=10000?'+':'')+(v/100-100).toFixed(0)+'%';return '<section class="section"><h3>Kalendarz handlowy 1998/99</h3>'+(e?'<p><strong>'+esc(e.title)+'</strong> · do '+date(e.end)+'</p><p>Popyt regionalny: PB95 '+delta(q.traffic[0])+' · ON '+delta(q.traffic[1])+' · sklep '+delta(q.traffic[2])+'</p><p>Przepustowość centrali: '+delta(q.throughput)+(e.decision?' · decyzja: '+esc(e.options.find(o=>o.id===e.decision.option)?.label??'Bez wydatków'):'')+'</p>':'<p>Brak aktywnego epizodu sezonowego.</p>')+(next?'<p>Następne wydarzenie: '+esc(next.title)+' · '+date(next.start)+'</p>':'')+'<p class="muted">Koszty działań sezonowych: '+fmt(q.cost)+'. Prognoza jest fikcyjnym kalendarzem gry, nie danymi historycznymi.</p>'+(q.reviews.length?table(['Epizod','Litry centrali','Wynik firmy po podatku*'],q.reviews.map(r=>[r.title,num(r.litres)+' l',fmt(r.profit)]))+'<p class="muted">*Bez pozostałych przychodów; wynik całej firmy w danym okresie, nie oszacowanie efektu samej reklamy.</p>':'')+'</section>';}
function procurementPanel(){const q=E.procurementStatus(s);if(!q.available&&!q.orders)return '';return '<section class="section"><h3>Rutynowe zatowarowanie · Lusia</h3><p>'+esc(q.enabled?'Delegowanie włączone. Zamówienia po decyzjach dnia, bez automatycznego kredytu.':'Zamówienia ręczne. Po awansie możesz delegować rutynowe dostawy centrali.')+'</p><div class="split">'+mini('Zapas docelowy',q.days+' dni '+(E.seasonalStatus(s)?'popytu z korektą sezonową':'bazowego popytu'))+mini('Rezerwa ponad zobowiązania',fmt(q.reserve))+mini('Zamówienia automatyczne',num(q.orders))+mini('Wartość zamówień',fmt(q.total))+'</div>'+(q.available?'<div class="actions">'+a(q.enabled?'Wyłącz delegowanie':'Włącz delegowanie','procurement_policy',{enabled:!q.enabled,days:q.days,reserve:q.reserve},false,'small')+'</div><p>Docelowy zapas</p><div class="actions">'+[2,3,4].map(d=>a(d+' dni','procurement_policy',{enabled:q.enabled,days:d,reserve:q.reserve},q.days===d,'small')).join('')+'</div><p>Minimalna rezerwa</p><div class="actions">'+[300000,500000,750000].map(r=>a(fmt(r),'procurement_policy',{enabled:q.enabled,days:q.days,reserve:r},q.reserve===r,'small')).join('')+'</div>'+table(['Produkt','Plan zamówienia','Koszt'],q.plan.map(v=>[name(v.productId),v.blocked?'Blokada techniczna':num(v.quantity)+' '+unit(v.productId),fmt(v.amount)]))+'<p class="muted">Plan orientacyjny przed zamknięciem dnia; uwzględnia bieżące zapasy, dostawy, pojemność i płatności. Nie zastępuje dostaw LPG ani kontraktu specjalnego.</p>':'')+'</section>';}
function supply(){return head('Zamówienia paliwa','Płatność z góry')+inventoryAlerts(P.slice(0,2))+seasonalPanel()+procurementPanel()+infraPanel(true)+tenderPanel()+centralLogistics()+logisticsPanel(true)+P.slice(0,2).map(orderForm).join('')+'<h3>Dostawy w drodze</h3>'+orders()+'<p class="note">Termin dostawy wynika z silnika. Niesprawny zbiornik może ją opóźnić.</p>'}
function marketingPanel(){const q=E.marketingStatus(s);if(!q)return '';return '<section class="section"><h3>Marketing ORBITY</h3>'+(q.active?'<p>Aktywna: '+esc(q.active.label)+' · do '+date(q.active.end)+'</p>':'<p>Brak aktywnej kampanii.</p>')+'<p>Wydatki łącznie: '+fmt(q.cost)+' · następna kampania od '+date(q.nextDay)+'</p><div class="actions">'+q.offers.map(o=>a(o.label+' · '+fmt(o.cost)+' · '+o.days+' dni · +'+(Math.max(o.fuel,o.shop)/100-100)+'% popytu','marketing_start',{kind:o.id},!o.available,'small')).join('')+'</div><p class="muted">Reklama zwiększa popyt, nie gwarantuje sprzedaży. Rezerwa 3000 zł ponad zobowiązania; 3 dni przerwy między kampaniami.</p></section>';}
function shop(){return head('Sklep stacyjny')+inventoryAlerts([P[2]])+marketingPanel()+staffPanel()+gastroPanel()+product(P[2],2)+orderForm(P[2],2)+`<div class="split">${mini('Przepustowość sklepu',E.stationThroughput(s).shop+' szt./d')}${mini('Kawa',s.assets.coffee?'Dostępna':'Brak')}</div><p class="note">Nowe wyposażenie sklepu dostępne jest na giełdzie lub poprzez zdarzenia.</p><div class="actions">${button('Zespół i morale','world-stage',{k:'staff'},done(),'small')}</div>`}
function staffPanel(){const q=E.staffStatus(s);if(!q)return '';const promoted=q.outcome==='PROMOTED';const order=s.facts.filter(f=>f.type==='staff_order').at(-1);return '<div class="section"><h3>Sebastian Niedoróbka</h3><p>'+esc(promoted?'Starszy pracownik · delegowanie zamówień':q.stage==='TRIAL'?'Próba samodzielności':q.outcome==='DECLINED'||q.outcome==='RETAINED'?'Dotychczasowe obowiązki':'Rozwój pracownika')+'</p>'+(q.review?'<p>Realizacja popytu podczas próby: '+q.review.percent+'%</p>':'')+(promoted?'<p>Dodatek: '+fmt(q.pay)+'/dzień. Zamawia wyłącznie zwykły towar sklepu, do 80 szt. dziennie, z uwzględnieniem dostaw i płatności.</p><div class="actions">'+a(q.enabled?'Wstrzymaj delegowanie':'Włącz delegowanie','staff_policy',{enabled:!q.enabled,reserve:q.reserve},false,'small')+[200000,300000,500000].map(reserve=>a('Rezerwa '+fmt(reserve)+(q.reserve===reserve?' ✓':''),'staff_policy',{enabled:q.enabled,reserve},q.reserve===reserve,'small')).join('')+'</div>'+(order?'<p class="muted">Ostatnie automatyczne zamówienie: '+order.story.quantity+' szt. · '+fmt(order.story.amount)+' · '+date(order.day)+'</p>':''):'')+'</div>';}
function gastroPanel(){const v=E.gastroStatus(s);if(!v.enabled)return '<div class="section"><h3>Kawa i hot dogi</h3><p>Uruchom osobne rozliczanie gastronomii. Zamiast dotychczasowego bonusu popytu na towar sklepowy kawa i hot dogi otrzymają własny zapas, cenę i sprzedaż. Sama aktywacja jest bezpłatna.</p>'+a('Uruchom gastronomię','gastro_enable',{},false,'primary')+'</div>';
 const last=s.dailyReports.at(-1)?.gastro;
 return '<div class="section"><h3>Gastronomia · Halina Smakowska</h3><p class="muted">Składniki odbierasz od razu z lokalnej hurtowni. Wspólna przepustowość sklepu, najpierw do połowy stanowiska dla gastronomii. Przeterminowane składniki są odpisywane przed sprzedażą.</p>'+v.items.map(x=>{
 const pic=asset(x.id==='COFFEE'?'icons/prd_01_coffee_1998.webp':'icons/prd_02_hotdog_1998.webp');
 const qty=Math.max(0,Math.min(x.id==='COFFEE'?20:10,x.capacity-x.stock,Math.floor(s.cash/x.cost)));const bulk=x.bulk&&x.capacity-x.stock>=x.bulk.min&&s.cash>=x.bulk.min*x.bulk.cost;
 return '<article class="section"><div class="row spread"><strong>'+esc(x.name)+'</strong><strong>'+fmt(x.price)+'</strong></div>'+(pic?'<img src="'+attr(pic)+'" alt="" style="width:72px;height:72px;object-fit:contain">':'')+'<p>Zapas: '+x.stock+' / '+x.capacity+' porcji'+(x.expired?' · do odpisania: '+x.expired:'')+(x.expires!==null?' · najstarsza partia do '+date(x.expires):'')+'</p><p>Wyposażenie: '+(x.ready?(x.rented?'wynajęte do 13 lutego':'gotowe'):x.due!==null?'montaż '+date(x.due):'brak')+'</p>'+(!x.ready&&x.due===null?a('Kup wyposażenie · '+fmt(x.equipment),'gastro_equipment',{item:x.id},!x.canInvest,'small'):'')+'<div class="actions">'+x.prices.map(price=>a(fmt(price)+(price===x.price?' ✓':''),'gastro_price',{item:x.id,price},price===x.price,'small')).join('')+(qty?a('Kup '+qty+' porcji · '+fmt(qty*x.cost),'gastro_buy',{item:x.id,quantity:qty},!x.canBuy,'small'):'')+(x.bulk?a(x.bulk.name+' · '+x.bulk.min+' porcji · '+fmt(x.bulk.min*x.bulk.cost),'gastro_buy',{item:x.id,quantity:x.bulk.min,supplier:x.bulk.id},!bulk||!x.canBuy,'small'):'')+'</div>'+(last?.items[x.id]?'<p class="muted">Wczoraj: '+last.items[x.id].sold+' sprzedanych · '+last.items[x.id].expired+' odpisanych.</p>':'')+'</article>';
 }).join('')+'</div>';
}
function bargainValue(o){if(!o.bargain)return '';return '<p> Cena wyjściowa: '+fmt(o.bargain.ask)+' · aktualna: '+fmt(o.price)+(o.kind==='FUEL'?' · dzisiejszy hurt za 1000 l: '+fmt(s.market[P[0]].unitCost*1000):'')+'</p>';}
function bargainButtons(o){if(!o.bargain)return a('Negocjuj','offer_negotiate',{offerId:o.id},o.negotiated,'small');const r=o.bargain.response;if(r)return '<p class="note">'+esc(r.outcome==='COUNTER'?'Mietek: moja ostatnia cena to '+fmt(o.price)+'.': 'Mietek: zgoda na '+fmt(o.price)+'.')+' Oferta może zostać wykupiona kolejnego dnia.</p>';return '<div class="actions">'+[5,10,15].map(p=>a('Zaproponuj −'+p+'%','offer_negotiate',{offerId:o.id,discount:p},false,'small')).join('')+'</div><p class="muted">Im większy rabat, tym większe ryzyko odrzucenia. Sprzedawca może złożyć ostatnią kontrofertę.</p>';}
function market(){const offers=E.listOffers(s);return head('Giełda branżowa',`${offers.length} ofert`)+(offers.length?`<div class="stack">${offers.map(o=>`<article class="offer"><div class="row spread"><h3>${esc(o.label)}</h3><strong>${fmt(o.price)}</strong></div><p class="muted">Ważna do ${date(o.expires)} · ${o.negotiated?'Negocjowano':'Cena do rozmowy'}</p>${o.kind==='DISPENSER'?`<p>Stan: ${o.quality===null?'nieznany':o.quality+'/100'} · ${o.repairCost===null?'rezerwa na uruchomienie '+fmt(o.riskReserve):'naprawa '+fmt(o.repairCost)}</p>`:''}<div class="actions">${bargainValue(o)}${bargainButtons(o)}${o.kind==='DISPENSER'?a('Oględziny 150 zł','offer_inspect',{offerId:o.id},o.inspected||s.cash<15000,'small'):''}${a('Kup','offer_buy',{offerId:o.id},!o.available,'small primary')}${a('Odrzuć','offer_decline',{offerId:o.id},false,'small')}</div></article>`).join('')}</div>`:'<p>Brak aktualnych ofert. Sprawdzaj w kolejnych dniach.</p>')+`<h3 style="margin-top:12px">Modernizacje</h3>${s.opportunities.upgrades.length?table(['Rodzaj','Koszt','Status'],s.opportunities.upgrades.map(u=>[u.kind==='DISPENSER'?'Dystrybutor':'Regały',fmt(u.cost),u.installed?'Uruchomione':'Montaż '+date(u.dueDay)])):'<p class="muted">Brak zakupionych modernizacji.</p>'}`}
const statuses={READY:'Sprawne',SERVICE:'W serwisie',FAULT:'Awaria',OVERDUE:'Po terminie'};
function repairProgress(d){const j=d.job;if(!j)return '';const names={'NPC_003':'Janusz Śrubka','NPC_004':'Marek Mikrometr','NPC_005':'Bogdan Korkowski','NPC_006':'Roman Beczka','NPC_007':'Czesław Fuszerka'};if(!j.providerId)return '<p>Serwis do '+date(j.dueDay)+'</p>';const phase=s.day<j.startDay?'Oczekiwanie na serwis':s.day<j.partsDay?'Oczekiwanie na części':'Naprawa w toku';return '<div class="section"><strong>'+esc(phase)+'</strong><p>'+esc(names[j.providerId])+' · '+fmt(j.cost)+'</p><p>Przyjazd: '+date(j.startDay)+' · Części: '+date(j.partsDay)+' · Zakończenie: '+date(j.dueDay)+' (za '+Math.max(0,j.dueDay-s.day)+' dni)</p><p class="muted">Urządzenie pozostaje wyłączone do zakończenia zlecenia.</p></div>'}
function repairChoices(d){if(d.job)return repairProgress(d);const repair=d.repairOffers.filter(o=>o.available||o.reason==='Brak gotówki');const inspect=d.actions.find(x=>x.kind==='inspection');const cards=repair.map(o=>'<div class="section"><div class="row spread"><strong>'+esc(o.name)+'</strong><strong>'+fmt(o.cost)+'</strong></div><p class="muted">'+esc(o.specialty)+' · '+(o.dueDay-s.day)+' dni · stan po naprawie min. '+o.target+'%</p><p>Przyjazd '+date(o.startDay)+(o.partsDays?' · części '+date(o.partsDay):'')+' · gotowe '+date(o.dueDay)+'</p>'+a('Zleć naprawę','device_repair',{deviceId:d.id,providerId:o.providerId},!o.available,'small')+(!o.available?'<p class="muted">'+esc(o.reason)+'</p>':'')+'</div>').join('');return cards+(inspect?.available?a('Zleć badanie · '+fmt(inspect.cost),'device_inspect',{deviceId:d.id},false,'small'):'')+(!cards&&!inspect?.available?'<p class="muted">'+esc(inspect?.reason||'Nie wymaga zlecenia')+'</p>':'')}
function service(){if(focusedDevice&&E.listDevices(s).some(d=>d.id===focusedDevice))return head('Warsztat Majstra')+focusedService();const t=E.technicalStatus(s);return head('Warsztat Majstra')+infraPanel(true)+damagePanel()+truckPanel()+`<form data-form="policy" data-day="${s.day}" data-seq="${s.actionSeq}" class="section stack"><label class="row"><input type="checkbox" name="enabled" ${t.auto?'checked':''} ${done()?'disabled':''}> Automatyczny serwis</label><div class="row"><label>Rezerwa (zł) <input name="reserve" type="number" min="0" max="100000000" step="0.01" value="${t.reserve/100}" required ${done()?'disabled':''}></label><button ${done()?'disabled':''}>Zapisz politykę</button></div><p class="muted">Maksymalnie jedno automatyczne zlecenie dziennie, zgodnie z rezerwą gotówki.</p></form><div class="stack">${E.listDevices(s).map(d=>`<article class="device"><div class="row spread"><h3>${esc(d.label)}</h3><span class="chip">${statuses[d.status]||esc(d.status)}</span></div><div class="row spread muted"><span>${d.year} · ${d.product==='BOTH'?'PB95 / ON':name(d.product)}</span><span>Stan: ${d.condition}%</span></div><div class="bar ${d.condition<45?'low':''}"><span style="width:${d.condition}%"></span></div><p>Badanie: ${date(d.dueDay)} (${d.daysRemaining} dni)</p>${repairChoices(d)}<details><summary class="muted">Historia (${d.history.length})</summary>${d.history.map(f=>`<p class="compact">Dzień ${f.day}: ${esc(f.type)} · ${fmt(f.device?.amount||0)}</p>`).join('')||'<p class="muted">Brak wpisów.</p>'}</details></article>`).join('')}</div><div class="section" style="margin-top:10px"><h3>Konserwacja ogólna</h3><form class="row" data-form="maintenance"><label>Punkty <input type="number" name="points" min="1" max="10" value="2" required ${done()?'disabled':''}></label><button ${done()||s.maintenanceDay===s.day?'disabled':''}>Zleć</button><output class="muted" data-cost="${C.operating.maintenance_cost_per_point}">${fmt(2*C.operating.maintenance_cost_per_point)}</output></form></div>`}
function creditDebt(g){return g.debt+(E.termStatus(g)?.balance??0);}
function reportCreditDebt(r){const q=E.termStatus(s);return r.debt+(q?.plan&&r.day>=q.started?q.plan.principal-q.paid.filter(p=>p.day<=r.day).reduce((n,p)=>n+p.principal,0):0);}
function termPanel(){const q=E.termStatus(s);if(!q)return '';return '<section class="section"><h3>Irena Procent · finansowanie terminowe</h3>'+(q.plan?'<div class="split">'+mini('Kapitał',fmt(q.plan.principal))+mini('Pozostały kapitał niewymagalny',fmt(q.balance))+mini('Łączny koszt finansowania',fmt(q.cost))+mini('Najbliższa rata',q.next?date(q.next.day)+' · '+fmt(q.next.amount):'Brak')+'</div>'+table(['Termin','Kapitał','Odsetki','Status'],q.plan.schedule.map(r=>{const p=q.paid.find(p=>p.index===r.index);return [date(r.day),fmt(r.principal),fmt(r.interest),p?p.principalPaid+p.interestPaid===r.amount?'Zapłacono':'Rozliczono do zaległości':'Oczekuje']}))+'<p class="muted">Niezapłacona część wymagalnej raty przechodzi do wspólnych zaległości. Kredyt obrotowy rozliczany oddzielnie.</p>':q.stage==='OFFER'?'<p>Oferta do rozpatrzenia.</p>':'<p>Nie zaciągnięto dodatkowego kredytu.</p>')+'</section>';}
function liquidityPanel(){
 const v=E.liquidityOutlook(s);if(!v.days)return '';
 return '<div class="section"><h3>Płynność · '+v.days+' dni</h3><div class="split">'+mini('Znane płatności',fmt(v.obligations))+mini('Uzupełnienie zapasu do 2 dni bazowych',fmt(v.restock))+mini('Gotówka po tych wydatkach',fmt(v.remainingAfterRestock))+'</div>'+(v.shortfall>0?'<p class="alert">W scenariuszu bez wpływów brakuje '+fmt(v.shortfall)+'. Rozważ terminy dostaw i rat przed kolejnym wydatkiem.</p>':'<p class="muted">Gotówka pokrywa te modelowe wydatki bez wpływów.</p>')+'<details><summary>Rozpiska płatności</summary>'+table(['Dzień','Płatności','Saldo bez wpływów'],v.rows.map(r=>[date(r.day),fmt(r.total),fmt(r.balance)]))+'</details><p class="muted">Test odporności, nie prognoza sprzedaży. Stałe koszty przy obecnej obsadzie i infrastruktura bez zmian; bez nieznanych przyszłych zdarzeń, podatku od przyszłej sprzedaży i kolejnych zakupów. Dostawy mogą się opóźnić.</p></div>';
}
function finance(){const r=E.cashRisk(s);return head('Biuro Lusi','Księga finansowa')+liquidityPanel()+progressionPanel()+recoveryPanel()+riskPanel()+cashCasePanel()+damagePanel() +weekendPanel()  +fleetPanel()+tenderPanel()+collectionPanel()+termPanel()+`<div class="split">${mini('Dostępny kredyt',fmt(r.creditRemaining))}${mini('Wartość likwidacyjna',fmt(E.liquidation(s)))}${mini('Dzisiejsze zobowiązania',fmt(r.totalDue))}${mini('Kolejna rata obrotowa',r.nextInstallmentDay===null?'Brak':date(r.nextInstallmentDay)+' · '+fmt(r.nextInstallmentAmount))}</div>${r.reserveWarning?'<p class="alert">Niska rezerwa gotówki. Sprawdź najbliższe wydatki.</p>':''}<div class="section" style="margin-top:10px"><h3>Kredyt obrotowy</h3><form data-form="borrow" data-day="${s.day}" data-seq="${s.actionSeq}" class="row"><label>Kwota (zł) <input type="number" name="amount" min="1000" step="1000" max="${r.creditRemaining/100}" value="1000" required ${done()||r.creditRemaining<100000?'disabled':''}></label><button ${done()||r.creditRemaining<100000?'disabled':''}>Pożycz</button></form><form data-form="repay" data-day="${s.day}" data-seq="${s.actionSeq}" class="row" style="margin-top:8px"><label>Kwota (zł) <input type="number" name="amount" min="0.01" step="0.01" max="${Math.min(s.cash,s.debt)/100}" value="${Math.min(1000,s.cash/100,s.debt/100)}" required ${done()||!s.debt||!s.cash?'disabled':''}></label><button ${done()||!s.debt||!s.cash?'disabled':''}>Spłać</button></form></div><h3>Ostatnie operacje</h3>${table(['Dzień','Operacja','Gotówka Δ'],s.ledger.slice(-15).reverse().map(l=>[l.day,ledgerName(l.type),fmt(l.cashDelta)]))}`}
const ledgerName=t=>({marketing_campaign:'Marketing ORBITY',season_campaign:'Akcja sezonowa',investor_capital:'Wkład kapitałowy inwestora',regional_sale_assets:'Sprzedaż przejętego punktu',regional_capex:'Zakup aktywów NAFTOMAX',regional_promo:'Reklama ORBITY',regional_order:'Zamówienie przejętego punktu',regional_transfer:'Dostawa przejętego punktu',regional_sales:'Sprzedaż przejętego punktu',regional_cogs:'Koszt paliwa przejętego punktu',infra_capex:'Inwestycja infrastrukturalna',infra_sale:'Sprzedaż infrastruktury',infra_variable:'Media i eksploatacja',infra_cogs:'Koszt LPG',infra_lpg_order:'Przedpłata LPG',infra_lpg_transfer:'Rozładunek LPG',infra_service:'Serwis infrastruktury',collection_receipt:'Odzysk należności',collection_writeoff:'Odpis należności',collection_legal:'Koszt windykacji',term_draw:'Uruchomienie kredytu terminowego',term_fee:'Prowizja kredytu terminowego',term_principal:'Kapitał raty terminowej',term_interest:'Odsetki raty terminowej',tender_invoice:'Faktura przetargowa',tender_cogs:'Koszt paliwa przetargowego',tender_penalty:'Kara umowna',tender_payment:'Wpłata za kontrakt',damage_indemnity:'Odszkodowanie za dystrybutor',damage_appeal:'Odwołanie od wyceny szkody',price_war_promo:'Promocja w odpowiedzi na NAFTOMAX',staff_training:'Szkolenie Sebastiana',coffee_rental:'Najem ekspresu',gastro_buy_bulk_COFFEE:'Hurtowe składniki kawy',gastro_buy_bulk_HOTDOG:'Hurtowe składniki hot dogów',weekend_staff:'Dodatkowa obsada festynu',weekend_promo:'Promocja festynu',cash_shortage:'Niedobór kasowy',cash_shortage_audit:'Wyjaśnienie niedoboru',cash_shortage_training:'Szkolenie kasowe',cash_shortage_return:'Odzyskana gotówka',gastro_buy_COFFEE:'Składniki kawy',gastro_buy_HOTDOG:'Składniki hot dogów',gastro_sales_COFFEE:'Sprzedaż kawy',gastro_sales_HOTDOG:'Sprzedaż hot dogów',gastro_cogs_COFFEE:'Koszt kawy',gastro_cogs_HOTDOG:'Koszt hot dogów',gastro_waste_COFFEE:'Odpis kawy',gastro_waste_HOTDOG:'Odpis hot dogów',gastro_equipment_COFFEE:'Ekspres',gastro_equipment_HOTDOG:'Urządzenie do hot dogów',borrow:'Kredyt',repay:'Spłata',expense:'Wydatek',order_prepayment:'Przedpłata dostawy',capex:'Inwestycja',sales:'Sprzedaż',payroll:'Wynagrodzenia',fixed:'Koszty stałe',interest:'Odsetki',tax:'Podatek',principal:'Rata',branch_deposit:'Kaucja',branch_order:'Zamówienie oddziału',fleet_invoice:'Faktura flotowa',fleet_payment:'Wpłata od przewoźnika',fleet_cogs:'Koszt paliwa flotowego',risk_stake:'Ryzykowny interes',risk_return:'Rozliczenie interesu',risk_fine:'Kara',risk_counsel:'Pomoc prawna',recovery_capital:'Wkład Ryśka ze sprzedaży W124',recovery_fee:'Koszt ugody',arrears_payment:'Spłata zaległości'}[t]||t);
function regionalPanel(){const q=E.regionalStatus(s);if(!q)return '';const names={BUY:'Przejęcie aktywów',COMPETE:'Reklama',WAIT:'Bez inwestycji'};return '<section class="section"><h3>Fortuna też ma kłopoty</h3><p>NAFTOMAX zakończył działalność w dniu '+q.closedDay+'. '+esc(q.route?names[q.route]:'Oferta do rozpatrzenia')+'</p>'+(q.route==='BUY'?art('pylon')+'<p>ORBITA · dawny punkt NAFTOMAX · '+(q.exitDay?'sprzedany '+date(q.exitDay):q.active?'czynny':'otwarcie '+date(q.openDay))+'</p>'+table(['Paliwo','Zapas','W drodze'],P.slice(0,2).map(p=>[name(p),num(q.stock[p].quantity)+' l',num(q.incoming[p])+' l']))+'<div class="split">'+mini('Nakład',fmt(q.purchasePrice))+mini('Koszt dzienny',fmt(q.dailyCost))+mini('Sprzedano',num(q.litres)+' l')+mini('Wkład operacyjny',fmt(q.contribution))+'</div><p class="muted">Automatyczne zatowarowanie z ochroną rezerwy 3 000 zł. Nie przejęto długów konkurenta.</p>'+(!done()&&q.active?'<p>Sprzedaż punktu: '+fmt(q.saleValue)+'. Operacja nieodwracalna, wymaga zakończenia dostaw.</p>'+a('Sprzedaj punkt i zakończ działalność','regional_close',{},!q.canClose,'small'):''):'')+'</section>';}
function loyaltyPanel(){const q=E.customerLoyalty(s);return q.enabled?'<div class="section"><h3>Stali klienci ORBITY</h3><p><strong>'+q.score+'/100</strong> · wpływ na popyt: '+((q.factor-10000)/100).toFixed(1)+'%</p><p class="muted">Liczy się dostępność paliwa przez ostatnie 14 dni. Braki i awarie zniechęcają klientów.</p></div>':'';}
function rivalPanel(){const q=E.rivalStatus(s);return '<div class="section"><h3>Waldemar Fortuna · NAFTOMAX</h3><p>'+esc(q.closed?'Stacja zamknięta. Ceny w tabeli są wyłącznie odniesieniem rynkowym.':q.mode==='WAR'?'Obniżki cen: konkurent walczy o klientów.':q.upgraded?'Stacja po modernizacji.':'Stacja prowadzi własną politykę cenową.')+'</p>'+(q.pressure>=2&&!q.closed?'<p>NAFTOMAX reaguje na utrzymujące się niższe ceny ORBITY. Możliwa dłuższa wojna cenowa.</p>':'')+'<p class="note">Konkurent ma odrębną gotówkę i wynik. Szczegóły jego finansów nie są dostępne graczowi. Decyzje cenowe podejmujesz w panelu cen ORBITY.</p>'+button('Ustal ceny ORBITY','tab',{tab:'station'},false,'small')+'</div>';}
function roadPanel(){const q=E.roadStatus(s);if(!q)return '';return '<section class="section"><h3>Obwodnica Niedorzecza</h3><svg viewBox="0 0 320 110" role="img" aria-label="Schemat starej trasy i obwodnicy" style="width:100%;max-width:400px"><rect width="320" height="110" rx="8" fill="#d8cfb9"/><path d="M8 80H312" stroke="#777" stroke-width="12"/><path d="M8 80Q60 5 160 20T312 80" fill="none" stroke="'+(q.opened?'#476f50':'#a48b56')+'" stroke-width="8" stroke-dasharray="'+(q.opened?'none':'10 5')+'"/><g font-size="12" fill="#292921"><text x="12" y="103">Stara trasa</text><text x="115" y="15">Obwodnica</text><text x="115" y="73">ORBITA 1</text><text x="220" y="37">ORBITA 2*</text></g><circle cx="150" cy="80" r="6" fill="#a5242c"/><circle cx="244" cy="40" r="6" fill="#a5242c"/></svg><p>'+esc(q.opened?'Otwarta od '+date(q.opens):'Otwarcie '+date(q.opens))+' · modelowy popyt: ORBITA 1 '+((q.mainBps-10000)/100)+'%, drugi punkt +15%, NAFTOMAX −6%.</p><p class="muted">* Lokalizacja potencjalnego oddziału. Zysk nie jest gwarantowany. '+(q.fee?'Oznakowanie: '+fmt(q.fee)+'.':'Bez kosztu oznakowania.')+'</p>'+(q.outcome?'<p>Sprzedaż pierwszej stacji przed/po: '+num(q.outcome.before.mainSold)+' / '+num(q.outcome.after.mainSold)+' l (po 7 dni).</p>':'')+'</section>';}
function network(){const n=E.networkStatus(s),l=n.lease,b=n.branch;return head('NAFTOMAX i ekspansja')+stationRegisterPanel()+regionalPanel()+infraPanel(true)+roadPanel()+centralLogistics()+table(['Paliwo','ORBITA','NAFTOMAX'],n.comparison.map(c=>[name(c.productId),fmt(c.player),fmt(c.rival)]))+`${loyaltyPanel()}${rivalPanel()}<div class="section"><h3>STATION_002 · Dzierżawa</h3>${b?`<p>${b.active?'Stacja działa':'Otwarcie '+date(b.openDay)} · zarządzanie automatyczne</p>${table(['Towar','Stan'],P.map(p=>[name(p),num(b.stock[p].quantity)+' '+unit(p)]))}<form data-form="branch" data-day="${s.day}" data-seq="${s.actionSeq}" class="row"><label>Rezerwa (zł) <input name="reserve" type="number" min="0" step="0.01" max="100000000" value="${b.reserve/100}" required ${done()?'disabled':''}></label><button ${done()?'disabled':''}>Zapisz</button></form><p>Wynik ostatniego dnia oddziału: ${b.reports.length?fmt(b.reports.at(-1).contribution):'—'}</p>`:`<p>${l.window?'Oferta do '+date(l.window.expires):'Brak aktywnej oferty'}</p><div class="split">${mini('Kaucja',fmt(l.deposit))}${mini('Zatowarowanie',fmt(l.stockCost))}${mini('Wymagana gotówka',fmt(l.requiredCash))}${mini('Czynsz i płace / dzień',fmt(l.dailyRent+l.dailyPayroll))}</div><div class="actions">${a('Wydzierżaw drugą stację','lease_station',{},!l.available,'primary')}</div>${l.reason?`<p class="muted">${esc(l.reason)}</p>`:''}`}</div><p class="note">Oddziały mają lokalne marże, ale nie mają jeszcze indywidualnej kartoteki urządzeń.</p>`}
function storyPage(st){return head('Rozmowy i pamięć',`${st.interviews.length} wpisów`)+`<div class="stack">${st.interviews.slice().reverse().map(i=>`<div class="row spread"><div class="row"><img class="portrait" src="${asset(i.portrait)}" alt=""><div><strong>${esc(i.name)}</strong><div class="muted">Dzień ${i.day} · ${esc(i.kind)}</div></div></div>${button('Przeczytaj','interview',{id:i.id},false,'small')}</div>`).join('')||'<p>Komentarze pojawią się po decyzjach i wydarzeniach.</p>'}</div><h3 style="margin-top:14px">Pamięć bohaterów</h3>${st.characters.map(c=>`<details class="section"><summary>${esc(c.name)} · relacja ${c.relationship} · ${c.memory.length} wpisów</summary>${c.memory.slice().reverse().map(m=>`<p class="compact">Dzień ${m.day}: ${esc(m.title)}${m.option?' · '+m.option:''}</p>`).join('')}</details>`).join('')}`}
function reportDetail(r){return `<div class="split">${mini('Przychód',fmt(r.revenue))}${mini('Wynik operacyjny dnia',fmt(r.profit))}${mini('Wynik po podatku',fmt(r.profit-r.taxProxy))}${mini('Spłata kapitału kredytu',fmt(r.principalPaid))}${mini('Gotówka po rozliczeniu',fmt(r.cash))}${mini('Dług',fmt(reportCreditDebt(r)))}</div>${table(['Towar','Sprzedano','Utracony popyt'],P.map(p=>[name(p),num(r.sales[p].sold)+' '+unit(p),num(r.sales[p].lostDemand)]))}${r.gastro?'<h3>Gastronomia</h3>'+table(['Produkt','Sprzedano','Odpisano','Przychód'],Object.entries(r.gastro.items).map(([id,x])=>[id==='COFFEE'?'Kawa':'Hot dog',x.sold,x.expired,fmt(x.revenue)]))+'<p>Koszt zużycia i odpisów: '+fmt(r.gastro.cogs)+'</p>':''}${r.otherIncome?`<p>Przychód pozaoperacyjny: ${fmt(r.otherIncome)}.</p>`:''}${r.riskFine?`<p>Kara: ${fmt(r.riskFine)}.</p>`:''}${r.fleet?`<p>Flota: ${num(r.fleet.sold)}/${num(r.fleet.target)} l · faktura ${fmt(r.fleet.revenue)} · koszt ${fmt(r.fleet.cogs)}.</p>`:''}${r.regional?`<p>Przejęty punkt: ${fmt(r.regional.contribution)} wyniku, ${num(r.regional.sales.PRODUCT_001.sold+r.regional.sales.PRODUCT_002.sold)} l.</p>`:''}${r.infra?`<p>Infrastruktura: ${esc(r.infra.project)} · sprzedano ${num(r.infra.project==='SHOP'?r.infra.extraSold:r.infra.sold)} · koszt stały ${fmt(r.infra.fixed)}.</p>`:''}${r.term?`<p>Rata terminowa: ${fmt(r.term.amount)} · zapłacono ${fmt(r.term.principalPaid+r.term.interestPaid)} · pozostały kapitał ${fmt(r.term.balance)}.</p>`:''}${r.tender?`<p>Przetarg: ${num(r.tender.sold)}/${num(r.tender.target)} l · faktura ${fmt(r.tender.revenue)} · koszt ${fmt(r.tender.cogs)} · kara ${fmt(r.tender.penalty)}.</p>`:''}${r.branch?`<p>Oddział: wynik ${fmt(r.branch.contribution)}, przychód ${fmt(r.branch.revenue)}.</p>`:''}<p class="muted">Koszt towaru ${fmt(r.cogs)} · płace ${fmt(r.payroll)} · koszty stałe ${fmt(r.fixed)} · odsetki ${fmt(r.interest)} · podatek modelowy ${fmt(r.taxProxy)}.</p>`}
function campaignSummary(){
 const rows=s.dailyReports, total=fn=>rows.reduce((n,r)=>n+fn(r),0), network=E.networkStatus(s), progress=E.progressionStatus(s);
 const revenue=total(r=>r.revenue), profit=total(r=>r.profit), other=total(r=>r.otherIncome??0), tax=total(r=>r.taxProxy), positive=rows.filter(r=>r.profit>0).length;
 const volumes=P.slice(0,2).map(p=>total(r=>r.sales[p].sold+(r.branch?.sales[p].sold??0)+(r.regional?.sales[p].sold??0)));
 const losses=['stock','blocked','throughput'].map(k=>({k,n:total(r=>P.slice(0,2).reduce((a,p)=>a+r.sales[p].lost[k]+(r.branch?.sales[p].lost[k]??0),0))})).sort((a,b)=>b.n-a.n);
 const reasons={stock:'Brak zapasu paliwa',blocked:'Niedostępność techniczna',throughput:'Ograniczona przepustowość'};
 const actions={stock:'Planuj dostawy przed wyczerpaniem zbiorników, z rezerwą gotówki.',blocked:'Pilnuj terminów badań i napraw; porównuj oferty serwisu.',throughput:'Rozważ modernizację dystrybutorów i obsadę, jeżeli dodatkowa marża pokryje koszt.'};
 const n=losses.reduce((a,x)=>a+x.n,0), damage=E.damageStatus(s), claim=damage?'<p>Szkoda: koszt pierwszej naprawy '+fmt(damage.repairCost)+' · wypłata '+fmt(damage.paid)+'.</p>':'';
 const best=rows.reduce((a,r)=>!a||r.profit>a.profit?r:a,null);
 const branch=network.branch;let verdict=s.phase==='INSOLVENT'?'Bankructwo. Firma utraciła płynność.':network.stations>1?(network.stations===2?'ORBICIE udało się uruchomić drugą stację.':'ORBICIE udało się rozwinąć sieć do '+network.stations+' stacji.'):progress.act>=2?'Firma odblokowała ekspansję, ale nie uruchomiła drugiej stacji.':'Firma nie odblokowała jeszcze ekspansji.';
 return '<section class="section"><h3>Kronika ORBITY</h3><p>'+esc(verdict)+'</p>'+(progress.horizon>=90?'<p><strong>Rozdział: '+esc(progress.label)+'</strong> · '+esc(progress.act>=3?(progress.ready?'Cel logistyczny i finansowy utrzymany.':'Awans osiągnięty, lecz nie wszystkie warunki utrzymano.'):'Nie osiągnięto trzeciego rozdziału.')+'</p>'+progressionPanel():'')+'<div class="split">'+mini('Rozliczone dni',num(rows.length))+mini('Dni z dodatnim wynikiem',positive+' / '+rows.length)+mini('Przychód ze sprzedaży',fmt(revenue))+mini('Wynik bez pozostałych przychodów',fmt(profit-other))+mini('Wynik po podatku modelowym',fmt(profit-tax))+mini('Pozostałe przychody',fmt(other))+mini('Gotówka',fmt(s.cash))+mini('Dług i zaległości',fmt(creditDebt(s)+s.payableDue))+mini('PB95 · sprzedaż detaliczna',num(volumes[0])+' l')+mini('ON · sprzedaż detaliczna',num(volumes[1])+' l')+'</div><p class="note">Przychód obejmuje również flotę, gastronomię i drugi oddział, o ile działały. Litry detaliczne nie obejmują kontraktu flotowego. Wynik nie jest saldem gotówki.</p>'+
 (best?'<p>Najlepszy dzień: '+best.day+' · wynik '+fmt(best.profit)+'.</p>':'')+
 (branch?'<p>Druga stacja: '+esc(branch.active?'uruchomiona':'umowa zawarta')+' · '+num(rows.filter(r=>r.branch).length)+' dni sprzedaży · wkład w wynik '+fmt(total(r=>r.branch?.contribution??0))+'.</p>':'')  +claim+roadPanel()  +logisticsPanel()+tenderPanel() +collectionPanel()+termPanel()+infraPanel() +regionalPanel()+procurementPanel()+seasonalPanel()+
 '<h3>Gdzie uciekła sprzedaż?</h3>'+(n?table(['Przyczyna','Utracony popyt detaliczny'],losses.map(x=>[reasons[x.k],num(x.n)+' l']))+'<p><strong>Wniosek Lusi:</strong> '+esc(actions[losses[0].k])+'</p>':'<p>Nie odnotowano utraconego popytu detalicznego na paliwo.</p>')+
 (s.phase==='INSOLVENT'?'<p class="alert">W kolejnej kampanii chroń płynność i reaguj na zaległości przed inwestycjami.</p>':'')+'</section>';
}
function reports(){return head('Raporty dzienne')+(done()?campaignSummary():'')+(s.dailyReports.length?`<h3>Ostatnie rozliczenie · dzień ${s.dailyReports.at(-1).day}</h3>${reportDetail(s.dailyReports.at(-1))}<h3 style="margin-top:10px">Historia kampanii</h3>${table(['Dzień','Przychód','Wynik','Gotówka'],s.dailyReports.slice().reverse().map(r=>[r.day,fmt(r.revenue),fmt(r.profit),fmt(r.cash)]))}`:'<p>Zakończ pierwszy dzień, aby zobaczyć raport sprzedaży.</p>')}

const guideKey='na-rezerwie:guided-ui:1';
let guideSeen=new Set(),guideHidden=false;
function guideLoad(reset=false){
 focusedDevice=null;
 guideSeen=new Set();guideHidden=false;forcedStage=null;lastImpact=null;previousScreen='';
 if(!reset)try{const v=JSON.parse(localStorage.getItem(guideKey)||'null');if(v&&v.seed===s.seed&&v.day<=s.day&&Array.isArray(v.seen))guideSeen=new Set(v.seen.filter(x=>typeof x==='string'))}catch{}
 guideSave();
}
function guideSave(){if(saveLocked||!storageOK)return;try{localStorage.setItem(guideKey,JSON.stringify({seed:s.seed,day:s.day,seen:[...guideSeen]}))}catch{}}
function guideAck(id){guideSeen.add(id);guideHidden=false;if(id.startsWith('stage:'))forcedStage=null;lastImpact=null;guideSave()}

const dayStages=[
 ['prices','Ceny paliw'],['supply','Zapasy i dostawy'],['shop','Sklep'],['staff','Pracownicy'],['service','Urządzenia i serwis'],['finance','Finanse'],['network','Konkurencja i rozwój']
];
const dayId=k=>'stage:'+s.day+':'+k;
function dayCompleted(){return dayStages.filter(([k])=>!required(k)).length}
function dayChoice(title,content){return '<div class="day-choice"><h3>'+esc(title)+'</h3>'+content+'</div>'}
function daySpeech(npc,portrait,txt){
 return '<div class="day-speech"><div class="row"><img class="portrait" src="'+attr(asset(portrait))+'" alt=""><strong>'+esc(npc)+'</strong></div><p>„'+esc(txt)+'”</p></div>';
}
const eventInfo={...{"EVT_061":["Rysiek","Ekipa budowlana szuka stacji do tankowania przez kilka dni.","npc_001_confident_1998","120 zł; popyt +15% przez 3 dni, powrót klienta.","Bez kosztów i dodatkowego popytu."],"EVT_062":["Rysiek","Kierownik budowy chce przedłużyć współpracę. Oczekuje dodatkowej obsługi.","npc_001_confident_1998","180 zł; popyt +20% przez 4 dni, reputacja +2.","Bez kolejnych zobowiązań."],"EVT_063":["Rysiek","Gmina organizuje festyn. Możemy przyciągnąć ludzi do sklepu i na stację.","npc_001_confident_1998","90 zł; popyt całej stacji +10% i sklepu dodatkowo +40% przez 2 dni.","Zwykła sprzedaż."],"EVT_064":["Janusz","Podczas pracy słychać niepokojący odgłos. Proponuję przegląd i ograniczenie ruchu.","npc_003_facepalm_1998","180 zł; stan techniczny +3, przepustowość dziś -10%.","Bez wydatku; przepustowość dziś -20%."],"EVT_065":["Rysiek","Producent przywiózł ofertę na towar po niższej cenie.","npc_001_confident_1998","100 sztuk z rabatem 15% od ceny hurtowej.","Bez wydatku."],"EVT_066":["Rysiek","Dostawca zwolnił miejsce w harmonogramie. Oferuje 1500 l ON z rabatem.","npc_001_nervous_1998","1500 l ON, 4% rabatu; standardowy termin dostawy.","Bez zakupu."],"EVT_067":["Lusia","Lokalna gazeta organizuje konkurs. Możemy zgłosić ORBITĘ.","npc_002_skeptical_1998","150 zł; reputacja +2, wiadomość za 3 dni.","Bez wydatku."],"EVT_068":["Rysiek","Redakcja chce przygotować krótką relację o ORBICIE.","npc_001_confident_1998","70 zł; popyt +15% przez 3 dni, reputacja +2.","Bez wydatku; reputacja +1."],"EVT_069":["Lusia","Pracownicy są zmęczeni. Możemy dać premię lub ograniczyć obciążenie.","npc_002_irritated_1998","160 zł; morale +5.","Przepustowość dziś -15%, morale +2."],"EVT_070":["Rysiek","Ktoś ogląda stację i pyta o jakość obsługi. Może być przedstawicielem dużej firmy.","npc_001_nervous_1998","45 zł; reputacja +3.","Bez wydatku; reputacja +1."],"EVT_071":["Rysiek","Konkurencja zaczęła reklamować tańsze paliwo.","npc_001_angry_1998","PB95 dziś -5 gr/l; popyt dziś +8%.","Cena bez zmian."],"EVT_072":["Janusz","Plac i okolice wysp wymagają uporządkowania.","npc_003_neutral_1998","85 zł; reputacja +2.","Przepustowość dziś -10%, reputacja +1."]},
 EVT_001:['Janusz','Instalacja paliwowa nie działa prawidłowo. Sprzedaż paliw została zablokowana.','npc_003_neutral_1998','Diagnostyka: 250 zł, powrót z wyceną za 2 dni.','Bez wydatku teraz, powrót do sprawy za 3 dni.'],
 EVT_002:['Janusz','Mam wycenę naprawy. Bez decyzji instalacja pozostanie wyłączona.','npc_003_neutral_1998','650 zł, naprawa planowana na następny dzień.','Wyłączenie pozostaje; kolejna rozmowa za 3 dni.'],
 EVT_003:['Janusz','Drukarka na stanowisku kasowym przestała działać.','npc_003_facepalm_1998','100 zł, poprawa reputacji.','Bez wydatku; przepustowość obsługi spada dziś o 15%.'],
 EVT_004:['Janusz','Oznaczenie na pylonie nie działa, klienci gorzej widzą stację.','npc_003_neutral_1998','180 zł, poprawa reputacji.','Bez wydatku teraz; popyt spada o 5% przez 3 dni.'],
 EVT_011:['Rysiek','Hurtownia proponuje dodatkowe 1000 litrów PB95.','npc_001_confident_1998','Zamówienie za aktualną cenę hurtową.','Gotówka zostaje w kasie.'],
 EVT_013:['Rysiek','Mam ofertę na 2000 litrów PB95 z rabatem.','npc_001_confident_1998','3% rabatu na cenę hurtową.','Nie ponosisz wydatku.'],
 EVT_014:['Rysiek','Możemy dziś obniżyć cenę PB95, żeby przyciągnąć klientów.','npc_001_neutral_1998','Cena spadnie dziś o 10 gr/l.','Cena bez zmian.'],
 EVT_015:['Rysiek','Kończy się olej napędowy. Dostawca ma 500 litrów, ale chce dopłaty.','npc_001_nervous_1998','500 l z dopłatą 10 gr/l.','Bez zakupu; reputacja spadnie o 1 punkt.'],
 EVT_021:['Rysiek','Mamy problem z obsadą zmiany. Trzeba uzupełnić grafik albo skrócić obsługę.','npc_001_nervous_1998','80 zł, morale +2.','Przepustowość dziś -10%, morale +1.'],
 EVT_022:['Rysiek','Dodatkowa para rąk może dziś przyspieszyć obsługę.','npc_001_confident_1998','60 zł, przepustowość dziś +10%, morale +2.','Grafik i koszty bez zmian.'],
 EVT_024:['Rysiek','Zgłosił się kandydat do pracy.','npc_001_confident_1998','150 zł jednorazowo, dodatkowy pracownik i przyszłe koszty płac.','Obecna obsada pozostaje.'],
 EVT_025:['Rysiek','Przydałoby się krótkie szkolenie zespołu.','npc_001_reassuring_1998','100 zł; morale +3, reputacja +2, dziś przepustowość -5%.','Bez zmian.'],
 EVT_031:['Rysiek','Klient zgłosił reklamację przy kasie. Musimy ją sprawdzić.','npc_001_nervous_1998','30 zł; reputacja +3, klient wróci za 2 dni.','Bez wydatku; reputacja +1, dziś przepustowość -5%, klient wróci za 2 dni.'],
 EVT_032:['Rysiek','Klient wrócił w sprawie wcześniejszej reklamacji.','npc_001_reassuring_1998','50 zł; reputacja +2.','Bez wydatku; reputacja +1.'],
 EVT_033:['Rysiek','Na stacji znaleziono portfel klienta.','npc_001_neutral_1998','15 zł; reputacja +3.','Bez wydatku; reputacja +1.'],
 EVT_035:['Rysiek','Przy kasie robi się kolejka.','npc_001_nervous_1998','60 zł; dziś przepustowość +10%, morale +1.','Bez wydatku; reputacja -1.'],
 EVT_042:['Lusia','Jest możliwość dobrania kredytu obrotowego.','npc_002_neutral_1998','Gotówka +1000 zł, dług +1000 zł.','Gotówka i dług bez zmian.'],
 EVT_050:['Lusia','Zbliżamy się do końca miesiąca. Co chcesz przejrzeć?','npc_002_neutral_1998','Zapis decyzji o przeglądzie finansów.','Zapis decyzji o sprawdzeniu majątku.'],
 EVT_051:['Rysiek','Możemy zacząć sprzedawać kawę.','npc_001_confident_1998','900 zł, wyposażenie gotowe następnego dnia.','Bez inwestycji.'],
 EVT_054:['Rysiek','Brakuje towaru na sklepowej półce.','npc_001_nervous_1998','100 sztuk według ceny hurtowej.','Bez zakupu; popyt sklepu dziś -5%.']
};
const periodDialogue={
  "EVT_001": "Dzieci po dzieciach. Stacja paliw bez paliwa. Rysiek, ty chyba otworzyłeś muzeum. Sprzedaż zablokowana, trzeba ustalić przyczynę.",
  "EVT_002": "Mam wycenę. Złożyłem ją na biurku, żebyś mógł przy niej spokojnie dostać zawału. Instalacja do czasu naprawy stoi.",
  "EVT_003": "Drukarka padła. W tym kraju człowiek może nie mieć na chleb, ale na rolkę papieru do kasy musi mieć.",
  "EVT_004": "Pylon nie świeci. Z daleka wyglądamy jak zakład pogrzebowy, tylko z gorszym parkingiem.",
  "EVT_011": "Hurtownia dzwoniła. Mają dodatkowy tysiąc litrów dziewięćdziesiątki piątki. Pieniądze też by mogli mieć, ale akurat chcą nasze.",
  "EVT_013": "Przyszedł faks. Dwa tysiące litrów benzyny z rabatem. Pierwszy raz od tygodnia ta maszyna wypluła coś poza rachunkiem.",
  "EVT_014": "Może opuścimy cenę benzyny? Niech chociaż klienci mają dzisiaj udany dzień.",
  "EVT_015": "Diesel się kończy. Hurtownik ma pięćset litrów, tylko z dopłatą. Prawdziwy przyjaciel. Wie, kiedy człowiek nie ma wyboru.",
  "EVT_021": "Nie ma komu stanąć na zmianie. Na papierze mamy załogę, w rzeczywistości mam telefon i nerwicę.",
  "EVT_022": "Przydałby się ktoś do pomocy. Kierowcy już robią sobie herbatę w termosach, takie mamy tempo.",
  "EVT_024": "Przyszedł chłopak pytać o robotę. Ma dwie ręce, chce pracować i jeszcze nie wie, ile płacimy.",
  "EVT_025": "Może ich przeszkolimy. Bo instrukcja leży pod radiem i służy do wyrównania nóżki.",
  "EVT_031": "Klient przyszedł z reklamacją i paragonem. Najgorszy rodzaj klienta. Ma dokumenty.",
  "EVT_032": "Wrócił ten od reklamacji. Ja wiedziałem, że mamy stałych klientów. Tylko nie o takich mi chodziło.",
  "EVT_033": "Znaleźli portfel. Wreszcie jakiś majątek na stacji, tylko nie nasz.",
  "EVT_035": "Kolejka do kasy jak po cukier za komuny. Tylko wtedy ludzie mieli więcej cierpliwości.",
  "EVT_042": "Bank łaskawie proponuje tysiąc złotych kredytu. Oni przynajmniej wiedzą, z czego będą żyć w przyszłym miesiącu.",
  "EVT_050": "Koniec miesiąca. Mam dwa segregatory: w jednym pieniądze, których nie mamy, w drugim rzeczy, za które jeszcze płacimy.",
  "EVT_051": "Kupmy ekspres. W Niemczech podobno na stacji można wypić kawę, a nie tylko zapytać o drogę do toalety.",
  "EVT_054": "Na półce zostało tyle towaru, że można już urządzać wystawę fotograficzną.",
  "EVT_061": "Ekipa z budowy szuka stacji do tankowania. W końcu ktoś w Niedorzeczu ma robotę. Może przy okazji będziemy mieli i my.",
  "EVT_062": "Kierownik budowy chce zostać na kolejne cztery dni, ale oczekuje lepszej obsługi. Zaczyna się przyzwyczajać do luksusu.",
  "EVT_063": "Gmina robi festyn. Będzie disco polo, kiełbasa i wystąpienie wójta. Spróbujmy zarobić przynajmniej na dwóch pierwszych.",
  "EVT_064": "Słyszysz to? To nie radio. To urządzenie prosi o emeryturę. Trzeba ograniczyć ruch albo zlecić przegląd.",
  "EVT_065": "Przyjechał producent z tańszym towarem. Mówi, że schodzi jak świeże bułki. U niego, jak widać, nie zeszło.",
  "EVT_066": "Dostawca ma wolny termin i półtora tysiąca litrów ON z rabatem. Faks jeszcze ciepły. Kasa już stygnie.",
  "EVT_067": "Gazeta robi konkurs na przedsiębiorcę. Sto pięćdziesiąt złotych za zgłoszenie. Ciekawe, czy za bankructwo dają dyplom pocieszenia.",
  "EVT_068": "Redakcja chce zrobić materiał o stacji. Może wreszcie pojawimy się w gazecie nie w rubryce ogłoszeń komorniczych.",
  "EVT_069": "Ludzie są zmęczeni. Premia kosztuje, ale niech pan spróbuje wycenić zmianę, na którą nikt nie przyszedł.",
  "EVT_070": "Jakiś facet ogląda stację i wypytuje o obsługę. Albo duża firma, albo ktoś, komu zalegamy pieniądze.",
  "EVT_071": "Konkurencja reklamuje tańsze paliwo. Jak tak dalej pójdzie, będziemy się licytować, kto pierwszy zdejmie szyld.",
  "EVT_072": "Plac trzeba posprzątać. Jak klient przyjedzie z urzędu, nie będzie wiedział, czy kontroluje stację, czy skład złomu."
};
function eventSpeech(d){
 const x=eventInfo[d.id];if(!x)return '<p>Wybierz reakcję na zdarzenie.</p>';
 const p=x[2].replace('npc_001_neutral','npc_001_reassuring');
 return daySpeech(x[0],'portrait/'+p+'.webp',periodDialogue[d.id]||x[1]);
}
function stageContent(k){
 const next=button('Zatwierdź i przejdź dalej →','guide-ack',{id:dayId(k)},false,'primary');
 let body='',title=dayStages.find(x=>x[0]===k)?.[1]||k,hint='',who='';
 if(k==='prices'){
  who='Rysiek';hint='Ustal marżę dla obu paliw. Możesz zostawić dotychczasowe ceny.';
  const rival=E.networkStatus(s).comparison;
  body=marginCoach()+P.slice(0,2).map((p,i)=>{
   const m=s.market[p],rv=rival.find(x=>x.productId===p);
   return dayChoice(name(p),'<div class="split">'+mini('Cena hurtowa / l',fmt(m.unitCost))+mini('Konkurencja / l',fmt(rv.rival))+mini('Nasza cena / l',fmt(m.price))+mini('Marża bazowa',m.margin+' gr/l')+'</div><p class="muted">Wybierz nową marżę i cenę:</p><div class="actions">'+C.products[i].margin_choices.map(v=>a(fmt(Math.max(1,m.unitCost+v+m.adjust))+' / l · '+v+' gr'+(v===m.margin?' ✓':''),'margin',{productId:p,margin:v},false,v===m.margin?'primary':'')).join('')+'</div>');
  }).join('');
 }else if(k==='supply'){
  who='Rysiek';hint='Sprawdź zapas obu paliw. Zamów, jeśli potrzebujesz, albo zatwierdź obecny stan.';
  body=inventoryAlerts(P.slice(0,2))+seasonalPanel()+procurementPanel()+infraPanel(true)+tenderPanel()+centralLogistics()+logisticsPanel(true)+P.slice(0,2).map((p,i)=>dayChoice(name(p),'<div class="split">'+mini('Zapas',num(s.stock[p].quantity)+' l')+mini('Wczoraj sprzedano',s.dailyReports.length?num(s.dailyReports.at(-1).sales[p].sold)+' l':'Brak danych')+'</div>'+quickRestock(p)+orderForm(p,i))).join('')+'<h3>Dostawy w drodze</h3>'+orders();
 }else if(k==='shop'){
  who='Rysiek';hint='Sprawdź towar, cenę i zatowarowanie sklepu.';
  body=inventoryAlerts([P[2]])+dayChoice('Towar i ceny',product(P[2],2))+dayChoice('Zamówienie towaru',quickRestock(P[2])+orderForm(P[2],2))+'<div class="split">'+mini('Kawa',s.assets.coffee?'Dostępna':'Brak')+mini('Sprzedaż wczoraj',s.dailyReports.length?num(s.dailyReports.at(-1).sales[P[2]].sold)+' szt.':'Brak danych')+'</div>';
 }else if(k==='staff'){
  who='Rysiek';hint='Sprawdź stan zespołu. Zatrudnianie, zastępstwa i szkolenia są obsługiwane przez zdarzenia.';
  body='<div class="split">'+mini('Liczba pracowników',s.staff+' osób')+mini('Morale',s.morale+'/100')+mini('Dzienne płace stacji',fmt(s.staff*C.operating.staff_cost_per_day+(E.staffStatus(s)?.pay??0)))+mini('Reputacja',s.reputation+'/100')+'</div><p class="muted">Jeśli pojawi się sprawa personalna, gra przedstawi ją automatycznie. Nie ma obecnie osobnego ręcznego grafiku.</p>'+staffPanel();
 }else if(k==='service'){
  who='Janusz';hint='Sprawdź urządzenia, zleć potrzebne naprawy lub badania. Możesz też pozostawić stan bez zmian.';
  const devices=E.listDevices(s);
  body='<div class="split">'+mini('Stan techniczny',s.condition+'/100')+mini('Niesprawne / po terminie',devices.filter(d=>['FAULT','OVERDUE'].includes(d.status)).length+' szt.')+'</div>'+
  devices.map(d=>dayChoice(d.label,'<div class="row spread"><strong>'+esc(statuses[d.status]||d.status)+'</strong><span>Stan '+d.condition+'%</span></div><p>Badanie: '+date(d.dueDay)+(d.daysRemaining<0?' · po terminie':' · '+d.daysRemaining+' dni')+'</p>'+repairChoices(d))).join('')+'<details><summary>Automatyczny serwis i konserwacja</summary>'+service().split('<div class="stack">')[0].replace(head('Warsztat Majstra'),'')+service().slice(service().lastIndexOf('<div class="section" style="margin-top:10px">'))+'</details>';
 }else if(k==='finance'){
  who='Lusia';hint='Sprawdź, czy wystarczy pieniędzy na dzisiejsze płatności. Kredyt lub spłata są opcjonalne.';
  const risk=E.cashRisk(s);body='<div class="split">'+mini('Gotówka',fmt(s.cash))+mini('Dzisiejsze zobowiązania',fmt(risk.totalDue))+mini('Dług',fmt(creditDebt(s)))+mini('Dostępny kredyt',fmt(risk.creditRemaining))+'</div>'+(risk.shortfallBeforeSales>0?'<p class="alert">Przed sprzedażą brakuje '+fmt(risk.shortfallBeforeSales)+' na dzisiejsze zobowiązania.</p>':'<p class="muted">Obecna gotówka pokrywa szacowane zobowiązania przed sprzedażą.</p>')+
  liquidityPanel()+finance().slice(finance().indexOf('<div class="section" style="margin-top:10px">'),finance().indexOf('<h3>Ostatnie operacje</h3>'));
 }else if(k==='network'){
  who='Rysiek';hint='Sprawdź ceny konkurenta i sytuację sieci. Nowe oferty inwestycyjne pojawiają się automatycznie.';
  body=network().replace(head('Konkurencja i ekspansja'),'')+'<div class="actions">'+button('Wszystkie oferty giełdy','guide-manage',{tab:'market'})+'</div>';
 }
 return {title,body:'<p>'+esc(hint)+'</p>'+body,actions:next,label:who+' · krok '+(dayStages.findIndex(x=>x[0]===k)+1)+' z '+dayStages.length};
}
function recoveryButtons(v,plan=false){return a('Sprzedaj W124 Ryśka · '+fmt(v.car.price),'recovery_action',{option:'CAR'},!v.carAvailable,'small')+(!v.carAvailable?'<p class="muted">'+esc(v.carReason)+'</p>':'')+a('Ugoda z wierzycielami · '+fmt(v.bankFee),'recovery_action',{option:'BANK'},!v.bankAvailable,'small')+(!v.bankAvailable?'<p class="muted">'+esc(v.bankReason)+'</p>':'')+a('Spłać zaległości z gotówki','recovery_action',{option:'PAY'},!s.cash||done(),'small')+(plan?a('Spróbuj zarobić brakujące środki','recovery_action',{option:'PLAN'},false,'primary'):'');}
function recoveryPanel(){const v=E.recoveryStatus(s);return (v.active?'<div class="section"><h3>Ostatnia szansa ORBITY</h3><p class="alert">Zaległości '+fmt(v.arrears)+' · termin '+date(v.deadline)+'</p><p>Ugoda nie umarza długu. Sprzedaż prywatnego W124 wymaga zgody Ryśka; wkład do firmy po 2 dniach.</p>'+recoveryButtons(v,false)+'</div>':'')+(v.car.status==='RESERVED'?'<p>Sprzedaż W124: '+date(v.car.due)+'</p>':v.car.status==='SOLD'?'<p class="muted">Mercedes sprzedany · transport zastępczy '+fmt(v.transport)+'/dzień.</p>':'');}
function weekendPanel(){const q=E.weekendStatus(s);return !q?'':'<div class="section"><h3>Festyn w Niedorzeczu · 21–22 lutego</h3><p>'+esc(q.outcome?'Zakończony · przychód detaliczny '+fmt(q.outcome.revenue):s.day<q.start?'Przygotowania · uzupełnij zapasy i sprawdź urządzenia':s.day<=q.end?'Trwa festyn · większy popyt':'Rozliczenie weekendu')+'</p></div>';}
function damagePanel(){const q=E.damageStatus(s);if(!q)return '';return '<div class="section"><h3>Szkoda na wysepce · '+esc(q.deviceId)+'</h3><p>'+esc(q.repaired?'Pierwsza naprawa zakończona':q.repairDue!==null?'Naprawa do '+date(q.repairDue):'Oczekuje na zlecenie naprawy')+'</p><p>Koszt pierwszej naprawy: '+fmt(q.repairCost)+' · wypłata: '+fmt(q.paid)+'</p><p class="muted">'+esc(q.route==='DECLINE'?'Bez roszczenia':q.stage==='WAIT'?'Roszczenie oczekuje na naprawę i wycenę':q.stage==='APPEAL'?'Odwołanie · decyzja '+date(q.due):q.stage==='DONE'?'Sprawa zakończona':'Dokumentacja szkody')+'</p></div>';}
function cashCasePanel(){const c=E.cashCaseStatus(s);return !c?'':'<div class="section"><h3>Sprawa kasowa</h3><p>'+esc(c.stage==='WAIT'?'Oczekiwanie na wyjaśnienie · '+date(c.due):c.outcome?({ERROR:'Pomyłka w rozliczeniu',THEFT:'Potwierdzona kradzież, sprawca nieustalony',UNKNOWN:'Przyczyna nieustalona',WRITTEN_OFF:'Strata odpisana'}[c.outcome]):'Rozbieżność w kasie')+' · odzyskano '+fmt(c.recovered)+'</p></div>';}
function riskPanel(){const v=E.riskStatus(s);if(!v||!v.accepted||v.stage==='DONE')return '';return '<div class="section"><h3>Otwarta sprawa</h3><p>Telefon po zamknięciu · następny termin '+date(v.due)+'</p>'+(v.liability?'<p class="alert">Kara do zapłaty: '+fmt(v.liability)+'</p>':'')+'</div>'}
function fleetPanel(){const v=E.storyStatus(s);if(!v.stage&&!v.unpaid)return '';return '<div class="section"><h3>Kontrakt flotowy</h3>'+(v.active?'<p>'+num(v.active.litres)+' l ON/d · '+fmt(v.active.price)+'/l · do '+date(v.active.end)+'</p><div class="actions">'+a('Priorytet: flota','fleet_priority',{priority:'FLEET'},v.priority==='FLEET','small')+a('Priorytet: detal','fleet_priority',{priority:'RETAIL'},v.priority==='RETAIL','small')+'</div><p class="muted">Flota i detal korzystają z tych samych zapasów i urządzeń.</p>':'<p class="muted">Brak aktywnej umowy.</p>')+'<p>Należności: '+fmt(v.unpaid)+(v.next?' · najbliższa wpłata '+fmt(v.next.amount)+' '+date(v.next.due):'')+'</p>'+(v.reviewDay&&!v.active&&v.stage!=='DONE'?'<p>Rozmowa: '+date(v.reviewDay)+'</p>':'')+'</div>'}
function capitalPanel(){const q=E.capitalStatus(s);if(!q)return '';const names={INDEPENDENT:'Niezależność',INVESTOR:'Partnerstwo',SELL:'Sprzedaż na koniec roku'},ends={BANKRUPTCY:'Bankructwo',VOLUNTARY_EXIT:'Dobrowolna sprzedaż udziałów',PARTNERSHIP:'Partnerstwo',INDEPENDENT:'Niezależność'};return '<section class="section"><h3>Wielki kapitał</h3><p>'+esc(q.exit?ends[q.exit.outcome]:names[q.route]??'Oferta właścicielska')+'</p><div class="split">'+mini('Udziały właściciela',((q.exit?.ownerShare??q.ownerShare)/100)+'%')+mini('Kapitał inwestora',fmt(q.route==='INVESTOR'?q.capital:0))+mini('Wartość likwidacyjna firmy',fmt(E.liquidation(s)))+mini('Wpływ właściciela ze sprzedaży',fmt(q.exit?.proceeds??0))+'</div><p class="muted">Sprzedaż udziałów nie zasila kasy przedsiębiorstwa. Przy partnerstwie wartość udziałów właściciela to 75% wartości firmy.</p></section>';}
function fifthGate(){const v=E.progressionStatus(s),r=v.fifth;if(!r||v.act<4)return '';const names={days:'180 rozliczonych dni',profit:'Dodatni wynik po podatku za 60 dni',positive:'30 dni z zyskiem',reserve:'Rezerwa na 14 dni i raty',arrears:'Brak zaległości',coverage:'80% obsłużonego popytu',value:'Dodatnia wartość likwidacyjna'};return '<section class="section"><h3>Wielki kapitał · warunki</h3><div class="split">'+mini('Wynik 60 dni',fmt(r.profit))+mini('Rezerwa',fmt(v.cash)+' / '+fmt(r.reserve))+mini('Wartość majątku netto',fmt(r.value))+mini('Realizacja popytu',(r.coverage/100).toFixed(1)+'%')+'</div>'+Object.entries(r.checks).map(([k,b])=>'<p>'+(b?'✓ ':'○ ')+esc(names[k])+'</p>').join('')+'</section>'+capitalPanel();}
function regionGate(){const v=E.progressionStatus(s),r=v.fourth;if(!r||v.act<3)return '';const names={days:'90 rozliczonych dni',profit:'Dodatni wynik 30 dni',positive:'15 dni z zyskiem',active:'24 dni sprzedaży',reserve:'Rezerwa finansowa',arrears:'Brak zaległości',coverage:'80% obsłużonego popytu'};return '<section class="section"><h3>Wojna o region</h3><div class="split">'+mini('Realizacja popytu',(r.coverage/100).toFixed(1)+'%')+mini('Wynik 30 dni',fmt(r.profit))+mini('Udział w monitorowanej sprzedaży',(r.share/100).toFixed(1)+'%')+mini('Dni',v.days+' / '+v.horizon)+'</div><p class="muted">Udział tylko w sprzedaży detalicznej PB95 i ON ORBITY i NAFTOMAXU w modelu, nie cały rynek regionalny.</p>'+Object.entries(r.checks).map(([k,b])=>'<p>'+(b?'✓ ':'○ ')+esc(names[k])+'</p>').join('')+'</section>';}
function progressionPanel(){const v=E.progressionStatus(s),t=v.third;const basic='<p>Wynik ostatnich 14 dni bez jednorazowego przychodu: '+fmt(v.profit)+' · dni z zyskiem '+v.positive+'/7 · dni sprzedaży paliwa '+v.active+'/10</p><p>Rezerwa: '+fmt(v.cash)+' / '+fmt(v.reserve)+' · zaległości: '+fmt(v.arrears)+'</p>';const labels={days:'Minimum 60 rozliczonych dni',profit:'Dodatni wynik ostatnich 14 dni',positive:'Co najmniej 7 dni z zyskiem',active:'Co najmniej 10 dni sprzedaży paliwa',reserve:'Rezerwa na 7 dni i ratę',arrears:'Brak zaległości',coverage:'Realizacja co najmniej 80% popytu',capability:'Potwierdzona zdolność operacyjna'};return '<div class="section"><h3>Rozdział: '+esc(v.label)+'</h3>'+(v.act>=2&&t?'<p>'+esc(v.act>=3?'Utrzymaj rentowność i dostępność paliw.':'Cel: Na własnych kołach. Ocena po minimum 60 dniach. Odmowa zakupu cysterny nie blokuje awansu.')+'</p><div class="split">'+mini('Realizacja popytu',(t.coverage/100).toFixed(1)+'%')+mini('Rozliczone dni',v.days+' / '+v.horizon)+mini('Kursy z rozładunkiem',num(t.trips))+mini('Paliwo z transportu',num(t.delivered)+' l')+'</div><details open><summary>'+ (v.act>=3?'Bieżąca kondycja':'Warunki awansu')+'</summary>'+Object.entries(t.checks).map(([k,ok])=>'<p>'+(ok?'✓ ':'○ ')+esc(labels[k])+'</p>').join('')+basic+'<p>Ścieżki: dodatni wynik oddziału przez min. 7 dni, 3 rozładowane kursy, 2 000 l zrealizowanej floty lub ≥90% realizacji popytu.</p></details>':v.act===2?'<p>Odblokowano rozwój sieci. Dzierżawa nadal wymaga dostępnej oferty i własnych środków.</p>':v.act===0?'<p>Cel: pierwsza sprzedaż i decyzja, minimum 3 dni.</p>':'<p>Cel: Drugi szyld. Ocena po minimum 30 dniach.</p><details open><summary>Warunki awansu</summary><p>Dni: '+v.days+'/30</p>' +basic+'</details>')+'</div>'+regionGate()+fifthGate()}
function daySummary(){
 const risk=E.cashRisk(s),last=s.dailyReports.at(-1),offers=E.listOffers(s),n=E.networkStatus(s);
 const alerts=dayStages.map(([k,l])=>({k,l,why:attention(k)})).filter(x=>x.why);
 const tasks=alerts.length?alerts.map(x=>'<div class="day-check"><span><strong>'+esc(x.l)+'</strong><br><span class="muted">'+esc(x.why)+'</span></span>'+button('Sprawdź','world-stage',{k:x.k},false,'small')+'</div>').join(''):'<p class="muted">Brak dodatkowych ostrzeżeń operacyjnych.</p>';
 const deals=offers.length?offers.map(o=>'<div class="day-check"><span><strong>'+esc(o.label)+'</strong><br><span class="muted">'+fmt(o.price)+' · do '+date(o.expires)+'</span></span></div>').join(''):'<p class="muted">Brak aktywnych ofert.</p>';
 return '<p>Wybierz to, czym chcesz się zająć. Możesz zamknąć dzień bez przeglądania wszystkich działów.</p>'+
 '<div class="split">'+mini('Gotówka',fmt(s.cash))+mini('Dzisiejsze płatności',fmt(risk.totalDue))+'</div>'+
 (risk.shortfallBeforeSales>0?'<p class="alert">Uwaga: przed sprzedażą brakuje '+fmt(risk.shortfallBeforeSales)+' na zobowiązania.</p>':'')+
 diagnosisPanel()+inventoryAlerts()+dailyDigest()+ownerPulse()+recoveryPanel()+delegationOverview()+'<h3>Sprawy do uwagi · '+alerts.length+'</h3>'+tasks+
 '<details'+(offers.length||n.lease.window&&!n.branch?' open':'')+'><summary>Oferty i rozwój · '+(offers.length+(n.lease.window&&!n.branch?1:0))+'</summary>'+deals+
 '<div class="actions">'+button('Giełda i negocjacje','guide-manage',{tab:'market'},false,'small')+button('Konkurencja i dzierżawa','guide-manage',{tab:'network'},false,'small')+'</div>'+
 (n.lease.window&&!n.branch?'<p>Oferta dzierżawy do '+date(n.lease.window.expires)+' · wymagane '+fmt(n.lease.requiredCash)+'</p>':'')+'</details>'+
 '<details><summary>Rozwój, kontrakty i otwarte sprawy</summary>'+progressionPanel()+riskPanel()+cashCasePanel()+damagePanel()+weekendPanel()+fleetPanel()+roadPanel()+tenderPanel()+'</details>';
}


const worldVersion='NR-011A-UX',stageIcons={prices:'pylon',supply:'tank',shop:'shop',staff:'staff',service:'pump',finance:'cash',network:'truck'};
let forcedStage=null,lastImpact=null,previousScreen='';
function art(kind,opts={}){
 const color=opts.warn?'#a43d32':'#476f50',fill=Math.max(0,Math.min(1,opts.fill??.52));
 const base='<rect width="320" height="170" rx="8" fill="#d8cfb9"/><rect y="112" width="320" height="58" fill="#b9ac8e"/><path d="M0 140H320" stroke="#e4d9bf" stroke-width="2" stroke-dasharray="14 8"/>';
 const pump=(x,y,scale=1,light=color)=>'<g transform="translate('+x+' '+y+') scale('+scale+')"><rect x="-4" y="106" width="76" height="8" rx="2" fill="#5b594d"/><rect width="63" height="108" rx="4" fill="#ede3c8" stroke="#45493e" stroke-width="3"/><rect x="4" y="5" width="55" height="15" rx="2" fill="#a5242c"/><rect x="11" y="29" width="41" height="22" rx="2" fill="#303c32"/><text x="31" y="44" text-anchor="middle" fill="#cfe2b2" font-size="12">0.00</text><rect x="12" y="61" width="39" height="33" fill="#d1c7a9"/><path d="M63 27 Q84 28 83 63 Q84 98 68 90 V53" fill="none" stroke="#34352d" stroke-width="5"/><path d="M65 47l8 3v15h-8z" fill="#363831"/><circle cx="31" cy="82" r="6" fill="'+light+'"/></g>';
 let inner='';
 if(kind==='pump'){inner='<rect x="28" y="17" width="264" height="15" rx="3" fill="#a5242c"/><path d="M43 32v104M277 32v104" stroke="#6b6755" stroke-width="5"/>'+E.listDevices(s).filter(d=>d.kind==='DISPENSER').map((d,i,all)=>pump(38+i*(all.length>2?88:115),37,all.length>2?.91:1,d.operational?'#476f50':d.job?'#b47d39':'#a43d32')).join('')+(opts.warn?'<circle cx="270" cy="43" r="15" fill="#a5242c"/><text x="270" y="49" font-size="21" font-weight="bold" text-anchor="middle" fill="white">!</text>':'')}
 else if(kind==='tank'){inner='<rect y="48" width="320" height="122" fill="#9d8b6a"/><path d="M0 51H320" stroke="#62634f" stroke-width="5"/><rect x="40" y="67" width="240" height="82" rx="41" fill="#ccc7b4" stroke="#464d44" stroke-width="4"/><rect x="77" y="85" width="166" height="42" rx="4" fill="#a9aa98" stroke="#565b4e" stroke-width="2"/><rect x="79" y="87" width="'+162*fill+'" height="38" rx="2" fill="'+color+'"/><text x="160" y="112" font-size="19" font-weight="bold" text-anchor="middle" fill="#fffdf3">'+Math.round(fill*100)+'%</text><path d="M86 67V37H64M228 67V23H250" fill="none" stroke="#4b5148" stroke-width="6"/><rect x="52" y="29" width="34" height="8" rx="3" fill="#a5242c"/><rect x="217" y="17" width="34" height="8" fill="#6b7162"/>'}
 else if(kind==='pylon'){inner='<rect x="121" y="9" width="78" height="143" rx="4" fill="#e9dfc6" stroke="#5b594d" stroke-width="3"/><rect x="126" y="14" width="68" height="26" fill="#a5242c"/><text x="160" y="31" font-size="13" text-anchor="middle" font-weight="bold" fill="#fff">ORBITA</text>'+[0,1].map(i=>'<rect x="129" y="'+(48+i*36)+'" width="62" height="30" fill="#303c32"/><text x="160" y="'+(66+i*36)+'" font-size="14" text-anchor="middle" fill="#dbe9ae">'+(s.market[P[i]].price/100).toFixed(2).replace('.',',')+'</text><text x="111" y="'+(65+i*36)+'" font-size="12" text-anchor="end" fill="#343a2f">'+name(P[i])+'</text>').join('')+'<rect x="109" y="150" width="102" height="7" fill="#55584b"/>'}
 else if(kind==='truck'){inner='<rect x="24" y="69" width="213" height="65" rx="31" fill="#d8d8ca" stroke="#4b4d43" stroke-width="3"/><ellipse cx="204" cy="101" rx="26" ry="31" fill="#b9bcae" stroke="#4b4d43" stroke-width="2"/><rect x="227" y="80" width="65" height="55" rx="5" fill="#a5242c" stroke="#4b4d43" stroke-width="3"/><path d="M244 84H272L287 102H244Z" fill="#d9e3dd"/><rect x="33" y="132" width="260" height="9" fill="#4a4b41"/><text x="119" y="105" fill="#a5242c" font-size="18" font-weight="bold" text-anchor="middle">ORBITA</text>'+[59,109,263].map(x=>'<circle cx="'+x+'" cy="140" r="15" fill="#34362e"/><circle cx="'+x+'" cy="140" r="6" fill="#c6c3b0"/>').join('')}
 else if(kind==='shop'){inner='<rect x="42" y="21" width="236" height="127" rx="4" fill="#e7ddc6" stroke="#5a574b" stroke-width="3"/>'+[0,1,2].map(j=>'<rect x="54" y="'+(48+j*34)+'" width="212" height="5" fill="#695d48"/>'+Array.from({length:Math.round(fill*9)},(_,i)=>'<rect x="'+(59+i*22)+'" y="'+(28+j*34)+'" width="15" height="20" rx="2" fill="'+['#a5242c','#d6ae5a','#527761','#e4cba3'][i%4]+'" stroke="#8a765a" stroke-width=".7"/>').join('')).join('')+(s.assets.coffee?'<rect x="240" y="108" width="29" height="32" rx="4" fill="#41463a"/><rect x="246" y="119" width="15" height="11" fill="#e9dfc6"/>':'')}
 else if(kind==='staff'){inner=[0,1,2].map(j=>'<g transform="translate('+(75+j*85)+' 0)"><circle cy="53" r="21" fill="#b88b65" stroke="#695442" stroke-width="2"/><path d="M-23 45Q0 22 23 45V36Q0 17-23 36Z" fill="#a5242c"/><path d="M-29 122V96Q-29 76 0 76Q29 76 29 96V122Z" fill="'+(j===1?'#716b50':'#a5242c')+'" stroke="#554938" stroke-width="2"/><rect x="-8" y="88" width="16" height="10" fill="#eee3c5"/></g>').join('')}
 else{inner='<rect x="58" y="35" width="204" height="104" rx="4" fill="#b8b2a1" stroke="#4d5044" stroke-width="3"/><rect x="77" y="48" width="166" height="32" rx="2" fill="#39483c"/><text x="160" y="70" text-anchor="middle" fill="#cde3ad" font-size="18">'+(s.cash/100).toFixed(0)+' PLN</text>'+Array.from({length:12},(_,i)=>'<rect x="'+(83+i%6*25)+'" y="'+(89+Math.floor(i/6)*19)+'" width="20" height="13" rx="2" fill="#e8e1cf" stroke="#8e8573"/>').join('')+'<rect x="137" y="137" width="45" height="16" fill="#f3edda"/>'}
 return '<svg class="nr-art" viewBox="0 0 320 170" role="img" aria-label="'+esc({pump:'Dystrybutory paliwa',tank:'Przekrój zbiornika paliwa',pylon:'Pylon cenowy ORBITA',truck:'Cysterna paliwowa',shop:'Półki sklepowe',staff:'Zespół stacji',cash:'Kasa i finanse'}[kind]||'Stacja')+'">'+base+inner+'</svg>';
}
function pendingQty(p){return s.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0)}
function stockTarget(p){return Math.max(C.products[P.indexOf(p)].base_demand,s.dailyReports.at(-1)?.sales[p]?.demand||0)}
function attention(k){
 if(done())return '';
 const risk=E.cashRisk(s),devices=E.listDevices(s),infra=E.infraStatus(s);
 if(k==='supply'&&infra?.project==='LPG'&&infra.ready&&infra.stock.quantity+infra.incoming<700)return 'Niski zapas LPG';
 if(k==='service'&&infra?.project&&s.day>=infra.openDay&&!infra.job&&infra.condition<=52)return 'Infrastruktura wymaga serwisu';
 if(k==='prices')return s.day===1?'Ustal strategię cenową na start':E.networkStatus(s).comparison.some(x=>Math.abs(x.difference)>=10)?'Nasze ceny odbiegają od konkurencji o co najmniej 10 gr/l':'';
 if(k==='supply')return P.slice(0,2).some(p=>s.stock[p].quantity+pendingQty(p)<2*stockTarget(p))?'Zapas z dostawami poniżej dwóch dni bazowego / ostatniego popytu':'';
 if(k==='shop')return s.stock[P[2]].quantity+pendingQty(P[2])<2*stockTarget(P[2])?'Niski zapas sklepu':'';
 if(k==='staff')return s.morale<50?'Niskie morale zespołu':'';
 if(k==='service'&&s.fuel_blocked)return 'Blokada fabularna sprzedaży — sprawdź termin lub bieżącą sprawę';
 if(k==='service')return devices.some(d=>!d.job&&(['FAULT','OVERDUE'].includes(d.status)||d.daysRemaining<=2||d.condition<45))?'Urządzenie wymaga uwagi':'';
 if(k==='finance'){const v=E.liquidityOutlook(s);return risk.shortfallBeforeSales>0||risk.reserveWarning||risk.principalDue>0||risk.termDue>0?'Niska gotówka lub rata do zapłaty':v.shortfall>0?'Sprawdź płynność w kolejnych '+v.days+' dniach':'';}
 if(k==='network')return s.network.branch&&s.network.branch.reserve>s.cash?'Rezerwa oddziału przekracza gotówkę':'';
 return '';
}
function reviewed(k){return guideSeen.has(dayId(k))}
function required(k){return !reviewed(k)&&(forcedStage===k||!!attention(k))}
let focusedDevice=null;
function infrastructureBoard(){
 const devices=E.listDevices(s);
 const cards=devices.map(d=>{
  const tank=d.kind==='TANK',qty=tank?s.stock[d.product].quantity:null,cap=tank?E.capacity(s,d.product):null,pct=tank?Math.round(qty*100/cap):null;
  const level=tank?Math.max(0,Math.min(100,pct)):d.condition,warning=!d.operational||d.daysRemaining<=2||d.condition<45,light=!d.operational?'#a43d32':warning?'#b47d39':'#476f50';
  const picture=tank?'<svg viewBox="0 0 160 76" aria-hidden="true"><rect x="12" y="23" width="136" height="43" rx="21" fill="#cbc5b2" stroke="#514f43" stroke-width="2"/><rect x="31" y="34" width="98" height="21" rx="3" fill="#e7dfca"/><rect x="31" y="34" width="'+(98*level/100)+'" height="21" rx="3" fill="'+light+'"/><path d="M47 23V10H30M114 23V10H130" fill="none" stroke="#514f43" stroke-width="5"/><text x="80" y="49" text-anchor="middle" fill="#242824" font-size="12" font-weight="bold">'+pct+'%</text></svg>':'<svg viewBox="0 0 160 76" aria-hidden="true"><rect x="49" y="7" width="56" height="60" rx="4" fill="#e5dbc0" stroke="#514f43" stroke-width="2"/><rect x="53" y="11" width="48" height="9" fill="#a5242c"/><rect x="59" y="26" width="35" height="13" rx="2" fill="#303c32"/><text x="77" y="36" text-anchor="middle" font-size="9" fill="#cfe2b2">0.00</text><path d="M105 23Q128 23 126 43Q125 58 110 53V38" fill="none" stroke="#45493e" stroke-width="4"/><circle cx="77" cy="52" r="6" fill="'+light+'"/><rect x="42" y="67" width="70" height="5" rx="2" fill="#676456"/></svg>';
  return '<button class="infra-device '+(warning?'infra-warning':'')+'" data-action="device-focus" data-args="'+attr(JSON.stringify({id:d.id}))+'">'+picture+'<strong>'+esc(d.label)+'</strong><span class="infra-status"><i style="background:'+light+'"></i>'+esc(statuses[d.status]||d.status)+'</span><small>'+esc(tank?num(qty)+' / '+num(cap)+' l':'Stan '+d.condition+'% · '+num(d.capacity)+' l/d')+'</small><small>'+esc(d.job?'Serwis do '+date(d.job.dueDay):'Badanie '+(d.daysRemaining<0?'po terminie ('+Math.abs(d.daysRemaining)+' dni)': 'za '+d.daysRemaining+' dni'))+'</small></button>';
 }).join('');
 const incoming=s.pendingOrders.filter(o=>P.slice(0,2).includes(o.productId)).slice().sort((a,b)=>a.dueDay-b.dueDay);
 return '<section class="infra-board" aria-label="Infrastruktura techniczna"><div class="row spread"><h3>Infrastruktura techniczna</h3>'+button('Warsztat Majstra','guide-manage',{tab:'service'},false,'small')+'</div><p class="muted">Wybierz urządzenie, aby sprawdzić badania, serwis i zlecenia.</p><div class="infra-device-grid">'+cards+'</div><div class="infra-deliveries"><strong>Dostawy paliwa</strong>'+(incoming.length?incoming.map(o=>'<p>'+esc(name(o.productId))+' · '+num(o.quantity)+' l · '+date(o.dueDay)+'</p>').join(''):'<p class="muted">Brak zamówień w drodze.</p>')+button('Zaplanuj dostawę','world-stage',{k:'supply'},done(),'small')+'</div></section>';
}
function focusedService(){
 const d=E.listDevices(s).find(x=>x.id===focusedDevice);if(!d)return '';
 return '<div class="section"><div class="row spread"><strong>Karta urządzenia: '+esc(d.label)+'</strong>'+button('Wszystkie urządzenia','device-clear',{},false,'small')+'</div><p>'+esc(statuses[d.status]||d.status)+' · stan '+d.condition+'% · badanie '+date(d.dueDay)+'</p>'+(d.kind==='TANK'?'<p>Zapas: '+num(s.stock[d.product].quantity)+' / '+num(E.capacity(s,d.product))+' l</p>':'<p>Przepustowość nominalna: '+num(d.capacity)+' l/d</p>')+repairChoices(d)+'<details><summary>Historia ('+d.history.length+')</summary>'+d.history.map(f=>'<p class="compact">Dzień '+f.day+': '+esc(f.type)+'</p>').join('')+'</details></div>';
}
function stationLifeModel(){
 const devices=E.listDevices(s).filter(d=>d.kind==='DISPENSER'),last=s.dailyReports.at(-1),tech=E.technicalStatus(s);
 const sold=last?P.slice(0,2).reduce((n,p)=>n+last.sales[p].sold,0):0;
 const available=!done()&&!s.fuel_blocked&&devices.some(d=>d.operational)&&P.slice(0,2).some(p=>s.stock[p].quantity>0&&!tech.blockedProducts.includes(p));
 const incoming=s.pendingOrders.filter(o=>P.slice(0,2).includes(o.productId)).slice().sort((a,b)=>a.dueDay-b.dueDay);
 return {sold,reportDay:last?.day??null,available,traffic:available&&sold>0?Math.min(4,Math.max(1,Math.ceil(sold/500))):0,devices:devices.map(d=>({id:d.id,operational:d.operational,status:d.status})),incoming:incoming.map(o=>({product:o.productId,quantity:o.quantity,dueDay:o.dueDay})),terminal:done()};
}
// Deferred visual feature: NR-016E remains outside the default game until engine acceptance.
const STATION_LIFE_ENABLED=false;
function stationLife(){
 const m=stationLifeModel(),cars=m.traffic?Array.from({length:m.traffic},(_,i)=>'<g class="life-car" style="--delay:'+(-i*3)+'s;--duration:'+(12+i*2)+'s" transform="translate('+(-34+i*66)+' 91)"><rect x="0" y="0" width="38" height="15" rx="4" fill="'+['#a8b2a1','#b08b65','#9f5552','#697982'][i]+'" stroke="#42473e"/><path d="M7 1L12 -7H27L33 1Z" fill="#6c7d7a" stroke="#42473e"/><circle cx="8" cy="15" r="4" fill="#30352e"/><circle cx="30" cy="15" r="4" fill="#30352e"/></g>').join(''):'';
 const pumps=m.devices.map((d,i)=>'<g transform="translate('+(24+i*300/Math.max(1,m.devices.length))+' 37)"><rect width="25" height="42" rx="3" fill="#e1d6b9" stroke="#4b4d43"/><rect x="3" y="3" width="19" height="8" fill="#a5242c"/><rect x="5" y="15" width="15" height="10" fill="#38483b"/><circle class="'+(!d.operational?'life-fault':'')+'" cx="12" cy="33" r="4" fill="'+(d.operational?'#4c8b59':'#a43d32')+'"/><text x="12" y="53" font-size="8" text-anchor="middle" fill="#3c4239">'+esc(d.id)+'</text></g>').join('');
 const truck=!m.terminal&&m.incoming.length?'<g class="life-truck" transform="translate(246 14)"><rect x="0" y="0" width="55" height="20" rx="10" fill="#c6c6b8" stroke="#44483c"/><rect x="49" y="3" width="22" height="17" rx="3" fill="#a5242c" stroke="#44483c"/><rect x="57" y="6" width="8" height="6" fill="#c9dbd5"/><circle cx="12" cy="20" r="5" fill="#353a31"/><circle cx="59" cy="20" r="5" fill="#353a31"/></g>':'';
 return '<section class="station-life" aria-label="Schemat ruchu i dostępności stacji"><div class="row spread"><strong>Plac ORBITY · ruch i dostawy</strong><small>Podgląd symboliczny</small></div><svg viewBox="0 0 360 122" class="life-map" role="img" aria-label="Schemat placu, dystrybutorów i ruchu"><rect width="360" height="122" fill="#d0c8b3"/><rect x="8" y="20" width="344" height="70" rx="4" fill="#e7dfca" stroke="#9e9277"/><path d="M10 19H350" stroke="#a5242c" stroke-width="8"/><rect y="90" width="360" height="32" fill="#96988b"/><path d="M0 112H360" stroke="#eee5cd" stroke-width="1.5" stroke-dasharray="14 12"/>'+pumps+truck+cars+'</svg><div class="life-summary"><span>'+esc(m.reportDay===null?'Sprzedaż jeszcze nierozliczona':'Dzień '+m.reportDay+': '+num(m.sold)+' l sprzedane')+'</span><span>'+esc(m.terminal?'Kampania zakończona':m.available?'Sprzedaż paliw dostępna':'Sprzedaż paliw niedostępna')+'</span><span>'+esc(m.incoming.length?m.incoming.length+' dostaw w drodze · najbliższa '+date(m.incoming[0].dueDay):'Brak dostaw w drodze')+'</span></div><small>Ruch samochodów przedstawia ostatni rozliczony dzień; nie nalicza sprzedaży ani czasu.</small></section>';
}
function stationOverview(){
 const tech=E.technicalStatus(s),devices=E.listDevices(s),operating=devices.filter(d=>d.operational).length,risk=E.cashRisk(s);
 const tile=(title,value,sub,k,warn=false,extra='')=>'<button class="station-metric '+(warn?'station-warning':'')+'" data-action="world-stage" data-args="'+attr(JSON.stringify({k}))+'"><span class="station-metric-label">'+esc(title)+'</span><strong>'+esc(value)+'</strong><small>'+esc(sub)+'</small>'+extra+'</button>';
 const fuels=P.slice(0,2).map(p=>{const qty=s.stock[p].quantity,cap=E.capacity(s,p),pct=Math.round(100*qty/cap),incoming=pendingQty(p),target=stockTarget(p),warn=qty<target,blocked=tech.blockedProducts.includes(p)||s.fuel_blocked;return tile(name(p)+' · '+fmt(s.market[p].price)+'/l',num(qty)+' l',blocked?'Sprzedaż ograniczona':num(incoming)+' l w drodze · '+pct+'%', 'supply',warn||blocked,'<span class="station-meter" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></span>');}).join('');
 const incoming=s.pendingOrders.filter(o=>P.slice(0,2).includes(o.productId)).sort((a,b)=>a.dueDay-b.dueDay)[0],last=s.dailyReports.at(-1),lo=E.customerLoyalty(s);
 return '<section class="station-overview" aria-label="Stan operacyjny ORBITY"><div class="station-overview-heading"><strong>Stan operacyjny · ORBITA 1</strong><span>Przed rozpoczęciem sprzedaży</span></div><div class="station-metrics">'+fuels+tile('Urządzenia',operating+' / '+devices.length,'Sprawne · '+(devices.length-operating)+' niedostępnych','service',operating<devices.length)+tile('Dostawy',incoming?date(incoming.dueDay):'Brak',incoming?name(incoming.productId)+' · '+num(incoming.quantity)+' l':'Brak dostaw paliwa w drodze','supply',!incoming&&P.slice(0,2).some(p=>s.stock[p].quantity<stockTarget(p)))+tile('Zobowiązania',fmt(risk.totalDue),'Gotówka: '+fmt(s.cash),'finance',risk.shortfallBeforeSales>0)+tile('Klienci',lo.enabled?lo.score+'/100':'Reputacja '+s.reputation+'/100',last?'Wczoraj: '+num(last.sales[P[0]].sold+last.sales[P[1]].sold)+' l':'Brak raportu sprzedaży','prices',lo.enabled&&lo.score<35)+'</div></section>';
}
function worldBoard(q){
 const tech=E.technicalStatus(s),devices=E.listDevices(s),offers=E.listOffers(s),risk=E.cashRisk(s);
 const tasks=q.filter(x=>x.kind!=='summary'&&x.kind!=='report').length;
 const detail={prices:'PB95 '+fmt(s.market[P[0]].price)+' · ON '+fmt(s.market[P[1]].price),supply:'PB95 '+num(s.stock[P[0]].quantity)+' l · ON '+num(s.stock[P[1]].quantity)+' l',shop:num(s.stock[P[2]].quantity)+' szt. '+(s.assets.coffee?'· kawa ✓':''),staff:s.staff+' osób · morale '+s.morale,service:devices.filter(d=>d.operational).length+'/'+devices.length+' sprawnych',finance:fmt(risk.totalDue)+' do zapłaty',network:E.networkStatus(s).stations+' stacji · '+offers.length+' ofert'};
 const tile=(k,l)=>'<button class="world-tile '+(required(k)?'warn':'')+'" data-action="world-stage" data-args="'+attr(JSON.stringify({k}))+'">'+art(stageIcons[k],{warn:required(k),fill:k==='supply'?s.stock[P[0]].quantity/E.capacity(s,P[0]):k==='shop'?s.stock[P[2]].quantity/E.capacity(s,P[2]):.52})+'<strong>'+esc(l)+(required(k)?' !':'')+'</strong><small>'+esc(detail[k])+'</small></button>';
 const hot=(k,l,x,y)=>'<button class="world-hot '+(required(k)?'alerting':'good')+'" style="left:'+x+'%;top:'+y+'%" data-action="world-stage" data-args="'+attr(JSON.stringify({k}))+'">'+esc(l)+(required(k)?' !':'')+'</button>';
 const updates=s.opportunities.upgrades.filter(u=>u.installed).length+(s.assets.coffee?1:0);
 const locations=[{label:'Plac',kind:'pump',tab:'station',text:detail.prices,warn:required('prices')||required('supply')||required('service')},{label:'Sklep',kind:'shop',tab:'shop',text:detail.shop,warn:required('shop')||required('staff')},{label:'Biuro',kind:'cash',tab:'finance',text:detail.finance,warn:required('finance')},{label:'Telefon',kind:'truck',tab:'market',text:offers.length+' ofert',warn:false},{label:'Miasto',kind:'pylon',tab:'city',text:detail.network,warn:required('network')}];
 const nav=locations.map(l=>'<button class="world-tile '+(l.warn?'warn':'')+'" data-action="guide-manage" data-args="'+attr(JSON.stringify({tab:l.tab}))+'">'+art(l.kind,{warn:l.warn,fill:l.tab==='shop'?s.stock[P[2]].quantity/E.capacity(s,P[2]):.52})+'<strong>'+esc(l.label)+(l.warn?' !':'')+'</strong><small>'+esc(l.text)+'</small></button>').join('');

 const src=sceneSource('station'),isForecourt=src===asset('background/station_001_exterior_1998_blankboard.webp')||src===asset('scenes/ast_026_orbita_forecourt_1998.webp')&&!!src;
 return '<div class="world-board"><div class="world-scene"><img src="'+attr(src)+'" alt="'+(isForecourt?'Stacja ORBITA':'Biuro ORBITY')+'"><span class="world-label">'+(s.fuel_blocked||tech.blockedProducts.length?'OGRANICZENIA SPRZEDAŻY':'STACJA OTWARTA')+' · '+tasks+' spraw</span>'+(isForecourt?hot('prices','Ceny',17,39)+hot('service','Dystrybutory',48,58)+hot('shop','Sklep',80,35)+hot('supply','Zbiorniki',76,80):'')+'</div>'+stationOverview()+(STATION_LIFE_ENABLED?stationLife():'')+infrastructureBoard()+'<div class="world-grid">'+nav+'</div><div class="actions">'+button('Wiadomości NTV','guide-manage',{tab:'ntv'},false,'small')+'</div><div class="world-goal"><div class="row spread"><strong>Rozwój ORBITY</strong><span>'+updates+' modernizacje · '+E.networkStatus(s).stations+' stacji</span></div><span class="muted">Możliwości inwestycji znajdziesz w Telefonie i Mieście.</span></div></div>';
}
function impact(before,after,action){
 const rows=[],put=(label,d,format=x=>String(x),invert=false)=>{if(d)rows.push({label,text:(d>0?'+':'−')+format(Math.abs(d)),positive:invert?d<0:d>0})};
 put('Gotówka',after.cash-before.cash,fmt);put('Reputacja',after.reputation-before.reputation);put('Morale',after.morale-before.morale);put('Stan techniczny',after.condition-before.condition);put('Pracownicy',after.staff-before.staff);put('Dług',creditDebt(after)-creditDebt(before),fmt,true);
 for(const p of P){const d=after.market[p].price-before.market[p].price;if(d)rows.push({label:name(p)+' / '+unit(p),text:(d>0?'+':'−')+fmt(Math.abs(d)),positive:null})}
 for(const o of after.pendingOrders.filter(o=>!before.pendingOrders.some(x=>x.id===o.id)))rows.push({label:'Dostawa '+name(o.productId),text:'+'+num(o.quantity)+' '+unit(o.productId)+' · '+date(o.dueDay),positive:true});
 for(const d of after.technical.devices){const old=before.technical.devices.find(x=>x.id===d.id);if(d.job&&!old?.job)rows.push({label:'Wyłączenie '+d.id,text:'do '+date(d.job.dueDay),positive:false})} const f=after.facts.slice(before.facts.length).find(x=>x.type==='offer_negotiated'||x.type==='offer_withdrawn');if(f)rows.push({label:'Negocjacje',text:f.type==='offer_withdrawn'?'Sprzedawca wycofał ofertę':(f.detail.bargain?.outcome==='COUNTER'?'Ostatnia kontroferta · rabat ':'Rabat ')+fmt(f.detail.amount),positive:f.type!=='offer_withdrawn'});
 return {title:action.type==='resolve'?'Skutek decyzji':action.type==='close'?'Dzień rozliczony':'Operacja wykonana',rows};
}
function impactHtml(){return lastImpact&&lastImpact.rows.length?'<div class="world-result"><strong>'+esc(lastImpact.title)+'</strong><div class="row">'+lastImpact.rows.map(x=>'<span class="chip '+(x.positive===null?'':x.positive?'positive':'negative')+'">'+esc(x.label)+' '+esc(x.text)+'</span>').join('')+'</div></div>':''}
function worldNews(st){const a=st.interviews.filter(x=>x.day===s.day).slice(-2);return a.length?'<div class="world-news"><strong>Co słychać na stacji</strong>'+a.map(x=>'<p><b>'+esc(x.name.split(' ')[0])+':</b> „'+esc(x.text)+'”</p>').join('')+'</div>':''}
const artByEvent={EVT_001:'pump',EVT_002:'pump',EVT_003:'cash',EVT_004:'pylon',EVT_011:'truck',EVT_013:'truck',EVT_014:'pylon',EVT_015:'tank',EVT_021:'staff',EVT_022:'staff',EVT_024:'staff',EVT_025:'staff',EVT_031:'cash',EVT_032:'cash',EVT_033:'cash',EVT_035:'shop',EVT_042:'cash',EVT_050:'cash',EVT_051:'shop',EVT_054:'shop',EVT_061:'truck',EVT_062:'truck',EVT_063:'shop',EVT_064:'pump',EVT_065:'shop',EVT_066:'truck',EVT_067:'pylon',EVT_068:'pylon',EVT_069:'staff',EVT_070:'cash',EVT_071:'pylon',EVT_072:'pump'};
function suggestedOrder(p){const i=P.indexOf(p),step=C.products[i].order_step,price=s.market[p].unitCost,capacity=E.freeCapacity(s,p),cash=Math.max(0,s.cash-E.cashRisk(s).totalDue),wanted=Math.max(0,2*stockTarget(p)-s.stock[p].quantity-pendingQty(p));return Math.min(Math.floor(capacity/step)*step,Math.floor(cash/price/step)*step,Math.ceil(wanted/step)*step)}
function inventoryAlertModel(p){
 const qty=s.stock[p].quantity,target=stockTarget(p),incoming=pendingQty(p),orders=s.pendingOrders.filter(o=>o.productId===p).sort((a,b)=>a.dueDay-b.dueDay),next=orders[0]??null;
 const critical=qty<target,low=qty+incoming<2*target;
 const q=done()||s.day>=E.progressionStatus(s).horizon?0:suggestedOrder(p),cost=q*s.market[p].unitCost;
 return {p,qty,target,incoming,next,critical,low,q,cost,days:qty/target,blocked:p!==P[2]&&(s.fuel_blocked||E.technicalStatus(s).blockedProducts.includes(p))};
}
// NR-019C.1: one quoted restock, using the existing order operation for each product.
function restockPlan(products=P){
 if(done()||s.day>=E.progressionStatus(s).horizon)return {items:[],total:0,reserve:0};
 const reserve=E.cashRisk(s).totalDue;let budget=Math.max(0,s.cash-reserve);
 const candidates=P.filter(p=>products.includes(p)).map(inventoryAlertModel)
  .filter(x=>x.critical||x.low).sort((a,b)=>a.days-b.days||P.indexOf(a.p)-P.indexOf(b.p));
 const items=[];
 for(const x of candidates){
  const step=C.products[P.indexOf(x.p)].order_step,price=s.market[x.p].unitCost;
  const quantity=Math.min(x.q,Math.floor(budget/price/step)*step);
  if(quantity>0){const cost=quantity*price;items.push({productId:x.p,quantity,cost});budget-=cost;}
 }
 return {items,total:items.reduce((n,x)=>n+x.cost,0),reserve};
}
function restockBatch(action){
 if(action.expectedDay!==s.day||action.expectedActionSeq!==s.actionSeq)throw Error('Nieaktualne zamówienie. Sprawdź nowy plan.');
 const plan=restockPlan();
 if(!plan.items.length||JSON.stringify(action.items)!==JSON.stringify(plan.items))throw Error('Plan zakupów zmienił się. Sprawdź nowe ilości i ceny.');
 let next=s;
 for(const x of plan.items){
  if(next.cash-x.cost<E.cashRisk(next).totalDue)throw Error('Zakup naruszyłby rezerwę na płatności.');
  const after=E.apply(next,{type:'order',productId:x.productId,quantity:x.quantity,expectedDay:next.day,expectedActionSeq:next.actionSeq});
  if(next.cash-after.cash!==x.cost)throw Error('Zmiana ceny zamówienia.');
  next=after;
 }
 return next;
}
function restockPanel(){
 const plan=restockPlan();if(!plan.items.length)return '';
 return '<div class="section"><h3>Uzupełnij zapasy jednym zamówieniem</h3>'+plan.items.map(x=>'<p>'+esc(name(x.productId)+' · '+num(x.quantity)+' '+unit(x.productId)+' · '+fmt(x.cost))+'</p>').join('')+
 '<p>Razem: <strong>'+fmt(plan.total)+'</strong> · Gotówka po zakupie: '+fmt(s.cash-plan.total)+'</p><p class="muted">Rezerwa na znane dzisiejsze płatności: '+fmt(plan.reserve)+'. Pierwszeństwo mają najniższe zapasy w dniach popytu. Dostawy nie usuwają blokad technicznych i nie dotrą przed dzisiejszą sprzedażą.</p>'+
 a('Zatwierdź wszystkie · '+fmt(plan.total),'restock_batch',{items:plan.items},false,'primary')+'</div>';
}
// NR-019C.2: distinguish the actual sale gate from inventory and partial capacity.
function salesDiagnosis(){
 const t=E.technicalStatus(s),devices=E.listDevices(s),pumps=devices.filter(d=>d.kind==='DISPENSER'),offline=pumps.filter(d=>!d.operational);
 const scenario=s.fuel_blocked?{job:s.repairQueue.find(r=>r.unblock)??null,callback:s.eventQueue.filter(e=>e.id==='EVT_002').sort((a,b)=>a.dueDay-b.dueDay)[0]??null,active:['EVT_001','EVT_002'].includes(s.pendingEvent)?s.pendingEvent:null}:null;
 const rows=P.slice(0,2).map(p=>{
  const tank=devices.find(d=>d.kind==='TANK'&&d.product===p),causes=[];
  if(scenario)causes.push('SCENARIO');
  if(tank&&!tank.operational)causes.push('TANK');
  if(pumps.length&&!pumps.some(d=>d.operational))causes.push('PUMPS');
  if(!s.stock[p].quantity)causes.push('STOCK');
  return {p,tank,causes,blocked:t.blockedProducts.includes(p),qty:s.stock[p].quantity};
 });
 const available=pumps.filter(d=>d.operational).reduce((n,d)=>n+d.capacity,0);
 const nominal=pumps.reduce((n,d)=>n+d.capacity,0);
 return {scenario,rows,devices,pumps,offline,available,nominal,capacity:t.fuelCapacity,auto:t.auto,reserve:t.reserve};
}
function diagnosisDevice(d){
 const overdue=d.daysRemaining<0,reason=d.job?'Serwis w toku':d.status==='FAULT'?'Awaria':overdue?'Badanie po terminie':'Urządzenie niedostępne';
 let hint='';
 if(d.job){
  hint='Planowany koniec zlecenia: '+date(d.job.dueDay)+'.'+(d.job.kind==='repair'&&d.dueDay<d.job.dueDay?' Po naprawie konieczne będzie również badanie.':'');
 }else if(d.status==='FAULT'){
  const offers=d.repairOffers.filter(o=>o.available||o.reason==='Brak gotówki').sort((a,b)=>a.cost-b.cost||a.dueDay-b.dueDay);
  const cheapest=offers.find(o=>o.available)||offers[0];
  hint=cheapest?'Naprawa od '+fmt(cheapest.cost)+' · '+cheapest.name+' · planowany koniec '+date(cheapest.dueDay)+'.'+(!cheapest.available?' Brak gotówki.':'')+(d.dueDay<cheapest.dueDay?' Następnie wymagane badanie.':''):'Brak dostępnej wyceny naprawy.';
 }else if(overdue){
  const q=d.actions.find(x=>x.kind==='inspection');
  hint=q?'Badanie: '+fmt(q.cost)+'.'+(!q.available?' '+q.reason+'.':''):'Sprawdź wymagane badanie.';
 }
 return '<div class="day-check"><span><strong>'+esc(d.label+' · '+reason)+'</strong><p>'+esc(hint)+'</p></span>'+button('Otwórz kartę','device-focus',{id:d.id},false,'small')+'</div>';
}
function diagnosisPanel(){
 if(done())return '';
 const m=salesDiagnosis(),affected=m.devices.filter(d=>!d.operational);
 const shortage=m.rows.some(x=>x.causes.includes('STOCK')),blocked=m.rows.some(x=>x.blocked);
 if(!blocked&&!shortage&&!affected.length)return '';
 let html='<section class="section" aria-label="Diagnoza sprzedaży"><h3>Dlaczego sprzedaż jest ograniczona?</h3>';
 for(const r of m.rows){
  const names={SCENARIO:'blokada zdarzenia fabularnego',TANK:'zbiornik niedostępny',PUMPS:'brak sprawnych dystrybutorów',STOCK:'brak paliwa'};
  html+='<p><strong>'+esc(name(r.p)+': '+(r.blocked?'sprzedaż zablokowana':r.qty===0?'brak zapasu':'sprzedaż możliwa'))+'</strong>'+esc(r.causes.length?' · '+r.causes.map(c=>names[c]).join('; '):'')+'</p>';
 }
 if(m.scenario){
  const x=m.scenario;
  let msg=x.job?'Naprawa blokady zlecona. Planowane zdjęcie blokady '+date(x.job.dueDay)+'.':
   x.active?'Rozstrzygnij aktywną sprawę: '+(x.active==='EVT_002'?'Janusz oddzwania.':'Wczoraj działało.'):
   x.callback?'Oczekiwanie na wycenę: najwcześniej '+date(x.callback.dueDay)+'.':'Brak terminu w kolejce. Sprawdź bieżące sprawy.';
  if(x.active==='EVT_002'){
   const ev=E.currentEvent(s),opt=ev?.options.find(o=>o.option==='A');
   if(opt?.available){
    const preview=E.apply(s,{type:'resolve',option:opt.option,eventId:ev.id});
    const job=preview.repairQueue.find(r=>r.unblock);
    if(job)msg+=' Fachowa naprawa: '+fmt(s.cash-preview.cash)+' · planowane zdjęcie blokady '+date(job.dueDay)+'.';
   }else if(opt)msg+=' Fachowa naprawa niedostępna: '+opt.reason+'.';
  }
  html+='<div class="section"><strong>Blokada fabularna obu paliw</strong><p>'+esc(msg)+' Naprawa urządzenia w warsztacie nie usuwa tej blokady.</p>'+(x.active?button('Wróć do bieżącej decyzji','guide-open',{},false,'small'):'')+'</div>';
 }
 if(m.offline.length)html+='<p>Nominalna przepustowość sprawnych dystrybutorów: '+num(m.available)+' / '+num(m.nominal)+' l/d. Bieżąca łączna przepustowość silnika: '+num(m.capacity)+' l/d.</p>';
 html+=affected.map(diagnosisDevice).join('');
 if(shortage)html+='<p>Brak zapasu wymaga dostawy. Zamówienie nie odblokuje niesprawnego urządzenia.</p>'+button('Sprawdź zapasy','world-stage',{k:'supply'},false,'small');
 html+='<p class="muted">Automatyczny serwis: '+(m.auto?'włączony · rezerwa '+fmt(m.reserve):'wyłączony')+'. Terminy są planowane; inne blokady, braki i awarie mogą nadal ograniczać sprzedaż.</p>'+button('Ustawienia serwisu','guide-manage',{tab:'service'},false,'small')+'</section>';
 return html;
}
function inventoryAlerts(products=P){
 if(done())return '';
 const list=products.map(inventoryAlertModel).filter(x=>x.critical||x.low||x.blocked);
 if(!list.length)return '<p class="muted">Zapasy: bez pilnych braków w sprawdzanym zakresie.</p>';
 return '<section class="section" aria-label="Alerty zapasów"><h3>Zapasy — działaj przed sprzedażą</h3>'+(products===P?restockPanel():'')+list.map(x=>{
 const title=x.blocked?'Sprzedaż ograniczona: '+name(x.p):x.qty===0?'BRAK: '+name(x.p):x.critical?'PILNE: kończy się '+name(x.p):'Uzupełnij '+name(x.p);
 const pending=x.next?' · w drodze '+num(x.incoming)+' '+unit(x.p)+'; najbliższa dostawa '+date(x.next.dueDay):' · brak dostaw w drodze';
 const detail='Zapas '+num(x.qty)+' '+unit(x.p)+' (~'+x.days.toFixed(1)+' dnia popytu)'+pending+'.';
 const warning=x.critical?' Dzisiejsza sprzedaż może być ograniczona. Nowe zamówienie nie dotrze przed dzisiejszą sprzedażą.':'';
 const reason=x.q?'':s.day>=E.progressionStatus(s).horizon?'Koniec kampanii — nie rekomenduję kolejnego zakupu.':x.low?'Brak bezpiecznej ilości do zamówienia: sprawdź gotówkę, pojemność i minimalną partię.':'Zapas wraz z dostawami pokrywa modelowy cel; nie zamawiaj drugi raz bez sprawdzenia.';
 return '<div class="section"><strong class="'+(x.critical||x.blocked?'alert':'')+'">'+esc(title)+'</strong><p>'+esc(detail+warning)+'</p>'+(x.blocked?'<p class="alert">'+(s.fuel_blocked?'Aktywna blokada scenariuszowa sprzedaży. Sprawdź bieżącą sprawę lub zlecenie usuwające blokadę. ':'Urządzenia ograniczają sprzedaż. ' )+'Dostawa nie usuwa blokady.</p>'+button('Sprawdź serwis','world-stage',{k:'service'},false,'small'):'')+
 (x.q?a('Zamów '+num(x.q)+' '+unit(x.p)+' · '+fmt(x.cost),'order',{productId:x.p,quantity:x.q},false,'primary')+'<p class="muted">Płatność teraz. Gotówka po zakupie: '+fmt(s.cash-x.cost)+'. Dostawa standardowo następnego dnia, możliwe opóźnienie.</p>':'<p class="muted">'+esc(reason)+'</p>')+
 button('Szczegóły '+name(x.p),'world-stage',{k:x.p===P[2]?'shop':'supply'},false,'small')+'</div>';
 }).join('')+'<p class="muted">Pokrycie orientacyjne: większy z popytu bazowego i wczorajszego. Sugestia uwzględnia zamówienia w drodze, pojemność, partię i dzisiejsze płatności; nie gwarantuje przyszłej sprzedaży.</p></section>';
}
function marginCoach(){
 if(done())return '';
 const fixed=E.cashRisk(s).operatingDue,base=P.reduce((n,p,i)=>n+C.products[i].base_demand*(s.market[p].price-s.market[p].unitCost),0);
 const max=P.reduce((n,p,i)=>n+C.products[i].base_demand*(Math.max(1,s.market[p].unitCost+C.products[i].margin_choices.at(-1)+s.market[p].adjust)-s.market[p].unitCost),0);
 return '<div class="section"><h3>Czy ceny pokrywają koszty?</h3><div class="split">'+mini('Dzienne koszty firmy i odsetki',fmt(fixed))+mini('Marża ORBITY 1 przy popycie bazowym',fmt(base))+mini('Różnica przed dodatkowymi kosztami',fmt(base-fixed))+mini('Marża przy najwyższych ustawieniach',fmt(max))+'</div><p class="'+(base-fixed<10000?'alert':'muted')+'">'+(base-fixed<10000?'Mały bufor na awarie i inne wydatki. Rozważ wyższą marżę, ale obserwuj ceny rywala i utracony popyt.':'Masz modelowy bufor. Sprawdzaj rzeczywistą sprzedaż i koszty.')+'</p><p class="muted">Ilustracja przy pełnym popycie bazowym i bieżącej cenie hurtowej, nie prognoza wyniku. Nie obejmuje zmian popytu, kosztu historycznego zapasu, podatku, napraw, rat kapitałowych ani wpływów z innych punktów i kontraktów.</p></div>';
}
function ownerPulse(){
 if(done())return '';
 const rows=s.dailyReports.slice(-7),sum=f=>rows.reduce((n,r)=>n+f(r),0),net=sum(r=>r.profit-r.taxProxy),last=rows.at(-1),v=E.progressionStatus(s);
 const paid=s.dailyReports.reduce((n,r)=>n+r.principalPaid,0);
 const details=v.act===1?'<h3>Droga do drugiej stacji</h3><p>Cel: osiągnij warunki rozdziału „Drugi szyld”.</p>'+[['Rozliczone dni',v.days+'/30',v.checks.days],['Wynik operacyjny 14 dni',fmt(v.profit),v.checks.profit],['Dni z zyskiem',v.positive+'/7',v.checks.positive],['Dni sprzedaży paliwa',v.active+'/10',v.checks.active],['Wymagana rezerwa',fmt(v.cash)+' / '+fmt(v.reserve),v.checks.reserve],['Zaległości',fmt(v.arrears),v.checks.arrears]].map(([label,value,ok])=>'<p>'+(ok?'✓ ':'○ ')+esc(label+': '+value)+'</p>').join(''):v.act===0?'<p>Najbliższy cel: rozlicz trzy dni, wykonaj decyzję i rozpocznij sprzedaż.</p>':'<p>Rozdział: '+esc(v.label)+'. Następny cel oraz wymagania znajdziesz w sekcji rozwoju poniżej.</p>';
 return '<section class="section" aria-label="Kondycja firmy"><h3>Twoja firma — czy idziesz do przodu?</h3><div class="split">'+mini('Wynik po podatku · '+rows.length+' dni',rows.length?fmt(net):'Brak rozliczeń')+mini('Średnio na dzień',rows.length?fmt(Math.round(net/rows.length)):'—')+mini('Spłacony kapitał od początku',fmt(paid))+mini('Dług obrotowy',fmt(s.debt))+'</div>'+(last?'<p class="'+(net<0?'alert':'muted')+'">'+(net<0?'Ostatnie dni przynoszą stratę. Sprawdź marże, brakujące paliwo i koszty serwisu.':'Wynik i saldo gotówki to różne rzeczy. Raty kapitału zmniejszają gotówkę i dług, ale nie są kosztem wyniku.')+'</p>':'')+button('Sprawdź ceny i marże','world-stage',{k:'prices'},false,'small')+button('Sprawdź finanse','world-stage',{k:'finance'},false,'small')+details+'</section>';
}
function quickRestock(p){const q=suggestedOrder(p);return q>0?'<div class="quick-orders">'+a('Uzupełnij '+num(q)+' '+unit(p)+' · '+fmt(q*s.market[p].unitCost),'order',{productId:p,quantity:q},false,'primary')+'</div><p class="muted">Sugestia: zapas na ok. 2 dni bazowego / ostatniego popytu, z uwzględnieniem dostaw i gotówki na zobowiązania.</p>':''}

function businessScenes(){
 if(done())return [];
 const q=[],lo=E.customerLoyalty(s),before=E.customerLoyalty({...s,day:s.day-1});
 if(lo.enabled&&before.score>=35&&lo.score<35)q.push({id:'loyalty-loss:'+s.day,kind:'business',data:{type:'LOSS',score:lo.score}});
 if(lo.enabled&&before.score<75&&lo.score>=75)q.push({id:'loyalty-gain:'+s.day,kind:'business',data:{type:'GAIN',score:lo.score}});
 const rival=E.rivalStatus(s);
 if(rival.pressure>=2&&!rival.closed&&rival.mode==='WAR'&&rival.last?.mode!=='WAR')q.push({id:'reactive-war:'+s.day,kind:'business',data:{type:'WAR'}});
 const marketing=E.marketingStatus(s),last=marketing?.history.at(-1),offer=last&&marketing.offers.find(o=>o.id===last.kind);
 if(offer&&s.day===last.day+offer.days){const rows=s.dailyReports.filter(r=>r.day>=last.day&&r.day<s.day),litres=rows.reduce((n,r)=>n+r.sales[P[0]].sold+r.sales[P[1]].sold,0),shop=rows.reduce((n,r)=>n+r.sales[P[2]].sold,0);q.push({id:'marketing-review:'+last.seq,kind:'business',data:{type:'MARKETING',label:offer.label,cost:offer.cost,litres,shop}});}
 return q;
}
// NR-019C.3: informational items are visible in the daily briefing, not required acknowledgements.
function dailyNotices(){
 if(done())return [];
 const facts=s.facts.filter(f=>f.day===s.day),out=[];
 for(const f of facts){
  if(f.type==='delivery_delayed'&&f.delivery)out.push({id:'fact:'+f.id,kind:'delivery',text:'Opóźniona dostawa: '+name(f.delivery.productId)+' · '+num(f.delivery.quantity)+' '+unit(f.delivery.productId)+' · nowy termin '+date(f.delivery.newDueDay)+'. Niedostępny zbiornik.',tab:'service',label:'Sprawdź urządzenia'});
  if(f.type==='offer_rival_bought'&&s.opportunities.offers.find(o=>o.id===f.detail.offerId)?.negotiated)out.push({id:'lost-offer:'+f.id,kind:'lost-offer',text:'Okazja przepadła: '+f.detail.label+'. Oferta niedostępna, bez zakupu.',tab:'market',label:'Inne oferty'});
  if(f.type==='infra_service_done')out.push({id:'infra:'+f.id,kind:'infra',text:'Zakończono serwis infrastruktury.',tab:'service',label:'Sprawdź infrastrukturę'});
 }
 return out;
}
function dailyDigest(){
 const r=s.dailyReports.at(-1),notices=dailyNotices();
 if(!r&&!notices.length)return '';
 return '<section class="section" aria-label="Dziennik odprawy"><h3>Dziennik odprawy</h3>'+(r?'<div class="split">'+mini('Wczoraj: wynik po podatku',fmt(r.profit-r.taxProxy))+mini('Wczoraj: sprzedane paliwo',num(r.sales[P[0]].sold+r.sales[P[1]].sold)+' l')+'</div><details><summary>Rozliczenie dnia '+r.day+'</summary>'+reportDetail(r)+button('Historia raportów','guide-manage',{tab:'reports'},false,'small')+'</details>':'')+notices.map(x=>'<div class="day-check"><span>'+esc(x.text)+'</span>'+button(x.label,'guide-manage',{tab:x.tab},false,'small')+'</div>').join('')+'<p class="muted">Informacje nie wymagają potwierdzania. Decyzje dnia pozostają obowiązkowe.</p></section>';
}
function delegationOverview(){
 const t=E.technicalStatus(s),q=E.staffStatus(s),promoted=q?.outcome==='PROMOTED';
 return '<details><summary>Automatyzacje i delegowanie</summary><p>Serwis: '+(t.auto?'włączony · rezerwa '+fmt(t.reserve):'wyłączony')+'. Maksymalnie jedno automatyczne zlecenie dziennie.</p>'+button('Ustawienia automatycznego serwisu','guide-manage',{tab:'service'},false,'small')+'<p>'+esc(promoted?'Towar sklepowy: '+(q.enabled?'delegowanie włączone · rezerwa '+fmt(q.reserve):'delegowanie wyłączone'):'Delegowanie zamówień sklepu wymaga awansu pracownika.')+'</p>'+(promoted?button('Ustawienia delegowania','world-stage',{k:'staff'},false,'small'):'')+'<p class="muted">Paliwa nadal zamawiasz samodzielnie lub zbiorczo. Żadna polityka nie zmienia się automatycznie po otwarciu odprawy.</p></details>';
}
function guideQueue(st){
 const q=[],add=(id,kind,data)=>{if(!guideSeen.has(id))q.push({id,kind,data})};
 const last=s.dailyReports.at(-1);if(last&&done())add('report:'+last.day,'report',last);
 const ev=E.currentEvent(s);if(ev&&!done())q.push({id:'event:'+s.day+':'+ev.id,kind:'event',data:ev});
 const facts=s.facts.filter(f=>f.day===s.day),techShown=new Set();
 if(!done()){
  const devices=E.listDevices(s);
  for(const f of facts.filter(f=>f.type==='tech_fault'||f.type==='tech_overdue')){
   const d=devices.find(x=>x.id===f.device?.deviceId);
   if(d&&['FAULT','OVERDUE'].includes(d.status)){add('tech:'+f.id,'tech',{d,f});techShown.add('T'+f.id)}
  }
  const review=E.seasonalStatus(s)?.reviews.find(r=>r.end===s.day-1);if(review)add('season-review:'+review.id,'season-review',review);
  for(const f of facts.filter(f=>f.type==='regional_opened'))add('regional:'+f.id,'regional',f);
  for(const f of facts.filter(f=>f.type==='infra_opened'))add('infra:'+f.id,'infra','OPEN');
  if(last?.infra?.conditionBefore>40&&last.infra.conditionAfter<=40)add('infra-fault:'+last.day,'infra','FAULT');
 }
 if(done())for(const it of st.interviews.filter(x=>x.kind==='terminal'))add('interview:'+it.id,'interview',it);
 if(!done()){
  const unlocked=s.facts.filter(f=>f.type==='chapter_unlocked'&&f.day===s.day-1&&f.story.act>=2);for(const f of unlocked)add('chapter:'+f.id,'chapter',f);
  const rescue=E.currentRecovery(s);if(rescue)q.push({id:'recovery:'+s.day,kind:'recovery',data:rescue});
  const story=E.currentStory(s);if(story)q.push({id:'story:'+story.instanceId+':'+story.stage,kind:'storyline',data:story});
  if(s.opportunities.bargaining===1){const o=E.listOffers(s).find(o=>o.featured&&o.kind==='FUEL'&&o.created===s.day&&o.available);if(o)add('featured:'+o.id,'offer',o);}
  for(const scene of businessScenes())add(scene.id,scene.kind,scene.data);
  if(forcedStage&&!reviewed(forcedStage))add(dayId(forcedStage),'stage',forcedStage);
  const risk=E.cashRisk(s);
  // Only first-day pricing and urgent finance require a dedicated review; other alerts are inline.
  for(const k of ['prices','finance'])if(k!==forcedStage&&!reviewed(k)&&(k==='prices'?s.day===1:risk.shortfallBeforeSales>0||risk.principalDue>0||risk.termDue>0))add(dayId(k),'stage',k);
  q.push({id:'close:'+s.day,kind:'summary',data:null});
 }
 return q;
}
const arcDialogue={
  "ARC_008:OFFER": [
    [
      "Rysiek",
      "npc_001_nervous_1998",
      "Mam oświadczenie. Kierowca napisał, że dystrybutor znalazł się na torze jazdy."
    ],
    [
      "Majster",
      "npc_003_facepalm_1998",
      "Od dwunastu lat stoi w tym samym miejscu. Widocznie miał zły dzień."
    ]
  ],
  "ARC_008:ASSESS": [
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Panie Wyceniak, dystrybutor był uderzony w całości. A wypłata jakoś tak po kawałku."
    ],
    [
      "Wiesław Wyceniak",
      null,
      "Proszę pani, kosztorys to nie jest rachunek za naprawę."
    ],
    [
      "Lusia",
      "npc_002_sarcastic_1998",
      "Zauważyłam. Rachunek za naprawę przyszedł w całości."
    ]
  ],
  "ARC_008:RESULT": [
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Mam decyzję, fakturę i potwierdzenie rozliczenia. Brakuje mi tylko dokumentu, na którym ktoś oddaje nam klientów z dni przestoju."
    ]
  ],
  "ARC_010:OFFER": [
    [
      "Baryłka",
      null,
      "Jelcz. Polski samochód. Części są, tylko trzeba wiedzieć, u kogo."
    ],
    [
      "Rysiek",
      "npc_001_confident_1998",
      "Własna cysterna! Będziemy niezależni."
    ],
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Od dostawcy. Nie od mechanika, kierowcy ani urzędu."
    ]
  ],
  "ARC_021:OFFER": [
    [
      "Lusia",
      "npc_002_irritated_1998",
      "Dzwoniłam. Księgowa kontrahenta powiedziała, że szef wyjechał. Z pieniędzmi chyba też."
    ],
    [
      "Irena Procent",
      null,
      "Wierzytelność nadal ma wartość."
    ],
    [
      "Lusia",
      "npc_002_sarcastic_1998",
      "W segregatorze wygląda bardzo zdrowo. W kasie trochę gorzej."
    ]
  ],
  "ARC_005:OFFER": [
    [
      "Rysiek",
      "npc_001_nervous_1998",
      "Facet przez telefon zapewniał, że to interes życia. Nazwiska nie chciał podać."
    ],
    [
      "Lusia",
      "npc_002_irritated_1998",
      "To niech życie finansuje z własnych pieniędzy."
    ]
  ],
  "ARC_005:CASE": [
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Pamiętasz ten telefon? Bo urząd, jak się okazuje, ma lepszą pamięć niż ty."
    ],
    [
      "Rysiek",
      "npc_001_nervous_1998",
      "A ja myślałem, że sprawa dawno zamknięta."
    ]
  ],
  "ARC_005:CASE_RESULT": [
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Dokumenty do segregatora. Nie do szuflady z napisem: może się przedawni."
    ]
  ],
  "ARC_004:OFFER": [
    [
      "Halina",
      null,
      "Na Zachodzie kierowca tankuje, pije kawę i jedzie dalej."
    ],
    [
      "Grażyna",
      null,
      "U nas też. Tylko kawę przywozi z domu w termosie."
    ]
  ],
  "ARC_004:TERMS": [
    [
      "Halina",
      null,
      "Im większe zamówienie, tym taniej wychodzi porcja."
    ],
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "A ile wychodzi porcja, którą potem wyrzucamy?"
    ]
  ],
  "ARC_004:REVIEW": [
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Oddzieliłam kawę od paliwa, koszty od utargu i marzenia Ryśka od rzeczywistości."
    ]
  ],
  "ARC_014:OFFER": [
    [
      "Sebastian",
      null,
      "Chciałbym wreszcie robić coś odpowiedzialnego."
    ],
    [
      "Grażyna",
      null,
      "To dobrze. Tylko odpowiedzialność polega na tym, że nie oddajesz jej z kluczami po zmianie."
    ]
  ],
  "ARC_014:REVIEW": [
    [
      "Grażyna",
      null,
      "Mam wyniki próby. Nie będę oceniała chłopaka po tym, jak się uśmiecha do kierownika."
    ],
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Wreszcie awans, który można policzyć."
    ]
  ],
  "ARC_026:OFFER": [
    [
      "Rysiek",
      "npc_001_nervous_1998",
      "Fortuna jeszcze niedawno opowiadał, że będzie miał stacje w całym województwie."
    ],
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Teraz mamy możliwość kupienia jednej. Proszę nie mylić cudzej porażki z naszym sukcesem."
    ]
  ],
  "ARC_019:OFFER": [
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Przyszedł faks z warunkami przetargu. Cena stała, kary za braki."
    ],
    [
      "Rysiek",
      "npc_001_confident_1998",
      "Czyli duży obrót."
    ],
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Czyli najpierw czytamy warunki, potem się cieszymy."
    ]
  ],
  "ARC_019:RESULT": [
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Mamy wynik przetargu. Kopię proszę zostawić na biurku, a nie zabierać do baru jako dowód sukcesu."
    ]
  ],
  "ARC_019:REVIEW": [
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Fakturę wystawiamy dzisiaj. Pieniądze będą, kiedy będą. Niestety wypłaty nie znają tej zasady."
    ]
  ],
  "ARC_002:OFFER": [
    [
      "Andrzej Przewoźnik",
      null,
      "Kierowców mam, samochody mam. Potrzebuję stacji, na której będzie paliwo."
    ],
    [
      "Rysiek",
      "npc_001_confident_1998",
      "To pan dobrze trafił."
    ],
    [
      "Lusia",
      "npc_002_skeptical_1998",
      "Rysiek, najpierw sprawdź zbiornik."
    ]
  ],
  "ARC_002:REVIEW": [
    [
      "Andrzej Przewoźnik",
      null,
      "Przyjechałem porozmawiać o tych czterech dniach."
    ],
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Proszę usiąść. Mam zapisane litry, nie obietnice."
    ]
  ],
  "ARC_002:FINAL": [
    [
      "Lusia",
      "npc_002_neutral_1998",
      "Podsumowanie jest gotowe. O tym, jak wyszło, decydują liczby. Nie to, jak serdecznie się żegnaliście."
    ]
  ]
};
function arcConversation(d){
 const lines=arcDialogue[d.arcId+':'+d.stage];if(!lines)return '';
 return '<div class="arc-conversation" aria-label="Rozmowa bohaterów">'+lines.map(([npc,portrait,txt])=>{
  const src=portrait?asset('portrait/'+portrait+'.webp'):'';
  return '<div class="arc-line">'+(src?'<img class="arc-portrait" src="'+attr(src)+'" alt="">':'<span class="arc-initial" aria-hidden="true">'+esc(npc.split(' ').map(x=>x[0]).slice(0,2).join(''))+'</span>')+'<div><strong>'+esc(npc)+'</strong><p>„'+esc(txt)+'”</p></div></div>';
 }).join('')+'</div>';
}
function guideModal(q){
 if(guideHidden||!q.length)return '';
 const {id,kind,data:d}=q[0];
 const ack=(label='Dalej',cls='primary')=>button(label,'guide-ack',{id},false,cls);
 const manage=(label='Sprawdź stację przed decyzją',target='station')=>button(label,'guide-manage',{tab:target});
 const img=p=>'<img class="guide-image" src="'+attr(asset(p))+'" alt="">';
 let title='',label='',body='',actions='';
 if(kind==='event'){
  title=d.title;label='Decyzja dnia';
  body=art(artByEvent[d.id]||'cash',{warn:['EVT_001','EVT_064'].includes(d.id),fill:s.stock[P[1]].quantity/E.capacity(s,P[1])})+eventSpeech(d);
  actions=d.options.map(o=>a(o.label,'resolve',{option:o.option,eventId:d.id},!o.available,'primary')+'<p class="muted">'+esc(eventInfo[d.id]?.[o.option==='A'?3:4]||'')+(!o.available?' · '+esc(o.reason):'')+'</p>').join('')+manage('Sprawdź finanse przed decyzją','finance');
 }else if(kind==='business'){
  if(d.type==='LOSS'){title='Klienci przestają wracać';label='Grażyna · ORBITA';body=art('pump',{warn:true})+'<p>Grażyna: Rysiek, ludzie już nie pytają, kiedy będzie paliwo. Pytają, którędy do konkurencji. Lojalność spadła do '+d.score+'/100. Sprawdź zapasy i urządzenia, zanim zaczniemy wydawać pieniądze na reklamę.</p>';actions=ack('Przyjąłem informację')+manage('Sprawdź dostawy','supply')+manage('Sprawdź urządzenia','service');}
  else if(d.type==='GAIN'){title='Klienci wracają';label='Rysiek · ORBITA';body=art('pylon')+'<p>Rysiek: Ludzie wracają. Nawet jeden z Poloneza, który obiecał, że więcej nogi u nas nie postawi. Lojalność wzrosła do '+d.score+'/100. Utrzymaj zapasy i sprawność urządzeń.</p>';actions=ack('Wracamy do pracy');}
  else if(d.type==='WAR'){title='Fortuna odpowiada na nasze ceny';label='NAFTOMAX · konkurencja';body=art('pylon')+'<p>Rysiek: Fortuna podobno kazał przemalować tablicę. Jak się obaj uprzemy, to za miesiąc będziemy handlować dystrybutorami. Przez co najmniej dwa z ostatnich trzech dni ORBITA była tańsza na obu paliwach. Konkurent rozpoczął wojnę cenową. Sprawdź ceny, zanim odpowiesz kolejną obniżką.</p>';actions=ack('Utrzymuję obecny plan')+manage('Porównaj ceny','network');}
  else {title='Rozliczenie reklamy';label='Lusia · marketing';body=art('shop')+'<p>'+esc(d.label)+'</p><div class="split">'+mini('Koszt',fmt(d.cost))+mini('Paliwa w okresie',num(d.litres)+' l')+mini('Sklep w okresie',num(d.shop)+' szt.')+'</div><p>Lusia: Gazeta zarobiła na pewno. My musimy to jeszcze policzyć. To rzeczywista sprzedaż w okresie reklamy, nie pomiar przyrostu spowodowanego wyłącznie kampanią.</p>';actions=ack('Przyjąłem rozliczenie')+manage('Sprawdź marketing','shop');}
 }else if(kind==='season-review'){
  title='Rozliczenie: '+d.title;label='Lusia · podsumowanie sezonu';body=art('shop')+'<div class="split">'+mini('Sprzedaż centrali',num(d.litres)+' l')+mini('Sklep',num(d.shop)+' szt.')+mini('Utracony popyt',num(d.lost)+' l')+mini('Koszt decyzji',fmt(d.cost))+mini('Wynik firmy po podatku',fmt(d.profit))+'</div><p>Wynik okresu obejmuje wszystkie działania firmy, nie tylko akcję sezonową.</p>';actions=ack('Przyjąłem rozliczenie')+manage('Sprawdź finanse','finance');
 }else if(kind==='regional'){
  title='ORBITA na dawnym placu NAFTOMAXU';label='Lusia · przejęty punkt';body=regionalPanel()+'<p>Nowy punkt uruchomiony. Pierwsze dostawy są zamawiane automatycznie, jeśli pozwala na to rezerwa gotówki.</p>';actions=ack('Przyjąłem informację')+manage('Sprawdź sieć','network');
 }else if(kind==='infra'){
  const q=E.infraStatus(s);title=d==='OPEN'?'Nowa infrastruktura uruchomiona':d==='FAULT'?'Infrastruktura wyłączona':'Zakończono serwis';label='Majster · '+q.rules.name;body=infraPanel(false)+'<p>'+esc(d==='OPEN'?(q.project==='LPG'?'Zbiornik jest pusty. Zamów LPG przed rozpoczęciem sprzedaży.':'Można rozpocząć eksploatację.') :d==='FAULT'?'Zużycie przekroczyło próg sprawności. Zleć serwis. Koszt stały nalicza się nadal.':'Urządzenie odzyskało sprawność.')+'</p>';actions=ack('Przyjąłem informację')+manage(d==='FAULT'?'Zleć serwis':'Sprawdź infrastrukturę',d==='FAULT'?'service':q.project==='LPG'?'supply':'network');
 }else if(kind==='chapter'){
  title=d.story.act===5?'Wielki kapitał':d.story.act===4?'Wojna o region':d.story.act===3?'Na własnych kołach':'Drugi szyld';label='Nowy rozdział';body=d.story.act===5?art('cash')+'<p>Lusia: firma ma dodatnią wartość i stabilny wynik. Czas zdecydować o przyszłości właścicielskiej, nie tylko o kolejnym zbiorniku paliwa.</p>':d.story.act===4?art('pylon')+'<p>Lusia: stabilna sprzedaż i płynność otwierają kolejny etap. Obserwuj konkurencję. Nie kupuj tylko dlatego, że ktoś wystawił majątek na sprzedaż.</p>':d.story.act===3?art('truck')+'<p>Baryłka: Towar dojeżdża, klienci tankują. Lusia: Utrzymajmy dostępność paliwa i rentowność do końca kampanii. Teraz liczy się regularność, nie sam zakup cysterny.</p>':art('pylon')+'<p>Lusia: Mamy stabilniejszą sprzedaż, rezerwę i uregulowane zobowiązania. Możemy rozmawiać o rozwoju, ale druga stacja nadal musi się opłacać.</p>';actions=ack('Otwórz nowy rozdział')+manage('Sprawdź możliwości',d.story.act===3?'supply':'network');
 }else if(kind==='recovery'){
  title='Ostatnia szansa ORBITY';label='Lusia · kryzys finansowy';body=art('cash')+'<p>Nie pokryliśmy wszystkich zobowiązań. Brakuje '+fmt(d.arrears)+'. Termin naprawczy: '+date(d.deadline)+'. Jeśli nie spłacisz zaległości, firma upadnie.</p><p>Rysiek może dobrowolnie sprzedać prywatnego Mercedesa; ugoda wydłuża czas, ale nie kasuje długu.</p>';actions=recoveryButtons(d,true)+manage('Sprawdź finanse','finance');
 }else if(kind==='storyline'){
  title=d.title;label=d.label??(d.arcId==='ARC_020'?'Lusia i Irena · kapitał':d.arcId==='ARC_026'?'Waldemar Fortuna i Lusia · przejęcie':d.arcId==='ARC_018'?'Majster i Lusia · inwestycja':d.arcId==='ARC_021'?'Lusia i Irena Procent · należność':d.arcId==='ARC_017'?'Irena Procent i Lusia · bank':d.arcId==='ARC_019'?'Lusia i Baryłka · przetarg':d.arcId==='ARC_016'?'Baryłka i Majster · awaria cysterny':d.arcId==='ARC_010'?'Baryłka i Lusia · logistyka':d.arcId==='ARC_009'?'Wójt i Lusia · zmiana ruchu':d.arcId==='ARC_008'?'Lusia i Wyceniak · szkoda ubezpieczeniowa':d.arcId==='ARC_013'?'Rysiek i Lusia · NAFTOMAX':d.arcId==='ARC_014'?'Sebastian i Grażyna · rozwój pracowników':d.arcId==='ARC_004'?'Halina, Grażyna i Lusia · gastronomia':d.arcId==='ARC_007'?'Wójt, Grażyna i Lusia · festyn':d.arcId==='ARC_006'?'Grażyna i Lusia · sprawa kasowa':d.arcId==='ARC_005'?'Telefon · historia ORBITY':'Andrzej Przewoźnik · historia ORBITY');const caseArt=d.arcId==='ARC_008'?asset('scenes/ast_051_dispenser_collision_1998.webp'):d.arcId==='ARC_006'&&asset('scenes/ast_055_cash_discrepancy_1998.webp');body=(d.arcId.startsWith('SEASON_')?art(d.art||'shop'):d.arcId==='ARC_009'?roadPanel():caseArt?'<img class="guide-image" src="'+attr(caseArt)+'" alt="Zdarzenie na stacji ORBITA">':art(d.arcId==='ARC_008'?'pump':d.arcId==='ARC_013'?'pylon':['ARC_004','ARC_007','ARC_014'].includes(d.arcId)?'shop':['ARC_002','ARC_010','ARC_016','ARC_019'].includes(d.arcId)?'truck':'cash'))+arcConversation(d)+'<div class="arc-facts"><strong>Warunki i konsekwencje</strong><p>'+esc(d.body)+'</p></div>'+d.options.filter(o=>o.quote).map(o=>'<p class="muted">'+esc(o.label)+' · marża względem dzisiejszego hurtu '+fmt(o.quote.margin)+'/l · '+o.quote.days+' dni · płatność 7 dni</p>').join('');actions=d.options.map(o=>a(o.label,'story_choice',{instanceId:d.instanceId,stage:d.stage,option:o.id},o.available===false,'primary')+(!o.available&&o.reason?'<p class="muted">'+esc(o.reason)+'</p>':'')).join('')+manage(['ARC_004','ARC_007','ARC_014'].includes(d.arcId)?'Przygotuj sklep':d.arcId==='ARC_002'?'Sprawdź zapas ON':'Sprawdź gotówkę',['ARC_004','ARC_007','ARC_014'].includes(d.arcId)?'shop':d.arcId==='ARC_002'?'supply':'finance')+(d.arcId==='ARC_007'?manage('Przygotuj paliwo','supply'):d.arcId==='ARC_008'?manage('Wybierz serwisanta','service'):d.arcId==='ARC_009'?manage('Porównaj lokalizacje','network'):['ARC_010','ARC_016','ARC_019'].includes(d.arcId)?manage('Sprawdź dostawy','supply'):'');
 }else if(kind==='report'){
  title=done()?'Twoja historia ORBITY':'Koniec dnia '+d.day;label=done()?'Podsumowanie kampanii':'Raport sprzedaży';body=done()?campaignSummary():'<div class="world-focus"><strong>'+(d.profit>=0?'Dzień na plusie: ':'Dzień na minusie: ')+fmt(d.profit)+'</strong>'+esc('Utracony popyt: '+num(d.sales[P[0]].lostDemand+d.sales[P[1]].lostDemand)+' l paliwa oraz '+num(d.sales[P[2]].lostDemand)+' szt. w sklepie.')+'</div>'+reportDetail(d);actions=ack(done()?'Zamknij podsumowanie':'Rozpocznij dzień '+s.day);
 }else if(kind==='tech'){
  const {d:dev,f}=d;title=f.type==='tech_fault'?'Awaria urządzenia':'Minął termin badania';label='Majster • serwis';
  body=art(dev.kind==='TANK'?'tank':'pump',{warn:true,fill:dev.kind==='TANK'?s.stock[dev.product].quantity/E.capacity(s,dev.product):.52})+'<h3>'+esc(dev.label)+'</h3><p>Stan '+dev.condition+'/100. Urządzenie jest wyłączone z eksploatacji. Może ograniczać sprzedaż lub dostawy.</p>';
  body+=repairChoices(dev);actions=ack('Odłóż decyzję','')+manage('Sprawdź finanse','finance');
 }else if(kind==='lost-offer'){
  title='Okazja przepadła';label='Mietek Upust · giełda';body=art('truck')+'<p>Inny kupujący zabrał '+esc(d.detail.label)+'. Nie wydaliśmy pieniędzy, ale oferta nie jest już dostępna.</p>';actions=ack('Przyjąłem informację')+manage('Sprawdź inne oferty','market');
 }else if(kind==='offer'){
  title=d.label;label=d.featured?'Mietek Upust · okazja biznesowa':'Nowa oferta • giełda';body=art(d.kind==='DISPENSER'?'pump':d.kind==='SHELVES'?'shop':'truck')+'<div class="split">'+mini('Cena',fmt(d.price))+mini('Ważna do',date(d.expires))+'</div>';
  body+=bargainValue(d);
  if(d.kind==='DISPENSER')body+='<p>Stan: '+esc(d.quality===null?'nieznany':d.quality+'/100')+' · '+esc(d.repairCost===null?'rezerwa na uruchomienie '+fmt(d.riskReserve):'naprawa '+fmt(d.repairCost))+'</p>';
  actions=a('Kup · '+fmt(d.price),'offer_buy',{offerId:d.id},!d.available,'primary')+bargainButtons(d)+(d.kind==='DISPENSER'?a('Zleć oględziny · 150 zł','offer_inspect',{offerId:d.id},d.inspected||s.cash<15000):'')+(!d.available?'<p class="muted">Zakup obecnie niedostępny: sprawdź gotówkę, pojemność lub posiadane wyposażenie.</p>':'')+a('Odrzuć ofertę','offer_decline',{offerId:d.id})+ack('Wrócę do niej później','')+manage('Sprawdź finanse','finance');
 }else if(kind==='lease'){
  title='Oferta dzierżawy drugiej stacji';label='Ekspansja';body='<div class="split">'+mini('Kaucja',fmt(d.deposit))+mini('Zatowarowanie',fmt(d.stockCost))+mini('Wymagana gotówka',fmt(d.requiredCash))+mini('Ważna do',date(d.window.expires))+'</div><p>Czynsz i płace dziennie: '+fmt(d.dailyRent+d.dailyPayroll)+'</p>'+(d.reason?'<p class="muted">'+esc(d.reason)+'</p>':'');
  actions=a('Wydzierżaw stację','lease_station',{},!d.available,'primary')+ack('Nie teraz','')+manage('Sprawdź finanse','finance');
 }else if(kind==='delivery'){
  title='Opóźniona dostawa';label='Hurtownia';body=art('truck',{warn:true})+'<p>'+esc(name(d.delivery.productId))+' · '+num(d.delivery.quantity)+' '+unit(d.delivery.productId)+'. Nowy termin: '+date(d.delivery.newDueDay)+'. Przyczyna: niedostępny zbiornik.</p>';actions=ack('Przyjąłem informację')+manage('Sprawdź urządzenia','service');
 }else if(kind==='interview'){
  title='Po decyzji';label='Rozmowa na stacji';body=daySpeech(d.name,d.portrait,d.text);actions=ack('Rozumiem, dalej →');
 }else if(kind==='stage'){
  ({title,label,body,actions}=stageContent(d));body=(d==='supply'?'<div class="split">'+P.slice(0,2).map(p=>'<div><strong>'+name(p)+' · '+num(s.stock[p].quantity)+' l</strong>'+art('tank',{warn:s.stock[p].quantity<stockTarget(p),fill:s.stock[p].quantity/E.capacity(s,p)})+'</div>').join('')+'</div>':art(stageIcons[d],{warn:!!attention(d),fill:d==='shop'?s.stock[P[2]].quantity/E.capacity(s,P[2]):.52}))+(attention(d)?'<div class="world-focus"><strong>Dlaczego teraz?</strong>'+esc(attention(d))+'</div>':'')+body;
 }else if(kind==='summary'){
  title='Odprawa dnia';label='Twoje przedsiębiorstwo';body=daySummary();actions=a('Uruchom sprzedaż i zamknij dzień →','close',{},false,'primary');
 }
 return '<div class="guide-overlay '+(!['stage','summary'].includes(kind)?'world-modal':'')+'"><section class="guide-dialog" role="'+(!['stage','summary'].includes(kind)?'dialog':'region')+'" aria-modal="'+(!['stage','summary'].includes(kind))+'" aria-labelledby="guide-title" tabindex="-1"><div class="guide-kicker"><span>'+esc(label)+'</span><span>'+(kind==='stage'||kind==='summary'?'ORBITA 1998':q.filter(x=>!['stage','summary'].includes(x.kind)).length+' spraw')+'</span></div><h2 id="guide-title">'+esc(title)+'</h2>'+saveWarning()+body+(!['stage','summary'].includes(kind)?impactHtml():'')+(message?'<div role="status" class="notice '+(isError?'error':'')+'">'+esc(message)+'</div>':'')+'<div class="guide-actions">'+actions+'</div></section></div>';
}

function renderDashboard(){const st=N.getNarrative(s),risk=E.cashRisk(s),last=s.dailyReports.at(-1),ev=E.currentEvent(s);const queue=guideQueue(st),modal=guideModal(queue);let body=({station,supply,shop,market,service,finance,network,city,ntv,story:()=>storyPage(st),reports}[tab])();const stats=[['Gotówka',fmt(s.cash)],['Dług',fmt(creditDebt(s))],['Stan techniczny',s.condition+'/100'],['Reputacja',s.reputation+'/100'],['Stacje',E.networkStatus(s).stations]];root.innerHTML=`<div class="shell" ${modal?'inert aria-hidden="true"':''}><header class="top"><div><div class="eyebrow">Niedorzecze · kampania 1998</div><div class="brand">NA <b>REZERWIE</b> / ORBITA</div></div><div><strong>Dzień ${Math.min(s.day,E.progressionStatus(s).horizon)}/${E.progressionStatus(s).horizon} · ${date(Math.min(s.day,E.progressionStatus(s).horizon))}</strong><div class="eyebrow">${done()?(s.phase==='INSOLVENT'?'BANKRUCTWO':'KONIEC PILOTAŻU'):'Zarządzanie przedsiębiorstwem'}</div></div><div class="row">${button('Eksport','export',{},false,'small')}${button('Import','import',{},false,'small')}${button('Nowa gra','new',{},false,'small')}</div></header><div class="stats">${stats.map(([l,v])=>`<div class="stat"><small>${l}</small><strong>${v}</strong></div>`).join('')}</div><nav class="nav" aria-label="Lokalizacje">${tabs.map(([id,n])=>button(n,'tab',{tab:id},false,id===tab?'active':'')).join('')}</nav>${queue.length&&guideHidden?`<div class="guide-banner"><strong>${queue.length} spraw do przejrzenia</strong>${button('Wróć do zdarzeń','guide-open',{},false,'primary')}</div>`:''}<div class="layout"><div class="left">${scene(st)}${saveWarning()}${message?`<div role="status" class="notice ${isError?'error':''}">${esc(message)}</div>`:''}${done()?`<div class="panel terminal"><h2 class="hero-end">${s.phase==='INSOLVENT'?'Bankructwo':'Pilotaż zakończony'}</h2><p>Wartość likwidacyjna: ${fmt(E.liquidation(s))}. Zaległe zobowiązania: ${fmt(s.payableDue)}.</p><div class="actions">${button('Raport końcowy','tab',{tab:'reports'})}${button('Rozmowy','tab',{tab:'story'})}</div></div>`:eventPanel()}${last?`<div class="panel"><div class="row spread"><strong>Ostatni dzień · ${last.day}</strong>${button('Pełny raport','tab',{tab:'reports'},false,'small')}</div><div class="split" style="margin-top:8px">${mini('Przychód',fmt(last.revenue))}${mini('Wynik',fmt(last.profit))}</div></div>`:''}${tab!=='story'&&st.interviews.length?`<div class="panel"><div class="row"><img class="portrait" src="${asset(st.interviews.at(-1).portrait)}" alt=""><div><strong>${esc(st.interviews.at(-1).name)}</strong><div class="muted">Ostatnia rozmowa</div></div></div><p>„${esc(st.interviews.at(-1).text)}”</p><div class="actions">${button('Przeczytaj rozmowę','interview',{id:st.interviews.at(-1).id},false,'small')}</div></div>`:''}</div><div class="right"><section class="panel">${body}</section></div></div><footer class="footer"><div><strong>${done()?'Pilotaż zakończony':ev?'Rozstrzygnij zdarzenie dnia':'Gotowy na kolejny dzień'}</strong><div class="muted">${storageOK?'Zapis automatyczny lokalny':'Zapis lokalny niedostępny — użyj eksportu'} · seed ${s.seed} · NR-011B-WORLD / silnik ${E.VERSION}</div></div>${queue.length?button('Wróć do zdarzeń →','guide-open',{},false,'primary'):a('Zakończ dzień →','close',{},!!ev,'primary')}</footer></div>${modal}`;if(modal)root.querySelector('.guide-dialog')?.focus()}

function render(){
 if(saveLocked){root.innerHTML=recoveryScreen();return;}
 const st=N.getNarrative(s),q=guideQueue(st);
 if(guideHidden||(!q.length&&done())){renderDashboard();return}
 const completed=dayCompleted(),modal=!['stage','summary'].includes(q[0]?.kind),screen=q[0]?.id||'';
 root.innerHTML='<main class="day-shell" '+(modal?'inert aria-hidden="true"':'')+'><header class="day-header"><div class="eyebrow">Niedorzecze · 1998</div><div class="brand">NA <b>REZERWIE</b> / ORBITA</div><p><strong>Dzień '+Math.min(s.day,E.progressionStatus(s).horizon)+' / '+E.progressionStatus(s).horizon+' · '+date(Math.min(s.day,E.progressionStatus(s).horizon))+'</strong></p><div class="day-money"><div><small>Gotówka</small><strong>'+fmt(s.cash)+'</strong></div><div><small>Dług</small><strong>'+fmt(creditDebt(s))+'</strong></div></div></header>'+
 saveWarning()+(q[0]?.kind==='summary'?guideModal(q):'')+worldBoard(q)+impactHtml()+worldNews(st)+
 (modal||q[0]?.kind==='summary'?'':guideModal(q))+'<footer class="day-foot">'+button('Podgląd stacji','guide-manage',{tab:'station'},false,'small')+button('Zapis gry','export',{},false,'small')+button('Wczytaj zapis','import',{},false,'small')+button('Nowa gra','new',{},false,'small')+'</footer></main>'+(modal?guideModal(q):'');if(modal)root.querySelector('.guide-dialog')?.focus();else if(screen!==previousScreen)root.querySelector('.guide-dialog')?.scrollIntoView?.({block:'nearest'});previousScreen=screen;
}

function transact(action){try{if(saveLocked)throw Error('Najpierw odzyskaj kampanię');if(action.type==='close'&&guideQueue(N.getNarrative(s))[0]?.kind!=='summary')throw Error('Najpierw rozstrzygnij pilną sprawę dnia.');const before=s;const next=action.type==='restock_batch'?restockBatch(action):E.apply(s,action);s=next;lastImpact=impact(before,next,action);persist();if(action.type==='close'||action.type==='resolve'||action.type==='story_choice'||action.type==='recovery_action'){guideHidden=false;forcedStage=null;}guideSave();isError=false;message=action.type==='close'?'Dzień rozliczony.':action.type==='resolve'?'Decyzja zapisana.':'Operacja wykonana.';if(action.type==='close'&&done())tab='reports';render()}catch(err){message=err.message;isError=true;render()}}
root.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;const args=JSON.parse(b.dataset.args||'{}');switch(b.dataset.action){case'device-focus':if(!E.listDevices(s).some(d=>d.id===args.id))break;focusedDevice=args.id;guideHidden=true;tab='service';message='';isError=false;render();break;case'device-clear':focusedDevice=null;render();break;case'world-stage':focusedDevice=null;if(!dayStages.some(x=>x[0]===args.k)||done())break;forcedStage=args.k;guideSeen.delete(dayId(args.k));guideHidden=false;guideSave();message='';isError=false;render();break;case'guide-revisit':forcedStage=args.id.split(':').at(-1);guideSeen.delete(args.id);guideHidden=false;guideSave();message='';isError=false;render();break;case'guide-ack':{const q=guideQueue(N.getNarrative(s))[0];if(q?.id!==args.id||['event','storyline','recovery','summary'].includes(q.kind))break;guideAck(args.id);message='';isError=false;render();break;}case'guide-open':guideHidden=false;message='';isError=false;render();break;case'guide-manage':focusedDevice=null;if(!tabs.some(t=>t[0]===args.tab))break;guideHidden=true;tab=args.tab;message='';isError=false;render();break;case'engine':transact(args);break;case'tab':focusedDevice=null;if(!tabs.some(t=>t[0]===args.tab))break;tab=args.tab;message='';isError=false;render();break;case'interview':interviewId=args.id;tab='story';message='';render();break;case'export':{if(s)downloadSave(E.save(s),`NR-1998-dzien-${s.day}-seed-${s.seed}.json`);break}case'export-raw':{try{const raw=localStorage.getItem(args.slot==='backup'?backupKey:args.slot==='damaged'?damagedKey:key);if(raw===null)throw Error('Brak danych w tej kopii');downloadSave(raw,'NR-odzyskiwanie-'+args.slot+'.json')}catch(err){message=err.message;isError=true;render()}break}case'import':document.querySelector('#importFile').click();break;case'new':{if(!confirm('Rozpocząć nową kampanię? Dotychczasowy zapis lokalny zostanie zastąpiony.'))break;const x=prompt('Ziarno kampanii (0–4294967295). Puste = losowe.','');if(x===null)break;const seed=x.trim()===''?crypto.getRandomValues(new Uint32Array(1))[0]:Number(x);try{const next=fresh(seed);replaceCampaign(next);message='Nowa kampania.';isError=false;render()}catch(err){message=err.message;isError=true;render()}break}}});
root.addEventListener('submit',e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();if(!f.reportValidity())return;const d=new FormData(f),val=k=>Number(d.get(k)),cents=k=>Math.round(val(k)*100),submit=a=>transact({...a,expectedDay:Number(f.dataset.day),expectedActionSeq:Number(f.dataset.seq)});switch(f.dataset.form){case'order':submit({type:'order',productId:f.dataset.p,quantity:val('qty')});break;case'borrow':case'repay':submit({type:f.dataset.form,amount:cents('amount')});break;case'policy':submit({type:'technical_policy',enabled:d.has('enabled'),reserve:cents('reserve')});break;case'branch':submit({type:'branch_reserve',reserve:cents('reserve')});break;case'maintenance':submit({type:'maintenance',points:val('points')});break}});
root.addEventListener('input',e=>{const f=e.target.closest('form');const o=f?.querySelector('[data-cost]');if(o&&e.target.type==='number')o.textContent=fmt(Math.max(0,Number(e.target.value)||0)*Number(o.dataset.cost))});
document.querySelector('#importFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const next=E.load(await f.text());if(!confirm('Zastąpić bieżącą kampanię importowanym zapisem?'))return;replaceCampaign(next);message='Zaimportowano zapis.';isError=false;render()}catch(err){message='Import odrzucony: '+err.message;isError=true;render()}finally{e.target.value=''}});boot();
