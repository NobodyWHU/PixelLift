// 远景只在窗口大小改变时重画。雪花和星光单独动画。
const still=document.createElement('canvas')
const snowWhite='#f9f0ff'
function pine(x,y,h,style=0){
  const [dark,mid,light,snow]=[
    ['#242545','#30395a','#737ea9','#b5c4e4'],
    ['#394470','#53648a','#94acd2','#dce6fa'],
    ['#18203c','#253154','#6376a4','#c6dbfa'],
    ['#1b3b42','#25605a','#40816a','#72aa7c']
  ][style]
  box(x-h*.045,y-h*.55,h*.09,h*.55,dark)
  const rand=random(R(x*y))
  for(let i=0;i<5;i++){
    let w=h*(.085+i*.035), top=y-h+h*i*.13
    for(let j=0;j<w;j++){
      let l=R(w-j), a=R(top+j*1.4)
      box(x-j,a,j*2+1,2,j>w*.68?dark:mid)
      if(j<w*.66){
        box(x-j,a,j+1,2,light)
        if(j<w*.48)box(x-j,a,j*.9+1,2,snow)
      }
      if(rand()<.32)box(x-j,a+1,2,h*.05,light)
      if(l%4===0)box(x+j,a,2,h*.03,mid)
    }
  }
}
function mountain(x,y,h,s){
  const rand=random(x+87), w=h*1.25
  let ridge=0
  for(let j=-w;j<w;j++){
    let p=j/w
    ridge=ridge*.89+(rand()-.5)*3
    let a=R(y+h*(abs(p)*.86+abs(sin(p*10))*.064+sin(p*25)*.026)+ridge)
    let snow=max(0,1-abs(p)*2.1)*h*(.24+sin(p*48)*.09+cos(p*24)*.12)
    const shine=p<0?sin(p*18)<.58:sin(p*21)<-.68
    let colors=s?['#6975a3','#888fba','#b4b6da','#ffdbdc']:['#9c91b7','#c6abc6','#edd4df','#ffe9dc']
    box(x+j,a,1,h*1.7,colors[+shine])
    box(x+j,a,1,snow+2,colors[2+(+shine)])
    if(rand()<.12)box(x+j,a+snow+3,2,4,colors[2])
  }
}
function cottage(x,y,r){
  box(x-10,y-13,21,14,'#51405a');box(x-10,y-14,21,4,ink)
  box(x+4,y-24,4,10,ink)
  for(let j=0;j<13;j++){
    box(x-j,y-25+j,j*2+1,2,'#6f5164')
    box(x-j-1,y-27+j,3,4,snowWhite);box(x+j-1,y-27+j,3,4,'#b6c8ed')
  }
  for(let i of [-6,1,6]){box(x+i-1,y-9,3,5,gold);glow(x+i,y-6,8,'#ff964787')}
  box(x-13,y,26,2,'#97a2ca')
  for(let i=0;i<4;i++)box(x+6+i*2,y-27-i*4,3+r(),3,'#ffe4ec99')
}
function scenery(){
  still.width=W;still.height=H
  onCanvas(still,()=>{
    pen.translate(W/2,(H-300)/2)
    const r=random(47), left=-W/2,top=(300-H)/2
    const palettes={
      dawn:['#565589','#b189b4','#ffae92','#ffe8b5'],
      day:['#376fa8','#74b8e5','#c8e5ff','#fff5e5'],
      dusk:['#20214d','#484c88','#997eb0','#f49da2','#ffceab'],
      night:['#11142e','#232651','#423e75','#78649c']
    }
    const sun=sky==='day'||sky==='dawn'
    box(left,top,W,H,grad(top,177-top,...(palettes[sky]||palettes.dusk)))
    pen.globalAlpha=sun?0:1
    for(let i=0;i<W*(100-top)/240;i++){
      let x=left+r()*W,y=top+r()*(120-top)
      box(x,y,1,1,r()<.5?'#ffe6bd':'#afaeda')
      if(i%17===0){box(x-1,y,3,1,'#fff5d5');box(x,y-1,1,3,'#fff5d5');glow(x,y,6,'#ffdae78a')}
    }
    pen.globalAlpha=1
    let moon=-min(175,W*.35), my=sky==='dawn'?89:sky==='day'?56:min(57,top+68)
    glow(moon,my,47,sun?'#ffed9dab':'#ffd5c442')
    for(let i=-15;i<=15;i++)for(let j=-15;j<=15;j++)
      if(i*i+j*j<213&&(sun||(i-6)**2+(j+5)**2>173))box(moon+i,my+j,1,1,'#fff0c9')
    for(let i=0;i<38;i++){
      let x=r()*W+left,y=83+r()*64
      box(x,y,12+r()*55,1+r()*2,'#ffd2cc45');box(x+12,y-2,10+r()*12,2,'#ffd2cc45')
    }
    for(let x=left-30;x<W/2+100;x+=65)mountain(x,106+r()*28,83,0)
    for(let x=left-30;x<W/2+110;x+=107)mountain(x,103+r()*38,106,1)
    for(let i=0;i<W;i++)box(i+left,179+sin(i*.032)*9+r()*5,1,88,'#626c9b')
    for(let j=0;j<2;j++)for(let i=left-8;i<W/2+15;i+=3+r()*6)pine(i,202+j*20+6*sin(i*.04),16+r()*38,1-j)
    box(left,211,W,H,'#a9bcdf')
    for(let i=left-10;i<W/2+35;i+=34+r()*38)cottage(i,219+r()*8,r)
    for(let i=left;i<W/2;i++)box(i,229+sin(i*.053)*3,1,50,'#d3daf5')
    for(let s of [-1,1]){
      for(let i=188;i<W/2+48;i+=25+r()*20)pine(i*s,251+r()*9,68+r()*69,2)
      pine(s*154,253,83,1);pine(s*132,259,51,0)
    }
    for(let i=left;i<W/2;i++){
      let a=R(253+4*sin(i*.041))
      box(i,a,1,H,'#a8b4d9');box(i,a,1,7,'#e5e8fc');box(i,a,1,2,'#fff5fc')
    }
    for(let i=0;i<W*.4;i++)box(left+r()*W,261+r()*(45-top),2+r()*8,1,'#8c9ac9')
    for(let s of [-1,1]){
      for(let i=118;i<W/2+7;i+=17){box(s*i-2,248,4,16,ink);box(s*i-3,247,6,3,snowWhite)}
      box(s>0?117:left,253,W/2-117,3,'#46344a')
      box(s>0?117:left,252,W/2-117,1,snowWhite)
      for(let i=172;i<W/2+70;i+=51)pine(s*i,303+r()*30,67+r()*55,2)
    }
    box(-117,259,221,4,'#7784b3')
    for(let j=0;j<2;j++){
      let x=j?143:-126
      box(x-1,218,3,45,ink);box(x-3,258,7,5,ink)
      box(x-5,208,11,15,ink);box(x-3,210,7,10,gold);box(x,210,1,10,'#ae6657')
      box(x-7,207,15,3,ink);box(x-6,205,13,3,snowWhite);box(x-3,203,7,3,snowWhite)
      glow(x,215,24,'#ffac4da3')
    }
    if(sky==='night')box(left,top,W,H,'#13134166')
    box(left,258,W,H/2,grad(258,56-top,'#21254600','#171a3dcf'))
  })
}
let snowing=true
function outside(){
  pen.drawImage(still,-W/2,(300-H)/2)
  for(let i=0;i<11;i++){
    let v=(T*6+i*3)%33
    pen.globalAlpha=(1-v/33)*.6
    box(-72+v*.6+sin(i+T)*2,39-v,5+v*.26,5,'#f4dbfb')
  }
  pen.globalAlpha=1
}
function flakes(){
  if(!snowing)return
  let r=random(5)
  for(let i=0;i<W*H/365;i++){
    const speed=6+r()*16,x=(r()*W+T*speed*.26)%W-W/2+4*sin(T+i),y=(r()*H+T*speed)%H+(300-H)/2
    if(abs(x)<110&&y>43&&y<256&&i%10)continue
    box(x,y,i%12?1:2,i%12?1:2,i%3?'#ffffffa3':'#ffffffff')
  }
}
