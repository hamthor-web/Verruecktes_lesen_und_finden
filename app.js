'use strict';
const data=GAME_DATA,E=QuestionEngine,matrix=E.buildMatrix(data),$=id=>document.getElementById(id);
// Mobile Hochformat-Erkennung auch für ungewöhnliche PWA-Viewport-Größen.
function adjustPortraitSetup(){
 const portrait=window.innerHeight>window.innerWidth*1.12;
 const touch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
 const deviceShortSide=Math.min(window.screen?.width||window.innerWidth,window.screen?.height||window.innerHeight);
 document.documentElement.classList.toggle('vg-portrait-compact',portrait&&touch&&deviceShortSide<=1200);
}
adjustPortraitSetup();
window.addEventListener('resize',adjustPortraitSetup);
window.addEventListener('orientationchange',adjustPortraitSetup);

let level=1,number=0,round=null,locked=false,used=[],lastStyle=-1,errors=0,firstTry=0,missed=false,activeRewardId='pfau',rewardMode='random',completionId=null;
const rewardIds=['pfau','baum','knurpsel','rakete','blumenwiese','wundereiche','kinderzimmer','marsmission','baumhaus','unterwasserwelt','matschwiese'];
const gameId='verrueckt-gesucht';
const storage={
 getItem:key=>localStorage.getItem(gameId+':'+key),
 setItem:(key,value)=>localStorage.setItem(gameId+':'+key,value)
};
const profiles=MemoryProfiles.createStore(storage);
let profile=profiles.active(),playerId=profile?.id;
const gameProgress=MemoryProgress.createStore(storage,()=>{$('saveWarning').hidden=false;});
function loadRewards(){const obj=playerId?gameProgress.rewards(playerId):{used:[],finished:{}};return {used:obj.used.filter(x=>rewardIds.includes(x)),finished:obj.finished};}
let rewardHistory=loadRewards();
function saveRewards(){return gameProgress.saveRewards(playerId,rewardHistory);}
// Der Zufallsmodus durchläuft die elf Geschichten, bevor er sie erneut anbietet.
// Im manuellen Modus sind alle Geschichten jederzeit und auf jeder Spielstufe wählbar.
function availableRewards(){return rewardIds.filter(id=>!rewardHistory.used.includes(id));}
function refreshRewardPicker(){
 const remaining=availableRewards().length;
 $('rewardRemaining').textContent='Alle 11 Fortschrittsgeschichten sind jederzeit auswählbar. Im Überraschungsmodus wechseln sie ohne Wiederholung, bis alle einmal dran waren.';
 for(const option of $('rewardChoice').options){
  option.disabled=false;
  option.textContent=option.textContent.replace(/ ✓$/,'')+(rewardHistory.finished[option.value]?' ✓':'');
 }
}
function setRewardMode(mode){rewardMode=mode;$('rewardChoiceWrap').hidden=mode!=='manual';for(const [id,on] of [['rewardRandom',mode==='random'],['rewardManual',mode==='manual']]){const b=$(id);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}refreshRewardPicker();}
$('rewardRandom').onclick=()=>setRewardMode('random');$('rewardManual').onclick=()=>setRewardMode('manual');
function chooseRewardId(){
 refreshRewardPicker();
 if(rewardMode==='manual')return $('rewardChoice').value;
 let avail=availableRewards();
 if(!avail.length){rewardHistory.used=[];saveRewards();avail=[...rewardIds];}
 return avail[Math.floor(Math.random()*avail.length)];
}
function rememberReward(){
 if(!reward.state.complete||number!==10)return false;
 const saved=gameProgress.completeReward(playerId,activeRewardId,{runId:completionId,model:rewardModel(),date:new Date().toISOString(),progress:reward.state.progress});
 if(saved)rewardHistory=loadRewards();
 return saved;
}


