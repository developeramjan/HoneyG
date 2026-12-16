export type PackageId = 'pack500' | 'pack1kg' | 'pack2kg';

export type DeliveryLocation = 'inside' | 'outside';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'rocket';

export interface HoneyPackage {
  id: PackageId;
  badge: string;
  badgeTone: 'neutral' | 'secondary' | 'tertiary';
  featured?: boolean;
  featuredBanner?: string;
  name: string;
  shortLabel: string;
  summaryName: string;
  description: string;
  price: number;
  originalPrice: number;
  discountLabel: string;
  weightGrams: number;
  freeDelivery: boolean;
  hasFreeGift?: boolean;
  features: {
    icon: string;
    text: string;
    muted?: boolean;
    filled?: boolean;
  }[];
  ctaLabel: string;
  ctaIcon: string;
  ctaTone: 'neutral' | 'primary' | 'secondary';
  shortNote: string;
}

export interface HoneyFeature {
  id: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
}

export interface HealthBenefit {
  id: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
}

export interface Testimonial {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  avatarColor: string;
  location: string;
  packageLabel: string;
  packageId: PackageId;
  rating: number;
  quote: string;
  verifiedLabel: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface LabMetric {
  parameter: string;
  standardLimit: string;
  observedResult: string;
  status: string;
}

export interface PolicyContent {
  id: 'privacy' | 'terms' | 'refund';
  title: string;
  subtitle: string;
  points: { heading: string; body: string }[];
}

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  packageId: PackageId;
  packageName: string;
  quantity: number;
  unitPrice: number;
  deliveryLocation: DeliveryLocation;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentSenderPhone?: string;
  paymentTrxId?: string;
  paymentSubmittedAmount?: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
}

export const MFS_ACCOUNTS: Record<
  'bkash' | 'nagad' | 'rocket',
  {
    label: string;
    shortCode: string;
    color: string;
    number: string;
    accountType: string;
    instruction: string;
  }
> = {
  bkash: {
    label: 'বিকাশ (bKash)',
    shortCode: 'bK',
    color: '#E2136E',
    number: '01700-000000',
    accountType: 'Personal (Send Money)',
    instruction:
      'বিকাশ অ্যাপ অথবা *247# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।',
  },
  nagad: {
    label: 'নগদ (Nagad)',
    shortCode: 'ন',
    color: '#F7941D',
    number: '01800-000000',
    accountType: 'Personal (Send Money)',
    instruction:
      'নগদ অ্যাপ অথবা *167# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।',
  },
  rocket: {
    label: 'রকেট (Rocket)',
    shortCode: 'R',
    color: '#8C3494',
    number: '01700-000000-5',
    accountType: 'Personal (Send Money)',
    instruction:
      'রকেট অ্যাপ অথবা *322# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।',
  },
};

export const LOCAL_BRAND_LOGO_URL =
  './src/assets/images/brand_madhu_kanan_emblem_1796013277757.jpg';

export const STITCH_BRAND_LOGO_URL = LOCAL_BRAND_LOGO_URL;

export const LOCAL_HERO_JAR_URL =
  './src/assets/images/hero_sundarban_honey_jar_1796013278937.jpg';

export const STITCH_HERO_JAR_URL = LOCAL_HERO_JAR_URL;

export const WHATSAPP_NUMBER = '8801700000000';
export const HELPLINE_PRIMARY = '01700-000000';
export const HELPLINE_SECONDARY = '01800-000000';

export function formatBanglaCurrency(amount: number): string {
  return `৳ ${amount.toLocaleString('bn-BD')}`;
}

export function toBanglaDigits(value: number | string): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (digit) => bnDigits[Number(digit)] ?? digit);
}

