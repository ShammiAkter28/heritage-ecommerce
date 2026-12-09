const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = process.env.HERITAGE_DB_PATH || path.join(__dirname, 'heritage.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHash] = String(storedHash).split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(originalHash, 'hex'));
}

function ensureSchemaMigrations(db) {
  const userCols = new Set(db.prepare('PRAGMA table_info(APP_USERS)').all().map((c) => c.name));
  if (!userCols.has('EMAIL_VERIFIED')) {
    db.exec('ALTER TABLE APP_USERS ADD COLUMN EMAIL_VERIFIED INTEGER NOT NULL DEFAULT 0');
  }
  if (!userCols.has('PHONE_VERIFIED')) {
    db.exec('ALTER TABLE APP_USERS ADD COLUMN PHONE_VERIFIED INTEGER NOT NULL DEFAULT 0');
  }
  if (!userCols.has('EMAIL_VERIFIED_AT')) {
    db.exec('ALTER TABLE APP_USERS ADD COLUMN EMAIL_VERIFIED_AT TEXT');
  }
  if (!userCols.has('PHONE_VERIFIED_AT')) {
    db.exec('ALTER TABLE APP_USERS ADD COLUMN PHONE_VERIFIED_AT TEXT');
  }

  const cols = new Set(db.prepare('PRAGMA table_info(USER_SESSIONS)').all().map((c) => c.name));
  if (!cols.has('OTP_VERIFIED')) {
    db.exec('ALTER TABLE USER_SESSIONS ADD COLUMN OTP_VERIFIED INTEGER NOT NULL DEFAULT 0');
  }
  if (!cols.has('EMAIL_VERIFIED')) {
    db.exec('ALTER TABLE USER_SESSIONS ADD COLUMN EMAIL_VERIFIED INTEGER NOT NULL DEFAULT 0');
  }
  if (!cols.has('PHONE_VERIFIED')) {
    db.exec('ALTER TABLE USER_SESSIONS ADD COLUMN PHONE_VERIFIED INTEGER NOT NULL DEFAULT 0');
  }
  if (!cols.has('OTP_VERIFIED_AT')) {
    db.exec('ALTER TABLE USER_SESSIONS ADD COLUMN OTP_VERIFIED_AT TEXT');
  }
  if (!cols.has('LOGIN_AT')) {
    db.exec('ALTER TABLE USER_SESSIONS ADD COLUMN LOGIN_AT TEXT');
  }
  if (!cols.has('LAST_ACTIVE_AT')) {
    db.exec("ALTER TABLE USER_SESSIONS ADD COLUMN LAST_ACTIVE_AT TEXT NOT NULL DEFAULT ''");
    db.exec("UPDATE USER_SESSIONS SET LAST_ACTIVE_AT = CREATED_AT WHERE LAST_ACTIVE_AT = ''");
  }
  if (!cols.has('IS_REVOKED')) {
    db.exec('ALTER TABLE USER_SESSIONS ADD COLUMN IS_REVOKED INTEGER NOT NULL DEFAULT 0');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS OTP_VERIFICATIONS (
      OTP_ID INTEGER PRIMARY KEY AUTOINCREMENT,
      SESSION_ID INTEGER NOT NULL REFERENCES USER_SESSIONS(SESSION_ID) ON DELETE CASCADE,
      USER_ID INTEGER REFERENCES APP_USERS(USER_ID) ON DELETE SET NULL,
      FULL_NAME TEXT NOT NULL,
      EMAIL TEXT NOT NULL,
      PHONE TEXT NOT NULL,
      EMAIL_OTP_HASH TEXT NOT NULL,
      PHONE_OTP_HASH TEXT NOT NULL,
      EMAIL_VERIFIED INTEGER NOT NULL DEFAULT 0 CHECK (EMAIL_VERIFIED IN (0, 1)),
      PHONE_VERIFIED INTEGER NOT NULL DEFAULT 0 CHECK (PHONE_VERIFIED IN (0, 1)),
      ATTEMPTS INTEGER NOT NULL DEFAULT 0,
      MAX_ATTEMPTS INTEGER NOT NULL DEFAULT 5,
      STATUS TEXT NOT NULL DEFAULT 'PENDING' CHECK (STATUS IN ('PENDING', 'VERIFIED', 'EXPIRED', 'SUPERSEDED')),
      EXPIRES_AT TEXT NOT NULL,
      VERIFIED_AT TEXT,
      CREATED_AT TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS IDX_OTP_SESSION ON OTP_VERIFICATIONS(SESSION_ID, STATUS);
    CREATE INDEX IF NOT EXISTS IDX_OTP_USER ON OTP_VERIFICATIONS(USER_ID);
  `);

  db.exec(`
    UPDATE APP_USERS
    SET EMAIL_VERIFIED = 1,
        PHONE_VERIFIED = 1,
        EMAIL_VERIFIED_AT = COALESCE(EMAIL_VERIFIED_AT, datetime('now')),
        PHONE_VERIFIED_AT = COALESCE(PHONE_VERIFIED_AT, datetime('now'))
    WHERE EMAIL = 'farhana@dhakaheritage.bd' AND (EMAIL_VERIFIED = 0 OR PHONE_VERIFIED = 0);
  `);
}

function ensureAgroCatalogSeed(db) {
  const insertCat = db.prepare(`
    INSERT OR IGNORE INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const agroCategories = [
    [
      'Agro Herbs & Fresh Botanicals',
      'agro-herbs-botanicals',
      'Gazipur, Bogura & Chattogram Hills',
      'Sun-dried heritage botanical leaves, farm-fresh aloe vera, and hill-grown turmeric rhizomes harvested by Bangladeshi agro collectives.',
      '/images/dried-moringa-leaves.jpg',
      7
    ],
    [
      'Agro Botanical & Spice Powders',
      'agro-botanical-powders',
      'Rajshahi, Kushtia & Rangpur',
      'Stone-milled superfood, herbal, and culinary powders — Moringa, Henna, Halud Turmeric, and Beetroot — crafted with zero fillers.',
      '/images/moringa-powder.jpg',
      8
    ]
  ];
  for (const c of agroCategories) {
    insertCat.run(...c);
  }

  const getCatId = db.prepare('SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = ?');
  const insertProd = db.prepare(`
    INSERT OR IGNORE INTO PRODUCTS (
      CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN,
      CRAFT_ERA, STORY, MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT,
      STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const agroProducts = [
    [
      getCatId.get('agro-herbs-botanicals').CATEGORY_ID,
      'HRT-AGR-009',
      'Dried Moringa Leaves',
      'dried-moringa-leaves',
      'Barendra Green Agro Collective',
      'Shibganj, Bogura',
      'Traditional Sajna Botanical Harvest',
      'Shade-dried tender Moringa oleifera (Sajna) leaves harvested at dawn in northern Bengal to preserve chlorophyll, antioxidants, and natural mineral potency for herbal infusions.',
      '100% pure shade-dried whole Moringa oleifera leaves',
      '250g airtight kraft pouch',
      480,
      580,
      35,
      '/images/dried-moringa-leaves.jpg',
      JSON.stringify(['/images/dried-moringa-leaves.jpg']),
      1
    ],
    [
      getCatId.get('agro-botanical-powders').CATEGORY_ID,
      'HRT-AGR-010',
      'Moringa Powder',
      'moringa-powder',
      'Padma Organic Millers Co-op',
      'Paba, Rajshahi',
      'Cold-Milled Superfood Tradition',
      'Finely micro-milled from shade-dried Rajshahi moringa leaves at low temperature so smoothies, broths, and wellness blends retain vibrant emerald color and rich plant protein.',
      '100% pure cold-milled Moringa leaf powder',
      '200g glass jar / zip pouch',
      650,
      780,
      40,
      '/images/moringa-powder.jpg',
      JSON.stringify(['/images/moringa-powder.jpg']),
      1
    ],
    [
      getCatId.get('agro-herbs-botanicals').CATEGORY_ID,
      'HRT-AGR-011',
      'Dried Henna Leaves',
      'dried-henna-leaves',
      'Sonali Mehendi Growers Guild',
      'Kapasia, Gazipur',
      'Centuries-Old Bengal Mehendi Heritage',
      'Sun-cured Lawsonia inermis leaves cultivated in Gazipur red-soil orchards, hand-sorted free of stems for traditional herbal hair conditioning and bridal paste preparation.',
      '100% natural sun-dried whole Henna leaves',
      '250g moisture-sealed pack',
      420,
      500,
      30,
      '/images/dried-henna-leaves.jpg',
      JSON.stringify(['/images/dried-henna-leaves.jpg']),
      0
    ],
    [
      getCatId.get('agro-botanical-powders').CATEGORY_ID,
      'HRT-AGR-012',
      'Henna Powder',
      'henna-powder',
      'Kushtia Botanical Mill',
      'Bheramara, Kushtia',
      'Triple-Sifted Bengal Mehendi Craft',
      'Triple-sifted through fine muslin cloth from fresh-crop Bangladeshi henna leaves, delivering smooth, dye-rich paste with deep natural lawsone stain and zero chemical additives.',
      '100% triple-sifted organic Henna leaf powder',
      '250g resealable heritage tin',
      520,
      620,
      38,
      '/images/henna-powder.jpg',
      JSON.stringify(['/images/henna-powder.jpg']),
      1
    ],
    [
      getCatId.get('agro-herbs-botanicals').CATEGORY_ID,
      'HRT-AGR-013',
      'Aloe Vera Leaf',
      'aloe-vera-leaf',
      'Natore Medicinal Plant Guild',
      'Luxmipur, Natore',
      'Bangladeshi Medicinal Flora Belt',
      'Thick, mature, gel-rich Aloe barbadensis leaves cut fresh to order in Natore — Bangladesh’s renowned medicinal herb capital — ideal for raw skincare, hair masks, and cooling drinks.',
      'Freshly harvested whole organic Aloe Vera leaves',
      '1 kg bundle (2–3 thick leaves)',
      260,
      320,
      45,
      '/images/aloe-vera-leaf.jpg',
      JSON.stringify(['/images/aloe-vera-leaf.jpg']),
      0
    ],
    [
      getCatId.get('agro-herbs-botanicals').CATEGORY_ID,
      'HRT-AGR-014',
      'Fresh Turmeric',
      'fresh-turmeric',
      'Chittagong Hill Agro Co-op',
      'Dighinala, Khagrachari',
      'High-Curcumin Hill Terrace Farming',
      'Plump, aromatic raw Pahari Halud rhizomes grown in mineral-rich Khagrachari hill soil without synthetic pesticides, prized for golden wellness shots and traditional Bengali curries.',
      'Freshly dug raw organic hill turmeric rhizomes',
      '500g breathable jute pack',
      340,
      400,
      50,
      '/images/fresh-turmeric.jpg',
      JSON.stringify(['/images/fresh-turmeric.jpg']),
      0
    ],
    [
      getCatId.get('agro-botanical-powders').CATEGORY_ID,
      'HRT-AGR-015',
      'Turmeric Powder',
      'turmeric-powder',
      'Khagrachari Spice Artisans',
      'Matiranga, Khagrachari',
      'Sun-Cured High-Curcumin Milling',
      'Prepared by boiling, sun-drying, and stone-grinding single-origin Pahari Halud roots for high curcumin content, earthy fragrance, and rich golden hue in every pinch.',
      '100% pure single-origin hill turmeric powder',
      '250g airtight glass jar',
      450,
      540,
      42,
      '/images/turmeric-powder.jpg',
      JSON.stringify(['/images/turmeric-powder.jpg']),
      1
    ],
    [
      getCatId.get('agro-botanical-powders').CATEGORY_ID,
      'HRT-AGR-016',
      'Beetroot Powder',
      'beetroot-powder',
      'Teesta Valley Agro Works',
      'Gangachara, Rangpur',
      'Low-Heat Dehydrated Root Craft',
      'Slow-dehydrated Rangpur winter beetroots ground into a silky ruby-crimson powder packed with natural nitrates and betalains for smoothies, natural baking tints, and wellness lattes.',
      '100% pure dehydrated red beetroot powder',
      '200g UV-protected pouch',
      720,
      850,
      32,
      '/images/beetroot-powder.jpg',
      JSON.stringify(['/images/beetroot-powder.jpg']),
      0
    ]
  ];

  for (const p of agroProducts) {
    insertProd.run(...p);
  }
}

function ensureAdminCatalogMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS COURIER_SERVICES (
      COURIER_ID INTEGER PRIMARY KEY AUTOINCREMENT,
      NAME TEXT NOT NULL UNIQUE,
      CODE TEXT NOT NULL UNIQUE,
      BASE_CHARGE_BDT REAL NOT NULL DEFAULT 120 CHECK (BASE_CHARGE_BDT >= 0),
      SUPPORTS_COD INTEGER NOT NULL DEFAULT 1 CHECK (SUPPORTS_COD IN (0, 1)),
      IS_ACTIVE INTEGER NOT NULL DEFAULT 1 CHECK (IS_ACTIVE IN (0, 1)),
      CREATED_AT TEXT NOT NULL DEFAULT (datetime('now')),
      UPDATED_AT TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS DELIVERY_ZONE_POLICIES (
      ZONE_ID INTEGER PRIMARY KEY AUTOINCREMENT,
      DIVISION TEXT NOT NULL,
      DISTRICT TEXT NOT NULL,
      POSTAL_CODE TEXT NOT NULL,
      COURIER_ID INTEGER REFERENCES COURIER_SERVICES(COURIER_ID) ON DELETE SET NULL,
      DELIVERY_CHARGE_BDT REAL NOT NULL DEFAULT 120 CHECK (DELIVERY_CHARGE_BDT >= 0),
      FREE_OVER_BDT REAL DEFAULT 15000,
      POLICY_NOTE TEXT,
      IS_ACTIVE INTEGER NOT NULL DEFAULT 1 CHECK (IS_ACTIVE IN (0, 1)),
      UPDATED_AT TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(DIVISION, DISTRICT)
    );
  `);

  const courierCount = db.prepare('SELECT COUNT(*) AS cnt FROM COURIER_SERVICES').get().cnt;
  if (courierCount === 0) {
    const insertCourier = db.prepare(`
      INSERT INTO COURIER_SERVICES (NAME, CODE, BASE_CHARGE_BDT, SUPPORTS_COD, IS_ACTIVE)
      VALUES (?, ?, ?, ?, 1)
    `);
    insertCourier.run('Steadfast Courier', 'STEADFAST', 80, 1);
    insertCourier.run('Pathao Courier', 'PATHAO', 90, 1);
    insertCourier.run('RedX Express', 'REDX', 120, 1);
    insertCourier.run('Sundarban Courier Service', 'SUNDARBAN', 150, 0);
  }

  const zoneCount = db.prepare('SELECT COUNT(*) AS cnt FROM DELIVERY_ZONE_POLICIES').get().cnt;
  if (zoneCount === 0) {
    const steadfast = db.prepare('SELECT COURIER_ID FROM COURIER_SERVICES WHERE CODE = ?').get('STEADFAST');
    const redx = db.prepare('SELECT COURIER_ID FROM COURIER_SERVICES WHERE CODE = ?').get('REDX');
    const sundarban = db.prepare('SELECT COURIER_ID FROM COURIER_SERVICES WHERE CODE = ?').get('SUNDARBAN');
    const defaultInsideId = steadfast ? steadfast.COURIER_ID : null;
    const defaultOutsideId = (redx || sundarban || steadfast)?.COURIER_ID || null;

    const ZONE_SEED = [
      ['Dhaka', 'Dhaka', '1000'], ['Dhaka', 'Faridpur', '7800'], ['Dhaka', 'Gazipur', '1700'],
      ['Dhaka', 'Gopalganj', '8100'], ['Dhaka', 'Kishoreganj', '2300'], ['Dhaka', 'Madaripur', '7900'],
      ['Dhaka', 'Manikganj', '1800'], ['Dhaka', 'Munshiganj', '1500'], ['Dhaka', 'Narayanganj', '1400'],
      ['Dhaka', 'Narsingdi', '1600'], ['Dhaka', 'Rajbari', '7700'], ['Dhaka', 'Shariatpur', '8000'],
      ['Dhaka', 'Tangail', '1900'],
      ['Chattogram', 'Chattogram', '4000'], ['Chattogram', 'Bandarban', '4600'], ['Chattogram', 'Brahmanbaria', '3400'],
      ['Chattogram', 'Chandpur', '3600'], ['Chattogram', "Cox's Bazar", '4700'], ['Chattogram', 'Cumilla', '3500'],
      ['Chattogram', 'Feni', '3900'], ['Chattogram', 'Khagrachari', '4400'], ['Chattogram', 'Lakshmipur', '3700'],
      ['Chattogram', 'Noakhali', '3800'], ['Chattogram', 'Rangamati', '4500'],
      ['Rajshahi', 'Rajshahi', '6000'], ['Rajshahi', 'Bogura', '5800'], ['Rajshahi', 'Chapainawabganj', '6300'],
      ['Rajshahi', 'Joypurhat', '5900'], ['Rajshahi', 'Naogaon', '6500'], ['Rajshahi', 'Natore', '6400'],
      ['Rajshahi', 'Pabna', '6600'], ['Rajshahi', 'Sirajganj', '6700'],
      ['Khulna', 'Khulna', '9000'], ['Khulna', 'Bagerhat', '9300'], ['Khulna', 'Chuadanga', '7200'],
      ['Khulna', 'Jashore', '7400'], ['Khulna', 'Jhenaidah', '7300'], ['Khulna', 'Kushtia', '7000'],
      ['Khulna', 'Magura', '7600'], ['Khulna', 'Meherpur', '7100'], ['Khulna', 'Narail', '7500'],
      ['Khulna', 'Satkhira', '9400'],
      ['Barishal', 'Barishal', '8200'], ['Barishal', 'Barguna', '8700'], ['Barishal', 'Bhola', '8300'],
      ['Barishal', 'Jhalokati', '8400'], ['Barishal', 'Patuakhali', '8600'], ['Barishal', 'Pirojpur', '8500'],
      ['Sylhet', 'Sylhet', '3100'], ['Sylhet', 'Habiganj', '3300'], ['Sylhet', 'Moulvibazar', '3200'],
      ['Sylhet', 'Sunamganj', '3000'],
      ['Rangpur', 'Rangpur', '5400'], ['Rangpur', 'Dinajpur', '5200'], ['Rangpur', 'Gaibandha', '5700'],
      ['Rangpur', 'Kurigram', '5600'], ['Rangpur', 'Lalmonirhat', '5500'], ['Rangpur', 'Nilphamari', '5300'],
      ['Rangpur', 'Panchagarh', '5000'], ['Rangpur', 'Thakurgaon', '5100'],
      ['Mymensingh', 'Mymensingh', '2200'], ['Mymensingh', 'Jamalpur', '2000'],
      ['Mymensingh', 'Netrokona', '2400'], ['Mymensingh', 'Sherpur', '2100']
    ];

    const insertZone = db.prepare(`
      INSERT OR IGNORE INTO DELIVERY_ZONE_POLICIES (
        DIVISION, DISTRICT, POSTAL_CODE, COURIER_ID, DELIVERY_CHARGE_BDT, FREE_OVER_BDT, POLICY_NOTE, IS_ACTIVE
      ) VALUES (?, ?, ?, ?, ?, 15000, ?, 1)
    `);
    for (const [division, district, postalCode] of ZONE_SEED) {
      const isDhakaMetro = division === 'Dhaka' && district === 'Dhaka';
      insertZone.run(
        division,
        district,
        postalCode,
        isDhakaMetro ? defaultInsideId : defaultOutsideId,
        isDhakaMetro ? 80 : 150,
        isDhakaMetro ? 'Dhaka Metro Same/Next-Day Zone' : 'Nationwide Bangladesh Zone'
      );
    }
  }
}

function createDatabase(dbPath = DB_PATH) {
  const db = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);
  ensureSchemaMigrations(db);
  seedInitialData(db);
  ensureAgroCatalogSeed(db);
  ensureAdminCatalogMigrations(db);
  return db;
}

function seedInitialData(db) {
  const catCount = db.prepare('SELECT COUNT(*) AS cnt FROM PRODUCT_CATEGORIES').get().cnt;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const categories = [
      [
        'Jamdani & Muslin',
        'jamdani-muslin',
        'Sonargaon & Rupganj, Narayanganj',
        'UNESCO-recognized handloom muslin woven along the Shitalakshya river with geometric floral motifs.',
        '/images/jamdani-saree.jpg',
        1
      ],
      [
        'Nakshi Kantha',
        'nakshi-kantha',
        'Jamalpur & Jessore',
        'Heirloom running-stitch quilts embroidered by rural women collectives narrating folklore and riverine life.',
        '/images/nakshi-kantha.jpg',
        2
      ],
      [
        'Rajshahi Silk',
        'rajshahi-silk',
        'Rajshahi & Chapainawabganj',
        'Lustrous mulberry and endi silk handwoven in northern Bengal with heritage zari borders.',
        '/images/rajshahi-silk.svg',
        3
      ],
      [
        'Terracotta & Pottery',
        'terracotta-pottery',
        'Dhamrai & Bogura',
        'Hand-molded river clay vessels and architectural relief plaques inspired by Kantajew & Paharpur.',
        '/images/terracotta-vase.svg',
        4
      ],
      [
        'Brass & Bell Metal',
        'brass-bell-metal',
        'Dhamrai & Islampur',
        'Lost-wax cast brass and kansa bell-metal pieces forged in centuries-old Dhamrai foundries.',
        '/images/brass-lamp.jpg',
        5
      ],
      [
        'Cane & Shitalpati',
        'cane-shitalpati',
        'Sylhet & Barishal',
        'Hand-split murta cane cool mats and woven bamboo baskets crafted in the wetlands of Sylhet.',
        '/images/shitalpati-mat.jpg',
        6
      ]
    ];

    for (const c of categories) {
      insertCat.run(...c);
    }
  }

  const prodCount = db.prepare('SELECT COUNT(*) AS cnt FROM PRODUCTS').get().cnt;
  if (prodCount === 0) {
    const getCatId = db.prepare('SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = ?');
    const insertProd = db.prepare(`
      INSERT INTO PRODUCTS (
        CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN,
        CRAFT_ERA, STORY, MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT,
        STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const products = [
      [
        getCatId.get('jamdani-muslin').CATEGORY_ID,
        'HRT-JAM-001',
        'Dhakai 100-Count Panna Hajar Jamdani Saree',
        'dhakai-panna-hajar-jamdani-saree',
        'Ustad Abdul Karim Weaver Guild',
        'Noapara, Rupganj, Narayanganj',
        '17th Century Mughal Court Lineage',
        'Woven over 45 days on a traditional pit loom beside the Shitalakshya river, this 100-count cotton Jamdani carries interlocking Panna Hajar ("thousand emeralds") motifs inlaid by hand with supplementary weft threads.',
        '100-count handspun Egyptian & Phuti Karpas blend cotton, gold zari border',
        '5.5 meters × 1.18 meters (with blouse piece)',
        24500,
        28000,
        6,
        '/images/jamdani-saree.jpg',
        JSON.stringify(['/images/jamdani-saree.jpg']),
        1
      ],
      [
        getCatId.get('nakshi-kantha').CATEGORY_ID,
        'HRT-NAK-002',
        'Jamalpur Lotus Mandala Nakshi Kantha Throw',
        'jamalpur-lotus-mandala-nakshi-kantha',
        'Suraiya Begum Collective',
        'Melandaha, Jamalpur',
        '19th Century Rural Bengal Folk Craft',
        'Layered vintage cotton cloths joined with thousands of concentric running stitches in crimson, indigo, and saffron threads. Each lotus petal encodes blessings of harvest abundance and river serenity.',
        '100% layered heirloom cotton with hand-dyed embroidery thread',
        '225 cm × 150 cm',
        9800,
        11500,
        12,
        '/images/nakshi-kantha.jpg',
        JSON.stringify(['/images/nakshi-kantha.jpg']),
        1
      ],
      [
        getCatId.get('rajshahi-silk').CATEGORY_ID,
        'HRT-SLK-003',
        'Rajshahi Balaka Mulberry Silk Dupatta & Stole',
        'rajshahi-balaka-mulberry-silk',
        'Sopura Silk Artisans Co-op',
        'Boalia, Rajshahi',
        '18th Century Silk Trade Heritage',
        'Reeled from locally cultivated mulberry cocoons in Rajshahi and dyed in deep Padma terracotta and antique gold. Soft drape with woven temple-spire pallu.',
        '100% pure Rajshahi mulberry silk with handwoven zari borders',
        '2.4 meters × 0.9 meters',
        7200,
        8400,
        15,
        '/images/rajshahi-silk.svg',
        JSON.stringify(['/images/rajshahi-silk.svg']),
        1
      ],
      [
        getCatId.get('terracotta-pottery').CATEGORY_ID,
        'HRT-TER-004',
        'Paharpur Relief Hand-Carved Terracotta Amphora',
        'paharpur-relief-terracotta-amphora',
        'Pal Para Pottery Studio',
        'Dhamrai, Dhaka District bangladesh, bangladesh',
        'Pala Dynasty 8th Century Inspiration',
        'Thrown from mineral-rich alluvial clay and carved while leather-hard with lotus-scroll motifs echoing the terracotta plaques of Somapura Mahavihara in Paharpur.',
        'Kiln-fired alluvial Bengal terracotta clay, natural mineral slip',
        '38 cm height × 24 cm diameter',
        4600,
        5200,
        9,
        '/images/terracotta-vase.svg',
        JSON.stringify(['/images/terracotta-vase.svg']),
        1
      ],
      [
        getCatId.get('brass-bell-metal').CATEGORY_ID,
        'HRT-BRS-005',
        'Dhamrai Lost-Wax Cast Brass Pradip Oil Lamp',
        'dhamrai-lost-wax-brass-pradip',
        'Sukanta Banik Foundry',
        'Rathkhola, Dhamrai',
        '200-Year Dhamrai Bronze Casting Guild',
        'Created using the ancient Madhuchista Vidhana (lost-wax) technique, where beeswax threads are sculpted over a clay core before molten brass is poured and hand-burnished.',
        'Solid antique-finish cast brass',
        '32 cm height × 16 cm base',
        6400,
        7500,
        8,
        '/images/brass-lamp.jpg',
        JSON.stringify(['/images/brass-lamp.jpg']),
        1
      ],
      [
        getCatId.get('cane-shitalpati').CATEGORY_ID,
        'HRT-SHP-006',
        'Sylhet UNESCO Shitalpati Geometric Cool Mat',
        'sylhet-shitalpati-cool-mat',
        'Balaganj Patikar Guild',
        'Balaganj, Sylhet',
        'UNESCO Intangible Cultural Heritage (2017)',
        'Woven from ultra-fine strips of green murta cane soaked in haor waters, producing a naturally cooling glossy mat adorned with traditional diamond and river-wave patterns.',
        'Hand-split natural murta (Schumannianthus dichotomus) cane',
        '210 cm × 135 cm',
        5500,
        6200,
        10,
        '/images/shitalpati-mat.jpg',
        JSON.stringify(['/images/shitalpati-mat.jpg']),
        0
      ],
      [
        getCatId.get('jamdani-muslin').CATEGORY_ID,
        'HRT-JAM-007',
        'Sonargaon Ivory & Indigo Jamdani Panjabi Fabric',
        'sonargaon-ivory-indigo-jamdani-panjabi',
        'Master Weaver Rafiqul Islam',
        'Sonargaon, Narayanganj',
        'Bengal Sultanate Loom Tradition',
        'Crisp unbleached ivory handloom cotton embellished with deep natural-indigo Jamdani bootis, tailored as an unstitched heirloom length for ceremonial wear.',
        '80-count handloom cotton with natural indigo weft motifs',
        '3.25 meters × 1.12 meters',
        8900,
        null,
        11,
        '/images/jamdani-panjabi.jpg',
        JSON.stringify(['/images/jamdani-panjabi.jpg']),
        0
      ],
      [
        getCatId.get('brass-bell-metal').CATEGORY_ID,
        'HRT-BRS-008',
        'Islampur Hand-Beaten Kansa Royal Dining Thali Set',
        'islampur-kansa-royal-dining-set',
        'Kansa Shilpi Samiti',
        'Islampur, Jamalpur',
        '300-Year Bell Metal Forging Craft',
        'Hammered over wood-fired anvils from resonant bell-metal alloy (copper and tin), featuring a central engraved platter, two bowls, and a fluted goblet.',
        'Traditional 78:22 copper-tin bell metal (Kansa)',
        '34 cm platter + 2 bowls + 1 tumbler',
        11200,
        12800,
        5,
        '/images/kansa-thali.jpg',
        JSON.stringify(['/images/kansa-thali.jpg']),
        0
      ]
    ];

    for (const p of products) {
      insertProd.run(...p);
    }
  }

  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM APP_USERS').get().cnt;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO APP_USERS (
        FULL_NAME, EMAIL, PHONE, EMAIL_VERIFIED, PHONE_VERIFIED, EMAIL_VERIFIED_AT, PHONE_VERIFIED_AT,
        PASSWORD_HASH, COUNTRY_CODE, ROLE
      )
      VALUES (?, ?, ?, 1, 1, datetime('now'), datetime('now'), ?, ?, ?)
    `);
    const demoRes = insertUser.run(
      'Farhana Rahman',
      'farhana@dhakaheritage.bd',
      '01711223344',
      hashPassword('heritage123'),
      'BD',
      'CUSTOMER'
    );

    db.prepare(`
      INSERT INTO USER_ADDRESSES (
        USER_ID, RECIPIENT_NAME, PHONE, DIVISION, DISTRICT, POSTAL_CODE, STREET_ADDRESS, COUNTRY_CODE, IS_DEFAULT
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'BD', 1)
    `).run(
      demoRes.lastInsertRowid,
      'Farhana Rahman',
      '01711223344',
      'Dhaka',
      'Dhaka',
      '1212',
      'House 18, Road 71, Gulshan 2'
    );
  }
}

module.exports = {
  DB_PATH,
  createDatabase,
  hashPassword,
  verifyPassword
};
