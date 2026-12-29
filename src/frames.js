'use strict';
// Inspect an unfragmented local ISO media container without decoding frames
// or reading its media payload. Other containers can use manual rate entry.
const MovieInfo=(()=>{
 const {limits,rates,check}=CutSheet;
 const tag=(view,i)=>String.fromCharCode(...[0,1,2,3].map(j=>view.getUint8(i+j)));
 const u32=(v,p)=>v.getUint32(p);
 const u64=(v,p)=>{const n=v.getUint32(p)*4294967296+v.getUint32(p+4);check(Number.isSafeInteger(n));return n;};
 function header(v,p,room){
   check(room>=8);
   let size=u32(v,p),head=8;
   const name=tag(v,p+4);
   if(size===0)size=room;
   else if(size===1){size=u64(v,p+8);head=16;}
   check(size>=head&&size<=room);
   return {name,size,head};
 }
 function children(v,name){
   let i=0,max=0,out=[];
   while(i<v.byteLength){
     check(++max<=5000);
     const box=header(v,i,v.byteLength-i);
     if(box.name===name)out.push(new DataView(v.buffer,v.byteOffset+i+box.head,box.size-box.head));
     i+=box.size;
   }
   return out;
 }
 function inspect(moov){
   const first=(v,k)=>{const a=children(v,k);check(a.length===1);return a[0];};
   if(children(moov,'mvex').length)return {kind:'fragmented'};
   const tracks=children(moov,'trak');check(tracks.length>0&&tracks.length<=64);
   let video=null;
   for(const t of tracks){
     const media=first(t,'mdia');
     if(tag(first(media,'hdlr'),8)!=='vide')continue;
     if(video)return {kind:'multiple'};
     for(const edits of children(t,'edts')){
       const list=first(edits,'elst'),wide=list.getUint8(0)===1;
       if(u32(list,4)!==1||list.getInt32(wide?16:12)<0||u32(list,wide?24:16)!==65536)return {kind:'edited'};
     }
     video=media;
   }
   check(video);const mdhd=first(video,'mdhd');
   const scale=u32(mdhd,mdhd.getUint8(0)===1?20:12);check(scale>0);
   const stbl=first(first(video,'minf'),'stbl'),times=first(stbl,'stts');
   const groups=u32(times,4);check(groups>0&&groups<=limits.frames);
   let total=0,delta=0;
   for(let i=0;i<groups;i++){
     const n=u32(times,8+i*8),d=u32(times,12+i*8);check(n&&d);
     if(delta&&d!==delta)return {kind:'variable'};
     total+=n;delta=d;check(total<=limits.frames,'range');
   }
   const size=children(stbl,'stsz');
   if(size.length)check(u32(size[0],8)===total);
   // B frames are stored in decode order. Uniform decode time alone is not enough.
   for(const offsets of children(stbl,'ctts')){
     const pts=new Float64Array(total),groups=u32(offsets,4);let id=0;
     check(groups>0&&groups<=total);
     for(let j=0;j<groups;j++){
       const q=8+j*8,count=u32(offsets,q),off=offsets.getUint8(0)===1?offsets.getInt32(q+4):u32(offsets,q+4);
       check(count>0&&count+id<=total);
       for(let k=0;k<count;k++){pts[id]=id*delta+off;id++;}
     }
     check(id===total);pts.sort();
     for(let i=1;i<total;i++)if(pts[i]-pts[i-1]!==delta)return {kind:'variable'};
   }
   const rate=rates.find(r=>r.n*delta===scale*r.d);
   return rate?{kind:'constant',frames:total,fps:rate.code,seconds:total*delta/scale}:{kind:'other',frames:total};
 }
 async function scan(file){
   try{
     const view=async(a,b)=>new DataView(await file.slice(a,b).arrayBuffer());
     let p=0;
     for(let i=0;i<128&&p+8<=file.size;i++){
       const box=header(await view(p,Math.min(file.size,p+16)),0,file.size-p);
       if(box.name==='moov'){
         check(box.size<16*1024*1024);
         return inspect(await view(p+box.head,p+box.size));
       }
       p+=box.size;
     }
   }catch{}
   return {kind:'unknown'};
 }
 return {scan};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MovieInfo;
