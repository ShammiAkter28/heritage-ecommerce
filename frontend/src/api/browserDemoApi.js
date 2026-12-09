import { BD_DISTRICTS_BY_DIVISION, BD_POSTAL_CODE_BY_DISTRICT } from '../data/bdLocations.js';

const STORAGE_KEY = 'shammii_archive_gh_demo_v2';

const REGION_PRESETS = {
  BD: { name: 'Bangladesh', ipRegion: 'Dhaka, BD', defaultCurrency: 'BDT' },
  US: { name: 'United States', ipRegion: 'New York, US', defaultCurrency: 'USD' },
  GB: { name: 'United Kingdom', ipRegion: 'London, GB', defaultCurrency: 'GBP' },
  DE: { name: 'Germany / EU', ipRegion: 'Berlin, DE', defaultCurrency: 'EUR' },
  AE: { name: 'United Arab Emirates', ipRegion: 'Dubai, AE', defaultCurrency: 'USD' },
  JP: { name: 'Japan', ipRegion: 'Tokyo, JP', defaultCurrency: 'USD' },
  CA: { name: 'Canada', ipRegion: 'Toronto, CA', defaultCurrency: 'USD' },
  AU: { name: 'Australia', ipRegion: 'Sydney, AU', defaultCurrency: 'USD' }
};

const BD_DIVISIONS = new Set([
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Sylhet',
  'Rangpur',
  'Mymensingh'
]);

const PAYMENT_PROVIDERS = {
  BKASH: { provider: 'bKash Merchant Gateway', prefix: 'BKS', status: 'PAID' },
  NAGAD: { provider: 'Nagad Digital Payment', prefix: 'NGD', status: 'PAID' },
  ROCKET: { provider: 'DBBL Rocket Mobile Banking', prefix: 'RKT', status: 'PAID' },
  BD_CARD: { provider: 'SSLCommerz Bangladesh Card', prefix: 'SSL', status: 'PAID' },
  COD: { provider: 'Dhaka Heritage Courier COD', prefix: 'COD', status: 'PENDING_COD' }
};

const INITIAL_CATEGORIES = [
  {
    CATEGORY_ID: 1,
    NAME: 'Jamdani & Muslin',
    SLUG: 'jamdani-muslin',
    ORIGIN_REGION: 'Sonargaon & Rupganj, Narayanganj',
    DESCRIPTION: 'UNESCO-recognized handloom muslin woven along the Shitalakshya river with geometric floral motifs.',
    IMAGE_URL: '/images/jamdani-saree.jpg',
    DISPLAY_ORDER: 1
  },
  {
    CATEGORY_ID: 2,
    NAME: 'Nakshi Kantha',
    SLUG: 'nakshi-kantha',
    ORIGIN_REGION: 'Jamalpur & Jessore',
    DESCRIPTION: 'Heirloom running-stitch quilts embroidered by rural women collectives narrating folklore and riverine life.',
    IMAGE_URL: '/images/nakshi-kantha.jpg',
    DISPLAY_ORDER: 2
  },
  {
    CATEGORY_ID: 3,
    NAME: 'Rajshahi Silk',
    SLUG: 'rajshahi-silk',
    ORIGIN_REGION: 'Rajshahi & Chapainawabganj',
    DESCRIPTION: 'Lustrous mulberry and endi silk handwoven in northern Bengal with heritage zari borders.',
    IMAGE_URL: '/images/rajshahi-silk.svg',
    DISPLAY_ORDER: 3
  },
  {
    CATEGORY_ID: 4,
    NAME: 'Terracotta & Pottery',
    SLUG: 'terracotta-pottery',
    ORIGIN_REGION: 'Dhamrai & Bogura',
    DESCRIPTION: 'Hand-molded river clay vessels and architectural relief plaques inspired by Kantajew & Paharpur.',
    IMAGE_URL: '/images/terracotta-vase.svg',
    DISPLAY_ORDER: 4
  },
  {
    CATEGORY_ID: 5,
    NAME: 'Brass & Bell Metal',
    SLUG: 'brass-bell-metal',
    ORIGIN_REGION: 'Dhamrai & Islampur',
    DESCRIPTION: 'Lost-wax cast brass and kansa bell-metal pieces forged in centuries-old Dhamrai foundries.',
    IMAGE_URL: '/images/brass-lamp.jpg',
    DISPLAY_ORDER: 5
  },
  {
    CATEGORY_ID: 6,
    NAME: 'Cane & Shitalpati',
    SLUG: 'cane-shitalpati',
    ORIGIN_REGION: 'Sylhet & Barishal',
    DESCRIPTION: 'Hand-split murta cane cool mats and woven bamboo baskets crafted in the wetlands of Sylhet.',
    IMAGE_URL: '/images/shitalpati-mat.jpg',
    DISPLAY_ORDER: 6
  },
  {
    CATEGORY_ID: 7,
    NAME: 'Agro Herbs & Fresh Botanicals',
    SLUG: 'agro-herbs-botanicals',
    ORIGIN_REGION: 'Gazipur, Bogura & Chattogram Hills',
    DESCRIPTION: 'Sun-dried heritage botanical leaves, farm-fresh aloe vera, and hill-grown turmeric rhizomes harvested by Bangladeshi agro collectives.',
    IMAGE_URL: '/images/dried-moringa-leaves.jpg',
    DISPLAY_ORDER: 7
  },
  {
    CATEGORY_ID: 8,
    NAME: 'Agro Botanical & Spice Powders',
    SLUG: 'agro-botanical-powders',
    ORIGIN_REGION: 'Rajshahi, Kushtia & Rangpur',
    DESCRIPTION: 'Stone-milled superfood, herbal, and culinary powders — Moringa, Henna, Halud Turmeric, and Beetroot — crafted with zero fillers.',
    IMAGE_URL: '/images/moringa-powder.jpg',
    DISPLAY_ORDER: 8
  }
];

