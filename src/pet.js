// 小狗自己决定去哪儿。主人换楼时，先跑回主人所在层，再一起乘电梯。
function freshPetNeeds(){return {hunger:42,mood:66}}
const livePet=freshPetNeeds()
const pet={
  needs:livePet, mode:'follow',y:floorY(1),target:1,walking:false,
  heldUntil:5,arrived:null,food:false,exploreAfter:0,nextFloor:1,nextInvite:20,
  message:'',icon:'',until:0
}
const petNames={
  follow:'跟着你',nap:'打盹',explore:'巡逻',invite:'想玩球',wait:'等开饭',
  meal:'吃饭',joy:'开心',lonely:'想你了',play:'接球',ride:'一起乘梯'
}
const bowlX=30, stairsX=-114
const bowlRect={left:bowlX-8,top:floorY(1)-6,width:16,height:6}
function petSays(icon,text,seconds=3){
  pet.icon=icon;pet.message=text;pet.until=T+seconds
}
function petMode(mode,f,x){
  if(pet.mode!==mode||pet.target!==f||dGoal!==x){
    pet.arrived=null
    pet.until=0
  }
  pet.mode=mode;pet.target=f;dGoal=x
}
function beside(x){return x>0?x-23:x+23}
function followGoal(){
  return ({sleep:-28,web:-23,read:-46,tv:-8,eat:-8,play:-4})[intent]??beside(pGoal)
}
function followPet(seconds=5){
  pet.heldUntil=T+seconds
  petMode('follow',floor,followGoal())
}
function startPetPreview(){
  pet.needs=freshPetNeeds()
  pet.food=false;pet.y=liftY
  pet.nextInvite=T+20;pet.exploreAfter=0;pet.nextFloor=1;pet.until=0
  followPet()
}
function petHUD(){
  const caption=pet.until>T?pet.message:petNames[pet.mode]
  $('#petStatus').textContent=caption
  $('#petFood').textContent=R(pet.needs.hunger)
  $('#petMood').textContent=R(pet.needs.mood)
  $('#feedPet').textContent=pet.food?'已放粮':'喂食'
  $('#feedPet').disabled=pet.food
  $('#callPet').disabled=phase!=='idle'||active==='play'
}
function feedPet(){
  if(pet.food)return
  pet.food=true
  if(phase==='idle'&&active!=='play'){
    petMode('meal',1,bowlX-15)
    petSays('food','闻到香味啦！')
  }
  petHUD()
}
function callPet(){
  if(phase!=='idle'||active==='play')return
  followPet(7);petSays('love','来啦！')
  petHUD()
}
$('#feedPet').onclick=feedPet
$('#callPet').onclick=callPet
function touchPet(){
  if(pet.mode==='invite'){
    choose('play')
    return
  }
  if(active!=='sleep')think('pet','你也喜欢摸摸头呀！')
  needs.mood=min(100,needs.mood+3)
  pet.needs.mood=clampStat(pet.needs.mood+15)
  heart=1.6
  if(active!=='play'&&pet.mode!=='meal'){
    petMode('joy',floor,beside(personX))
    pet.heldUntil=T+5
  }
  petSays('love','最喜欢你啦！')
  note(988);setTimeout(()=>note(1318),105)
}
function petDecision(){
  const here=pet.arrived===null?0:T-pet.arrived
  if(active==='play'){
    petMode('play',1,-4)
    pet.nextInvite=T+30
    return
  }
  if(intent&&!active){followPet();return}
  if(pet.mode==='meal'&&here>=3){
    pet.food=false
    pet.needs.hunger=5
    pet.needs.mood=clampStat(pet.needs.mood+9)
    petMode('joy',1,1);pet.heldUntil=T+4
    petSays('love','吃饱啦！')
    return
  }
  if(pet.food&&pet.mode==='meal')return
  if(T<pet.heldUntil&&(pet.mode==='joy'||pet.mode==='follow'))return
  if(pet.food){petMode('meal',1,bowlX-15);return}
  if(active==='sleep'){petMode('nap',3,-28);return}
  if(pet.needs.hunger>=72){petMode('wait',1,bowlX-15);return}
  if(pet.mode==='invite'){
    if(here<9)return
    pet.nextInvite=T+35
    petMode('lonely',floor,beside(personX))
    return
  }
  if(pet.mode==='lonely'&&here<6)return
  if(pet.mode==='explore'&&here<5)return
  if(T>=pet.nextInvite||pet.needs.mood<35&&T>=pet.nextInvite-15){
    petMode('invite',floor,beside(personX))
    return
  }
  if(pet.mode==='nap'&&here<8)return
  if((active==='web'||active==='read')&&T>=pet.exploreAfter){
    pet.exploreAfter=T+25
    petMode('explore',pet.nextFloor,-20)
    pet.nextFloor=pet.nextFloor===1?3:1
    return
  }
  if(pet.mode==='nap'||pet.mode==='explore'||pet.mode==='lonely'){
    followPet(4)
  }else if(floor===1){
    petMode('nap',1,abs(personX)<17?-22:0)
  }else{
    petMode('explore',floor,personX<-35?15:-65)
  }
}
// 每层左侧的小梯子是狗狗独自换楼的路径。
function movePet(dt,speed){
  const targetY=floorY(pet.target)
  const x=pet.y===targetY?dGoal:stairsX
  dDir=Math.sign(x-dogX)||dDir
  dogX=approach(dogX,x,speed*dt)
  if(dogX===stairsX)pet.y=approach(pet.y,targetY,speed*dt)
  pet.walking=pet.y!==targetY||dogX!==dGoal
  if(pet.walking){pet.arrived=null;return}
  if(pet.mode==='wait'||pet.mode==='meal')dDir=1
  else if(pet.mode!=='ride')dDir=Math.sign(personX-dogX)||-1
  if(pet.arrived!==null)return
  pet.arrived=T
  if(pet.mode==='invite')petSays('ball','点我玩球！',9)
  if(pet.mode==='wait')petSays('food','肚子饿啦！',6)
  if(pet.mode==='lonely')petSays('sad','陪陪我吧…')
  if(pet.mode==='nap')petSays('sleep','眯一会儿…')
  if(pet.mode==='explore')petSays('paw','到处闻闻！')
}
function tickPet(dt,motion){
  const n=pet.needs
  const rate=demo?2.4:1
  n.hunger=clampStat(n.hunger+dt*rate*(pet.mode==='nap'?.08:pet.mode==='play'?.55:.28))
  n.mood=clampStat(n.mood+dt*(active==='play'?4:pet.mode==='wait'?-.55:pet.mode==='nap'?.1:-.22))
  if(phase==='board'){
    petMode('ride',floor,74)
    movePet(motion,settings.walkSpeed*1.4)
  }else if(phase==='exit'){
    petMode('follow',floor,followGoal())
    movePet(motion,settings.walkSpeed*1.15)
    pet.heldUntil=T+5
  }else if(phase==='idle'){
    petDecision()
    movePet(motion,pet.mode==='follow'||pet.mode==='play'?96:54)
  }else{
    pet.walking=false
    pet.y=liftY
  }
}
function petProps(){
  for(let x of [-121,-107])frame(x,126,3,124,wood)
  for(let i=0;i<16;i++)frame(-122,128+i*8,19,4,plank)
  for(let f=1;f<=3;f++)box(-124,floorY(f),23,2,cream)
  const y=floorY(1)
  if(pet.food)for(let j=0;j<6;j++)box(bowlX-6+j*2,y-8+abs(j-3)%2,3,4,j%2?gold:wood)
  frame(bowlRect.left,bowlRect.top,bowlRect.width,bowlRect.height,'#e4564b')
  box(bowlRect.left,bowlRect.top+1,bowlRect.width,1,cream)
  box(bowlX-2,y-3,4,2,'#ffd992')
}
const petIcons={
  ball:symbols.play,food:symbols.eat,love:thoughtIcons.pet,
  sleep:['kkkkkkk','....kk.','...kk..','..kk...','.kk....','kkkkkkk'],
  sad:['.........','.kk...kk.','.........','....k....','..kk.kk..','.k.....k.'],
  paw:['..kk.kk..','..kk.kk..','kk.....kk','kk.kkk.kk','..kkkkk..','.kkkkkkk.','.kkk.kkk.']
}
// 气泡随小狗位置和时间浮动，点击检测与绘制共用游戏像素坐标。
function petBubbleRect(){
  if(heart>0||T>=pet.until||pet.icon==='sleep')return
  const x=R(dogX)
  return {left:x+(x<0?11:-11)-9,top:R(pet.y)-34+R(sin(T*3)),width:19,height:16}
}
function inRect(x,y,rect){
  return x>=rect.left&&x<rect.left+rect.width&&y>=rect.top&&y<rect.top+rect.height
}
function hitsPet(x,y){
  if(abs(x-dogX)<12&&abs(y-(pet.y-7))<8)return true
  if(pet.mode!=='invite'||pet.icon!=='ball'||pet.walking)return false
  const rect=petBubbleRect()
  return !!rect&&inRect(x,y,rect)
}
function drawPet(){
  const y=R(pet.y)-1,x=R(dogX)
  box(x-7,y-1,15,2,'#381d364d')
  if(!pet.walking&&(pet.mode==='nap'||pet.mode==='lonely')){
    restingDog(x,y)
    if(pet.mode==='nap')zzz(x,y-13)
  }else if(pet.mode==='play'&&!pet.walking)playDog(y)
  else{
    const bob=pet.mode==='meal'&&!pet.walking?R(2+2*sin(T*9)):0
    dog(x,y+bob-(heart>1.25?4*sin((1.6-heart)*9):0),dDir,pet.walking,pet.needs.mood)
    if(pet.mode==='invite'&&!pet.walking)sprite(x+dDir*9-3,y-8,
      ['..kkk..','.krrrk.','krwwrrk','krwrrrk','krrrrrk','.krrrk.','..kkk..'],coat)
  }
  if(heart>0)sprite(x-5,y-31+heart*7,thoughtIcons.pet,symbolPaint)
  const rect=petBubbleRect()
  if(!rect)return
  const a=rect.left+9,b=rect.top+1,rows=petIcons[pet.icon]
  frame(rect.left,rect.top,rect.width,rect.height,cream)
  box(a-2,b+14,4,2,ink);box(a-1,b+16,2,2,cream)
  sprite(a-F(rows[0].length/2),b+7-F(rows.length/2),rows,symbolPaint)
}
onCanvas($('#petFace'),()=>sprite(3,3,dogHead,fur))