for(const id of ['VG-01-01','VG-03-05','VG-10-03']){const c=data.cards.find(c=>c.id===id),im=document.createElement('img');im.src=c.image;im.alt='';$('sample').append(im);}
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{level=Number(b.dataset.level);document.querySelectorAll('[data-level]').forEach(x=>{const yes=x===b;x.classList.toggle('selected',yes);x.setAttribute('aria-pressed',String(yes));});});
let reward=new PeacockReward.View(PFAU_ART,$('treeMount'),$('treeCounter'),$('treeDialog'),finish);
let finishedSaved=false;
function finish(){if(!reward.state.complete||number!==10)return;finishedSaved=rememberReward();if(finishedSaved)gameProgress.clearRound(playerId,gameId);$('result').textContent=`${firstTry} Aufgaben hast du beim ersten Versuch gefunden.`;show('finish');}
const names=['','Leicht','Knifflig','Sehr knifflig'];
let currentScreen='setup';
function show(name){
 if(currentScreen==='play'&&name!=='play')checkpointVG();
 currentScreen=name;
 if(name==='setup')$('resumeRound').hidden=!playerId||!gameProgress.loadRound(playerId,gameId);
 document.body.classList.toggle('playing',name==='play');
 document.body.classList.toggle('view-gallery',name==='gallery');
 document.body.classList.toggle('view-finish',name==='finish');
 document.body.dataset.screen=name;
 if(name!=='play')reward.cancel();
 // WICHTIG: [hidden] allein reichte wegen früherer display:grid!important-
 // Hochformatregeln nicht aus. Wichtiges Inline-display hat Vorrang.
 for(const id of ['setup','play','finish','gallery']){
  const page=$(id),visible=id===name;
  page.hidden=!visible;
  page.style.removeProperty('display');
  if(!visible)page.style.setProperty('display','none','important');
  page.setAttribute('aria-hidden',String(!visible));
 }
 $('settingsButton').hidden=name==='setup';
 $('settingsButton').style.removeProperty('display');
 if(name==='setup')$('settingsButton').style.setProperty('display','none','important');
 document.documentElement.scrollTop=0;
 document.body.scrollTop=0;
 window.scrollTo(0,0);
 requestAnimationFrame(()=>{
  window.scrollTo(0,0);
  if(name==='play')fitBoard();
 });
}
function createReward(){reward=activeRewardId==='blumenwiese'?new FlowerReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='wundereiche'?new WonderOakReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='kinderzimmer'?new BedroomReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='marsmission'?new MarsMissionReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='baumhaus'?new TreehouseReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='unterwasserwelt'?new UnderwaterReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='matschwiese'?new MeadowReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='rakete'?new RocketReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='knurpsel'?new KnurpselReward.View($('treeMount'),$('treeCounter'),$('treeDialog'),finish):activeRewardId==='baum'?new TreeReward.View(TREE_ART,$('treeMount'),$('treeCounter'),$('treeDialog'),finish):new PeacockReward.View(PFAU_ART,$('treeMount'),$('treeCounter'),$('treeDialog'),finish);}
function start(){completionId=crypto.randomUUID();finishedSaved=false;reward.cancel();activeRewardId=chooseRewardId();$('treeContinue').textContent='Weiter';createReward();$('treeMount').replaceChildren();number=0;used=[];errors=0;firstTry=0;reward.reset();show('play');nextRound();}
function nextRound(restored=null,savedText=null){const restoring=!!restored?.question;if(!restoring)number++;locked=false;if(!restoring)missed=false;$('next').hidden=true;$('feedback').textContent='Tippe auf das passende Bild.';
 try{round=restoring?restored:E.makeRound(data,matrix,{level,group:0,size:$('size').value,used});}catch(err){$('feedback').textContent=err.message;return;}
 if(!restoring)used.push(round.question.id);let style=Math.floor(Math.random()*7);if(style===lastStyle)style=(style+1)%7;lastStyle=style;
 $('question').textContent=savedText||round.question.variants[style];$('levelLabel').textContent=names[level];$('progressText').textContent=`Aufgabe ${number} von 10`;$('progressBar').style.width=`${(number-1)*10}%`;
 const board=$('board');board.replaceChildren();board.classList.toggle('many',Number($('size').value)>6);board.dataset.size=$('size').value;
 for(const c of round.deck){const box=document.createElement('div');box.className='card';box.dataset.id=c.id;const answer=document.createElement('button');answer.className='answer';answer.setAttribute('aria-label',`${c.motif}, Bild ${round.deck.indexOf(c)+1}`);const im=document.createElement('img');im.src=c.image;im.alt='';answer.append(im);answer.onclick=()=>choose(c,box);const zoom=document.createElement('button');zoom.className='zoomButton';zoom.textContent='⌕';zoom.setAttribute('aria-label',`${c.motif} vergrößern`);zoom.onclick=()=>openZoom(c);box.append(answer,zoom);board.append(box);}
 fitBoard();if(window.requestAnimationFrame)window.requestAnimationFrame(fitBoard);
 $('question').focus({preventScroll:true});checkpointVG();
}
async function choose(c,box){if(locked)return;if(c.id===round.answer){locked=true;box.classList.add('correct');if(!missed)firstTry++;$('feedback').textContent='Richtig! Du hast genau hingesehen.';$('next').textContent='Weiter';document.querySelectorAll('.answer').forEach(b=>b.setAttribute('aria-disabled','true'));const active=reward;const award=reward.award(round.question.id);checkpointVG();const completed=await award;if(active!==reward||currentScreen!=='play')return;if(completed&&number<10){nextRound();window.scrollTo({top:0,behavior:'instant'});}$('progressBar').style.width=`${reward.state.progress*10}%`;}else{missed=true;errors++;box.classList.remove('wrong');void box.offsetWidth;box.classList.add('wrong');$('feedback').textContent=level===3?'Schau noch einmal: Was wird ausgeschlossen?':'Schau noch einmal auf die Merkmale in der Frage.';setTimeout(()=>box.classList.remove('wrong'),450);checkpointVG();}}
function openZoom(c){$('zoomImage').src=c.image;$('zoomImage').alt=c.motif;$('zoomLabel').textContent=c.motif;$('zoom').showModal();document.body.classList.add('zoomOpen');}
$('zoom').addEventListener('close',()=>document.body.classList.remove('zoomOpen'));$('closeZoom').onclick=()=>$('zoom').close();$('zoom').onclick=e=>{if(e.target===$('zoom'))$('zoom').close();};
function launchGame(){
 if(!playerId)return;
 gameProgress.clearRound(playerId,gameId);
 const btn=$('start'),notice=$('startError');
 notice.hidden=true;
 btn.disabled=true;
 try{
  start();
  if($('play').hidden||!round||!$('board').children.length)throw Error('Die erste Spielrunde konnte nicht aufgebaut werden.');
 }catch(error){
  console.error('Verrückt gesucht! Startfehler:',error);
  // Falls nur die Navigationsansicht gewechselt hat, zurück zur Auswahl.
  show('setup');
  notice.textContent='Das Spiel konnte nicht gestartet werden: '+(error?.message||'Unbekannter Fehler')+'. Bitte aktualisiere die App und versuche es erneut.';
  notice.hidden=false;
 }finally{btn.disabled=false;}
}
$('start').onclick=launchGame;$('again').onclick=launchGame;$('choose').onclick=()=>show('setup');$('settingsButton').onclick=()=>show('setup');$('playBack').onclick=()=>show('setup');$('home').onclick=e=>{e.preventDefault();show('setup');};$('next').onclick=()=>{if(number===10){finish();}else{nextRound();window.scrollTo({top:0,behavior:'instant'});}};

