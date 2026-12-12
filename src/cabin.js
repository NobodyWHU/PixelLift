const wood='#8e5044',beam='#513040',plank='#d68a5d'
const floorY=f=>249-(f-1)*62
function frame(x,y,w,h,c,border=ink){
  box(x,y,w,h,border);box(x+1,y+1,w-2,h-2,c)
}
function bulbs(x,y,n,dx){
  const colors=['#ff746b','#ffdd79','#5ae0bf','#ff9955']
  for(let i=0;i<=n;i++){
    let a=x+i*dx,b=y+R(4*abs(sin(i*Math.PI/6)))
    if(i)line(a-dx,y+R(4*abs(sin((i-1)*Math.PI/6))),a,b,ink)
    box(a,b,1,3,ink);box(a-1,b+2,3,3,colors[i%4]);box(a,b+2,1,2,cream)
    glow(a,b+3,7+sin(i+T*2)*2,colors[i%4]+'80')
  }
}
function windowPane(x,y,w,h){
  frame(x-2,y-2,w+4,h+4,wood);frame(x,y,w,h,sky==='day'?'#88beed':sky==='dawn'?'#ffa694':grad(y,h,'#232148','#505594','#b298c5'))
  if(snowing)for(let i=0;i<16;i++)box(x+2+(i*19)%(w-3),y+2+(i*23+T*3)%(h-3),1,1,'#e1dbff')
  for(let i=2;i<w-2;i+=6)pine(x+i,y+h-1,5+3*cos(i),0)
  box(x+R(w/2)-1,y,2,h,beam);box(x,y+R(h*.43),w,2,beam)
  box(x-4,y+h,w+8,3,beam);box(x-3,y+h,w+6,1,plank)
}
function pendant(x,y){
  box(x,y,1,10,ink)
  for(let i=0;i<5;i++)box(x-2-i,y+9+i,5+2*i,1,'#a5443c')
  box(x-7,y+14,15,2,ink);box(x-5,y+15,11,2,gold);box(x-2,y+16,5,3,cream)
  glow(x,y+18,29,'#ffb13db0')
}
function tree(x,y){
  frame(x-6,y-9,13,9,wood);pine(x,y-2,43,3)
  for(let i=0;i<15;i++){
    let a=x+sin(i*4)*(.5*i+1),b=y-36+i*1.9
    box(a,b,2,2,['#fff5a4','#f5533e','#ffa368'][i%3]);glow(a,b,4,'#ffad4666')
  }
  box(x-1,y-48,3,9,gold);box(x-4,y-45,9,3,gold);box(x-1,y-45,3,3,cream)
  glow(x,y-44,12,'#ffb952a1')
  for(let i=0;i<3;i++){
    let l=x-13+i*10,h=[7,5,9][i]
    frame(l,y-h,10,h,['#d54546','#38998b','#da544e'][i])
    box(l+4,y-h,2,h,gold);box(l+1,y-h+2,8,1,gold);box(l+3,y-h-2,4,2,gold)
  }
}
function fireplace(x,y){
  frame(x,y-51,34,51,'#a35244')
  for(let i=0;i<10;i++){
    box(x+1,y-5-i*5,32,1,'#6d3c41')
    for(let j=0;j<3;j++)box(x+5+j*10+i%2*4,y-5-i*5,1,5,'#6d3c41')
  }
  frame(x-3,y-32,40,6,plank);frame(x+4,y-21,26,21,beam);box(x+6,y-19,22,19,ink)
  for(let i=0;i<11;i++){
    let h=R(6+5*sin(i*3+T*6)+6*sin(i*.3))
    box(x+6+i*2,y-h,2,h,'#eb4532');box(x+6+i*2,y-h*.62,2,h*.62,'#ff972c');box(x+6+i*2,y-h*.34,2,h*.34,'#fff285')
  }
  glow(x+17,y-8,29+sin(T*6)*2,'#ff7819c2')
  box(x+5,y-3,24,3,beam)
  for(let i of [2,25]){
    box(x+i,y-25,5,8,'#e23e40');box(x+i-1,y-26,7,3,cream);box(x+i-2,y-19,7,4,'#db3c47')
  }
  television(x+1,y-53)
}
function study(y){
  for(let j=0;j<3;j++){
    frame(-99,y-43+j*14,29,15,beam)
    for(let i=0;i<6;i++){
      let h=7+(i*11+j*7)%6
      box(-96+i*4,y-30+j*14-h,3,h,['#518e85','#efaa59','#b44250','#b87661','#8a788f'][(i+j)%5])
      box(-96+i*4,y-29+j*14-h,3,1,cream)
    }
  }
  windowPane(-58,y-47,42,25);pendant(15,y-54)
  frame(-62,y-17,64,5,plank)
  for(let x of [-59,-5])frame(x,y-13,5,13,wood)
  box(-36,y-23,4,6,ink);frame(-49,y-37,30,18,ink)
  box(-47,y-35,26,13,grad(y-35,13,'#374384','#5ab4ba'))
  for(let i=0;i<6;i++)box(-44+i%2*2,y-33+i*1.8,5+i%3*4,1,i%2?'#84ece0':'#ffc78c')
  glow(-34,y-29,18,'#52d2ff3a')
  if(active==="web")browserScreen(-47,y-35)
  if(active!=="tea")cup(-12,y-23,T)
  frame(15,y-13,16,13,'#bb674c')
  for(let i=0;i<5;i++){
    line(23,y-13,12+i*5,y-24-6*sin(i*.8),'#277063',2)
    box(10+i*5,y-26-6*sin(i*.8),5,6,i%2?'#75b36b':'#49865b')
  }
}
function bedroom(y){
  windowPane(-31,y-48,45,28)
  if(active!=='sleep')pendant(-44,y-54)
  else {box(-44,y-54,1,12,ink);box(-49,y-43,11,5,beam)}
  frame(-99,y-28,6,28,wood);frame(-97,y-17,58,14,wood)
  box(-96,y-17,54,9,cream);frame(-94,y-23,18,8,'#fff1cc',wood)
  frame(-77,y-20,38,16,'#b53949')
  for(let i=0;i<4;i++)box(-73+9*i,y-19,3,14,'#df5950')
  box(-76,y-15,36,2,'#f89169');box(-77,y-20,6,16,cream)
  frame(-88,y-48,19,16,plank);box(-85,y-45,13,10,'#364068')
  box(-77,y-43,3,3,gold);pine(-82,y-35,9,3)
  frame(17,y-16,17,16,wood);box(23,y-11,4,2,gold)
  box(24,y-25,2,10,ink);box(19,y-29,12,7,active==='sleep'?wood:gold);box(18,y-23,14,2,active==='sleep'?beam:cream)
  if(active!=='sleep')glow(25,y-23,19,'#ffaf3696')
}
function roomArt(f){
  const y=floorY(f)
  box(-105,y-56,148,56,[null,'#cd7850','#8e6157','#b96248'][f])
  for(let i=0;i<17;i++){
    let x=-104+i*9
    box(x,y-56,1,56,'#39172f33');box(x+1,y-56,1,56,'#ffc5703d')
    box(x+4,y-51+i*17%42,1,4,'#773d3e66')
  }
  box(-105,y-56,147,8,grad(y-56,8,'#3a182d9c','#3a182d00'))
  box(-105,y-6,147,7,beam);box(-105,y-5,147,6,plank)
  if(f===1){
    tree(-86,y);windowPane(-58,y-47,34,24)
    frame(-63,y-20,46,19,'#186067');frame(-61,y-18,41,11,'#478579')
    frame(-61,y-11,41,8,'#63a78b');frame(-65,y-13,7,13,'#286461');frame(-23,y-13,7,13,'#286461')
    box(-54,y-17,9,8,'#ffb858');box(-53,y-15,7,2,cream)
    fireplace(0,y)
  }else if(f===2)study(y)
  else bedroom(y)
  if(active==='sleep')box(-104,y-55,144,55,f===3?'#241d53b0':'#15144082')
  if(f===1&&active==='tv')box(-104,y-55,104,55,'#241d534a')
  box(-105,y,148,7,ink);box(-105,y,148,2,'#f9b574');box(-105,y+2,148,3,wood)
  for(let i=0;i<8;i++)box(-99+i*19,y+2,1,3,beam)
}
function cabin(){
  box(-111,61,203,199,ink)
  box(47,65,39,187,'#35304a')
  for(let x of [50,80]){
    box(x,65,3,186,'#73647a');box(x,65,1,186,'#b69d99')
  }
  for(let f=1;f<=3;f++){
    const y=floorY(f)
    roomArt(f)
    frame(55,y-39,23,33,'#24243e');box(66,y-38,1,31,'#524860')
    box(47,y,40,4,ink);box(47,y,40,1,'#a57664')
    box(46,y-23,3,5,gold)
  }
  for(let x of [-111,40,85]){
    frame(x,64,7,191,wood);box(x+1,65,2,188,plank)
    for(let j=0;j<=3;j++)frame(x-1,63+j*62,9,6,beam)
  }
  frame(-78,36,15,26,'#9b4945');frame(-80,35,19,6,'#663849');box(-81,33,21,4,snowWhite)
  for(let i=-108;i<=108;i++){
    let y=R(38+abs(i)*.20)
    box(i-10,y,1,67-y,ink);box(i-10,y+2,1,62-y,'#724052')
    for(let j=y+6;j<61;j+=5)box(i-10,j,1,2,'#9e5360')
    box(i-10,y-4,1,7+R(1.2*cos(i*.28)),'#bac7e3');box(i-10,y-5,1,6,snowWhite)
    if(i%13===0)box(i-10,y+1,2,3+(i*i)%7,'#d7e3fa')
  }
  frame(-119,61,219,7,beam);box(-118,61,217,2,plank)
  bulbs(-110,65,18,11)
  box(-115,255,211,5,beam);box(-115,255,211,2,wood)
  for(let j=0;j<7;j++){
    box(-118+j*35,257,18,3,snowWhite);box(-121+j*35,259,25,2,'#e5e8fc')
  }
}
function car(y){
  const x=49
  frame(x,y-49,36,51,'#387283','#19223a');box(x+2,y-46,32,45,grad(y-46,46,'#ffc975','#c47c65','#78455c'))
  box(x+6,y-45,24,2,cream);glow(67,y-41,16,'#ffdd72b3')
  for(let i of [51,80])box(i,y-45,3,44,beam)
  box(x+1,y-2,34,3,gold)
}
function glass(y,closed){
  for(let s of [-1,1]){
    let w=R(closed*16),a=s<0?51:83-w
    if(w>1){
      box(a,y-45,w,43,'#88bacc40')
      box(a,y-45,1,43,beam);box(a+w-1,y-45,1,43,beam)
      box(a+1,y-44,1,41,'#d7faff99')
      if(w>9)line(a+3,y-32,a+8,y-37,'#ffffff77')
    }
  }
}
