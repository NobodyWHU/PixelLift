// 第一次改动可以从这里开始。单位分别为游戏像素/秒、秒和秒。
const settings={walkSpeed:100,secondsPerFloor:3,doorSeconds:1}
const names=['','壁炉客厅','工作室','阁楼卧室']
const buttons=[...document.querySelectorAll('.floor')]
let floor=1, destination=1, phase='idle', phaseTime=0, liftY=floorY(1), doorRatio=0
let personX=-36,dogX=-9,pGoal=-36,dGoal=-9,pDir=1,dDir=-1,heart=0,nextWalk=3
let music=false,audio,melody,beat=0
function note(freq,duration=.45,volume=.08){
  if(!music)return
  const wave=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  wave.frequency.value=freq
  wave.connect(gain);gain.connect(audio.destination)
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.025)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  wave.start();wave.stop(t+duration+.02)
}
$('#sound').onclick=async()=>{
  audio??=new AudioContext()
  music=!music
  $('#sound').setAttribute('aria-pressed',music);icons()
  if(!music){clearInterval(melody);await audio.suspend();return}
  await audio.resume()
  const play=()=>{
    const seq=[76,79,83,0,81,79,74,0,72,76,79,83,81,0,79,0,74,78,81,0,83,86,83,0,79,76,74,0,72,0,0,0]
    const midi=seq[beat%seq.length]
    if(midi)note(440*2**((midi-69)/12),1.6,.042)
    if(beat%4===0)note([131,98,110,87,98,123,110,131][(beat/4)%8],2.4,.045)
    beat++
  }
  if(music){play();melody=setInterval(play,420)}
}
$('#snow').onclick=()=>{
  snowing=!snowing;$('#snow').setAttribute('aria-pressed',snowing)
  snowThought()
  note(snowing?880:587)
  statusText(snowing?'又下雪了，看看窗外吧':'雪停了，山里好安静')
}
let originY=0
function resize(){
  let w=$('main').clientWidth,h=$('main').clientHeight
  const wide=h<=550&&w>=600
  const top=wide?54:(w<=1080||w/h<=1.5)?102:84
  const bottom=wide?67:w<=720?120:w<=1050?116:max(80,h*.097)
  let unit=min(w/278,(h-top-bottom)/229,h/300)
  // 楼顶和雪地之间有 229 个游戏像素，横屏要给左边的状态栏留位。
  if(wide)unit=min(unit,w/470)
  originY=(top+h-bottom)/2+3*unit
  unit=max(.4,unit)
  W=Math.ceil(w/unit/2)*2;H=Math.ceil(max(h-originY,originY)/unit)*2
  world.width=W;world.height=H
  world.style.height=H*unit+'px'
  world.style.top=originY-H*unit/2+'px'
  $('main').style.setProperty('--center',originY+'px')
  pen.setTransform(1,0,0,1,W/2,H/2-150)
  $('main').style.setProperty('--u',unit+'px')
  sizeThought(w,unit)
  scenery()
}
function statusText(msg){
  $('#room').textContent=phase==='travel'?'电梯里':names[floor]
  $('#message').textContent=msg
}
function controls(){
  for(let b of buttons){
    const f=+b.dataset.f,active=phase!=='travel'&&f===floor, pending=destination===f&&!active
    b.setAttribute('aria-current',active)
    b.classList.toggle('pending',pending)
    onCanvas(b.firstElementChild,()=>textPixels(f+'F',2,1,active||pending?ink:cream))
  }
}
function start(next,msg){
  phase=next;phaseTime=0;statusText(msg);controls()
}
let queued=null
function go(f,x=-37,key=''){
  active='';intent=key;heart=0;reflect()
  if(phase!=='idle'&&phase!=='exit'){
    queued={f,x,key}
    statusText(key?'接下来 · '+tasks[key].label:'接下来去 '+f+' 楼')
    return
  }
  phase='idle'
  onPlan(key)
  pGoal=max(-91,min(30,x));dGoal=pGoal+(pGoal>1?-21:21)
  if(key==='sleep')dGoal=-28
  if(key==='web')dGoal=-23
  if(key==='read')dGoal=-46
  if(key==='tv'||key==='eat')dGoal=-8
  if(key==='play')dGoal=-4
  if(f===floor){
    statusText(key?'去'+tasks[key].label+'…':'点家具或选择动作')
    nextWalk=T+4
    return
  }
  destination=f
  start('board','出发，去'+f+'楼！');note(523)
}
buttons.forEach(b=>b.onclick=()=>{takeOver();go(+b.dataset.f)})
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  if(/^[123]$/.test(e.key)){takeOver();go(+e.key)}
  if(e.key==='Escape'&&intent){takeOver();stopTask()}
})
function pick(e){
  let bounds=world.getBoundingClientRect()
  let x=(e.clientX-bounds.left)/bounds.width*W-W/2,y=(e.clientY-bounds.top)/bounds.height*H-H/2+150
  const action=findTask(x,y)
  if(action&&y<=floorY(tasks[action].f)-14)return {action}
  if(active==='tea'&&abs(x-personX+9)<8&&abs(y-(liftY-11))<7)return {action:'tea'}
  if(phase==='idle'&&abs(x-dogX)<12&&abs(y-(liftY-7))<8)return 'pet'
  if(action)return {action}
  for(let f=1;f<=3;f++)if(x>-106&&x<91&&y<=floorY(f)+4&&y>floorY(f)-58)return {f,x:x>40?-37:x}
}
world.onpointermove=e=>{
  const hit=pick(e)
  hovered=e.pointerType==='touch'?'':hit?.action||''
  world.style.cursor=hit?'pointer':'default'
  world.title=hovered?tasks[hovered].label:''
}
world.onpointerleave=()=>{hovered=''}
world.onclick=e=>{
  takeOver()
  const hit=pick(e)
  if(hit?.action){choose(hit.action);return}
  if(hit==='pet'){
    if(active!=='sleep')think('pet','你也喜欢摸摸头呀！')
    needs.mood=min(100,needs.mood+3)
    heart=1.6;dGoal=dogX;nextWalk=T+4;dDir=Math.sign(personX-dogX)||1
    statusText('汪！再陪我玩一会儿吧');note(988);setTimeout(()=>note(1318),105)
  }else if(hit)go(hit.f,hit.x)
  else if(intent)stopTask()
}
function approach(x,to,s){return x+Math.sign(to-x)*min(abs(x-to),s)}
function tick(dt){
  T+=dt;lifeTick(dt);idleThought()
  if(demo&&autoOn())dt*=2.8
  phaseTime+=dt;heart=max(0,heart-dt)
  if(['idle','board','exit'].includes(phase)){
    let a=phase==='board'?60:pGoal,b=phase==='board'?74:dGoal
    pDir=Math.sign(a-personX)||pDir;dDir=Math.sign(b-dogX)||dDir
    personX=approach(personX,a,dt*settings.walkSpeed)
    dogX=approach(dogX,b,dt*(phase==='idle'?22:settings.walkSpeed*1.15))
    if(phase==='idle')beginTask()
    if(personX===a&&dogX===b){
      if(phase==='board')start('close','站稳啦，电梯要动了')
      else if(phase==='exit'){
        pDir=1;dDir=-1;nextWalk=T+3
        start('idle',['','点电视看节目','点电脑、茶杯或书架','点床睡个好觉'][floor])
        beginTask()
      }else if(!intent&&T>nextWalk){
        dGoal=-89+Math.random()*117;if(abs(dGoal-personX)<17)dGoal=personX+(personX>3?-23:23);nextWalk=T+5
      }
    }
  }else if(phase==='close'){
    doorRatio=min(1,phaseTime/settings.doorSeconds)
    if(doorRatio===1)start('travel','前往 '+destination+'F · '+names[destination])
  }else if(phase==='travel'){
    const p=min(1,phaseTime/(abs(destination-floor)*settings.secondsPerFloor))
    liftY=floorY(floor)+(floorY(destination)-floorY(floor))*p*p*(3-2*p)
    if(p===1){
      floor=destination;note(784);setTimeout(()=>note(1047),160)
      start('open',floor+' 楼到了')
    }
  }else if(phase==='open'){
    doorRatio=max(0,1-phaseTime/settings.doorSeconds)
    if(doorRatio===0){
      if(queued){
        const q=queued;queued=null;phase='idle'
        go(q.f,q.x,q.key)
        if(phase==='idle')start('exit','到站啦')
      }else start('exit','到站啦')
    }
  }
}
function render(){
  outside();cabin();car(liftY)
  const y=R(liftY)-1
  const boarding=phase==='board'
  if(!active)box(personX-8,y-1,17,2,'#381d364d')
  box(dogX-7,y-1,15,2,'#381d364d')
  if(active)showActivity(personX,y)
  else person(personX,y,pDir,personX!==(boarding?60:pGoal)&&['idle','board','exit'].includes(phase))
  if(active==='sleep'&&dogX===dGoal&&heart===0)restingDog(dogX,y)
  else if(active==='play')playDog(y)
  else dog(dogX,y-(heart>1.25?4*sin((1.6-heart)*9):0),dDir,dogX!==(boarding?74:dGoal)&&['idle','board','exit'].includes(phase))
  if(heart>0)sprite(dogX-4,y-34+heart*7,['.xx...xx.','xxxx.xxxx','xxxxxxxxx','.xxxxxxx.','..xxxxx..','...xxx...','....x....'],{x:'#ff586d'})
  if(doorRatio>0)glass(liftY,doorRatio)
  flakes();markFurniture();drawThought()
}
// 切回页面时重新读取设备时间，后台不积累饥饿或扣除精力。
let hiddenAt=0
window.addEventListener('visibilitychange',()=>{
  if(document.hidden){hiddenAt=Date.now();saveNeeds()}
  else if(!demo&&hiddenAt){
    resumeAt-=max(0,Date.now()-hiddenAt)/1000;hiddenAt=0
    minute=localMinute();decide();refreshHUD()
  }
})
let last=0
function loop(ms){
  if(ms-last>=1000/32){
    tick(min(.08,(ms-last)/1000));render();last=ms
  }
  requestAnimationFrame(loop)
}
window.addEventListener('resize',resize)
icons();controls();taskButtons();resize();refreshHUD()
snowThought()
render();requestAnimationFrame(loop)
