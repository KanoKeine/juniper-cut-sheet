'use strict';
// Frames on disk are zero-based offsets. The displayed scene origin is independent.
const CutSheet=(()=>{
 const version='juniper-cut-sheet/1';
 const rlist=[[24],[25],[30],[48],[50],[60],[120],[12],[15],[24000,1001],[30000,1001],[60000,1001]];
 const rates=rlist.map(([n,d=1])=>({code:d===1?String(n):n+'/'+d,n,d,base:Math.round(n/d),label:d===1?String(n):(n/d).toFixed(3).replace(/0+$/,'')}));
 const limits={frames:1048574,shots:1200,name:80,note:360};
 const check=(cond,why='format')=>{if(!cond)throw new Error(why);};
 const int=v=>Number.isSafeInteger(v);
 function rate(code){
   const f=rates.find(r=>r.code===code);
   check(f,'fps');return f;
 }
 const pad=(n,l=2)=>String(n).padStart(l,'0');
 const secs=(f,c)=>{const {n,d}=rate(c);return f*d/n;};
 const atTime=(t,c)=>{const {n,d}=rate(c);return Math.floor(t*n/d+1e-5);};
 const sliceTime=(f,c)=>secs(f+.4,c);
 const clock=(f,c)=>{
   const base=rate(c).base,sec=Math.floor(f/base);
   return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60,f%base].map((n,i)=>pad(n,i===3&&base>=100?3:2)).join(':');
 };
 const trim=(s,max)=>{
   check(typeof s==='string');s=s.replace(/\r\n?/g,'\n');
   check(s.length<=max&&!/[\ud800-\udfff]/u.test(s)&&!/[\u0000-\u0008\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(s));
   return s.trim();
 };
 function validate(input){
   check(input?.format===version);
   const {fps,frames,origin}=input;
   rate(fps);
   check(int(origin)&&origin>=0&&int(frames)&&frames>0&&origin+frames-1<=limits.frames,'range');
   const title=trim(input.title,100);check(title&&!/[\n\t]/.test(title),'title');
   check(Array.isArray(input.cuts)&&input.cuts.length>=1&&input.cuts.length<=limits.shots,'count');
   let last=-1;
   const cuts=input.cuts.map((cut,i)=>{
     check(cut&&typeof cut==='object');const {at}=cut;
     check(int(at)&&at>last&&at<frames&&(!i?at===0:true),'order');last=at;
     const name=trim(cut.name,limits.name);
     check(!/[\n\t]/.test(name),'name');
     const note=trim(cut.note,limits.note);
     return {at,name,note};
   });
   return {format:version,title,fps,origin,frames,cuts};
 }
 const single=(title,frames,fps='24',origin=1)=>validate({format:version,title,fps,origin,frames,cuts:[{at:0,name:'',note:''}]});
 const parse=text=>validate(JSON.parse(text.replace(/^\uFEFF/,'')));
 const dump=p=>JSON.stringify(validate(p),null,2)+'\n';
 function index(p,f){
   let l=0,h=p.cuts.length;
   while(l+1<h){const k=(l+h)>>1;if(p.cuts[k].at>f)h=k;else l=k;}
   return l;
 }
 function span(p,i){
   const q=p.cuts[i];check(q,'index');
   const end=p.cuts[i+1]?.at??p.frames;
   return {...q,i,end,last:end-1,len:end-q.at,inFrame:p.origin+q.at,outFrame:p.origin+end-1};
 }
 function update(p,op,arg={}){
   const a=validate(p),{i,at,name,note}=arg;
   if(op==='split'){
     check(int(at)&&at>0&&at<a.frames,'range');
     const pos=index(a,at);check(a.cuts[pos].at!==at,'split');
     a.cuts.splice(pos+1,0,{at,name:name||'',note:note||''});
   }else if(op==='move'){
     check(int(i)&&i>0&&i<a.cuts.length,'first');a.cuts[i].at=at;
   }else if(op==='merge'){
     check(int(i)&&i>0&&i<a.cuts.length,'first');a.cuts.splice(i,1);
   }else if(op==='write'){
     check(int(i)&&!!a.cuts[i],'index');
     if(name!==undefined)a.cuts[i].name=name;
     if(note!==undefined)a.cuts[i].note=note;
   }else if(op==='header'){
     for(const k of ['title','fps','frames','origin'])if(arg[k]!==undefined)a[k]=arg[k];
   }else check(false);
   return validate(a);
 }
 const protect=v=>{
    const a=String(v);
    const x=/^\s*[=+@\-\uFF1D\uFF0B\uFF0D\uFF20]/u.test(a)?"'"+a:a;
    return '"'+x.replaceAll('"','""')+'"';
 };
 function csv(p){
   const a=validate(p),{origin,frames,fps}=a;
   const rows=[['shot','name','first_frame','last_frame','out_exclusive','length_frames','in_ndf','out_ndf_exclusive','seconds','fps','note']];
   a.cuts.forEach((c,i)=>{
     const {end,len,inFrame,outFrame}=span(a,i);
     rows.push([i+1,c.name,inFrame,outFrame,outFrame+1,len,clock(c.at,fps),clock(end,fps),secs(len,fps).toFixed(6),fps,c.note]);
   });
   return '\uFEFF'+rows.map(row=>row.map(protect).join(',')).join('\r\n')+'\r\n';
 }
 return {version,rates,limits,validate,int,rate,check,secs,atTime,sliceTime,clock,pad,parse,dump,span,index,update,single,csv};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CutSheet;
