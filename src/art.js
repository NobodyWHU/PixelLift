// 所有画笔使用游戏像素，原点在画面顶部中央。
const $=s=>document.querySelector(s), world=$('#world')
let pen=world.getContext('2d'), W,H,T=0
const {round:R,sin,cos,abs,max,min,floor:F}=Math
const ink='#261c36', cream='#fff0c8', gold='#ffc75d'
function box(x,y,w,h,c){
  pen.fillStyle=c
  pen.fillRect(R(x),R(y),R(w),R(h))
}
function line(x,y,u,v,c,w=1){
  let n=max(abs(u-x),abs(v-y),1)
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c)
}
function sprite(x,y,rows,colors,flip=false){
  rows.forEach((row,i)=>[...row].forEach((k,j)=>{
    if(colors[k])box(x+(flip?row.length-1-j:j),y+i,1,1,colors[k])
  }))
}
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function glow(x,y,r,c){
  let g=pen.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,c);g.addColorStop(1,'transparent')
  box(x-r,y-r,2*r,2*r,g)
}
function grad(y,h,...colors){
  const g=pen.createLinearGradient(0,y,0,y+h)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  return g
}
function onCanvas(el,draw){
  const old=pen;pen=el.getContext('2d')
  pen.clearRect(0,0,el.width,el.height);draw();pen=old
}
const letters={
 P:[30,17,17,30,16,16,16],I:[31,4,4,4,4,4,31],X:[17,17,10,4,10,17,17],
 E:[31,16,16,30,16,16,31],L:[16,16,16,16,16,16,31],F:[31,16,16,30,16,16,16],
 T:[31,4,4,4,4,4,4],1:[4,12,20,4,4,4,31],2:[14,17,1,6,8,16,31],3:[30,1,1,14,1,1,30]
}
function textPixels(s,x,y,c){
  for(const k of s){
    letters[k]?.forEach((bits,i)=>{for(let j=0;j<5;j++)if(bits&(16>>j))box(x+j,y+i,1,1,c)})
    x+=k===' '?4:7
  }
}
onCanvas($('#brand'),()=>{
  for(let x=-1;x<2;x++)for(let y=-1;y<3;y++)textPixels('PIXEL LIFT',15+x,2+y,'#1d1b39')
  textPixels('PIXEL LIFT',15,3,'#d98054');textPixels('PIXEL LIFT',15,2,cream)
  for(let i=0;i<5;i++){box(5-i,1+i,i*2+1,1,gold);box(5-i,11-i,i*2+1,1,'#ff9172')}
})
function icons(){
  onCanvas($('#snow canvas'),()=>{
    for(let i=0;i<6;i++){
      let a=i*Math.PI/3
      line(6,6,6+R(6*sin(a)),6+R(6*cos(a)),'#c9faff')
      for(let d of [-1,1])line(6+R(3*sin(a)),6+R(3*cos(a)),6+R(5*sin(a+d*.36)),6+R(5*cos(a+d*.36)),'#c9faff')
    }
  })
  onCanvas($('#sound canvas'),()=>{
    box(4,2,1,9,cream);box(11,1,1,9,cream);box(1,9,4,3,cream);box(8,8,4,3,cream)
    box(4,2,4,3,cream);box(8,1,4,3,cream)
    if(!music)line(1,1,11,11,'#f78471',2)
  })
}
const dogHead=['..bb.....bb..','.baabbbbbbba.','baaaawwwaaabb','baaawwwwaaaab','bbawwwwwwaabb','.bbwkwwwkwbb.','..bwwwwwwwb..','..bwwwkwwwb..','...bwwtwwb...','....bbbbb....']
const fur={a:'#c3763d',w:'#fff5da',b:'#533235',k:'#22172e',t:'#ed6c64'}
onCanvas($('#paw'),()=>sprite(3,3,dogHead,fur))
function dog(x,y,dir,walk,mood=75){
  let step=walk&&sin(T*16)>0?1:0, sign=dir>0?1:-1
  x=R(x);y=R(y)
  line(x-5*sign,y-6,x-9*sign,y-(mood<35?4:9)+R((mood>=60?2:1)*sin(T*(mood>=60?15:5))),fur.b,2)
  for(let s of [-1,1]){box(x+s*4-1+s*step,y-4,3,4,ink);box(x+s*4-1+s*step,y-4,2,3,fur.w)}
  box(x-6,y-9-step,13,7,fur.b);box(x-5,y-8-step,11,5,fur.w)
  box(x-sign*4-1,y-8-step,3,3,fur.a);box(x+sign*3-2,y-6-step,6,2,'#e14643')
  sprite(x+sign*4-6,y-14-step,dogHead,fur,dir<0)
}
const coat={k:ink,r:'#b83548',o:'#f36a50',y:gold,w:cream,b:'#633031',p:'#ffbb86',d:'#284162',t:'#3d9b94',l:'#79d6bf'}
function person(x,y,dir,walk){
  const step=walk?R(sin(T*13)):0
  x=R(x);y=R(y)
  for(let s of [-1,1]){
    box(x-2+s*(3+step),y-7,4,7,ink);box(x-1+s*(3+step),y-7,2,4,coat.d)
    box(x-1+s*(3+step),y-2,3,1,coat.b)
  }
  sprite(x-8,y-29-abs(step),hero,coat,dir<0)
}
const hero=[
    '....kkk.........','...kwwwk........','...kwwwkkkkk....','....kkoooorrk...','...kooooooorrk..',
    '..kroooyoooyrk..','..krooooooorrk..','.kkkkkkkkkkkkkk.','.kwwwwwwwwwwwyk.','.kyyyyyyyyyyyyk.',
    '..kbbbbbpppbkk..','..kbbbpppppppk..','..kbbpppkppkpk..','..kbppppkppkpk..','..kbppoppppppk..',
    '...kkpppppppk...','...krrrrrrrrk...','..krooooooork...','..kttrrlttttk...','.kltkrrotykttk..',
    '.kttkrrottkttk..','.kttkyytttkppk..','.kppkttttykkkk..','..kkkdddddkk....','....kkkkkkk.....'
  ]
