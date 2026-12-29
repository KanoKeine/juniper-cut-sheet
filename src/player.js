'use strict';
(()=>{
 const S=CutSheet,$=k=>document.getElementById(k),vid=$('video'),dlg=$('dialog'),seek=$('seek'),list=$('shots');
 const el=(tag,content,cls='')=>{const e=document.createElement(tag);if(content!=null)e.textContent=content;if(cls)e.className=cls;return e;};
 const langGuess=location.hash==='#zh'||(location.hash!=='#en'&&/^zh/i.test(navigator.language));
 let zh=langGuess,current=125,media='demo',temp='',playing=false,loop=null,epoch=0,changed=false;
 const lex=k=>(Copy[k]||[k,k])[+zh];
 const pick=(a,b)=>zh?b:a;
 const say=txt=>{$('notice').textContent=txt;};
 const files=__MEDIA__;
 const stock=[
  [0,38,'Tunnel approach','隧道来车','29 mm · Watch the headlights clear the clock.','29 mm · 看车灯越过站台时钟。'],
  [66,125,'Platform stop','站台停车','31 mm · The carriage stops before the doors release.','31 mm · 列车停稳后门锁才会松开。'],
  [176,219,'Doors open','车门开启','26 mm · Match the two sliding leaves.','26 mm · 观察两扇车门向两边滑开。'],
  [238,262,'Down the aisle','进入车厢','18 mm · Keep the open door in the previous shot.','18 mm · 接上上一镜已开启的车门。'],
  [299,306,'Inside looking out','从车内向外','22 mm · Watch the gap between the doors narrow.','22 mm · 看两扇门之间的缝隙变窄。'],
  [359,405,'Departure','启动离站','30 mm · The doors are fully closed before departure.','30 mm · 启动前，车门已经合拢。'],
  [436,488,'Last carriage','车尾远去','26 mm · Hold on the red tail lamps.','26 mm · 镜头留在红色尾灯上。']
 ];
 const demo=()=>S.validate({format:S.version,title:pick('Juniper · The 21:06 service','杜松站 · 21:06 班车'),fps:'24',frames:528,origin:1,cuts:stock.map(v=>({at:v[0],name:v[2+Number(zh)],note:v[4+Number(zh)]}))});
 let p=demo(),old=[],ahead=[],selected=-1,canExit=S.dump(p),okAction=null,dismiss=()=>{},task=0;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const ss=(v)=>S.secs(v,p.fps).toFixed(2)+' s';
 const frameLabel=f=>'F '+f;
 const code=(f)=>S.clock(f,p.fps);
 const span=(i)=>S.span(p,i);
 const pickId=()=>S.index(p,current);
 const shotName=i=>p.cuts[i].name||lex('shot')+' '+S.pad(i+1);
 const text=(id,v)=>{$(id).textContent=v;};
 function label(b,key){
   b.title=lex(key);b.setAttribute('aria-label',lex(key));
 }
 function paintBasics(){
   document.documentElement.lang=zh?'zh-Hans':'en';
   document.querySelectorAll('[data-t]').forEach(n=>n.textContent=lex(n.dataset.t));
   document.querySelectorAll('[data-a]').forEach(n=>label(n,n.dataset.a));
   text('lang',zh?'EN':'中文');
   text('tip',lex('tip'));
   $('still').src=files.thumb[3];
   $('guide').setAttribute('aria-controls','reference');
   paintAll();
 }
 function saveState(){return {p,current};}
 function stopLoop(){loop=null;$('repeat').setAttribute('aria-pressed','false');}
 function setPause(){
   epoch++;playing=false;vid.pause();
   $('toggle').classList.remove('isplaying');
   $('tri').setAttribute('d','M7 4l13 8-13 8z');
   label($('play'),'play');label($('toggle'),'play');
 }
 function position(f,sync=true,show=false){
   current=clamp(Math.trunc(f),0,p.frames-1);
   if(sync&&media&&vid.readyState>=1){
     try{vid.currentTime=S.sliceTime(current,p.fps);}catch{}
   }
   paintPlayhead(show);
 }
 function go(f,show=true){setPause();stopLoop();position(f,true,show);}
 const fly=(cb)=>{
   if(typeof vid.requestVideoFrameCallback==='function')vid.requestVideoFrameCallback((t,d)=>cb(d.mediaTime));
   else requestAnimationFrame(()=>cb(vid.currentTime));
 };
 function start(){
   if(!media)return;
   const run=++epoch;
   playing=true;
   $('toggle').classList.add('isplaying');$('tri').setAttribute('d','M6 5h4v14H6zM14 5h4v14h-4z');
   label($('play'),'pause');label($('toggle'),'pause');
   if(current===p.frames-1&&!loop)position(0);
   const tick=time=>{
     if(!playing||run!==epoch)return;
     let frame=S.atTime(time,p.fps);
     if(loop&&frame>=loop.end)position(loop.at);
     else position(frame,false,true);
     fly(tick);
   };
   vid.muted=true;
   const promise=vid.play();
   if(promise)promise.catch(()=>{if(run===epoch){setPause();say(lex('noVideo'));}});
   fly(tick);
 }
 function toggle(){
   if(playing){setPause();position(current);}
   else start();
 }
 vid.addEventListener('ended',()=>{
   if(!playing)return;
   setPause();
   if(loop){position(loop.at);start();}
   else position(p.frames-1,true,true);
 });
 vid.addEventListener('loadedmetadata',()=>position(current));
 vid.addEventListener('error',()=>{if(media){setPause();stopLoop();media='';say(lex('noVideo'));paintAll();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setPause();});
 const stills=new Map();
 function paintStills(){
   $('stillbar').hidden=!stills.size;
   text('stillcount',stills.size+'/120 '+pick('stills · print to keep','张配图 · 请打印留存'));
 }
 function chooseStill(){
   if(!media)return;
   setPause();stopLoop();
   if(vid.seeking||vid.readyState<2||!vid.videoWidth||!vid.videoHeight){say(lex('waitStill'));return;}
   try{
     const canvas=el('canvas'),ctx=canvas.getContext('2d',{alpha:false});
     canvas.width=384;canvas.height=240;
     const s=Math.min(384/vid.videoWidth,240/vid.videoHeight);
     const w=vid.videoWidth*s,h=vid.videoHeight*s;
     ctx.fillStyle='#0f1d1e';ctx.fillRect(0,0,384,240);ctx.drawImage(vid,(384-w)/2,(240-h)/2,w,h);
     const src=canvas.toDataURL('image/jpeg',.84);
     if(!src.startsWith('data:image/'))throw new Error();
     const q=span(pickId());
     for(const f of stills.keys())if(f>=q.at&&f<q.end)stills.delete(f);
     if(stills.size>=120){say(pick('120 stills in memory. Print, then clear stills to capture more.','已保留 120 张，请先打印并清除配图再继续。'));return;}
     stills.set(current,src);
     const row=list.children[q.i];row.children[1].replaceWith(thumb(q));paintStills();
     say(pick('Frame '+(p.origin+current)+' selected for print. Stills stay in this tab.','已选定第 '+(p.origin+current)+' 帧用于打印，配图仅保留在本页。'));
   }catch{say(lex('noStill'));}
 }
 function imageFor(q){
   if(media!=='demo')return -1;
   return stock.findIndex(a=>a[1]>=q.at&&a[1]<q.end);
 }
 function thumb(q){
   let chosen=null;
   for(const [f,src] of stills)if(f>=q.at&&f<q.end)chosen=src;
   if(chosen){const a=el('img');a.src=chosen;a.alt='';return a;}
   const n=imageFor(q);
   if(n<0){const a=el('span',null,'placeholder');a.setAttribute('aria-hidden','true');return a;}
   const a=el('img');a.src=files.thumb[n];a.alt='';return a;
 }
 function edit(i){
   const q=span(i);
   text('shotId',lex('shot')+' '+S.pad(i+1));
   text('timeRange',code(q.at)+' – '+code(q.last));
   $('title').value=q.name;$('note').value=q.note;
   $('title').placeholder=lex('shot')+' '+S.pad(i+1);
   $('first').value=q.inFrame;$('until').value=q.outFrame;
   $('first').disabled=i===0;$('first').min=p.origin+(i?p.cuts[i-1].at+1:0);$('first').max=q.outFrame;
   $('until').disabled=i===p.cuts.length-1;$('until').min=q.inFrame;$('until').max=(p.cuts[i+2]?.at??p.frames)+p.origin-2;
   $('merge').disabled=i===0;
 }
 function paintPlayhead(show=false){
   const i=pickId();
   if(i!==selected){
     if(selected>=0){
       list.children[selected]?.classList.remove('on');
       list.children[selected]?.removeAttribute('aria-current');
       $('segments').children[selected]?.classList.remove('on');
     }
     selected=i;
     const row=list.children[i];
     row.classList.add('on');row.setAttribute('aria-current','true');$('segments').children[i].classList.add('on');
     edit(i);
     if(show){
       const box=row.getBoundingClientRect(),parent=list.getBoundingClientRect();
       if(box.top<parent.top)list.scrollTop-=parent.top-box.top;
       else if(box.bottom>parent.bottom)list.scrollTop+=box.bottom-parent.bottom;
     }
   }
   seek.value=current;
   text('clock',code(current));
   if(document.activeElement!==$('frame'))$('frame').value=current+p.origin;
   text('chip',lex('shot')+' '+S.pad(i+1)+' / '+S.pad(p.cuts.length));
   $('split').disabled=current===p.cuts[i].at||p.cuts.length>=S.limits.shots;
   $('prevFrame').disabled=current===0;$('nextFrame').disabled=current===p.frames-1;
 }
 function paintChange(){
   changed=S.dump(p)!==canExit;
   text('stripFoot',(changed?'● '+lex('changed')+'   ·   ':'')+p.frames+' '+lex('frames')+'  /  '+ss(p.frames));
 }
 function paintAll(){
   text('kind',lex(media==='demo'?'demo':media?'video':'json'));
   text('project',p.title);$('project').title=p.title;
   text('rate',S.rate(p.fps).label+' FPS · NDF');text('length',p.frames+' '+lex('frames'));
   text('duration',ss(p.frames));text('zero',frameLabel(p.origin));text('last',frameLabel(p.origin+p.frames-1));
   text('counter',S.pad(p.cuts.length));
   paintChange();
   const offset=list.scrollTop,active=document.activeElement?.dataset?.row;
   const buttons=document.createDocumentFragment(),segments=document.createDocumentFragment();
   for(let i=0;i<p.cuts.length;i++){
     const q=span(i),node=el('button'),label=el('span');
     node.dataset.row=i;
     label.style.minWidth='0';
     label.append(el('b',shotName(i),'label'),el('span',frameLabel(q.inFrame)+'–'+q.outFrame+' · '+ss(q.len),'mini'));
     node.append(el('span',S.pad(i+1),'mini'),thumb(q),label);node.title=shotName(i);
     node.addEventListener('click',()=>go(p.cuts[+node.dataset.row].at));
     buttons.append(node);
     const bar=el('i',q.len/p.frames>.07?S.pad(i+1):'');
     bar.style.width=100*q.len/p.frames+'%';if(p.cuts.length>80)bar.style.boxShadow='none';segments.append(bar);
   }
   if(list.children.length===p.cuts.length){
     const nodes=Array.from(buttons.children);
     nodes.forEach((b,i)=>{
       const row=list.children[i];
       row.title=b.title;row.removeAttribute('aria-current');row.classList.remove('on');
       row.replaceChildren(...Array.from(b.childNodes));
     });
   }else list.replaceChildren(buttons);
   $('segments').replaceChildren(segments);
   selected=-1;list.scrollTop=offset;
   if(active!==undefined)list.children[+active]?.focus({preventScroll:true});
   $('undo').disabled=!old.length;$('redo').disabled=!ahead.length;
   paintStills();$('capture').disabled=!media;$('empty').hidden=!!media;$('play').disabled=$('repeat').disabled=!media;$('toggle').hidden=!media;
   seek.max=p.frames-1;$('frame').min=p.origin;$('frame').max=p.origin+p.frames-1;
   paintPlayhead(true);
 }
 function apply(op,arg,focus=current){
   setPause();stopLoop();say('');
   try{
     const q=S.update(p,op,arg);
     if(S.dump(q)!==S.dump(p)){
       old.push(saveState());if(old.length>65)old.shift();ahead=[];
       p=q;
     }
     current=clamp(focus,0,p.frames-1);
     if(op==='write'){
       const row=list.children[arg.i];
       row.title=shotName(arg.i);row.querySelector('.label').textContent=row.title;
       edit(arg.i);paintChange();$('undo').disabled=!old.length;$('redo').disabled=!ahead.length;
     }else{paintAll();position(current);}
   }catch(e){say(Copy[e.message]?lex(e.message):lex('invalid'));paintAll();}
 }
 function travel(a,b){
    if(!a.length)return;
    setPause();stopLoop();say('');b.push(saveState());
    const it=a.pop();p=it.p;current=it.current;paintAll();position(current);
 }
 function modal(name,confirm,build,action,cleanup=()=>{}){
    setPause();stopLoop();text('dialogTitle',name);text('warn','');
    const body=$('dialogBody');body.replaceChildren();
    $('ok').disabled=false;build(body);okAction=action;dismiss=cleanup;
    text('ok',confirm||lex('ok'));
    $('cancel').hidden=!confirm;
    dlg.setAttribute('aria-labelledby','dialogTitle');dlg.showModal();
 }
 function hide(){
   dlg.close();dismiss();dismiss=()=>{};okAction=null;
 }
 $('cancel').onclick=$('close').onclick=hide;
 dlg.addEventListener('cancel',e=>{e.preventDefault();hide();});
 $('ok').onclick=()=>{
   try{if(!okAction||okAction()!==false)hide();}
   catch(e){text('warn',Copy[e.message]?lex(e.message):lex('invalid'));}
 };
 function form(body,k,value='',type='text',len=100){
    const lab=el('label'),field=el('input');
    field.type=type;field.value=value;field.id='edit-'+k;field.maxLength=len;
    lab.append(el('span',lex(k)),field);body.append(lab);return field;
 }
 function sheetChanged(){return S.dump(p)!==canExit;}
 function askReplace(body){
   if(sheetChanged())body.append(el('p',lex('replace'),'bad'));
   if(stills.size)body.append(el('p',lex('stillHelp'),'bad'));
 }
 function replace(q,src='',f=0,modified=false){
   task++;stills.clear();setPause();stopLoop();say('');
   if(temp&&src!==temp)URL.revokeObjectURL(temp);
   p=q;media=src;current=f;temp=src==='demo'?'':src;old=[];ahead=[];
   canExit=modified?'':S.dump(p);
   if(src==='demo'){vid.poster=files.cover;vid.src=files.movie;}
   else{vid.removeAttribute('poster');if(src)vid.src=src;else vid.removeAttribute('src');}
   vid.load();paintAll();list.scrollTop=0;
 }
 function split(){if(!$('split').disabled)apply('split',{at:current});}
 function join(){
   const i=pickId();if(!i)return;
   const erase=()=>apply('merge',{i});
   if(p.cuts[i].name||p.cuts[i].note)modal(lex('merge'),lex('merge'),b=>b.append(el('p',lex('noteDrop'))),erase);
   else erase();
 }
 function editHeader(){
   let name,origin;
   modal(lex('rename'),lex('ok'),b=>{
     name=form(b,'project',p.title);origin=form(b,'origin',p.origin,'number');origin.min=0;origin.max=S.limits.frames-p.frames+1;
   },()=>{
     const args={title:name.value,origin:origin.valueAsNumber};S.update(p,'header',args);apply('header',args);
   });
 }
 function info(){
   modal(lex('credit'),null,b=>{
     b.append(el('p',lex('credits')),el('p',lex('rights')));
     const a=el('a',lex('scenes'));a.href='__CODE__#sample-and-model';a.rel='noopener noreferrer';a.target='_blank';b.append(a);
   });
 }
 const jump=n=>go(current+n);
 const click={
  prevFrame:()=>jump(-1),nextFrame:()=>jump(1),play:toggle,toggle,split,merge:join,undo:()=>travel(old,ahead),redo:()=>travel(ahead,old),rename:editHeader,
  lang:()=>{const clean=media==='demo'&&S.dump(p)===S.dump(demo());zh=!zh;
   if(clean){p=demo();canExit=S.dump(p);}
   say('');paintBasics();
  },
  repeat:()=>{
    if(loop){stopLoop();setPause();return;}
    setPause();const q=span(pickId());loop=q;$('repeat').setAttribute('aria-pressed','true');
    position(q.at,true,true);start();
  },
  guide:()=>modal(lex('guide'),null,b=>['basics','timing','storage','stillHelp','marker'].forEach(k=>b.append(el('p',lex(k))))),
  about:info,reset:()=>{
    const run=()=>replace(demo(),'demo',125);
    if(sheetChanged()||stills.size)modal(lex('reset'),lex('reset'),askReplace,run);
    else run();
  },
  capture:chooseStill,
  clearStills:()=>modal(lex('clearStills'),lex('clearStills'),b=>b.append(el('p',lex('stillHelp'))),()=>{stills.clear();say('');paintAll();}),
  print:()=>{setPause();makePaper();window.print();},
  csv:()=>download(S.csv(p),'csv'),
  save:()=>{download(S.dump(p),'json');canExit=S.dump(p);paintAll();say(lex('saved'));},
  open:()=>choose(false),attach:()=>choose(true),
  recall:()=>{setPause();$('json').value='';$('json').click();}
 };
 for(let key in click)$(key).addEventListener('click',click[key]);
 seek.addEventListener('input',()=>go(+seek.value));
 for(const key of ['title','note','first','until','frame']){
   $(key).addEventListener('focus',()=>{setPause();stopLoop();});
   $(key).addEventListener('keydown',e=>{
     if(e.key==='Enter'&&key!=='note'&&!e.isComposing){e.preventDefault();$(key).blur();}
     if(e.key==='Escape'){
       edit(pickId());$('frame').value=current+p.origin;$(key).blur();
     }
   });
 }
 $('frame').onchange=()=>{
   const f=$('frame').valueAsNumber;
   if(S.int(f)&&f>=p.origin&&f<p.origin+p.frames)go(f-p.origin);
   $('frame').value=current+p.origin;
 };
 $('first').onchange=()=>{
   const i=pickId(),at=$('first').valueAsNumber-p.origin;
   if(i>0)apply('move',{i,at},at);
 };
 $('until').onchange=()=>{
   const i=pickId()+1,at=$('until').valueAsNumber-p.origin+1;
   if(i<p.cuts.length)apply('move',{i,at},at-1);
 };
 for(const key of ['title','note'])$(key).onchange=()=>{
   const v=$(key).value.replace(/\r\n?/g,'\n');
   apply('write',{i:pickId(),[key==='title'?'name':'note']:v});
 };
 document.addEventListener('keydown',e=>{
   if(dlg.open||e.isComposing||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.altKey)return;
   const k=e.key.toLowerCase();
   if(e.metaKey||e.ctrlKey){
     if(k==='z'){e.preventDefault();if(!e.repeat)(e.shiftKey?click.redo:click.undo)();}
     return;
   }
   if(k===' '&&e.target.tagName==='BUTTON')return;
   if(k==='arrowleft'||k==='arrowright'){e.preventDefault();jump((e.shiftKey?10:1)*(k==='arrowleft'?-1:1));}
   else if(k===' '&&!e.repeat){e.preventDefault();toggle();}
   else if(k==='c'&&!e.repeat)split();
 });
 function download(contents,kind){
    const blob=new Blob([contents],{type:(kind==='csv'?'text/csv':'application/json')+';charset=utf-8'});
    const a=document.createElement('a');const u=URL.createObjectURL(blob);
    a.href=u;a.download='juniper-'+p.title.normalize('NFKC').replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,52).replace(/-+$/,'')+'.'+kind;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
 }
 function makePaper(){
   const body=$('sheet');
   body.replaceChildren(el('h1',p.title),el('p','Juniper Cut Sheet · '+p.fps+' fps · '+p.frames+' '+lex('frames')+' · '+ss(p.frames)+' · NDF'));
   for(let i=0;i<p.cuts.length;i++){
     const row=el('article'),q=span(i),d=el('div');
     d.append(el('b',S.pad(i+1)+'　'+shotName(i)),el('small',frameLabel(q.inFrame)+'–'+q.outFrame+'　 '+code(q.at)+'　 '+ss(q.len)),el('p',q.note));
     row.append(thumb(q),d);body.append(row);
   }
 }
 window.addEventListener('beforeprint',makePaper);
 window.addEventListener('afterprint',()=>$('sheet').replaceChildren());
 window.addEventListener('beforeunload',e=>{
   if(sheetChanged()||$('title').value.trim()!==p.cuts[pickId()].name||$('note').value.trim()!==p.cuts[pickId()].note){e.preventDefault();e.returnValue=true;}
 });
 let wantAttach=false;
 function choose(attach){
    setPause();wantAttach=attach;
    const input=$('choose');input.value='';input.click();
 }
 function duration(url){
   return new Promise((resolve,reject)=>{
     const probe=el('video');probe.muted=true;probe.preload='metadata';probe.playsInline=true;
     const done=d=>{
       clearTimeout(timer);probe.onerror=probe.onloadedmetadata=null;
       probe.removeAttribute('src');probe.load();
       if(Number.isFinite(d)&&d>0)resolve(d);
       else reject(new Error('noVideo'));
     };
     const timer=setTimeout(()=>done(0),18000);
     probe.onloadedmetadata=()=>done(probe.videoWidth?probe.duration:0);
     probe.onerror=()=>done(0);probe.src=url;probe.load();
   });
 }
 function consent(body,txt){
    const lab=el('label',null,'consent'),field=el('input');
    field.type='checkbox';lab.append(field,el('span',txt));body.append(lab);return field;
 }
 const baseName=s=>s.replace(/\.[a-zA-Z0-9]{1,8}$/,'').replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g,' ').slice(0,100).replace(/[\ud800-\udbff]$/,'').trim()||pick('Untitled','未命名');
 $('choose').onchange=async()=>{
   const file=$('choose').files[0];if(!file)return;
   const id=++task,attach=wantAttach,url=URL.createObjectURL(file);
   const release=()=>{if(url!==temp)URL.revokeObjectURL(url);};
   say(lex('analyzing'));
   try{
     const [sec,m]=await Promise.all([duration(url),MovieInfo.scan(file)]);
     if(id!==task||dlg.open){if(id===task)say('');release();return;}
     say('');
     if(m.kind==='variable')throw new Error('variable');
     const known=m.kind==='constant';
     if(!known&&m.kind!=='unknown')throw new Error('unsupported');
     const count=code=>sec/S.secs(1,code);
     if(known&&Math.abs(count(m.fps)-m.frames)>.55)throw new Error('unsupported');
     if(attach&&(known&&(m.fps!==p.fps||m.frames!==p.frames)||Math.round(count(p.fps))!==p.frames))throw new Error('mismatch');
     let title,origin,rate,accept,output;
     modal(lex(attach?'attach':'video'),lex(attach?'attach':'load'),body=>{
       body.append(el('p',lex(known?'constant':'manual'),known?'':'bad'));
       if(!attach){
         askReplace(body);
         title=form(body,'project',baseName(file.name));
         origin=form(body,'origin','1','number');origin.min=0;
       }
       const lab=el('label');rate=el('select');rate.id='movie-rate';
       for(const v of S.rates){const op=el('option',v.label+' fps');op.value=v.code;rate.append(op);}
       rate.value=attach?p.fps:known?m.fps:'24';rate.disabled=known||attach;
       lab.append(el('span',lex('fps')),rate);output=el('p');
       body.append(lab,output);
       rate.onchange=()=>{
         const n=known?m.frames:Math.round(count(rate.value));
         output.textContent=(known?'':'≈ ')+n+' '+lex('frames')+' · '+sec.toFixed(3)+' s';
         if(origin)origin.max=S.limits.frames-n+1;
       };rate.onchange();
       if(attach)body.append(el('p',lex('matchTitle')));
       if(!known||attach){
         accept=consent(body,attach?pick('This is the same video with the indicated constant rate.','确认这是同一段视频，固定帧率如上所示。'):pick('I know this video has the constant rate selected above.','确认这是固定帧率视频，且帧率与所选值一致。'));
         $('ok').disabled=true;accept.onchange=()=>{$('ok').disabled=!accept.checked;};
       }
     },()=>{
       if(accept&&!accept.checked)return false;
       if(attach){
         if(temp)URL.revokeObjectURL(temp);
         media=temp=url;vid.removeAttribute('poster');vid.src=url;vid.load();paintAll();
       }else{
         const q=S.single(title.value,known?m.frames:Math.round(count(rate.value)),rate.value,origin.valueAsNumber);
         replace(q,url,0);
       }
     },release);
   }catch(e){release();if(task===id)say(lex(Copy[e.message]?e.message:'noVideo'));}
 };
 $('json').onchange=async()=>{
    const file=$('json').files[0];if(!file)return;
    const id=++task;
    try{
      if(!file.size||file.size>4*1024*1024)throw new Error('format');
      const incoming=S.parse(await file.text());
      if(task!==id||dlg.open)return;
      say('');
      let withDemo;modal(lex('recall'),lex('load'),b=>{
        b.append(el('b',incoming.title),el('p',S.rate(incoming.fps).label+' fps · '+incoming.frames+' '+lex('frames')+' · '+lex('strip')+' × '+incoming.cuts.length),el('p',lex('openSheet')));askReplace(b);
        if(incoming.fps==='24'&&incoming.frames===528)withDemo=consent(b,lex('attachDemo'));
      },()=>replace(incoming,withDemo?.checked?'demo':''));
    }catch(e){if(task===id)say(lex(Copy[e.message]?e.message:'format'));}
 };
 paintBasics();replace(p,'demo',125);
})();
