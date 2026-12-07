const $=id=>document.getElementById(id);
const form=$('inquiry'), button=$('send'), feedback=$('form-status');
let ready=false, requestId=crypto.randomUUID(), busy=false;
function status(msg,error=false){feedback.textContent=msg;feedback.classList.toggle('error',error);}
const validTypes=new Set(['marketing']);
for(const link of document.querySelectorAll('[data-inquiry]')){
 link.addEventListener('click',()=>{if(validTypes.has(link.dataset.inquiry))form.elements.type.value=link.dataset.inquiry;});
}
try{
 const raw=window.GROW_PARTNERS_KAKAO_URL;
 if(raw){const u=new URL(raw);if(u.origin==='https://pf.kakao.com'&&u.pathname.length>1){$('kakaoLink').href=u.href;$('kakaoLink').hidden=false;$('kakaoPending').hidden=true;}}
}catch{}
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(!ready||busy)return;
 busy=true;button.disabled=true;status('문의를 보내고 있어요…');
 try{
  const d=new FormData(form);
  const res=await fetch('/api/inquiry',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:requestId,name:d.get('name'),contact:d.get('contact'),type:d.get('type'),message:d.get('message'),website:d.get('website'),consent:d.get('consent')==='on'}),signal:AbortSignal.timeout(12000)});
  const a=await res.json();
  if(!res.ok)throw Error(a.error||'문의를 접수하지 못했어요.');
  form.reset();requestId=crypto.randomUUID();status('문의를 접수했어요. 접수 번호: '+a.id.slice(0,8));
 }catch(e){status(e.name==='TimeoutError'?'응답이 늦어지고 있어요. 같은 내용으로 다시 시도해 주세요.':e.message||'잠시 뒤 다시 시도해 주세요.',true);}
 finally{busy=false;button.disabled=!ready;}
});
try{const r=await fetch('/api/inquiry/status');ready=r.ok&&(await r.json()).ready===true;}
catch{}
button.disabled=!ready;
if(!ready)status('현재 온라인 문의 접수를 준비 중입니다.');
