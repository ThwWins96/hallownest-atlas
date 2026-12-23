'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'),side=$('#side'),rows=$('#rows'),dialog=$('#dialog'),key='pharloom.atlas.v1';
const all=[...areas,...quests,...bells,...finds],by=Object.fromEntries(all.map(d=>[d.id,d]));
const colors={leaf:'#9bdf9d',home:'#f0cf9f',skull:'#eee3cd',fire:'#ffad70',wind:'#cedf85',blades:'#ff8585',moon:'#96dbdf',bell:'#ffce79',spiral:'#e2a386',peak:'#a8c9ff',weave:'#c3a8ff',drop:'#83bddc',tower:'#edca81',gate:'#efd9a4',cog:'#edd58f',book:'#fbb877',crown:'#d7c4ff',wave:'#7de0e3',scroll:'#ff95a6'};
const cats=[['Странствия','Wayfarer'],['Сбор','Gather'],['Охота','Hunt'],['Большая охота','Grand Hunt'],['Пожертвования','Donate'],['Доставки','Delivery'],['Особые','Unique'],['Сюжет','Story']];
const mq=matchMedia('(max-width:820px)'),small=()=>mq.matches;
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const missableIds=new Set(['q27','q29','q37','q42','q43','q45','q50','q34','q35']);
let L=saved.lang===1?1:0, act=[1,2,3].includes(saved.act)?saved.act:1,done=new Set((Array.isArray(saved.done)?saved.done:[]).filter(id=>by[id])),recentDone=(Array.isArray(saved.recent)?saved.recent:[]).filter(r=>r&&by[r.id]).slice(0,10),customPins=(Array.isArray(saved.pins)?saved.pins:[]).filter(p=>p&&typeof p.id==='string'&&typeof p.x==='number'&&typeof p.y==='number'&&typeof p.label==='string'),hideDone=!!saved.hideDone,spoilerFree=!!saved.spoilerFree,hiContrast=!!saved.hiContrast,onlyAct=false,pinMode=false,tab='a',selected=null,hide=small(),filter=0,cat=-1,query='',panX=0,panY=0,zoom=1,min=1,activePoint=0,back=[],prevScroll=0;
by.q12.pts=[[1061.25,218.65]];
let forceFinds=false,animId=0,nearbyIds=null,checklistOpen=false,resetArmed=false,visibleIds=[];
const vis={a:true,q:false,b:false,f:true},tr=(r,e)=>L?e:r,title=d=>d.title[L],region=d=>by[d.area]||d,actLabel=a=>tr('Акт ','Act ')+['','I','II','III'][a],tabName=t=>t==='f'?tr('Находки','Finds'):t==='a'?tr('Локации','Areas'):tr('Задания','Quests'),eligible=d=>d.a<=act,inList=d=>onlyAct&&act>1?d.a===act:d.a<=act,kind=d=>d.cat==null?d.id[0]:'q',ic=d=>d.ic||(d.cat===7?'crown':'scroll'),col=d=>d.g?groups[d.g][3]:colors[ic(d)],count=list=>list.filter(d=>done.has(d.id)).length+' / '+list.length;
const btn=(cmd,inner,tip='',cls='')=>'<button type="button" data-cmd="'+cmd+'" class="'+cls+'"'+(tip?' title="'+tip+'" aria-label="'+tip+'"':'')+'>'+inner+'</button>';
const link=(url,txt,cls='')=>'<a class="'+cls+'" href="'+url+'" rel="noopener noreferrer" target="_blank">'+txt+' '+icon('out',14)+'</a>';
const medal=(d,size=20)=>'<i class="medal" style="--c:'+col(d)+'">'+icon(ic(d),size)+'</i>';
let timer;
function toast(t){$('#notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3500)}
function persist(){try{localStorage.setItem(key,JSON.stringify({lang:L,act,done:[...done],recent:recentDone,pins:customPins,hideDone,spoilerFree,hiContrast}))}catch{toast(tr('Хранилище недоступно. Экспортируй прогресс.','Storage unavailable. Export your progress.'))}}
function trackDone(id,add){
 if(add){
  done.add(id);
  recentDone=[{id,t:Date.now()},...recentDone.filter(r=>r.id!==id)].slice(0,10);
 }else done.delete(id);
}
function syncHash(){
 const p=new URLSearchParams();
 if(act!==1)p.set('act',act);
 if(selected)p.set('item',selected.id);
 else{
  if(tab!=='a')p.set('tab',tab);
  if(tab==='f'&&group)p.set('group',group);
  if(tab==='f'&&place)p.set('place',place);
 }
 const h=p.toString(),next=h?'#'+h:location.pathname+location.search;
 if((location.hash||location.pathname+location.search)!==next)history.replaceState(null,'',next);
}
function chrome(){
 document.documentElement.lang=L?'en':'ru';document.title='Silksong · '+tr('Атлас Фарлума','Pharloom Atlas');
 $('#subtitle').textContent=tr('Атлас Фарлума','Pharloom Atlas');
 $('#acts').innerHTML=[1,2,3].map(a=>btn('act:'+a,actLabel(a),'',act===a?'selected':'')).join('');
 $('#actions').innerHTML=btn('lang',icon('globe',17)+'<span class="'+(!L?'on':'')+'">RU</span><i>/</i><span class="'+(L?'on':'')+'">EN</span>',tr('Переключить язык','Switch language'),'lang')+btn('checklist',icon('checklist',18),tr('Памятка перед актом','Act checklist'))+btn('save',icon('save'),tr('Прогресс','Progress'))+btn('info',icon('info'),tr('О карте и источниках','About & sources'));
 $('#tools').innerHTML=btn('in',icon('plus'),tr('Приблизить','Zoom in'))+'<span id="zoomRead" class="zoom-read">'+zoom.toFixed(1)+'×</span>'+btn('out',icon('minus'),tr('Отдалить','Zoom out'))+btn('fit',icon('fit'),tr('Вся карта','Fit map'))+btn('random-todo',icon('compass',17),tr('Случайная ненайденная цель','Random unmarked target'))+btn('pin-mode',icon('flag',17),tr('Поставить свою метку','Add custom pin'),pinMode?'active':'')+btn('my-pins',icon('list' in glyphs?'list':'checklist',16)+(customPins.length?'<em>'+customPins.length+'</em>':''),tr('Мои метки','My custom pins'),'has-badge');
 $('#layers').innerHTML=['a','q','b','f'].map((t,i)=>btn('layer:'+t,icon(['pin','scroll','bell','gem'][i],17)+(i===2?tr('Колокола','Bells'):tabName(t)),'',vis[t]?'active':'')).join('')+btn('hide-done',icon('eye',16),tr('Скрыть отмеченные на карте','Hide marked on map'),hideDone?'active':'');
 stage.classList.toggle('pinning',pinMode);
 $('#mobile').innerHTML=tabs.map(t=>btn('tab:'+t,icon({a:'map',f:'gem',q:'book'}[t],16)+'<span>'+tabName(t)+'</span><b>'+count(pools[t].filter(eligible))+'</b>')).join('');
 $('#footer').innerHTML=btn('hide',icon('panel',18),tr('Панель','Panel'),'reopen');
 $('#mapimage').setAttribute('href',act===3?'Ruin_Clean.webp':'Clean.webp');
 $('#mapimage').setAttribute('clip-path',act===1?'url(#early)':'none');
 document.body.classList.toggle('hi-contrast',hiContrast);
 stage.setAttribute('aria-label',tr('Карта Фарлума. Стрелки для перемещения, плюс и минус для масштаба.','Pharloom map. Pan with arrows, zoom with plus and minus.'));
}
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
function entry(d){
 const sub=d.area?'<small>'+title(region(d))+'</small>':kind(d)==='a'?'<small>'+tr('Находки: ','Finds: ')+count(finds.filter(f=>f.area===d.id&&eligible(f)))+'</small>':'';
 const miss=missableIds.has(d.id)?'<em class="miss-tag" title="'+tr('Можно пропустить','Missable')+'">!</em>':'';
 const sp=spoilerFree&&!done.has(d.id)&&d.a>1?' spoiler':'';
 return '<div class="entry '+(done.has(d.id)?'done':'')+'">'+btn('open:'+d.id,medal(d)+'<span class="'+sp+'">'+title(d)+miss+sub+'</span>')+btn('mark:'+d.id,'<i>'+(done.has(d.id)?icon('check',15):'')+'</i>',(done.has(d.id)?tr('Снять отметку','Unmark'):tr('Отметить','Mark'))+' · '+title(d),'mark')+'</div>'
}
function list(){
 if(tab==='f')return findList();
 const pool=(tab==='a'?areas:quests).filter(inList).filter(d=>tab==='a'||cat===-1||cat===8&&d.cat!==7||cat===9&&missableIds.has(d.id)||d.cat===cat);
 const match=pool.filter(d=>(!filter||done.has(d.id)===(filter===2))&&normalize([...d.title,...region(d).title].join(' ')).includes(normalize(query)));
 visibleIds=match.map(d=>d.id);
 $('#stat').innerHTML=tr(tab==='a'?'Открыто':'Выполнено',tab==='a'?'Discovered':'Completed')+' <b>'+count(pool)+'</b>';
 $('#meter').style.width=100*pool.filter(d=>done.has(d.id)).length/Math.max(1,pool.length)+'%';
 let html='';
 for(let n=1;n<=act;n++){
  const group=match.filter(d=>d.a===n);
  if(!group.length)continue;
  html+='<div class="hrow">'+actLabel(n)+' · '+[null,tr('Фарлум','Pharloom'),tr('Цитадель Песни','Citadel of Song'),tr('Бездна','Abyss')][n]+'</div>';
  if(tab==='a')html+=group.map(entry).join('');
  else for(const c of [7,0,1,2,3,4,5,6]){
    const sub=group.filter(d=>d.cat===c);
    if(sub.length)html+='<div class="hrow">'+cats[c][L]+'</div>'+sub.map(entry).join('');
  }
 }
 rows.innerHTML=html||'<p class="sub">'+tr('Нет совпадений. Проверь фильтры или выбери более поздний акт.','No matches. Check filters or choose a later act.')+'</p>';
}
const pools={a:areas,q:quests,f:finds},tabs=['a','f','q'];
let group='',place='',result=[],lastGroupScroll=0;
const indexes=new Map(finds.map(d=>[d,normalize([...d.title,...region(d).title,...groups[d.g].slice(0,2)].join(' '))]));
function findList(){
 const term=normalize(query);
 const pool=finds.filter(d=>inList(d)&&(!place||place===d.area)&&(!group||group===d.g)&&indexes.get(d).includes(term));
 result=pool.filter(d=>!filter||done.has(d.id)===(filter===2));
 visibleIds=result.map(d=>d.id);
 $('#stat').innerHTML=tr('Найдено','Found')+' <b>'+count(pool)+'</b>';
 $('#meter').style.width=100*pool.filter(d=>done.has(d.id)).length/Math.max(1,pool.length)+'%';
 const matches=new Map();
 for(const d of result){
  const k=group?d.area:d.g;
  if(!matches.has(k))matches.set(k,[]);
  matches.get(k).push(d)
 }
 const showItems=group||term&&result.length<100;
 let html=group?btn('group:',icon('back',16)+groups[group][L]+' · '+result.length,'','groupBack'):'';
 if(!showItems)html+='<div class="hrow">'+tr('Категории','Categories')+' · '+result.length+'</div>';
 for(const [k,items] of matches){
  const label=group?title(by[k]):groups[k][L];
  if(showItems)html+='<div class="hrow">'+label+'</div>'+items.map(entry).join('');
  else html+=btn('group:'+k,medal(items[0],18)+'<span>'+label+'</span><small>'+count(pool.filter(d=>d.g===k))+'</small>'+icon('next',13),'','findgroup');
 }
 if(!result.length)html+='<p class="sub">'+tr('Ничего не найдено. Измени фильтры или выбери другой акт.','Nothing found. Change filters or try another act.')+'</p>';
 rows.innerHTML=html;
 $('#onMap').innerHTML=icon('map',15)+tr('На карте','On map')+' · '+result.length;
}
function panel(){
 document.body.classList.toggle('wide',hide);
 side.classList.toggle('details',!!selected);
 const head=$('#sideHead');
 if(selected){
  head.innerHTML='<div class="hbar">'+btn('back',icon('back',17)+tr('Назад','Back'))+btn('dismiss',icon('close'),tr('Закрыть','Close'))+'</div>';
  detail();return
 }
 const finder=tab==='f';
 const labels=[tr('Все','All'),tab==='a'?tr('Закрытые','Hidden'):tr('Осталось','To do'),tab==='a'?tr('Открытые','Open'):finder?tr('Найдено','Found'):tr('Готово','Done')];
 const hint=tab==='a'?tr('Поиск локации…','Find an area…'):finder?tr('Предмет, враг, место…','Item, enemy, place…'):tr('Задание или локация…','Quest or area…');
 const option=(value,label,active)=>'<option value="'+value+'" '+(active?'selected':'')+'>'+label+'</option>';
 let options='';
 if(tab==='q')options='<div class="filters"><select id="category" aria-label="'+tr('Тип','Type')+'">'+[-1,7,8,9,0,1,2,3,4,5,6].map(i=>option(i,i===-1?tr('Все типы заданий','All quest types'):i===8?tr('Все просьбы','All wishes'):i===9?tr('Пропускаемые','Missable'):cats[i][L],cat===i)).join('')+'</select></div>';
 if(finder)options='<div class="filters"><select id="place" aria-label="'+tabName('a')+'">'+option('',tr('Все локации','All areas'),!place)+areas.filter(d=>eligible(d)&&finds.some(f=>eligible(f)&&f.area===d.id)).map(d=>option(d.id,title(d),d.id===place)).join('')+'</select><button id="onMap" data-cmd="show"></button></div>';
 const hasFilter=!!(query||filter||cat!==-1||group||place||onlyAct&&act>1);
 const quick='<div class="quick-toggles">'+btn('spoiler',tr('Без спойлеров','Spoiler-free'),'',spoilerFree?'active':'')+btn('contrast',tr('Контраст меток','High contrast pins'),'',hiContrast?'active':'')+(act>1?btn('only-act',tr('Только ','Only ')+actLabel(act),'',onlyAct?'active':''):'')+btn('bulk-mark',tr('Отметить видимые','Mark visible'))+(hasFilter?btn('clear-filters',tr('Сбросить фильтры','Reset filters'),'','reset-f'):'')+'</div>';
 head.innerHTML='<div class="tabs">'+tabs.map(t=>btn('tab:'+t,icon({a:'map',q:'book',f:'gem'}[t],15)+tabName(t),'',tab===t?'active':'')).join('')+btn('hide',icon('close'),tr('Свернуть','Collapse'),'dismiss')+'</div><label class="search">'+icon('search',18)+'<input type="search" placeholder="'+hint+'"></label><div class="stats" id="stat"></div><div class="bar"><i id="meter"></i></div><div class="filters">'+labels.map((n,i)=>btn('filter:'+i,n,'',i===filter?'active':'')).join('')+'</div>'+options+quick;
 const input=$('.search input');input.value=query;
 input.oninput=()=>{query=input.value;list();rows.scrollTop=0;if(finder){vis.f=true;chrome();paint()}};
 if($('#category'))$('#category').onchange=e=>{cat=+e.target.value;list();rows.scrollTop=0};
 if(finder)$('#place').onchange=e=>{place=e.target.value;vis.f=true;list();rows.scrollTop=0;chrome();frameResults()};
 list()
}
function frameResults(smooth=true){
 if(!result.length){paint();return}
 const xs=result.map(d=>d.x),ys=result.map(d=>d.y);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const w=stage.clientWidth,h=stage.clientHeight-(small()?80:74);
 const tz=Math.max(min,Math.min(6,(w-50)/Math.max(1,maxX-minX),(h-50)/Math.max(1,maxY-minY)));
 const tx=(w-(minX+maxX)*tz)/2,ty=(h-(minY+maxY)*tz)/2;
 if(smooth)animateTo(tz,tx,ty);else{zoom=tz;panX=tx;panY=ty;paint()}
}
const guides={
 mask:['Собери четыре осколка, чтобы получить ещё одну маску.','Collect four shards to gain a mask.'],
 spool:['Два фрагмента увеличивают запас шёлка.','Combine two fragments to extend the silk meter.'],
 locket:['Открой меню знаков на скамейке и потрать медальон на закрытую ячейку.','At a bench, use the locket on a locked crest slot.'],
 heart:['Победи босса или взаимодействуй с источником шёлка, чтобы получить шёлковое сердце.','Defeat the guardian or interact with the silk source to claim the Silk Heart.'],
 ability:['Найди святилище или учителя в указанной точке и забери способность или мелодию.','Reach the shrine or teacher at the pin to unlock the ability or melody.'],
 crest:['Осмотри алтарь или тайник в комнате и забери знак или его улучшение.','Inspect the shrine or cache in the room to obtain the crest or upgrade.'],
 tool:['Забери инструмент из тайника, награды за задание или купи у торговца.','Pick up the tool from the cache, quest reward, or merchant stock.'],
 key:['Найди ключ или пропуск на точке и используй его для открытия запертых проходов.','Collect the key or pass at the pin to unlock sealed gates and shortcuts.'],
 upgnail:['Добудь бледное масло или отнеси иглу мастеру для усиления урона.','Obtain the Pale Oil or visit the master to upgrade your needle damage.'],
 kit:['Подбери набор мастера или купи его у торговца, чтобы усилить создание инструментов.','Collect or purchase the Crafting Kit to empower tool crafting.'],
 pouch:['Забери подсумок, чтобы увеличить запас переносимых инструментов.','Collect the Tool Pouch to increase your carried tool capacity.'],
 craftmetal:['Осмотри жилу или тайник у метки — ремесленный металл нужен для крафта инструментов.','Inspect the deposit or cache at the pin — Craftmetal is used for crafting tools.'],
 misc:['Проверь комнату, торговца или дом в звонком городе, чтобы забрать предмет обстановки.','Check the room, merchant, or Bellhome to obtain this upgrade or furnishing.'],
 flea:['Прислушайся к писку. Освободи блоху и проверь караван.','Listen for squeaks. Free the flea and check the caravan.'],
 tradable:['Подбери реликвию в тайнике и отнеси коллекционеру для обмена на награду.','Pick up the relic from the cache and trade it with a collector for rewards.'],
 memento:['Забери сувенир в награду за испытание, задание или скрытое место.','Obtain the memento from a challenge, wish reward, or hidden room.'],
 silkeater:['Проверь кокон и атакуй шелкоеда.','Inspect the cocoon and attack the Silkeater.'],
 cocoon:['Разбей кокон шёлка, чтобы быстро восстановить запас шёлка.','Break the silk cocoon to quickly restore your silk meter.'],
 reelbug:['Возьми удочку. Забрось приманку в воду и вытяни добычу. Отмечено одно из мест ловли этого вида.','Equip the Linecaster. Cast into the water and reel in the catch. This is one fishing area for the species.'],
 rosaryitem:['Подбери нить или ожерелье бусин — их можно разбить или сохранить в инвентаре.','Pick up the rosary string or necklace — keep it safe or break it when needed.'],
 rosary:['Осмотри ниши и уступы возле точки. Ударь по залежи или забери бусины.','Check ledges and alcoves around the pin. Strike the cache or pick up the rosaries.'],
 sharditem:['Подбери связку или ядро осколков панциря в тайнике или с побеждённого врага.','Pick up the shell shard bundle or core from the cache or defeated foe.'],
 shard:['Разбей залежь иглой и подбери выпавшие осколки.','Break the deposit with your needle and collect the shards.'],
 info:['Взаимодействуй с устройством нанизывания, чтобы превратить бусины в нити.','Interact with the string dispenser to convert loose rosaries into strings.'],
 wishitem:['Найди или выбей квестовый предмет в указанной области для сдачи просьбы.','Find or loot the quest item in the marked area to turn in the wish.'],
 wish:['Проверь условия связанной просьбы перед поиском цели.','Check the linked wish before looking for this objective.'],
 maps:['Найди Шакру или стол с картой в этой области и купи/забери карту региона.','Find Shakra or the map table in this area to buy or pick up the region map.'],
 mapitem:['Купи перо или метку у картографа, чтобы автоматически наносить комнаты на карту.','Buy the quill or marker from the cartographer to update your map automatically.'],
 benches:['Сядь на скамейку, чтобы сохранить точку возврата.','Rest on the bench to set your respawn point.'],
 bellway:['Если станция закрыта, проверь механизм оплаты у входа. Позвони в колокол, чтобы вызвать зверя.','If the station is closed, check for a toll near the entrance. Ring the bell to call the beast.'],
 ventrica:['Подойди к терминалу Вентрики и активируй поездку между станциями Цитадели.','Approach the Ventrica terminal and activate fast travel between Citadel stations.'],
 boat:['Спустись к причалу и поговори с лодочником или активируй переправу.','Head down to the dock and speak with the boatman or activate the crossing.'],
 vendor:['Поговори с торговцем и проверь ассортимент. По ходу игры он может измениться.','Talk to the merchant and check their stock. It may change as the story progresses.'],
 npc:['Поговори с персонажем в этой точке; его диалоги и местоположение могут меняться по мере сюжета.','Talk to the character at this spot; their dialogue and location can shift with story progress.'],
 boss:['Подготовь инструменты и скамейку неподалёку: в этой точке ждёт битва с боссом.','Prepare your tools and rest at a nearby bench: a boss encounter awaits here.'],
 arena:['Будь готов к нескольким волнам врагов. Доступ может зависеть от задания.','Prepare for waves of enemies. A quest may be required.'],
 journal:['Победи указанного врага нужное число раз или осмотри объект для записи в журнале.','Defeat the target the required number of times or inspect it to complete the journal entry.'],
 shortcut:['Открой проход с нужной стороны или выполни условие, указанное в названии.','Open the passage from the accessible side or meet the condition in the title.'],
 permFlags:['Взаимодействуй с объектом или выполни скрытое действие в комнате.','Interact with the object or trigger the hidden interaction in the room.'],
 wall:['Проверь ударами иглы стены, пол и потолок рядом с меткой. Некоторые преграды открываются с другой стороны.','Strike nearby walls, floors and ceilings. Some barriers open from the other side.'],
 masked:['Осмотри края комнаты и пройди за передний план. Рядом может быть разрушаемая преграда.','Check the room edges and walk behind the foreground. Look for breakable surfaces nearby.'],
 lever:['Ударь по рычагу или активируй переключатель. Проверь ближайший проход.','Strike the lever or trigger the switch. Check the nearby passage.'],
 gate:['Осмотри замок, рычаг или лифт — проход может открываться ключом или с другой стороны.','Inspect the lock, lever, or lift — the path may require a key or opening from the other side.']
};
const notes={
 steel:['Только в режиме «Стальная душа».','Steel Soul only.'],
 approx:['Примерный ориентир. Точное место внутри комнаты может отличаться.','Approximate position. The exact spot inside the room may differ.'],
 organ:['Метка у входа в орган. Внутри пройди по платформам к арене Фантома.','The pin marks the Exhaust Organ entrance. Follow the platforms inside towards Phantom’s arena.'],
 frontier:['Пограничье на востоке Дальних полей. Поднимись с помощью шёлкового взлёта.','Frontier in the east of Far Fields. Ascend using Silk Soar.'],
 bright:['Ищи в водах Брайтвейна. Нужен шёлковый взлёт.','Fish in Brightvein. Silk Soar is required.'],
 frey:['Проверь у Фрея предметы для обстановки дома.','Check Frey’s home furnishings.'],
 glitch:['Доступ в обычной игре не подтверждён.','Access in regular play is unconfirmed.'],
 travel:['Встреча во время поездки между станциями. Отмечен один из возможных ориентиров.','Encountered while travelling between stations. One possible reference point is shown.']
};
function conditions(d){
 const list=[tr('Доступно с ','Available from ')+actLabel(d.a)];
 if(d.area&&by[d.area])list.push(tr('Область: ','Area: ')+title(by[d.area]));
 if(d.quest&&by[d.quest])list.push(tr('Связано с заданием: «','Linked quest: “')+title(by[d.quest])+tr('»','”'));
 if(d.note==='steel'||d.id==='fj249'||d.id==='q59')list.push(tr('Только в режиме «Стальная душа»','Steel Soul mode only'));
 if(d.note==='frontier'||d.note==='bright')list.push(tr('Требуется «Шёлковый взлёт» (Silk Soar)','Silk Soar ability required'));
 if(d.note==='glitch')list.push(tr('Доступ в обычном прохождении не подтверждён','Access in regular play is unconfirmed'));
 if(d.note==='frey')list.push(tr('Покупается у Фрея для обстановки дома','Purchased from Frey for home furnishings'));
 if(d.g==='reelbug')list.push(tr('Требуется удочка (Linecaster) и вода рядом с точкой','Linecaster and nearby water required'));
 if(['q27','q29','q37','q42','q43','q45','q50'].includes(d.id))list.push(tr('Успеть до перехода в III акт','Must be completed before Act III'));
 if(['q34','q35'].includes(d.id))list.push(tr('В одном прохождении доступна только одна версия пира','Only one version of the feast per run'));
 return list;
}
function nearestUnmarked(d){
 const [mx,my]=point(d,activePoint);
 const near=finds.filter(x=>x!==d&&inList(x)&&!done.has(x.id)).sort((a,b)=>Math.hypot(a.x-mx,a.y-my)-Math.hypot(b.x-mx,b.y-my)).slice(0,5);
 return near.length?'<h3>'+tr('Ближайшие ненайденные','Nearest unmarked')+'</h3>'+near.map(entry).join(''):'';
}
const refPoints=finds.filter(d=>['benches','bellway','ventrica','boat','vendor'].includes(d.g));
function findDetail(d){
 const zone=region(d),status=done.has(d.id),journal=d.g==='journal',need=+d.note.slice(4);
 const dist=r=>Math.hypot(r.x-d.x,r.y-d.y);
 const near=refPoints.filter(r=>r!==d&&r.area===d.area&&r.a<=d.a&&r.note!=='steel').sort((a,b)=>dist(a)-dist(b))[0];
 const origin=near||zone;
 const dx=d.x-origin.x,dy=d.y-origin.y;
 const direction=(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8;
 const compass=tr(['правее','правее и ниже','ниже','левее и ниже','левее','левее и выше','выше','правее и выше'],['right','down and right','down','down and left','left','up and left','up','up and right'])[direction];
 const route=dist(origin)<2.5?tr('Ориентир рядом — ','Nearby landmark — ')+title(origin)+'.':tr('На карте точка '+compass+' метки «'+title(origin)+'».','On the map, look '+compass+' from “'+title(origin)+'”.');
 let lines=routes[d.id]?[routes[d.id][L],route]:[zone.desc[L],route];
 if(notes[d.note])lines.push(notes[d.note][L]);
 if(journal)lines.push(tr('Один из ориентиров для встречи. Место появления зависит от состояния мира.','One encounter landmark. Spawns can depend on world state.'),need?tr('Для записи в журнале нужно победить врага '+need+' раз.','Defeats needed for the journal entry — '+need+'.'):tr('Осмотри объект для записи в журнале.','Inspect the object for its journal entry.'));
 if(d.id==='fj249')lines.push(notes.steel[L]);
 if(d.id==='fj254')lines.push(notes.travel[L]);
 if(guides[d.g])lines.push(guides[d.g][L]);
 if(d.g==='shortcut'&&d.title[1].startsWith('One-Way'))lines.push(tr('Односторонний путь. Направление указано в названии.','One-way passage. Follow the direction in the title.'));
 const related=[zone,near,by[d.quest]].filter(x=>x&&eligible(x));
 const source=journal?'Hunter%27s_Journal_(Silksong)':({mask:'Mask_Shard_(Silksong)',flea:'Flea',spool:'Spool_Fragment',locket:'Memory_Locket',reelbug:'Reelbugs',benches:'Bench_(Silksong)',rosary:'Rosaries',bellway:'Fast_Travel_(Silksong)',ventrica:'Fast_Travel_(Silksong)'})[d.g]||zone.src;
 rows.innerHTML='<article class="detail"><div class="box">'+medal(d,27)+'<div class="sub">'+actLabel(d.a)+' · '+groups[d.g][L]+'</div></div><h2>'+title(d)+'</h2><div class="sub">'+d.title[1-L]+' · '+title(zone)+'</div>'+
 btn('mark:'+d.id,icon(status?'check':'plus',18)+(status?tr('Найдено','Found'):tr('Отметить находку','Mark found')),'','primary '+(status?'done':''))+
 '<div class="box">'+btn('go:0',icon('fit',16)+tr('На карте','Locate'),'','secondary')+btn('similar:'+d.g,icon('layers',16)+tr('Все этого типа','All of this type'),'','secondary')+'</div>'+
 '<h3>'+tr('Как добраться и забрать','How to reach & obtain')+'</h3>'+lines.map((s,i)=>'<p><b>'+(i+1)+'</b>'+s+'</p>').join('')+
 '<h3>'+tr('Условия нахождения и получения','Conditions & requirements')+'</h3>'+conditions(d).map(s=>'<p class="cond">• '+s+'</p>').join('')+
 '<h3>'+tr('Ориентиры и задания','Landmarks & quests')+'</h3>'+related.map(entry).join('')+nearestUnmarked(d)+link('https://hollowknight.wiki/w/'+source,'Hollow Knight Wiki','source')+'</article>'
}
function detail(){
 if(selected.g)return findDetail(selected);
 let d=selected,typ=kind(d),status=done.has(d.id),isQ=typ==='q';
 const related=typ==='a'?[...bells,...quests].filter(x=>x.area===d.id&&eligible(x)):[];
 const loc=isQ?cats[d.cat][L]:typ==='a'?tabName('a'):tr('Святилище','Bellshrine');
 const warnings=[];
 if(['q27','q29','q37','q42','q43','q45','q50'].includes(d.id))warnings.push(tr('Заверши до III акта. Костяная Низина будет разрушена.','Finish before Act III. Bone Bottom will be destroyed.'));
 if(['q34','q35'].includes(d.id))warnings.push(tr('В одном прохождении доступна только одна версия пира.','Only one version of this feast can be completed per run.'));
 if(d.id==='q59')warnings.push(tr('Только в режиме «Стальная душа».','Steel Soul mode only.'));
 if(d.id==='q11')warnings.push(tr('Для подсчёта 17 очков открой таблицу Quest Points по ссылке на вики ниже. Не все задания дают очко.','Use the Quest Points table in the wiki link below for the 17 points. Not every quest gives a point.'));
 const messages=d.desc[L].split(/(?<=\.) (?=[А-ЯЁA-Z])/);
 rows.innerHTML='<article class="detail"><div class="box">'+medal(d,27)+'<div class="sub">'+actLabel(d.a)+' · '+loc+'</div></div><h2>'+title(d)+'</h2><div class="sub">'+d.title[1-L]+'</div>'+warnings.map(t=>'<div class="warn">'+t+'</div>').join('')+'<h3>'+tr(isQ?'Прохождение':'Как добраться',isQ?'Walkthrough':'How to reach')+'</h3>'+messages.map((s,i)=>'<p><b>'+(i+1)+'</b>'+s+'</p>').join('')+
 '<h3>'+tr('Условия','Conditions')+'</h3>'+conditions(d).map(s=>'<p class="cond">• '+s+'</p>').join('')+
 btn('mark:'+d.id,icon(status?'check':'plus',18)+(status?tr(isQ?'Выполнено':typ==='b'?'Активирован':'Открыто',isQ?'Completed':typ==='b'?'Activated':'Discovered'):tr(isQ?'Отметить выполненным':typ==='b'?'Активировать':'Отметить открытой',isQ?'Mark complete':typ==='b'?'Activate':'Mark discovered')),'','primary '+(status?'done':''))+
 '<h3>'+tr('На карте','On the map')+'</h3><div class="box">'+(d.area?btn('open:'+d.area,icon('map',17)+title(region(d)),'','secondary'):'')+(d.pts?.length>1?d.pts.map((_,i)=>btn('go:'+i,icon('pin',15)+(i+1),'','secondary')).join(''):btn('go:0',icon('fit',16)+tr(isQ&&!d.pts.length?'Показать область':'Показать',isQ&&!d.pts.length?'Show area':'Locate'),'','secondary'))+'</div>'+
 (d.shots?.length?'<h3>'+tr('Схемы комнат','Room maps')+'</h3><div class="box">'+d.shots.map((s,i)=>link(s,tr('Схема ','Map ')+(i+1),'shot')).join('')+'</div>':'')+
 link('https://hollowknight.wiki/w/'+d.src,'Hollow Knight Wiki','source')+(typ==='a'?btn('region:'+d.id,icon('gem',16)+tr('Находки здесь','Finds here')+' · '+count(finds.filter(f=>f.area===d.id&&eligible(f))),'','secondary'):'')+(related.length?'<h3>'+tr('В этой области','In this area')+'</h3>'+related.map(entry).join(''):'')+nearestUnmarked(d)+'</article>';
}
function point(d,n=0){return d.pts?.[n]||[region(d).x,region(d).y]}
function cancelAnim(){if(animId){cancelAnimationFrame(animId);animId=0}}
function animateTo(tz,tx,ty,dur=240){
 cancelAnim();
 const sz=zoom,sx=panX,sy=panY,t0=performance.now();
 if(Math.abs(tz-sz)<.001&&Math.abs(tx-sx)<.5&&Math.abs(ty-sy)<.5){zoom=tz;panX=tx;panY=ty;paint();return}
 function step(now){
  const p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);
  zoom=sz+(tz-sz)*e;panX=sx+(tx-sx)*e;panY=sy+(ty-sy)*e;paint();
  if(p<1)animId=requestAnimationFrame(step);else animId=0;
 }
 animId=requestAnimationFrame(step);
}
function reset(smooth=false){
 const w=stage.clientWidth,h=stage.clientHeight,one=act===1;
 const rect=one?[455,377,910,494]:[635,360,1280,act===3?702:610];
 if(act===2)rect[1]=322;
 min=Math.max(.09,Math.min((w-22)/rect[2],(h-(small()?90:110))/rect[3]));
 const tz=min,tx=w/2-rect[0]*tz,ty=h/2-rect[1]*tz-24;
 if(smooth)animateTo(tz,tx,ty);else{cancelAnim();zoom=tz;panX=tx;panY=ty;paint()}
}
function locate(smooth=true){
 const [x,y]=point(selected,activePoint);
 const tz=Math.min(12,Math.max(min*1.4,zoom,selected.g?6:kind(selected)==='a'?2.3:4));
 const tx=stage.clientWidth*.5-x*tz,ty=(stage.clientHeight-(small()&&!hide?side.offsetHeight-45:60))*.48-y*tz;
 if(smooth)animateTo(tz,tx,ty);else{cancelAnim();zoom=tz;panX=tx;panY=ty;paint()}
}
function scale(f,x=stage.clientWidth/2,y=stage.clientHeight/2,smooth=false){
 const z=Math.max(min,Math.min(12,zoom*f)),tx=x-(x-panX)*z/zoom,ty=y-(y-panY)*z/zoom;
 if(smooth)animateTo(z,tx,ty,180);else{cancelAnim();panX=tx;panY=ty;zoom=z;paint()}
}
function paint(){
 const w=stage.clientWidth,h=stage.clientHeight;
 panX=Math.min(w*.88-25*zoom,Math.max(w*.12-(act===1?880:1255)*zoom,panX));
 panY=Math.min(h*.88-(act===1?150:35)*zoom,Math.max(h*.12-(act===3?690:605)*zoom,panY));
 $('#world').style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';
 const zr=$('#zoomRead');if(zr)zr.textContent=zoom.toFixed(1)+'×';
 const heading=$('#mapTitle');
 heading.hidden=!!selected||zoom>min*1.01||panY+[0,148,32,32][act]*zoom<112;
 heading.innerHTML='<div><i></i>✦<i></i></div>'+[null,tr('Фарлум','Pharloom'),tr('Цитадель Песни','Citadel of Song'),tr('Бездна','Abyss')][act];
 // A spatial hash keeps nearby entries selectable even at the smallest scale.
 const points=[],grid=new Map(),labels=[],items=[];
 const browsing=tab==='f',focused=browsing&&(group||query||place||filter);
 const gap=small()?26:22;
 function add(d,n=0){
  if(hideDone&&d!==selected&&done.has(d.id))return;
  const [mx,my]=point(d,n),x=mx*zoom+panX,y=my*zoom+panY;
  if(x<-16||x>w+16||y<-16||y>h+16)return;
  const chosen=selected===d&&n===activePoint;
  const gx=Math.floor(x/gap),gy=Math.floor(y/gap);
  let close=null,best=gap*gap;
  for(let i=gx-1;i<=gx+1;i++)for(let j=gy-1;j<=gy+1;j++){
   const bucket=grid.get(i+':'+j);
   if(!bucket)continue;
   for(const p of bucket){
    const dist=(x-p.x)**2+(y-p.y)**2;
    if(dist<best){close=p;best=dist}
   }
  }
  if(close){
   if(!close.ids.includes(d.id))close.ids.push(d.id);
   return
  }
  const pin={x,y,d,n,chosen,ids:[d.id]};
  const key=gx+':'+gy;
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push(pin);points.push(pin)
 }
 if(selected){
  add(selected,activePoint);
  selected.pts?.forEach((pt,n)=>{if(n!==activePoint)add(selected,n)})
 }
 const showFinds=vis.f&&(forceFinds||browsing||zoom>=1.65||selected?.g);
 $('#layers [data-cmd="layer:f"]').classList.toggle('active',!!showFinds);
 const sources=browsing?[result,bells,quests,areas]:[bells,quests,areas,finds];
 for(const pool of sources){
  if((pool===finds||pool===result)&&!showFinds)continue;
  for(const d of pool){
   if(!inList(d)||d===selected||!vis[kind(d)]||kind(d)==='q'&&!d.pts.length)continue;
   if(d.pts)d.pts.forEach((_,i)=>add(d,i));else add(d)
  }
 }
 for(const {x,y,d,n,chosen,ids} of points){
  const area=kind(d)==='a';
  const tiny=!chosen&&(!area||zoom<.68);
  const dot=!chosen&&d.g&&zoom<2.6&&!focused;
  const label=title(d),half=label.length*3.55+5;
  const quiet=!area||browsing&&vis.f||x-half<0||x+half>w||labels.some(b=>Math.abs(x-b[0])<half+b[2]&&Math.abs(y-b[1])<19)||points.some(b=>Math.abs(x-b.x)<half+8&&Math.abs(y+23-b.y)<17);
  if(!quiet)labels.push([x,y,half]);
  const marked=chosen?done.has(d.id):ids.every(id=>done.has(id));
  const numbered=d===selected&&d.pts?.length>1;
  const cluster=ids.length>1&&!numbered;
  const tip=label+(cluster?'  +'+(ids.length-1):'');
  const badge=numbered?n+1:cluster&&!dot&&(d.g||zoom>1.6||!showFinds)?ids.length:0;
  items.push('<button class="pin '+[tiny?'compact':'',quiet?'quiet':'',dot?'dot':'',chosen?'chosen':'',marked?'checked':''].join(' ')+'" data-pin="'+ids.join(',')+'" data-n="'+n+'" style="left:'+x.toFixed(1)+'px;top:'+y.toFixed(1)+'px;--c:'+col(d)+'" aria-label="'+tip+'"><i>'+(dot?'':icon(marked?'check':ic(d),15))+'</i><span>'+tip+'</span>'+(badge?'<em>'+badge+'</em>':'')+'</button>')
 }
 for(const cp of customPins){
  if(cp.a>act)continue;
  const x=cp.x*zoom+panX,y=cp.y*zoom+panY;
  if(x<-20||x>w+20||y<-20||y>h+20)continue;
  items.push('<button class="pin custom" data-cpin="'+cp.id+'" style="left:'+x.toFixed(1)+'px;top:'+y.toFixed(1)+'px;--c:'+cp.color+'" aria-label="'+cp.label+'"><i>'+icon('flag',13)+'</i><span>'+cp.label+'</span></button>');
 }
 $('#pins').innerHTML=items.join('')
}
function refresh(){chrome();panel();paint();syncHash()}
function openItem(id,n=0,smooth=true){
 if(!selected)prevScroll=rows.scrollTop;
 if(selected&&selected.id!==id)back.push(selected.id);
 selected=by[id];activePoint=n;hide=false;panel();rows.scrollTop=0;locate(smooth);syncHash()
}
function leave(){selected=null;back=[];hide=small();panel();rows.scrollTop=prevScroll;paint();syncHash()}
function modal(content){
 dialog.innerHTML=btn('close',icon('close',18),tr('Закрыть','Close'),'x')+content;
 if(!dialog.open)dialog.showModal()
}
function nearbyModal(ids,mx,my){
 nearbyIds={ids,mx,my};
 modal('<h2>'+tr('Рядом','Nearby')+' · '+ids.length+'</h2><div class="box nearby-actions">'+btn('zoom-cluster:'+mx+','+my,icon('plus',16)+tr('Приблизить участок','Zoom in here'),'','secondary')+'</div><div class="nearby-list">'+ids.map(id=>entry(by[id])).join('')+'</div>');
}
function info(){
 modal('<h2>'+tr('Атлас Фарлума','Pharloom Atlas')+'</h2><p>'+tr('Открой «Находки» и выбери категорию. Фильтры этой вкладки действуют и на карте. Цифра у метки раскрывает соседние точки. В других вкладках находки появляются при приближении. Координаты перенесены со схем сообщества. Акт учитывает область и известные условия. Точки журнала и ловли показывают одно из возможных мест. Счётчики включают альтернативы и разные режимы игры.','Open Finds and select a category. Filters on that tab also apply to the map. Numbered pins reveal nearby entries. On other tabs, zoom in to see finds. Positions are mapped from community data. Acts use area and known requirements. Journal and fishing pins show one possible spot. Counts include alternatives and game modes.')+'</p><p>'+tr('Масштабируй карту колёсиком или двумя пальцами. Приблизь участок, чтобы увидеть соседние метки. Слои внизу включаются независимо.','Use the wheel or pinch to zoom. Zoom closer to reveal nearby pins. Each layer toggles independently.')+'</p><p>'+tr('I акт — выборка ранних областей с карты II акта. В III акте показаны разрушения. Журнал накапливает предыдущие акты, включая пропускаемые и альтернативные просьбы. Не все 85 записей можно закрыть за одно прохождение.','Act I masks later regions on the Act II map. Act III shows the ruined world. The journal keeps earlier acts, including missable and alternate wishes. All 85 entries cannot be cleared in one run.')+'</p><p>'+tr('Значок локации обозначает область или вход. Задания отмечены у цели, заказчика или доски по схемам комнат. Если точку нельзя подтвердить, доступен переход к области.','Area pins indicate a region or an entrance. Quest pins show an objective, giver or board based on room maps. Unverified positions use area links only.')+'</p><p>'+tr('Фанатский проект. Карты и игра','Fan project. Game and maps')+' © Team Cherry. '+link('https://hollowknight.wiki/w/Areas_(Silksong)','Hollow Knight Wiki')+' · '+link('https://hollowknight.wiki/w/Wishes','Wishes')+' · '+link('https://hollowknight.wiki/w/Acts','Acts')+' · '+link('https://scripterswar.com/silksong/map','ScriptersWar · RainingChain & IdoManti')+' · '+link('https://pharloomcalculator.com/','Pharloom Calculator')+' · '+link('https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0')+'</p>')
}
 function myPinsModal(){
 if(!customPins.length){
  modal('<h2>'+tr('Мои метки','My custom pins')+'</h2><p>'+tr('Пока нет своих меток. Нажми правую кнопку мыши по карте (или кнопку с флажком), чтобы поставить заметку.','No custom pins yet. Right-click the map (or tap the flag button) to add a note.')+'</p>');
  return;
 }
 modal('<h2>'+tr('Мои метки','My custom pins')+' · '+customPins.length+'</h2><div class="nearby-list">'+customPins.map(cp=>'<div class="entry"><button type="button" data-cmd="go-cpin:'+cp.id+'"><i class="medal" style="--c:'+cp.color+'">'+icon('flag',16)+'</i><span>'+esc(cp.label)+'<small>'+actLabel(cp.a)+(cp.note?' · '+esc(cp.note):'')+'</small></span></button>'+btn('edit-cpin:'+cp.id,icon('info',15),tr('Изменить','Edit'),'mark')+'</div>').join('')+'</div>');
}
function randomTodo(){
 let pool;
 if(tab==='f')pool=(result.length?result:finds.filter(inList)).filter(d=>!done.has(d.id));
 else pool=(tab==='a'?areas:quests).filter(inList).filter(d=>!done.has(d.id));
 if(!pool.length){toast(tr('Все цели в этом списке уже отмечены!','All items in this list are already marked!'));return}
 const pick=pool[Math.floor(Math.random()*pool.length)];
 openItem(pick.id);
}
function checklist(){
 checklistOpen=true;
 const act1Bells=['b0','b1','b2','b3','b4'].filter(id=>by[id]).map(id=>entry(by[id])).join('');
 const act3Miss=['q27','q29','q37','q42','q43','q45','q50','q11','b5'].filter(id=>by[id]).map(id=>entry(by[id])).join('');
 modal('<h2>'+tr('Памятка перед актом','Act checklist')+'</h2><p>'+tr('Ключевые шаги, которые стоит закрыть до перехода к следующему акту.','Key steps to complete before advancing to the next act.')+'</p><h3>'+tr('Перед II актом · Святилища','Before Act II · Bellshrines')+'</h3>'+act1Bells+'<h3>'+tr('Перед III актом · Точка невозврата','Before Act III · Point of no return')+'</h3><div class="warn" style="margin:6px 0 10px">'+tr('После перехода в III акт Костяная Низина будет разрушена, а связанные просьбы станут недоступны.','Bone Bottom is destroyed in Act III and its wishes become unavailable.')+'</div>'+act3Miss);
}
const pinColors=['#f0cf9f','#ff8585','#9bdf9d','#a8c9ff','#c3a8ff'];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function customPinModal(mx,my,existing=null){
 const curCol=existing?existing.color:pinColors[0];
 modal('<h2>'+(existing?tr('Своя метка','Custom pin'):tr('Новая метка','New custom pin'))+'</h2><form id="pinForm" class="pin-form"><label class="sub">'+tr('Название','Title')+'<input id="cpLabel" required maxlength="60" value="'+esc(existing?existing.label:'')+'" placeholder="'+tr('Например: Запертая дверь','e.g. Locked door')+'"></label><label class="sub">'+tr('Заметка','Note')+'<textarea id="cpNote" rows="2" maxlength="200" placeholder="'+tr('Необязательно…','Optional…')+'">'+esc(existing?existing.note||'':'')+'</textarea></label><div class="swatches">'+pinColors.map(c=>'<button type="button" class="swatch '+(c===curCol?'on':'')+'" data-col="'+c+'" style="background:'+c+'" aria-label="'+c+'"></button>').join('')+'</div><div class="box" style="margin-top:14px"><button type="submit" class="primary" style="flex:1;width:auto">'+tr('Сохранить','Save')+'</button>'+(existing?btn('del-cpin:'+existing.id,tr('Удалить','Delete'),'','danger'):'')+'</div></form>');
 let chosenCol=curCol;
 dialog.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{chosenCol=b.dataset.col;dialog.querySelectorAll('.swatch').forEach(x=>x.classList.toggle('on',x===b))});
 $('#pinForm').onsubmit=e=>{
  e.preventDefault();
  const label=$('#cpLabel').value.trim(),note=$('#cpNote').value.trim();
  if(!label)return;
  if(existing){existing.label=label;existing.note=note;existing.color=chosenCol}
  else customPins.push({id:'c'+Date.now().toString(36),x:+mx.toFixed(2),y:+my.toFixed(2),a:act,label,note,color:chosenCol});
  pinMode=false;persist();refresh();dialog.close();toast(tr('Метка сохранена','Pin saved'));
 };
 $('#cpLabel').focus();
}
function backup(){
 const keyGroups=['mask','spool','locket','flea','journal'];
 const keyBars=keyGroups.map(g=>{
  const list=finds.filter(d=>d.g===g),got=list.filter(d=>done.has(d.id)).length;
  return '<div class="prog-row"><div class="stats"><span>'+groups[g][L]+'</span><b>'+got+' / '+list.length+'</b></div><div class="bar"><i style="width:'+100*got/Math.max(1,list.length)+'%"></i></div></div>';
 }).join('');
 const recentHtml=recentDone.length?'<h3>'+tr('Последние отметки','Recent activity')+'</h3><div class="recent-list">'+recentDone.map(r=>'<div class="entry"><button type="button" data-cmd="open:'+r.id+'">'+medal(by[r.id],16)+'<span>'+title(by[r.id])+'<small>'+new Date(r.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</small></span></button></div>').join('')+'</div>':'';
 modal('<h2>'+tr('Мой прогресс','My progress')+'</h2><p>'+tr('Отметки хранятся в этом браузере. Для переноса на другое устройство сохрани файл и открой его там. Импорт добавит отметки к имеющимся.','Marks are stored in this browser. Export a file to move them to another device. Import merges marks with existing progress.')+'</p>'+[areas,quests.filter(d=>d.cat!==7),quests.filter(d=>d.cat===7),bells,finds].map((pool,i)=>'<div class="stats">'+[tabName('a'),tr('Просьбы','Wishes'),tr('Сюжет','Story'),tr('Колокола','Bells'),tabName('f')][i]+'<b>'+count(pool)+'</b></div>').join('')+'<h3>'+tr('Ключевые сборы','Key collectibles')+'</h3>'+keyBars+recentHtml+'<div class="box" style="margin-top:16px">'+btn('export',tr('Сохранить файл','Export file'))+btn('import',tr('Загрузить','Import'))+btn('reset-progress',resetArmed?tr('Точно сбросить?','Confirm reset?'):tr('Сбросить','Reset'),'','danger '+(resetArmed?'armed':''))+'</div>')
}
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>50000)throw Error();
  const data=JSON.parse(await f.text());
  if(data.atlas!==1||!Array.isArray(data.done)||data.done.some(k=>typeof k!=='string'||!Object.hasOwn(by,k)))throw Error();
  data.done.forEach(k=>done.add(k));
  if(Array.isArray(data.pins)){
   const have=new Set(customPins.map(p=>p.id));
   data.pins.forEach(p=>{if(p&&typeof p.id==='string'&&!have.has(p.id)&&typeof p.x==='number'&&typeof p.y==='number'&&typeof p.label==='string')customPins.push(p)});
  }
  persist();refresh();backup()
 }catch{dialog.close();toast(tr('Файл прогресса не распознан','Invalid progress file'))}
 e.target.value=''
};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{nearbyIds=null;checklistOpen=false;resetArmed=false};
document.addEventListener('click',e=>{
 const cp=e.target.closest('[data-cpin]');
 if(cp){
  const item=customPins.find(x=>x.id===cp.dataset.cpin);
  if(item)customPinModal(item.x,item.y,item);
  return
 }
 const p=e.target.closest('[data-pin]');
 if(p){
  const ids=p.dataset.pin.split(','),first=by[ids[0]],[mx,my]=point(first,+p.dataset.n);
  if(ids.length===1)openItem(ids[0],+p.dataset.n);
  else nearbyModal(ids,mx,my);
  return
 }
 const button=e.target.closest('[data-cmd]');if(!button)return;
 const [cmd,val]=button.dataset.cmd.split(':'),top=rows.scrollTop;
 switch(cmd){
  case 'act':act=+val;group=place='';lastGroupScroll=0;selected=null;query='';back=[];filter=0;cat=-1;onlyAct=false;hide=small();persist();chrome();panel();rows.scrollTop=0;reset(true);syncHash();break;
  case 'lang':L=1-L;persist();refresh();rows.scrollTop=top;break;
  case 'tab':
   if(tab!==val||val!=='f'){filter=0;cat=-1;query=group=place='';lastGroupScroll=0}
   tab=val;if(tab==='f')vis.f=true;
   selected=null;back=[];hide=false;refresh();rows.scrollTop=0;break;
  case 'similar':case 'region':
   selected=null;back=[];tab='f';vis.f=true;query='';filter=0;
   group=cmd==='similar'?val:'';place=cmd==='region'?val:'';lastGroupScroll=0;
   refresh();rows.scrollTop=0;frameResults();break;
  case 'group':
   if(val)lastGroupScroll=top;
   group=val;vis.f=true;refresh();rows.scrollTop=val?0:lastGroupScroll;frameResults();break;
  case 'show':
   vis.f=true;hide=small();chrome();panel();frameResults();syncHash();break;
  case 'hide':{const w=stage.clientWidth;hide=!hide;panel();if(!small()){if(zoom<=min*1.01)reset(true);else{panX+=(stage.clientWidth-w)/2;paint()}}break}
  case 'dismiss':leave();break;
  case 'back':if(back.length){const id=back.pop();selected=by[id];activePoint=0;panel();rows.scrollTop=0;locate();syncHash()}else leave();break;
  case 'mark':
   trackDone(val,!done.has(val));
   persist();refresh();rows.scrollTop=top;
   if(dialog.open){
    if(nearbyIds)nearbyModal(nearbyIds.ids,nearbyIds.mx,nearbyIds.my);
    else if(checklistOpen)checklist();
    else dialog.close();
   }
   break;
  case 'bulk-mark':{
   if(!visibleIds.length)return;
   const allMarked=visibleIds.every(id=>done.has(id));
   visibleIds.forEach(id=>trackDone(id,!allMarked));
   persist();refresh();rows.scrollTop=top;
   toast(allMarked?tr('Отметки сняты: ','Unmarked: ')+visibleIds.length:tr('Отмечено: ','Marked: ')+visibleIds.length);
   break;
  }
  case 'contrast':hiContrast=!hiContrast;persist();chrome();panel();break;
  case 'hide-done':hideDone=!hideDone;persist();chrome();paint();break;
  case 'spoiler':spoilerFree=!spoilerFree;persist();panel();break;
  case 'only-act':onlyAct=!onlyAct;panel();paint();break;
  case 'clear-filters':query='';filter=0;cat=-1;group='';place='';onlyAct=false;refresh();rows.scrollTop=0;break;
  case 'random-todo':randomTodo();break;
  case 'my-pins':myPinsModal();break;
  case 'go-cpin':{
   const cp=customPins.find(x=>x.id===val);if(!cp)return;
   dialog.close();
   if(cp.a>act){act=cp.a;persist();chrome();panel()}
   const tz=Math.min(12,Math.max(zoom,4.5));
   animateTo(tz,stage.clientWidth*.5-cp.x*tz,(stage.clientHeight-(small()&&!hide?side.offsetHeight-45:60))*.48-cp.y*tz);
   break;
  }
  case 'edit-cpin':{
   const cp=customPins.find(x=>x.id===val);if(cp)customPinModal(cp.x,cp.y,cp);
   break;
  }
  case 'pin-mode':pinMode=!pinMode;chrome();if(pinMode)toast(tr('Нажми на карту, чтобы поставить метку (или ПКМ)','Tap the map to place a pin (or right-click)'));break;
  case 'del-cpin':customPins=customPins.filter(x=>x.id!==val);persist();refresh();dialog.close();toast(tr('Метка удалена','Pin deleted'));break;
  case 'checklist':checklist();break;
  case 'zoom-cluster':{
   const [mx,my]=val.split(',').map(Number);
   dialog.close();
   const tz=Math.min(12,Math.max(zoom*2.2,5.5));
   animateTo(tz,stage.clientWidth*.5-mx*tz,(stage.clientHeight-(small()&&!hide?side.offsetHeight-45:60))*.48-my*tz);
   break;
  }
  case 'reset-progress':
   if(!resetArmed){resetArmed=true;backup();return}
   resetArmed=false;done.clear();recentDone=[];persist();refresh();backup();toast(tr('Прогресс сброшен','Progress reset'));
   break;
  case 'filter':filter=+val;if(tab==='f')vis.f=true;refresh();rows.scrollTop=0;break;
  case 'go':activePoint=+val;if(small()){hide=true;panel()}locate();break;
  case 'open':dialog.close();openItem(val);break;
  case 'layer':
   if(val==='f'){
    forceFinds=!(vis.f&&(forceFinds||tab==='f'||zoom>=1.65||selected?.g));
    vis.f=forceFinds
   }else vis[val]=!vis[val];
   chrome();paint();
   break;
  case 'in':scale(1.35,stage.clientWidth/2,stage.clientHeight/2,true);break;
  case 'out':scale(1/1.35,stage.clientWidth/2,stage.clientHeight/2,true);break;
  case 'fit':if(selected)leave();reset(true);break;
  case 'info':info();break;
  case 'save':backup();break;
  case 'close':dialog.close();break;
  case 'export':{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({atlas:1,done:[...done],pins:customPins})],{type:'application/json'}));a.download='pharloom.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);break
  }
  case 'import':$('#file').click();break;
 }
});
const fingers=new Map();
function coords(e){const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
stage.onwheel=e=>{e.preventDefault();cancelAnim();scale(Math.exp(-Math.max(-300,Math.min(300,e.deltaY))*.0017),...coords(e))};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let moved=false,start;
stage.onpointerdown=e=>{
 if(e.button!==0)return;
 cancelAnim();
 const pt=coords(e);
 if(!fingers.size){start=pt;moved=false}
 fingers.set(e.pointerId,pt);
 if(!e.target.closest('button'))stage.setPointerCapture(e.pointerId)
};
stage.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return;
 const cur=coords(e);
 if(!moved&&dist(start,cur)<4&&fingers.size===1)return;
 moved=true;if(!stage.hasPointerCapture(e.pointerId))stage.setPointerCapture(e.pointerId);
 const other=[...fingers].find(([id])=>id!==e.pointerId)?.[1];fingers.set(e.pointerId,cur);
 if(other){
  panX+=(cur[0]-old[0])/2;panY+=(cur[1]-old[1])/2;
  scale(dist(other,cur)/Math.max(1,dist(other,old)),(cur[0]+other[0])/2,(cur[1]+other[1])/2)
 }else{panX+=cur[0]-old[0];panY+=cur[1]-old[1];paint()}
};
stage.onpointerup=stage.onpointercancel=e=>fingers.delete(e.pointerId);
stage.addEventListener('click',e=>{
 if(moved&&e.detail){e.stopPropagation();return}
 if(pinMode&&!e.target.closest('button')){
  const [cx,cy]=coords(e);
  customPinModal((cx-panX)/zoom,(cy-panY)/zoom);
  return
 }
 if(!e.target.closest('button')&&(selected||small()&&!hide))leave()
},true);
stage.oncontextmenu=e=>{
 if(e.target.closest('button'))return;
 e.preventDefault();
 const [cx,cy]=coords(e);
 customPinModal((cx-panX)/zoom,(cy-panY)/zoom);
};
stage.ondblclick=e=>{if(!e.target.closest('button'))scale(1.8,...coords(e))};
document.onkeydown=e=>{
 if(dialog.open)return;
 if(e.target.matches('input')){
  if(e.key==='Escape'){if(query){query='';e.target.value='';list();paint()}else e.target.blur()}
  return
 }
 if(e.target.matches('select'))return;
 if(e.key==='/'){
  e.preventDefault();
  if(selected)leave();
  if(hide){hide=false;panel()}
  $('.search input')?.focus();
  return
 }
 if(e.key==='Escape'){if(!selected&&tab==='f'&&group&&!hide)$('.groupBack').click();else leave()}
 if(['+','='].includes(e.key))scale(1.3,stage.clientWidth/2,stage.clientHeight/2,true);
 if(e.key==='-')scale(1/1.3,stage.clientWidth/2,stage.clientHeight/2,true);
 if(e.key==='0')reset(true);
 if(e.key.startsWith('Arrow')){cancelAnim();panX+=e.key==='ArrowLeft'?55:e.key==='ArrowRight'?-55:0;panY+=e.key==='ArrowUp'?55:e.key==='ArrowDown'?-55:0;paint()}
};
let seed=27;function rand(){return (seed=seed*16807%2147483647)/2147483647}
$('#stars').innerHTML=Array.from({length:230},()=>'<b style="left:'+rand()*100+'%;top:'+rand()*100+'%;opacity:'+(.08+rand()*.6)+';transform:scale('+(.25+rand()*.96)+')"></b>').join('')+'<svg viewBox="0 0 1200 800" preserveAspectRatio="none" fill="none" stroke="#a78799" stroke-width=".8">'+Array.from({length:8},(_,i)=>'<path d="M'+(680+i*52)+' -50 Q 1110 '+(105+i*30)+' 1250 '+(355+i*40)+' M-20 '+(330+i*44)+' Q 210 720 '+(660+i*60)+' 850"/>').join('')+'</svg>';
let wasSmall=small();
window.onresize=()=>{
 if(wasSmall!==small()){wasSmall=small();hide=small()&&!selected;panel()}
 if(document.activeElement?.tagName==='INPUT')return;
 if(selected)locate();else reset()
};
(function initFromHash(){
 const p=new URLSearchParams(location.hash.slice(1));
 const ha=+p.get('act');if([1,2,3].includes(ha))act=ha;
 const itemId=p.get('item');
 if(itemId&&by[itemId]){
  if(by[itemId].a>act)act=by[itemId].a;
  chrome();selected=by[itemId];hide=false;panel();reset(false);locate(false);
  return;
 }
 const ht=p.get('tab');if(tabs.includes(ht))tab=ht;
 const hg=p.get('group');if(tab==='f'&&hg&&groups[hg])group=hg;
 const hp=p.get('place');if(tab==='f'&&hp&&by[hp]&&eligible(by[hp]))place=hp;
 chrome();panel();
 if(tab==='f'&&(group||place))frameResults(false);else reset(false);
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