function fitBoard(){
 const board=$('board');if($('play').hidden||typeof board.getBoundingClientRect!=='function')return;
 const landscape=window.matchMedia('(orientation: landscape)').matches,size=Number(board.dataset.size||6);
 const columns=size===6?2:size===9?3:landscape?4:3,rows=Math.ceil(size/columns);
 const rect=board.getBoundingClientRect(),gap=10,viewport=window.visualViewport?.height||window.innerHeight;
 const rowHeight=Math.floor((viewport-rect.top-16-gap*(rows-1))/rows);
 const columnWidth=Math.floor((rect.width-gap*(columns-1))/columns);
 board.style.setProperty('--card-image-height',Math.max(72,Math.min(320,columnWidth-16,rowHeight-16))+'px');
}
// Leseschriftgröße: dauerhaft je Gerät, unabhängig von Bild-Zoom und Spielstand.
const fontZoomKey='verrueckt-gesucht-aufgabenschrift-v1';
let textScale=1;
try{const saved=Number(localStorage.getItem(fontZoomKey));if(Number.isFinite(saved)&&saved>=0.85&&saved<=1.6)textScale=saved;}catch{}
function setTextScale(next){
 textScale=Math.round(Math.max(0.85,Math.min(1.6,next))*100)/100;
 document.documentElement.style.setProperty('--question-zoom-extra',Math.round((textScale-1)*34)+'px');
 $('textReset').textContent=Math.round(textScale*100)+' %';
 $('textSmaller').disabled=textScale<=0.85;
 $('textLarger').disabled=textScale>=1.6;
 try{localStorage.setItem(fontZoomKey,String(textScale));}catch{}
 fitBoard();
}
$('textSmaller').onclick=()=>setTextScale(textScale-0.15);
$('textLarger').onclick=()=>setTextScale(textScale+0.15);
$('textReset').onclick=()=>setTextScale(1);
setTextScale(textScale);
// Eigene Schriftgröße auf der Startseite, unabhängig vom Lesetext im Spiel.
const setupZoomKey='verrueckt-gesucht-startschrift-v1';
let setupScale=1;
try{const saved=Number(localStorage.getItem(setupZoomKey));if(Number.isFinite(saved)&&saved>=0.85&&saved<=1.6)setupScale=saved;}catch{}
function setSetupScale(next){
 setTextScale(next);
 setupScale=Math.round(Math.max(.85,Math.min(1.6,next))*100)/100;
 const offset=Math.round((setupScale-1)*22);
 document.documentElement.style.setProperty('--setup-extra',offset+'px');
 $('setupTextReset').textContent=Math.round(setupScale*100)+' %';
 $('setupTextSmaller').disabled=setupScale<=.85;
 $('setupTextLarger').disabled=setupScale>=1.6;
 try{localStorage.setItem(setupZoomKey,String(setupScale));}catch{}
}
$('setupTextSmaller').onclick=()=>setSetupScale(setupScale-.15);
$('setupTextLarger').onclick=()=>setSetupScale(setupScale+.15);
$('setupTextReset').onclick=()=>setSetupScale(1);
setSetupScale(setupScale);


