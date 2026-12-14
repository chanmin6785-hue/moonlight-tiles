'use strict';
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {randomInt,randomBytes}=require('node:crypto');
const Game=require('./engine.js'), QRCode=require('./qr');
const page=fs.readFileSync(path.join(__dirname,'..','MoonlightTiles.html'));
const rooms=new Map(),baseNames=['하루','루비','밤이','토리','모모'];
const rng=()=>randomInt(0x100000000)/0x100000000;
const codeLetters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCode=()=>Array.from({length:6},()=>codeLetters[randomInt(codeLetters.length)]).join('');
function requireThat(ok,message,status=400){
  if(!ok)throw Object.assign(new Error(message),{status});
}
function addresses(port){
  const entries=Object.entries(os.networkInterfaces()).flatMap(([label,list])=>list.map(x=>({...x,label})));
  const privateIP=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  return [...new Set(entries.filter(x=>!x.internal && x.family==='IPv4' && privateIP(x.address))
    .sort((a,b)=>Number(/virtual|vEthernet|VMware|WSL|VPN|docker/i.test(a.label))-Number(/virtual|vEthernet|VMware|WSL|VPN|docker/i.test(b.label)))
    .map(x=>'http://'+x.address+':'+port))];
}
function names(room){
  return room.players.map((p,i)=>({name:p?.name||baseNames[i],human:!!p,online:p?.online||false,host:i===room.host}));
}
function snapshot(r,seat){
  return {code:r.code,rev:r.rev,seq:r.seq,seat,host:r.host,players:names(r),config:r.config,
    game:r.game?Game.view(r.game,seat):null};
}
function player(input){
  const name=String(input||'').trim().normalize('NFC');
  requireThat(/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_]{1,6}$/u.test(name),'이름은 한글, 영문, 숫자, 밑줄로 1~6자까지 가능해요.');
  return {name,token:randomBytes(24).toString('hex'),seen:Date.now(),online:true};
}
function dispose(r){clearTimeout(r.timer);rooms.delete(r.code);}
function appoint(r){
  if(!r.players[r.host]?.online){
    const next=r.players.findIndex(p=>p?.online);
    if(next>=0)r.host=next;
  }
}
function schedule(r){
  clearTimeout(r.timer);
  const g=r.game;
  if(!g||g.done||!r.players.some(p=>p?.online)||r.players[g.turn]?.online)return;
  r.timer=setTimeout(()=>{
    if(!rooms.has(r.code)||r.game!==g||g.done||r.players[g.turn]?.online)return;
    if(Game.act(g,Game.bot(g,rng))){r.seq++;r.rev++;}
    schedule(r);
  },r.config.speed);
  r.timer.unref();
}
function sweep(now=Date.now()){
  for(const r of rooms.values()){
    if(now-r.last>1200000){dispose(r);continue;}
    let changed=false;
    r.players.forEach((p,i)=>{
      if(p?.online && now-p.seen>30000){p.online=false;changed=true;}
      if(!r.game&&p&&!p.online&&now-p.seen>90000){r.players[i]=null;changed=true;}
    });
    if(changed){appoint(r);r.rev++;schedule(r);}
  }
}
function api(b){
  const now=Date.now();
  if(b.op==='create'){
    requireThat(rooms.size<100,'방이 너무 많아요. 잠시 후 다시 시도해 주세요.');
    const {seats,initial,rounds,speed,easy}=b;
    requireThat([3,4,5].includes(seats)&&[50,64,100,200].includes(initial)&&[1,3,5,7].includes(rounds)&&[300,680,1050].includes(speed),'방 설정을 확인해 주세요.');
    let code; do{code=roomCode();}while(rooms.has(code));
    const p=player(b.name);
    const r={code,config:{seats,initial,rounds,fair:true,speed,easy:!!easy},last:now,host:0,players:Array(seats).fill(null),rev:1,seq:0,game:null};
    r.players[0]=p;rooms.set(code,r);return {...snapshot(r,0),token:p.token};
  }
  const r=rooms.get(b.code);
  requireThat(r,'방을 찾을 수 없어요. 서버 주소와 방 코드를 확인해 주세요.',404);
  if(b.op==='join'){
    requireThat(!r.game,'이미 시작한 방이에요. 다음 게임에 참가해 주세요.');
    const i=r.players.indexOf(null);
    requireThat(i!==-1,'빈자리가 없어요.');
    const p=player(b.name);
    requireThat(!r.players.some(x=>x?.name.toLowerCase()===p.name.toLowerCase()),'이미 사용 중인 이름이에요.');
    r.players[i]=p;r.last=now;r.rev++;appoint(r);
    return {...snapshot(r,i),token:p.token};
  }
  const seat=r.players.findIndex(p=>p&&p.token===b.token);
  requireThat(seat>=0,'참가 정보가 만료됐어요. 다시 참가해 주세요.',403);
  const p=r.players[seat];r.last=p.seen=now;
  if(!p.online){p.online=true;appoint(r);r.rev++;schedule(r);}
  if(b.op==='poll')return b.rev===r.rev?{same:true}:snapshot(r,seat);
  if(b.op==='leave'){
    r.players[seat]=null;r.rev++;
    if(!r.players.some(Boolean))dispose(r);
    else{appoint(r);schedule(r);}
    return {left:true};
  }
  requireThat(b.seq===r.seq,'차례가 바뀌었어요. 다시 확인해 주세요.',409);
  if(b.op==='play'){
    requireThat(r.game&&!r.game.done&&r.game.turn===seat,'내 차례에만 낼 수 있어요.');
    requireThat(b.ids===null||Array.isArray(b.ids)&&b.ids.length>0&&b.ids.length<=5,'올바른 타일을 선택하세요.');
    requireThat(Game.act(r.game,b.ids),'손에 있는 타일로 더 강한 조합을 내세요.');
  }else{
    requireThat(r.host===seat,'방장만 할 수 있어요.');
    if(b.op==='start'){
      requireThat(!r.game&&r.players.filter(p=>p?.online).length>=2,'두 명 이상 모이면 시작할 수 있어요.');
      requireThat(b.rev===r.rev,'참가자가 바뀌었어요. 확인 후 다시 시작하세요.',409);
      r.game=Game.start(r.config,rng);
    }else if(b.op==='next'){
      requireThat(r.game?.done&&Game.deal(r.game,rng),'라운드가 끝나지 않았어요.');
    }else if(b.op==='lobby'){
      requireThat(r.game?.done&&r.game.round===r.config.rounds,'아직 게임이 끝나지 않았어요.');
      r.game=null;
    }else requireThat(false,'지원하지 않는 요청이에요.');
  }
  r.rev++;r.seq++;schedule(r);return snapshot(r,seat);
}
function qrSVG(str){
  const q=new QRCode(-1,0);q.addData(str);q.make();
  const n=q.getModuleCount();
  let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+x+' '+y+'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+d+'" fill="#0b1d30"/></svg>';
}
function createServer(){
  let urls=[];
  const server=http.createServer(async(req,res)=>{
    function reply(status,data,type='application/json'){
      if(res.writableEnded)return;
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
        "Content-Security-Policy":"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});
      res.end(type==='application/json'?JSON.stringify(data):data);
    }
    try{
      const u=new URL(req.url,'http://localhost');
      if(req.method==='GET'){
        if(u.pathname==='/'||u.pathname==='/MoonlightTiles.html')return reply(200,page,'text/html');
        if(u.pathname==='/info')return reply(200,{urls,version:2});
        if(u.pathname==='/qr'){
          const target=u.searchParams.get('url')||'';
          requireThat(/^https?:\/\/[a-z0-9.-]+(:\d+)?\/#([A-Z2-9]{6})$/i.test(target)&&target.length<=160,'링크 오류');
          return reply(200,qrSVG(target),'image/svg+xml');
        }
      }
      requireThat(req.method==='POST'&&u.pathname==='/api','주소가 올바르지 않아요.',404);
      requireThat(!req.headers.origin||[('http://'+req.headers.host),('https://'+req.headers.host)].includes(req.headers.origin),'접속 주소가 달라요.',403);
      requireThat(req.headers['content-type']?.split(';')[0]==='application/json','JSON 형식이 필요해요.');
      let data='';req.setEncoding('utf8');
      for await(const chunk of req){data+=chunk;requireThat(data.length<4096,'요청이 너무 길어요.',413);}
      const b=JSON.parse(data);
      requireThat(b&&typeof b==='object'&&!Array.isArray(b),'요청 형식이 잘못됐어요.');
      return reply(200,api(b));
    }catch(e){return reply(e.status||400,{error:e.status?e.message:'요청을 처리하지 못했어요.'});}
  });
  const cleaner=setInterval(sweep,3000);cleaner.unref();
  server.on('listening',()=>{urls=addresses(server.address().port);});
  server.on('close',()=>{clearInterval(cleaner);for(const r of rooms.values())dispose(r);});
  return server;
}
if(require.main===module){
  const lan=process.argv.includes('--lan'),port=Number(process.env.PORT||41837);
  const server=createServer();
  server.on('error',e=>{
    if(e.code==='EADDRINUSE')console.error('이미 사용 중인 포트입니다. 실행 중인 서버 창을 확인하세요.');
    else console.error(e.message);
    process.exitCode=1;
  });
  server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
    const port=server.address().port,local='http://127.0.0.1:'+port+'/';
    console.log('\n  달빛 타일 클럽 · 멀티플레이\n\n  내 PC  '+local);
    if(lan)for(const ip of addresses(port))console.log('  친구 접속  '+ip+'/');
    console.log('\n  게임 중에는 이 창을 열어 두세요. 종료하려면 Ctrl+C를 누르세요.\n');
    if(process.platform==='win32'&&process.argv.includes('--open')){
      const child=require('node:child_process').spawn('rundll32.exe',['url.dll,FileProtocolHandler',local],{windowsHide:true,detached:true,stdio:'ignore'});
      child.on('error',()=>console.log('위 주소를 브라우저에 입력하세요.'));child.unref();
    }
  });
}
module.exports={createServer,api,sweep};
