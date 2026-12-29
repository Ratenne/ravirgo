export type Service = {
  slug: string; name: string; category: string; categoryLabel: string;
  description: string; url: string; searchTerms: string[];
  featured: boolean; exhibit?: 'price' | 'receipt';
  order?: number; poster?: string; modelType?: 'procedural' | 'glb' | 'poster';
  modelSource?: string; scale?: number; rotation?: [number, number, number];
  details?: { introduction: string; features: string[]; note?: string };
};
/** Add services here. HTML, search, categories, sitemap detail routes and featured 3D share this source. */
export const services: Service[] = [
  {slug:'firstlight',name:'첫빛',category:'weather',categoryLabel:'날씨·해맞이',description:'새해 카운트다운, 전국 해돋이 명소와 날씨, 소원 별자리',url:'https://ravirgo.com/firstlight/',searchTerms:['첫빛','first light','firstlight','새해','해돋이','일출','해맞이','카운트다운','날씨','소원','채팅'],featured:true,order:50,poster:'/assets/posters/firstlight.webp',modelType:'procedural',modelSource:'firstlight',details:{introduction:'혼자여도 함께 맞는 새해. 전국의 해돋이 명소를 찾아보고 떠오르는 첫 해를 기다리며 새해 소원을 남기는 서비스입니다.',features:['한국 표준시 기준 새해 카운트다운','전국 해돋이 명소 지도와 일출 시각·날씨 확인','소원 별자리와 실시간 광장'],note:'일출 시각과 날씨 예보는 지역과 기상 상황에 따라 달라질 수 있습니다.'}},
  {slug:'pickttoup',name:'픽또업',category:'tools',categoryLabel:'생활 도구',description:'역대 로또 당첨 데이터를 분석하고 다양한 통계 패턴을 활용하여 번호 조합 생성',url:'https://ravirgo.com/pickttoup/',searchTerms:['픽또업','pickttoup','로또','번호','통계','조합'],featured:true,order:40,poster:'/assets/posters/pickttoup.webp',modelType:'procedural',modelSource:'pickttoup',details:{introduction:'역대 로또 당첨번호 통계와 번호 조합 생성 도구입니다.',features:['당첨번호 통계 확인','조건별 번호 조합 생성','저장 번호 및 당첨 결과 비교'],note:'통계와 조합은 당첨 확률을 높이지 않습니다.'}},
  {slug:'결론(flowad)',name:'Flowad',category:'driving',categoryLabel:'드라이빙',description:'드라이빙 코스 추천 서비스',url:'https://ravirgo.com/flowad',searchTerms:['드라이빙','코스','운전','flowad'],featured:true,order:30,modelType:'procedural',modelSource:'flowad',poster:'/assets/posters/flowad.png',details:{introduction:'새로운 길을 발견하는 드라이빙 코스 추천 서비스를 준비하고 있습니다.',features:[]}},

  {slug:'pricepulse',name:'PricePulse',category:'price',categoryLabel:'가격 정보',description:'GPU·CPU·노트북의 가격 흐름',url:'https://price-pulse.ravirgo.com',searchTerms:['가격','그래픽카드','GPU','CPU','노트북','프라이스펄스','price pulse'],featured:true,exhibit:'price',order:10,poster:'/assets/posters/pricepulse.svg',modelType:'procedural',modelSource:'price',details:{introduction:'GPU, CPU, 노트북의 가격 변화를 살펴보고 현재 가격의 위치를 확인하는 서비스입니다.',features:['상품군별 가격 흐름 확인','기간별 가격 변화와 가격 범위 비교'],note:'서비스에 표시된 예시 가격은 해당 화면의 안내를 확인하세요.'}},
  {slug:'receipt-ocr',name:'영수증 OCR',category:'document',categoryLabel:'문서 도구',description:'영수증 정보를 엑셀로 정리',url:'https://receipt-to-excel.ravirgo.com/',searchTerms:['영수증','OCR','엑셀','excel','문서','receipt'],featured:true,exhibit:'receipt',order:20,poster:'/assets/posters/receipt-ocr.svg',modelType:'procedural',modelSource:'receipt',details:{introduction:'영수증의 문자를 읽어 엑셀로 정리하는 서비스입니다.',features:['영수증 정보 읽기','엑셀로 정보 정리']}},
];
export const orderedServices = [...services].sort((a,b)=>(a.order??100)-(b.order??100)||a.slug.localeCompare(b.slug));
export const categories = [...new Map(orderedServices.map(s=>[s.category,{id:s.category,label:s.categoryLabel}])).values()];
// Total featured membership is independent of the concurrent GPU budget.
export const featuredServices = orderedServices.filter(s=>s.featured);
