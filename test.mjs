// 运行 node test.mjs。用可控时钟检验作息、状态和打包后的交互逻辑。
import assert from 'node:assert/strict'
import vm from 'node:vm'
import test from 'node:test'
import {readFileSync} from 'node:fs'
const paint=new Proxy({},{get:()=>()=>({addColorStop(){}})})
function element(){
  return {clientWidth:1440,clientHeight:900,style:{setProperty(){}},setAttribute(){},
    getContext:()=>paint,classList:{toggle(){}},firstElementChild:{getContext:()=>paint}}
}
const html=readFileSync('PixelLift.html','utf8')
assert(!html.includes('<script src'))
// 顶栏不接收指针事件，楼层和底部操作区必须放在它外面。
assert(/<\/nav>\s*<\/header>\s*<button class="floor"/.test(html), '顶部导航结束后应关闭 header，再放置楼层按钮')

// 默认隔离场景。模拟页面重载时只复用存储。
function createGame(now,store=new Map()){
  class Clock extends Date {
    getHours(){return Math.floor(now()/60)}
    getMinutes(){return now()%60}
    getSeconds(){return 0}
  }
  const listeners={}
  const ui={}
  const run=vm.createContext({Date:Clock,window:{addEventListener(name,fn){listeners[name]=fn}},
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    document:{querySelectorAll:()=>[],querySelector:k=>ui[k]??=element(),createElement:element},
    requestAnimationFrame(){},setTimeout(){}})
  const evaluate=s=>vm.runInContext(s,run)
  for(const [,source] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))evaluate(source)
  const step=n=>evaluate('for(let i=0;i<'+Math.round(n*30)+';i++)tick(1/30);render()')
  function until(condition,seconds=15){
    for(let i=0;i<seconds*10&&!evaluate(condition);i++)evaluate('for(let j=0;j<3;j++)tick(1/30)')
    assert(evaluate(condition),condition)
    evaluate('render()')
  }
  // 两层电梯行程的耗时取决于用户的速度设置。保留超时上限，避免卡住时误通过。
  const timeout=evaluate('2*settings.secondsPerFloor+2*settings.doorSeconds+320/settings.walkSpeed+1')
  const awaitTask=key=>until('active==='+JSON.stringify(key),timeout)
  // 用画布原始像素模拟鼠标位置，走实际拾取逻辑。
  const world=ui['#world']
  world.getBoundingClientRect=()=>({left:0,top:0,width:world.width,height:world.height})
  const click=(x,y)=>world.onclick({clientX:x+world.width/2,clientY:y-150+world.height/2})
  const preview=seconds=>{ui['#preview'].onclick();step(seconds);ui['#preview'].onclick()}
  return {ui,store,evaluate,step,until,awaitTask,click,preview,
    press:key=>listeners.keydown({key}),pagehide:()=>listeners.pagehide()}
}
let current=8*60
const {ui,store,evaluate,step,until,awaitTask}=createGame(()=>current)
const check=key=>assert.equal(evaluate('active'),key)
const thoughtText=()=>ui['#thoughtText'].textContent
step(1);assert.equal(ui['#thought'].hidden,false);assert.match(thoughtText(),/雪/)
step(4);assert.equal(ui['#thought'].hidden,true)
step(6);check('');step(1.5);assert.match(thoughtText(),/早安/);awaitTask('tea')
for(const [hour,task] of [[9,'web'],[12,'play'],[20,'tv'],[23,'sleep'],[0,'sleep'],[8,'tea']]){
  current=hour*60;step(.3)
  if(hour===23)assert.match(thoughtText(),/明天/)
  awaitTask(task)
  if(task==='sleep')assert.equal(ui['#thought'].hidden,true)
  if(task==='web'){step(19);assert.match(thoughtText(),/歇/)}
}
current=15*60
for(const [stat,value,task] of [['hunger',88,'eat'],['energy',12,'sleep'],['mood',25,'play']]){
  evaluate('priority="";Object.assign(needs,initialNeeds(),{'+stat+':'+value+'})')
  step(.3)
  assert.match(thoughtText(),{eat:/三明治/,sleep:/累/,play:/小狗/}[task])
  awaitTask(task)
}
ui['#tea'].onclick();step(29);check('tea');step(1.4);awaitTask('play')
ui['#auto'].onclick();ui['#read'].onclick();step(42);check('read')
evaluate('saveNeeds()')
assert.equal(store.size,1)
const petBefore=evaluate('JSON.stringify(pet.needs)')
const before=evaluate('JSON.stringify(realStats)')
const readingBegan=evaluate('began')
ui['#preview'].onclick()
const seen=new Set()
let eveningTV=false,nightSleep=false
for(let i=0;i<240;i++){
  evaluate('for(let j=0;j<30;j++)tick(1/30)')
  assert(evaluate('Object.values(needs).every(v=>v>=0&&v<=100)'))
  const a=evaluate('active')
  if(a)seen.add(a)
  const hour=evaluate('minute/60')
  if(hour>=20&&hour<23&&a==='tv')eveningTV=true
  if(hour>=23&&a==='sleep')nightSleep=true
}
assert(eveningTV&&nightSleep,'预演时应在晚间看电视、23 点后入睡')
for(const key of ['tea','web','eat','play','read','tv','sleep'])assert(seen.has(key),key)
ui['#preview'].onclick()
assert.equal(evaluate('JSON.stringify(needs)'),before)
assert.equal(evaluate('JSON.stringify(pet.needs)'),petBefore)
assert.equal(evaluate('automatic'),false)
check('read')
assert.equal(evaluate('intent'),'read')
assert.equal(evaluate('began'),readingBegan,'读书应延续原进度')
ui['#snow'].onclick();step(.2);assert.match(thoughtText(),/雪停/)
ui['#snow'].onclick();step(.2);assert.match(thoughtText(),/雪真漂亮/)
// 先结束恢复的读书任务，再检查重新开始时的气泡。
ui['#read'].onclick()
ui['#read'].onclick();step(.2);assert.match(thoughtText(),/读到/)
ui['#read'].onclick();step(.2);assert.equal(ui['#thought'].hidden,true)
console.log('PASS thought bubbles, schedule, needs, overrides, local save, 24-hour demo, isolation')

