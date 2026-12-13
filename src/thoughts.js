// 想法跟随角色，但不会改变活动、作息或手动接管的时间。
const thoughtCanvas=$('#thought')
const thoughtSeconds=3.6
const thought={text:'',until:0,next:0,workBreak:false}
const thoughtIcons={
  ...symbols,
  pet:['..rr...rr..','.rrrr.rrrr.','rrrrrrrrrrr','rwwrrrrrrrr','rwrrrrrrrrr','.rrrrrrrrr.','..rrrrrrr..','...rrrrr...','....rrr....','.....r.....'],
  snow:['.....b.....','..b..b..b..','...bbbbb...','.b..bbb..b.','..b..b..b..','bbbbbbbbbbb','..b..b..b..','.b..bbb..b.','...bbbbb...','..b..b..b..','.....b.....']
}
const activityLines={
  tea:'暖暖手，再喝一口。',web:'先把这几行写完。',read:'再翻一页就好。',play:'接住！这次抛高点。',
  tv:'今晚会演什么呢？',eat:'面包烤得刚刚好！'
}
function ideaFor(key){
  if(key==='sleep')return priority==='sleep'?'好累，眯一会儿吧。':'希望明天也是好天气。'
  if(key==='eat')return '好想吃个三明治！'
  if(key==='play')return needs.mood<=36?'去找小狗玩一会儿吧。':'小家伙，想玩球吗？'
  if(key==='tea')return minute>=480&&minute<540?'早安！又是美好的一天。':'去泡杯热茶吧。'
  if(key==='web')return autoOn()?'开工啦！':'看看有什么新鲜事。'
  if(key==='read')return '上次读到哪儿了？'
  return activityLines[key]
}
function think(icon,text){
  thought.text=text
  thought.icon=icon
  thought.until=T+thoughtSeconds
  thought.next=T+26
  thought.needsPaint=true
  $('#thoughtText').textContent=text
}
function clearThought(){
  thought.text=''
  thought.next=T+20
  $('#thoughtText').textContent=''
}
function onPlan(key){
  thought.workBreak=false
  if(!key){clearThought();return}
  think(key,ideaFor(key))
}
function onArrival(){
  if(active==='sleep'){
    clearThought()
  }else if(T>=thought.until&&activityLines[active]!==thought.text){
    think(active,activityLines[active])
  }
}
function snowThoughtText(){
  return snowing?'今天的雪真漂亮！':'雪停了，好安静。'
}
function snowThought(){
  if(active!=='sleep')think('snow',snowThoughtText())
}
function idleThought(){
  if(phase!=='idle'||active==='sleep'||T<thought.until)return
  if(active==='web'&&!thought.workBreak&&elapsed()>=18){
    thought.workBreak=true
    think('tea','眼睛有点酸，想歇会儿。')
    return
  }
  if(T<thought.next)return
  if(needs.hunger>=72&&active!=='eat')think('eat',ideaFor('eat'))
  else if(needs.energy<=24)think('sleep','好累啊，想歇一会儿。')
  else if(needs.mood<=36&&active!=='play')think('play',ideaFor('play'))
  else if(snowing&&thought.icon!=='snow')snowThought()
  else if(thought.icon!=='pet')think('pet','小狗又在偷看我。')
  else think('tea','想闻闻热茶的香气。')
}

// 用独立的高清画布画中文，保留小屋原来的低分辨率像素网格。
const bubbleView={}
function sizeThought(w,unit){
  bubbleView.width=w
  bubbleView.unit=unit
  bubbleView.font=max(12,min(18,R(unit*5.5)))
  thought.needsPaint=true
}
function paintThought(){
  const font=bubbleView.font
  const width=font*Array.from(thought.text).length+font*2+24
  const height=font+20
  Object.assign(bubbleView,{widthPx:width,heightPx:height})
  thoughtCanvas.width=width*2
  thoughtCanvas.height=(height+20)*2
  thoughtCanvas.style.width=width+'px'
  thoughtCanvas.style.height=(height+20)+'px'
  onCanvas(thoughtCanvas,()=>{
    pen.scale(2,2)
    // 阶梯形描边、暖色纸面和右下方的阴影。
    function panel(d,y,c){
      box(7+d,y,width-14-2*d,height-2*d,c)
      box(3+d,y+3,width-6-2*d,height-6-2*d,c)
      box(d,y+7,width-2*d,height-14-2*d,c)
    }
    panel(0,3,'#24183188')
    panel(0,0,ink)
    panel(2,2,'#f3ce96')
    panel(2,1,'#fff4d7')
    const icon=thoughtIcons[thought.icon]
    pen.save()
    pen.translate(11,(height-icon.length*1.5)/2)
    pen.scale(1.5,1.5)
    sprite(0,0,icon,symbolPaint)
    pen.restore()
    pen.fillStyle=ink
    pen.font='600 '+font+'px "PingFang SC", "Hiragino Sans GB", "Heiti TC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
    pen.textBaseline='middle'
    pen.fillText(thought.text,36,height/2,width-44)
  })
  thought.needsPaint=false
}
function drawThought(){
  const visible=thought.text&&T<thought.until&&active!=='sleep'
  thoughtCanvas.hidden=!visible
  if(!visible)return
  if(thought.needsPaint)paintThought()
  const {width,unit,widthPx:w,heightPx:h}=bubbleView
  const head=width*(.5+personX/W)
  const left=R(max(5,min(width-w-5,head-w/2)))
  const top=R(originY+(liftY-150-(active==='web'?35:32))*unit-h-20)
  // 两颗小气泡始终指向帽子，即使主体已经碰到屏幕边缘。
  const ctx=thoughtCanvas.getContext('2d')
  ctx.clearRect(0,h+3,w,17)
  const tail=R(head-left)
  for(const [x,y,s] of [[tail+5,h+3,9],[tail,h+14,5]]){
    ctx.fillStyle=ink;ctx.fillRect(x-s/2+.5,y,s,s)
    ctx.fillStyle='#fff4d7';ctx.fillRect(x-s/2+2.5,y+2,s-4,s-4)
  }
  const remaining=thought.until-T
  const alpha=min(1,remaining/.4,(thoughtSeconds-remaining)/.17)
  thoughtCanvas.style.opacity=alpha
  thoughtCanvas.style.transform='translate('+left+'px,'+(top+R((1-alpha)*4))+'px)'
}