window.addEventListener?.('resize',fitBoard);
window.visualViewport?.addEventListener('resize',fitBoard);

// Completed artwork gallery: snapshots preserve the exact random feather/slot layout of a finished round.
function openGallery(){
 $('gallery').querySelector('h1').textContent=profile.name+'s Bilder';
 reward.cancel();
 show('gallery');
 renderGallery();
 requestAnimationFrame(()=>window.scrollTo(0,0));
}
function renderGallery(){
 const grid=$('galleryGrid');
 grid.replaceChildren();
 let count=0;
 for(const opt of $('rewardChoice').options){
  const id=opt.value,entry=rewardHistory.finished[id];
  // "Meine Bilder" zeigt nur bereits erspielte Geschichten, damit leere
  // Platzhalter die Galerie nicht auf mehrere Bildschirmhöhen strecken.
  if(!entry)continue;
  count++;
  const card=document.createElement('button');
  card.type='button';card.className='gallery-tile';card.dataset.story=id;card.disabled=false;
  const picture=document.createElement('div');picture.className='gallery-thumb';
  const latest=MemoryProgress.versionsFor(entry)[0];
  const scene=galleryScene(latest.model,10);
  if(scene){scene.removeAttribute('role');scene.removeAttribute('tabindex');picture.append(scene);}
  const label=document.createElement('strong');label.textContent=opt.textContent.replace(/ ✓$/,'');
  const total=MemoryProgress.completionCount(entry),variable=id==='pfau'||id==='baum';
  if(variable&&total>1)card.classList.add('gallery-stack');
  const status=document.createElement('small');status.className='gallery-count';status.textContent=variable?total+' '+(total===1?'Bild':'Bilder'):total+'-mal geschafft';
  card.setAttribute('aria-label',label.textContent+', '+status.textContent+(variable&&total>1?'. Version auswählen':'. Noch einmal ansehen'));
  card.append(picture,label,status);
  card.onclick=()=>variable&&total>1?showGalleryVersions(id,label.textContent):showGalleryPicture(id,label.textContent,latest);
  grid.append(card);
 }
 if(!count){
  const empty=document.createElement('p');
  empty.className='gallery-empty';
  empty.textContent='Hier erscheinen deine fertigen Fortschrittsbilder. Spiele zuerst eine Runde, um dein erstes Bild zu sammeln.';
  grid.append(empty);
 }
}
let galleryModel=null,galleryIndex=0,galleryRun=0,galleryBusy=false;
const gallerySteps=11;
function galleryScene(model,step){
 const scene=rewardScene(model,step);
 scene.removeAttribute('role');
 scene.removeAttribute('tabindex');
 return scene;
}
function updateGalleryControls(){const last=galleryIndex===gallerySteps-1;$('galleryStep').textContent='Bild '+(galleryIndex+1)+' von '+gallerySteps;$('galleryNext').textContent=last?'Noch einmal von vorn ↺':'Nächstes Bild →';$('galleryNext').disabled=galleryBusy;$('galleryPrev').disabled=galleryBusy||galleryIndex===0;}
function showGalleryVersions(id,name){
 const entry=rewardHistory.finished[id];if(!entry)return;
 const versions=MemoryProgress.versionsFor(entry),grid=$('galleryVersionsGrid');grid.replaceChildren();$('galleryVersionsTitle').textContent=name+' – deine Bilder';
 versions.forEach((version,index)=>{const card=document.createElement('button');card.type='button';card.className='gallery-version';card.dataset.version=String(index);
  const thumb=document.createElement('div');thumb.className='gallery-thumb';thumb.append(galleryScene(version.model,10));
  const label=document.createElement('strong');label.textContent='Bild '+(versions.length-index)+(index===0?' · neuestes Bild':'');card.append(thumb,label);
  card.onclick=()=>{$('galleryVersionsDialog').close();showGalleryPicture(id,name+' · Bild '+(versions.length-index),version,name);};grid.append(card);
 });
 $('galleryVersionsDialog').showModal();
}
function showGalleryPicture(id,name,version,storyName=name){
 const entry=rewardHistory.finished[id];if(!entry)return;
 galleryRun++;galleryBusy=false;galleryModel=version.model;galleryIndex=0;$('galleryTitle').textContent=name;$('galleryPicture').replaceChildren(galleryScene(galleryModel,0));updateGalleryControls();
 $('galleryVersionsBack').hidden=!(new Set(['pfau','baum']).has(id)&&MemoryProgress.completionCount(entry)>1);
 $('galleryVersionsBack').onclick=()=>{$('galleryDialog').close();showGalleryVersions(id,storyName);};
 $('galleryDialog').showModal();
}
$('galleryVersionsClose').onclick=()=>$('galleryVersionsDialog').close();
$('galleryVersionsDialog').onclick=event=>{if(event.target===$('galleryVersionsDialog'))$('galleryVersionsDialog').close();};