// 小狗和主人可以在不同楼层，但必须会合后才能关门。
evaluate("Object.assign(pet.needs,freshPetNeeds());pet.nextInvite=T+60;go(1)")
until("floor===1&&phase==='idle'&&pet.mode==='nap'&&!pet.walking",25)
evaluate('pet.nextInvite=T')
until("pet.mode==='invite'&&!pet.walking")
assert.equal(evaluate('pet.icon'),'ball')
evaluate('touchPet()')
awaitTask('play')
step(.5)
assert.equal(evaluate('pet.mode'),'play')
ui['#web'].onclick()
awaitTask('web')
until("pet.mode==='explore'&&pet.y===floorY(1)&&!pet.walking")
check('web')
ui['#callPet'].onclick()
until("pet.mode==='follow'&&pet.y===floorY(2)&&!pet.walking")
evaluate('pet.needs.hunger=80')
until("pet.mode==='wait'&&pet.y===floorY(1)&&!pet.walking")
ui['#feedPet'].onclick()
step(1)
assert.equal(evaluate("pet.food&&pet.mode==='meal'"),true)
step(2.5)
assert.equal(evaluate('!pet.food&&pet.needs.hunger<6'),true)
check('web')
ui['#sleep'].onclick()
step(.5)
assert.equal(evaluate('phase'),'board')
until("phase==='close'")
assert.equal(evaluate('dogX===74&&pet.y===liftY'),true)
awaitTask('sleep')
until("pet.mode==='nap'&&pet.y===floorY(3)&&!pet.walking")
console.log('PASS pet invitation, play, roaming, recall, hunger, feeding, boarding, sleep')

