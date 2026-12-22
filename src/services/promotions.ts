/**
 * Demo promotions for the storefront.
 * Centralized source of realistic demonstration promotional banners.
 */

export interface Promotion {
  id: string;
  image: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  ctaLabelEn: string;
  ctaLabelAr: string;
}

// Homepage promotional banners
export const heroBanners: Promotion[] = [
  {
    id: 'hero1',
    image: '/images/y2k/watch.jpg',
    titleEn: 'The Watch Archive',
    titleAr: 'أرشيف الساعات',
    subtitleEn: 'Sculptural vintage watches, selected one at a time.',
    subtitleAr: 'ساعات فينتاج مختارة بعناية، قطعة واحدة في كل مرة.',
    ctaLabelEn: 'Explore Watches',
    ctaLabelAr: 'اكتشف الساعات',
  },
  {
    id: 'hero2',
    image: '/images/y2k/streetwear.jpg',
    titleEn: 'Drop 001',
    titleAr: 'الإصدار 001',
    subtitleEn: 'Curated finds in INR. Limited drops across India.',
    subtitleAr: 'قطع مختارة بأسعار الروبية الهندية. إصدارات محدودة.',
    ctaLabelEn: 'Shop the Drop',
    ctaLabelAr: 'تسوّق الإصدار',
  },
  {
    id: 'hero3',
    image: '/images/y2k/rings.jpg',
    titleEn: 'Accessories Edit',
    titleAr: 'تشكيلة الإكسسوارات',
    subtitleEn: 'Chrome, silver and objects with a history.',
    subtitleAr: 'كروم وفضة وقطع ذات تاريخ.',
    ctaLabelEn: 'Shop Accessories',
    ctaLabelAr: 'تسوّق الإكسسوارات',
  },
];

export const storePromotion: Promotion = {
  id: 'store',
  image: '/images/y2k/lifestyle.jpg',
  titleEn: 'Rare Finds. Limited Drops.',
  titleAr: 'قطع نادرة. إصدارات محدودة.',
  subtitleEn: 'Delivery details are confirmed at checkout.',
  subtitleAr: 'يتم تأكيد تفاصيل التوصيل عند إتمام الطلب.',
  ctaLabelEn: 'Shop Now',
  ctaLabelAr: 'تسوق الآن',
};

// Extended promotions
export const extraPromotions: Promotion[] = [
  {
    id: 'promo1',
    image: '/images/y2k/lifestyle.jpg',
    titleEn: 'Rare Finds. No Repeats.',
    titleAr: 'قطع نادرة. بلا تكرار.',
    subtitleEn: 'Independent objects for a future archive.',
    subtitleAr: 'قطع مستقلة لأرشيف المستقبل.',
    ctaLabelEn: 'Shop Now',
    ctaLabelAr: 'تسوق الآن',
  },
  {
    id: 'promo2',
    image: '/images/y2k/watch-alt.jpg',
    titleEn: 'New In',
    titleAr: 'وصل حديثاً',
    subtitleEn: 'Newly sourced pieces, in limited quantities.',
    subtitleAr: 'قطع جديدة بكميات محدودة.',
    ctaLabelEn: 'Discover New In',
    ctaLabelAr: 'اكتشف الجديد',
  },
];
