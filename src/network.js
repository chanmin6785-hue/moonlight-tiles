async function request(body){
  const cancel=new AbortController(),limit=setTimeout(()=>cancel.abort(),4800);
  try{
    const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:cancel.signal});
    const data=await res.json();
    if(!res.ok)throw Object.assign(new Error(data.error),{status:res.status});
    return data;
  }finally{clearTimeout(limit);}
}
function updateRoom(data){
  const prev=party.room;
  if(data.same||prev&&prev.rev>=data.rev)return;
  party.room=data;party.seat=data.seat;
  if(!data.game){lobby();return;}
  const newHand=!prev?.game||prev.game.round!==data.game.round;
  const changed=!prev||prev.seq!==data.seq;
  if(newHand&&dlg.open)dlg.close();
  g=data.game;
  if(!changed){
    arrangeSeats();
    if(g.done)results();
    else selection();
    return;
  }
  tone(g.done?(g.winner===0?'win':'end'):g.turn===0?'turn':g.log.at(-1)?.move?'place':'pass');
  render(!newHand&&!!g.log.at(-1)?.move);
}
function watch(delay=620){
  clearTimeout(party.watch);
  if(party.mode==='net')party.watch=setTimeout(()=>command('poll'),delay);
}
async function command(op,params={}){
  const poll=op==='poll',entering=['create','join','resume'].includes(op),session=party.session;
  if(party.busy||poll&&party.pending)return;
  clearTimeout(party.watch);
  if(poll)party.pending=true;
  else party.busy=true;
  try{
    const r=party.room;
    if(op==='play')selection();
    const data=await request({op:op==='resume'?'poll':op,code:r?.code,token:party.token,seq:r?.seq,rev:r?.rev,...params});
    if(session!==party.session)return;
    if(poll)party.pending=false;
    else party.busy=false;
    if(op==='leave'){exitParty();return;}
    if(entering){
      Object.assign(party,{mode:'net',token:data.token||params.token,ip:0,raw:null});
      memo('sessionStorage',sessionKey,JSON.stringify({code:data.code,token:party.token}));
    }
    const recovering=party.down;party.down=false;
    if(recovering&&!data.game&&party.room?.game){g=party.room.game;render();}
    updateRoom(data);
    if(recovering)toast('다시 연결됐어요.');
  }catch(error){
    if(session!==party.session)return;
    if(poll)party.pending=false;
    else party.busy=false;
    if(op==='leave'){exitParty();return;}
    if(op==='resume'||!entering&&[403,404].includes(error.status)){
      exitParty();toast('방에 다시 연결하지 못했어요. 방 코드를 확인해 주세요.');return;
    }
    if(!error.status&&!entering){
      if(!party.down)toast('서버 연결을 확인하고 있어요.');
      party.down=true;
    }else toast(error.status?error.message:'서버를 찾을 수 없어요. 서버 창을 확인하세요.');
    if(party.room?.game&&!g.done)selection();
  }finally{
    if(session===party.session&&!party.busy)watch(party.down?1800:document.hidden?4000:600);
  }
}
function partyAction(a){
  if(a==='party'){
    if(party.mode)partyInfo();else home();
    return true;
  }
  if(!a.startsWith('mp-'))return false;
  if(party.busy)return true;
  switch(a.slice(3)){
    case 'home':home();break;
    case 'createForm':createForm();break;
    case 'create':command('create',{name:party.tempName,...getOptions()});break;
    case 'restore':
      modal('이전 경기 불러오기','<p>현재 혼자 하던 경기를 이전 버전의 4인 경기로 교체해요. 진행 중이던 라운드는 원래 타일로 마무리해요.</p><div class="group">'+btn('close','취소')+btn('mp-load','불러오기',true)+'</div>',true);
      break;
    case 'load':{
      try{
        const old=JSON.parse(memo('localStorage','moonlight-forest-v1')).game;
        if(old.hands.length!==4)throw Error();
        old.config.legacy=old.round;
        if(old.table)old.table=Game.classify(old.table.ids,old.moon);
        g=old;dlg.close();render();
      }catch{toast('이전 게임을 열지 못했어요.');}
      break;
    }
    case 'join':{
      const name=getName(),code=$('roomCode').value.trim().toUpperCase();
      if(!name)break;
      if(!/^[A-Z2-9]{6}$/.test(code))toast('방 코드 6자리를 입력하세요.');
      else command('join',{name,code});
      break;
    }
    case 'copy':copyInvite();break;
    case 'ip':party.ip++;lobby();break;
    case 'start':command('start');break;
    case 'next':
      if(party.mode==='net')command('next');
      else {Game.deal(party.raw);localTurn();}
      break;
    case 'lobby':command('lobby');break;
    case 'local':localForm();break;
    case 'go':localStart();break;
    case 'open':party.cover=false;dlg.close();tone('turn');render();break;
    case 'repeat':party.raw=Game.start(party.raw.config);localTurn();break;
    case 'copyweb':{
      const link=new URL('./',location.href).href;
      Promise.resolve().then(()=>navigator.clipboard.writeText(link))
        .then(()=>toast('게임 링크를 복사했어요.'))
        .catch(()=>window.prompt('아래 게임 링크를 복사하세요.',link));
      break;
    }
    case 'solo':dlg.close();render();break;
    case 'leave':case 'exit':
      if(party.mode==='net'&&!party.room.game)command('leave');
      else modal('대전에서 나갈까요?',party.mode==='net'?'<p>이 자리는 AI가 맡아요. 방장이 나가면 다른 참가자에게 방장을 넘겨요.</p>':'<p>지금 진행하는 한 기기 대전이 끝나요.</p>',
        true);
      if(party.mode!=='net'||party.room.game){
        dlg.insertAdjacentHTML('beforeend','<div class="group">'+btn('mp-stay','계속하기',true)+btn('mp-confirm','나가기')+'</div>');
        dlg.dataset.screen='confirm';
      }
      break;
    case 'stay':
      if(party.cover)localTurn();
      else if(g.done)results();
      else dlg.close();
      break;
    case 'confirm':if(party.mode==='net')command('leave');else exitParty();break;
  }
  return true;
}
async function initParty(){
  if(webEdition&&new URLSearchParams(location.search).get('mode')==='local'){
    localForm();
    return;
  }
  if(!httpMode)return;
  const code=location.hash.slice(1).toUpperCase();
  const inviteCode=/^[A-Z2-9]{6}$/.test(code)?code:'';
  home(inviteCode);
  try{party.info=await (await fetch('/info')).json();}catch{party.info={};}
  let prev;
  try{prev=JSON.parse(memo('sessionStorage',sessionKey));}catch{}
  if(prev?.code&&prev.token&&(!inviteCode||inviteCode===prev.code)&&dlg.dataset.screen==='home')command('resume',prev);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&party.mode==='net')watch(1);});
  window.addEventListener('online',()=>watch(5));
}
