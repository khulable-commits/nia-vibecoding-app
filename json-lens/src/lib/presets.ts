type Preset = { id:string; name:string; query:string; a:string; b:string }
const sample = (id:string,name:string,query:string,a:unknown,b:unknown):Preset =>
  ({id,name,query,a:JSON.stringify(a,null,2),b:JSON.stringify(b,null,2)})

// Generic, fictional example records only. Each pair is independent.
export const presets:Preset[] = [
  sample('users','사용자 목록','$.users[0].name', {
    users:[
      {id:1,name:'Alice',role:'user',active:true},
      {id:2,name:'Bob',role:'editor',active:false},
    ],
    version:'1.0',legacy:true,
  }, {
    users:[
      {id:1,name:'Alice',role:'admin',active:true,locale:'ko-KR'},
      {id:2,name:'Bob',role:'editor',active:true},
    ],
    version:'1.0',total:2,
  }),
  sample('config','앱 설정','$.config.theme', {
    config:{theme:'light',language:'ko',editor:{indent:2,wrap:false},debug:true},
    features:['format','compare'],
  }, {
    config:{theme:'dark',language:'ko',editor:{indent:4,wrap:false},autosave:true},
    features:['format','compare','explore'],
  }),
  sample('catalog','상품 카탈로그','$.products[0].name', {
    products:[
      {sku:'P-001',name:'노트',price:3500,stock:24},
      {sku:'P-002',name:'펜',price:1200,stock:60},
    ],currency:'KRW',season:'spring',
  }, {
    products:[
      {sku:'P-001',name:'노트',price:3200,stock:18},
      {sku:'P-002',name:'펜',price:1200,stock:60,color:'blue'},
      {sku:'P-003',name:'클립',price:800,stock:40},
    ],currency:'KRW',
  }),
]
// 기본 사용자 샘플: 추가 2건(locale, total), 삭제 1건(legacy), 변경 2건(role, active).