export const HONEY_PACKAGES: HoneyPackage[] = [
  {
    id: 'pack500',
    badge: 'ট্রায়াল প্যাক',
    badgeTone: 'neutral',
    name: 'স্পেশাল খলিশা ফুলের মধু',
    shortLabel: '৫০০ গ্রাম খলিশা মধু',
    summaryName: 'স্পেশাল খলিশা ফুলের মধু - ৫০০ গ্রাম',
    description:
      'সুন্দরবনের সুস্বাদু প্রথম মরশুমের খলিশা ফুলের প্রাকৃতিক মধু। হালকা ও তীব্র মিষ্টি সুবাস।',
    price: 650,
    originalPrice: 800,
    discountLabel: '১৫০ টাকা ছাড়',
    weightGrams: 500,
    freeDelivery: false,
    features: [
      { icon: 'check_circle', text: 'পরিমাণ: ৫০০ গ্রাম কাঁচের জার' },
      { icon: 'check_circle', text: 'সুন্দরবনের আসল প্রাকৃতিক কাঁচা মধু' },
      { icon: 'check_circle', text: 'ফুড-গ্রেড বায়ুরোধী প্যাকেজিং' },
      { icon: 'local_shipping', text: 'ডেলিভারি চার্জ প্রযোজ্য', muted: true },
    ],
    ctaLabel: 'এই প্যাকেজটি নিন',
    ctaIcon: 'add_shopping_cart',
    ctaTone: 'neutral',
    shortNote: '+ ডেলিভারি চার্জ',
  },
  {
    id: 'pack1kg',
    badge: 'ফ্রি হোম ডেলিভারি',
    badgeTone: 'secondary',
    featured: true,
    featuredBanner: '★ সবচেয়ে জনপ্রিয় • বেস্ট সেলার ★',
    name: 'প্রিমিয়াম সুন্দরবন বুনো মধু',
    shortLabel: '১ কেজি প্রিমিয়াম মধু',
    summaryName: 'প্রিমিয়াম সুন্দরবন প্রাকৃতিক মধু - ১ কেজি',
    description:
      'নিয়মিত ব্যবহারের জন্য ১ কেজির সেরা মানের প্রিমিয়াম মধু। সর্দি-কাশি ও ডায়াবেটিক বান্ধব প্রাকৃতিক মিষ্টি।',
    price: 1150,
    originalPrice: 1450,
    discountLabel: '৩০০ টাকা সাশ্রয়',
    weightGrams: 1000,
    freeDelivery: true,
    features: [
      { icon: 'check_circle', text: 'পরিমাণ: ১ কেজি (১০০০ গ্রাম) প্রিমিয়াম জার', filled: true },
      { icon: 'check_circle', text: 'সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি', filled: true },
      { icon: 'check_circle', text: 'BSTI ল্যাব টেস্ট রিপোর্ট কপি অন্তর্ভুক্ত', filled: true },
      { icon: 'check_circle', text: 'মানিব্যাক গ্যারান্টি নিরাপত্তা', filled: true },
    ],
    ctaLabel: 'অর্ডার করুন (ফ্রি ডেলিভারি)',
    ctaIcon: 'shopping_cart_checkout',
    ctaTone: 'primary',
    shortNote: '✓ ফ্রি ডেলিভারি',
  },
  {
    id: 'pack2kg',
    badge: 'মেগা সেভার ফ্যামিলি প্যাক',
    badgeTone: 'tertiary',
    name: 'পারিবারিক স্বাস্থ্য প্যাক',
    shortLabel: '২ কেজি ফ্যামিলি প্যাক',
    summaryName: 'পারিবারিক স্বাস্থ্য প্যাক - ২ কেজি',
    description:
      'সুন্দরবনের বুনো মধু ১ কেজি + খাঁটি সরিষা ফুল মধু ১ কেজি। পরিবারের দীর্ঘমেয়াদী সুরক্ষায় সেরা প্যাক।',
    price: 2150,
    originalPrice: 2700,
    discountLabel: '৫৫০ টাকা ছাড়',
    weightGrams: 2000,
    freeDelivery: true,
    hasFreeGift: true,
    features: [
      { icon: 'check_circle', text: 'মোট পরিমাণ: ২ কেজি (১ কেজি + ১ কেজি)' },
      { icon: 'check_circle', text: 'উপহার: ১টি হস্তনির্মিত কাঠের মধু চামচ' },
      { icon: 'check_circle', text: 'সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি' },
      { icon: 'check_circle', text: 'অগ্রিম কোনো টাকা দিতে হবে না' },
    ],
    ctaLabel: 'উপহার সহ প্যাকটি নিন',
    ctaIcon: 'redeem',
    ctaTone: 'secondary',
    shortNote: '✓ চামচ ফ্রি + ফ্রি ডেলিভারি',
  },
];