const INITIAL_PRODUCTS = [
  {
    PRODUCT_ID: 1,
    CATEGORY_ID: 1,
    CATEGORY_NAME: 'Jamdani & Muslin',
    CATEGORY_SLUG: 'jamdani-muslin',
    SKU: 'HRT-JAM-001',
    NAME: 'Dhakai 100-Count Panna Hajar Jamdani Saree',
    SLUG: 'dhakai-panna-hajar-jamdani-saree',
    ARTISAN_NAME: 'Ustad Abdul Karim Weaver Guild',
    HERITAGE_ORIGIN: 'Noapara, Rupganj, Narayanganj',
    CRAFT_ERA: '17th Century Mughal Court Lineage',
    STORY: 'Woven over 45 days on a traditional pit loom beside the Shitalakshya river, this 100-count cotton Jamdani carries interlocking Panna Hajar ("thousand emeralds") motifs inlaid by hand with supplementary weft threads.',
    MATERIAL: '100-count handspun Egyptian & Phuti Karpas blend cotton, gold zari border',
    DIMENSIONS: '5.5 meters × 1.18 meters (with blouse piece)',
    PRICE_BDT: 24500,
    COMPARE_AT_BDT: 28000,
    STOCK_QTY: 6,
    IMAGE_URL: '/images/jamdani-saree.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 2,
    CATEGORY_ID: 2,
    CATEGORY_NAME: 'Nakshi Kantha',
    CATEGORY_SLUG: 'nakshi-kantha',
    SKU: 'HRT-NAK-002',
    NAME: 'Jamalpur Lotus Mandala Nakshi Kantha Throw',
    SLUG: 'jamalpur-lotus-mandala-nakshi-kantha',
    ARTISAN_NAME: 'Suraiya Begum Collective',
    HERITAGE_ORIGIN: 'Melandaha, Jamalpur',
    CRAFT_ERA: '19th Century Rural Bengal Folk Craft',
    STORY: 'Layered vintage cotton cloths joined with thousands of concentric running stitches in crimson, indigo, and saffron threads. Each lotus petal encodes blessings of harvest abundance and river serenity.',
    MATERIAL: '100% layered heirloom cotton with hand-dyed embroidery thread',
    DIMENSIONS: '225 cm × 150 cm',
    PRICE_BDT: 9800,
    COMPARE_AT_BDT: 11500,
    STOCK_QTY: 12,
    IMAGE_URL: '/images/nakshi-kantha.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 3,
    CATEGORY_ID: 3,
    CATEGORY_NAME: 'Rajshahi Silk',
    CATEGORY_SLUG: 'rajshahi-silk',
    SKU: 'HRT-SLK-003',
    NAME: 'Rajshahi Balaka Mulberry Silk Dupatta & Stole',
    SLUG: 'rajshahi-balaka-mulberry-silk',
    ARTISAN_NAME: 'Sopura Silk Artisans Co-op',
    HERITAGE_ORIGIN: 'Boalia, Rajshahi',
    CRAFT_ERA: '18th Century Silk Trade Heritage',
    STORY: 'Reeled from locally cultivated mulberry cocoons in Rajshahi and dyed in deep Padma terracotta and antique gold. Soft drape with woven temple-spire pallu.',
    MATERIAL: '100% pure Rajshahi mulberry silk with handwoven zari borders',
    DIMENSIONS: '2.4 meters × 0.9 meters',
    PRICE_BDT: 7200,
    COMPARE_AT_BDT: 8400,
    STOCK_QTY: 15,
    IMAGE_URL: '/images/rajshahi-silk.svg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 4,
    CATEGORY_ID: 4,
    CATEGORY_NAME: 'Terracotta & Pottery',
    CATEGORY_SLUG: 'terracotta-pottery',
    SKU: 'HRT-TER-004',
    NAME: 'Paharpur Relief Hand-Carved Terracotta Amphora',
    SLUG: 'paharpur-relief-terracotta-amphora',
    ARTISAN_NAME: 'Pal Para Pottery Studio',
    HERITAGE_ORIGIN: 'Dhamrai, Dhaka District, Bangladesh',
    CRAFT_ERA: 'Pala Dynasty 8th Century Inspiration',
    STORY: 'Thrown from mineral-rich alluvial clay and carved while leather-hard with lotus-scroll motifs echoing the terracotta plaques of Somapura Mahavihara in Paharpur.',
    MATERIAL: 'Kiln-fired alluvial Bengal terracotta clay, natural mineral slip',
    DIMENSIONS: '38 cm height × 24 cm diameter',
    PRICE_BDT: 4600,
    COMPARE_AT_BDT: 5200,
    STOCK_QTY: 9,
    IMAGE_URL: '/images/terracotta-vase.svg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 5,
    CATEGORY_ID: 5,
    CATEGORY_NAME: 'Brass & Bell Metal',
    CATEGORY_SLUG: 'brass-bell-metal',
    SKU: 'HRT-BRS-005',
    NAME: 'Dhamrai Lost-Wax Cast Brass Pradip Oil Lamp',
    SLUG: 'dhamrai-lost-wax-brass-pradip',
    ARTISAN_NAME: 'Sukanta Banik Foundry',
    HERITAGE_ORIGIN: 'Rathkhola, Dhamrai',
    CRAFT_ERA: '200-Year Dhamrai Bronze Casting Guild',
    STORY: 'Created using the ancient Madhuchista Vidhana (lost-wax) technique, where beeswax threads are sculpted over a clay core before molten brass is poured and hand-burnished.',
    MATERIAL: 'Solid antique-finish cast brass',
    DIMENSIONS: '32 cm height × 16 cm base',
    PRICE_BDT: 6400,
    COMPARE_AT_BDT: 7500,
    STOCK_QTY: 8,
    IMAGE_URL: '/images/brass-lamp.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 6,
    CATEGORY_ID: 6,
    CATEGORY_NAME: 'Cane & Shitalpati',
    CATEGORY_SLUG: 'cane-shitalpati',
    SKU: 'HRT-SHP-006',
    NAME: 'Sylhet UNESCO Shitalpati Geometric Cool Mat',
    SLUG: 'sylhet-shitalpati-cool-mat',
    ARTISAN_NAME: 'Balaganj Patikar Guild',
    HERITAGE_ORIGIN: 'Balaganj, Sylhet',
    CRAFT_ERA: 'UNESCO Intangible Cultural Heritage (2017)',
    STORY: 'Woven from ultra-fine strips of green murta cane soaked in haor waters, producing a naturally cooling glossy mat adorned with traditional diamond and river-wave patterns.',
    MATERIAL: 'Hand-split natural murta (Schumannianthus dichotomus) cane',
    DIMENSIONS: '210 cm × 135 cm',
    PRICE_BDT: 5500,
    COMPARE_AT_BDT: 6200,
    STOCK_QTY: 10,
    IMAGE_URL: '/images/shitalpati-mat.jpg',
    IS_FEATURED: 0
  },
  {
    PRODUCT_ID: 7,
    CATEGORY_ID: 1,
    CATEGORY_NAME: 'Jamdani & Muslin',
    CATEGORY_SLUG: 'jamdani-muslin',
    SKU: 'HRT-JAM-007',
    NAME: 'Sonargaon Ivory & Indigo Jamdani Panjabi Fabric',
    SLUG: 'sonargaon-ivory-indigo-jamdani-panjabi',
    ARTISAN_NAME: 'Master Weaver Rafiqul Islam',
    HERITAGE_ORIGIN: 'Sonargaon, Narayanganj',
    CRAFT_ERA: 'Bengal Sultanate Loom Tradition',
    STORY: 'Crisp unbleached ivory handloom cotton embellished with deep natural-indigo Jamdani bootis, tailored as an unstitched heirloom length for ceremonial wear.',
    MATERIAL: '80-count handloom cotton with natural indigo weft motifs',
    DIMENSIONS: '3.25 meters × 1.12 meters',
    PRICE_BDT: 8900,
    COMPARE_AT_BDT: null,
    STOCK_QTY: 11,
    IMAGE_URL: '/images/jamdani-panjabi.jpg',
    IS_FEATURED: 0
  },
  {
    PRODUCT_ID: 8,
    CATEGORY_ID: 5,
    CATEGORY_NAME: 'Brass & Bell Metal',
    CATEGORY_SLUG: 'brass-bell-metal',
    SKU: 'HRT-BRS-008',
    NAME: 'Islampur Hand-Beaten Kansa Royal Dining Thali Set',
    SLUG: 'islampur-kansa-royal-dining-set',
    ARTISAN_NAME: 'Kansa Shilpi Samiti',
    HERITAGE_ORIGIN: 'Islampur, Jamalpur',
    CRAFT_ERA: '300-Year Bell Metal Forging Craft',
    STORY: 'Hammered over wood-fired anvils from resonant bell-metal alloy (copper and tin), featuring a central engraved platter, two bowls, and a fluted goblet.',
    MATERIAL: 'Traditional 78:22 copper-tin bell metal (Kansa)',
    DIMENSIONS: '34 cm platter + 2 bowls + 1 tumbler',
    PRICE_BDT: 11200,
    COMPARE_AT_BDT: 12800,
    STOCK_QTY: 5,
    IMAGE_URL: '/images/kansa-thali.jpg',
    IS_FEATURED: 0
  },
  {
    PRODUCT_ID: 9,
    CATEGORY_ID: 7,
    CATEGORY_NAME: 'Agro Herbs & Fresh Botanicals',
    CATEGORY_SLUG: 'agro-herbs-botanicals',
    SKU: 'HRT-AGR-009',
    NAME: 'Dried Moringa Leaves',
    SLUG: 'dried-moringa-leaves',
    ARTISAN_NAME: 'Barendra Green Agro Collective',
    HERITAGE_ORIGIN: 'Shibganj, Bogura',
    CRAFT_ERA: 'Traditional Sajna Botanical Harvest',
    STORY: 'Shade-dried tender Moringa oleifera (Sajna) leaves harvested at dawn in northern Bengal to preserve chlorophyll, antioxidants, and natural mineral potency for herbal infusions.',
    MATERIAL: '100% pure shade-dried whole Moringa oleifera leaves',
    DIMENSIONS: '250g airtight kraft pouch',
    PRICE_BDT: 480,
    COMPARE_AT_BDT: 580,
    STOCK_QTY: 35,
    IMAGE_URL: '/images/dried-moringa-leaves.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 10,
    CATEGORY_ID: 8,
    CATEGORY_NAME: 'Agro Botanical & Spice Powders',
    CATEGORY_SLUG: 'agro-botanical-powders',
    SKU: 'HRT-AGR-010',
    NAME: 'Moringa Powder',
    SLUG: 'moringa-powder',
    ARTISAN_NAME: 'Padma Organic Millers Co-op',
    HERITAGE_ORIGIN: 'Paba, Rajshahi',
    CRAFT_ERA: 'Cold-Milled Superfood Tradition',
    STORY: 'Finely micro-milled from shade-dried Rajshahi moringa leaves at low temperature so smoothies, broths, and wellness blends retain vibrant emerald color and rich plant protein.',
    MATERIAL: '100% pure cold-milled Moringa leaf powder',
    DIMENSIONS: '200g glass jar / zip pouch',
    PRICE_BDT: 650,
    COMPARE_AT_BDT: 780,
    STOCK_QTY: 40,
    IMAGE_URL: '/images/moringa-powder.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 11,
    CATEGORY_ID: 7,
    CATEGORY_NAME: 'Agro Herbs & Fresh Botanicals',
    CATEGORY_SLUG: 'agro-herbs-botanicals',
    SKU: 'HRT-AGR-011',
    NAME: 'Dried Henna Leaves',
    SLUG: 'dried-henna-leaves',
    ARTISAN_NAME: 'Sonali Mehendi Growers Guild',
    HERITAGE_ORIGIN: 'Kapasia, Gazipur',
    CRAFT_ERA: 'Centuries-Old Bengal Mehendi Heritage',
    STORY: 'Sun-cured Lawsonia inermis leaves cultivated in Gazipur red-soil orchards, hand-sorted free of stems for traditional herbal hair conditioning and bridal paste preparation.',
    MATERIAL: '100% natural sun-dried whole Henna leaves',
    DIMENSIONS: '250g moisture-sealed pack',
    PRICE_BDT: 420,
    COMPARE_AT_BDT: 500,
    STOCK_QTY: 30,
    IMAGE_URL: '/images/dried-henna-leaves.jpg',
    IS_FEATURED: 0
  },
  {
    PRODUCT_ID: 12,
    CATEGORY_ID: 8,
    CATEGORY_NAME: 'Agro Botanical & Spice Powders',
    CATEGORY_SLUG: 'agro-botanical-powders',
    SKU: 'HRT-AGR-012',
    NAME: 'Henna Powder',
    SLUG: 'henna-powder',
    ARTISAN_NAME: 'Kushtia Botanical Mill',
    HERITAGE_ORIGIN: 'Bheramara, Kushtia',
    CRAFT_ERA: 'Triple-Sifted Bengal Mehendi Craft',
    STORY: 'Triple-sifted through fine muslin cloth from fresh-crop Bangladeshi henna leaves, delivering smooth, dye-rich paste with deep natural lawsone stain and zero chemical additives.',
    MATERIAL: '100% triple-sifted organic Henna leaf powder',
    DIMENSIONS: '250g resealable heritage tin',
    PRICE_BDT: 520,
    COMPARE_AT_BDT: 620,
    STOCK_QTY: 38,
    IMAGE_URL: '/images/henna-powder.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 13,
    CATEGORY_ID: 7,
    CATEGORY_NAME: 'Agro Herbs & Fresh Botanicals',
    CATEGORY_SLUG: 'agro-herbs-botanicals',
    SKU: 'HRT-AGR-013',
    NAME: 'Aloe Vera Leaf',
    SLUG: 'aloe-vera-leaf',
    ARTISAN_NAME: 'Natore Medicinal Plant Guild',
    HERITAGE_ORIGIN: 'Luxmipur, Natore',
    CRAFT_ERA: 'Bangladeshi Medicinal Flora Belt',
    STORY: 'Thick, mature, gel-rich Aloe barbadensis leaves cut fresh to order in Natore — Bangladesh’s renowned medicinal herb capital — ideal for raw skincare, hair masks, and cooling drinks.',
    MATERIAL: 'Freshly harvested whole organic Aloe Vera leaves',
    DIMENSIONS: '1 kg bundle (2–3 thick leaves)',
    PRICE_BDT: 260,
    COMPARE_AT_BDT: 320,
    STOCK_QTY: 45,
    IMAGE_URL: '/images/aloe-vera-leaf.jpg',
    IS_FEATURED: 0
  },
  {
    PRODUCT_ID: 14,
    CATEGORY_ID: 7,
    CATEGORY_NAME: 'Agro Herbs & Fresh Botanicals',
    CATEGORY_SLUG: 'agro-herbs-botanicals',
    SKU: 'HRT-AGR-014',
    NAME: 'Fresh Turmeric',
    SLUG: 'fresh-turmeric',
    ARTISAN_NAME: 'Chittagong Hill Agro Co-op',
    HERITAGE_ORIGIN: 'Dighinala, Khagrachari',
    CRAFT_ERA: 'High-Curcumin Hill Terrace Farming',
    STORY: 'Plump, aromatic raw Pahari Halud rhizomes grown in mineral-rich Khagrachari hill soil without synthetic pesticides, prized for golden wellness shots and traditional Bengali curries.',
    MATERIAL: 'Freshly dug raw organic hill turmeric rhizomes',
    DIMENSIONS: '500g breathable jute pack',
    PRICE_BDT: 340,
    COMPARE_AT_BDT: 400,
    STOCK_QTY: 50,
    IMAGE_URL: '/images/fresh-turmeric.jpg',
    IS_FEATURED: 0
  },
  {
    PRODUCT_ID: 15,
    CATEGORY_ID: 8,
    CATEGORY_NAME: 'Agro Botanical & Spice Powders',
    CATEGORY_SLUG: 'agro-botanical-powders',
    SKU: 'HRT-AGR-015',
    NAME: 'Turmeric Powder',
    SLUG: 'turmeric-powder',
    ARTISAN_NAME: 'Khagrachari Spice Artisans',
    HERITAGE_ORIGIN: 'Matiranga, Khagrachari',
    CRAFT_ERA: 'Sun-Cured High-Curcumin Milling',
    STORY: 'Prepared by boiling, sun-drying, and stone-grinding single-origin Pahari Halud roots for high curcumin content, earthy fragrance, and rich golden hue in every pinch.',
    MATERIAL: '100% pure single-origin hill turmeric powder',
    DIMENSIONS: '250g airtight glass jar',
    PRICE_BDT: 450,
    COMPARE_AT_BDT: 540,
    STOCK_QTY: 42,
    IMAGE_URL: '/images/turmeric-powder.jpg',
    IS_FEATURED: 1
  },
  {
    PRODUCT_ID: 16,
    CATEGORY_ID: 8,
    CATEGORY_NAME: 'Agro Botanical & Spice Powders',
    CATEGORY_SLUG: 'agro-botanical-powders',
    SKU: 'HRT-AGR-016',
    NAME: 'Beetroot Powder',
    SLUG: 'beetroot-powder',
    ARTISAN_NAME: 'Teesta Valley Agro Works',
    HERITAGE_ORIGIN: 'Gangachara, Rangpur',
    CRAFT_ERA: 'Low-Heat Dehydrated Root Craft',
    STORY: 'Slow-dehydrated Rangpur winter beetroots ground into a silky ruby-crimson powder packed with natural nitrates and betalains for smoothies, natural baking tints, and wellness lattes.',
    MATERIAL: '100% pure dehydrated red beetroot powder',
    DIMENSIONS: '200g UV-protected pouch',
    PRICE_BDT: 720,
    COMPARE_AT_BDT: 850,
    STOCK_QTY: 32,
    IMAGE_URL: '/images/beetroot-powder.jpg',
    IS_FEATURED: 0
  }
];

