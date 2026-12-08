-- ============================================================================
-- SHAMMII'S ARCHIVE — Oracle 12c Seed Data
-- ============================================================================

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Jamdani & Muslin', 'jamdani-muslin', 'Sonargaon & Rupganj, Narayanganj',
        'UNESCO-recognized handloom muslin woven along the Shitalakshya river with geometric floral motifs.',
        '/images/jamdani-saree.jpg', 1);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Nakshi Kantha', 'nakshi-kantha', 'Jamalpur & Jessore',
        'Heirloom running-stitch quilts embroidered by rural women collectives narrating folklore and riverine life.',
        '/images/nakshi-kantha.jpg', 2);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Rajshahi Silk', 'rajshahi-silk', 'Rajshahi & Chapainawabganj',
        'Lustrous mulberry and endi silk handwoven in northern Bengal with heritage zari borders.',
        '/images/rajshahi-silk.svg', 3);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Terracotta & Pottery', 'terracotta-pottery', 'Dhamrai & Bogura',
        'Hand-molded river clay vessels and architectural relief plaques inspired by Kantajew & Paharpur.',
        '/images/terracotta-vase.svg', 4);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Brass & Bell Metal', 'brass-bell-metal', 'Dhamrai & Islampur',
        'Lost-wax cast brass and kansa bell-metal pieces forged in centuries-old Dhamrai foundries.',
        '/images/brass-lamp.jpg', 5);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Cane & Shitalpati', 'cane-shitalpati', 'Sylhet & Barishal',
        'Hand-split murta cane cool mats and woven bamboo baskets crafted in the wetlands of Sylhet.',
        '/images/shitalpati-mat.jpg', 6);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Agro Herbs & Fresh Botanicals', 'agro-herbs-botanicals', 'Gazipur, Bogura & Chattogram Hills',
        'Sun-dried heritage botanical leaves, farm-fresh aloe vera, and hill-grown turmeric rhizomes harvested by Bangladeshi agro collectives.',
        '/images/dried-moringa-leaves.jpg', 7);

