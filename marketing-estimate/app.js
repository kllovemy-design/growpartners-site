import {DEFAULT,SERVICES,REGIONS,INDUSTRIES,sanitize,calculate,money,isShortFirst,presetFor,SHORT_STEPS} from './price.js';
import {FAQ,NOTICE} from './knowledge.js';
const FORM_ENDPOINT = "";
const CITY_KEY='gp-marketing-municipality';
const MAIL_TO = "kllovemy@naver.com";
const $=s=>document.querySelector(s),form=$('#input'),lead=$('#lead');
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=(name,label,values)=>'<label>'+label+'<select name="'+name+'">'+values.map(([v,t])=>'<option value="'+safe(v)+'">'+safe(t)+'</option>').join('')+'</select></label>';
const num=(name,label,min,max,more='')=>'<label>'+label+'<input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="1" required '+more+'></label>';
const byName=(f,n)=>f.elements.namedItem(n);
const spec={
 power:'<div class="pair">'+num('spend','월 광고 예산 (만원)',30,100000)+'<label>광고 예산 빠른 조정 <input id="spend-slider" type="range" min="30" max="3000" step="1" aria-label="월 광고 예산 빠른 조정 (만원)"></label></div>',
 blog:'<div class="pair">'+num('posts','월 발행 편수',1,120,'list="blog-counts"')+pick('blogMode','작성 방식',[['B1','원고만'],['B2','원고+배포']])+'</div><datalist id="blog-counts"><option value="4"><option value="8"><option value="12"><option value="20"></datalist><div class="presets" id="blog-quick">'+[4,8,12,20].map(x=>'<button type="button" data-posts="'+x+'">'+x+'편</button>').join('')+'</div><p class="muted">기획 포함 월 운영은 별도 상담이며 합계에 자동으로 더하지 않습니다.</p>',
 place:'<div class="pair">'+num('keys','관리 키워드 수',1,5)+num('reviews','실제 방문 고객 리뷰 안내 건수',0,100)+'</div><p class="muted">첫 달 1회 비용입니다. 리뷰를 구매하거나 대신 쓰지 않습니다.</p>',
 short:'<div class="pair">'+pick('shorts','월 제작 편수',SHORT_STEPS.map(x=>[x,x+'편']))+pick('shortMode','제작 방식',[['D1','편집만'],['D2','촬영 포함'],['D3','AI 제작']])+'</div><p class="muted">촬영 포함은 1~2편 편당 25만원, 3편 이상 편당 18만원으로 계산합니다.</p>',
 sns:'<div class="pair">'+pick('socialPosts','월 게시물 건수',[8,12,16,20].map(x=>[x,x+'건']))+pick('channels','채널 수',[1,2,3].map(x=>[x,x+'개']))+'</div>',
 web:'<div class="pair">'+pick('webMode','제작 유형',[['F1','랜딩 1페이지'],['F2','기업형 5~10페이지']])+pick('maintenance','월 유지보수 포함',[['0','아니오'],['1','예']])+'</div>'
};
const serviceHint={power:'관리 정액과 광고비 비율 중 큰 금액 하나만 적용합니다.',blog:'발행 편수만큼 계산하며, 검색 순위를 약속하지 않습니다.',place:'플레이스 정보와 키워드를 정리하는 업무입니다.',short:'제작 방식과 월 편수로 계산합니다. 촬영 포함은 1~2편 편당 25만원, 3편 이상 편당 18만원입니다. 현장 촬영 포함 — 기획·촬영·편집(드론 촬영은 가능한 범위). 조회수·순위를 보장하지 않습니다.',sns:'채널별 게시물 단가와 월 최소 운영비를 비교합니다. 릴스 업로드·관리 포함(E1 건당).',web:'제작비는 1회, 유지보수는 선택 시에만 매월 계산합니다.'};
const paramKeys=Object.keys(DEFAULT).filter(k=>k!=='services');
const params=new URLSearchParams(location.search);
const bag=Object.fromEntries(paramKeys.filter(k=>params.has(k)).map(k=>[k,params.get(k)]));
bag.services=(params.get('services')||'').split(',');
let state=sanitize(bag), latest, pendingId=null,lastPayload='', counts={ok:0,fail:0},online=false,submitted=false,autoSwap=null;
const options=(node,vals)=>{node.replaceChildren(new Option('선택',''),...vals.map(v=>new Option(v,v)));};
options(byName(form,'industry'),INDUSTRIES);options(byName(lead,'industry'),INDUSTRIES);options(byName(form,'region'),REGIONS);
$('#services').innerHTML=Object.entries(SERVICES).map(([k,t])=>'<label class="check choice"><input type="checkbox" name="svc" value="'+k+'"> '+t+'</label>').join('');
$('#options').innerHTML='<p class="muted" id="choose-hint">서비스를 선택하면 수량과 세부 옵션을 입력할 수 있습니다.</p>'+Object.entries(spec).map(([k,h])=>'<fieldset class="option" data-key="'+k+'"><legend>'+SERVICES[k]+'</legend>'+h+'</fieldset>').join('');
for(const n of paramKeys){const elem=byName(form,n);if(elem)elem.value=state[n];}
byName(lead,'industry').value=state.industry;
for(const node of document.querySelectorAll('.estimate-notice'))node.textContent=NOTICE;
$('#answers').innerHTML=FAQ.map(([q,a])=>'<details><summary>'+safe(q)+'</summary><p>'+safe(a)+'</p></details>').join('');
const fmt=(x)=>'<span class="money">'+(x?money(x):'—')+'</span>';
const range=([a,,c])=>a===c?fmt(a):'<span class="range-pair">'+fmt(a)+' <span>~</span> '+fmt(c)+'</span>';
const line=(a,b)=>'<div class="amount-row"><span>'+a+'</span><strong>'+b+'</strong></div>';
function render(){
 latest=calculate(state);
 const {items,monthly,initial,vat,incl,total,media,savings,v,monthIncl,monthVat}=latest;
 $('#choose-hint').hidden=!!items.length;
 $('#dock-label').textContent=monthly[1]?'월 기본 예상 (VAT 별도)':'초기 기본 예상 (VAT 별도)';
 $('#dock-amount').textContent=monthly[1]?money(monthly[1]):initial[1]?money(initial[1]):'—';
 if(!items.length){$('#amount').innerHTML='<p class="muted">항목을 선택하면 예상 금액이 표시됩니다.</p>';return;}
 const breakdown=items.map(({key,desc,monthly:m,initial:i})=>{
  const ar=m[2]?m:i, pos=ar[2]>ar[0]?(ar[1]-ar[0])/(ar[2]-ar[0])*.9+.05:.5;
  const cells=(n,a)=>a[2]?'<p>'+n+' '+range(a)+' · 기본 '+fmt(a[1])+'</p>':'';
  return '<article class="estimate-line"><h3>'+SERVICES[key]+'</h3><p>'+safe(desc)+'</p>'+cells('월',m)+cells('초기',i)+'<div class="track" aria-hidden="true"><i data-pos="'+pos.toFixed(3)+'"></i></div><p class="muted">'+serviceHint[key]+'</p></article>';
 }).join('');
 const cmp=[3,6,12].map(n=>{const q=calculate(state,n);return '<tr'+(v.months===n?' class="chosen"':'')+'><th scope="row">'+n+'개월</th><td>'+fmt(q.total[1])+'</td><td>'+fmt(Math.round(q.total[1]/n))+'</td><td>'+fmt(q.savings)+'</td></tr>';}).join('');
 $('#amount').innerHTML='<p class="hero-money">월 예상 '+range(monthly)+'</p><p>기본 추천 '+fmt(monthly[1])+(monthly[1]?' · 월 약 '+new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1}).format(monthly[1]/10000)+'만원':'')+'</p>'+breakdown+
 line('초기 세팅·제작비 (기본)',fmt(initial[1]))+(media?line('네이버 직접 충전 매체비 (별도)',fmt(media)+' / 월'):'')+
 line('월 부가세 (기본, 10%)',fmt(monthVat[1]))+line('월 부가세 포함 (기본)',fmt(monthIncl[1]))+
 line(v.months+'개월 공급가액 (기본)',fmt(total[1]))+line('기간 부가세 (기본, 10%)',fmt(vat[1]))+line('기간 부가세 포함 (기본)',fmt(incl[1]))+
 '<table class="compare"><caption>기간별 총액 비교 · 기본가, VAT 별도</caption><thead><tr><th scope="col">기간</th><th scope="col">총액</th><th scope="col">월평균</th><th scope="col">절약액</th></tr></thead><tbody>'+cmp+'</tbody></table>'+
 (savings?'<p class="muted">동일 기간을 할인 없이 이용하는 것보다 약 '+fmt(savings)+' 절약</p>':'');
 for(const p of $('#amount').querySelectorAll('[data-pos]'))p.style.left=(+p.dataset.pos*100)+'%';
}
function apply(){
 for(const box of form.querySelectorAll('[name=svc]'))box.checked=state.services.includes(box.value);
 for(const f of form.querySelectorAll('fieldset[data-key]')){const enabled=state.services.includes(f.dataset.key);f.hidden=!enabled;f.disabled=!enabled;}
 $('#spend-slider').value=Math.min(state.spend,3000);
 updateIndustryHint();
 const city=byName(form,'city');$('#city-wrap').hidden=state.region==='전국';city.disabled=state.region==='전국';
}
function updateIndustryHint(){
 const hint=$('#industry-hint'),shortFirst=isShortFirst(state.industry);
 hint.hidden=!shortFirst;
 if(shortFirst)hint.textContent='이 업종은 블로그 대신 촬영 + 릴스 제작 구성을 추천합니다 · 촬영 포함 1~2편 편당 25만원, 3편 이상 편당 18만원'+(state.services.includes('blog')?' · 지금은 블로그를 직접 켠 상태입니다.':' · 블로그가 필요하면 직접 다시 켤 수 있습니다.');
}
/* 블로그가 필요 없는 업종을 고르면 블로그를 촬영 포함 릴스로 바꿔 주고, 업종을 되돌리면 원래대로 돌려 놓는다. */
function changeIndustry(next){
 state=sanitize({...state,industry:next});
 if(isShortFirst(next)){
  if(!state.services.includes('blog'))return;
  const services=state.services.filter(k=>k!=='blog');
  if(!services.includes('short'))services.push('short');
  const prev={shorts:state.shorts,shortMode:state.shortMode};
  state=sanitize({...state,services,shorts:3,shortMode:'D2'});
  autoSwap={services:state.services.join(','),...prev};
  $('#preset-info').textContent='이 업종은 블로그 대신 촬영 + 릴스 제작을 추천해, 블로그를 릴스 3편(촬영 포함)으로 바꿨습니다. 원하시면 블로그를 다시 켤 수 있습니다.';
  return;
 }
 const back=autoSwap;autoSwap=null;
 if(back&&state.services.join(',')===back.services)state=sanitize({...state,services:state.services.filter(k=>k!=='short').concat('blog'),shorts:back.shorts,shortMode:back.shortMode});
}
function updateURL(){
 const p=new URLSearchParams();
 if(state.services.length)p.set('services',state.services.join(','));
 for(const k of paramKeys)if(state[k]!==DEFAULT[k])p.set(k,state[k]);
 history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash);
}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',e=>{
 const n=e.target.name,t=e.target;
 if(t.id==='spend-slider'){byName(form,'spend').value=t.value;state=sanitize({...state,spend:t.value});}
 else if(n==='svc'){state=sanitize({...state,services:[...form.querySelectorAll('[name=svc]:checked')].map(x=>x.value)});autoSwap=null;}
 else if(n==='city'){try{const v=t.value.trim();if(/^[가-힣 ]{1,20}(시|군|구)$/.test(v))sessionStorage.setItem(CITY_KEY,v);else sessionStorage.removeItem(CITY_KEY);}catch{}return;}
 else if(n==='industry'){changeIndustry(t.value);byName(lead,'industry').value=state.industry;}
 else if(paramKeys.includes(n)){if(t.value===''&&t.type==='number')return;state=sanitize({...state,[n]:t.value});}
 apply();render();updateURL();
});
form.addEventListener('change',e=>{if(e.target.type==='number'&&paramKeys.includes(e.target.name))e.target.value=state[e.target.name];});
for(const b of document.querySelectorAll('[data-posts]'))b.onclick=()=>{const posts=byName(form,'posts');posts.value=b.dataset.posts;posts.dispatchEvent(new Event('input',{bubbles:true}));};
for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>{
 const keep={industry:state.industry,region:state.region,months:state.months,setup:state.setup};
 state=sanitize({...DEFAULT,...keep,...presetFor(b.dataset.preset,keep.industry)});
 autoSwap=null;
 for(const n of paramKeys){const elem=byName(form,n);if(elem)elem.value=state[n];}
 $('#preset-info').textContent=b.textContent+' 조합을 적용했습니다.'+(isShortFirst(keep.industry)?' 이 업종은 블로그 대신 촬영 포함 릴스로 구성했습니다.':'')+' 항목은 다시 바꿀 수 있습니다.';
 apply();render();updateURL();
};
function shortSummary(){
 const q=latest,v=q.v;
 const locationText=[v.region,v.region!=='전국'?byName(form,'city').value.trim():''].filter(Boolean).join(' ');
 const itemText=q.items.map(x=>SERVICES[x.key]+' '+x.desc);
 return ['견적 조건: '+(locationText||'지역 미선택')+' · '+v.months+'개월 · 초기 세팅 '+(v.setup?'필요':'불필요'),...itemText,
 '월 공급가: '+money(q.monthly[0])+'~'+money(q.monthly[2])+' (기본 '+money(q.monthly[1])+')',
 '초기 비용: '+money(q.initial[1])+' / '+v.months+'개월 VAT 포함 기본: '+money(q.incl[1]),
 '12개월 총액: '+money(calculate(v,12).total[1])+' (VAT 별도)',q.media?'매체비 월 '+money(q.media)+' 별도':''].filter(Boolean).join('\n');
}
function copyText(s){
 return navigator.clipboard?.writeText(s).catch(()=>fallbackCopy(s))||fallbackCopy(s);
}
function fallbackCopy(s){
 const a=document.createElement('textarea');a.value=s;a.setAttribute('readonly','');document.body.append(a);a.select();
 const ok=document.execCommand('copy');a.remove();return ok?Promise.resolve():Promise.reject(Error('복사할 수 없어요.'));
}
$('#copy').onclick=async()=>{try{await copyText(shortSummary());$('#copy-status').textContent='견적 요약을 복사했어요.';}catch{$('#copy-status').textContent='복사 권한을 확인해 주세요.';}};
byName(lead,'contact').addEventListener('input',e=>{const n=e.target.value.replace(/[^0-9]/g,'').slice(0,11);e.target.value=n.length<=3?n:n.length<=7?n.slice(0,3)+'-'+n.slice(3):n.slice(0,3)+'-'+n.slice(3,n.length-4)+'-'+n.slice(-4);});
function ops(){
 $('#ops').textContent=(FORM_ENDPOINT?'등록된 신청 엔드포인트: 설정':'신청 방식: 이메일(mailto) 전송')+(FORM_ENDPOINT&&!online?' · 연결 상태 확인 필요':'')+' / 현재 화면 전송 성공 '+counts.ok+'회 · 실패 '+counts.fail+'회';
}
function status(s,err=false){const t=$('#lead-status');t.textContent=s;t.classList.toggle('error',err);t.focus({preventScroll:true});}
lead.addEventListener('submit',async e=>{
 e.preventDefault();if(submitted||!lead.reportValidity())return;
 if(!latest.items.length){status('먼저 견적 항목을 하나 이상 선택해 주세요.',true);return;}
 if(!byName(form,'region').reportValidity()||!byName(form,'city').reportValidity())return;
 const f=new FormData(lead), contact=String(f.get('contact')||''),name=String(f.get('name')||'').trim(),industry=String(f.get('industry')||'');
 if(!name||!/^01[016789]-\d{3,4}-\d{4}$/.test(contact)){status('성함과 휴대폰 번호를 확인해 주세요.',true);return;}
 const summary=shortSummary(),message=String(f.get('message')||'').trim(),base={name,contact,industry,message,summary,consent:f.get('consent')==='on'};
 if(!base.consent){status('개인정보 수집·이용 동의가 필요합니다.',true);return;}
 if(!FORM_ENDPOINT){
  const href='mailto:'+MAIL_TO+'?subject='+encodeURIComponent('[마케팅 견적 상담] '+industry+' / '+name)+'&body='+encodeURIComponent('성함: '+name+'\n연락처: '+contact+'\n'+message+'\n\n'+summary);
  location.href=href;status('메일 앱에서 보내기를 눌러야 접수됩니다. 이 화면에서는 발송 여부를 확인할 수 없습니다.');return;
 }
 const fingerprint=JSON.stringify(base);if(lastPayload!==fingerprint||!pendingId){lastPayload=fingerprint;pendingId=crypto.randomUUID();}
 const b=lead.querySelector('.send');b.disabled=true;status('견적과 상담 요청을 보내는 중입니다.');
 try{
  const r=await fetch(FORM_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...base,id:pendingId,type:'marketing',source:'marketing-estimate',calculatedAt:new Date().toISOString()}),signal:AbortSignal.timeout(13000)});
  const data=await r.json();if(!r.ok||data.id!==pendingId||!data.receipt)throw Error();
  counts.ok++; online=true;submitted=true;
  status('상담 신청을 접수했어요. 영업일 기준 1일 이내 연락드리는 것을 목표로 합니다.');
  const receipt=$('#receipt');receipt.hidden=false;receipt.textContent='접수번호 '+data.receipt+'\n\n'+summary;
  lastPayload='';pendingId=null;lead.reset();$('#lead-fields').hidden=true;
 }catch{counts.fail++;status('전송에 실패했거나 접수 여부를 확인하지 못했습니다. 다시 시도하거나 아래 견적을 복사해 상담 시 전달해 주세요.',true);
  const receipt=$('#receipt');receipt.hidden=false;receipt.textContent=summary;
 }finally{b.disabled=false;ops();}
});
try{byName(form,'city').value=sessionStorage.getItem(CITY_KEY)||'';}catch{}
apply();render();ops();
if(!FORM_ENDPOINT)lead.querySelector('.send').textContent='이메일로 상담 신청하기';
if(FORM_ENDPOINT)fetch('/api/inquiry/status').then(r=>r.json()).then(x=>{online=x.ready===true;ops();}).catch(()=>{});
