// 家具的楼层、站位、可点击区域及正在进行的动作。
const tasks={
  eat:{f:1,x:-39,label:'吃饭',zones:[]},
  play:{f:1,x:-55,label:'玩球',zones:[]},
  tv:   {f:1,x:-36,label:'看电视',zones:[[0,195,35,217],[-66,228,-17,248]]},
  web:  {f:2,x:-54,label:'上网',zones:[[-51,148,-19,170]]},
  tea:  {f:2,x:0,label:'喝茶',zones:[[-18,151,5,173]]},
  read: {f:2,x:-78,label:'读书',zones:[[-100,142,-69,186]]},
  sleep:{f:3,x:-68,label:'睡觉',zones:[[-100,96,-38,124]]}
}
let intent='',active='',began=0,hovered=''
const elapsed=()=>T-began
const symbolPaint={k:ink,w:cream,y:gold,t:'#63dac7',b:'#6396e0',r:'#f47565',m:'#b2bbf3',d:'#494369'}
const symbols={
  eat:['...kkkkkkk...','..kyyyyyyyk..','.kyywywyywyk.','kyyyyyyyyyyyk','kkkkkkkkkkkkk','ktttttttttttk','.krrrrrrrrrk.','kyyyyyyyyyyyk','.kkkkkkkkkkk.'],
  play:['....kkkkk....','..kkrrrrrkk..','.krwwwrrrrrk.','.krwrrrwwwrk.','krrrrrwwrrrrk','krrrwwwrrrrrk','krrwwrrrrrrrk','.kwwrrrrrrrk.','.krrrrrrrrrk.','..kkrrrrrkk..','....kkkkk....'],
  tv:['...k.....k...','....k...k....','.....k.k.....','kkkkkkkkkkkkk','kbbbbbbbbbyyk','kbwwbbbbbbrrk','kbbbbbyybbddk','kbttttyyttddk','kbttttttttddk','kkkkkkkkkkkkk','..kk.....kk..'],
  web:['kkkkkkkkkkkkk','ktttttttttttk','kbwwwwbbbbbbk','kbbbbbbbbbbbk','kbwwwwwwwbbbk','kbbbbbbbbbbbk','kkkkkkkkkkkkk','.....kmk.....','...kkkkkkk...','.kwwwwwwwwwk.'],
  tea:['....w..w.....','...w..w......','....w..w.....','.............','kkkkkkkkkk...','kyyyyyyyykkkk','kwwwwwwwwk..k','kwwwwwwwwkkkk','.kwwwwwwk....','..kkkkkk.....','kkkkkkkkkkk..'],
  read:['.kkkkk.kkkkk.','krwwwwkwwwwrk','krwwwwkwwwwrk','krwmmwkwmmwrk','krwwwwkwwwwrk','krwmmwkwmmwrk','krwwwwkwwwwrk','krrrrrkrrrrrk','.kkkkkykkkkk.'],
  sleep:['.........yyy.','........yyy..','........yyyyy','kk........yy.','kkwww........','kkwwwkrrrrrrk','kkwwwkrrrrrrk','kyyyyyyyyyyyk','kkkkkkkkkkkkk','kk.........kk']
}
function taskButtons(){
  for(const [key,t] of Object.entries(tasks)){
    const el=$('#'+key)
    onCanvas(el.firstElementChild,()=>sprite(3,3,symbols[key],symbolPaint))
    el.onclick=()=>choose(key)
  }
  reflect()
}
function reflect(){
  for(const key in tasks){
    const button=$('#'+key)
    button.classList.toggle('selected',key===active)
    button.classList.toggle('waiting',key===intent&&!active)
    button.setAttribute('aria-pressed',key===intent)
  }
}
function choose(key){
  takeOver()
  if(key===intent){stopTask();return}
  const t=tasks[key]
  go(t.f,t.x,key)
}
function stopTask(){
  const sleeping=active==='sleep'
  intent=active='';queued=null
  clearThought()
  reflect()
  if(phase==='idle'){
    pGoal=personX;nextWalk=T+2
    statusText(sleeping?'睡醒了，伸个懒腰':'点家具或选择动作')
  }else{
    pGoal=-37;dGoal=-16
    statusText('到站后自由活动')
  }
}
function beginTask(){
  if(!intent||active||phase!=='idle'||floor!==tasks[intent].f||personX!==pGoal)return
  active=intent;began=T;reflect()
  onArrival()
  statusText(autoOn()&&reason?reason:tasks[active].label+'中 · 再点结束')
  note(active==='sleep'?330:659,.42,.044)
}
function findTask(x,y){
  return Object.keys(tasks).find(k=>tasks[k].zones.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))
}
function markFurniture(){
  if(!hovered)return
  for(const [l,t,r,b] of tasks[hovered].zones){
    for(let x of [l,r])for(let y of [t,b]){
      box(x===l?x:x-3,y,4,1,cream)
      box(x,y===t?y:y-3,1,4,cream)
    }
  }
}
function television(x,y){
  frame(x,y,32,20,'#3c3550')
  box(x+2,y+2,28,15,'#202340')
  box(x+27,y+18,2,1,active==='tv'?'#8bffd6':'#ff7455')
  if(active!=='tv'){
    line(x+4,y+11,x+10,y+5,'#494362',2);line(x+9,y+11,x+14,y+6,'#494362')
    sprite(x+14,y+6,['w...','ww..','www.','wwww','www.','ww..','w...'],{w:'#cbd9ef'})
    return
  }
  const s=elapsed(),z=x+2,v=y+2
  // 两套轮换的微型节目，海上帆船和雪地滑行。
  glow(x+16,y+12,30,'#96d9ff62')
  pen.save();pen.beginPath();pen.rect(z,v,28,15);pen.clip()
  if(s%10<5){
    box(z,v,28,10,grad(v,10,'#779ffe','#ffc486'))
    box(z+20,v+2,4,4,cream);box(z,v+10,28,5,'#327abe')
    for(let i=0;i<10;i++)box(z+(i*13+s*8)%29,v+10+i%5,3,1,'#72dfdf')
    const a=z-3+s%5*6,b=v+10+R(sin(s*5))
    box(a,b,8,2,'#733748');box(a+3,b-8,1,8,ink)
    for(let j=0;j<6;j++)box(a+4,b-7+j,1+j*.6,1,cream)
  }else{
    box(z,v,28,15,'#9dd5fc');box(z,v+10,28,5,'#e8f5ff')
    for(let i=0;i<4;i++)pine(z+30-(i*10+s*9)%40,v+11,6+i,3)
    const a=z+9+sin(s*3)*4,b=v+11-abs(sin(s*4))*3
    box(a,b-5,3,2,'#db3654');box(a,b-3,3,3,ink);box(a-2,b,8,1,'#aa3e38')
  }
  pen.restore()
}
function browserScreen(x,y){
  const s=elapsed()
  if(autoOn()){
    box(x,y,26,13,'#19334d')
    for(let i=0;i<5;i++){
      box(x+1,y+1+2*i,1,1,'#59788f')
      box(x+4,y+1+2*i,3,1,'#d691be')
      box(x+8,y+1+2*i,i===4?F(s*9)%14:5+(i*7)%12,1,i%2?gold:'#94f7dd')
    }
    box(x+8+F(s*9)%14,y+9,1,2,cream)
    return
  }
  box(x,y,26,13,'#d6f1ff');box(x,y,26,3,'#626ec7')
  for(let i=0;i<3;i++)box(x+1+i*2,y+1,1,1,cream)
  for(let i=0;i<2;i++){
    const row=y+4+i*5
    box(x+2,row,5,4,['#408799','#e28260','#8661ad'][(i+F(s/2))%3])
    box(x+8,row,14,1,'#393865');box(x+8,row+2,8+R(4*sin(s*4)),1,'#8395ad')
  }
  sprite(x+14+sin(s*2)*6,y+6+cos(s*2)*2,['k..','kk.','kkk','.k.'],{k:ink})
  glow(x+13,y+7,25,'#90eaff42')
}
function cup(x,y,s){
  x=R(x);y=R(y)
  frame(x+5,y+1,5,4,wood,cream)
  frame(x-1,y-1,9,8,'#fff6d9',beam);box(x,y,7,1,'#a74f27')
  box(x,y+4,7,1,'#31a292');box(x+3,y+1,1,3,'#ed7852')
  for(let j=0;j<2;j++)for(let k=0;k<4;k++){
    let n=(s*5+k+j*4)%9
    box(x+2+3*j+sin(n*.8+s),y-2-n,1,1,'#fff9e4ba')
  }
}
function zzz(x,y){
  for(let j=0;j<2;j++){
    let a=(elapsed()*5+j*8)%16
    sprite(x+a*.55,y-a,['wwwww','...w.','..w..','.w...','wwwww'],{w:cream})
  }
}
function slumber(){
  let breathing=R(.65*sin(elapsed()*2.4))
  // 枕头、侧卧的脸、红格被子
  frame(-96,99,23,13,cream,wood)
  sprite(-93,95+breathing,[
    '...kkkkkkkkk.....','..kbbbbbbbbkk....','.kbbbbbppppppk...','kbbbbbppppppppk..',
    'kbbbbpppppppppk..','kbbbppppppppppk..','kbbbppkkkppkkpk..','kbbbppppppppppk..',
    '.kbbpoppppppppk..','..kbpppppppppk...','...kkkkkkkkkk....'
  ],coat)
  const y=101+breathing
  frame(-79,y,40,121-y,'#b43f57')
  for(let i=0;i<4;i++)box(-74+i*9,y+1,3,119-y,'#da585b')
  box(-78,y+6,38,2,'#f09375');box(-79,y,6,120-y,cream)
  box(-82,105+breathing,6,3,coat.p)
  zzz(-76,91)
}
function restingDog(x,y){
  box(x-9,y-2,19,2,ink);box(x-5,y-6,13,5,fur.w);box(x+2,y-7,5,3,fur.a)
  sprite(x-11,y-9,dogHead.map((r,i)=>i===5?'.bbkkwwkkwbb.':r),fur)
}
function seated(x,y,flip,chair){
  if(chair){
    frame(x-7,y-18,5,15,'#36516c');frame(x-8,y-8,16,4,'#246466')
    box(x-1,y-5,3,8,ink);box(x-7,y+2,14,1,ink)
  }
  sprite(x-8,y-30,hero.slice(0,23),coat,flip)
  const dir=flip?-1:1
  for(let i=0;i<2;i++){
    const a=x+dir*(3+5*i)
    frame(a-2,y-9,5,8,coat.d)
    box(a-2+(flip?-2:0),y-3,7,3,ink);box(a-1+(flip?-2:0),y-2,5,1,coat.b)
  }
}
function showActivity(x,y){
  const s=elapsed()
  if(active==='sleep'){slumber();return}
  if(active==='play'){throwBall(x,y);return}
  if(active==='eat'){sandwich(x,y);return}
  if(active==='tv'){
    seated(x,y-1,false,false)
    box(x+5,y-13,7,4,coat.t);box(x+10,y-14,4,4,coat.p)
    box(x+12,y-16,7,3,ink);box(x+17,y-16,1,1,'#e86566')
    if(s%5<.45)box(x+20,y-17,2,2,gold)
    glow(x+6,y-20,15,'#8defff42')
  }else if(active==='web'){
    seated(x,y-3,false,true)
    box(x+7,y-18,15,2,beam);box(x+8,y-18,13,1,cream)
    for(let i=0;i<2;i++){
      let a=x+8+i*4,b=y-18-Number(sin(s*17+i*3)>0)*2
      line(x+3,y-16+i*2,a,b+1,ink,4)
      line(x+3,y-16+i*2,a,b+1,coat.t,3);box(a,b-1,4,3,coat.p)
    }
  }else if(active==='tea'){
    person(x,y,-1,false)
    let lift=min(1,max(0,(sin(s*1.7)+.3)*1.4))
    let a=x-14+lift*4,b=y-10-lift*5
    cup(a,b,s)
    line(x+3,y-10,a+8,b+3,coat.t,4);box(a+7,b+2,3,4,coat.p)
  }else if(active==='read'){
    person(x,y,1,false)
    let a=x-4,b=y-14
    frame(a,b,17,11,'#b83c43');box(a+1,b,15,2,cream);box(a+8,b+1,1,9,beam)
    box(a+10,b+4,5,1,gold)
    box(a-1,b+5,3,4,coat.p);box(a+15,b+5,3,4,coat.p)
    if(s%3<.75){
      let p=s%3/.75
      box(a+8-6*p,b-1-3*sin(p*Math.PI),6,3,cream)
    }
  }
}

