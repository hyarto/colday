import { mkdirSync } from 'node:fs';
mkdirSync('.preview',{recursive:true});
// 视觉审计截图:灌种子数据后对 `next start -p 3111` 截图,输出到 .preview/
// 依赖不进项目:npm i --no-save playwright && npx playwright install --with-deps chromium
import { chromium } from 'playwright';
const pad=n=>String(n).padStart(2,'0'), fmt=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return fmt(d)};
function seed(mode){
  let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const t=Date.now()-100000;
  const acts=[['a1','跑步','#ff7a70','run',.55],['a2','阅读','#55b8ff','book',.8],['a3','喝水','#4ed8a8','drop',.9],['a4','冥想','#a78bfa','moon',.35],['a5','撸猫','#ff9f43','cat',.6]];
  const db={v:1,activities:{},logs:{},expenses:{},days:{},checkins:{}};
  const n = mode==='new'?4:mode==='year'?400:100;
  acts.forEach((a,i)=>db.activities[a[0]]={id:a[0],name:a[1],color:a[2],icon:{t:'doodle',v:a[3]},schedule:{kind:'free'},order:i,createdAt:day(-n),updatedAt:t});
  const cats=['food','drink','move','shop','fun','home'];
  for(let i=-n;i<=0;i++){const d=day(i);
    for(const a of acts) if(rnd()<a[4]) db.logs[`${d}|${a[0]}`]={id:`${d}|${a[0]}`,date:d,activityId:a[0],count:1,updatedAt:t};
    if(rnd()<.7){const id='e'+i;db.expenses[id]={id,date:d,amount:Math.round(10+rnd()*(i%9===0?600:90)),cat:cats[Math.floor(rnd()*cats.length)],updatedAt:t};}
    if(rnd()<.6) db.days[d]={id:d,date:d,mood:Math.floor(rnd()*4),updatedAt:t};
  }
  const fc=[];for(let i=-3;i<=5;i++){const hi=Math.round(26+Math.sin(i)*5);fc.push({date:day(i),code:[0,2,3,61,0,95,71,1,45][i+3],hi,lo:hi-8,hum:60+i,rain:i===0?3.2:i===2?12:0,pop:i===2?90:i===1?35:5,wind:8});}
  const hist={};for(let i=-30;i<-3;i++){if(i>-15&&i<-11)continue;const hi=Math.round(24+Math.sin(i/3)*6);hist[day(i)]={date:day(i),code:i%5===0?61:1,hi,lo:hi-7,rain:i%5===0?6:0};}
  return {db,wx:{fetchedAt:Date.now(),lat:31.2,lon:121.5,place:'上海',src:'gps',isDay:true,current:{code:61,temp:25,feels:27,hum:66,wind:9,hi:26,lo:18,pop:40},days:fc},hist};
}
(async()=>{
  const [,, mode='full', w='390', h='844', tab='趋势', out='s', theme='candy'] = process.argv;
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+w<600?2:1,serviceWorkers:'block'});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
  const S=seed(mode);
  await p.addInitScript(([S,theme,mode])=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
    localStorage.setItem('colday:db:v1',JSON.stringify(S.db));
    localStorage.setItem('colday:prefs:v1',JSON.stringify({welcomed:true,theme,bgAnim:false,budget:2000,currency:'¥'}));
    if(mode!=='new'){localStorage.setItem('colday:wx-forecast:v1',JSON.stringify(S.wx));localStorage.setItem('colday:wx-history:v1',JSON.stringify(S.hist));}
  },[S,theme,mode]);
  await p.goto('http://127.0.0.1:3111/');await p.waitForTimeout(1500);
  if(tab!=='主页'){await p.locator('button',{hasText:tab}).first().click();await p.waitForTimeout(1500);}
  if(process.env.ACT) await new (Object.getPrototypeOf(async()=>{}).constructor)('p',process.env.ACT)(p);
  // 展开内部滚动容器，整页截图
  const extra=await p.evaluate(()=>Math.max(0,...[...document.querySelectorAll('*')].filter(e=>['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>e.scrollHeight-e.clientHeight)));
  if(!process.env.NOFULL && extra>0){await p.setViewportSize({width:+w,height:+h+extra});await p.waitForTimeout(900);}
  await p.screenshot({path:`.preview/${out}.png`});
  console.log('h',+h+extra,'errors',errs.slice(0,5));
  await b.close();
})();
