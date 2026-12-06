/* One navigation stack for every game: window -> settings -> collection. */
(function(){
 'use strict';
 function start(){
 const key='verruecktNavigation';let current=null,muted=false,moving=false,reopen=null,queued=false;
 const $=id=>document.getElementById(id),game=window.VerruecktNavigation;
 function setup(){return game.isSetup();}
 function overlay(){return [...document.querySelectorAll('dialog[open]')].at(-1);}
 function mandatory(node=overlay()){return node?.id==='profileDialog'&&!game.hasProfile();}
 function hidden(node,value){if(node.hidden!==value)node.hidden=value;}
 function state(view,open=false){return {[key]:true,view,overlay:open,depth:(view==='settings'?1:2)+(open?1:0)};}
 function replace(value){window.history.replaceState(value,'');current=value;}
 function push(value){window.history.pushState(value,'');current=value;}
 function closeOverlay(){
  const node=overlay();if(!node||mandatory(node))return false;
  const reading=node.id==='treeDialog'&&!setup();
  node.close();
  if(node.id==='treeDialog')document.body.classList.remove('treeOpen');
  if(reading)reopen=node;return true;
 }
 function toSettings(){
  if(mandatory())return;
  game.save();muted=true;
  while(overlay()&&!mandatory())closeOverlay();reopen=null;
  if(!setup())game.settings();
  muted=false;sync();window.scrollTo({top:0,behavior:'instant'});
 }
 function restoreOverlay(){if(!reopen)return;const node=reopen;reopen=null;document.body.classList.add('treeOpen');node.showModal();sync();}
 const toolbar=document.createElement('nav');toolbar.id='collectionGameNav';toolbar.className='collection-game-nav';toolbar.setAttribute('aria-label','Spielnavigation');
 const settings=$('playBack');
 settings.type='button';settings.textContent='Einstellungen';settings.setAttribute('aria-label','Einstellungen für dieses Spiel');settings.classList.add('collection-settings');settings.onclick=toSettings;toolbar.append(settings);
 const continueReading=document.createElement('button');continueReading.id='collectionContinueReading';continueReading.type='button';continueReading.textContent='Bild ansehen';continueReading.onclick=restoreOverlay;continueReading.hidden=true;toolbar.append(continueReading);
 document.body.classList.add('collection-managed');document.body.dataset.collectionGame='search';const profile=$('collectionProfile');if(profile)profile.after(toolbar);else document.body.prepend(toolbar);
 // A single, fixed place for text sizing. Existing controls retain their handlers.
 const fontDialog=document.createElement('dialog');
 fontDialog.id='collectionFontDialog';fontDialog.className='collection-font-dialog';fontDialog.setAttribute('aria-labelledby','collectionFontTitle');
 const title=document.createElement('h2');title.id='collectionFontTitle';title.textContent='Schriftgröße';
 const done=document.createElement('button');done.type='button';done.textContent='Fertig';done.onclick=()=>fontDialog.close();
 fontDialog.append(title,game.fontControls(),done);document.body.append(fontDialog);
 const font=document.createElement('button');font.id='collectionFont';font.className='collection-font-button';font.type='button';font.textContent='Aa';font.setAttribute('aria-label','Schriftgröße');font.title='Schriftgröße';font.onclick=()=>fontDialog.showModal();(profile||toolbar).append(font);
 function render(){const activeProfile=$('collectionProfile');if(activeProfile&&font.parentElement!==activeProfile)activeProfile.append(font);hidden(settings,setup());if(game.canReopen&&reopen&&!game.canReopen(reopen.id))reopen=null;hidden(continueReading,!reopen||setup());}
 function sync(){
  if(muted||moving||!current)return;render();const view=setup()?'settings':'round',open=!!overlay();
  if(view==='settings'&&current.view==='round'){moving=true;window.history.go(1-current.depth);return;}
  if(view==='round'&&current.view==='settings'){if(current.overlay)replace(state('round'));else push(state('round'));}
  if(open&&!current.overlay)push(state(view,true));else if(!open&&current.overlay){moving=true;window.history.back();}
 }
 function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync();});}
 function back(){if(mandatory())return;window.history.back();}
 function onPop(event){
  event.stopImmediatePropagation();
  if(initialTarget){const target=initialTarget;initialTarget=null;replace(target);moving=false;render();return;}
  const previous=current,target=event.state;
  if(mandatory()){push(previous);moving=false;return;}
  moving=false;
  if(!target?.[key]||target.depth===0){game.save();if(!setup())game.settings();push(state('settings'));render();return;}
  muted=true;
  if(!target.overlay){closeOverlay();if(target.view==='settings'&&!setup()){game.save();reopen=null;game.settings();}}
  current=target;muted=false;render();
  // A forward gesture never resurrects a discarded round from stale markup.
  if(target.view==='round'&&setup())replace(state('settings',!!overlay()));
 }
 addEventListener('popstate',onPop,{capture:true});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&overlay()){event.preventDefault();event.stopImmediatePropagation();back();}},true);
 document.addEventListener('cancel',event=>{event.preventDefault();event.stopImmediatePropagation();back();},true);
 // Native browser/Android back gestures use popstate; do not trigger a second back from touchend.
 let initialTarget=null;const initial=state(setup()?'settings':'round',!!overlay()),old=window.history.state;
 if(old?.[key]){current=old;if(old.depth>initial.depth){initialTarget=initial;moving=true;window.history.go(initial.depth-old.depth);}else if(old.depth===initial.depth)replace(initial);else{replace(state(initial.view,false));if(initial.overlay)push(initial);}}
 else{replace({[key]:true,depth:0});push(state('settings'));if(initial.view==='round')push(state('round'));if(initial.overlay)push(initial);}
 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
 render();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