// 同时检查食盆、按钮文字和能否再次喂食。
function checkBowl(full,reason){
  const button=ui['#feedPet']
  assert.equal(evaluate('pet.food'),full,reason)
  assert.equal(button.textContent,full?'已放粮':'喂食',reason)
  assert.equal(button.disabled,full,reason)
}

ui['#play'].onclick()
awaitTask('play')
ui['#feedPet'].onclick()
step(.5)
checkBowl(true,'玩球时放的粮应留在食盆里')
const playingBegan=evaluate('began')
ui['#preview'].onclick()
checkBowl(false,'快进应从空食盆开始')
step(1)
ui['#preview'].onclick()
checkBowl(true,'回到实时时，原来的狗粮应还在')
check('play')
assert.equal(evaluate('intent'),'play')
assert.equal(evaluate('began'),playingBegan,'玩球应延续原进度')
ui['#play'].onclick()
until('!pet.food&&pet.needs.hunger<6',25)
step(.3)
checkBowl(false,'吃完后应能再次放粮')

ui['#preview'].onclick()
ui['#feedPet'].onclick()
checkBowl(true,'快进模式可以单独放粮')
ui['#preview'].onclick()
checkBowl(false,'快进放的粮不能带回实时模式')
ui['#preview'].onclick()
checkBowl(false,'再次快进也应从空食盆开始')
ui['#preview'].onclick()
console.log('PASS pet bowl isolation')

test('页面重载恢复三项需求，快进期间离开页面也不能写入预演数据',()=>{
  const now=()=>9*60
  const game=createGame(now)
  const stats={hunger:57,energy:61,mood:83}
  game.evaluate('Object.assign(needs,'+JSON.stringify(stats)+')')
  game.pagehide()
  const key='pixel-lift-needs-v1'
  assert.deepEqual(JSON.parse(game.store.get(key)),stats)
  const reload=createGame(now,game.store)
  const loadedNeeds=()=>({...reload.evaluate('needs')})
  assert.deepEqual(loadedNeeds(),stats)
  reload.ui['#preview'].onclick()
  reload.step(16)
  assert.notDeepEqual(loadedNeeds(),stats)
  assert.deepEqual(JSON.parse(game.store.get(key)),stats)
  reload.pagehide()
  assert.deepEqual(JSON.parse(game.store.get(key)),stats)
})

for(const snow of [true,false]){
  test('快进中'+(snow?'开启':'关闭')+'飘雪，返回后天气与可见提示一致',()=>{
    const {ui,press,evaluate,step}=createGame(()=>9*60)
    press('1')
    ui['#snow'].onclick()
    if(!snow)ui['#snow'].onclick()
    ui['#preview'].onclick()
    ui['#snow'].onclick()
    ui['#preview'].onclick()
    step(.2)
    assert.equal(evaluate('snowing'),snow)
    const stale=snow?/雪停/:/雪真漂亮|又下雪/
    if(!ui['#thought'].hidden)assert.doesNotMatch(ui['#thoughtText'].textContent,stale)
    assert.doesNotMatch(ui['#message'].textContent,stale)
  })
}

test('手动留在一楼时，预演的乘梯任务不能带回实时模式',()=>{
  const {ui,step,evaluate,preview}=createGame(()=>12*60)
  ui['#auto'].onclick()
  ui['#auto'].onclick()
  assert.equal(evaluate('automatic'),false)
  preview(.4)
  step(11)
  assert.equal(evaluate('floor'),1)
  assert.equal(evaluate('phase'),'idle')
  assert.equal(evaluate('pet.y'),evaluate('floorY(1)'))
})

