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
assert.equal(evaluate('automatic'),false)
ui['#snow'].onclick();step(.2);assert.match(thoughtText(),/雪停/)
ui['#snow'].onclick();step(.2);assert.match(thoughtText(),/雪真漂亮/)
ui['#read'].onclick();step(.2);assert.match(thoughtText(),/读到/)
ui['#read'].onclick();step(.2);assert.equal(ui['#thought'].hidden,true)
console.log('PASS thought bubbles, schedule, needs, overrides, local save, 24-hour demo, isolation')