export const PURITY_FEATURES: HoneyFeature[] = [
  {
    id: 'natural-harvest',
    icon: 'nature',
    iconBg: 'bg-primary-fixed',
    iconColor: 'text-primary',
    title: '১০০% প্রাকৃতিকভাবে সংগৃহীত',
    description:
      'সুন্দরবনের গভীর জঙ্গল থেকে ঐতিহ্যবাহী মৌয়ালদের মাধ্যমে মৌচাক কেটে প্রাকৃতিক সুতি কাপড়ে ছেঁকে বোতলজাত করা হয়। কোনো প্রকার হিটিং বা তাপ প্রক্রিয়াজাত করা হয় না।',
  },
  {
    id: 'lab-certified',
    icon: 'science',
    iconBg: 'bg-secondary-fixed',
    iconColor: 'text-secondary',
    title: 'ল্যাব টেস্ট সার্টিফাইড',
    description:
      'কোনো চিনি, গ্লুকোজ সিরাপ বা রাসায়নিক উপাদান নেই। প্রতিটি ব্যাচ সরকারি ও আন্তর্জাতিক স্বীকৃত ল্যাব টেস্টে উত্তীর্ণ হয়ে শতভাগ বিশুদ্ধ প্রমাণিত।',
  },
  {
    id: 'immunity',
    icon: 'health_and_safety',
    iconBg: 'bg-tertiary-fixed',
    iconColor: 'text-tertiary',
    title: 'রোগ প্রতিরোধ ক্ষমতা বৃদ্ধি',
    description:
      'প্রাকৃতিক এনজাইম, পোলেন, ভিটামিন ও অ্যান্টিঅক্সিডেন্টে ভরপুর। পরিবারের বয়োবৃদ্ধ থেকে শিশুদের সর্দি-কাশি ও শারীরিক দুর্বলতা দূর করতে অতুলনীয় ভূমিকা রাখে।',
  },
  {
    id: 'moneyback',
    icon: 'verified',
    iconBg: 'bg-primary-fixed',
    iconColor: 'text-primary',
    title: 'দ্বিগুণ মানিব্যাক গ্যারান্টি',
    description:
      'আমাদের মধুতে সামান্য ভেজাল বা কৃত্রিম মিষ্টি প্রমাণিত করতে পারলে মধুমূল্য ফেরতের পাশাপাশি দ্বিগুণ ক্ষতিপূরণ দেওয়া হবে। শতভাগ নিঃসংশয় কেনাকাটা।',
  },
];

