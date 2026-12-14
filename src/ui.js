const $=s=>document.getElementById(s);
const key='moonlight-forest-v2';
let names=[];
const dlg=$('modal');
let g,prefs={sound:true,sort:0,speed:680},picked=[],hintIndex=0,choices=[],timer=0,context=null,stored=true;
try{
  const data=JSON.parse(localStorage.getItem(key)||'null');
  if(data && [3,4,5].includes(data.game?.hands?.length) && data.game?.history){
    g=data.game;Object.assign(prefs,data.prefs);
    if(g.table)g.table=Game.classify(g.table.ids,g.moon);
  }
}catch{stored=false;}
if(!g) g=Game.start({seats:5,rounds:5,initial:100});
let soloGame=g;
function save(){
  if(!party.mode)soloGame=g;
  try{if(!party.mode)localStorage.setItem(key,JSON.stringify({game:g,prefs}));stored=true;}catch{stored=false;}
}
function tone(kind){
  if(!prefs.sound) return;
  try {
    if(!context && navigator.userActivation?.hasBeenActive===false) return;
    if(!context) context=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state==='suspended') context.resume();
    const tunes={tap:[740],place:[354,495],pass:[246,196],turn:[587,880],win:[523,659,784,1047],end:[523,392,440],toggle:[660,880]};
    const notes=tunes[kind]||tunes.tap;
    notes.forEach((freq,i)=>{
      const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime+i*(kind==='place'?.034:.086);
      const dur=['end','win','turn','toggle'].includes(kind)?.38:.105;
      osc.type=kind==='place'?'triangle':'sine';osc.frequency.value=freq;
      gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.058,t+.008);
      gain.gain.exponentialRampToValueAtTime(.001,t+dur);osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+dur+.01);
    });
  }catch{}
}
const myTurn=()=>!g.done&&g.turn===0&&!party.cover&&!party.busy&&!party.down;
const sign=n=>n>0?'+'+n:String(n);
const signed=n=>'<strong class="'+(n>0?'gain':n<0?'loss':'')+'">'+sign(n)+'</strong>';
const isMoon=t=>Game.num(t)===g.moon;
const label=t=>suitNames[Game.suit(t)]+' '+Game.num(t)+(isMoon(t)?' 달빛':'');
function card(t,hand=false){
  const s=Game.suit(t),tag=hand?'button':'div',attr=hand?' data-tile="'+t+'" aria-pressed="false" '+(myTurn()?'':'disabled'):' role="img"';
  return `<${tag}${attr} class="card s${s}${isMoon(t)?' lunar':''}" aria-label="${label(t)}" title="${label(t)}">${isMoon(t)?icon('moon'):''}<b>${Game.num(t)}</b>${mark(s)}${hand?icon('check'):''}</${tag}>`;
}
function seat(i){
  const n=g.hands[i].length, el=$('seat'+i), active=g.turn===i&&!g.done;
  el.classList.toggle('active',active);
  const status=active&&i?'생각 중':g.tags[i]==='패스'?'패스':'';
  const backs=Array.from({length:n},(_,j)=>{
    const offset=j-(n-1)/2;
    return '<div class="back" style="--y:'+offset*offset*.39+'px;--a:'+offset*2.3+'deg">'+icon('star')+'</div>';
  }).join('');
  const who=identity(i);
  if(el.dataset.face!==String(who.id)){
    el.dataset.face=String(who.id);
    el.innerHTML=`<button class="pawn" data-action="scores" title="코인 순위와 정산 내역">${avatar(who.id)}<span class="badge"></span></button><div class="backs" aria-hidden="true"></div><div class="label"></div>`;
  }
  const pawn=el.querySelector('.pawn');
  pawn.setAttribute('aria-label',names[i]+' '+g.bank[i]+'코인, '+n+'장, 코인 순위 보기');
  el.querySelector('.badge').innerHTML=`<b><span>${names[i]}</span>${who.tag?'<small>'+who.tag+'</small>':''}</b><span class="stat"><span class="counter">${icon('coin')}${g.bank[i]}</span>${icon('tiles')}${n}</span>`;
  el.querySelector('.backs').innerHTML=i?backs:'';
  el.querySelector('.label').outerHTML='<div class="label'+(status?' tag':'')+(active?' think':'')+'">'+status+'</div>';
}
function rack(){
  const ids=g.hands[0].slice();
  if(prefs.sort) ids.sort((a,b)=>Game.suit(a)-Game.suit(b)||a-b);
  $('rack').innerHTML=party.mode==='local'&&!myTurn()&&!g.done?ids.map(()=>'<div class="card private">'+icon('star')+'</div>').join(''):ids.map(t=>card(t,true)).join('');
  $('sort').innerHTML=icon('sort')+'<span>'+(prefs.sort?'문양순':'숫자순')+'</span>';
  $('sort').title=prefs.sort?'숫자순으로 정렬':'문양순으로 정렬';
  $('sort').setAttribute('aria-label',$('sort').title);
}
function selection(note){
  const valid=Game.beats(Game.classify(picked,g.moon),g.table);
  for(const el of $('rack').children){
    const selected=picked.includes(Number(el.dataset.tile));
    el.classList.toggle('picked',selected);el.setAttribute('aria-pressed',String(selected));
  }
  $('play').disabled=!valid||!myTurn();
  $('pass').disabled=!g.table||!myTurn();
  $('hint').disabled=!choices.length||!myTurn();
  const move=Game.classify(picked,g.moon);
  let text='',warn=false;
  if(myTurn()){
    if(note)text=note;
    else if(!picked.length){
      if(!choices.length) text='낼 수 있는 조합이 없어요. 패스하세요.';
      else if(!g.table) text='원하는 조합으로 시작하세요';
      else if(g.table.size===2) text='더 높은 페어를 내세요';
      else if(g.table.size===1) text='더 높은 타일을 내세요';
      else if(g.table.size===3) text='더 높은 트리플을 내세요';
      else text='더 강한 '+g.table.size+'장 조합을 내세요';
    }else if(valid) text=move.name+' 선택 완료';
    else {
      warn=true;
      if(g.table && picked.length!==g.table.size) text=g.table.size+'장을 선택하세요 ('+picked.length+'/'+g.table.size+')';
      else if(!move) text='조합이 맞지 않아요';
      else text='테이블보다 강한 조합을 내세요';
    }
  }
  $('message').innerHTML=g.done?'':myTurn()?`<b>${icon('star')}내 차례</b><span class="${warn?'warn':''}">${text}</span>`:'<b>'+icon('star')+names[g.turn]+' 차례</b><span>타일을 고르고 있어요</span>';
  if(party.down)$('message').textContent='서버에 다시 연결하는 중…';
  else if(party.busy)$('message').textContent='전송 중…';
}
function soundButton(){
  $('sound').innerHTML=icon(prefs.sound?'sound':'mute');
  $('sound').title=prefs.sound?'소리 끄기':'소리 켜기';
  $('sound').setAttribute('aria-label',$('sound').title);
}
function render(animate=false){
  save();soundButton();
  $('round').innerHTML='라운드 <b>'+g.round+'</b><small>/ '+g.config.rounds+'</small>';
  $('moon').innerHTML=icon('moon')+'<span>달빛 숫자</span><strong>'+g.moon+'</strong>';
  $('moon').title='숫자 '+g.moon+'은 가장 강해요. 남으면 3장으로 계산해요.';
  $('moon').setAttribute('aria-label','달빛 숫자 '+g.moon+' 규칙 보기');
  arrangeSeats();
  const dir=['0 110px','-150px 0','0 -108px','100px -95px','150px 0'][g.owner];
  if(g.table){
    $('center').innerHTML=`<div class="caption">${names[g.owner]}<i></i><b>${g.table.name}</b></div><div id="played" style="--dir:${dir}" class="${animate?'enter':''}">${g.table.ids.map(t=>card(t)).join('')}</div>`;
    [...$('played').children].forEach((el,i)=>el.style.setProperty('--angle',((i-(g.table.size-1)/2)*(g.table.size>2?1:5))+'deg'));
  }else $('center').innerHTML='<div class="free">'+icon('moon')+(myTurn()?'내가 먼저 내요':names[g.turn]+' 선공')+'</div>';
  choices=myTurn()?Game.suggestions(g):[];
  picked=[];hintIndex=0;rack();selection();
  if(g.done){results();return;}
  schedule();
}
function schedule(){
  clearTimeout(timer);
  if(party.mode==='net'||party.cover)return;
  if(!dlg.open&&!g.done&&!myTurn()&&!document.hidden){
    timer=setTimeout(()=>{if(!dlg.open&&!g.done&&!myTurn()&&!party.cover&&party.mode!=='net') play(Game.bot(party.raw||g));},party.raw?.config.speed||prefs.speed);
  }
}
function play(ids){
  if(party.mode==='net')return command('play',{ids});
  if(party.mode==='local')return localMove(ids);
  if(!Game.act(g,ids))return;
  tone(g.done?(g.winner===0?'win':'end'):myTurn()?'turn':ids?'place':'pass');
  render(!!ids);
}
function choose(t){
  if(!myTurn()||!g.hands[0].includes(t))return;
  if(picked.includes(t))picked=picked.filter(v=>v!==t);
  else if(picked.length<(g.table?.size||5))picked.push(t);
  else if(g.table?.size===1)picked=[t];
  else {selection('선택한 타일을 눌러 해제하세요');return;}
  tone('tap');hintIndex=0;selection();
}
const btn=(a,t,primary=false)=>'<button data-action="'+a+'" class="action'+(primary?' primary':'')+'">'+t+'</button>';
function modal(title,body,locked=false){
  clearTimeout(timer);
  if(dlg.contains($('toast')))document.body.append($('toast'));
  dlg.dataset.screen='';
  dlg.dataset.lock=String(locked);
  dlg.innerHTML='<div class="head"><h2 id="title">'+title+'</h2>'+(locked?'':'<button aria-label="닫기" class="close" data-action="close">'+icon('close')+'</button>')+'</div>'+body;
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
  dlg.querySelector('button.primary')?.focus({preventScroll:true});
}
const lunarInfo=()=>`<p>이번 라운드에는 <b>${g.moon}</b>이 가장 강해요. 손에 남으면 한 장을 <b>3장</b>으로 셉니다. 스트레이트와 스트레이트 플러시는 평소 숫자 순서로 만들고 비교해요.</p>`;
const coinInfo=`<p>한 명이 손을 비우면 모두 두 사람씩 짝을 지어 비교해요. 남은 장수가 많은 쪽이 적은 쪽에 차이만큼 코인을 줘요. 같으면 주고받지 않아요.</p><p>예를 들어 정산 장수가 <b>0 · 2 · 3 · 5</b>라면 각자 <b>+10 · +2 · −2 · −10</b>코인을 얻거나 잃어요. 코인은 게임 안에서만 쓰는 점수라서 음수가 되어도 계속할 수 있어요.</p>`;
function rules(){
  const count=g.bank.length,high=g.config.legacy&&g.round===g.config.legacy?10:Game.limit(count);
  modal('게임 방법',`<p>이 방은 ${count}인용이에요. 네 문양에 1~${high}까지 총 ${high*4}장을 섞어 ${high*4/count}장씩 받아요. 먼저 손을 비우면 라운드가 끝나고, ${g.config.rounds}라운드 후 <b>코인이 가장 많은 사람</b>이 우승해요.</p>
  <details open><summary>차례와 타일 선택</summary>
  <p>원하는 타일을 눌러 선택하고 <b>내기</b>를 누르세요. 선택한 타일을 다시 누르면 해제돼요. <b>힌트</b>를 여러 번 누르면 가능한 조합을 돌아가며 보여 줘요.</p>
  <p>시계 방향으로 진행해요. 직전과 같은 장수의 더 강한 조합을 내거나 패스하세요. ${count-1}명이 연속으로 패스하면 마지막에 낸 사람이 원하는 조합으로 시작해요. 패스해도 다시 차례가 오면 낼 수 있어요.</p>
  <p>${g.config.fair?'첫 라운드의 선은 추첨으로 정해요.':'첫 라운드는 상대의 페어로 시작해요.'} 다음부터는 타일을 새로 섞고 직전 승자가 먼저 내요.</p></details>
  <details><summary>족보와 문양 순위</summary>
  <p>1장 싱글, 2장 페어, 3장 트리플은 각각 같은 숫자로 만들어요.</p>
  <p><b>4장</b>　투 페어 &lt; 포카드<br>서로 다른 페어 두 쌍, 또는 같은 숫자 네 장이에요.</p>
  <p><b>5장</b>　스트레이트 &lt; 플러시 &lt; 풀하우스 &lt; 스트레이트 플러시</p>
  <p>차례로 연속된 숫자 5개, 같은 문양 5개, 트리플과 페어, 같은 문양의 연속된 숫자 5개예요. ${high} 다음에 1을 이을 수 없어요.</p>
  <p>같은 족보라면 달빛 숫자가 가장 높고, 나머지는 큰 숫자가 이겨요. 풀하우스는 트리플을, 투 페어는 높은 쌍부터, 플러시는 높은 숫자부터 비교해요. 연속 조합은 끝 숫자로 비교해요.</p>
  <p>숫자까지 같으면 기준 숫자 중 가장 강한 문양으로 결정해요. 강한 순서대로</p><p>${[3,2,1,0].map(i=>mark(i)+' '+suitNames[i]).join(' &gt; ')}</p></details>
  <details><summary>달빛 숫자와 코인 정산</summary>${lunarInfo()}${coinInfo}</details>
  <details><summary>단축키와 저장</summary><p>H 힌트 · P 패스 · Enter 내기 · Esc 선택 해제<br>코인 순위는 각 캐릭터를 눌러 확인하세요.</p>
  <p>${party.mode==='net'?'서버가 켜져 있는 동안 같은 탭을 새로고침하면 재접속해요.':party.mode==='local'?'한 기기 대전은 이 화면에서만 유지돼요.':stored?'현재 브라우저에 진행 상황이 자동 저장돼요. 같은 위치의 파일을 같은 브라우저로 여세요.':'브라우저에서 저장을 허용하지 않아 창을 닫으면 진행 상황이 사라져요.'}</p></details>
  ${btn('close','돌아가기',true)}`);
}
function scoreTable(r,final=false){
  const bank=r?r.balances:g.bank;
  const order=bank.map((_,i)=>i).sort((a,b)=>!r||final?bank[b]-bank[a]:r.scores[a]-r.scores[b]);
  return '<table><thead><tr><th>참가자</th>'+(r?'<th>남은 패</th><th>정산 장수</th><th>득실</th>':'<th>남은 패</th>')+'<th>잔액</th></tr></thead><tbody>'+
    order.map(i=>`<tr class="${i===0?'me':''}"><td>${names[i]}</td>${r?'<td>'+r.left[i]+'</td><td>'+r.scores[i]+'</td><td>'+signed(r.delta[i])+'</td>':'<td>'+g.hands[i].length+'</td>'}<td>${icon('coin')}${bank[i]}</td></tr>`).join('')+'</tbody></table>';
}
function moonNote(r){
  const count=r.scores.reduce((n,s,i)=>n+(s-r.left[i])/2,0);
  return '<div class="sub">'+icon('moon')+'달빛 숫자 '+r.moon+' · '+(count?'남은 '+count+'장을 '+(count*3)+'장으로 계산':'남은 달빛 타일이 없어요.')+'</div>';
}
function transfers(r){
  return r.transfers.map(t=>'<div class="historyRow"><strong>'+names[t.from]+'</strong> → <strong>'+names[t.to]+'</strong><b>'+icon('coin')+' '+t.amount+'</b><span>('+r.scores[t.from]+' − '+r.scores[t.to]+')</span></div>').join('');
}
function scores(){
  modal('코인 순위',scoreTable(null)+`<p class="small">처음에 각자 ${g.config.initial}코인으로 시작했어요. 라운드가 끝날 때마다 정산해요.</p>`+
    g.history.map((r,i)=>'<details><summary>'+(i+1)+'라운드　'+signed(r.delta[0])+' 코인</summary>'+scoreTable(r)+moonNote(r)+transfers(r)+'</details>').reverse().join('')+
    '<details><summary>정산 방법</summary>'+lunarInfo()+coinInfo+'</details>'+btn('close','확인',true));
}
function history(){
  modal('대국 기록',`<div class="sub">${g.round}라운드 · 최근 차례부터 표시해요.</div>`+
    (g.log.length?g.log.slice().reverse().map(({i,move})=>`<div class="historyRow"><strong>${names[i]}</strong><b>${move?.name||'패스'}</b><div>${move?move.ids.map(t=>'<span class="mini s'+Game.suit(t)+'">'+Game.num(t)+mark(Game.suit(t))+'</span>').join(''):''}</div></div>`).join(''):'첫 차례를 기다리고 있어요.')+
    '<div class="group">'+btn('scores','코인 순위')+btn('close','닫기',true)+'</div>');
}
function results(){
  const r=g.history.at(-1),last=g.round===g.config.rounds;
  const champs=names.filter((_,i)=>g.bank[i]===Math.max(...g.bank));
  const shared=party.mode==='local';
  const msg=last?champs.join(' · ')+(champs.length>1?' 공동':' 최종')+' 우승':g.winner===0&&!shared?'내가 이겼어요!':names[g.winner]+' 승리';
  modal(msg,`<div class="sub">${g.round}라운드 · ${shared?'라운드 승자 '+names[g.winner]:'내 득실 '+signed(r.delta[0])+'코인'}</div>
    ${scoreTable(r,last)}${moonNote(r)}
    <details><summary>코인 정산 내역</summary>${transfers(r)}</details>
    <details><summary>마지막 조합과 남은 타일</summary><p>${names[g.winner]}의 마지막 ${g.table.name}　${g.table.ids.map(t=>'<span class="mini s'+Game.suit(t)+'">'+Game.num(t)+mark(Game.suit(t))+'</span>').join('')}</p>${g.hands.map((h,i)=>'<div class="historyRow"><strong>'+names[i]+'</strong><div>'+(h.map(t=>'<span class="mini s'+Game.suit(t)+'">'+Game.num(t)+mark(Game.suit(t))+'</span>').join('')||'모두 냄')+'</div></div>').join('')}</details>
    ${last?'<details><summary>전체 라운드별 득실</summary><table><tr><th>회차</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+g.history.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+r.delta.map(d=>'<td>'+signed(d)+'</td>').join('')+'</tr>').join('')+'</table></details>':''}
    ${roundButtons(last)}`,true);
  dlg.dataset.screen='results';
}
function selectBox(label,id,value,options){
  return '<label class="option">'+label+'<select id="'+id+'">'+options.map(([v,t])=>'<option value="'+v+'" '+(v==value?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
}
function settings(){
  if(party.mode)return partyInfo();
  modal('게임 설정',selectBox('AI 진행 속도','speed',prefs.speed,[[1050,'천천히'],[680,'보통'],[300,'빠르게']])+
    selectBox('AI 난이도','level',g.config.easy?1:0,[[1,'쉬움'],[0,'보통']])+
    '<p class="small">'+(stored?'진행 상황은 이 브라우저에 자동 저장돼요.':'저장 공간을 사용할 수 없어요. 창을 닫으면 진행 상황이 사라져요.')+'</p>'+
    '<div class="group">'+btn('setup','새 게임')+btn('close','돌아가기',true)+'</div>'+
    (memo('localStorage','moonlight-forest-v1')?'<button class="localBtn" data-action="mp-restore">이전 버전의 4인 경기 불러오기</button>':''));
}
function setup(){
  modal('새 게임',seatSelector(g.bank.length)+selectBox('라운드 수','rounds',g.config.rounds,[1,3,5,7].map(n=>[n,n+'라운드']))+
    selectBox('시작 코인','initial',g.config.initial,[50,64,100,200].map(n=>[n,n+'코인']))+
    '<p class="small">새 게임을 시작하면 현재 기록과 코인이 초기화돼요.</p>'+
    '<div class="group">'+btn('cancel','취소')+btn('start','시작하기',true)+'</div>',true);
}
function action(a){
  if(!a)return;
  if(partyAction(a))return;
  if(a==='close'){dlg.close();schedule();return;}
  if(a==='sound'){prefs.sound=!prefs.sound;soundButton();save();tone('toggle');return;}
  if(a==='rules')return rules();
  if(a==='moon')return modal('달빛 숫자 '+g.moon,lunarInfo()+coinInfo+btn('close','확인',true));
  if(a==='scores')return scores();
  if(a==='history')return history();
  if(a==='sort'){prefs.sort=1-prefs.sort;save();rack();selection();tone('tap');return;}
  if(a==='settings')return settings();
  if(a==='setup')return setup();
  if(a==='cancel')return g.done?results():settings();
  if(a==='next'||a==='start'||a==='again'){
    if(a==='next') Game.deal(g);
    else g=Game.start(a==='start'?{seats:+$('seats').value,rounds:+$('rounds').value,initial:+$('initial').value,easy:g.config.easy}:{...g.config,legacy:0});
    dlg.close();tone('turn');render(true);return;
  }
  if(!myTurn())return;
  if(a==='hint'&&choices.length){
    picked=choices[hintIndex++%choices.length].ids.slice();
    tone('tap');selection();
  }
  if(a==='play'&&!$('play').disabled)play(picked);
  if(a==='pass'&&g.table)play(null);
}
document.addEventListener('click',e=>{
  const tile=e.target.closest('[data-tile]');
  if(tile){choose(+tile.dataset.tile);return;}
  const button=e.target.closest('button[data-action]');
  if(button&&!button.disabled){action(button.dataset.action);return;}
  if(e.target===dlg&&dlg.dataset.lock!=='true'){
    const b=dlg.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)action('close');
  }
});
document.addEventListener('keydown',e=>{
  if(dlg.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.key==='Escape'){picked=[];selection();return;}
  if(!myTurn())return;
  if(e.key==='Enter'&&picked.length&&!(e.target.matches('button:not([data-tile])')&&e.target.matches(':focus-visible')&&e.target.id!=='hint')){
    e.preventDefault();action('play');
  }else if(e.code==='KeyH'){e.preventDefault();action('hint');}
  else if(e.code==='KeyP'){e.preventDefault();action('pass');}
});
dlg.addEventListener('change',e=>{
  if(e.target.id==='speed')prefs.speed=+e.target.value;
  if(e.target.id==='level')g.config.easy=!!+e.target.value;
  save();
});
dlg.addEventListener('cancel',e=>{if(dlg.dataset.lock==='true')e.preventDefault();});
dlg.addEventListener('close',schedule);
document.addEventListener('visibilitychange',schedule);
window.addEventListener('resize',scenery);
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
$('imprint').innerHTML=etching();$('logo').innerHTML=icon('moon');
scenery();render(true);initParty();
