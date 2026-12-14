(()=>{
const footer=document.querySelector('footer');
if(!footer)return;
const box=document.createElement('div');
box.className='visit-counter';
box.setAttribute('aria-label','방문 현황');
const values={};
for(const [key,label] of [['today','TODAY'],['total','TOTAL']]){
  const stat=document.createElement('span'),name=document.createElement('span'),value=document.createElement('span');
  stat.className='visit-stat';
  name.textContent=label;
  value.className='visit-value';
  value.textContent='—';
  value.setAttribute('aria-label',key==='today'?'오늘 방문 수':'누적 방문 수');
  stat.append(name,value);
  box.append(stat);
  values[key]=value;
}
const note=document.createElement('span');
note.className='visit-note';
note.textContent='한국 시간 기준 · 같은 브라우저는 하루 1회 집계';
box.append(note);
footer.append(box);

const NS='growpartnersai-co-kr';
const API='https://abacus.jasoncameron.dev';
function kstDay(){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
}
async function callCounter(action,key){
  const r=await fetch(`${API}/${action}/${NS}/${encodeURIComponent(key)}`,{cache:'no-store'});
  if(r.status===404)return 0;
  if(!r.ok)throw new Error('counter_error');
  const d=await r.json();
  return Number.isSafeInteger(d.value)&&d.value>=0?d.value:0;
}
let busy=false;
async function refresh(){
  if(busy||document.hidden)return;
  busy=true;
  try{
    const day=kstDay();
    let counted=false;
    try{counted=localStorage.getItem('gp_visit_day')===day;}catch{}
    const action=counted?'get':'hit';
    const [todayVal,totalVal]=await Promise.all([
      callCounter(action,`day-${day}`),
      callCounter(action,'total')
    ]);
    if(!counted){try{localStorage.setItem('gp_visit_day',day);}catch{}}
    values.today.textContent=todayVal.toLocaleString('ko-KR');
    values.total.textContent=totalVal.toLocaleString('ko-KR');
    box.title='집계 기준일: '+day;
  }catch{
    box.title='방문 수를 잠시 불러오지 못했습니다.';
  }finally{
    busy=false;
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
setInterval(refresh,60000);
refresh();
})();
