export const PRICE=Object.freeze({
 A1:[30000,150000,600000],A2:[.10,.15,.20],A3:[50000,100000,300000],A4:[30000,50000,80000],
 B1:[5000,10000,25000],B2:[31000,50000,80000],B3:[150000,200000,550000],
 C1:[55000,235000,769000],C2:[50000,90000,125000],C3:[1000,2000,3500],
 D1:[15000,50000,120000],D2:[150000,180000,490000],D3:[39000,100000,390000],
 E1:[25000,55000,150000],E2:[199000,250000,400000],
 F1:[99000,300000,1200000],F2:[220000,800000,4000000],F3:[20000,100000,200000],
 G1:[20000,30000,70000],G2:[8000,15000,30000],G3:[79000,79000,79000],G4:[100000,100000,100000]
});
/* D2(촬영 포함)는 편수 구간 단가를 쓴다. PRICE.D2의 0번=공개 견적 편당 최저, 1번=3편 이상 기준 단가, 2번=공개 견적 편당 최고.
   1~2편은 편당 25만원, 3편 이상은 편당 18만원. */
export const SHORT_STEPS=[1,2,3,4,8,12];
export const shortUnit=(mode,n)=>mode==='D2'?(+n<=2?250000:180000):null;
export const shortMonthly=(mode,n)=>mode==='D2'?[PRICE.D2[0]*n,shortUnit(mode,n)*n,PRICE.D2[2]*n]:PRICE[mode].map(x=>Math.round(x*n));
export const SERVICES={power:'파워링크',blog:'블로그',place:'플레이스',short:'숏폼 영상',sns:'SNS 운영',web:'홈페이지 제작'};
export const INDUSTRIES=['시공·인테리어','음식점·카페','병원·의원','뷰티·미용','법률·세무','교육·학원','쇼핑몰·온라인 판매','기타'];
export const REGIONS=['전국','서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주'];
/* 사진·영상이 검색 글보다 중요한 업종은 블로그 대신 촬영 포함 릴스를 먼저 추천한다. */
export const SHORT_FIRST_INDUSTRIES=['음식점·카페','뷰티·미용','쇼핑몰·온라인 판매'];
export const isShortFirst=industry=>SHORT_FIRST_INDUSTRIES.includes(industry);
export const DEFAULT={services:[],industry:'',region:'',months:3,setup:1,spend:100,posts:8,blogMode:'B2',keys:1,reviews:0,shorts:4,shortMode:'D1',socialPosts:8,channels:1,webMode:'F1',maintenance:0};
const numerics={spend:[30,100000],posts:[1,120],keys:[1,5],reviews:[0,100],shorts:[1,12],socialPosts:[8,20],channels:[1,3]};
export const PRESETS={
 light:{services:['place','blog'],keys:1,posts:4,blogMode:'B2'},
 steady:{services:['power','place','blog'],spend:50,keys:1,posts:4,blogMode:'B2'},
 expand:{services:['power','place','blog','short'],spend:100,keys:2,posts:8,blogMode:'B2',shorts:4,shortMode:'D1'}
};
const SHORT_PRESET_SHORTS={light:1,steady:3,expand:4};
export function presetFor(name,industry=''){
 const base=PRESETS[name]||PRESETS.steady,p={...base};
 if(!isShortFirst(industry))return p;
 p.services=(base.services||[]).filter(k=>k!=='blog');
 if(!p.services.includes('short'))p.services.push('short');
 p.shorts=SHORT_PRESET_SHORTS[name]||3;
 p.shortMode='D2';
 return p;
}
export function sanitize(data={}){
 const v={...DEFAULT};
 v.services=Array.isArray(data.services)?Object.keys(SERVICES).filter(k=>data.services.includes(k)):[];
 for(const [k,[a,b]] of Object.entries(numerics)){const t=data[k];if(t!==undefined&&t!==''&&Number.isFinite(+t))v[k]=Math.max(a,Math.min(b,Math.round(+t)));}
 for(const [k,a] of Object.entries({industry:INDUSTRIES,region:REGIONS,blogMode:['B1','B2'],shortMode:['D1','D2','D3'],webMode:['F1','F2']}))if(a.includes(data[k]))v[k]=data[k];
 for(const [k,a] of Object.entries({months:[3,6,12],setup:[0,1],maintenance:[0,1],shorts:SHORT_STEPS,socialPosts:[8,12,16,20]}))v[k]=a.includes(+data[k])?+data[k]:DEFAULT[k];
 return v;
}
export const ZERO=[0,0,0];
const map=(u,f)=>u.map((x,i)=>Math.round(f(x,i))),multiply=(u,n)=>map(u,x=>x*n),add=(a,b)=>a.map((x,i)=>x+b[i]);
const max=(a,b)=>a.map((x,i)=>Math.max(x,b[i]));
export const money=x=>new Intl.NumberFormat('ko-KR').format(x)+'원';
export const discount=m=>m===12?.10:m===6?.05:0;
export const SHORT_LABEL={D1:'편집만',D2:'촬영 포함',D3:'AI 제작'};
export function calculate(input,months){
 const v=sanitize({...input,...(months?{months}:{})}),a=v.spend*10000,items=[];
 const put=(key,desc,discountable=ZERO,monthly=ZERO,initial=ZERO)=>items.push({key,desc,monthly:add(multiply(discountable,1-discount(v.months)),monthly),initial,discountable});
 for(const key of v.services){
  if(key==='power')put(key,'매체비 월 '+money(a)+' 별도',[Math.max(a*PRICE.A2[0],PRICE.A1[0]),Math.max(a*PRICE.A2[1],PRICE.A1[1]),Math.max(a*PRICE.A2[2],200000)],ZERO,v.setup?PRICE.A3:ZERO);
  if(key==='blog')put(key,'월 '+v.posts+'편 · '+(v.blogMode==='B1'?'원고만':'원고+배포'),ZERO,multiply(PRICE[v.blogMode],v.posts));
  if(key==='place')put(key,'키워드 '+v.keys+'개'+(v.reviews?' · 실제 방문 리뷰 안내 '+v.reviews+'건':''),multiply(PRICE.C1,1+.6*(v.keys-1)),ZERO,add(v.setup?PRICE.C2:ZERO,multiply(PRICE.C3,v.reviews)));
  if(key==='short'){const unit=shortUnit(v.shortMode,v.shorts);put(key,'월 '+v.shorts+'편 · '+SHORT_LABEL[v.shortMode]+(unit?' (편당 '+(unit/10000)+'만원)':''),ZERO,shortMonthly(v.shortMode,v.shorts));}
  if(key==='sns')put(key,'월 '+v.socialPosts+'건 · '+v.channels+'채널',max(multiply(PRICE.E1,v.socialPosts*v.channels),multiply(PRICE.E2,v.channels)));
  if(key==='web')put(key,(v.webMode==='F1'?'랜딩 1페이지':'기업형 5~10페이지')+(v.maintenance?' · 월 유지보수 포함':''),v.maintenance?PRICE.F3:ZERO,ZERO,PRICE[v.webMode]);
 }
 const monthly=items.map(x=>x.monthly).reduce(add,ZERO),initial=items.map(x=>x.initial).reduce(add,ZERO);
 const total=add(multiply(monthly,v.months),initial),vat=multiply(total,.10),incl=add(total,vat),monthVat=multiply(monthly,.10),monthIncl=add(monthly,monthVat);
 const savings=items.reduce((n,x)=>n+x.discountable[1]-Math.round(x.discountable[1]*(1-discount(v.months))),0)*v.months;
 return {v,items,monthly,initial,total,vat,incl,monthVat,monthIncl,savings,media:v.services.includes('power')?a:0};
}
