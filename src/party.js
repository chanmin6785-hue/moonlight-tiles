const party={mode:'',raw:null,seat:0,human:0,cover:false,busy:false,down:false,info:null,
  token:'',room:null,watch:0,session:0,ip:0,pending:false};
const defaultNames=['하루','루비','밤이','토리','모모'];
const webEdition=document.documentElement.hasAttribute('data-static')||location.hostname.endsWith('.github.io');
const httpMode=!webEdition&&/^https?:$/.test(location.protocol);
const sessionKey='mt-session-2';
function memo(store,k,v){
  try{
    const s=window[store];
    if(v===null)s.removeItem(k);
    else if(v!==undefined)s.setItem(k,v);
    return s.getItem(k)||'';
  }catch{return '';}
}
function identity(i){
  const n=g.bank.length,id=(i+party.seat)%n;
  if(party.mode==='net'){
    const p=party.room.players[id];
    return {id,name:p.name,tag:!p.human?'AI':!p.online?'대행':i===0?'나':p.host?'방장':''};
  }
  if(party.mode==='local')return {id,name:party.list[id],tag:id>=party.human?'AI':''};
  return {id,name:i?defaultNames[id]:'나',tag:i?'AI':''};
}
function arrangeSeats(){
  const n=g.hands.length,dirs={3:['south','west','east'],4:['south','west','north','east'],5:['south','west','north nw','north ne','east']}[n];
  $('app').dataset.count=n;
  $('app').dataset.mode=party.mode;
  $('party').lastElementChild.textContent=party.mode==='net'?'내 방':party.mode==='local'?'함께 하기':'같이 하기';
  names=g.bank.map((v,i)=>identity(i).name);
  for(let i=0;i<5;i++){
    const el=$('seat'+i);
    if(i>=n){el.hidden=true;el.innerHTML='';delete el.dataset.face;continue;}
    el.hidden=false;el.className='seat '+dirs[i];seat(i);
  }
}
function roundButtons(last){
  if(party.mode==='net'){
    const host=party.room.host===party.seat;
    return (host?'':'<p class="small">방장이 '+(last?'대기실로 돌아가면':'다음 라운드를 시작하면')+' 자동으로 이동해요.</p>')+
      '<div class="group">'+btn('mp-leave','방 나가기')+(host?btn(last?'mp-lobby':'mp-next',last?'대기실로':'다음 라운드',true):'')+'</div>';
  }
  if(party.mode==='local')return '<div class="group">'+btn('mp-exit','그만하기')+btn(last?'mp-repeat':'mp-next',last?'한 번 더':'다음 라운드',true)+'</div>';
  return '<div class="group">'+btn('party','같이 하기')+(last?btn('setup','설정 변경')+btn('again','한 번 더',true):btn('next','다음 라운드',true))+'</div>';
}
let toastTimer;
function toast(msg){
  const el=$('toast');(dlg.open?dlg:document.body).append(el);
  el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{el.classList.remove('show');document.body.append(el);},3200);
}
function seatSelector(value){
  return selectBox('테이블 크기','seats',value,[[5,'5인 · 60장'],[4,'4인 · 52장'],[3,'3인 · 36장']]);
}
function options(){
  return seatSelector(5)+selectBox('라운드 수','mpRounds',5,[1,3,5,7].map(n=>[n,n+'라운드']))+
    selectBox('시작 코인','mpCoins',100,[50,64,100,200].map(n=>[n,n+'코인']))+
    '<details><summary>AI 설정</summary>'+selectBox('진행 속도','mpSpeed',prefs.speed,[[1050,'천천히'],[680,'보통'],[300,'빠르게']])+
    selectBox('난이도','mpLevel',0,[[1,'쉬움'],[0,'보통']])+'</details>';
}
function getOptions(){
  return {seats:+$('seats').value,rounds:+$('mpRounds').value,initial:+$('mpCoins').value,
    speed:+$('mpSpeed').value,easy:!!+$('mpLevel').value,fair:true};
}
function validName(v){return /^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_]{1,6}$/u.test(v);}
function home(code=''){
  let name=memo('localStorage','mt-name');
  if(!validName(name))name='';
  const byLink=!!code;
  const local='<button class="localBtn" data-action="mp-local">'+icon('friends')+'한 기기로 번갈아 하기 <span>2~5명　›</span></button>';
  if(webEdition){
    modal('같이 하기',
      '<p>한 화면을 돌려 쓰면서 친구와 플레이할 수 있어요. 자기 차례에만 손패가 보여요.</p>'+
      btn('mp-local','한 기기로 2~5명 플레이',true)+
      '<section class="lanHelp"><b>각자 기기로 하려면</b><p>같은 네트워크에 연결한 Windows PC에서 <a href="https://github.com/chanmin6785-hue/moonlight-tiles/raw/refs/heads/main/downloads/MoonlightTiles-Multiplayer.zip">멀티플레이 ZIP</a>을 풀고 <b>멀티플레이 시작.cmd</b>를 실행하세요. PC에는 Node.js가 필요해요. 방을 만들어 QR 코드로 초대하세요.</p></section>'+
      '<div class="group">'+btn('mp-copyweb','게임 링크 복사')+btn('mp-solo','혼자 하기')+'</div>',true);
    dlg.dataset.screen='home';
    return;
  }
  const form='<label class="textField">닉네임<input id="nickname" maxlength="6" autocomplete="nickname" placeholder="한글·영문·숫자 1~6자" value="'+name+'"></label>'+
    (byLink?'':'<button class="action primary" data-action="mp-createForm">'+icon('friends')+'새 방 만들기</button>')+
    '<div class="sep">친구 방에 참가</div><div class="codeRow"><input id="roomCode" maxlength="6" aria-label="방 코드" autocomplete="off" autocapitalize="characters" placeholder="방 코드 6자리" value="'+code+'">'+btn('mp-join','참가하기',byLink)+'</div>';
  modal(byLink?'친구가 초대했어요':'같이 하기',httpMode?
    '<p class="small">'+(byLink?'닉네임을 입력하고 참가하기를 누르세요.':'같은 네트워크에서 각자 연결해요. 남는 자리는 AI가 채워요.')+'</p>'+form+(byLink?btn('mp-home','메인으로'):local+btn('mp-solo','혼자 하기')):
    '<p>친구와 이 화면을 돌려 쓰거나, 같은 네트워크에서 각자 기기로 플레이해요.</p>'+local+
    '<section class="lanHelp"><b>각자 기기로 하기</b><p>PC에서 게임 폴더의 <b>멀티플레이 시작.cmd</b>를 실행하세요. 새로 열린 화면에서 방을 만들고 친구에게 QR 코드를 보여 주세요.</p></section>'+btn('mp-solo','혼자 하기'),true);
  dlg.dataset.screen='home';
  if(httpMode){
    $('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,''));
    for(const el of [$('nickname'),$('roomCode')])el.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();action($('roomCode').value?'mp-join':'mp-createForm');}
    });
    if(!name&&!matchMedia('(pointer:coarse)').matches)$('nickname').focus();
  }
}
function getName(){
  const v=$('nickname').value.trim().normalize('NFC');
  if(!validName(v)){toast('닉네임을 한글·영문·숫자 1~6자로 입력해 주세요.');$('nickname').focus();return '';}
  party.tempName=v;memo('localStorage','mt-name',v);return v;
}
function createForm(){
  const name=getName();if(!name)return;
  modal('새 방 만들기','<p class="small">방장 '+name+' · 두 명부터 시작할 수 있어요.</p>'+options()+
    '<div class="group">'+btn('mp-home','뒤로')+btn('mp-create','방 만들기',true)+'</div>',true);
}
function localForm(){
  modal('한 기기로 번갈아 하기','<p class="small">자기 차례일 때만 손패를 열어 보세요. 화면을 새로고침하면 이번 대전은 끝나요.</p>'+
    selectBox('참가 인원','mpCount',2,[2,3,4,5].map(i=>[i,i+'명']))+'<div id="players"></div>'+options()+
    '<div class="group">'+btn('mp-home','뒤로')+btn('mp-go','시작하기',true)+'</div>',true);
  const players=()=>{
    const n=+$('mpCount').value;
    const old=[...$('players').querySelectorAll('input')].map(e=>e.value);
    $('players').innerHTML=Array.from({length:n},(_,i)=>'<label class="textField">'+(i+1)+'번 이름<input maxlength="6" placeholder="'+defaultNames[i]+'"></label>').join('');
    [...$('players').querySelectorAll('input')].forEach((el,i)=>el.value=old[i]||'');
    for(const opt of $('seats').options)opt.disabled=+opt.value<n;
    if(+$('seats').value<n)$('seats').value=n;
  };
  $('mpCount').onchange=players;players();
}
function localStart(){
  const config=getOptions(),human=+$('mpCount').value;
  const list=defaultNames.slice(0,config.seats);
  [...$('players').querySelectorAll('input')].forEach((e,i)=>list[i]=e.value.trim().normalize('NFC')||defaultNames[i]);
  if(!list.every(validName)||new Set(list.slice(0,human)).size!==human)return toast('서로 다른 이름을 한글·영문·숫자 1~6자로 입력해 주세요.');
  Object.assign(party,{mode:'local',list,seat:0,human,raw:Game.start(config)});
  localTurn();
}
function localTurn(){
  clearTimeout(timer);
  const raw=party.raw;
  party.cover=!raw.done&&raw.turn<party.human;
  if(party.cover)party.seat=raw.turn;
  g=Game.view(raw,party.seat);
  if(!party.cover&&!raw.done&&dlg.open)dlg.close();
  render(!party.cover);
  if(party.cover){
    modal('다음 차례','<div class="handoff">'+avatar(party.seat)+'<h3>'+party.list[party.seat]+' 차례예요</h3><p>기기를 넘긴 뒤 본인만 타일을 확인하세요.</p></div>'+
      '<div class="group">'+btn('mp-exit','그만하기')+btn('mp-open','내 타일 보기',true)+'</div>',true);
    dlg.dataset.screen='curtain';
  }
}
function localMove(ids){
  if(!Game.act(party.raw,ids))return;
  tone(party.raw.done?'end':ids?'place':'pass');localTurn();
}
function exitParty(showHome=true){
  clearTimeout(party.watch);clearTimeout(timer);
  Object.assign(party,{session:party.session+1,mode:'',raw:null,seat:0,token:'',room:null,cover:false,busy:false,down:false,pending:false});
  memo('sessionStorage',sessionKey,null);
  if(httpMode&&location.hash)location.hash='';
  if(dlg.open)dlg.close();
  g=soloGame;render();
  if(showHome)home();
}
function invite(){
  const urls=party.info?.urls||[];
  if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return [location.origin];
  return urls.length?urls:[location.origin];
}
function lobby(){
  const r=party.room,host=r.host===r.seat,connected=r.players.filter(p=>p.online).length,urls=invite();
  const url=urls[party.ip%urls.length]+'/#'+r.code;
  const loopback=url.startsWith('http://127.')||url.startsWith('http://localhost');
  const rows=r.players.map((p,i)=>'<div class="rowPlayer">'+avatar(i)+'<strong>'+(p.human?p.name:'빈자리')+(i===r.seat?' <em>나</em>':'')+'</strong><span>'+
    (!p.human?'시작 시 AI':!p.online?'재접속 대기':p.host?'방장':'참가 중')+'</span></div>').join('');
  const body='<div class="roomhead"><div><span>방 코드</span><strong>'+r.code+'</strong><small>'+r.config.seats+'인 · '+r.config.rounds+'라운드 · '+r.config.initial+'코인</small></div>'+
    '<img alt="참가 QR 코드" width="120" height="120" src="/qr?url='+encodeURIComponent(url)+'"></div>'+
    '<p class="inviteNote">'+(loopback?'같은 PC에서만 쓸 수 있는 주소예요. 네트워크 연결을 확인하세요.':'같은 네트워크에서 QR 코드를 스캔하거나 링크를 여세요.')+'</p>'+
    '<div class="invLink"><input id="invLink" readonly aria-label="초대 링크" value="'+url+'"><button data-action="mp-copy">복사</button></div>'+
    (urls.length>1?'<button class="otherIp" data-action="mp-ip">다른 네트워크 주소 보기 ('+(party.ip%urls.length+1)+'/'+urls.length+')</button>':'')+
    '<div class="roster">'+rows+'</div><div class="group">'+btn('mp-leave','방 나가기')+
      (host?'<button data-action="mp-start" class="action primary" '+(connected<2?'disabled':'')+'>'+(connected<2?'친구 기다리는 중':'게임 시작')+'</button>':'<span class="waitLabel">방장이 시작하면 입장해요</span>')+'</div>';
  modal('대기실 · '+connected+'명 접속',body,true);
  dlg.dataset.screen='lobby';
}
function partyInfo(){
  const net=party.mode==='net';
  modal(net?'내 방 · '+party.room.code:'한 기기 대전','<p>'+g.bank.length+'인 · '+g.config.rounds+'라운드 · '+g.config.initial+'코인</p>'+
    (net?'<p>접속이 30초 이상 끊기면 AI가 대신 둬요. 같은 탭에서 다시 연결하면 내 자리로 돌아와요.</p>':'<p>이번 대전은 이 화면에서만 진행돼요. 차례가 바뀌면 다음 사람에게 기기를 넘겨주세요.</p>')+
    '<div class="group">'+btn(net?'mp-leave':'mp-exit',net?'방 나가기':'그만하기')+btn('close','계속하기',true)+'</div>');
}
async function copyInvite(){
  const input=$('invLink');
  try{await navigator.clipboard.writeText(input.value);toast('초대 링크를 복사했어요.');}
  catch{input.focus();input.select();toast(document.execCommand('copy')?'초대 링크를 복사했어요.':'선택한 주소를 복사해 주세요.');}
}
