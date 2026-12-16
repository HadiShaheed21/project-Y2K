import { createSeedStore, type AdminProduct } from '@/lib/admin-repository';

/** Illustrative local development data; never used in a production build. */
export function createDevelopmentCatalog() {
  const store=createSeedStore();
  const groups=[{id:'watches',title:'Vintage Watches',image:'/images/y2k/watch.jpg',second:'/images/y2k/watch-alt.jpg',names:['Chrome Orbit','Silver Dial','Midnight Steel','Arc Watch','Retro Link','Future Classic','Silver Index','Night Circuit']},{id:'streetwear',title:'Streetwear',image:'/images/y2k/streetwear.jpg',second:'/images/y2k/lifestyle.jpg',names:['Archive Tee','City Layer','Studio Shirt','After Hours Tee','Future Jacket','Street Edition','Loose Form Tee','Night Shift Layer']},{id:'accessories',title:'Accessories',image:'/images/y2k/rings.jpg',second:'/images/y2k/watch-alt.jpg',names:['Silver Orbit Ring','Sculpture Ring','Chrome Detail','Night Ring','Archive Accessory','Future Form','Silver Statement','Circuit Ring']}];
  store.categories=groups.map((g,i)=>({id:g.id,titleEn:g.title,titleAr:g.title,image:g.image,active:true,showOnHomepage:true,showInNavigation:true,displayOrder:i}));
  store.products=groups.flatMap((g,group)=>g.names.map((name,i):AdminProduct=>({id:`preview-${g.id}-${i+1}`,slug:`preview-${g.id}-${i+1}`,categoryId:g.id,nameEn:name,nameAr:name,descriptionEn:'Illustrative preview item. Photography, price and availability are for development only.',descriptionAr:'Illustrative preview item.',image:g.image,mediaIds:[g.image,g.second],price:1200+group*450+i*125,originalPrice:1200+group*450+i*125,discountPercent:0,isBestseller:i<2,isNew:i<4,active:true,featured:i<2,trending:i<3,flashSale:i===2,stock:6+i,displayOrder:i,variants:g.id==='streetwear'?[{id:`preview-size-${i+1}-m`,attributes:{Size:'M'},priceAdjustment:0,stock:4,active:true},{id:`preview-size-${i+1}-l`,attributes:{Size:'L'},priceAdjustment:0,stock:3,active:true}]:[]})));
  return store;
}