function createInitialCouriers() {
  return [
    { COURIER_ID: 1, NAME: 'Steadfast Courier', CODE: 'STEADFAST', BASE_CHARGE_BDT: 80, SUPPORTS_COD: 1, IS_ACTIVE: 1 },
    { COURIER_ID: 2, NAME: 'Pathao Courier', CODE: 'PATHAO', BASE_CHARGE_BDT: 90, SUPPORTS_COD: 1, IS_ACTIVE: 1 },
    { COURIER_ID: 3, NAME: 'RedX Express', CODE: 'REDX', BASE_CHARGE_BDT: 120, SUPPORTS_COD: 1, IS_ACTIVE: 1 },
    { COURIER_ID: 4, NAME: 'Sundarban Courier Service', CODE: 'SUNDARBAN', BASE_CHARGE_BDT: 150, SUPPORTS_COD: 0, IS_ACTIVE: 1 }
  ];
}

function createInitialZones() {
  let zoneId = 1;
  const rows = [];
  for (const [division, districts] of Object.entries(BD_DISTRICTS_BY_DIVISION)) {
    for (const district of districts) {
      const isDhakaMetro = division === 'Dhaka' && district === 'Dhaka';
      rows.push({
        ZONE_ID: zoneId++,
        DIVISION: division,
        DISTRICT: district,
        POSTAL_CODE: BD_POSTAL_CODE_BY_DISTRICT[district] || '1000',
        COURIER_ID: isDhakaMetro ? 1 : 3,
        DELIVERY_CHARGE_BDT: isDhakaMetro ? 80 : 150,
        FREE_OVER_BDT: 15000,
        POLICY_NOTE: isDhakaMetro ? 'Dhaka Metro Same/Next-Day Zone' : 'Nationwide Bangladesh Zone',
        IS_ACTIVE: 1
      });
    }
  }
  return rows;
}