// 扔出红球，再由小狗把球顶回手中。
function arc(){
  const phase=elapsed()%3.4
  const progress=min(1,phase/1.22)
  const back=min(1,max(0,(phase-1.22)/1.16))
  return {x:progress-back,height:sin(progress*Math.PI)*18+sin(back*Math.PI)*12,
    jump:max(0,1-abs(phase-1.22)/.3)}
}
function throwBall(x,y){
  const a=arc()
  person(x,y,1,false)
  line(x+3,y-10,x+10,y-14,ink,4)
  line(x+3,y-10,x+10,y-14,coat.t,3)
  box(x+10,y-15,4,4,coat.p)
  const bx=R(x+13+32*a.x),by=R(y-15-a.height-a.x*5)
  sprite(bx-3,by-3,['..kkk..','.krrrk.','krwwrrk','krwrrrk','krrrrrk','.krrrk.','..kkk..'],coat)
}
function playDog(y){
  const a=arc()
  dog(dogX,y-6*a.jump,-1,a.jump>0)
  if(a.jump>.5)box(dogX+5,y-22,2,2,gold)
}
function sandwich(x,y){
  seated(x,y-1,false,false)
  const bite=min(1,max(0,sin(elapsed()*2)*1.8))
  const a=x+6-4*bite,b=y-14-6*bite
  line(x+2,y-11,a,b+4,coat.t,4)
  sprite(a,b,['..kkkkkkk..','.kyyyyyyyk.','kyywywyyywk','ktttttttttk','krrrrrrrrrk','kyyyyyyyyyk','.kkkkkkkkk.'],symbolPaint)
  box(a-1,b+4,3,3,coat.p);box(a+9,b+4,3,3,coat.p)
  if(bite>.9)box(a+5,b+8+elapsed()*7%6,1,1,gold)
}
