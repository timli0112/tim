const dirs=['↖','↗','↘','↙'],abc='ABCDEFGHI',cells=Array.from({length:81},(_,i)=>abc[i%9]+(1+Math.floor(i/9))),xy=c=>[abc.indexOf(c[0]),+c[1]-1],at=(x,y)=>abc[x]&&y>=0&&y<9?abc[x]+(y+1):'',near=c=>{let [x,y]=xy(c);return [at(x-1,y),at(x,y-1),at(x+1,y),at(x,y+1)]},zone=c=>/^[EFG][345]$/.test(c),dist=(a,b)=>xy(a).reduce((v,x,i)=>v+Math.abs(x-xy(b)[i]),0)
function scan(P,W,H,K=4,manual=null,library=[]){
let S=H/1080,ox=W/2,oy=166*S;
function pixel(x,y){return K*(Math.round(y)*W+Math.round(x))}
function error(a,x,y,n,step=1){
let v=0,k=0;
for(let j=-n;j<=n;j+=step)for(let i=-n;i<=n;i+=step){
let p=pixel(x+i*4*S,y+j*4*S),t=((j+n)*(2*n+1)+i+n)*3
for(let b=0;b<3;b++)v+=Math.abs((P[p+b]||0)-a[t+b]);k+=3}
return v/k}
function find(list,x,y,n=7,r=2){
let top={e:999}
for(let [name,a] of list)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
let e=error(a,x+i,y+j,n)
if(e<top.e)top={name,e,x:x+i,y:y+j}}
return top}
function pos(c){let [x,y]=xy(c);return [ox+52*S*(x-y),oy+44.3*S*(x+y)]}
let quality=0
if(manual){[ox,oy,S]=manual}
else{
let best={e:999},pool=[]
for(let s of [S,...(H<1000?[1]:[])]){S=s
for(let y=30;y<Math.min(H*.46,380*S);y+=2)for(let x=Math.floor(W*.43);x<W-30;x+=2){
let p=pixel(x,y);if(P[p]<37||Math.abs(P[p]-P[p+2])>32)continue
let e=error(M.q[0][1],x,y,7,2)
if(e<54)pool.push({x,y,e,s})}}
for(let t of pool.sort((a,b)=>a.e-b.e).slice(0,25)){S=t.s;let u=find(M.q,t.x,t.y,7,2);if(u.e<best.e)best={...u,s:S}};S=best.s||S
let q=find(M.q,best.x,best.y,7,4)
if(q.e>26)throw Error('未找到女王图标，请用完整截图或手动校准。')
ox=q.x-260*S;oy=q.y-132*S
quality=q.e}
function iSRed(x,y){let p=pixel(x,y);return P[p]>76&&P[p+1]<34} function mask(x,y){
let m=0;for(let j=0;j<4;j++){
let v=0;for(let t=7;t<=15;t++){let a=j==0||j==3?-1:1,b=j<2?-1:1
let p=pixel(x+a*t*S,y+b*t*.85*S);if(P[p+1]>49)v=Math.max(v,P[p]||0)}
if(v<70)m|=1<<j}return m}
let board={},cards=[],greens=[],info={},raw={}
function learn(c,x,y,n){let a=[];for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){let p=pixel(x+i*4*S,y+j*4*S);a.push(P[p],P[p+1],P[p+2])}raw[c]=a}
for(let c of cells){
let [x,y]=pos(c);if(y<25*S||y>H-25*S||x<25*S||x>W-25*S){board[c]={name:'待确认'};continue}
learn(c,x,y,7)
let sum=0,hi=0,g=0
for(let i=-30;i<=30;i+=2)for(let j=-32;j<=32;j+=2){let p=pixel(x+i*S,y+j*S),a=P[p],b=P[p+1];if(Math.abs(i)+Math.abs(j)<22){sum+=a;if(a>66)hi++}if(b>a+13&&b>P[p+2]+24&&b>55)g++}
// Require a green diamond perimeter. A neighbour glow also colours the centre.
if(g>4){
 let ring=0
 for(let dx=-51;dx<=51;dx+=2)for(let dy=-43;dy<=43;dy+=2){
  let r=Math.abs(dx)+Math.abs(dy)*1.18
  if(r<42||r>52)continue
  let p=pixel(x+dx*S,y+dy*S)
  if(P[p+1]>P[p]+14&&P[p+1]>P[p+2]+20&&P[p+1]>68)ring++
 }
 if(ring>34){greens.push(c);continue}
}
if(sum/221<26&&hi<6)continue
let f=find([...library.filter(k=>k[1].length==675),...M.board],x,y)
info[c]=[f.name,Math.round(f.e)]
let name=f.e<21&&f.name!='空'?f.name:'待确认'
if(hi<12&&sum/221>28&&sum/221<54)name='路径'
if((iSRed(x,y)||f.e>14)&&name!='路径')name='待确认';board[c]={name,m:name=='路径'?mask(x,y):15}
}
let ex=ox-260*S,ey=oy+576*S
let entry=find(M.entry,ex,ey,7,4)
if(!manual&&entry.e>32)throw Error('入口定位不可靠，请手动校准或使用完整原图。')
let cx=ox-677*S,cy=oy+87*S
// The game vertically centers the remaining cards after each placement.
let handCount=0,handOffset=0
if(cx>48*S){
 let rows=[]
 for(let j=0;j<=10;j++){
  let y=cy+j*54*S,edges=0
  for(let dx of [-1,1])for(let dy of [-1,1])for(let t=8;t<46;t+=3){
   let hit=false
   for(let off=-5;off<=5;off++){
    let p=pixel(cx+dx*t*S,y+dy*(47-t*.83+off)*S)
    if(P[p]>82&&P[p]>P[p+2]*1.4&&P[p+1]>55){hit=true;break}
   }
   if(hit)edges++
  }
  rows.push(edges)
 }
 let best=0
 for(let n=1;n<=6;n++){
  let points=0
  for(let j=0;j<n;j++)points+=rows[6-n+j*2]-24
  if(points>best){best=points;handCount=n}
 }
 handOffset=(6-handCount)*54;cy+=handOffset*S
}
for(let j=0;j<handCount;j++){
let y=cy+j*108*S
if(y>H-30*S)break
let f=find([...library.filter(k=>k[1].length==1083),...M.cards],cx,y,9,4)
info['#'+j]=[f.name,Math.round(f.e)]
let name=f.e<6.5||f.name=='路径'&&f.e<14?f.name:'待确认'
learn('#'+j,cx,y,9)
let m=mask(f.x,f.y)
cards.push({name,m:name=='路径'?m:15})}
let selected=-1
if(greens.length){
 let glow=cards.map((o,i)=>{
  let count=0
  for(let dx=-65;dx<=65;dx++)for(let dy=-53;dy<=53;dy++){
   if(Math.abs(dx)+1.2*Math.abs(dy)<46)continue
   let p=pixel(cx+dx*S,cy+(108*i+dy)*S)
   if(P[p]>218&&P[p+1]>168&&P[p+2]<150)count++
  }
  return count
 })
 if(glow.filter(n=>n>240).length==1)selected=glow.findIndex(n=>n>240)
}
let seals=[]
for(let col=0;col<2;col++){
let x=ox+(899-108*col)*S
if(x>W-27*S)continue
for(let offset=315;offset<=800;offset+=3){
 let y=oy+offset*S
 if(y>=H-27*S)break
 let p=pixel(x,y)
 if(P[p]<30&&P[p+1]<30&&P[p+2]<30)continue
 let f=find(M.seals.concat(M.lock),x,y,7,2)
 if(f.e<12&&seals.length<6){seals.push(f.name);offset+=86}
}}
let lock=seals.filter(n=>n=='锁').length
return {selected,handOffset,board,cards,greens,info,raw,lock,seals,base:[ox,oy,S],quality}}