function createInitialStore() {
  return {
    session: {
      sessionToken: `gh_${Math.random().toString(36).slice(2, 14)}`,
      countryCode: 'BD',
      viewCurrency: 'BDT',
      otpVerified: false,
      emailVerified: false,
      phoneVerified: false,
      user: null
    },
    users: [
      {
        USER_ID: 1,
        FULL_NAME: 'Farhana Rahman',
        EMAIL: 'farhana@dhakaheritage.bd',
        PHONE: '01711223344',
        EMAIL_VERIFIED: 1,
        PHONE_VERIFIED: 1,
        COUNTRY_CODE: 'BD',
        ROLE: 'CUSTOMER'
      }
    ],
    otps: [],
    products: INITIAL_PRODUCTS.map((p) => ({ ...p, IS_ACTIVE: 1 })),
    couriers: createInitialCouriers(),
    zones: createInitialZones(),
    cartItems: [],
    addresses: [
      {
        ADDRESS_ID: 1,
        RECIPIENT_NAME: 'Farhana Rahman',
        PHONE: '01711223344',
        DIVISION: 'Dhaka',
        DISTRICT: 'Dhaka',
        POSTAL_CODE: '1212',
        STREET_ADDRESS: 'House 18, Road 71, Gulshan 2',
        COUNTRY_CODE: 'BD',
        IS_DEFAULT: 1
      }
    ],
    orders: [],
    nextId: 200
  };
}

function loadStore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && parsed.products.length >= 1) {
        if (!Array.isArray(parsed.couriers)) parsed.couriers = createInitialCouriers();
        if (!Array.isArray(parsed.zones)) parsed.zones = createInitialZones();
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local state
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function apiError(status, message, extra = {}) {
  const err = new Error(message);
  err.status = status;
  err.data = { error: message, ...extra };
  return err;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidBdPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '');
  return /^(\+?880|0)1[3-9]\d{8}$/.test(cleaned);
}

function normalizeBdPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '');
  if (cleaned.startsWith('+880')) return '0' + cleaned.slice(4);
  if (cleaned.startsWith('880')) return '0' + cleaned.slice(3);
  return cleaned;
}

function isValidOtpPhone(phoneRaw, countryCode = 'BD') {
  const cleaned = String(phoneRaw || '').replace(/[\s()-]/g, '');
  if (isValidBdPhone(cleaned)) return true;
  return countryCode !== 'BD' && /^\+?[1-9]\d{6,14}$/.test(cleaned);
}

function normalizeOtpPhone(phoneRaw, countryCode = 'BD') {
  const cleaned = String(phoneRaw || '').replace(/[\s()-]/g, '');
  if (!cleaned) return '';
  if (isValidBdPhone(cleaned)) return normalizeBdPhone(cleaned);
  if (countryCode !== 'BD' && /^\+?[1-9]\d{6,14}$/.test(cleaned)) {
    return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  }
  return cleaned;
}

function calculateShippingBdt(subtotalBdt, division = 'Dhaka') {
  if (subtotalBdt <= 0) return 0;
  if (subtotalBdt >= 15000) return 0;
  return division === 'Dhaka' ? 80 : 150;
}

function buildCartPayload(store) {
  let itemCount = 0;
  let subtotalBdt = 0;
  const items = store.cartItems.map((ci) => {
    const p = store.products.find((prod) => prod.PRODUCT_ID === ci.PRODUCT_ID);
    const price = p ? p.PRICE_BDT : ci.UNIT_PRICE_BDT;
    itemCount += ci.QUANTITY;
    subtotalBdt += ci.QUANTITY * price;
    return {
      CART_ITEM_ID: ci.CART_ITEM_ID,
      PRODUCT_ID: ci.PRODUCT_ID,
      QUANTITY: ci.QUANTITY,
      UNIT_PRICE_BDT: ci.UNIT_PRICE_BDT,
      NAME: p?.NAME || ci.NAME,
      SLUG: p?.SLUG || ci.SLUG,
      SKU: p?.SKU || ci.SKU,
      IMAGE_URL: p?.IMAGE_URL || ci.IMAGE_URL,
      HERITAGE_ORIGIN: p?.HERITAGE_ORIGIN || ci.HERITAGE_ORIGIN,
      STOCK_QTY: p?.STOCK_QTY ?? 10,
      CURRENT_PRICE_BDT: price
    };
  });
  return {
    cartId: items.length > 0 ? 1 : null,
    items,
    itemCount,
    subtotalBdt,
    canPurchase: store.session.countryCode === 'BD',
    countryCode: store.session.countryCode,
    shippingEstimateInsideDhaka: calculateShippingBdt(subtotalBdt, 'Dhaka'),
    shippingEstimateOutsideDhaka: calculateShippingBdt(subtotalBdt, 'Chattogram')
  };
}

