'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'),side=$('#side'),rows=$('#rows'),dialog=$('#dialog'),key='pharloom.atlas.v1';
const all=[...areas,...quests,...bells],by=Object.fromEntries(all.map(d=>[d.id,d]));
const colors={leaf:'#9bdf9d',home:'#f0cf9f',skull:'#eee3cd',fire:'#ffad70',wind:'#cedf85',blades:'#ff8585',moon:'#96dbdf',bell:'#ffce79',spiral:'#e2a386',peak:'#a8c9ff',weave:'#c3a8ff',drop:'#83bddc',tower:'#edca81',gate:'#efd9a4',cog:'#edd58f',book:'#fbb877',crown:'#d7c4ff',wave:'#7de0e3',scroll:'#ff95a6'};
const cats=[['Странствия','Wayfarer'],['Сбор','Gather'],['Охота','Hunt'],['Большая охота','Grand Hunt'],['Пожертвования','Donate'],['Доставки','Delivery'],['Особые','Unique'],['Сюжет','Story']];
const mq=matchMedia('(max-width:820px)'),small=()=>mq.matches;
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let L=saved.lang===1?1:0, act=[1,2,3].includes(saved.act)?saved.act:1,done=new Set((Array.isArray(saved.done)?saved.done:[]).filter(id=>by[id])),tab='a',selected=null,hide=small(),filter=0,cat=-1,query='',panX=0,panY=0,zoom=1,min=1,activePoint=0,back=[],prevScroll=0;
const vis={a:true,q:false,b:false},tr=(r,e)=>L?e:r,title=d=>d.title[L],region=d=>by[d.area]||d,actLabel=a=>tr('Акт ','Act ')+['','I','II','III'][a],tabName=t=>t==='a'?tr('Локации','Areas'):tr('Задания','Quests'),eligible=d=>d.a<=act,kind=d=>d.cat==null?d.id[0]:'q',ic=d=>d.ic||(d.cat===7?'crown':'scroll'),col=d=>colors[ic(d)],count=list=>list.filter(d=>done.has(d.id)).length+' / '+list.length;
const btn=(cmd,inner,tip='',cls='')=>'<button type="button" data-cmd="'+cmd+'" class="'+cls+'"'+(tip?' title="'+tip+'" aria-label="'+tip+'"':'')+'>'+inner+'</button>';
const link=(url,txt,cls='')=>'<a class="'+cls+'" href="'+url+'" rel="noopener noreferrer" target="_blank">'+txt+' '+icon('out',14)+'</a>';
const medal=(d,size=20)=>'<i class="medal" style="--c:'+col(d)+'">'+icon(ic(d),size)+'</i>';
let timer;
function toast(t){$('#notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3500)}
function persist(){try{localStorage.setItem(key,JSON.stringify({lang:L,act,done:[...done]}))}catch{toast(tr('Хранилище недоступно. Экспортируй прогресс.','Storage unavailable. Export your progress.'))}}
function chrome(){
 document.documentElement.lang=L?'en':'ru';document.title='Silksong · '+tr('Атлас Фарлума','Pharloom Atlas');
 $('#subtitle').textContent=tr('Атлас Фарлума','Pharloom Atlas');
 $('#acts').innerHTML=[1,2,3].map(a=>btn('act:'+a,actLabel(a),'',act===a?'selected':'')).join('');
 $('#actions').innerHTML=btn('lang',icon('globe',17)+'<span class="'+(!L?'on':'')+'">RU</span><i>/</i><span class="'+(L?'on':'')+'">EN</span>',tr('Переключить язык','Switch language'),'lang')+btn('save',icon('save'),tr('Прогресс','Progress'))+btn('info',icon('info'),tr('О карте и источниках','About & sources'));
 $('#tools').innerHTML=btn('in',icon('plus'),tr('Приблизить','Zoom in'))+btn('out',icon('minus'),tr('Отдалить','Zoom out'))+btn('fit',icon('fit'),tr('Вся карта','Fit map'));
 $('#layers').innerHTML=['a','q','b'].map((t,i)=>btn('layer:'+t,icon(['pin','scroll','bell'][i],17)+(i===2?tr('Колокола','Bells'):tabName(t)),'',vis[t]?'active':'')).join('');
 $('#mobile').innerHTML=['a','q'].map(t=>btn('tab:'+t,icon(t==='a'?'map':'book',18)+tabName(t)+' <b>'+count((t==='a'?areas:quests).filter(eligible))+'</b>')).join('');
 $('#footer').innerHTML=btn('hide',icon('panel',18),tr('Панель','Panel'),'reopen');
 $('#mapimage').setAttribute('href',act===3?'Ruin_Clean.webp':'Clean.webp');
 $('#mapimage').setAttribute('clip-path',act===1?'url(#early)':'none');
 stage.setAttribute('aria-label',tr('Карта Фарлума. Стрелки для перемещения, плюс и минус для масштаба.','Pharloom map. Pan with arrows, zoom with plus and minus.'));
}
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
function entry(d){
 return '<div class="entry '+(done.has(d.id)?'done':'')+'">'+btn('open:'+d.id,medal(d)+'<span>'+title(d)+(d.area?'<small>'+title(region(d))+'</small>':'')+'</span>')+btn('mark:'+d.id,'<i>'+(done.has(d.id)?icon('check',15):'')+'</i>',(done.has(d.id)?tr('Снять отметку','Unmark'):tr('Отметить','Mark'))+' · '+title(d),'mark')+'</div>'
}
function list(){
 const pool=(tab==='a'?areas:quests).filter(eligible).filter(d=>tab==='a'||cat===-1||cat===8&&d.cat!==7||d.cat===cat);
 const match=pool.filter(d=>(!filter||done.has(d.id)===(filter===2))&&normalize([...d.title,...region(d).title].join(' ')).includes(normalize(query)));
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
function panel(){
 document.body.classList.toggle('wide',hide);
 side.classList.toggle('details',!!selected);
 const head=$('#sideHead');
 if(selected){
  head.innerHTML='<div class="hbar">'+btn('back',icon('back',17)+tr('Назад','Back'))+btn('dismiss',icon('close'),tr('Закрыть','Close'))+'</div>';
  detail();return
 }
 head.innerHTML='<div class="tabs">'+['a','q'].map(t=>btn('tab:'+t,icon(t==='a'?'map':'book',18)+tabName(t),'',tab===t?'active':'')).join('')+btn('hide',icon('close'),tr('Свернуть','Collapse'),'dismiss')+'</div><label class="search">'+icon('search',18)+'<input type="search" placeholder="'+(tab==='a'?tr('Поиск локации…','Find an area…'):tr('Задание или локация…','Quest or area…'))+'"></label><div class="stats" id="stat"></div><div class="bar"><i id="meter"></i></div><div class="filters">'+[tr('Все','All'),tr(tab==='a'?'Закрытые':'Осталось',tab==='a'?'Hidden':'To do'),tr(tab==='a'?'Открытые':'Готово',tab==='a'?'Open':'Done')].map((n,i)=>btn('filter:'+i,n,'',i===filter?'active':'')).join('')+'</div>'+(tab==='q'?'<div class="filters"><select id="category" aria-label="'+tr('Тип','Type')+'">'+[-1,7,8,0,1,2,3,4,5,6].map(i=>'<option value="'+i+'" '+(cat===i?'selected':'')+'>'+(i===-1?tr('Все типы заданий','All quest types'):i===8?tr('Все просьбы','All wishes'):cats[i][L])+'</option>').join('')+'</select></div>':'');
 const input=$('.search input');input.value=query;input.oninput=()=>{query=input.value;list();rows.scrollTop=0};
 if($('#category'))$('#category').onchange=e=>{cat=+e.target.value;list();rows.scrollTop=0};
 list()
}
function detail(){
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
 btn('mark:'+d.id,icon(status?'check':'plus',18)+(status?tr(isQ?'Выполнено':typ==='b'?'Активирован':'Открыто',isQ?'Completed':typ==='b'?'Activated':'Discovered'):tr(isQ?'Отметить выполненным':typ==='b'?'Активировать':'Отметить открытой',isQ?'Mark complete':typ==='b'?'Activate':'Mark discovered')),'','primary '+(status?'done':''))+
 '<h3>'+tr('На карте','On the map')+'</h3><div class="box">'+(d.area?btn('open:'+d.area,icon('map',17)+title(region(d)),'','secondary'):'')+(d.pts?.length>1?d.pts.map((_,i)=>btn('go:'+i,icon('pin',15)+(i+1),'','secondary')).join(''):btn('go:0',icon('fit',16)+tr(isQ&&!d.pts.length?'Показать область':'Показать',isQ&&!d.pts.length?'Show area':'Locate'),'','secondary'))+'</div>'+
 (d.shots?.length?'<h3>'+tr('Схемы комнат','Room maps')+'</h3><div class="box">'+d.shots.map((s,i)=>link(s,tr('Схема ','Map ')+(i+1),'shot')).join('')+'</div>':'')+
 link('https://hollowknight.wiki/w/'+d.src,'Hollow Knight Wiki','source')+(related.length?'<h3>'+tr('В этой области','In this area')+'</h3>'+related.map(entry).join(''):'')+'</article>';
}
function point(d,n=0){return d.pts?.[n]||[region(d).x,region(d).y]}
function reset(){
 const w=stage.clientWidth,h=stage.clientHeight,one=act===1;
 const rect=one?[455,377,910,494]:[635,360,1280,act===3?702:610];
 if(act===2)rect[1]=322;
 min=Math.max(.09,Math.min((w-22)/rect[2],(h-(small()?90:110))/rect[3]));
 zoom=min;panX=w/2-rect[0]*zoom;panY=h/2-rect[1]*zoom-24;
 paint()
}
function locate(){
 const [x,y]=point(selected,activePoint);
 zoom=Math.min(7,Math.max(min*1.4,zoom,kind(selected)==='a'?2.3:4));
 panX=stage.clientWidth*.5-x*zoom;panY=(stage.clientHeight-(small()&&!hide?side.offsetHeight-45:60))*.48-y*zoom;
 paint()
}
function scale(f,x=stage.clientWidth/2,y=stage.clientHeight/2){
 const z=Math.max(min,Math.min(12,zoom*f));panX=x-(x-panX)*z/zoom;panY=y-(y-panY)*z/zoom;zoom=z;paint()
}
function paint(){
 const w=stage.clientWidth,h=stage.clientHeight;
 panX=Math.min(w*.88-25*zoom,Math.max(w*.12-(act===1?880:1255)*zoom,panX));
 panY=Math.min(h*.88-(act===1?150:35)*zoom,Math.max(h*.12-(act===3?690:605)*zoom,panY));
 $('#world').style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';
 const heading=$('#mapTitle');
 heading.hidden=!!selected||zoom>min*1.01||panY+[0,148,32,32][act]*zoom<112;
 heading.innerHTML='<div><i></i>✦<i></i></div>'+[null,tr('Фарлум','Pharloom'),tr('Цитадель Песни','Citadel of Song'),tr('Бездна','Abyss')][act];
 const points=[],used=[],labels=[],items=[];
 function add(d,n=0){
  const [mx,my]=point(d,n),x=mx*zoom+panX,y=my*zoom+panY;
  if(x<-30||x>w+30||y<-34||y>h+34)return;
  const chosen=selected===d&&n===activePoint;
  const duplicate=points.find(p=>Math.abs(x-p.x)<1&&Math.abs(y-p.y)<1);
  if(duplicate){if(!duplicate.chosen)duplicate.ids.push(d.id);return}
  const tiny=zoom<.74||kind(d)!=='a'&&!chosen;
  const size=tiny?32:43;
  if(!chosen&&used.some(b=>Math.hypot(x-b[0],y-b[1])<(size+b[2])*.48))return;
  used.push([x,y,size]);points.push({x,y,d,n,tiny,chosen,ids:[d.id]})
 }
 if(selected){
  add(selected,activePoint);
  selected.pts?.forEach((pt,n)=>{if(n!==activePoint)add(selected,n)})
 }
 for(const t of [bells,quests,areas])for(const d of t){
  if(!eligible(d)||d===selected||!vis[kind(d)]||kind(d)==='q'&&!d.pts.length)continue;
  if(d.pts)d.pts.forEach((_,i)=>add(d,i));else add(d)
 }
 for(const p of points){
  const {x,y,d,n,tiny,chosen,ids}=p;
  const label=title(d),half=label.length*3.85+9;
  const quiet=tiny&&(!small()||kind(d)!=='a')||x-half<0||x+half>w||labels.some(b=>Math.abs(x-b[0])<half+b[2]&&Math.abs(y-b[1])<25)||used.some(b=>Math.abs(x-b[0])<half+20&&Math.abs(y+38-b[1])<31);
  if(!quiet)labels.push([x,y,half]);
  const marked=done.has(d.id);const numbered=d===selected&&d.pts?.length>1;
  items.push('<button class="pin '+(tiny?'compact ':'')+(quiet?'quiet ':'')+(chosen?'chosen ':'')+(marked?'checked':'')+'" data-pin="'+ids.join(',')+'" data-n="'+n+'" style="left:'+x+'px;top:'+y+'px;--c:'+col(d)+'" aria-label="'+label+'" title="'+label+'"><i>'+icon(marked?'check':ic(d),21)+'</i><span>'+label+'</span>'+(numbered?'<em>'+(n+1)+'</em>':ids.length>1?'<em>'+ids.length+'</em>':'')+'</button>')
 }
 $('#pins').innerHTML=items.join('')
}
function refresh(){chrome();panel();paint()}
function openItem(id,n=0){
 if(!selected)prevScroll=rows.scrollTop;
 if(selected&&selected.id!==id)back.push(selected.id);
 selected=by[id];activePoint=n;hide=false;panel();rows.scrollTop=0;locate()
}
function leave(){selected=null;back=[];hide=small();panel();rows.scrollTop=prevScroll;paint()}
function modal(content){
 dialog.innerHTML=btn('close',icon('close',18),tr('Закрыть','Close'),'x')+content;
 if(!dialog.open)dialog.showModal()
}
function info(){
 modal('<h2>'+tr('Атлас Фарлума','Pharloom Atlas')+'</h2><p>'+tr('Масштабируй карту колёсиком или двумя пальцами. Приблизь участок, чтобы увидеть соседние метки. Слои внизу включаются независимо.','Use the wheel or pinch to zoom. Zoom closer to reveal nearby pins. Each layer toggles independently.')+'</p><p>'+tr('I акт — выборка ранних областей с карты II акта. В III акте показаны разрушения. Журнал накапливает предыдущие акты, включая пропускаемые и альтернативные просьбы. Не все 85 записей можно закрыть за одно прохождение.','Act I masks later regions on the Act II map. Act III shows the ruined world. The journal keeps earlier acts, including missable and alternate wishes. All 85 entries cannot be cleared in one run.')+'</p><p>'+tr('Значок локации обозначает область или вход. Задания отмечены у цели, заказчика или доски по схемам комнат. Если точку нельзя подтвердить, доступен переход к области.','Area pins indicate a region or an entrance. Quest pins show an objective, giver or board based on room maps. Unverified positions use area links only.')+'</p><p>'+tr('Фанатский проект. Карты и игра','Fan project. Game and maps')+' © Team Cherry. '+link('https://hollowknight.wiki/w/Areas_(Silksong)','Hollow Knight Wiki')+' · '+link('https://hollowknight.wiki/w/Wishes','Wishes')+' · '+link('https://hollowknight.wiki/w/Acts','Acts')+' · '+link('https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0')+'</p>')
}
function backup(){
 modal('<h2>'+tr('Мой прогресс','My progress')+'</h2><p>'+tr('Отметки хранятся в этом браузере. Для переноса на другое устройство сохрани файл и открой его там. Импорт добавит отметки к имеющимся.','Marks are stored in this browser. Export a file to move them to another device. Import merges marks with existing progress.')+'</p>'+[areas,quests.filter(d=>d.cat!==7),quests.filter(d=>d.cat===7),bells].map((pool,i)=>'<div class="stats">'+[tabName('a'),tr('Просьбы','Wishes'),tr('Сюжет','Story'),tr('Колокола','Bells')][i]+'<b>'+count(pool)+'</b></div>').join('')+'<div class="box">'+btn('export',tr('Сохранить файл','Export file'))+btn('import',tr('Загрузить','Import'))+'</div>')
}
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>50000)throw Error();
  const data=JSON.parse(await f.text());
  if(data.atlas!==1||!Array.isArray(data.done)||data.done.some(k=>typeof k!=='string'||!Object.hasOwn(by,k)))throw Error();
  data.done.forEach(k=>done.add(k));persist();refresh();backup()
 }catch{dialog.close();toast(tr('Файл прогресса не распознан','Invalid progress file'))}
 e.target.value=''
};
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-pin]');
 if(p){
  const ids=p.dataset.pin.split(',');
  if(ids.length===1)openItem(ids[0],+p.dataset.n);
  else modal('<h2>'+tr('В этой точке','At this point')+'</h2>'+ids.map(id=>entry(by[id])).join(''));
  return
 }
 const button=e.target.closest('[data-cmd]');if(!button)return;
 const [cmd,val]=button.dataset.cmd.split(':'),top=rows.scrollTop;
 switch(cmd){
  case 'act':act=+val;selected=null;query='';back=[];filter=0;cat=-1;hide=small();persist();chrome();panel();rows.scrollTop=0;reset();break;
  case 'lang':L=1-L;persist();refresh();rows.scrollTop=top;break;
  case 'tab':tab=val;filter=0;cat=-1;query='';selected=null;back=[];hide=false;panel();rows.scrollTop=0;paint();break;
  case 'hide':hide=!hide;panel();if(!small())reset();break;
  case 'dismiss':leave();break;
  case 'back':if(back.length){const id=back.pop();selected=by[id];activePoint=0;panel();rows.scrollTop=0;locate()}else leave();break;
  case 'mark':done.has(val)?done.delete(val):done.add(val);persist();refresh();rows.scrollTop=top;if(dialog.open)dialog.close();break;
  case 'filter':filter=+val;panel();rows.scrollTop=0;break;
  case 'go':activePoint=+val;if(small()){hide=true;panel()}locate();break;
  case 'open':dialog.close();openItem(val);break;
  case 'layer':vis[val]=!vis[val];chrome();paint();break;
  case 'in':scale(1.35);break;
  case 'out':scale(1/1.35);break;
  case 'fit':if(selected)leave();reset();break;
  case 'info':info();break;
  case 'save':backup();break;
  case 'close':dialog.close();break;
  case 'export':{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({atlas:1,done:[...done]})],{type:'application/json'}));a.download='pharloom.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);break
  }
  case 'import':$('#file').click();break;
 }
});
const fingers=new Map();
function coords(e){const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
stage.onwheel=e=>{e.preventDefault();scale(Math.exp(-Math.max(-300,Math.min(300,e.deltaY))*.0017),...coords(e))};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let moved=false,start;
stage.onpointerdown=e=>{
 if(e.button!==0)return;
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
stage.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();return}if(!e.target.closest('button')&&(selected||small()&&!hide))leave()},true);
stage.ondblclick=e=>{if(!e.target.closest('button'))scale(1.8,...coords(e))};
document.onkeydown=e=>{
 if(dialog.open||e.target.matches('input,select'))return;
 if(e.key==='Escape')leave();
 if(['+','='].includes(e.key))scale(1.3);
 if(e.key==='-')scale(1/1.3);
 if(e.key==='0')reset();
 if(e.key.startsWith('Arrow')){panX+=e.key==='ArrowLeft'?55:e.key==='ArrowRight'?-55:0;panY+=e.key==='ArrowUp'?55:e.key==='ArrowDown'?-55:0;paint()}
};
let seed=27;function rand(){return (seed=seed*16807%2147483647)/2147483647}
$('#stars').innerHTML=Array.from({length:230},()=>'<b style="left:'+rand()*100+'%;top:'+rand()*100+'%;opacity:'+(.08+rand()*.6)+';transform:scale('+(.25+rand()*.96)+')"></b>').join('')+'<svg viewBox="0 0 1200 800" preserveAspectRatio="none" fill="none" stroke="#a78799" stroke-width=".8">'+Array.from({length:8},(_,i)=>'<path d="M'+(680+i*52)+' -50 Q 1110 '+(105+i*30)+' 1250 '+(355+i*40)+' M-20 '+(330+i*44)+' Q 210 720 '+(660+i*60)+' 850"/>').join('')+'</svg>';
let wasSmall=small();
window.onresize=()=>{
 if(wasSmall!==small()){wasSmall=small();hide=small()&&!selected;panel()}
 if(document.activeElement?.tagName==='INPUT')return;
 if(selected)locate();else reset()
};
chrome();panel();reset();
