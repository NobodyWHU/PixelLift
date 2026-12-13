// 运行 node test.mjs。用可控时钟检验作息、状态和打包后的交互逻辑。
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
let current=8*60
class Clock extends Date {
  getHours(){return Math.floor(current/60)}
  getMinutes(){return current%60}
  getSeconds(){return 0}
}
const paint=new Proxy({},{get:()=>()=>({addColorStop(){}})})
function element(){
  return {clientWidth:1440,clientHeight:900,style:{setProperty(){}},setAttribute(){},
    getContext:()=>paint,classList:{toggle(){}},firstElementChild:{getContext:()=>paint}}
}
const ui={},store=new Map()
const run=vm.createContext({Date:Clock,window:{addEventListener(){}},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  document:{querySelectorAll:()=>[],querySelector:k=>ui[k]??=element(),createElement:element},
  requestAnimationFrame(){},setTimeout(){}})
const evaluate=s=>vm.runInContext(s,run)
const html=readFileSync('PixelLift.html','utf8')
assert(!html.includes('<script src'))
// 顶栏不接收指针事件，楼层和底部操作区必须放在它外面。
assert(/<\/nav>\s*<\/header>\s*<button class="floor"/.test(html), '顶部导航结束后应关闭 header，再放置楼层按钮')
for(const [,source] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))evaluate(source)
const step=n=>evaluate('for(let i=0;i<'+Math.round(n*30)+';i++)tick(1/30);render()')
const check=key=>assert.equal(evaluate('active'),key)
// 两层电梯行程的耗时取决于用户的速度设置。保留超时上限，避免卡住时误通过。
function awaitTask(key){
  const timeout=evaluate('2*settings.secondsPerFloor+2*settings.doorSeconds+320/settings.walkSpeed+1')
  for(let i=0;i<timeout*10&&evaluate('active')!==key;i++)step(.1)
  check(key)
}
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
ui['#snow'].onclick();step(.2);assert.match(thoughtText(),/雪停/)
ui['#snow'].onclick();step(.2);assert.match(thoughtText(),/雪真漂亮/)
ui['#read'].onclick();step(.2);assert.match(thoughtText(),/读到/)
ui['#read'].onclick();step(.2);assert.equal(ui['#thought'].hidden,true)
console.log('PASS thought bubbles, schedule, needs, overrides, local save, 24-hour demo, isolation')

// 小狗和主人可以在不同楼层，但必须会合后才能关门。
function until(condition,seconds=15){
  for(let i=0;i<seconds*10&&!evaluate(condition);i++)evaluate('for(let j=0;j<3;j++)tick(1/30)')
  assert(evaluate(condition),condition)
  evaluate('render()')
}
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
ui['#preview'].onclick()
checkBowl(false,'快进应从空食盆开始')
step(1)
ui['#preview'].onclick()
checkBowl(true,'回到实时时，原来的狗粮应还在')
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