INSERT INTO PRODUCT_CATEGORIES (NAME, SLUG, ORIGIN_REGION, DESCRIPTION, IMAGE_URL, DISPLAY_ORDER)
VALUES ('Agro Botanical & Spice Powders', 'agro-botanical-powders', 'Rajshahi, Kushtia & Rangpur',
        'Stone-milled superfood, herbal, and culinary powders — Moringa, Henna, Halud Turmeric, and Beetroot — crafted with zero fillers.',
        '/images/moringa-powder.jpg', 8);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'jamdani-muslin'),
  'HRT-JAM-001', 'Dhakai 100-Count Panna Hajar Jamdani Saree', 'dhakai-panna-hajar-jamdani-saree',
  'Ustad Abdul Karim Weaver Guild', 'Noapara, Rupganj, Narayanganj', '17th Century Mughal Court Lineage',
  'Woven over 45 days on a traditional pit loom beside the Shitalakshya river, this 100-count cotton Jamdani carries interlocking Panna Hajar motifs inlaid by hand.',
  '100-count handspun Egyptian & Phuti Karpas blend cotton, gold zari border',
  '5.5 meters x 1.18 meters', 24500, 28000, 6, '/images/jamdani-saree.jpg', '["/images/jamdani-saree.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'nakshi-kantha'),
  'HRT-NAK-002', 'Jamalpur Lotus Mandala Nakshi Kantha Throw', 'jamalpur-lotus-mandala-nakshi-kantha',
  'Suraiya Begum Collective', 'Melandaha, Jamalpur', '19th Century Rural Bengal Folk Craft',
  'Layered vintage cotton cloths joined with thousands of concentric running stitches in crimson, indigo, and saffron threads.',
  '100% layered heirloom cotton with hand-dyed embroidery thread',
  '225 cm x 150 cm', 9800, 11500, 12, '/images/nakshi-kantha.jpg', '["/images/nakshi-kantha.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'rajshahi-silk'),
  'HRT-SLK-003', 'Rajshahi Balaka Mulberry Silk Dupatta & Stole', 'rajshahi-balaka-mulberry-silk',
  'Sopura Silk Artisans Co-op', 'Boalia, Rajshahi', '18th Century Silk Trade Heritage',
  'Reeled from locally cultivated mulberry cocoons in Rajshahi and dyed in deep Padma terracotta and antique gold.',
  '100% pure Rajshahi mulberry silk with handwoven zari borders',
  '2.4 meters x 0.9 meters', 7200, 8400, 15, '/images/rajshahi-silk.svg', '["/images/rajshahi-silk.svg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'terracotta-pottery'),
  'HRT-TER-004', 'Paharpur Relief Hand-Carved Terracotta Amphora', 'paharpur-relief-terracotta-amphora',
  'Pal Para Pottery Studio', 'Dhamrai, Dhaka District bangladesh', 'Pala Dynasty 8th Century Inspiration',
  'Thrown from mineral-rich alluvial clay and carved while leather-hard with lotus-scroll motifs echoing Paharpur terracotta plaques.',
  'Kiln-fired alluvial Bengal terracotta clay',
  '38 cm height x 24 cm diameter', 4600, 5200, 9, '/images/terracotta-vase.svg', '["/images/terracotta-vase.svg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'brass-bell-metal'),
  'HRT-BRS-005', 'Dhamrai Lost-Wax Cast Brass Pradip Oil Lamp', 'dhamrai-lost-wax-brass-pradip',
  'Sukanta Banik Foundry', 'Rathkhola, Dhamrai', '200-Year Dhamrai Bronze Casting Guild',
  'Created using Madhuchista Vidhana (lost-wax) casting where beeswax threads are sculpted over a clay core before pouring molten brass.',
  'Solid antique-finish cast brass',
  '32 cm height x 16 cm base', 6400, 7500, 8, '/images/brass-lamp.jpg', '["/images/brass-lamp.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'cane-shitalpati'),
  'HRT-SHP-006', 'Sylhet UNESCO Shitalpati Geometric Cool Mat', 'sylhet-shitalpati-cool-mat',
  'Balaganj Patikar Guild', 'Balaganj, Sylhet', 'UNESCO Intangible Cultural Heritage (2017)',
  'Woven from ultra-fine strips of green murta cane soaked in haor waters, producing a naturally cooling glossy mat.',
  'Hand-split natural murta cane',
  '210 cm x 135 cm', 5500, 6200, 10, '/images/shitalpati-mat.jpg', '["/images/shitalpati-mat.jpg"]', 0, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'jamdani-muslin'),
  'HRT-JAM-007', 'Sonargaon Ivory & Indigo Jamdani Panjabi Fabric', 'sonargaon-ivory-indigo-jamdani-panjabi',
  'Master Weaver Rafiqul Islam', 'Sonargaon, Narayanganj', 'Bengal Sultanate Loom Tradition',
  'Crisp unbleached ivory handloom cotton embellished with deep natural-indigo Jamdani bootis for ceremonial wear.',
  '80-count handloom cotton with natural indigo weft motifs',
  '3.25 meters x 1.12 meters', 8900, NULL, 11, '/images/jamdani-panjabi.jpg', '["/images/jamdani-panjabi.jpg"]', 0, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'brass-bell-metal'),
  'HRT-BRS-008', 'Islampur Hand-Beaten Kansa Royal Dining Thali Set', 'islampur-kansa-royal-dining-set',
  'Kansa Shilpi Samiti', 'Islampur, Jamalpur', '300-Year Bell Metal Forging Craft',
  'Hammered over wood-fired anvils from resonant bell-metal alloy featuring an engraved platter, two bowls, and a fluted goblet.',
  'Traditional 78:22 copper-tin bell metal (Kansa)',
  '34 cm platter + 2 bowls + 1 tumbler', 11200, 12800, 5, '/images/kansa-thali.jpg', '["/images/kansa-thali.jpg"]', 0, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-herbs-botanicals'),
  'HRT-AGR-009', 'Dried Moringa Leaves', 'dried-moringa-leaves',
  'Barendra Green Agro Collective', 'Shibganj, Bogura', 'Traditional Sajna Botanical Harvest',
  'Shade-dried tender Moringa oleifera (Sajna) leaves harvested at dawn in northern Bengal to preserve chlorophyll, antioxidants, and natural mineral potency for herbal infusions.',
  '100% pure shade-dried whole Moringa oleifera leaves',
  '250g airtight kraft pouch', 480, 580, 35, '/images/dried-moringa-leaves.jpg', '["/images/dried-moringa-leaves.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-botanical-powders'),
  'HRT-AGR-010', 'Moringa Powder', 'moringa-powder',
  'Padma Organic Millers Co-op', 'Paba, Rajshahi', 'Cold-Milled Superfood Tradition',
  'Finely micro-milled from shade-dried Rajshahi moringa leaves at low temperature so smoothies, broths, and wellness blends retain vibrant emerald color and rich plant protein.',
  '100% pure cold-milled Moringa leaf powder',
  '200g glass jar / zip pouch', 650, 780, 40, '/images/moringa-powder.jpg', '["/images/moringa-powder.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-herbs-botanicals'),
  'HRT-AGR-011', 'Dried Henna Leaves', 'dried-henna-leaves',
  'Sonali Mehendi Growers Guild', 'Kapasia, Gazipur', 'Centuries-Old Bengal Mehendi Heritage',
  'Sun-cured Lawsonia inermis leaves cultivated in Gazipur red-soil orchards, hand-sorted free of stems for traditional herbal hair conditioning and bridal paste preparation.',
  '100% natural sun-dried whole Henna leaves',
  '250g moisture-sealed pack', 420, 500, 30, '/images/dried-henna-leaves.jpg', '["/images/dried-henna-leaves.jpg"]', 0, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-botanical-powders'),
  'HRT-AGR-012', 'Henna Powder', 'henna-powder',
  'Kushtia Botanical Mill', 'Bheramara, Kushtia', 'Triple-Sifted Rajasthani-Bengal Craft',
  'Triple-sifted through fine muslin cloth from fresh-crop Bangladeshi henna leaves, delivering smooth, dye-rich paste with deep natural lawsone stain and zero chemical additives.',
  '100% triple-sifted organic Henna leaf powder',
  '250g resealable heritage tin', 520, 620, 38, '/images/henna-powder.jpg', '["/images/henna-powder.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-herbs-botanicals'),
  'HRT-AGR-013', 'Aloe Vera Leaf', 'aloe-vera-leaf',
  'Natore Medicinal Plant Guild', 'Luxmipur, Natore', 'Bangladeshi Medicinal Flora Belt',
  'Thick, mature, gel-rich Aloe barbadensis leaves cut fresh to order in Natore — Bangladesh''s renowned medicinal herb capital — ideal for raw skincare, hair masks, and cooling drinks.',
  'Freshly harvested whole organic Aloe Vera leaves',
  '1 kg bundle (2–3 thick leaves)', 260, 320, 45, '/images/aloe-vera-leaf.jpg', '["/images/aloe-vera-leaf.jpg"]', 0, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-herbs-botanicals'),
  'HRT-AGR-014', 'Fresh Turmeric', 'fresh-turmeric',
  'Chittagong Hill Agro Co-op', 'Dighinala, Khagrachari', 'High-Curcumin Hill Terrace Farming',
  'Plump, aromatic raw Pahari Halud rhizomes grown in mineral-rich Khagrachari hill soil without synthetic pesticides, prized for golden wellness shots and traditional Bengali curries.',
  'Freshly dug raw organic hill turmeric rhizomes',
  '500g breathable jute pack', 340, 400, 50, '/images/fresh-turmeric.jpg', '["/images/fresh-turmeric.jpg"]', 0, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-botanical-powders'),
  'HRT-AGR-015', 'Turmeric Powder', 'turmeric-powder',
  'Khagrachari Spice Artisans', 'Matiranga, Khagrachari', 'Sun-Cured High-Curcumin Milling',
  'Prepared by boiling, sun-drying, and stone-grinding single-origin Pahari Halud roots for high curcumin content, earthy fragrance, and rich golden hue in every pinch.',
  '100% pure single-origin hill turmeric powder',
  '250g airtight glass jar', 450, 540, 42, '/images/turmeric-powder.jpg', '["/images/turmeric-powder.jpg"]', 1, 1
);

