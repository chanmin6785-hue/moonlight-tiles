const assert=require('node:assert/strict'),{createServer,sweep,api}=require('../MoonlightServer/host.cjs'),G=require('../MoonlightServer/engine.js');
const server=createServer();
const opts={name:'가',seats:5,op:'create',initial:100,speed:300,rounds:3};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function run(){
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const root='http://127.0.0.1:'+server.address().port;
  const send=async(data,expected=200)=>{
    const r=await fetch(root+'/api',{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'}});
    const x=await r.json();assert.equal(r.status,expected,JSON.stringify(x).slice(0,150));return x;
  };
  const page=await fetch(root+'/');assert.equal(page.status,200);
  const qr=await fetch(root+'/qr?url='+encodeURIComponent(root+'/#ABCDEF'));assert.equal(qr.status,200);assert.ok((await qr.text()).includes('<path'));
  let turns=0;
  for(let seats=3;seats<=5;seats++){
    const room=await send({...opts,seats});const code=room.code;
    const players=[room];
    for(let i=1;i<seats;i++)players.push(await send({code,op:'join',name:'손님'+i}));
    const p=i=>({code,token:players[i].token});
    await send({op:'join',name:'여분',code},400);
    await send({...p(0),op:'poll',token:'no'},403);
    let now=await send({...p(0),op:'poll'});
    assert.equal(now.players.length,seats);
    const start={op:'start',rev:now.rev,seq:now.seq};
    await send({...p(1),...start},400);
    now=await send({...p(0),...start});
    for(let n=1;n<=3;n++){
      const hands=[];
      for(let i=0;i<seats;i++){
        const state=await send({...p(i),op:'poll'});
        assert.equal(state.game.turn,(now.game.turn+seats-i)%seats);
        assert.ok(!state.token&&state.game.hands.slice(1).flat().every(x=>x===null));
        hands.push(...state.game.hands[0]);
      }
      assert.deepEqual(hands.sort((a,b)=>a-b),Array.from({length:G.limit(seats)*4},(_,i)=>i));
      let turn=now.game.turn;
      await send({...p((turn+1)%seats),op:'play',seq:now.seq,ids:[0]},400);
      await send({...p(turn),op:'play',seq:now.seq,ids:[hands.length+1]},400);
      await send({...p(turn),op:'play',seq:now.seq,ids:null},400);
      for(let j=0;j<300;j++){
        const state=await send({...p(turn),op:'poll'});
        assert.equal(state.game.turn,0);
        const move={...p(turn),op:'play',seq:state.seq,ids:G.bot(state.game)};
        now=await send(move);turns++;
        if(j===0)await send(move,409);
        if(now.game.done)break;
        turn=(turn+1)%seats;
      }
      assert.ok(now.game.done);
      const done=await send({...p(0),op:'poll'});
      assert.equal(done.game.bank.reduce((a,b)=>a+b),seats*100);
      for(let i=1;i<seats;i++){
        const local=await send({...p(i),op:'poll'});
        assert.equal(local.game.bank[0],done.game.bank[i]);
        const x=local.game.history.at(-1);
        const net=x.transfers.reduce((n,t)=>n+(t.to===0?t.amount:t.from===0?-t.amount:0),0);
        assert.equal(x.delta[0],net);
      }
      if(n<3)now=await send({...p(0),op:'next',seq:done.seq});
    }
    now=await send({...p(0),op:'lobby',seq:now.seq});
    assert.equal(now.game,null);
    await send({...p(0),op:'leave'});
    const newHost=await send({...p(1),op:'poll'});assert.equal(newHost.host,1);
    console.log('HTTP integration passed',seats,turns);
  }
  const a=api(opts),b=api({op:'join',code:a.code,name:'나무'});
  const cred={code:a.code,token:a.token};
  const start=api({...cred,op:'start',seq:b.seq,rev:b.rev});
  sweep(Date.now()+35000);
  const next=api({op:'poll',code:b.code,token:b.token});assert.equal(next.host,1);assert.ok(!next.players[0].online);
  await wait(1650);
  const re=api({...cred,op:'poll'});assert.equal(re.players[0].online,true);
  assert.equal((re.game.turn+5)%5,1);
  console.log('reconnect + AI takeover passed',start.seq,re.seq);
}
run().catch(e=>{process.exitCode=1;console.error(e)}).finally(()=>{server.close();server.closeAllConnections()});
