const glyphs={
  friends:'<circle cx="8.5" cy="7.5" r="3.7"/><path d="M1.5 20v-1.5q0-5 7-5t7 5V20M15 4q6 3.5 0 7m3 3q4 .9 4 5.5"/>',
  sound:'<path d="M11 4 5.8 9H2v6h3.8l5.2 5zM15 8q4 4 0 8M18 4q8 8 0 16"/>',
  mute:'<path d="M11 4 5.8 9H2v6h3.8l5.2 5zM16 9l6 6m0-6-6 6"/>',
  book:'<path d="M12 6C9 4 6 4 2 4.7v14q6-1.6 10 1 4-2.6 10-1v-14C18 4 15 4 12 6v13.7"/>',
  gear:'<path d="m10 2-.65 2.5-2.28 1.3-2.47-.64-2.12 3.6L4.3 10.6v2.8l-1.82 1.84 2.12 3.6 2.47-.64 2.28 1.3L10 22h4l.65-2.5 2.28-1.3 2.47.64 2.12-3.6-1.82-1.84v-2.8l1.82-1.84-2.12-3.6-2.47.64-2.28-1.3L14 2z"/><circle cx="12" cy="12" r="3.5"/>',
  tiles:'<rect x="8.5" y="3" width="12" height="16.5" rx="2"/><path d="m6 5-3 1q-1 .2-.6 2l3.3 12.1q.4 1.6 2.2 1.2l5-1.5M14.5 8l2 3-2 3-2-3z"/>',
  coin:'<circle cx="12" cy="12" r="10.5" fill="#dc841c" stroke="#814110" stroke-width="1.1"/><circle cx="12" cy="11" r="9.8" fill="#ffca48" stroke="#ffe890" stroke-width="1.4"/><circle cx="12" cy="11" r="7" fill="#ffb128" stroke="#dd8017" stroke-width="1.35"/><path d="m12 5 1.8 3.8 4.2.6-3 3 .7 4.3L12 14.5l-3.7 2.2.7-4.3-3-3 4.2-.6z" fill="#fff2a4" stroke="none"/>',
  hint:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4M12 17v-6m-2-2 2 2 2-2"/>',
  pass:'<path d="m3 6 6 6-6 6M12 6l6 6-6 6m10-12v12"/>',
  up:'<path stroke-width="2.7" d="M12 21V4M4.5 12 12 4l7.5 8"/>',
  sort:'<path d="M4 5h10M4 11h7m-7 6h4M18 4v16m-4-4 4 4 4-4"/>',
  history:'<path d="M3 5v5h5M3 10a9 9 0 1 1 1.7 7M12 7v5l3.5 2.5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m4 12 5 5 11-11" stroke-width="3"/>',
  moon:'<path fill="currentColor" stroke="none" d="M12.5 1.5A10.5 10.5 0 1 0 22.3 15.5C12 19 6 8 12.5 1.5Z"/><path fill="currentColor" stroke="none" d="m18 2 1.3 4 4 1.3-4 1.3-1.3 4-1.3-4-4-1.3 4-1.3z"/>',
  star:'<path stroke="none" fill="currentColor" d="M12 0C13.4 9 14 10 23 12c-9 2-9.6 3-11 12C10.6 15 10 14 1 12 10 10 10.6 9 12 0Z"/>',
  cup:'<path d="M6 4h12q0 11-6 11T6 4M6 6H2q0 6 5 6m11-6h4q0 6-5 6m-5 3v5m-5 0h10"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" class="icon '+k+'">'+glyphs[k]+'</svg>';
const suitNames=['물방울','나뭇잎','꽃','불꽃'];
const shapes=[
  '<path d="M20 1C18 8 5 17 5 26a15 14 0 0 0 30 0C35 17 23 8 20 1Z"/><path fill="#fff" opacity=".75" d="M17 14q-10 9-6 15c2.6 3.2 5.6 1.8 4.7-1.3q-2.1-4.3 1.3-13.7"/>',
  '<path d="M36 2C30 9 14 2 6 17Q2 26 10 33L4 39h5l5-5Q37 38 36 2Z"/><path d="M8.5 36Q24 19 29 12Q17 19 8.5 36" fill="white" opacity=".85"/>',
  [0,72,144,216,288].map(r=>'<ellipse cx="20" cy="11" rx="8" ry="10.5" transform="rotate('+r+' 20 20)"/>').join('')+'<circle cx="20" cy="20" r="6" fill="#fff0b3"/>',
  '<path d="M17 0Q33 10 28 21q5-3 5-8C47 40 15 47 6 33Q0 24 10 12q-1 6 3 7 7-6 4-19Z"/><path d="M22 18Q33 35 20 38q-10-2-6-12 1 5 4 4 4-5 4-12" fill="#ffcd62"/>'
];
const mark=s=>'<svg aria-hidden="true" viewBox="0 0 40 41" fill="currentColor" class="mark s'+s+'">'+shapes[s]+'</svg>';
function avatar(id) {
  const colors=[['#fffef2','#e9c8ae','#559db9','#254c7a'],['#ffb345','#e45726','#fbb452','#a94732'],['#ce925d','#8c4c34','#89c995','#236356'],['#a6adc1','#596076','#ae94ce','#514d8f'],['#ffe3aa','#dd974d','#dfa0a3','#a14669']][id];
  const fur='url(#fur'+id+')', milk='#fff2d8';
  const pair=s=>s+'<g transform="translate(120 0) scale(-1 1)">'+s+'</g>';
  const outline='#3e2830';
  const ears=[
    '<path fill="'+fur+'" d="M31 58C-1-6 41-18 52 43M69 43C82-19 121 0 89 58"/><path fill="#f29798" stroke="none" d="M38 45C18 4 35-1 46 42M75 43C84 3 104 5 83 47"/>',
    pair('<path fill="'+fur+'" d="M20 62Q10 36 19 9Q40 14 50 40"/><path fill="#702d27" stroke="none" d="M24 51Q19 36 23 19Q35 23 42 40"/>'),
    pair('<circle cx="24" cy="35" r="16" fill="'+fur+'"/><circle cx="24" cy="35" r="9" fill="#653332" stroke="none"/>'),
    pair('<path fill="'+fur+'" d="M17 56Q6 9 21 13Q43 15 51 37"/><path d="M23 47Q17 33 22 21Q37 23 41 38" fill="#523747" stroke="none"/>')
  ][id===4?3:id];
  const head=id===1?'M18 54Q28 26 60 28Q92 26 102 54l11 9-8 3 7 7Q95 98 60 101Q25 98 8 73l7-7-8-3Z':
    id===0?'M17 68C17 24 103 24 103 68Q113 102 60 103Q7 102 17 68Z':
    'M16 59C22 13 98 13 104 59Q119 101 60 102Q1 101 16 59Z';
  const features=[
    '<path fill="#fffef5" d="M30 79Q60 56 90 79Q98 98 60 100Q22 98 30 79"/>',
    '<path fill="'+milk+'" d="M15 73Q36 62 60 80Q84 62 105 73Q85 96 60 99Q35 96 15 73"/>'+pair('<path fill="#ffe0ab" d="M34 52q7-12 13-3l-2 4z"/>'),
    '<ellipse cx="60" cy="80" rx="22" ry="17" fill="#ffe1ae"/>',
    '<path fill="'+milk+'" d="M16 71Q60 51 104 71Q107 100 60 100Q13 100 16 71"/>'+pair('<path fill="#303041" d="M19 70Q38 43 57 62Q54 83 37 84Q25 82 19 70Z"/>')
  ][id===4?0:id];
  const scarf=['#e77482','#448e85','#de6445','#6f65a8','#218491'][id];
  const edge=id===3?'#161626':outline;
  return `<svg class="portrait" aria-hidden="true" viewBox="0 0 120 120">
    <defs><linearGradient id="fur${id}" x2=".18" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>
    <linearGradient id="sky${id}" x2="0" y2="1"><stop stop-color="${colors[2]}"/><stop offset="1" stop-color="${colors[3]}"/></linearGradient>
    <clipPath id="body${id}"><path d="M-2 -3H122V60a62 57 0 1 1-124 0Z"/></clipPath></defs>
    <circle cx="60" cy="63" r="55" fill="url(#sky${id})" stroke="#071b30" stroke-width="6"/>
    <circle cx="60" cy="63" r="54" stroke="#f8cd7c" stroke-width="2.7" fill="none"/>
    <g stroke="${outline}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" clip-path="url(#body${id})">
    <path fill="${scarf}" d="M19 121Q28 87 60 92Q92 87 101 121Z"/><path fill="#fff" opacity=".25" stroke="none" d="M25 116L40 100L82 100L91 110Z"/>
    ${ears}
    <path fill="${scarf}" d="M28 88Q56 100 92 89Q102 111 60 111Q18 111 28 88Z"/>
    <path d="${head}" fill="${fur}"/>
    <g stroke="none">${features}
      ${pair('<ellipse cx="30" cy="77" rx="8" ry="4.4" fill="#f58079" opacity=".7"/><ellipse cx="40" cy="65" rx="5.7" ry="7.4" fill="'+edge+'"/><circle cx="38.8" cy="62.5" r="2" fill="white"/>')}
      <path fill="${id===0?'#ce6d73':edge}" d="M${id===0?'55 74Q60 71 65 74Q60 82 55 74':'52 73Q52 67 60 68Q68 67 68 73Q60 84 52 73'}Z"/></g>
    <path stroke-width="2.6" fill="none" d="M60 77v3m-9 1q4 6 9-1 5 7 9 1"/>
    ${id===2?'<path fill="#67b480" d="M58 28Q36 30 37 11Q58 8 58 28ZM58 28Q58 5 85 7Q83 27 58 28Z"/>':''}
    ${id===3?'<path fill="#425373" stroke="none" d="M50 29l6 13 5-15 5 15 6-13q-8-4-22 0"/>':''}
    ${id===4?'<path fill="#ae5429" stroke="none" d="M43 32l6 12 4-16 8 19 6-19 6 16 6-12q-18-10-36 0"/><path d="M9 70l19 4M10 82l18-3m83-9-19 4m18 8-18-3" stroke-width="2.3"/>':''}
    ${id===0?'<g fill="#fbb759" stroke="#9a4745" stroke-width="2"><circle cx="88" cy="38" r="6"/><circle cx="94" cy="44" r="6"/><circle cx="86" cy="48" r="6"/><circle cx="81" cy="41" r="6"/><circle cx="87" cy="43" r="4" fill="#fff3cc"/></g>':''}
    </g></svg>`;
}
function scenery() {
  const canvas=document.getElementById('scene'), ctx=canvas.getContext('2d');
  const w=innerWidth,h=innerHeight,d=Math.min(1.6,window.devicePixelRatio||1);
  canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);
  let seed=74411;
  const r=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
  const sky=ctx.createLinearGradient(0,0,0,h);
  ['#08152e','#173364','#266080','#102e45','#081729','#081425'].forEach((c,i)=>sky.addColorStop(i/5,c));
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  function glow(x,y,size,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(x-size,y-size,2*size,2*size);
  }
  function circle(x,y,size,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,size,0,2*Math.PI);ctx.fill();
  }
  for(let i=0;i<w*.3;i++){
    const x=w*r(),y=h*r()*.49;
    circle(x,y,.3+r()*1.05,'rgba(224,245,255,'+(.25+.75*r())+')');
    if(i%12===0) {
      glow(x,y,10,'#9fe9ff77');
      ctx.fillRect(x-.55,y-3,.95,6);ctx.fillRect(x-2,y-.45,4,.95);
    }
  }
  function pine(x,y,height,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-height);
    for(let side of [-1,1]){
      ctx.moveTo(x,y-height);
      for(let n=1;n<=12;n++){
        const b=n/14;
        ctx.lineTo(x+side*height*b*(.15+.12*r()),y-height*(1-b));
        ctx.lineTo(x+side*height*b*.076,y-height*(1-b+.035));
      }
      ctx.lineTo(x,y);ctx.closePath();
    }
    ctx.fill();ctx.fillRect(x-height*.018,y-height*.28,height*.036,height*.3);
  }
  for(let j=0;j<4;j++){
    const c=['#19436a','#143656','#102944','#091b30'][j];
    for(let x=-50;x<w+70;x+=4+j*6) {
      const y=h*(.37+.14*j + .075*Math.sin(x*.014+j*2)+.06*r());
      ctx.fillStyle=c;ctx.fillRect(x,y-34,6+j*6,h);
      pine(x,y,(.07+j*.045+r()*.15)*h,c);
    }
  }
  for(let m of [1,-1]){
    ctx.save();if(m===-1){ctx.translate(w,0);ctx.scale(-1,1);}
    for(let i=0;i<12;i++) pine(r()*w*.21,h*(1.06+r()*.2),h*(.28+r()*.58),'#08182c');
    pine(w*.01,h*1.08,h*.97,'#071729');
    const end=w*.375;
    ctx.beginPath();
    for(let x=0;x<end;x+=2)ctx.lineTo(x,h*(.10+.067*Math.sin(x/end*Math.PI)-.05*x/end));
    ctx.strokeStyle='#102039';ctx.lineWidth=2;ctx.stroke();
    for(let i=0;i<9;i++){
      const x=end*(i+.42)/9, y=h*(.10+.067*Math.sin(x/end*Math.PI)-.05*x/end);
      ctx.fillStyle='#152134';ctx.fillRect(x-1.8,y,3.6,8);
      glow(x,y+10,24,'#ffb04266');glow(x,y+10,10,'#ff9f29');
      circle(x,y+10,3.2,'#fff4bb');
    }
    for(let i=0;i<40;i++){
      const x=r()*.35*w, y=(.35+r()*.62)*h;
      glow(x,y,9,'#ffb94744');circle(x,y,.65+r()*1.3,'#ffdf80aa');
    }
    ctx.restore();
  }
}
function etching(){
  const branch=Array.from({length:8},(_,i)=>`<g transform="rotate(${-38+10*i} 100 100) translate(10 100) rotate(${i>3?0:180})">
    <path d="M0 0Q-10-4 -7-13Q0-10 0 0M0 0Q10-3 7-11Q0-8 0 0"/></g>`).join('');
  const ray=Array.from({length:48},(_,i)=>`<path d="M100 24V${i%6===0?10:i%2===0?17:21}" transform="rotate(${7.5*i} 100 100)"/>`).join('');
  return `<svg class="etching" aria-hidden="true" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width=".65">
  <circle cx="100" cy="100" r="73"/><circle cx="100" cy="100" r="69" stroke-dasharray="1.5 3"/>${ray}
  <path d="M100 20Q109 91 180 100Q109 109 100 180Q91 109 20 100Q91 91 100 20Z"/>
  <g fill="currentColor" stroke="none">${branch}<g transform="translate(200 0) scale(-1 1)">${branch}</g></g></svg>`;
}