function buildSessionPayload(store) {
  const s = store.session;
  const preset = REGION_PRESETS[s.countryCode] || { name: s.countryCode, ipRegion: `${s.countryCode} International`, defaultCurrency: 'USD' };
  const cart = buildCartPayload(store);
  return {
    sessionToken: s.sessionToken,
    countryCode: s.countryCode,
    countryName: preset.name,
    viewCurrency: s.viewCurrency || preset.defaultCurrency,
    ipRegion: preset.ipRegion,
    canPurchase: s.countryCode === 'BD',
    otpVerified: Boolean(s.otpVerified),
    emailVerified: Boolean(s.emailVerified || s.user?.EMAIL_VERIFIED),
    phoneVerified: Boolean(s.phoneVerified || s.user?.PHONE_VERIFIED),
    bdOnlyPolicy: { worldwideBrowse: true, cartAndPurchaseCountry: 'BD', currency: 'BDT' },
    user: s.user,
    cartSummary: { itemCount: cart.itemCount, subtotalBdt: cart.subtotalBdt }
  };
}

function ensureBd(store, extraCountry = 'BD') {
  const eff = String(extraCountry || store.session.countryCode).trim().toUpperCase();
  if (store.session.countryCode !== 'BD' || eff !== 'BD') {
    throw apiError(
      403,
      'Worldwide visitors can explore the entire heritage showcase, while Add to Cart and Purchasing are exclusively enabled within Bangladesh (BD).',
      { code: 'BD_ONLY_RESTRICTION', currentCountry: store.session.countryCode, requestedDeliveryCountry: eff }
    );
  }
}

