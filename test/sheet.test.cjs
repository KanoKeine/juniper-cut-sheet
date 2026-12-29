'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const S=require('../src/count.js');
global.CutSheet=S;
const M=require('../src/frames.js');
const seed=S.single('Juniper',528);
const source=[1,67,177,239,300,360,437];
const sheet=source.slice(1).reduce((p,f)=>S.update(p,'split',{at:f-1}),seed);
test('sample film track, inclusive ranges, absolute scene origin',async()=>{
 const file=new Blob([fs.readFileSync(path.join(__dirname,'../src/demo/juniper.mp4'))]);
 assert.deepEqual(await M.scan(file),{kind:'constant',frames:528,fps:'24',seconds:22});
 assert.deepEqual(sheet.cuts.map((_,i)=>S.span(sheet,i).inFrame),source);
 assert.deepEqual(sheet.cuts.map((_,i)=>S.span(sheet,i).outFrame),[66,176,238,299,359,436,528]);
 assert.equal(S.span(sheet,3).len,61);
 assert.equal(S.index(sheet,175),1);
 assert.equal(S.index(sheet,176),2);
 const late=S.update(sheet,'header',{origin:1001});
 assert.equal(S.span(late,6).inFrame,1437);
 assert.equal(S.span(late,6).outFrame,1528);
 assert.equal(S.clock(sheet.frames,sheet.fps),'00:00:22:00');
});
test('240,000 round trips across every rate, including 1001-based cadences',()=>{
 for(const r of S.rates){
    for(let j=0;j<20000;j++){
      const f=j*4523%1048574;
      assert.equal(S.atTime(S.sliceTime(f,r.code),r.code),f);
      assert.equal(S.atTime(S.secs(f,r.code),r.code),f);
    }
 }
 assert.equal(S.secs(30000,'30000/1001'),1001);
 assert.equal(S.clock(30000,'30000/1001'),'00:16:40:00');
 assert.equal(S.clock(119,'120'),'00:00:00:119');
});
test('edit, allow one-frame shots, preserve original, reject crossed cuts',()=>{
 const moved=S.update(sheet,'move',{i:1,at:175});
 assert.equal(S.span(moved,1).len,1);
 assert.equal(S.span(sheet,1).len,110);
 assert.throws(()=>S.update(moved,'move',{i:1,at:176}));
 assert.throws(()=>S.update(moved,'move',{i:0,at:1}));
 assert.throws(()=>S.update(moved,'split',{at:176}));
 assert.throws(()=>S.update(moved,'split',{at:528}));
 assert.throws(()=>S.update(moved,'merge',{i:0}));
 assert.equal(S.span(S.update(moved,'merge',{i:1}),0).len,176);
 assert.equal(S.span(S.single('X',1,'12',0),0).outFrame,0);
});
test('deterministic long edit sequence partitions every frame exactly once',()=>{
 let p=S.single('edits',173),seed=19;
 for(let i=0;i<1400;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const at=1+seed%172;
   const k=S.index(p,at);
   p=p.cuts[k].at===at?S.update(p,'merge',{i:k}):S.update(p,'split',{at});
   let n=0;
   for(let m=0;m<p.cuts.length;m++){
     const q=S.span(p,m);
     assert.equal(q.at,n);
     for(;n<q.end;n++)assert.equal(S.index(p,n),m);
   }
   assert.equal(n,p.frames);
 }
});
test('UTF-8 data, CSV escaping and JSON reconstruction',()=>{
 const q=S.update(sheet,'write',{i:2,name:'  =2+2',note:'开门, "Check"\r\nagain'});
 const raw=S.dump(q);
 assert.deepEqual(S.parse('\ufeff'+raw),q);
 assert.equal(q.cuts[2].name,'=2+2');
 assert.equal(q.cuts[2].note,'开门, "Check"\nagain');
 const exportText=S.csv(q);
 assert(exportText.includes('"\u0027=2+2","177","238","239","62"'));
 assert(exportText.includes('"开门, ""Check""\nagain"'));
 assert(exportText.includes('"528","529"'));
 assert.equal(exportText.charCodeAt(0),65279);
});
test('invalid or out-of-range sheets fail without change',()=>{
 const base=S.dump(seed);
 for(const patch of [{format:'x'},{frames:0},{origin:-1},{frames:1048575},{origin:'1'},{fps:'23.976'},
    {cuts:[]},{cuts:[null]},{cuts:[{at:1,name:'abc',note:''}]},{title:'a\nb'},{title:'\ud800'},
    {cuts:[{at:0,name:'a'.repeat(81),note:''}]},{title:'  '},{cuts:[{at:0,name:'ok',note:'x'.repeat(361)}]}])
   assert.throws(()=>S.validate({...seed,...patch}));
 assert.equal(S.dump(seed),base);
});
test('unknown files yield unconfirmed cadence',async()=>{
 for(const n of [0,1,8,32,100])assert.deepEqual(await M.scan(new Blob([new Uint8Array(n)])),{kind:'unknown'});
});