export const HEALTH_BENEFITS: HealthBenefit[] = [
  {
    id: 'cold-cough',
    icon: 'healing',
    iconBg: 'bg-primary-fixed',
    iconColor: 'text-primary',
    title: 'ঠাণ্ডা ও কাশি নিরাময়ে',
    description:
      'কুসুম গরম পানি বা তুলসী পাতার রসের সাথে মধু সেবনে ঋতু পরিবর্তনের সর্দি, খুসখুসে কাশি এবং গলার ইনফেকশন দ্রুত দূর হয়।',
  },
  {
    id: 'digestion',
    icon: 'vital_signs',
    iconBg: 'bg-secondary-fixed',
    iconColor: 'text-secondary',
    title: 'হজমশক্তি ও গ্যাস্ট্রিক প্রতিরোধে',
    description:
      'মধু প্রাকৃতিকভাবে অম্লতা নিয়ন্ত্রণ করে ও অন্ত্রের উপকারী ব্যাকটেরিয়ার বৃদ্ধি ঘটায়। বুক জ্বালাপোড়া ও কোষ্ঠকাঠিন্য কমাতে সহায়ক।',
  },
  {
    id: 'weight-energy',
    icon: 'fitness_center',
    iconBg: 'bg-tertiary-fixed',
    iconColor: 'text-tertiary',
    title: 'ওজন নিয়ন্ত্রণ ও শক্তি বৃদ্ধি',
    description:
      'লেবু পানির সাথে হালকা গরম মধু সকালে পান করলে মেদ ঝরাতে সহায়তা করে। তাৎক্ষণিক ক্লান্তি দূর করে শরীরে নতুন প্রাণশক্তি যোগায়।',
  },
  {
    id: 'skin-glow',
    icon: 'face',
    iconBg: 'bg-primary-fixed',
    iconColor: 'text-primary',
    title: 'ত্বকের উজ্জ্বলতা ও তারুণ্য',
    description:
      'এতে থাকা শক্তিশালী অ্যান্টিঅক্সিডেন্ট ত্বক আর্দ্র রাখে, ব্রণ ও দাগের বিরুদ্ধে লড়াই করে ত্বকের প্রাকৃতিক গ্লো ফিরিয়ে আনে।',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'rev-1',
    name: 'তানভীর আহমেদ',
    initials: 'তা',
    avatarBg: 'bg-primary-fixed',
    avatarColor: 'text-primary',
    location: 'উত্তরা, ঢাকা',
    packageLabel: 'প্রিমিয়াম ১ কেজি প্যাক',
    packageId: 'pack1kg',
    rating: 5,
    verifiedLabel: 'ভেরিফাইড ক্রেতা',
    quote:
      '"মধুর ঘ্রাণেই বোঝা যায় এটা একদম খাঁটি বুনো মধু। বাজারে অনেক ব্র্যান্ডের মধু খেয়েছি, কিন্তু এই টেস্ট আগে কোথাও পাইনি। আমার বাচ্চার কাশির জন্য প্রতিদিন খাওয়াচ্ছি, অনেক উপকার পেয়েছি।"',
  },
  {
    id: 'rev-2',
    name: 'সুমি আক্তার',
    initials: 'সু',
    avatarBg: 'bg-secondary-fixed',
    avatarColor: 'text-secondary',
    location: 'জিইসি মোড়, চট্টগ্রাম',
    packageLabel: 'পারিবারিক ২ কেজি প্যাক',
    packageId: 'pack2kg',
    rating: 5,
    verifiedLabel: 'ভেরিফাইড ক্রেতা',
    quote:
      '"আমি ঘরে পানি ও আগুন টেস্ট করে দেখেছি, কোনো চিনির অস্তিত্ব নেই। প্যাকেট ডেলিভারি অত্যন্ত দ্রুত ছিল। ক্যাশ অন ডেলিভারিতে চেক করে টাকা দিতে পেরে খুব ভালো লেগেছে।"',
  },
  {
    id: 'rev-3',
    name: 'রাশেদুল হক',
    initials: 'রা',
    avatarBg: 'bg-tertiary-fixed',
    avatarColor: 'text-tertiary',
    location: 'উপশহর, সিলেট',
    packageLabel: '৫০০ গ্রাম খলিশা মধু',
    packageId: 'pack500',
    rating: 5,
    verifiedLabel: 'ভেরিফাইড ক্রেতা',
    quote:
      '"খলিশা ফুলের মধুর হালকা টক-মিষ্টি স্বাদটা অসাধারণ। আমি চা চিনি ছাড়া খেতাম, এখন এই মধু দিয়ে খাই। একদম ন্যাচারাল সুবাস। সবাইকে নেওয়ার সুপারিশ রইল।"',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-crystallization',
    question: 'মধু জমে গেলে কি সেটা ভেজাল বা চিনি মেশানো?',
    answer:
      'না, এটি একটি সম্পূর্ণ ভ্রান্ত ধারণা। খাঁটি কাঁচা মধুর একটি প্রাকৃতিক বৈশিষ্ট্য হলো তাপমাত্রা কমে গেলে গ্লুকোজ স্ফটিকীকরণ (Crystallization) হতে পারে, যা খাঁটি মধুরই বৈজ্ঞানিক প্রমাণ। বিশেষ করে সরিষা ফুলের মধু শীতে খুব দ্রুত জমে ঘি বা ক্রিমের মতো হয়ে যায়।',
  },
  {
    id: 'faq-cod-check',
    question: 'ডেলিভারি পাওয়ার পর পণ্য দেখে কি মূল্য দেওয়া যাবে?',
    answer:
      'অবশ্যই! আমাদের ডেলিভারি ম্যান আপনার ঠিকানায় পৌঁছালে আপনি পার্সেল খুলে জারের সিল ও প্যাকেজিং দেখে নিশ্চিত হয়ে মূল্য পরিশোধ করতে পারবেন।',
  },
  {
    id: 'faq-delivery-time',
    question: 'পণ্য পৌঁছাতে কতদিন সময় লাগে?',
    answer:
      'ঢাকার ভিতরে ২৪ থেকে ৪৮ ঘণ্টার মধ্যে এবং ঢাকার বাইরে সর্বোচ্চ ২ থেকে ৩ কার্যদিবসের মধ্যে আপনার দোরগোড়ায় পৌঁছে দেওয়া হবে।',
  },
];