test('进食刚使饥饿值跌破 72 时，预演往返不能提前打断进食',()=>{
  const {ui,step,evaluate,preview}=createGame(()=>15*60)
  evaluate('needs.hunger=72.01')
  ui['#auto'].onclick()
  step(2)
  assert.equal(evaluate('active'),'eat')
  assert(evaluate('needs.hunger<72&&needs.hunger>18'))
  preview(.2)
  step(.5)
  assert.equal(evaluate('intent'),'eat')
  assert.equal(evaluate('priority'),'eat')
  assert.equal(evaluate('active'),'eat')
})

function hungryDog(){
  const game=createGame(()=>9*60)
  game.press('1')
  game.evaluate('pet.needs.hunger=80')
  game.until("pet.mode==='wait'&&!pet.walking&&dogX===15&&pet.icon==='food'")
  return game
}

test('点击等饭小狗旁的食盆左侧应放粮，不能摸狗',()=>{
  const {evaluate,click}=hungryDog()
  click(24,245)
  assert.equal(evaluate('pet.food'),true)
  assert.equal(evaluate('heart'),0)
})

test('点击玩球邀请旁的食盆右侧应放粮，不能开始玩球',()=>{
  const {press,step,evaluate,until,click}=createGame(()=>9*60)
  press('1')
  step(1)
  click(0,246)
  until("pet.mode==='invite'&&!pet.walking&&dogX===23",25)
  click(33,246)
  assert.equal(evaluate('pet.food'),true)
  assert.notEqual(evaluate('intent'),'play')
})

function invitingDog(){
  const game=createGame(()=>8*60)
  game.press('1')
  game.step(21)
  assert(game.evaluate("pet.mode==='invite'&&pet.icon==='ball'&&pet.until>T&&heart===0&&!pet.walking"))
  return game
}

test('点击小狗头顶的玩球邀请气泡可以开始玩球',()=>{
  const {step,evaluate,click}=invitingDog()
  // 一楼开局时，气泡中心位于小狗右侧 11 像素，脚底上方约 26 像素。
  click(evaluate('dogX')+11,evaluate('pet.y')-26)
  step(1)
  assert.equal(evaluate('active'),'play')
  assert.equal(evaluate('pet.mode'),'play')
})

test('点击邀请气泡外或已隐藏、过期的气泡位置不能触发玩球',()=>{
  for(const hide of ['','heart=1','pet.until=T']){
    const {evaluate,click}=invitingDog()
    const rect=evaluate('petBubbleRect()')
    if(hide)evaluate(hide)
    click(rect.left+(hide?9:rect.width),rect.top+8)
    assert.notEqual(evaluate('intent'),'play',hide||'气泡右边界外')
  }
})

test('点击等饭气泡不能触发摸狗',()=>{
  const {evaluate,click}=hungryDog()
  const rect=evaluate('petBubbleRect()')
  click(rect.left+9,rect.top+8)
  assert.equal(evaluate('heart'),0)
  assert.notEqual(evaluate('intent'),'play')
})

test('上网时摸小狗，互动反馈结束后底栏仍显示主人活动',()=>{
  const {ui,step,evaluate,click,awaitTask}=createGame(()=>9*60)
  ui['#web'].onclick()
  awaitTask('web')
  const original=ui['#message'].textContent
  click(evaluate('dogX'),evaluate('pet.y')-7)
  assert(evaluate('heart>0'),'点击应触发摸狗反馈')
  step(27)
  assert.equal(evaluate('active'),'web')
  assert.equal(ui['#message'].textContent,original)
})

test('乘梯时预演，返回后接续原行程、排队动作和手动接管倒计时',()=>{
  const {ui,step,evaluate,preview,until}=createGame(()=>12*60)
  ui['#sleep'].onclick()
  until("phase==='travel'&&liftY!==floorY(1)")
  ui['#read'].onclick()
  const height=evaluate('liftY')
  preview(4)
  assert.equal(evaluate('liftY'),height)
  assert.equal(evaluate('phase'),'travel')
  step(29)
  assert.equal(evaluate('active'),'read')
  assert.equal(evaluate('floor'),2)
  step(2)
  assert.equal(evaluate('intent'),'play')
})
