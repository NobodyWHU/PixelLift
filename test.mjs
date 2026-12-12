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
for(const [,source] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))evaluate(source)
const step=n=>evaluate('for(let i=0;i<'+Math.round(n*30)+';i++)tick(1/30);render()')
const check=key=>assert.equal(evaluate('active'),key)
step(11);check('');step(11);check('tea')
for(const [hour,task] of [[9,'web'],[12,'play'],[20,'tv'],[23,'sleep'],[0,'sleep'],[8,'tea']]){
  current=hour*60;step(10);check(task)
}
current=15*60
for(const [stat,value,task] of [['hunger',88,'eat'],['energy',12,'sleep'],['mood',25,'play']]){
  evaluate('priority="";Object.assign(needs,initialNeeds(),{'+stat+':'+value+'})')
  step(12);check(task)
}
ui['#tea'].onclick();step(29);check('tea');step(11);check('play')
ui['#auto'].onclick();ui['#read'].onclick();step(42);check('read')
evaluate('saveNeeds()')
assert.equal(store.size,1)
const before=evaluate('JSON.stringify(realStats)')
ui['#preview'].onclick()
const seen=new Set()
for(let i=0;i<240;i++){
  evaluate('for(let j=0;j<30;j++)tick(1/30)')
  assert(evaluate('Object.values(needs).every(v=>v>=0&&v<=100)'))
  const a=evaluate('active')
  if(a)seen.add(a)
  if(i===153)check('tv')
  if(i===161)check('sleep')
}
for(const key of ['tea','web','eat','play','read','tv','sleep'])assert(seen.has(key),key)
ui['#preview'].onclick()
assert.equal(evaluate('JSON.stringify(needs)'),before)
assert.equal(evaluate('automatic'),false)
console.log('PASS schedule, needs, overrides, local save, 24-hour demo, isolation')
