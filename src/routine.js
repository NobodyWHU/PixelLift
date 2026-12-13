// 以游戏小时为单位。现实模式跟随设备时钟，一日预演每秒走 6 分钟。
const routine=[
  [0,'sleep','夜深了'],[8,'tea','早安，喝杯热茶'],[9,'web','开始工作'],
  [12,'play','午休，陪狗狗玩'],[13,'read','午后读书'],[14,'web','继续工作'],
  [18,'read','读会儿书'],[20,'tv','晚间节目'],[23,'sleep','熄灯，晚安']
]
const clampStat=v=>min(100,max(0,v))
function localMinute(){
  const now=new Date()
  return now.getHours()*60+now.getMinutes()+now.getSeconds()/60
}
function initialNeeds(){return {hunger:44,energy:78,mood:68}}
function readNeeds(){
  const stats=initialNeeds()
  try{
    const saved=JSON.parse(localStorage.getItem('pixel-lift-needs-v1'))
    for(const key in stats)if(Number.isFinite(saved?.[key]))stats[key]=clampStat(saved[key])
  }catch{}
  return stats
}
const realStats=readNeeds()
let needs=realStats, minute=localMinute(), demo=false, automatic=true, resumeAt=12
let reason='',priority='',nextDecision=0,nextDisplay=0,nextSave=15,sky=''
function saveNeeds(){
  try{localStorage.setItem('pixel-lift-needs-v1',JSON.stringify(realStats))}catch{}
}
window.addEventListener('pagehide',saveNeeds)
function updateNeeds(stats,task,hours){
  const sleeping=task==='sleep',working=task==='web'
  const hunger=task==='eat'?-145:sleeping?2:task==='play'?13:10
  const energy=sleeping?16:working?-9:task==='play'?-6:task==='tea'?5:task==='eat'?2:task==='tv'?-1:-3
  let mood=working?-11:task==='play'?38:task==='tv'?7:task==='read'?3:sleeping?1:2
  if(stats.hunger>75||stats.energy<20)mood-=8
  stats.hunger=clampStat(stats.hunger+hours*hunger)
  stats.energy=clampStat(stats.energy+hours*energy)
  stats.mood=clampStat(stats.mood+hours*mood)
}
// 夜间优先睡眠。重要日程先留半小时，随后根据需求调整，恢复到目标值才结束。
function planDay(m,n,care=''){
  const [hour,key,why]=routine.filter(([h])=>h*60<=m).at(-1)
  if(key==='sleep'||([8,9,12,20].includes(hour)&&m<hour*60+30))return [key,why,'']
  if(n.hunger>=72||(care==='eat'&&n.hunger>18))return ['eat','肚子饿了，吃点东西','eat']
  if(n.energy<=24||(care==='sleep'&&n.energy<58))return ['sleep','累了，补个觉','sleep']
  if(n.mood<=36||(care==='play'&&n.mood<72))return ['play','想和狗狗玩一会儿','play']
  return [key,why,'']
}
function takeOver(){
  resumeAt=T+(demo?10:30)
  reason=priority='';nextDisplay=nextDecision=0
}
function autoOn(){return automatic&&T>=resumeAt}
function decide(){
  if(!autoOn())return
  const [key,why,care]=planDay(minute,needs,priority)
  priority=care
  if(intent!==key){
    reason=why
    go(tasks[key].f,tasks[key].x,key)
  }else if(reason!==why){
    reason=why
    if(active)statusText(reason)
  }
}
// 与飘雪按钮的底栏提示对应。切换预演时只更新天气信息，保留其他活动提示。
function snowStatus(snow){
  return snow?'又下雪了，看看窗外吧':'雪停了，山里好安静'
}
// 预演期间暂停实时世界的游戏时钟 T，保留活动、接管倒计时和气泡的剩余时长。
let liveDay
function startPreview(){
  liveDay={
    T,automatic,resumeAt,reason,priority,intent,active,began,queued,
    floor,destination,phase,phaseTime,liftY,doorRatio,
    personX,dogX,pGoal,dGoal,pDir,dDir,heart,
    pet:{...pet},thought:{...thought},snowing,message:$('#message').textContent
  }
  // 从当前楼层开启新日程，避免沿用实时世界未完成的乘梯任务。
  minute=450;needs={hunger:41,energy:87,mood:64}
  automatic=true;resumeAt=0
  reason=priority=intent=active='';queued=null
  destination=floor;phase='idle';phaseTime=doorRatio=heart=0
  liftY=floorY(floor)
  startPetPreview()
}
function resumeLiveDay(){
  // 设备时间继续向前，按新时间重评作息时仍需知道先前的优先任务。
  minute=localMinute();needs=realStats
  ;({T,automatic,resumeAt,reason,priority,intent,active,began,queued,
    floor,destination,phase,phaseTime,liftY,doorRatio,
    personX,dogX,pGoal,dGoal,pDir,dDir,heart}=liveDay)
  Object.assign(pet,liveDay.pet)
  Object.assign(thought,liveDay.thought,{needsPaint:true})
  // 飘雪开关全局共享。直接更新文案，避免重新触发气泡或延长显示时间。
  if(snowing!==liveDay.snowing){
    if(thought.icon==='snow'&&thought.text)thought.text=snowThoughtText()
    if(liveDay.message===snowStatus(liveDay.snowing))liveDay.message=snowStatus(snowing)
  }
  $('#thoughtText').textContent=thought.text
  statusText(liveDay.message)
  liveDay=null
}
function toggleDemo(){
  demo=!demo
  if(demo)startPreview()
  else resumeLiveDay()
  nextDecision=nextDisplay=0
  $('#preview').textContent=demo?'回到实时':'快进一天'
  $('#preview').setAttribute('aria-pressed',demo)
  decide();reflect();controls();refreshHUD()
}
$('#preview').onclick=toggleDemo
$('#auto').onclick=()=>{
  if(autoOn()){
    automatic=false;reason=priority=''
    if(intent)stopTask()
    statusText('手动模式 · 自由活动')
  }else{
    automatic=true;resumeAt=0
    decide()
  }
  refreshHUD()
}
function refreshHUD(){
  petHUD()
  const pad=n=>String(F(n)).padStart(2,'0')
  $('#time').textContent=pad(minute/60)+':'+pad(minute%60)
  $('#speed').textContent=demo?'快进 ×360':'本地时间'
  $('#auto').textContent=!automatic?'手动':autoOn()?'自动生活':Math.ceil(resumeAt-T)+'s 后自动'
  $('#auto').setAttribute('aria-pressed',autoOn())
  $('#auto').title=autoOn()?'切换到手动模式':'立刻恢复自动生活'
  for(const k in needs){
    const v=R(needs[k])
    $('#'+k).textContent=v
    $('#'+k+'Bar').style.setProperty('--value',v+'%')
    $('#'+k+'Bar').classList.toggle('low',k==='hunger'?v>=72:v<=(k==='energy'?24:36))
  }
  const newSky=minute<420||minute>=1200?'night':minute<540?'dawn':minute<1020?'day':'dusk'
  if(newSky!==sky){sky=newSky;scenery()}
}
function lifeTick(dt){
  minute=demo?(minute+dt*6)%1440:localMinute()
  // 手动互动也要有可见的反馈，自动作息使用正常的小时速率。
  const rate=demo?360:!autoOn()&&active?60:1
  updateNeeds(needs,active,dt*rate/3600)
  if(T>=nextDecision){decide();nextDecision=T+.16}
  if(T>=nextDisplay){refreshHUD();nextDisplay=T+.25}
  if(!demo&&T>=nextSave){saveNeeds();nextSave=T+15}
}