export const LAB_REPORT_METRICS: LabMetric[] = [
  {
    parameter: 'মোট রিডিউসিং সুগার (ফ্রুক্টোজ ও গ্লুকোজ)',
    standardLimit: 'ন্যূনতম ৬৫.০%',
    observedResult: '৭৪.৮%',
    status: 'উত্তীর্ণ',
  },
  {
    parameter: 'সুক্রোজের পরিমাণ (কৃত্রিম চিনি যাচাই)',
    standardLimit: 'সর্বোচ্চ ৫.০%',
    observedResult: '১.৪২%',
    status: 'উত্তীর্ণ',
  },
  {
    parameter: 'আর্দ্রতা (Moisture Content)',
    standardLimit: 'সর্বোচ্চ ২০.০%',
    observedResult: '১৮.৬%',
    status: 'উত্তীর্ণ',
  },
  {
    parameter: 'HMF (তাপ বা ভেজাল সূচক)',
    standardLimit: 'সর্বোচ্চ ৪০ mg/kg',
    observedResult: '১২.৪ mg/kg',
    status: 'উত্তীর্ণ',
  },
  {
    parameter: 'অ্যান্টিবায়োটিক ও কৃত্রিম রং',
    standardLimit: 'অনুপস্থিত (ND)',
    observedResult: 'পাওয়া যায়নি (ND)',
    status: 'সম্পূর্ণ মুক্ত',
  },
];

export const POLICIES: Record<'privacy' | 'terms' | 'refund', PolicyContent> = {
  privacy: {
    id: 'privacy',
    title: 'গোপনীয়তা নীতি (Privacy Policy)',
    subtitle: 'আপনার ব্যক্তিগত তথ্যের নিরাপত্তা আমাদের সর্বোচ্চ অগ্রাধিকার',
    points: [
      {
        heading: 'তথ্য সংগ্রহ ও ব্যবহার',
        body: 'অর্ডার প্রক্রিয়াকরণ ও ডেলিভারি সম্পন্ন করার জন্য কেবল আপনার নাম, মোবাইল নাম্বার এবং ডেলিভারি ঠিকানা সংগ্রহ করা হয়। এই তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করা হয় না।',
      },
      {
        heading: 'অর্ডার নিশ্চিতকরণ কল',
        body: 'আপনার প্রদত্ত মোবাইল নাম্বারটি শুধুমাত্র অর্ডার কনফার্মেশন ও কুরিয়ার ডেলিভারি সমন্বয়ের কাজে ব্যবহৃত হয়।',
      },
    ],
  },
  terms: {
    id: 'terms',
    title: 'শর্তাবলী ও নিয়মাবলী',
    subtitle: 'মধু কানন থেকে অর্ডার করার সাধারণ নির্দেশনা',
    points: [
      {
        heading: 'পণ্য যাচাই ও ডেলিভারি',
        body: 'ক্যাশ অন ডেলিভারিতে পার্সেল পাওয়ার পর ডেলিভারি ম্যানের সামনে জারের সিল ও প্যাকেজিং অক্ষত আছে কিনা দেখে মূল্য পরিশোধ করতে পারবেন।',
      },
      {
        heading: 'ডেলিভারি সময়সীমা',
        body: 'ঢাকার ভিতরে ২৪–৪৮ ঘণ্টা এবং ঢাকার বাইরে ২–৩ কার্যদিবসের মধ্যে ডেলিভারি সম্পন্ন করা হয়। প্রাকৃতিক দুর্যোগ বা হরতাল-অবরোধে সময় কিছুটা পরিবর্তন হতে পারে।',
      },
    ],
  },
  refund: {
    id: 'refund',
    title: 'রিটার্ন ও দ্বিগুণ মানিব্যাক গ্যারান্টি নীতি',
    subtitle: '১০০% ঝুঁকিমুক্ত কেনাকাটার নিশ্চয়তা',
    points: [
      {
        heading: '৭ দিনের সহজ রিটার্ন',
        body: 'পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে মধুর স্বাদ, ঘ্রাণ বা মান নিয়ে কোনো ধরনের অসন্তুষ্টি থাকলে আমাদের হেল্পলাইনে যোগাযোগ করে সম্পূর্ণ মূল্য ফেরত নিতে পারবেন।',
      },
      {
        heading: 'দ্বিগুণ ক্ষতিপূরণ গ্যারান্টি',
        body: 'স্বীকৃত ল্যাব পরীক্ষায় আমাদের মধুতে কৃত্রিম চিনি বা ভেজাল প্রমাণিত হলে মধুর সম্পূর্ণ মূল্য ফেরতের পাশাপাশি দ্বিগুণ ক্ষতিপূরণ প্রদান করা হবে।',
      },
    ],
  },
};