async function moveGallery(step){if(galleryBusy||!$('galleryDialog').open)return;const next=step<0?Math.max(0,galleryIndex-1):(galleryIndex+1)%gallerySteps;if(next===galleryIndex)return;galleryBusy=true;const run=galleryRun;updateGalleryControls();const host=$('galleryPicture'),outgoing=host.firstElementChild,incoming=galleryScene(galleryModel,next);incoming.style.opacity='0';host.append(incoming);
 const images=incoming.querySelectorAll('img');await Promise.all(Array.from(images,image=>typeof image.decode==='function'?image.decode().catch(()=>{}):Promise.resolve()));if(run!==galleryRun)return;
 outgoing.classList.add('gallery-leave');incoming.classList.add('gallery-enter');incoming.style.opacity='';await new Promise(resolve=>setTimeout(resolve,window.matchMedia('(prefers-reduced-motion: reduce)').matches?20:2050));if(run!==galleryRun)return;
 outgoing.remove();incoming.classList.remove('gallery-enter');galleryIndex=next;galleryBusy=false;updateGalleryControls();
}
$('galleryNext').onclick=()=>moveGallery(1);$('galleryPrev').onclick=()=>moveGallery(-1);$('galleryPicture').onclick=()=>moveGallery(1);$('galleryPicture').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '||e.key==='ArrowRight'){e.preventDefault();moveGallery(1);}else if(e.key==='ArrowLeft'){e.preventDefault();moveGallery(-1);}});$('galleryDialog').addEventListener('close',()=>{galleryRun++;galleryBusy=false;});
$('openGallery').onclick=openGallery;$('closeGallery').onclick=()=>show('setup');$('galleryClose').onclick=()=>$('galleryDialog').close();$('galleryDialog').onclick=e=>{if(e.target===$('galleryDialog'))$('galleryDialog').close();};
setRewardMode('random');

