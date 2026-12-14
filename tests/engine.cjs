const G=require('../MoonlightServer/engine.js'),a=require('node:assert/strict');
const ids=(...ns)=>{const k={};return ns.map(n=>{k[n]=(k[n]||0)+1;return 4*(n-1)+k[n]-1;});};
const test=(name,tiles,moon=9)=>{const m=G.classify(tiles,moon);a.equal(m?.name||null,name);return m};
const one=test('싱글',[5]),two=test('페어',ids(3,3));
test('트리플',ids(2,2,2));
const dp=test('투 페어',ids(5,5,10,10)),q=test('포카드',ids(3,3,3,3));
a.ok(G.beats(q,dp)&&!G.beats(dp,q));
const st=test('스트레이트',[0,4,8,13,16]),fl=test('플러시',ids(1,3,5,8,10)),fh=test('풀하우스',ids(1,1,1,2,2)),sf=test('스트레이트 플러시',ids(1,2,3,4,5));
a.ok(G.beats(fl,st)&&G.beats(fh,fl)&&G.beats(sf,fh));
a.ok(!G.beats(two,one)&&!G.beats(dp,one)&&!G.beats(st,sf));
a.ok(G.beats(G.classify([32],9),G.classify([39],9)));
a.ok(G.beats(G.classify([9,11],5),G.classify([8,10],5)));
a.ok(G.beats(G.classify(ids(1,1,3,3),3),G.classify(ids(8,8,10,10),3)));
a.ok(G.beats(G.classify(ids(1,2,3,4,5),6),G.classify([0,5,8,12,16],6)));
test(null,[1,1]);test(null,[]);test(null,[60]);test(null,[0,3,4]);test(null,[0,4,8,12]);test(null,[1,4,8,12,16,20]);test(null,[38,0,5,10,12]);
test('스트레이트 플러시',ids(11,12,13,14,15));
a.ok(G.beats(G.classify([0],1),G.classify([59],1)));
a.deepEqual(G.settlement([[],[1],[2,3,4],[5,6,7,8,9,10,11],[12,13,14,15,16,17,18,19]],15,[100,100,100,100,100]).delta,[19,14,4,-16,-21]);
a.deepEqual(G.settlement([[],[1,3],[7,8,9],[10,11,12,13,14]],10,[100,100,100,100]).delta,[10,2,-2,-10]);
const s=G.settlement([[],[32],[1,4,7],[33,34,35]],9,[0,0,0,0]);
a.deepEqual(s.scores,[0,3,3,9]);a.deepEqual(s.delta,[15,3,3,-21]);a.equal(s.transfers.length,5);
let seed=6246682;
const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let turns=0,rounds=0,deficits=0,draws=0,maxTurns=0;
for(let game=0;game<90;game++){
 const seats=game%3+3;
 const g=G.start({rounds:5,seats,initial:game%2?50:100,easy:game%4===1},r);
 a.equal(g.table.size,2);a.equal(g.turn,0);a.ok(G.suggestions(g).length>0);
 a.ok(!G.act(g,[g.hands[1][0]]));
 for(let n=1;n<=5;n++){
  if(n>1){let prev=g.winner;a.ok(G.deal(g,r));a.equal(g.turn,prev);a.ok(!G.act(g,null));}
  a.equal(g.round,n);a.ok(!G.deal(g,r));
  const bank=g.bank.slice();
  while(!g.done){
   a.ok(g.log.length<300);
   const ids=g.turn===0&&g.table&&r()<.15?null:G.bot(g,r);
   const prevTurn=g.turn,shouldClear=g.passes===seats-2&&!ids;
   a.ok(G.act(g,ids));turns++;
   if(!g.done)a.equal(g.turn,(prevTurn+1)%seats);
   if(shouldClear){a.equal(g.table,null);a.equal(g.passes,0);}
  }
  rounds++;maxTurns=Math.max(maxTurns,g.log.length);
  const tiles=g.hands.flat().concat(g.log.flatMap(x=>x.move?.ids||[]));
  a.equal(tiles.length,G.limit(seats)*4);a.equal(new Set(tiles).size,tiles.length);
  a.equal(g.hands[g.winner].length,0);
  a.equal(g.bank.reduce((a,b)=>a+b,0),seats*g.config.initial);
  const result=g.history.at(-1);
  const calc=g.hands.map(h=>h.length+h.filter(t=>G.num(t)===g.moon).length*2);
  if(g.bank.some(b=>b<0))deficits++;
  if(new Set(calc).size<seats)draws++;
  a.deepEqual(calc,result.scores);
  a.deepEqual(result.delta,calc.map(n=>calc.reduce((acc,b)=>acc+b-n,0)));
  for(let t of result.transfers){bank[t.from]-=t.amount;bank[t.to]+=t.amount;}
  a.deepEqual(g.bank,bank);a.equal(g.history.length,n);
  a.ok(!G.act(g,null));
 }
 a.ok(!G.deal(g,r));
}
console.log({rounds,turns,deficits,draws,maxTurns});