INSERT INTO PRODUCTS (
  CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
  MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON, IS_FEATURED, BD_ONLY_PURCHASE
) VALUES (
  (SELECT CATEGORY_ID FROM PRODUCT_CATEGORIES WHERE SLUG = 'agro-botanical-powders'),
  'HRT-AGR-016', 'Beetroot Powder', 'beetroot-powder',
  'Teesta Valley Agro Works', 'Gangachara, Rangpur', 'Low-Heat Dehydrated Root Craft',
  'Slow-dehydrated Rangpur winter beetroots ground into a silky ruby-crimson powder packed with natural nitrates and betalains for smoothies, natural baking tints, and wellness lattes.',
  '100% pure dehydrated red beetroot powder',
  '200g UV-protected pouch', 720, 850, 32, '/images/beetroot-powder.jpg', '["/images/beetroot-powder.jpg"]', 0, 1
);

-- Demo BD Customer (password: heritage123, hashed with BCrypt in Spring Boot DataInitializer too)
INSERT INTO APP_USERS (
  FULL_NAME, EMAIL, PHONE, EMAIL_VERIFIED, PHONE_VERIFIED, EMAIL_VERIFIED_AT, PHONE_VERIFIED_AT,
  PASSWORD_HASH, COUNTRY_CODE, ROLE
) VALUES (
  'Farhana Rahman', 'farhana@dhakaheritage.bd', '01711223344', 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP,
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'BD', 'CUSTOMER'
);

INSERT INTO USER_ADDRESSES (
  USER_ID, RECIPIENT_NAME, PHONE, DIVISION, DISTRICT, POSTAL_CODE, STREET_ADDRESS, COUNTRY_CODE, IS_DEFAULT
) VALUES (
  (SELECT USER_ID FROM APP_USERS WHERE EMAIL = 'farhana@dhakaheritage.bd'),
  'Farhana Rahman', '01711223344', 'Dhaka', 'Dhaka', '1212', 'House 18, Road 71, Gulshan 2', 'BD', 1
);

COMMIT;