// Initialansicht ebenfalls eindeutig festlegen; falls der Browser aus einem
// alten PWA-Stand ein display:grid!important kennt, wird es hier korrigiert.
show('setup');

function snapshotVG(){
 if(finishedSaved||!round||!number||currentScreen!=='play')return null;
 return {completionId,level,size:$('size').value,number,used,lastStyle,errors,firstTry,missed,locked,activeRewardId,rewardMode,model:rewardModel(),reward:{round:reward.state.round,progress:reward.state.progress,solved:[...reward.state.solved]},round:{deck:round.deck.map(c=>c.id),questionId:round.question.id,answer:round.answer},questionText:$('question').textContent};
}
function checkpointVG(){const state=snapshotVG();if(state)gameProgress.saveRound(playerId,gameId,state);}
function restoreVG(s){
 if(!rewardIds.includes(s.activeRewardId)||!s.round.deck.every(id=>data.cards.some(c=>c.id===id)))throw Error('Ungültige Runde');
 completionId=s.completionId||crypto.randomUUID();
 reward.cancel();
 document.querySelector('[data-level="'+s.level+'"]').click();
 $('size').value=s.size;
 number=s.number;used=s.used;lastStyle=s.lastStyle;errors=s.errors;firstTry=s.firstTry;missed=s.missed;locked=false;activeRewardId=s.activeRewardId;finishedSaved=false;
 $('rewardChoice').value=activeRewardId;
 setRewardMode(s.rewardMode);
 $('treeMount').replaceChildren();
 createReward();reward.reset();reward.state=new TreeReward.Progress(s.reward.round);reward.state.progress=s.reward.progress;reward.state.solved=new Set(s.reward.solved);
 const scene=rewardScene(s.model,s.reward.progress);reward.picture.replaceChildren(...scene.childNodes);
 if(reward.art.stages)reward.current=reward.picture.firstElementChild;
 else{reward.base=reward.picture.querySelector('.pfau-base');reward.foreground=reward.picture.querySelector('.pfau-body');}
 reward.update();round={deck:s.round.deck.map(id=>data.cards.find(c=>c.id===id)),question:matrix.find(q=>q.id===s.round.questionId),answer:s.round.answer};
 if(s.locked){if(s.reward.progress===10){show('play');checkpointVG();finish();}else{show('play');nextRound();}return;}
 // Reuse the board renderer with the saved question and card order, never draw a new task.
 show('play');nextRound(round,s.questionText);checkpointVG();
}
$('resumeRound').onclick=()=>{
 const saved=gameProgress.loadRound(playerId,gameId);
 if(!saved)return;
 try{restoreVG(saved);}
 catch(error){
  console.warn('Verrückt gesucht! Die Runde konnte nicht fortgesetzt werden.',error);
  gameProgress.clearRound(playerId,gameId);
  show('setup');
  $('startError').textContent='Diese Runde konnte nicht fortgesetzt werden. Du kannst eine neue Runde starten.';
  $('startError').hidden=false;
 }
};
window.addEventListener('pagehide',checkpointVG);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')checkpointVG();});

