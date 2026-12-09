const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function seed(prisma) {
  const categories = [
    {
      name: 'Jamdani & Muslin',
      slug: 'jamdani-muslin',
      originRegion: 'Sonargaon & Rupganj, Narayanganj',
      description: 'UNESCO-recognized handloom muslin woven along the Shitalakshya river with geometric floral motifs.',
      imageUrl: '/images/jamdani-saree.jpg',
      displayOrder: 1
    },
    {
      name: 'Nakshi Kantha',
      slug: 'nakshi-kantha',
      originRegion: 'Jamalpur & Jessore',
      description: 'Heirloom running-stitch quilts embroidered by rural women collectives narrating folklore and riverine life.',
      imageUrl: '/images/nakshi-kantha.jpg',
      displayOrder: 2
    },
    {
      name: 'Rajshahi Silk',
      slug: 'rajshahi-silk',
      originRegion: 'Rajshahi & Chapainawabganj',
      description: 'Lustrous mulberry and endi silk handwoven in northern Bengal with heritage zari borders.',
      imageUrl: '/images/rajshahi-silk.svg',
      displayOrder: 3
    },
    {
      name: 'Terracotta & Pottery',
      slug: 'terracotta-pottery',
      originRegion: 'Dhamrai & Bogura',
      description: 'Hand-molded river clay vessels and architectural relief plaques inspired by Kantajew & Paharpur.',
      imageUrl: '/images/terracotta-vase.svg',
      displayOrder: 4
    },
    {
      name: 'Brass & Bell Metal',
      slug: 'brass-bell-metal',
      originRegion: 'Dhamrai & Islampur',
      description: 'Lost-wax cast brass and kansa bell-metal pieces forged in centuries-old Dhamrai foundries.',
      imageUrl: '/images/brass-lamp.jpg',
      displayOrder: 5
    },
    {
      name: 'Cane & Shitalpati',
      slug: 'cane-shitalpati',
      originRegion: 'Sylhet & Barishal',
      description: 'Hand-split murta cane cool mats and woven bamboo baskets crafted in the wetlands of Sylhet.',
      imageUrl: '/images/shitalpati-mat.jpg',
      displayOrder: 6
    },
    {
      name: 'Agro Herbs & Fresh Botanicals',
      slug: 'agro-herbs-botanicals',
      originRegion: 'Gazipur, Bogura & Chattogram Hills',
      description: 'Sun-dried heritage botanical leaves, farm-fresh aloe vera, and hill-grown turmeric rhizomes harvested by Bangladeshi agro collectives.',
      imageUrl: '/images/dried-moringa-leaves.jpg',
      displayOrder: 7
    },
    {
      name: 'Agro Botanical & Spice Powders',
      slug: 'agro-botanical-powders',
      originRegion: 'Rajshahi, Kushtia & Rangpur',
      description: 'Stone-milled superfood, herbal, and culinary powders — Moringa, Henna, Halud Turmeric, and Beetroot — crafted with zero fillers.',
      imageUrl: '/images/moringa-powder.jpg',
      displayOrder: 8
    }
  ];

  const categoryBySlug = {};
  for (const cat of categories) {
    const saved = await prisma.productCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat
    });
    categoryBySlug[cat.slug] = saved;
  }

  const products = [
    {
      categorySlug: 'jamdani-muslin',
      sku: 'HRT-JAM-001',
      name: 'Dhakai 100-Count Panna Hajar Jamdani Saree',
      slug: 'dhakai-panna-hajar-jamdani-saree',
      artisanName: 'Ustad Abdul Karim Weaver Guild',
      heritageOrigin: 'Noapara, Rupganj, Narayanganj',
      craftEra: '17th Century Mughal Court Lineage',
      story: 'Woven over 45 days on a traditional pit loom beside the Shitalakshya river, this 100-count cotton Jamdani carries interlocking Panna Hajar ("thousand emeralds") motifs inlaid by hand with supplementary weft threads.',
      material: '100-count handspun Egyptian & Phuti Karpas blend cotton, gold zari border',
      dimensions: '5.5 meters × 1.18 meters (with blouse piece)',
      priceBdt: 24500,
      compareAtBdt: 28000,
      stockQty: 6,
      imageUrl: '/images/jamdani-saree.jpg',
      galleryJson: JSON.stringify(['/images/jamdani-saree.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'nakshi-kantha',
      sku: 'HRT-NAK-002',
      name: 'Jamalpur Lotus Mandala Nakshi Kantha Throw',
      slug: 'jamalpur-lotus-mandala-nakshi-kantha',
      artisanName: 'Suraiya Begum Collective',
      heritageOrigin: 'Melandaha, Jamalpur',
      craftEra: '19th Century Rural Bengal Folk Craft',
      story: 'Layered vintage cotton cloths joined with thousands of concentric running stitches in crimson, indigo, and saffron threads. Each lotus petal encodes blessings of harvest abundance and river serenity.',
      material: '100% layered heirloom cotton with hand-dyed embroidery thread',
      dimensions: '225 cm × 150 cm',
      priceBdt: 9800,
      compareAtBdt: 11500,
      stockQty: 12,
      imageUrl: '/images/nakshi-kantha.jpg',
      galleryJson: JSON.stringify(['/images/nakshi-kantha.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'rajshahi-silk',
      sku: 'HRT-SLK-003',
      name: 'Rajshahi Balaka Mulberry Silk Dupatta & Stole',
      slug: 'rajshahi-balaka-mulberry-silk',
      artisanName: 'Sopura Silk Artisans Co-op',
      heritageOrigin: 'Boalia, Rajshahi',
      craftEra: '18th Century Silk Trade Heritage',
      story: 'Reeled from locally cultivated mulberry cocoons in Rajshahi and dyed in deep Padma terracotta and antique gold. Soft drape with woven temple-spire pallu.',
      material: '100% pure Rajshahi mulberry silk with handwoven zari borders',
      dimensions: '2.4 meters × 0.9 meters',
      priceBdt: 7200,
      compareAtBdt: 8400,
      stockQty: 15,
      imageUrl: '/images/rajshahi-silk.svg',
      galleryJson: JSON.stringify(['/images/rajshahi-silk.svg']),
      isFeatured: 1
    },
    {
      categorySlug: 'terracotta-pottery',
      sku: 'HRT-TER-004',
      name: 'Paharpur Relief Hand-Carved Terracotta Amphora',
      slug: 'paharpur-relief-terracotta-amphora',
      artisanName: 'Pal Para Pottery Studio',
      heritageOrigin: 'Dhamrai, Dhaka District, Bangladesh',
      craftEra: 'Pala Dynasty 8th Century Inspiration',
      story: 'Thrown from mineral-rich alluvial clay and carved while leather-hard with lotus-scroll motifs echoing the terracotta plaques of Somapura Mahavihara in Paharpur.',
      material: 'Kiln-fired alluvial Bengal terracotta clay, natural mineral slip',
      dimensions: '38 cm height × 24 cm diameter',
      priceBdt: 4600,
      compareAtBdt: 5200,
      stockQty: 9,
      imageUrl: '/images/terracotta-vase.svg',
      galleryJson: JSON.stringify(['/images/terracotta-vase.svg']),
      isFeatured: 1
    },
    {
      categorySlug: 'brass-bell-metal',
      sku: 'HRT-BRS-005',
      name: 'Dhamrai Lost-Wax Cast Brass Pradip Oil Lamp',
      slug: 'dhamrai-lost-wax-brass-pradip',
      artisanName: 'Sukanta Banik Foundry',
      heritageOrigin: 'Rathkhola, Dhamrai',
      craftEra: '200-Year Dhamrai Bronze Casting Guild',
      story: 'Created using the ancient Madhuchista Vidhana (lost-wax) technique, where beeswax threads are sculpted over a clay core before molten brass is poured and hand-burnished.',
      material: 'Solid antique-finish cast brass',
      dimensions: '32 cm height × 16 cm base',
      priceBdt: 6400,
      compareAtBdt: 7500,
      stockQty: 8,
      imageUrl: '/images/brass-lamp.jpg',
      galleryJson: JSON.stringify(['/images/brass-lamp.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'cane-shitalpati',
      sku: 'HRT-SHP-006',
      name: 'Sylhet UNESCO Shitalpati Geometric Cool Mat',
      slug: 'sylhet-shitalpati-cool-mat',
      artisanName: 'Balaganj Patikar Guild',
      heritageOrigin: 'Balaganj, Sylhet',
      craftEra: 'UNESCO Intangible Cultural Heritage (2017)',
      story: 'Woven from ultra-fine strips of green murta cane soaked in haor waters, producing a naturally cooling glossy mat adorned with traditional diamond and river-wave patterns.',
      material: 'Hand-split natural murta (Schumannianthus dichotomus) cane',
      dimensions: '210 cm × 135 cm',
      priceBdt: 5500,
      compareAtBdt: 6200,
      stockQty: 10,
      imageUrl: '/images/shitalpati-mat.jpg',
      galleryJson: JSON.stringify(['/images/shitalpati-mat.jpg']),
      isFeatured: 0
    },
    {
      categorySlug: 'jamdani-muslin',
      sku: 'HRT-JAM-007',
      name: 'Sonargaon Ivory & Indigo Jamdani Panjabi Fabric',
      slug: 'sonargaon-ivory-indigo-jamdani-panjabi',
      artisanName: 'Master Weaver Rafiqul Islam',
      heritageOrigin: 'Sonargaon, Narayanganj',
      craftEra: 'Bengal Sultanate Loom Tradition',
      story: 'Crisp unbleached ivory handloom cotton embellished with deep natural-indigo Jamdani bootis, tailored as an unstitched heirloom length for ceremonial wear.',
      material: '80-count handloom cotton with natural indigo weft motifs',
      dimensions: '3.25 meters × 1.12 meters',
      priceBdt: 8900,
      compareAtBdt: null,
      stockQty: 11,
      imageUrl: '/images/jamdani-panjabi.jpg',
      galleryJson: JSON.stringify(['/images/jamdani-panjabi.jpg']),
      isFeatured: 0
    },
    {
      categorySlug: 'brass-bell-metal',
      sku: 'HRT-BRS-008',
      name: 'Islampur Hand-Beaten Kansa Royal Dining Thali Set',
      slug: 'islampur-kansa-royal-dining-set',
      artisanName: 'Kansa Shilpi Samiti',
      heritageOrigin: 'Islampur, Jamalpur',
      craftEra: '300-Year Bell Metal Forging Craft',
      story: 'Hammered over wood-fired anvils from resonant bell-metal alloy (copper and tin), featuring a central engraved platter, two bowls, and a fluted goblet.',
      material: 'Traditional 78:22 copper-tin bell metal (Kansa)',
      dimensions: '34 cm platter + 2 bowls + 1 tumbler',
      priceBdt: 11200,
      compareAtBdt: 12800,
      stockQty: 5,
      imageUrl: '/images/kansa-thali.jpg',
      galleryJson: JSON.stringify(['/images/kansa-thali.jpg']),
      isFeatured: 0
    },
    {
      categorySlug: 'agro-herbs-botanicals',
      sku: 'HRT-AGR-009',
      name: 'Dried Moringa Leaves',
      slug: 'dried-moringa-leaves',
      artisanName: 'Barendra Green Agro Collective',
      heritageOrigin: 'Shibganj, Bogura',
      craftEra: 'Traditional Sajna Botanical Harvest',
      story: 'Shade-dried tender Moringa oleifera (Sajna) leaves harvested at dawn in northern Bengal to preserve chlorophyll, antioxidants, and natural mineral potency for herbal infusions.',
      material: '100% pure shade-dried whole Moringa oleifera leaves',
      dimensions: '250g airtight kraft pouch',
      priceBdt: 480,
      compareAtBdt: 580,
      stockQty: 35,
      imageUrl: '/images/dried-moringa-leaves.jpg',
      galleryJson: JSON.stringify(['/images/dried-moringa-leaves.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'agro-botanical-powders',
      sku: 'HRT-AGR-010',
      name: 'Moringa Powder',
      slug: 'moringa-powder',
      artisanName: 'Padma Organic Millers Co-op',
      heritageOrigin: 'Paba, Rajshahi',
      craftEra: 'Cold-Milled Superfood Tradition',
      story: 'Finely micro-milled from shade-dried Rajshahi moringa leaves at low temperature so smoothies, broths, and wellness blends retain vibrant emerald color and rich plant protein.',
      material: '100% pure cold-milled Moringa leaf powder',
      dimensions: '200g glass jar / zip pouch',
      priceBdt: 650,
      compareAtBdt: 780,
      stockQty: 40,
      imageUrl: '/images/moringa-powder.jpg',
      galleryJson: JSON.stringify(['/images/moringa-powder.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'agro-herbs-botanicals',
      sku: 'HRT-AGR-011',
      name: 'Dried Henna Leaves',
      slug: 'dried-henna-leaves',
      artisanName: 'Sonali Mehendi Growers Guild',
      heritageOrigin: 'Kapasia, Gazipur',
      craftEra: 'Centuries-Old Bengal Mehendi Heritage',
      story: 'Sun-cured Lawsonia inermis leaves cultivated in Gazipur red-soil orchards, hand-sorted free of stems for traditional herbal hair conditioning and bridal paste preparation.',
      material: '100% natural sun-dried whole Henna leaves',
      dimensions: '250g moisture-sealed pack',
      priceBdt: 420,
      compareAtBdt: 500,
      stockQty: 30,
      imageUrl: '/images/dried-henna-leaves.jpg',
      galleryJson: JSON.stringify(['/images/dried-henna-leaves.jpg']),
      isFeatured: 0
    },
    {
      categorySlug: 'agro-botanical-powders',
      sku: 'HRT-AGR-012',
      name: 'Henna Powder',
      slug: 'henna-powder',
      artisanName: 'Kushtia Botanical Mill',
      heritageOrigin: 'Bheramara, Kushtia',
      craftEra: 'Triple-Sifted Bengal Mehendi Craft',
      story: 'Triple-sifted through fine muslin cloth from fresh-crop Bangladeshi henna leaves, delivering smooth, dye-rich paste with deep natural lawsone stain and zero chemical additives.',
      material: '100% triple-sifted organic Henna leaf powder',
      dimensions: '250g resealable heritage tin',
      priceBdt: 520,
      compareAtBdt: 620,
      stockQty: 38,
      imageUrl: '/images/henna-powder.jpg',
      galleryJson: JSON.stringify(['/images/henna-powder.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'agro-herbs-botanicals',
      sku: 'HRT-AGR-013',
      name: 'Aloe Vera Leaf',
      slug: 'aloe-vera-leaf',
      artisanName: 'Natore Medicinal Plant Guild',
      heritageOrigin: 'Luxmipur, Natore',
      craftEra: 'Bangladeshi Medicinal Flora Belt',
      story: 'Thick, mature, gel-rich Aloe barbadensis leaves cut fresh to order in Natore — Bangladesh’s renowned medicinal herb capital — ideal for raw skincare, hair masks, and cooling drinks.',
      material: 'Freshly harvested whole organic Aloe Vera leaves',
      dimensions: '1 kg bundle (2–3 thick leaves)',
      priceBdt: 260,
      compareAtBdt: 320,
      stockQty: 45,
      imageUrl: '/images/aloe-vera-leaf.jpg',
      galleryJson: JSON.stringify(['/images/aloe-vera-leaf.jpg']),
      isFeatured: 0
    },
    {
      categorySlug: 'agro-herbs-botanicals',
      sku: 'HRT-AGR-014',
      name: 'Fresh Turmeric',
      slug: 'fresh-turmeric',
      artisanName: 'Chittagong Hill Agro Co-op',
      heritageOrigin: 'Dighinala, Khagrachari',
      craftEra: 'High-Curcumin Hill Terrace Farming',
      story: 'Plump, aromatic raw Pahari Halud rhizomes grown in mineral-rich Khagrachari hill soil without synthetic pesticides, prized for golden wellness shots and traditional Bengali curries.',
      material: 'Freshly dug raw organic hill turmeric rhizomes',
      dimensions: '500g breathable jute pack',
      priceBdt: 340,
      compareAtBdt: 400,
      stockQty: 50,
      imageUrl: '/images/fresh-turmeric.jpg',
      galleryJson: JSON.stringify(['/images/fresh-turmeric.jpg']),
      isFeatured: 0
    },
    {
      categorySlug: 'agro-botanical-powders',
      sku: 'HRT-AGR-015',
      name: 'Turmeric Powder',
      slug: 'turmeric-powder',
      artisanName: 'Khagrachari Spice Artisans',
      heritageOrigin: 'Matiranga, Khagrachari',
      craftEra: 'Sun-Cured High-Curcumin Milling',
      story: 'Prepared by boiling, sun-drying, and stone-grinding single-origin Pahari Halud roots for high curcumin content, earthy fragrance, and rich golden hue in every pinch.',
      material: '100% pure single-origin hill turmeric powder',
      dimensions: '250g airtight glass jar',
      priceBdt: 450,
      compareAtBdt: 540,
      stockQty: 42,
      imageUrl: '/images/turmeric-powder.jpg',
      galleryJson: JSON.stringify(['/images/turmeric-powder.jpg']),
      isFeatured: 1
    },
    {
      categorySlug: 'agro-botanical-powders',
      sku: 'HRT-AGR-016',
      name: 'Beetroot Powder',
      slug: 'beetroot-powder',
      artisanName: 'Teesta Valley Agro Works',
      heritageOrigin: 'Gangachara, Rangpur',
      craftEra: 'Low-Heat Dehydrated Root Craft',
      story: 'Slow-dehydrated Rangpur winter beetroots ground into a silky ruby-crimson powder packed with natural nitrates and betalains for smoothies, natural baking tints, and wellness lattes.',
      material: '100% pure dehydrated red beetroot powder',
      dimensions: '200g UV-protected pouch',
      priceBdt: 720,
      compareAtBdt: 850,
      stockQty: 32,
      imageUrl: '/images/beetroot-powder.jpg',
      galleryJson: JSON.stringify(['/images/beetroot-powder.jpg']),
      isFeatured: 0
    }
  ];

  for (const prod of products) {
    const { categorySlug, ...data } = prod;
    const categoryId = categoryBySlug[categorySlug].categoryId;
    await prisma.product.upsert({
      where: { slug: data.slug },
      update: { ...data, categoryId },
      create: { ...data, categoryId, bdOnlyPurchase: 1, isActive: 1 }
    });
  }

  const existingDemo = await prisma.appUser.findUnique({
    where: { email: 'farhana@dhakaheritage.bd' }
  });

  if (!existingDemo) {
    const now = new Date();
    const demoUser = await prisma.appUser.create({
      data: {
        fullName: 'Farhana Rahman',
        email: 'farhana@dhakaheritage.bd',
        phone: '01711223344',
        emailVerified: 1,
        phoneVerified: 1,
        emailVerifiedAt: now,
        phoneVerifiedAt: now,
        passwordHash: hashPassword('heritage123'),
        countryCode: 'BD',
        role: 'CUSTOMER'
      }
    });

    await prisma.userAddress.create({
      data: {
        userId: demoUser.userId,
        recipientName: 'Farhana Rahman',
        phone: '01711223344',
        division: 'Dhaka',
        district: 'Dhaka',
        postalCode: '1212',
        streetAddress: 'House 18, Road 71, Gulshan 2',
        countryCode: 'BD',
        isDefault: 1
      }
    });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma)
    .then(() => {
      console.log('Prisma seed completed (8 categories, 16 products, demo BD user).');
    })
    .catch((err) => {
      console.error('Prisma seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { seed, hashPassword };
