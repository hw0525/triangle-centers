(function(){
const S=30, OX=300, OY=250;
const COL={ink:'#1f2328',c1:'#2b6cb0',c2:'#c05621',c3:'#2f855a',c4:'#9b2c2c',c5:'#6b46c1',mut:'#9aa0a6'};
const X=x=>(OX+x*S).toFixed(2), Y=y=>(OY-y*S).toFixed(2);
const V=(x,y)=>({x,y});
const add=(p,q)=>V(p.x+q.x,p.y+q.y), sub=(p,q)=>V(p.x-q.x,p.y-q.y), mul=(p,k)=>V(p.x*k,p.y*k);
const len=p=>Math.hypot(p.x,p.y), dist=(p,q)=>len(sub(p,q)), dot=(p,q)=>p.x*q.x+p.y*q.y;
const norm=p=>{const l=len(p)||1;return V(p.x/l,p.y/l)};
const perp=p=>V(-p.y,p.x);
const mid=(p,q)=>mul(add(p,q),.5);
const f2=x=>(Math.abs(x)<5e-4?0:x).toFixed(2);
const deg=r=>r*180/Math.PI;

const PRESETS={
  acute:{A:V(-1,5),B:V(-5,-3),C:V(5,-3)},
  right:{A:V(-4,4),B:V(-4,-3),C:V(4,-3)},
  obtuse:{A:V(-3,3),B:V(-5,0),C:V(5,0)}
};
const MODES=[['circum','外心'],['in','內心'],['centroid','重心'],['ortho','垂心'],['ex','旁心'],['euler','歐拉線（補充）']];
const OPP={A:'BC',B:'CA',C:'AB'};       // 對邊
const SIDE={A:'a',B:'b',C:'c'};

let P=JSON.parse(JSON.stringify(PRESETS.acute));
let mode='circum', snap=true, drag=null;
const opt={split:true,six:false,exAll:true,nine:true,pb:true,bis:true,med:true};
// 切換按鈕：key 為 opt 的鍵，name 為線的名稱
const tbtn=(key,name)=>`<button type="button" class="tgl${opt[key]?' on':''}" data-t="${key}" aria-pressed="${opt[key]}">${opt[key]?'隱藏':'顯示'}${name}</button>`;

const svg=document.getElementById('svg'), layer=document.getElementById('layer');
const info=document.getElementById('info'), optsEl=document.getElementById('opts'), badge=document.getElementById('badge');

/* ---------- 繪圖小工具 ---------- */
const st=(c,w,d,extra)=>`style="stroke:${c};stroke-width:${w};fill:none;${d?`stroke-dasharray:${d};`:''}${extra||''}"`;
const ln=(p,q,c,w,d)=>`<line x1="${X(p.x)}" y1="${Y(p.y)}" x2="${X(q.x)}" y2="${Y(q.y)}" ${st(c,w,d,'stroke-linecap:round')}/>`;
const fline=(p,dir,c,w,d)=>{const u=norm(dir);return ln(add(p,mul(u,-80)),add(p,mul(u,80)),c,w,d)};
const circ=(c,r,col,w,d)=>`<circle cx="${X(c.x)}" cy="${Y(c.y)}" r="${(r*S).toFixed(2)}" ${st(col,w,d)}/>`;
const poly=(pts,fill,op)=>`<polygon points="${pts.map(p=>X(p.x)+','+Y(p.y)).join(' ')}" style="fill:${fill};fill-opacity:${op};stroke:none"/>`;
const txt=(p,s,col,size,weight)=>`<text x="${X(p.x)}" y="${Y(p.y)}" text-anchor="middle" dominant-baseline="central" style="font-size:${size||14}px;font-weight:${weight||600};fill:${col||COL.ink};paint-order:stroke;stroke:#fffdf8;stroke-width:4px;stroke-linejoin:round">${s}</text>`;
const pt=(p,col,label,off)=>`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5.5" style="fill:${col};stroke:#fff;stroke-width:2"/>`+(label?txt(add(p,off||V(.38,.38)),label,col,16,700):'');
const small=(p,col)=>`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.2" style="fill:${col};stroke:#fff;stroke-width:1.2"/>`;
function rmark(Pt,u,v,col,sz){sz=sz||.32;u=norm(u);v=norm(v);const a=add(Pt,mul(u,sz)),b=add(a,mul(v,sz)),c=add(Pt,mul(v,sz));
  return `<polyline points="${[a,b,c].map(q=>X(q.x)+','+Y(q.y)).join(' ')}" ${st(col||COL.mut,1.3)}/>`;}
function ticks(p,q,n,col){ // 在線段中點畫 n 條等長記號
  const m=mid(p,q),d=norm(sub(q,p)),nn=perp(d);let s='';
  for(let i=0;i<n;i++){const c=add(m,mul(d,(i-(n-1)/2)*.16));s+=ln(add(c,mul(nn,-.17)),add(c,mul(nn,.17)),col||COL.ink,1.6);}
  return s;}
function footOn(Pt,A,B){const d=sub(B,A);const t=dot(sub(Pt,A),d)/dot(d,d);return{p:add(A,mul(d,t)),t};}

/* ---------- 幾何計算 ---------- */
function geo(){
  const {A,B,C}=P;
  const a=dist(B,C),b=dist(C,A),c=dist(A,B);
  const cross=(B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y);
  const area=Math.abs(cross)/2, s=(a+b+c)/2;
  const g={A,B,C,a,b,c,area,s,deg:area<.05};
  if(g.deg) return g;
  const ac=(x,y,z)=>Math.acos(Math.max(-1,Math.min(1,(y*y+z*z-x*x)/(2*y*z))));
  g.ang={A:deg(ac(a,b,c)),B:deg(ac(b,c,a)),C:deg(ac(c,a,b))};
  // 分類：以向量內積判斷（格點時為精確整數）
  const dots={A:dot(sub(B,A),sub(C,A)),B:dot(sub(A,B),sub(C,B)),C:dot(sub(A,C),sub(B,C))};
  let maxV='A';for(const k of ['B','C'])if(g.ang[k]>g.ang[maxV])maxV=k;
  g.maxV=maxV;
  const tol=snap?1e-9:0.6;
  if(snap?Math.abs(dots[maxV])<tol:Math.abs(g.ang[maxV]-90)<tol) g.type='right';
  else g.type=g.ang[maxV]>90?'obtuse':'acute';
  const D=2*(A.x*(B.y-C.y)+B.x*(C.y-A.y)+C.x*(A.y-B.y));
  const A2=A.x*A.x+A.y*A.y,B2=B.x*B.x+B.y*B.y,C2=C.x*C.x+C.y*C.y;
  g.O=V((A2*(B.y-C.y)+B2*(C.y-A.y)+C2*(A.y-B.y))/D,(A2*(C.x-B.x)+B2*(A.x-C.x)+C2*(B.x-A.x))/D);
  g.R=dist(g.O,A);
  g.I=mul(add(add(mul(A,a),mul(B,b)),mul(C,c)),1/(a+b+c));g.r=area/s;
  g.G=mul(add(add(A,B),C),1/3);
  g.H=sub(add(add(A,B),C),mul(g.O,2));
  g.IA=mul(add(add(mul(A,-a),mul(B,b)),mul(C,c)),1/(-a+b+c));
  g.IB=mul(add(add(mul(A,a),mul(B,-b)),mul(C,c)),1/(a-b+c));
  g.IC=mul(add(add(mul(A,a),mul(B,b)),mul(C,-c)),1/(a+b-c));
  g.ra=area/(s-a);g.rb=area/(s-b);g.rc=area/(s-c);
  g.D=mid(B,C);g.E=mid(C,A);g.F=mid(A,B);
  return g;
}

/* ---------- 共用：三角形、頂點、角度 ---------- */
function triangleSVG(g){
  const {A,B,C}=P;let s=`<polygon points="${[A,B,C].map(p=>X(p.x)+','+Y(p.y)).join(' ')}" style="fill:#1f2328;fill-opacity:.03;stroke:${COL.ink};stroke-width:2.4;stroke-linejoin:round"/>`;
  return s;}
function verticesSVG(g){
  const cen=mul(add(add(P.A,P.B),P.C),1/3);let s='';
  for(const k of ['A','B','C']){
    const p=P[k];const out=norm(sub(p,cen));
    s+=txt(add(p,mul(out,.62)),k,COL.ink,18,700);
    if(g.ang){
      const o=['A','B','C'].filter(x=>x!==k);
      const bis=norm(add(norm(sub(P[o[0]],p)),norm(sub(P[o[1]],p))));
      const isR=g.type==='right'&&g.maxV===k;
      if(isR) s+=rmark(p,sub(P[o[0]],p),sub(P[o[1]],p),COL.ink,.4);
      s+=txt(add(p,mul(bis,isR?1.15:1.05)),(isR?'90':g.ang[k].toFixed(1))+'°',isR?'#8a5a00':COL.mut,12,600);
    }
    s+=`<circle data-v="${k}" cx="${X(p.x)}" cy="${Y(p.y)}" r="22" style="fill:transparent;cursor:grab"/>`;
    s+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="7.5" style="fill:#fff;stroke:${COL.ink};stroke-width:2.5;pointer-events:none"/>`;
  }
  return s;}

function caseTable(rows,active){
  return `<table class="cases">${rows.map(([k,l,d])=>`<tr class="${k===active?'on':''}"><th>${l}</th><td>${d}</td></tr>`).join('')}</table>`;}
const typeName={acute:'銳角三角形',right:'直角三角形',obtuse:'鈍角三角形'};
function rightInfo(g){ // 直角三角形：直角頂點、斜邊、兩股
  const v=g.maxV, others=['A','B','C'].filter(x=>x!==v);
  const hyp=g[SIDE[v]], legs=others.map(k=>g[SIDE[k]]);
  return {v,hypName:OPP[v],hyp,legNames:others.map(k=>OPP[k]),legs};}

/* ---------- 各模式 ---------- */
const MODE={};

MODE.circum={
  opts:()=>tbtn('pb','中垂線'),
  draw(g){
    let s='';const {A,B,C}=P;
    if(opt.pb) for(const [p,q] of [[B,C],[C,A],[A,B]]){
      const m=mid(p,q);s+=fline(m,perp(sub(q,p)),COL.c1,1.4,'7 5');
      s+=rmark(m,sub(q,p),perp(sub(q,p)),COL.c1);
      s+=ticks(p,mid(p,q),1,COL.c1)+ticks(mid(p,q),q,1,COL.c1);
    }
    s+=circ(g.O,g.R,COL.c1,2.2);
    if(g.type==='right'){const ri=rightInfo(g);const h=ri.hypName;s+=ln(P[h[0]],P[h[1]],'#e0a400',5,'');}
    for(const k of ['A','B','C']) s+=ln(g.O,P[k],COL.c1,1.2,'2 4');
    return s;},
  top(g){return pt(g.O,COL.c1,'O');},
  info(g){
    let h=`<h2>外心 O：三邊中垂線的交點</h2><p>中垂線上任一點到線段兩端等距，所以外心到三頂點等距，是<b>外接圓</b>的圓心。</p>`;
    h+=caseTable([['acute','銳角三角形','外心在三角形<b>內部</b>'],['right','直角三角形','外心恰在<b>斜邊中點</b>'],['obtuse','鈍角三角形','外心在三角形<b>外部</b>（鈍角對邊的另一側）']],g.type);
    h+=`<div class="nums"><div>OA = <b>${f2(dist(g.O,P.A))}</b></div><div>OB = <b>${f2(dist(g.O,P.B))}</b></div><div>OC = <b>${f2(dist(g.O,P.C))}</b></div><div>R = <b>${f2(g.R)}</b></div></div>`;
    if(g.type==='right'){const ri=rightInfo(g);
      h+=`<p class="hl">∠${ri.v} = 90°，斜邊 ${ri.hypName} = ${f2(ri.hyp)}，外心為斜邊中點，所以 <b>R = 斜邊 ÷ 2 = ${f2(ri.hyp/2)}</b></p>`;}
    else if(g.type==='obtuse'){h+=`<p class="hl">∠${g.maxV} ≈ ${g.ang[g.maxV].toFixed(1)}° 為鈍角，外心 O 落在對邊 ${OPP[g.maxV]} 的另一側。</p>`;}
    else h+=`<p class="hl">三個角都小於 90°，外心 O 位在三角形內部。</p>`;
    h+=`<h3>與正弦定理的關係</h3><div class="formula">a / sin A = b / sin B = c / sin C = 2R<br>a / sin A = ${f2(g.a)} / ${Math.sin(g.ang.A*Math.PI/180).toFixed(3)} = <b>${f2(g.a/Math.sin(g.ang.A*Math.PI/180))}</b>，2R = <b>${f2(2*g.R)}</b></div>`;
    h+=`<p class="tip">試試看：按「銳角」後把 A 慢慢往 BC 拉近，看 O 何時剛好落在 BC 上（此時 ∠A = 90°），再往下就跑到三角形外。</p>`;
    return h;}
};

MODE.in={
  opts:()=>anim?`<button type="button" class="tgl on" data-a="play">↺ 重播動畫</button><button type="button" class="tgl" data-a="stop">✕ 回到原圖</button>`:
    `<button type="button" class="tgl play" data-a="play">▶ 切割動畫</button>`+tbtn('bis','角平分線')+`<label><input type="checkbox" data-o="split" ${opt.split?'checked':''}>顯示面積分割（三個小三角形）</label>`,
  draw(g){
    let s='';const {A,B,C}=P;const I=g.I;
    const parts=[[B,C,COL.c1,'a'],[C,A,COL.c2,'b'],[A,B,COL.c3,'c']];
    if(opt.split) for(const [p,q,col] of parts) s+=poly([I,p,q],col,.13);
    // 角平分線（頂點到對邊）
    const feet={A:add(B,mul(sub(C,B),g.c/(g.b+g.c))),B:add(C,mul(sub(A,C),g.a/(g.a+g.c))),C:add(A,mul(sub(B,A),g.b/(g.a+g.b)))};
    if(opt.bis) for(const k of ['A','B','C']) s+=ln(P[k],feet[k],COL.c5,1.4,'7 5');
    s+=circ(I,g.r,COL.c4,2.2);
    for(const [p,q,col,nm] of parts){
      const f=footOn(I,p,q).p;s+=ln(I,f,col,2.2);
      s+=rmark(f,sub(q,p),sub(I,f),col,.28);
      if(opt.split) s+=txt(add(mid(I,f),mul(norm(sub(q,p)),.28)),'r',col,13,700);
    }
    return s;},
  top(g){return pt(g.I,COL.c4,'I',V(.35,.42));},
  info(g){
    const {a,b,c,s,area,r}=g;
    let h=`<h2>內心 I：三內角平分線的交點</h2><p>角平分線上的點到角的兩邊等距，所以內心到三邊等距，是<b>內切圓</b>的圓心，距離就是內切圓半徑 r。</p>`;
    h+=caseTable([['acute','銳角三角形','內心在三角形<b>內部</b>'],['right','直角三角形','內心在三角形<b>內部</b>，且 r =（兩股和 − 斜邊）÷ 2'],['obtuse','鈍角三角形','內心仍在三角形<b>內部</b>']],g.type);
    h+=`<p style="font-size:14px;color:#6b6f76">和外心、垂心不同：不論哪種三角形，內心<b>永遠在內部</b>。</p>`;
    h+=`<h3>內切圓半徑與面積公式</h3>
    <div class="formula">把三角形從 I 切成三個小三角形，高都是 r：<br>
    Δ = <span class="sw" style="background:${COL.c1}"></span>△IBC + <span class="sw" style="background:${COL.c2}"></span>△ICA + <span class="sw" style="background:${COL.c3}"></span>△IAB<br>
    &nbsp;&nbsp;= ½·a·r + ½·b·r + ½·c·r<br>
    <span class="big">Δ = ½ · r · (a + b + c) = r · s</span>（s 為半周長）<br>
    <span class="big">r = Δ ÷ s = 2Δ ÷ (a + b + c)</span></div>
    <p style="font-size:14px">按圖下方的「▶ 切割動畫」，看三塊如何轉正、排成等高，再推出公式。</p>`;
    h+=`<div class="nums"><div>a = BC = <b>${f2(a)}</b></div><div>b = CA = <b>${f2(b)}</b></div><div>c = AB = <b>${f2(c)}</b></div><div>s = <b>${f2(s)}</b></div><div>r = <b>${f2(r)}</b></div><div>Δ（座標算）= <b>${f2(area)}</b></div></div>`;
    h+=`<table class="ratio"><tr><th>小三角形</th><th>½·底·r</th></tr>
      <tr><td><span class="sw" style="background:${COL.c1}"></span>△IBC</td><td>½×${f2(a)}×${f2(r)} = ${f2(a*r/2)}</td></tr>
      <tr><td><span class="sw" style="background:${COL.c2}"></span>△ICA</td><td>½×${f2(b)}×${f2(r)} = ${f2(b*r/2)}</td></tr>
      <tr><td><span class="sw" style="background:${COL.c3}"></span>△IAB</td><td>½×${f2(c)}×${f2(r)} = ${f2(c*r/2)}</td></tr>
      <tr><th>合計 = r·s</th><th>${f2(r*s)} ✓</th></tr></table>`;
    if(g.type==='right'){const ri=rightInfo(g);const [l1,l2]=ri.legs;
      h+=`<p class="hl">直角三角形（∠${ri.v} = 90°）：兩股 ${ri.legNames[0]} = ${f2(l1)}、${ri.legNames[1]} = ${f2(l2)}，斜邊 ${ri.hypName} = ${f2(ri.hyp)}<br>
      • r =（兩股和 − 斜邊）÷ 2 =（${f2(l1)} + ${f2(l2)} − ${f2(ri.hyp)}）÷ 2 = <b>${f2((l1+l2-ri.hyp)/2)}</b><br>
      • 也可由 Δ = ½·兩股積 得 r = 兩股積 ÷ 周長 = ${f2(l1*l2)} ÷ ${f2(a+b+c)} = <b>${f2(l1*l2/(a+b+c))}</b></p>`;}
    h+=`<p class="tip">試試看：把三角形拉成很扁的鈍角三角形，面積變小、周長卻不太變，r 會跟著明顯變小——正好呼應 r = Δ ÷ s。</p>`;
    return h;}
};

MODE.centroid={
  opts:()=>tbtn('med','中線')+`<label><input type="checkbox" data-o="six" ${opt.six?'checked':''}>顯示六個等面積小三角形</label>`,
  draw(g){
    let s='';const {A,B,C}=P;const G=g.G,{D,E,F}=g;
    if(opt.six){const regs=[[A,F],[F,B],[B,D],[D,C],[C,E],[E,A]];
      regs.forEach(([p,q],i)=>{s+=poly([G,p,q],i%2?COL.c5:COL.c3,.14);s+=txt(mul(add(add(G,p),q),1/3),'Δ/6',i%2?COL.c5:COL.c3,11,600);});}
    s+=ticks(B,D,1)+ticks(D,C,1)+ticks(C,E,2)+ticks(E,A,2)+ticks(A,F,3)+ticks(F,B,3);
    if(opt.med) for(const [v,m] of [[A,D],[B,E],[C,F]]){
      s+=ln(v,G,COL.c2,3.6);s+=ln(G,m,COL.c1,3.6);
      if(!opt.six){const n=norm(perp(sub(m,v)));
        s+=txt(add(mid(v,G),mul(n,.32)),'2',COL.c2,13,700);s+=txt(add(mid(G,m),mul(n,.32)),'1',COL.c1,13,700);}
    }
    return s;},
  top(g){const {D,E,F}=g;return pt(D,COL.ink,'D',V(.0,-.45))+pt(E,COL.ink,'E',V(.42,.2))+pt(F,COL.ink,'F',V(-.42,.2))+pt(g.G,COL.c4,'G',V(.42,.38));},
  info(g){
    const {A,B,C}=P;const G=g.G;
    const row=(v,m,vn,mn)=>{const x=dist(v,G),y=dist(G,m);return `<tr><td>${vn}${mn}</td><td style="color:${COL.c2}">${vn}G = ${f2(x)}</td><td style="color:${COL.c1}">G${mn} = ${f2(y)}</td><td><b>${(x/y).toFixed(2)} : 1</b></td></tr>`;};
    let h=`<h2>重心 G：三條中線的交點</h2><p>中線是頂點連到對邊中點的線段（D、E、F 分別為 BC、CA、AB 中點）。不論銳角、直角、鈍角三角形，重心都在<b>內部</b>。</p>`;
    h+=`<div class="formula"><span class="big">頂點到重心 : 重心到中點 = 2 : 1</span><br>即 AG : GD = BG : GE = CG : GF = 2 : 1，重心在每條中線的 <b>⅔</b> 處（從頂點算起）。</div>`;
    h+=`<table class="ratio"><tr><th>中線</th><th>頂點→G</th><th>G→中點</th><th>比值</th></tr>${row(A,g.D,'A','D')}${row(B,g.E,'B','E')}${row(C,g.F,'C','F')}</table>`;
    h+=`<h3>座標驗證</h3><div class="formula">G = ((x<sub>A</sub>+x<sub>B</sub>+x<sub>C</sub>)/3 , (y<sub>A</sub>+y<sub>B</sub>+y<sub>C</sub>)/3)<br>= ((${f2(A.x)}+${f2(B.x)}+${f2(C.x)})/3 , (${f2(A.y)}+${f2(B.y)}+${f2(C.y)})/3) = <b>(${f2(G.x)}, ${f2(G.y)})</b></div>`;
    h+=`<p>為什麼是 2 : 1？連 EF，EF 為中位線，EF ∥ BC 且 EF = ½BC，所以 △GEF ∼ △GBC，相似比 1 : 2，得 GE : GB = 1 : 2。</p>`;
    h+=`<p class="tip">試試看：勾選「六個等面積小三角形」，三條中線把三角形切成 6 塊，每塊面積都是 Δ/6 = ${f2(g.area/6)}。</p>`;
    return h;}
};

MODE.ortho={
  draw(g){
    let s='';const H=g.H;
    for(const [k,p,q] of [['A',P.B,P.C],['B',P.C,P.A],['C',P.A,P.B]]){
      const v=P[k];const ft=footOn(v,p,q);const F=ft.p;
      if(ft.t<-1e-9) s+=ln(p,F,COL.mut,1.3,'5 5');
      if(ft.t>1+1e-9) s+=ln(q,F,COL.mut,1.3,'5 5');
      if(dist(v,F)>1e-6){
        s+=ln(v,F,COL.c3,2.2);
        const L=dist(v,F);const u=dot(sub(H,v),sub(F,v))/(L*L);
        if(u>1+1e-9) s+=ln(F,H,COL.c3,1.4,'6 5');
        if(u<-1e-9) s+=ln(v,H,COL.c3,1.4,'6 5');
        s+=rmark(F,ft.t>.5?sub(p,q):sub(q,p),sub(v,F),COL.c3);
        s+=small(F,COL.c3);
      }
    }
    return s;},
  top(g){return pt(g.H,COL.c3,'H',V(.4,.4));},
  info(g){
    let h=`<h2>垂心 H：三條高（所在直線）的交點</h2><p>高是從頂點向對邊（或其延長線）作的垂線。</p>`;
    h+=caseTable([['acute','銳角三角形','垂心在三角形<b>內部</b>'],['right','直角三角形','垂心就是<b>直角頂點</b>'],['obtuse','鈍角三角形','垂心在三角形<b>外部</b>（鈍角頂點的外側），需延長邊與高']],g.type);
    if(g.type==='right') h+=`<p class="hl">∠${g.maxV} = 90°，兩股本身就是兩條高，所以 H 與 ${g.maxV} 重合。</p>`;
    else if(g.type==='obtuse') h+=`<p class="hl">∠${g.maxV} ≈ ${g.ang[g.maxV].toFixed(1)}° 為鈍角：另兩頂點的垂足落在邊的延長線上（灰色虛線），三高的延長線交於外部。</p>`;
    h+=`<div class="nums"><div>H = <b>(${f2(g.H.x)}, ${f2(g.H.y)})</b></div></div>`;
    h+=`<p class="tip">外心與垂心的位置規律相同：銳角在內、直角在邊或頂點、鈍角在外。可切換兩個分頁對照。</p>`;
    return h;}
};

MODE.ex={
  opts:()=>`<label><input type="radio" name="exm" data-o="exAll" value="1" ${opt.exAll?'checked':''}>三個旁心</label><label><input type="radio" name="exm" data-o="exAll" value="0" ${!opt.exAll?'checked':''}>只看 I<sub>A</sub></label>`,
  draw(g){
    let s='';const {A,B,C}=P;
    for(const [p,q] of [[B,C],[C,A],[A,B]]) s+=fline(p,sub(q,p),'#cfc9ba',1.2);
    const list=[['A',g.IA,g.ra,B,C],['B',g.IB,g.rb,C,A],['C',g.IC,g.rc,A,B]].filter(x=>opt.exAll||x[0]==='A');
    if(opt.exAll){s+=ln(g.IA,g.IB,COL.c5,1.2,'6 5')+ln(g.IB,g.IC,COL.c5,1.2,'6 5')+ln(g.IC,g.IA,COL.c5,1.2,'6 5');}
    for(const [k,J,r,p,q] of list){
      s+=circ(J,r,COL.c4,1.8);
      s+=ln(P[k],J,COL.c5,1.2,'2 4');
      const f=footOn(J,p,q).p;s+=ln(J,f,COL.c4,1.6);s+=rmark(f,sub(q,p),sub(J,f),COL.c4,.28);
      if(!opt.exAll){
        // 另兩條外角平分線
        for(const w of ['B','C'].filter(x=>x!==k)) s+=ln(P[w],J,COL.c5,1.3,'6 5');
      }
    }
    return s;},
  top(g){let s='';const L=[['A',g.IA],['B',g.IB],['C',g.IC]].filter(x=>opt.exAll||x[0]==='A');
    for(const [k,J] of L) s+=pt(J,COL.c4,`I<tspan style="font-size:11px" dy="4">${k}</tspan>`);return s;},
  info(g){
    let h=`<h2>旁心：一內角平分線與另兩外角平分線的交點</h2><p>每個三角形有<b>三個旁心</b> I<sub>A</sub>、I<sub>B</sub>、I<sub>C</sub>，都在三角形<b>外部</b>。旁心到三邊（所在直線）等距，是<b>旁切圓</b>的圓心：旁切圓切一邊及另兩邊的延長線。</p>`;
    h+=`<div class="formula">與內切圓類似的面積公式：<br><span class="big">r<sub>A</sub> = Δ ÷ (s − a)</span>，r<sub>B</sub> = Δ ÷ (s − b)，r<sub>C</sub> = Δ ÷ (s − c)</div>`;
    h+=`<div class="nums"><div>Δ = <b>${f2(g.area)}</b></div><div>s = <b>${f2(g.s)}</b></div><div>r<sub>A</sub> = <b>${f2(g.ra)}</b></div><div>r<sub>B</sub> = <b>${f2(g.rb)}</b></div><div>r<sub>C</sub> = <b>${f2(g.rc)}</b></div><div>r = <b>${f2(g.r)}</b></div></div>`;
    h+=`<p>延伸性質：1/r = 1/r<sub>A</sub> + 1/r<sub>B</sub> + 1/r<sub>C</sub>　驗證：${(1/g.r).toFixed(3)} = ${(1/g.ra+1/g.rb+1/g.rc).toFixed(3)}</p>`;
    h+=`<p class="tip">紫色虛線三角形 I<sub>A</sub>I<sub>B</sub>I<sub>C</sub> 的三邊就是三條外角平分線；原三角形的內心 I 恰好是它的垂心。</p>`;
    return h;}
};

MODE.euler={
  opts:()=>`<label><input type="checkbox" data-o="nine" ${opt.nine?'checked':''}>九點圓</label>`,
  draw(g){
    let s='';const {O,G,H}=g;const N=mid(O,H);
    s+=circ(O,g.R,'#c9d6e8',1.4);
    if(dist(O,H)>1e-6) s+=fline(O,sub(H,O),COL.c4,1.6,'8 5');
    if(opt.nine){s+=circ(N,g.R/2,COL.c5,1.4,'4 4');
      const {A,B,C}=P;const pts=[g.D,g.E,g.F,footOn(A,B,C).p,footOn(B,C,A).p,footOn(C,A,B).p,mid(A,H),mid(B,H),mid(C,H)];
      for(const q of pts) s+=small(q,COL.c5);}
    return s;},
  top(g){const N=mid(g.O,g.H);return pt(g.O,COL.c1,'O',V(-.4,.4))+pt(g.G,COL.c2,'G',V(.4,.4))+pt(g.H,COL.c3,'H',V(.4,.4))+(opt.nine?pt(N,COL.c5,'N',V(.4,-.4)):'');},
  info(g){
    const OG=dist(g.O,g.G),GH=dist(g.G,g.H);
    let h=`<h2>歐拉線：外心、重心、垂心共線</h2><p>任何非正三角形中，<span style="color:${COL.c1}">O</span>、<span style="color:${COL.c2}">G</span>、<span style="color:${COL.c3}">H</span> 三點共線，且重心把 OH 分成</p>`;
    h+=`<div class="formula"><span class="big">HG : GO = 2 : 1</span>　（向量形式：OH = OA + OB + OC）</div>`;
    h+=`<div class="nums"><div>HG = <b>${f2(GH)}</b></div><div>GO = <b>${f2(OG)}</b></div><div>比值 = <b>${OG<1e-6?'—（三點重合）':(GH/OG).toFixed(2)+' : 1'}</b></div></div>`;
    if(OG<1e-6) h+=`<p class="hl">正三角形時外心、重心、垂心、內心全部重合。</p>`;
    h+=`<p>九點圓：三邊中點、三高垂足、頂點到垂心連線的中點，共 9 點共圓；圓心 N 是 OH 中點，半徑 R/2 = ${f2(g.R/2)}。</p>`;
    h+=`<p class="tip">這頁是延伸補充，可用來串聯外心、重心、垂心三個分頁。</p>`;
    return h;}
};

/* ---------- 內心：切割成三個等高三角形的動畫 ---------- */
let anim=null;                 // {t0}，播放中或停在最後畫面
const T_END=8;
const clamp01=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp01(x);return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;};
const lerpV=(p,q,t)=>add(p,mul(sub(q,p),t));
const crossV=(p,q)=>p.x*q.y-p.y*q.x;
function startAnim(){anim={t0:performance.now()};renderOpts();animTick();}
function stopAnim(){if(!anim)return;anim=null;renderOpts();render();}
function animTick(){if(!anim)return;render();
  if((performance.now()-anim.t0)/1000<T_END+.1) requestAnimationFrame(animTick);}

function animSVG(g,t){
  const {A,B,C}=P,I=g.I,r=g.r,per=g.a+g.b+g.c;
  const k=Math.min(1,17/per), y0=1;
  // 依題意順序 △IAB（底 c）、△IBC（底 a）、△ICA（底 b）
  let pcs=[{p:A,q:B,col:COL.c3,nm:'c',lab:'△IAB',len:g.c,pn:'A',qn:'B'},
           {p:B,q:C,col:COL.c1,nm:'a',lab:'△IBC',len:g.a,pn:'B',qn:'C'},
           {p:C,q:A,col:COL.c2,nm:'b',lab:'△ICA',len:g.b,pn:'C',qn:'A'}];
  // 讓 I 在底邊左側（轉正後在上方）；順時針時整組反轉，使相鄰兩塊共用頂點
  if(crossV(sub(B,A),sub(I,A))<0){pcs=pcs.map(o=>({...o,p:o.q,q:o.p,pn:o.qn,qn:o.pn})).reverse();}
  let x=-per*k/2;
  for(const o of pcs){
    o.x0=x;x+=o.len*k;
    const d=sub(o.q,o.p);o.a0=Math.atan2(d.y,d.x);
    o.off=mul(norm(sub(mid(o.p,o.q),I)),.75);
    const tl=dot(sub(I,o.p),d)/dot(d,d);
    o.Ifin=V(o.x0+tl*o.len*k,y0+r*k);
  }
  const ex=ease((t-1)/.8), e=ease((t-1.8)/1.8);
  const place=(o,X)=>{const base=lerpV(add(o.p,mul(o.off,ex)),V(o.x0,y0),e);
    const ang=-o.a0*e,sc=1+(k-1)*e,d=sub(X,o.p),c=Math.cos(ang),sn=Math.sin(ang);
    return add(base,V((d.x*c-d.y*sn)*sc,(d.x*sn+d.y*c)*sc));};
  let s='';
  // 原三角形與內切圓（逐漸淡出）
  const ghost=1-clamp01((t-1.8)/1.4);
  if(ghost>0){
    s+=`<g style="opacity:${ghost}">`+circ(I,r,COL.c4,1.6,'5 4')+
      `<polygon points="${[A,B,C].map(q=>X(q.x)+','+Y(q.y)).join(' ')}" style="fill:none;stroke:${COL.ink};stroke-width:2.2;stroke-linejoin:round"/>`;
    const cen=g.G;for(const n of ['A','B','C'])s+=txt(add(P[n],mul(norm(sub(P[n],cen)),.6)),n,COL.ink,17,700);
    s+='</g>';
  }
  // 三塊
  const fillOp=.32*clamp01(t/.8);
  for(const o of pcs){
    const p=place(o,o.p),q=place(o,o.q),i=place(o,I);
    s+=`<polygon points="${[i,p,q].map(z=>X(z.x)+','+Y(z.y)).join(' ')}" style="fill:${o.col};fill-opacity:${fillOp};stroke:${t<1.8?'none':o.col};stroke-width:2;stroke-linejoin:round"/>`;
    if(t>=1&&t<4.4) s+=`<g style="opacity:${1-clamp01((t-3.6)/.6)}">`+txt(mul(add(add(i,p),q),1/3),o.lab,o.col,13,700)+'</g>';
    s+=small(i,COL.c4);
    if(t>=1.8){
      s+=txt(add(i,mul(norm(sub(i,lerpV(p,q,.5))),.38)),'I',COL.c4,13,700);}
  }
  // 第一階段：由 I 畫出到三頂點的切割線
  if(t<1.8){const f=ease(t/1);
    for(const n of ['A','B','C']) s+=ln(I,lerpV(I,P[n],f),COL.c4,2.4);
    s+=pt(I,COL.c4,'I',V(.35,.42));}
  // 最後：等高示意
  const h=clamp01((t-3.6)/.9);
  if(h>0){
    const L=-per*k/2,Rx=per*k/2,yh=y0+r*k;
    s+=`<g style="opacity:${h}">`;
    s+=ln(V(L-.4,yh),V(Rx+.4,yh),COL.c4,1.5,'7 5');
    s+=txt(V(Rx-.2,yh+.42),'高都等於 r',COL.c4,13,700);
    for(const o of pcs){
      const ft=V(o.Ifin.x,y0);
      s+=ln(o.Ifin,ft,o.col,2,'4 3')+rmark(ft,V(1,0),V(0,1),o.col,.22);
      s+=txt(add(mid(o.Ifin,ft),V(.28,0)),'r',o.col,13,700);
      s+=txt(V(o.x0+o.len*k/2,y0-.45),o.nm,o.col,17,700);
      s+=txt(V(o.x0+o.len*k/2,y0-.92),o.lab,o.col,11,700);
    }
    for(const o of pcs) s+=txt(V(o.x0,y0-.42),o.pn,COL.mut,12,600);
    s+=txt(V(Rx,y0-.42),pcs[2].qn,COL.mut,12,600);
    s+=ln(V(L,y0-1.3),V(Rx,y0-1.3),COL.ink,1.2)+ln(V(L,y0-1.15),V(L,y0-1.45),COL.ink,1.2)+ln(V(Rx,y0-1.15),V(Rx,y0-1.45),COL.ink,1.2);
    s+=txt(V(0,y0-1.75),`底邊合計 c + a + b = 周長 ${f2(per)}`,COL.ink,13,600);
    if(k<1) s+=txt(V(L+1.2,yh+.42),'（等比例縮小）',COL.mut,11,500);
    s+='</g>';
  }
  // 公式逐行出現
  const lines=[[4.8,'Δ = ½·c·r + ½·a·r + ½·b·r',COL.ink,18],
               [5.8,'= ½·r·(a + b + c) = r·s',COL.c4,19],
               [6.8,`= ½ × ${f2(r)} × ${f2(per)} = ${f2(r*per/2)}　（Δ = ${f2(g.area)} ✓）`,COL.ink,15]];
  lines.forEach(([t0,str,col,sz],j)=>{const o=clamp01((t-t0)/.5);if(o>0)
    s+=`<g style="opacity:${o}">`+txt(V(0,-3.1-j*1.05),str,col,sz,700)+'</g>';});
  // 說明字幕
  const cap=t<1.8?'① 連接 IA、IB、IC，切成 △IAB、△IBC、△ICA'
          :t<3.6?'② 把三塊轉正，底邊 c、a、b 排在同一條直線上'
          :t<4.8?'③ I 到三邊等距，所以三塊的高都是內切圓半徑 r'
          :'④ 三塊等高：底相加 = 周長，面積 = ½ × r × 周長';
  s+=txt(V(0,7.6),cap,COL.ink,14,700);
  return s;
}

/* ---------- 主繪製 ---------- */
function drawGrid(){
  let s='';
  for(let x=-10;x<=10;x++) s+=`<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="480" style="stroke:${x===0?'#e2dccd':'#f0ece2'};stroke-width:1"/>`;
  for(let y=-8;y<=9;y++) s+=`<line x1="0" y1="${Y(y)}" x2="600" y2="${Y(y)}" style="stroke:${y===0?'#e2dccd':'#f0ece2'};stroke-width:1"/>`;
  document.getElementById('grid').innerHTML=s;}

function render(){
  const g=geo();const M=MODE[mode];
  if(g.deg){
    anim=null;
    layer.innerHTML=triangleSVG(g)+verticesSVG(g);
    badge.className='badge';badge.textContent='三點共線';
    info.innerHTML=`<h2>${MODES.find(m=>m[0]===mode)[1]}</h2><p class="warn">三點幾乎共線，無法構成三角形，請拖開頂點。</p>`;return;}
  badge.className='badge '+g.type;
  badge.textContent=typeName[g.type]+(g.type!=='acute'?`（∠${g.maxV} ${g.type==='right'?'= 90':'≈ '+g.ang[g.maxV].toFixed(1)}°）`:'');
  if(anim&&mode==='in'){layer.innerHTML=animSVG(g,(performance.now()-anim.t0)/1000);return;}
  layer.innerHTML=M.draw(g)+triangleSVG(g)+verticesSVG(g)+M.top(g);
  // 讓頂點的觸控圈永遠在最上層
  layer.querySelectorAll('[data-v]').forEach(n=>layer.appendChild(n));
  info.innerHTML=M.info(g);
}
function renderOpts(){optsEl.innerHTML=MODE[mode].opts?MODE[mode].opts():'';}
function renderTabs(){
  document.getElementById('tabs').innerHTML=MODES.map(([k,l])=>`<button data-m="${k}" class="${k===mode?'on':''}">${l}</button>`).join('');}

/* ---------- 互動 ---------- */
document.getElementById('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;anim=null;mode=b.dataset.m;renderTabs();renderOpts();render();});
document.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{P=JSON.parse(JSON.stringify(PRESETS[b.dataset.p]));if(anim)startAnim();else render();}));
document.getElementById('snap').addEventListener('change',e=>{snap=e.target.checked;
  if(snap)for(const k of ['A','B','C'])P[k]=V(Math.round(P[k].x),Math.round(P[k].y));render();});
optsEl.addEventListener('click',e=>{const a=e.target.closest('[data-a]');
  if(a){a.dataset.a==='play'?startAnim():stopAnim();return;}
  const b=e.target.closest('[data-t]');if(!b)return;
  opt[b.dataset.t]=!opt[b.dataset.t];renderOpts();render();});
optsEl.addEventListener('change',e=>{const o=e.target.dataset.o;if(!o)return;
  opt[o]=e.target.type==='radio'?e.target.value==='1':e.target.checked;render();});

function toWorld(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
  const q=p.matrixTransform(svg.getScreenCTM().inverse());return V((q.x-OX)/S,(OY-q.y)/S);}
svg.addEventListener('pointerdown',e=>{const t=e.target.closest('[data-v]');if(!t)return;
  drag=t.dataset.v;try{svg.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();});
svg.addEventListener('pointermove',e=>{if(!drag)return;e.preventDefault();
  let w=toWorld(e);if(snap)w=V(Math.round(w.x),Math.round(w.y));
  w.x=Math.max(-9.5,Math.min(9.5,w.x));w.y=Math.max(-7.3,Math.min(8,w.y));
  for(const k of ['A','B','C'])if(k!==drag&&dist(P[k],w)<.3)return;
  if(dist(P[drag],w)<1e-9)return;
  P[drag]=w;render();});
const end=()=>{drag=null;};
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);

drawGrid();renderTabs();renderOpts();render();
})();