function rewardModel(){return {id:activeRewardId,round:reward.state.round,pictureClass:reward.picture.className};}
function rewardScene(model,step){
 const sequences={knurpsel:KnurpselReward,rakete:RocketReward,blumenwiese:FlowerReward,wundereiche:WonderOakReward,kinderzimmer:BedroomReward,marsmission:MarsMissionReward,baumhaus:TreehouseReward,unterwasserwelt:UnderwaterReward,matschwiese:MeadowReward};
 const picture=document.createElement('div');picture.className=model.pictureClass;picture.setAttribute('role','img');picture.setAttribute('aria-label','Dein Fortschrittsbild nach '+step+' Aufgaben');
 if(sequences[model.id]){const src=sequences[model.id].stages[step];if(src){const image=document.createElement('img');image.className='knurpsel-frame';image.src=src;image.alt='Fortschrittsbild';picture.append(image);}else{const q=document.createElement('div');q.className='knurpsel-frame rakete-empty';q.textContent='?';picture.append(q);}return picture;}
 const isPeacock=model.id==='pfau',view=Object.create((isPeacock?PeacockReward:TreeReward).View.prototype);view.art=isPeacock?PFAU_ART:TREE_ART;view.picture=picture;
 const base=document.createElement('img');base.src=view.art.base;base.className=isPeacock?'pfau-base':'reward-base';base.alt='';picture.append(base);view.base=base;
 if(isPeacock){picture.style.aspectRatio='1';view.foreground=document.createElement('img');view.foreground.src=view.art.foreground;view.foreground.className='pfau-body';view.foreground.alt='';picture.append(view.foreground);}
 for(const info of model.round.slice(step)){const marker=document.createElement('div');marker.className='reward-slot'+(isPeacock?' pfau-question':'');marker.dataset.si=info.si;marker.textContent='?';marker.setAttribute('aria-hidden','true');if(isPeacock){const [x,y]=PeacockReward.badge(view.art,info.slot);Object.assign(marker.style,{left:x+'%',top:y+'%',width:'9%',height:'9%'});}else Object.assign(marker.style,{left:info.slot.x+'%',top:info.slot.y+'%',width:(info.slot.w/2)+'%',height:(info.slot.w/2)+'%'});picture.append(marker);}
 for(const info of model.round.slice(0,step)){const sprite=view.createSprite(info);view.settleSprite(sprite);sprite.style.animation='none';sprite.style.opacity='1';}
 return picture;
}

function refreshProfileHeader(){
 $('collectionProfile').hidden=!profile;
 $('profileLabel').textContent=profile?'Du spielst als '+profile.name:'';
}
function useProfile(next){
 checkpointVG();
 show('setup');
 profile=next;playerId=next.id;
 rewardHistory=loadRewards();
 refreshRewardPicker();
 refreshProfileHeader();
 show('setup');
 $('profileDialog').close();
}
function chooseProfile(){
 const dialog=$('profileDialog'),choices=$('profileChoices');
 choices.replaceChildren();
 for(const child of profiles.list()){
  const button=document.createElement('button');
  button.type='button';button.textContent=child.name;
  button.onclick=()=>useProfile(profiles.select(child.id));
  choices.append(button);
 }
 $('profileForm').reset();
 $('profileError').hidden=true;
 $('closeProfile').hidden=!profile;
 if(!dialog.open)dialog.showModal();
}
$('changeProfile').onclick=chooseProfile;
$('closeProfile').onclick=()=>$('profileDialog').close();
$('profileForm').onsubmit=event=>{
 event.preventDefault();
 try{useProfile(profiles.create($('profileName').value));}
 catch(error){$('profileError').textContent=error.message;$('profileError').hidden=false;}
};
window.addEventListener('storage',event=>{
 if(event.key===gameId+':'+MemoryProfiles.KEY&&profiles.active()?.id!==playerId){
  checkpointVG();
  location.reload();
 }
});
window.VerruecktNavigation={
 isSetup:()=>currentScreen==='setup',
 settings:()=>show('setup'),
 save:checkpointVG,
 hasProfile:()=>!!profile,
 fontControls:()=>$('setupTextReset').closest('.textZoom'),
 canReopen:id=>id==='treeDialog'&&currentScreen==='play'&&locked
};
refreshProfileHeader();
if(!profile)chooseProfile();
