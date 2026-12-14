'use strict';
// All tile IDs are unique integers. A suit breaks equal ranks.
const Game = (() => {
  const num = t => 1 + (t >> 2), suit = t => t % 4;
  const power = (t, moon) => num(t) === moon ? 16 : num(t);
  const value = (t, moon) => 4*power(t,moon) + suit(t);
  const cost = (hand, moon) => hand.reduce((n,t)=>n + (num(t)===moon ? 3 : 1),0);
  const kinds = [[],['싱글'],['페어'],['트리플'],['투 페어','포카드'],['스트레이트','플러시','풀하우스','스트레이트 플러시']];
  function classify(tiles,moon) {
    const size = tiles.length;
    if (!size || size>5 || new Set(tiles).size!==size || tiles.some(t=>!Number.isInteger(t)||t<0||t>=60)) return null;
    const ids = tiles.slice().sort((a,b)=>a-b);
    const byPower = ids.slice().sort((a,b)=>value(b,moon)-value(a,moon));
    const groups = new Map();
    for (const t of byPower) {
      if(!groups.has(num(t))) groups.set(num(t),[]);
      groups.get(num(t)).push(t);
    }
    const all = [...groups.values()].sort((a,b)=>b.length-a.length);
    const hi = all[0], top = hi[0];
    let tier=0, key=value(top,moon);
    if(size<=3) {
      if (hi.length!==size) return null;
    } else if(size===4) {
      if (hi.length===4) tier=1;
      else if(hi.length===2 && all[1].length===2)
        key=(power(top,moon)*17+power(all[1][0],moon))*4+suit(top);
      else return null;
    } else {
      const run=all.length===5 && num(ids[4])-num(ids[0])===4;
      const flush=ids.every(t=>suit(t)===suit(ids[0]));
      if(run){tier=flush?3:0;key=ids[4];}
      else if(flush){tier=1;key=byPower.reduce((k,t)=>k*17+power(t,moon),0)*4+suit(top);}
      else if(hi.length===3 && all[1]?.length===2) tier=2;
      else return null;
    }
    return {ids,size,tier,key,name:kinds[size][tier]};
  }
  function beats(a,b) {
    return !!a && (!b || (a.size===b.size && (a.tier>b.tier || (a.tier===b.tier && a.key>b.key))));
  }
  function moves(hand,moon,target=null){
    const found=[], chosen=[];
    function walk(start,need) {
      if(!need) {
        const move=classify(chosen,moon);
        if(beats(move,target)) found.push(move);
        return;
      }
      for(let i=start;i<=hand.length-need;i++){
        chosen.push(hand[i]);walk(i+1,need-1);chosen.pop();
      }
    }
    if(target) walk(0,target.size);
    else for(let n=1;n<=5;++n) walk(0,n);
    return found;
  }
  function settlement(hands,moon,balances) {
    const left=hands.map(h=>h.length), scores=hands.map(h=>cost(h,moon));
    const delta=hands.map(()=>0), transfers=[];
    for(let i=0;i<hands.length;i++) for(let j=i+1;j<hands.length;j++){
      const d=scores[j]-scores[i];
      delta[i]+=d;delta[j]-=d;
      if(d) transfers.push({from:d>0?j:i,to:d>0?i:j,amount:Math.abs(d)});
    }
    return {left,scores,moon,delta,transfers,balances:balances.map((v,i)=>v+delta[i])};
  }
  const limit=n=>({3:9,4:13,5:15})[n];
  function shuffled(rng,n) {
    const deck=Array.from({length:limit(n)*4},(_,i)=>i);
    for(let i=deck.length-1;i>0;i--) {
      const j=Math.floor(rng()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    const each=deck.length/n;
    return Array.from({length:n},(_,i)=>deck.slice(i*each,(i+1)*each).sort((a,b)=>a-b));
  }
  function start(config={rounds:5,initial:100},rng=Math.random) {
    const n=config.seats||4;
    const g={config,round:0,bank:Array(n).fill(config.initial),history:[],winner:config.fair?Math.floor(rng()*n):n-1};
    deal(g,rng,true);
    return g;
  }
  function deal(g,rng=Math.random,first=false){
    if(!first && (!g.done || g.round>=g.config.rounds)) return false;
    const n=g.bank.length,practice=first&&!g.config.fair;
    const moon=1+Math.floor(rng()*limit(n));
    let hands,open=null;
    // The opening deal teaches pairs. Later rounds use an unconstrained shuffle.
    for(let attempt=0;attempt<60;attempt++){
      hands=shuffled(rng,n);
      if(!practice) break;
      const pairs=moves(hands[n-1],moon,{size:2,tier:0,key:0}).sort((a,b)=>a.key-b.key);
      open=pairs.find(m=>m.key<24);
      if(open && moves(hands[0],moon,open).length && hands[0].some(t=>num(t)===moon)) break;
    }
    Object.assign(g,{hands,moon,turn:g.winner,passes:0,table:null,owner:null,
      done:false,round:g.round+1,log:[],tags:Array(n).fill('')});
    if(practice) act(g,(open||classify([hands[n-1][0]],moon)).ids);
    return true;
  }
  function act(g,ids){
    if(g.done) return false;
    const i=g.turn, h=g.hands[i];
    if(ids===null){
      if(!g.table) return false;
      g.tags[i]='패스';
      g.log.push({i,move:null});
      if(++g.passes===g.bank.length-1){
        g.turn=g.owner;g.table=null;g.passes=0;g.owner=null;g.tags.fill('');
        return true;
      }
    } else {
      const m=classify(ids,g.moon);
      if(!beats(m,g.table) || !ids.every(t=>h.includes(t))) return false;
      g.hands[i]=h.filter(t=>!ids.includes(t));
      g.log.push({i,move:m});
      g.passes=0;g.owner=i;g.table=m;g.tags.fill('');g.tags[i]=m.name;
      if(g.hands[i].length===0){
        g.done=true;g.winner=i;
        const result=settlement(g.hands,g.moon,g.bank);
        g.history.push(result);g.bank=result.balances.slice();
        return true;
      }
    }
    g.turn=(i+1)%g.bank.length;
    return true;
  }
  // The bot sees only its rack, the played tiles, and public rack sizes.
  function suggestions(g) {
    const hand=g.hands[g.turn], moon=g.moon;
    const possible=moves(hand,moon);
    const choices=possible.filter(m=>beats(m,g.table));
    const urgent=g.hands.some((h,i)=>i!==g.turn && h.length<=2);
    const mask=ids=>ids.reduce((a,t)=>a|(1<<hand.indexOf(t)),0);
    const groupMasks=possible.filter(m=>m.size>1).map(m=>mask(m.ids));
    const memo=[0];
    function minTurns(bits){
      if(memo[bits]!==undefined) return memo[bits];
      const bit=bits&-bits;
      let n=1+minTurns(bits^bit);
      for(const v of groupMasks) if((v&bit) && (v&bits)===v) n=Math.min(n,1+minTurns(bits^v));
      return memo[bits]=n;
    }
    const rating=m=>{
      const remaining=((1<<hand.length)-1)^mask(m.ids);
      const turns=minTurns(remaining);
      const strength=m.ids.reduce((n,t)=>n+value(t,moon),0)/m.size;
      const useHigh=!!g.table && (urgent || turns===1);
      return turns*30 - m.size*6 + (useHigh?-1:1)*(strength*.38 + m.tier*3) - (urgent?cost(m.ids,moon)*2:0);
    };
    const rated=choices.map(m=>({m,r:rating(m)}));
    return rated.sort((a,b)=>a.r-b.r || a.m.key-b.m.key).map(x=>x.m);
  }
  function bot(g,rng=Math.random) {
    const choices=suggestions(g);
    if (!choices.length) return null;
    if(g.config.easy && choices.length>1 && rng()<.48) return choices[Math.floor(rng()*choices.length)].ids;
    return choices[0].ids;
  }
  // Rotate public positions so every player sees their own seat at the bottom.
  function view(g,seat){
    const n=g.bank.length, rel=i=>i==null?null:(i+n-seat)%n;
    const rotate=a=>a.slice(seat).concat(a.slice(0,seat));
    const history=g.history.map(r=>({
      moon:r.moon,left:rotate(r.left),scores:rotate(r.scores),delta:rotate(r.delta),balances:rotate(r.balances),
      transfers:r.transfers.map(t=>({from:rel(t.from),to:rel(t.to),amount:t.amount}))
    }));
    return {config:g.config,round:g.round,done:g.done,moon:g.moon,table:g.table,passes:g.passes,
      turn:rel(g.turn),owner:rel(g.owner),winner:rel(g.winner),bank:rotate(g.bank),tags:rotate(g.tags),
      log:g.log.map(t=>({i:rel(t.i),move:t.move})),history,
      hands:rotate(g.hands).map((h,i)=>i&&!g.done?Array(h.length).fill(null):h.slice())};
  }
  return {num,suit,cost,power,classify,beats,moves,start,deal,act,settlement,suggestions,bot,view,limit};
})();
if (typeof module!=='undefined') module.exports=Game;