export async function handleBrowserDemoApi(path, options = {}) {
  const store = loadStore();
  const method = String(options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const url = new URL(path, 'https://demo.local');
  const pathname = url.pathname;

  if (method === 'GET' && pathname === '/api/session') {
    return buildSessionPayload(store);
  }

  if (method === 'POST' && pathname === '/api/session/region') {
    const nextCountry = String(body.countryCode || 'BD').trim().toUpperCase().slice(0, 2);
    const preset = REGION_PRESETS[nextCountry] || { name: nextCountry, defaultCurrency: nextCountry === 'BD' ? 'BDT' : 'USD' };
    store.session.countryCode = nextCountry;
    store.session.viewCurrency = String(body.viewCurrency || preset.defaultCurrency).toUpperCase();
    saveStore(store);
    return buildSessionPayload(store);
  }

  if (method === 'POST' && pathname === '/api/auth/otp/request') {
    const email = String(body.email || '').trim().toLowerCase();
    const countryCode = String(body.countryCode || store.session.countryCode || 'BD').trim().toUpperCase().slice(0, 2);
    const rawPhone = String(body.phone || '').trim();
    const fullName = String(body.fullName || '').trim();
    if (!isValidEmail(email)) throw apiError(400, 'Please enter a valid email address.');
    if (!isValidOtpPhone(rawPhone, countryCode)) {
      throw apiError(
        400,
        countryCode === 'BD'
          ? 'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).'
          : 'Please enter a valid phone number (e.g. 017XXXXXXXX or +14155550199).'
      );
    }
    if (fullName.length < 2) throw apiError(400, 'Please enter your full name (min 2 characters).');

    const phone = normalizeOtpPhone(rawPhone, countryCode);
    const preset = REGION_PRESETS[countryCode];
    if (preset) {
      store.session.countryCode = countryCode;
      store.session.viewCurrency = preset.defaultCurrency;
    }

    const emailOtp = String(Math.floor(100000 + Math.random() * 900000));
    const phoneOtp = String(Math.floor(100000 + Math.random() * 900000));
    const challengeId = store.nextId++;
    store.otps.push({
      challengeId,
      fullName,
      email,
      phone,
      emailOtp,
      phoneOtp,
      emailVerified: false,
      phoneVerified: false,
      expiresAt: Date.now() + 10 * 60 * 1000
    });
    saveStore(store);

    const [local, domain] = email.split('@');
    return {
      challengeId,
      email,
      phone,
      maskedEmail: `${local.slice(0, 2)}***@${domain}`,
      maskedPhone: `${phone.slice(0, 3)}****${phone.slice(-4)}`,
      expiresInSeconds: 600,
      channelStatus: { emailVerified: false, phoneVerified: false },
      devOtpPreview: { emailOtp, phoneOtp },
      message: '6-digit verification OTPs sent to your email and phone number.'
    };
  }

  if (method === 'POST' && pathname === '/api/auth/otp/verify') {
    const ch = store.otps.find((o) => o.challengeId === Number(body.challengeId));
    if (!ch || ch.expiresAt <= Date.now()) {
      throw apiError(400, 'OTP challenge expired or invalid. Please request a new OTP.');
    }
    const errors = [];
    if (!ch.emailVerified) {
      if (String(body.emailOtp || '').trim() === ch.emailOtp) ch.emailVerified = true;
      else errors.push('Invalid Email OTP');
    }
    if (!ch.phoneVerified) {
      if (String(body.phoneOtp || '').trim() === ch.phoneOtp) ch.phoneVerified = true;
      else errors.push('Invalid Phone OTP');
    }
    saveStore(store);
    if (errors.length > 0) {
      throw apiError(400, `${errors.join(' & ')}.`, {
        channelStatus: { emailVerified: ch.emailVerified, phoneVerified: ch.phoneVerified }
      });
    }

    let user = store.users.find((u) => u.EMAIL === ch.email);
    if (!user) {
      user = {
        USER_ID: store.nextId++,
        FULL_NAME: ch.fullName,
        EMAIL: ch.email,
        PHONE: ch.phone,
        EMAIL_VERIFIED: 1,
        PHONE_VERIFIED: 1,
        COUNTRY_CODE: store.session.countryCode,
        ROLE: 'CUSTOMER'
      };
      store.users.push(user);
    } else {
      user.FULL_NAME = ch.fullName || user.FULL_NAME;
      user.PHONE = ch.phone;
      user.EMAIL_VERIFIED = 1;
      user.PHONE_VERIFIED = 1;
    }

    store.session.otpVerified = true;
    store.session.emailVerified = true;
    store.session.phoneVerified = true;
    store.session.user = user;
    saveStore(store);

    return {
      verificationComplete: true,
      channelStatus: { emailVerified: true, phoneVerified: true },
      ...buildSessionPayload(store)
    };
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    store.session.otpVerified = false;
    store.session.emailVerified = false;
    store.session.phoneVerified = false;
    store.session.user = null;
    store.session.sessionToken = `gh_${Math.random().toString(36).slice(2, 14)}`;
    saveStore(store);
    return buildSessionPayload(store);
  }

  if (method === 'GET' && pathname === '/api/categories') {
    return {
      categories: INITIAL_CATEGORIES.map((c) => ({
        ...c,
        PRODUCT_COUNT: store.products.filter((p) => p.CATEGORY_ID === c.CATEGORY_ID && p.IS_ACTIVE !== 0).length
      }))
    };
  }

  if (method === 'GET' && pathname === '/api/products') {
    const category = url.searchParams.get('category');
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const list = store.products.filter((p) => {
      if (p.IS_ACTIVE === 0) return false;
      if (category && category !== 'all' && p.CATEGORY_SLUG !== category) return false;
      if (q) {
        const hay = `${p.NAME} ${p.ARTISAN_NAME} ${p.HERITAGE_ORIGIN} ${p.STORY} ${p.CATEGORY_NAME}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return { products: list };
  }

  if (method === 'GET' && pathname.startsWith('/api/products/')) {
    const slug = decodeURIComponent(pathname.slice('/api/products/'.length));
    const product = store.products.find((p) => p.SLUG === slug && p.IS_ACTIVE !== 0);
    if (!product) throw apiError(404, 'Heritage piece not found.');
    return { product };
  }

  if (method === 'GET' && pathname === '/api/cart') {
    return buildCartPayload(store);
  }

  if (method === 'POST' && pathname === '/api/cart/items') {
    ensureBd(store, body.countryCode || 'BD');
    const prod = store.products.find((p) => p.PRODUCT_ID === Number(body.productId));
    if (!prod) throw apiError(404, 'Product not found.');
    const qty = Math.max(1, Math.min(20, Number(body.quantity || 1)));
    const existing = store.cartItems.find((i) => i.PRODUCT_ID === prod.PRODUCT_ID);
    const nextQty = (existing ? existing.QUANTITY : 0) + qty;
    if (nextQty > prod.STOCK_QTY) throw apiError(409, `Only ${prod.STOCK_QTY} piece(s) remaining in stock.`);
    if (existing) existing.QUANTITY = nextQty;
    else {
      store.cartItems.push({
        CART_ITEM_ID: store.nextId++,
        PRODUCT_ID: prod.PRODUCT_ID,
        QUANTITY: qty,
        UNIT_PRICE_BDT: prod.PRICE_BDT,
        NAME: prod.NAME,
        SLUG: prod.SLUG,
        SKU: prod.SKU,
        IMAGE_URL: prod.IMAGE_URL,
        HERITAGE_ORIGIN: prod.HERITAGE_ORIGIN
      });
    }
    saveStore(store);
    return { message: `${prod.NAME} added to your Bangladesh cart.`, cart: buildCartPayload(store) };
  }

  if (method === 'PATCH' && pathname.startsWith('/api/cart/items/')) {
    ensureBd(store);
    const itemId = Number(pathname.slice('/api/cart/items/'.length));
    const qty = Number(body.quantity);
    if (qty <= 0) {
      store.cartItems = store.cartItems.filter((i) => i.CART_ITEM_ID !== itemId);
    } else {
      const item = store.cartItems.find((i) => i.CART_ITEM_ID === itemId);
      if (item) item.QUANTITY = qty;
    }
    saveStore(store);
    return { cart: buildCartPayload(store) };
  }

  if (method === 'DELETE' && pathname.startsWith('/api/cart/items/')) {
    ensureBd(store);
    const itemId = Number(pathname.slice('/api/cart/items/'.length));
    store.cartItems = store.cartItems.filter((i) => i.CART_ITEM_ID !== itemId);
    saveStore(store);
    return { cart: buildCartPayload(store) };
  }

  if (method === 'GET' && pathname === '/api/addresses') {
    return { addresses: store.addresses };
  }

  if (method === 'POST' && pathname === '/api/checkout') {
    ensureBd(store, body.deliveryCountryCode || 'BD');
    const cart = buildCartPayload(store);
    if (cart.items.length === 0) throw apiError(400, 'Your Bangladesh shopping cart is empty.');

    const pm = String(body.paymentMethod || '').toUpperCase();
    const providerMeta = PAYMENT_PROVIDERS[pm];
    if (!providerMeta) throw apiError(400, 'Select a valid Bangladesh payment method.');

    const addr = body.address || {};
    if (!BD_DIVISIONS.has(addr.division)) throw apiError(400, 'Select one of the 8 Bangladesh divisions.');
    if (!isValidBdPhone(addr.phone)) throw apiError(400, 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).');
    if (!/^\d{4}$/.test(String(addr.postalCode || ''))) throw apiError(400, 'Enter a 4-digit Bangladesh postal code.');

    const zonePolicy = store.zones.find(
      (z) => z.DIVISION.toLowerCase() === String(addr.division || '').toLowerCase() &&
             z.DISTRICT.toLowerCase() === String(addr.district || '').toLowerCase()
    );
    if (zonePolicy && !zonePolicy.IS_ACTIVE) {
      throw apiError(400, `Delivery to ${addr.district}, ${addr.division} is currently inactive by admin delivery policy.`);
    }

    const subtotal = cart.subtotalBdt;
    const shipping = zonePolicy
      ? (zonePolicy.FREE_OVER_BDT && subtotal >= zonePolicy.FREE_OVER_BDT ? 0 : Number(zonePolicy.DELIVERY_CHARGE_BDT || 0))
      : calculateShippingBdt(subtotal, addr.division);
    const total = subtotal + shipping;
    const orderNumber = `HRT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const gatewayRef = `${providerMeta.prefix}-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;

    for (const ci of cart.items) {
      const prod = store.products.find((p) => p.PRODUCT_ID === ci.PRODUCT_ID);
      if (prod) prod.STOCK_QTY = Math.max(0, prod.STOCK_QTY - ci.QUANTITY);
    }

    const order = {
      ORDER_ID: store.nextId++,
      ORDER_NUMBER: orderNumber,
      DELIVERY_COUNTRY_CODE: 'BD',
      SUBTOTAL_BDT: subtotal,
      SHIPPING_FEE_BDT: shipping,
      TOTAL_BDT: total,
      CURRENCY: 'BDT',
      ORDER_STATUS: 'CONFIRMED',
      PAYMENT_METHOD: pm,
      GATEWAY_PROVIDER: providerMeta.provider,
      GATEWAY_REF: gatewayRef,
      PAYMENT_STATUS: providerMeta.status,
      shippingAddress: {
        RECIPIENT_NAME: addr.recipientName,
        PHONE: normalizeBdPhone(addr.phone),
        DIVISION: addr.division,
        DISTRICT: addr.district,
        POSTAL_CODE: addr.postalCode,
        STREET_ADDRESS: addr.streetAddress,
        COUNTRY_CODE: 'BD'
      },
      items: cart.items.map((ci) => ({
        PRODUCT_NAME: ci.NAME,
        SKU: ci.SKU,
        QUANTITY: ci.QUANTITY,
        LINE_TOTAL_BDT: ci.QUANTITY * ci.CURRENT_PRICE_BDT
      }))
    };

    store.orders.unshift(order);
    store.cartItems = [];
    saveStore(store);

    return {
      message: 'Order confirmed for Bangladesh delivery.',
      order,
      items: order.items,
      transaction: {
        GATEWAY_PROVIDER: providerMeta.provider,
        PAYMENT_METHOD: pm,
        GATEWAY_REF: gatewayRef,
        PAYMENT_STATUS: providerMeta.status
      }
    };
  }

  if (method === 'GET' && pathname === '/api/orders') {
    return { orders: store.orders };
  }

  const hydrateZone = (z) => {
    const c = store.couriers.find((cr) => cr.COURIER_ID === z.COURIER_ID);
    return {
      ...z,
      COURIER_NAME: c?.NAME || null,
      COURIER_CODE: c?.CODE || null,
      COURIER_ACTIVE: c?.IS_ACTIVE ?? 1
    };
  };

  if (method === 'GET' && pathname === '/api/delivery-zones') {
    return {
      zones: store.zones.map(hydrateZone),
      couriers: store.couriers.filter((c) => c.IS_ACTIVE === 1)
    };
  }

  if (method === 'GET' && pathname === '/api/admin/products') {
    return { products: [...store.products].sort((a, b) => b.PRODUCT_ID - a.PRODUCT_ID) };
  }

  if (method === 'POST' && pathname === '/api/admin/products') {
    const cat = INITIAL_CATEGORIES.find((c) => c.CATEGORY_ID === Number(body.categoryId));
    const name = String(body.name || '').trim();
    const priceBdt = Number(body.priceBdt);
    if (!cat || !name || !Number.isFinite(priceBdt) || priceBdt < 0) {
      throw apiError(400, 'Category, product name, and valid price (BDT) are required.');
    }
    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product';
    const newProd = {
      PRODUCT_ID: store.nextId++,
      CATEGORY_ID: cat.CATEGORY_ID,
      CATEGORY_NAME: cat.NAME,
      CATEGORY_SLUG: cat.SLUG,
      SKU: String(body.sku || `HRT-ADM-${Math.floor(1000 + Math.random() * 9000)}`).trim().toUpperCase(),
      NAME: name,
      SLUG: `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`,
      ARTISAN_NAME: String(body.artisanName || 'Shammii Heritage Guild').trim(),
      HERITAGE_ORIGIN: String(body.heritageOrigin || 'Dhaka, Bangladesh').trim(),
      CRAFT_ERA: String(body.craftEra || 'Curated Archive').trim(),
      STORY: String(body.story || `${name} curated for SHAMMII'S ARCHIVE.`).trim(),
      MATERIAL: String(body.material || 'Natural authentic craft / agro grade').trim(),
      DIMENSIONS: String(body.dimensions || 'Standard unit').trim(),
      PRICE_BDT: priceBdt,
      COMPARE_AT_BDT: body.compareAtBdt ? Number(body.compareAtBdt) : null,
      STOCK_QTY: Math.max(0, Number(body.stockQty ?? 10)),
      IMAGE_URL: String(body.imageUrl || '/images/jamdani-saree.jpg').trim(),
      IS_FEATURED: body.isFeatured ? 1 : 0,
      IS_ACTIVE: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
    };
    store.products.unshift(newProd);
    saveStore(store);
    return { product: newProd };
  }

  if (method === 'PATCH' && pathname.startsWith('/api/admin/products/')) {
    const productId = Number(pathname.slice('/api/admin/products/'.length));
    const prod = store.products.find((p) => p.PRODUCT_ID === productId);
    if (!prod) throw apiError(404, 'Product not found.');
    if (body.name !== undefined) prod.NAME = String(body.name).trim();
    if (body.categoryId !== undefined) {
      const cat = INITIAL_CATEGORIES.find((c) => c.CATEGORY_ID === Number(body.categoryId));
      if (cat) {
        prod.CATEGORY_ID = cat.CATEGORY_ID;
        prod.CATEGORY_NAME = cat.NAME;
        prod.CATEGORY_SLUG = cat.SLUG;
      }
    }
    if (body.priceBdt !== undefined) prod.PRICE_BDT = Number(body.priceBdt);
    if (body.compareAtBdt !== undefined) prod.COMPARE_AT_BDT = body.compareAtBdt ? Number(body.compareAtBdt) : null;
    if (body.stockQty !== undefined) prod.STOCK_QTY = Math.max(0, Number(body.stockQty));
    if (body.heritageOrigin !== undefined) prod.HERITAGE_ORIGIN = String(body.heritageOrigin).trim();
    if (body.artisanName !== undefined) prod.ARTISAN_NAME = String(body.artisanName).trim();
    if (body.imageUrl !== undefined) prod.IMAGE_URL = String(body.imageUrl).trim();
    if (body.isActive !== undefined) prod.IS_ACTIVE = body.isActive ? 1 : 0;
    saveStore(store);
    return { product: prod };
  }

  if (method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
    const productId = Number(pathname.slice('/api/admin/products/'.length));
    const prod = store.products.find((p) => p.PRODUCT_ID === productId);
    if (!prod) throw apiError(404, 'Product not found.');
    store.products = store.products.filter((p) => p.PRODUCT_ID !== productId);
    store.cartItems = store.cartItems.filter((c) => c.PRODUCT_ID !== productId);
    saveStore(store);
    return { deleted: true, productId, message: `${prod.NAME} deleted.` };
  }

  if (method === 'GET' && pathname === '/api/admin/couriers') {
    return { couriers: store.couriers };
  }

  if (method === 'POST' && pathname === '/api/admin/couriers') {
    const name = String(body.name || '').trim();
    if (!name) throw apiError(400, 'Courier service name is required.');
    const code = String(body.code || name.toUpperCase().replace(/[^A-Z0-9]+/g, '_')).trim();
    if (store.couriers.some((c) => c.NAME.toLowerCase() === name.toLowerCase() || c.CODE === code)) {
      throw apiError(409, 'Courier service name or code already exists.');
    }
    const courier = {
      COURIER_ID: store.nextId++,
      NAME: name,
      CODE: code,
      BASE_CHARGE_BDT: Math.max(0, Number(body.baseChargeBdt ?? 120)),
      SUPPORTS_COD: body.supportsCod === undefined ? 1 : body.supportsCod ? 1 : 0,
      IS_ACTIVE: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
    };
    store.couriers.push(courier);
    saveStore(store);
    return { courier };
  }

  if (method === 'PATCH' && pathname.startsWith('/api/admin/couriers/')) {
    const courierId = Number(pathname.slice('/api/admin/couriers/'.length));
    const c = store.couriers.find((x) => x.COURIER_ID === courierId);
    if (!c) throw apiError(404, 'Courier not found.');
    if (body.name !== undefined) c.NAME = String(body.name).trim();
    if (body.baseChargeBdt !== undefined) c.BASE_CHARGE_BDT = Math.max(0, Number(body.baseChargeBdt));
    if (body.supportsCod !== undefined) c.SUPPORTS_COD = body.supportsCod ? 1 : 0;
    if (body.isActive !== undefined) c.IS_ACTIVE = body.isActive ? 1 : 0;
    saveStore(store);
    return { courier: c };
  }

  if (method === 'DELETE' && pathname.startsWith('/api/admin/couriers/')) {
    const courierId = Number(pathname.slice('/api/admin/couriers/'.length));
    store.couriers = store.couriers.filter((c) => c.COURIER_ID !== courierId);
    for (const z of store.zones) {
      if (z.COURIER_ID === courierId) z.COURIER_ID = null;
    }
    saveStore(store);
    return { deleted: true, courierId };
  }

  if (method === 'GET' && pathname === '/api/admin/zones') {
    return { zones: store.zones.map(hydrateZone) };
  }

  if (method === 'POST' && pathname === '/api/admin/zones') {
    const division = String(body.division || '').trim();
    const district = String(body.district || '').trim();
    const postalCode = String(body.postalCode || '').trim();
    if (!BD_DIVISIONS.has(division) || !district || !/^\d{4}$/.test(postalCode)) {
      throw apiError(400, 'Valid Bangladesh division, district, and 4-digit postal code are required.');
    }
    let z = store.zones.find((x) => x.DIVISION === division && x.DISTRICT === district);
    if (z) {
      z.POSTAL_CODE = postalCode;
      z.COURIER_ID = body.courierId ? Number(body.courierId) : null;
      z.DELIVERY_CHARGE_BDT = Math.max(0, Number(body.deliveryChargeBdt ?? 120));
      z.FREE_OVER_BDT = body.freeOverBdt ? Number(body.freeOverBdt) : null;
      z.POLICY_NOTE = String(body.policyNote || '').trim() || null;
      z.IS_ACTIVE = body.isActive === undefined ? 1 : body.isActive ? 1 : 0;
    } else {
      z = {
        ZONE_ID: store.nextId++,
        DIVISION: division,
        DISTRICT: district,
        POSTAL_CODE: postalCode,
        COURIER_ID: body.courierId ? Number(body.courierId) : null,
        DELIVERY_CHARGE_BDT: Math.max(0, Number(body.deliveryChargeBdt ?? 120)),
        FREE_OVER_BDT: body.freeOverBdt ? Number(body.freeOverBdt) : null,
        POLICY_NOTE: String(body.policyNote || '').trim() || null,
        IS_ACTIVE: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
      };
      store.zones.push(z);
    }
    saveStore(store);
    return { zone: hydrateZone(z) };
  }

  if (method === 'PATCH' && pathname === '/api/admin/zones/bulk-division') {
    const division = String(body.division || '').trim();
    const updated = [];
    for (const z of store.zones) {
      if (z.DIVISION === division) {
        if (body.isActive !== undefined) z.IS_ACTIVE = body.isActive ? 1 : 0;
        if (body.courierId !== undefined) z.COURIER_ID = body.courierId ? Number(body.courierId) : null;
        if (body.deliveryChargeBdt !== undefined) z.DELIVERY_CHARGE_BDT = Math.max(0, Number(body.deliveryChargeBdt));
        updated.push(hydrateZone(z));
      }
    }
    saveStore(store);
    return { zones: updated };
  }

  if (method === 'PATCH' && pathname.startsWith('/api/admin/zones/')) {
    const zoneId = Number(pathname.slice('/api/admin/zones/'.length));
    const z = store.zones.find((x) => x.ZONE_ID === zoneId);
    if (!z) throw apiError(404, 'Delivery zone not found.');
    if (body.postalCode !== undefined) {
      if (!/^\d{4}$/.test(String(body.postalCode).trim())) throw apiError(400, 'Postal code must be 4 digits.');
      z.POSTAL_CODE = String(body.postalCode).trim();
    }
    if (body.courierId !== undefined) z.COURIER_ID = body.courierId ? Number(body.courierId) : null;
    if (body.deliveryChargeBdt !== undefined) z.DELIVERY_CHARGE_BDT = Math.max(0, Number(body.deliveryChargeBdt));
    if (body.freeOverBdt !== undefined) z.FREE_OVER_BDT = body.freeOverBdt ? Number(body.freeOverBdt) : null;
    if (body.policyNote !== undefined) z.POLICY_NOTE = String(body.policyNote).trim() || null;
    if (body.isActive !== undefined) z.IS_ACTIVE = body.isActive ? 1 : 0;
    saveStore(store);
    return { zone: hydrateZone(z) };
  }

  if (method === 'GET' && pathname === '/api/schema-overview') {
    const t = (tableName, rowCount, cols, foreignKeys = []) => ({
      tableName,
      rowCount,
      columns: cols.map((name, idx) => ({ name, pk: idx === 0 })),
      foreignKeys
    });
    const fk = (from, table, to) => ({ from, table, to });
    return {
      database: 'GitHub Pages Browser Storage (Prisma / PostgreSQL Schema)',
      tables: [
        t('APP_USERS', store.users.length, ['USER_ID', 'FULL_NAME', 'EMAIL', 'PHONE', 'EMAIL_VERIFIED', 'PHONE_VERIFIED', 'COUNTRY_CODE', 'ROLE']),
        t('USER_SESSIONS', 1, ['SESSION_ID', 'SESSION_TOKEN', 'USER_ID', 'OTP_VERIFIED', 'COUNTRY_CODE'], [fk('USER_ID', 'APP_USERS', 'USER_ID')]),
        t('OTP_VERIFICATIONS', store.otps.length, ['OTP_ID', 'SESSION_ID', 'USER_ID', 'EMAIL', 'PHONE', 'STATUS'], [fk('SESSION_ID', 'USER_SESSIONS', 'SESSION_ID'), fk('USER_ID', 'APP_USERS', 'USER_ID')]),
        t('USER_ADDRESSES', store.addresses.length, ['ADDRESS_ID', 'USER_ID', 'DIVISION', 'DISTRICT', 'POSTAL_CODE', 'COUNTRY_CODE'], [fk('USER_ID', 'APP_USERS', 'USER_ID')]),
        t('PRODUCT_CATEGORIES', INITIAL_CATEGORIES.length, ['CATEGORY_ID', 'NAME', 'SLUG', 'ORIGIN_REGION']),
        t('PRODUCTS', store.products.length, ['PRODUCT_ID', 'CATEGORY_ID', 'SKU', 'NAME', 'PRICE_BDT', 'BD_ONLY_PURCHASE'], [fk('CATEGORY_ID', 'PRODUCT_CATEGORIES', 'CATEGORY_ID')]),
        t('SHOPPING_CARTS', store.cartItems.length ? 1 : 0, ['CART_ID', 'USER_ID', 'SESSION_ID', 'COUNTRY_CODE', 'STATUS'], [fk('USER_ID', 'APP_USERS', 'USER_ID')]),
        t('CART_ITEMS', store.cartItems.length, ['CART_ITEM_ID', 'CART_ID', 'PRODUCT_ID', 'QUANTITY', 'UNIT_PRICE_BDT'], [fk('CART_ID', 'SHOPPING_CARTS', 'CART_ID'), fk('PRODUCT_ID', 'PRODUCTS', 'PRODUCT_ID')]),
        t('ORDERS', store.orders.length, ['ORDER_ID', 'ORDER_NUMBER', 'USER_ID', 'ADDRESS_ID', 'DELIVERY_COUNTRY_CODE', 'TOTAL_BDT'], [fk('USER_ID', 'APP_USERS', 'USER_ID')]),
        t('ORDER_ITEMS', store.orders.reduce((s, o) => s + o.items.length, 0), ['ORDER_ITEM_ID', 'ORDER_ID', 'PRODUCT_ID', 'QUANTITY', 'LINE_TOTAL_BDT'], [fk('ORDER_ID', 'ORDERS', 'ORDER_ID')]),
        t('PAYMENT_TRANSACTIONS', store.orders.length, ['TRANSACTION_ID', 'ORDER_ID', 'USER_ID', 'PAYMENT_METHOD', 'GATEWAY_REF', 'AMOUNT_BDT'], [fk('ORDER_ID', 'ORDERS', 'ORDER_ID')]),
        t('COURIER_SERVICES', store.couriers.length, ['COURIER_ID', 'NAME', 'CODE', 'BASE_CHARGE_BDT', 'SUPPORTS_COD', 'IS_ACTIVE']),
        t('DELIVERY_ZONE_POLICIES', store.zones.length, ['ZONE_ID', 'DIVISION', 'DISTRICT', 'POSTAL_CODE', 'COURIER_ID', 'DELIVERY_CHARGE_BDT', 'IS_ACTIVE'], [fk('COURIER_ID', 'COURIER_SERVICES', 'COURIER_ID')])
      ]
    };
  }

  throw apiError(404, 'API route not found.');
}
