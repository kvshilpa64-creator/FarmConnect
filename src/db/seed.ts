import { count, eq } from 'drizzle-orm';
import { hashPassword } from '../lib/auth-utils.ts';
import { db } from './index.ts';
import {
  categories,
  consumerProfiles,
  farmerProfiles,
  marketBenchmarks,
  products,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function migrateSingleProduceImages(): Promise<void> {
  const updates: Array<{
    matchName: string;
    newName?: string;
    newNameKn?: string;
    imageUrl: string;
  }> = [
    { matchName: 'Red Onions', imageUrl: '/src/assets/images/single_red_onions_1796307040772.jpg' },
    { matchName: 'Hassan Potatoes', imageUrl: '/src/assets/images/single_potatoes_1796307040605.jpg' },
    { matchName: 'Ooty-Style Carrots', imageUrl: '/src/assets/images/single_carrots_1796307041266.jpg' },
    { matchName: 'French Beans', imageUrl: '/src/assets/images/single_french_beans_1796307042619.jpg' },
    { matchName: 'Palak (Spinach)', imageUrl: '/src/assets/images/single_spinach_1796307042080.jpg' },
    { matchName: 'Guntur Green Chillies', imageUrl: '/src/assets/images/single_green_chillies_1796307044280.jpg' },
    { matchName: 'Fresh Coriander (Kothambari)', imageUrl: 'svg:coriander' },
    { matchName: "Ladies' Finger (Bhindi)", imageUrl: 'svg:bhindi' },
    {
      matchName: 'Fresh Pomegranate & Fruit Basket',
      newName: 'Fresh Bhagwa Pomegranates',
      newNameKn: 'ದಾಳಿಂಬೆ',
      imageUrl: 'svg:pomegranate',
    },
    { matchName: 'Fresh Bhagwa Pomegranates', imageUrl: 'svg:pomegranate' },
    { matchName: 'Yelakki Bananas (Nanjangud Variety)', imageUrl: 'svg:banana' },
    { matchName: 'Organic Finger Millet (Ragi)', imageUrl: 'svg:ragi' },
    { matchName: 'Golden Sweet Maize', imageUrl: 'svg:maize' },
    { matchName: 'Mandya Tender & Culinary Coconut', imageUrl: 'svg:coconut' },
  ];

  for (const u of updates) {
    const patch: Record<string, unknown> = { imageUrl: u.imageUrl };
    if (u.newName) patch.name = u.newName;
    if (u.newNameKn) patch.nameKn = u.newNameKn;
    await db.update(products).set(patch).where(eq(products.name, u.matchName));
  }
}

async function runSeed(): Promise<void> {
  const existingCatCount = await db.select({ value: count() }).from(categories);
  if ((existingCatCount[0]?.value ?? 0) > 0) {
    await migrateSingleProduceImages();
    return;
  }

  const categoryRows = await db
    .insert(categories)
    .values([
      {
        name: 'Leafy Vegetables',
        nameKn: 'ಸೊಪ್ಪುಗಳು',
        slug: 'leafy-vegetables',
        description: 'Morning-cut spinach, coriander, cabbage, and fresh leafy greens.',
        sortOrder: 1,
      },
      {
        name: 'Root Vegetables',
        nameKn: 'ಬೇರು ತರಕಾರಿಗಳು',
        slug: 'root-vegetables',
        description: 'Farm-fresh red onions, potatoes, and hill carrots.',
        sortOrder: 2,
      },
      {
        name: 'Fresh Fruits',
        nameKn: 'ತಾಜಾ ಹಣ್ಣುಗಳು',
        slug: 'fresh-fruits',
        description: 'Tree-ripened Yelakki bananas, pomegranates, papayas, and tender coconuts.',
        sortOrder: 3,
      },
      {
        name: 'Seasonal Vegetables',
        nameKn: 'ಋತುಮಾನದ ತರಕಾರಿಗಳು',
        slug: 'seasonal-vegetables',
        description: 'Peak-season tomatoes, French beans, cucumber, and cauliflower.',
        sortOrder: 4,
      },
      {
        name: 'Organic Vegetables',
        nameKn: 'ಸಾವಯವ ತರಕಾರಿಗಳು',
        slug: 'organic-vegetables',
        description: 'Chemical-free naturally grown vegetables, brinjal, and finger millet.',
        sortOrder: 5,
      },
      {
        name: 'Other Vegetables',
        nameKn: 'ಇತರ ತರಕಾರಿಗಳು',
        slug: 'other-vegetables',
        description: 'Green chillies, bhindi, sweet maize, and traditional Karnataka staples.',
        sortOrder: 6,
      },
    ])
    .onConflictDoNothing()
    .returning();

  const allCats =
    categoryRows.length > 0 ? categoryRows : await db.select().from(categories);
  const catMap = new Map(allCats.map((c) => [c.slug, c.id]));

  const existingProdCount = await db.select({ value: count() }).from(products);
  if ((existingProdCount[0]?.value ?? 0) > 0) {
    return;
  }

  const demoFarmerPasswordHash = hashPassword('Farmer@123');
  const demoConsumerPasswordHash = hashPassword('Consumer@123');

  const demoFarmers = [
    {
      uid: 'demo-farmer-kolar-1',
      email: 'ramesh.kolar@demo.raithaconnect.in',
      fullName: 'Ramesh Gowda',
      mobileNumber: '9845011201',
      village: 'Vemagal',
      district: 'Kolar',
      farmLocation: 'Survey 42, Vemagal Hobli, Kolar Taluk',
      bio: 'Third-generation vegetable grower specializing in Nati tomatoes, French beans, and green chillies using drip irrigation.',
    },
    {
      uid: 'demo-farmer-mandya-2',
      email: 'lakshmi.mandya@demo.raithaconnect.in',
      fullName: 'Lakshmi Narayana',
      mobileNumber: '9845011202',
      village: 'Maddur',
      district: 'Mandya',
      farmLocation: 'Cauvery Basin Plot 18, Maddur, Mandya',
      bio: 'Cultivates chemical-free spinach, coriander, Yelakki bananas, tender coconuts, and organic ragi.',
    },
    {
      uid: 'demo-farmer-belagavi-3',
      email: 'basavaraj.belagavi@demo.raithaconnect.in',
      fullName: 'Basavaraj Patil',
      mobileNumber: '9845011203',
      village: 'Bailhongal',
      district: 'Belagavi',
      farmLocation: 'Malaprabha Road Farm, Bailhongal, Belagavi',
      bio: 'Red onion, potato, pomegranate, and sweet maize producer supplying fresh sacks directly from farm sheds.',
    },
    {
      uid: 'demo-farmer-hassan-4',
      email: 'kavitha.hassan@demo.raithaconnect.in',
      fullName: 'Kavitha Hegde',
      mobileNumber: '9845011204',
      village: 'Sakleshpur',
      district: 'Hassan',
      farmLocation: 'Hemavathi Valley Farm, Alur, Hassan',
      bio: 'Grows crisp mountain carrots, cabbage, cauliflower, and brinjal with natural rain-fed soil care.',
    },
  ];

  const farmerIds: Record<string, number> = {};
  for (const f of demoFarmers) {
    const inserted = await db
      .insert(users)
      .values({
        uid: f.uid,
        email: f.email,
        passwordHash: demoFarmerPasswordHash,
        role: 'farmer',
        fullName: f.fullName,
        mobileNumber: f.mobileNumber,
        isActive: true,
      })
      .onConflictDoNothing()
      .returning();

    let userId = inserted[0]?.id;
    if (!userId) {
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.uid, f.uid))
        .limit(1);
      userId = existing[0]!.id;
    }
    farmerIds[f.uid] = userId;

    await db
      .insert(farmerProfiles)
      .values({
        userId,
        village: f.village,
        district: f.district,
        farmLocation: f.farmLocation,
        bio: f.bio,
        verified: true,
        isDemo: true,
      })
      .onConflictDoNothing();
  }

  // Test Consumer account with real password verification
  const demoConsumerRes = await db
    .insert(users)
    .values({
      uid: 'demo-consumer-blr-1',
      email: 'ananya.bengaluru@demo.raithaconnect.in',
      passwordHash: demoConsumerPasswordHash,
      role: 'consumer',
      fullName: 'Ananya Rao',
      mobileNumber: '9845099801',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  if (demoConsumerRes[0]) {
    await db
      .insert(consumerProfiles)
      .values({
        userId: demoConsumerRes[0].id,
        deliveryAddress: '14, 3rd Cross, Indiranagar Stage 2',
        villageOrTown: 'Bengaluru',
        district: 'Bengaluru Urban',
        pinCode: '560038',
        isDemo: true,
      })
      .onConflictDoNothing();
  }

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const fKolar = farmerIds['demo-farmer-kolar-1']!;
  const fMandya = farmerIds['demo-farmer-mandya-2']!;
  const fBelagavi = farmerIds['demo-farmer-belagavi-3']!;
  const fHassan = farmerIds['demo-farmer-hassan-4']!;

  await db.insert(products).values([
    {
      farmerId: fKolar,
      categoryId: catMap.get('seasonal-vegetables')!,
      name: 'Nati Tomatoes',
      nameKn: 'ನಾಟಿ ಟೊಮೆಟೊ',
      unit: 'kg',
      pricePerUnit: 28,
      availableQty: 140,
      harvestDate: today,
      description: 'Vine-ripened tangy Karnataka Nati tomatoes harvested at sunrise in Vemagal.',
      farmLocation: 'Vemagal Hobli, Kolar',
      district: 'Kolar',
      imageUrl: '/src/assets/images/veg_tomatoes_crate_1796129011861.jpg',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('organic-vegetables')!,
      name: 'Organic Hybrid Tomatoes',
      nameKn: 'ಸಾವಯವ ಟೊಮೆಟೊ',
      unit: 'kg',
      pricePerUnit: 34,
      availableQty: 95,
      harvestDate: today,
      description: 'Naturally grown firm red tomatoes ideal for salads, rasam, and curries.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: '/src/assets/images/veg_tomatoes_crate_1796129011861.jpg',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fBelagavi,
      categoryId: catMap.get('root-vegetables')!,
      name: 'Red Onions',
      nameKn: 'ಕೆಂಪು ಈರುಳ್ಳಿ',
      unit: 'kg',
      pricePerUnit: 42,
      availableQty: 220,
      harvestDate: yesterday,
      description: 'Pungent, well-cured North Karnataka red onions sorted by uniform medium size.',
      farmLocation: 'Bailhongal, Belagavi',
      district: 'Belagavi',
      imageUrl: '/src/assets/images/single_red_onions_1796307040772.jpg',
      isAvailable: true,
      isSeasonal: false,
      isDemo: true,
    },
    {
      farmerId: fHassan,
      categoryId: catMap.get('root-vegetables')!,
      name: 'Hassan Potatoes',
      nameKn: 'ಆಲೂಗಡ್ಡೆ',
      unit: 'kg',
      pricePerUnit: 36,
      availableQty: 180,
      harvestDate: yesterday,
      description: 'Freshly dug, thin-skinned sandy-loam potatoes with rich earthy flavor.',
      farmLocation: 'Alur, Hassan',
      district: 'Hassan',
      imageUrl: '/src/assets/images/single_potatoes_1796307040605.jpg',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fHassan,
      categoryId: catMap.get('root-vegetables')!,
      name: 'Ooty-Style Carrots',
      nameKn: 'ಕ್ಯಾರೆಟ್',
      unit: 'kg',
      pricePerUnit: 54,
      availableQty: 75,
      harvestDate: today,
      description: 'Crisp, sweet deep-orange carrots washed in cold farm water.',
      farmLocation: 'Sakleshpur Road, Hassan',
      district: 'Hassan',
      imageUrl: '/src/assets/images/single_carrots_1796307041266.jpg',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fKolar,
      categoryId: catMap.get('seasonal-vegetables')!,
      name: 'French Beans',
      nameKn: 'ಹುರುಳಿಕಾಯಿ',
      unit: 'kg',
      pricePerUnit: 58,
      availableQty: 65,
      harvestDate: today,
      description: 'Tender, snap-fresh green beans picked early morning.',
      farmLocation: 'Vemagal Hobli, Kolar',
      district: 'Kolar',
      imageUrl: '/src/assets/images/single_french_beans_1796307042619.jpg',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('leafy-vegetables')!,
      name: 'Palak (Spinach)',
      nameKn: 'ಪಾಲಕ್ ಸೊಪ್ಪು',
      unit: 'bunch',
      pricePerUnit: 20,
      availableQty: 90,
      harvestDate: today,
      description: 'Lush, tender spinach bunches tied with natural jute twine.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: '/src/assets/images/single_spinach_1796307042080.jpg',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('leafy-vegetables')!,
      name: 'Fresh Coriander (Kothambari)',
      nameKn: 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು',
      unit: 'bunch',
      pricePerUnit: 15,
      availableQty: 120,
      harvestDate: today,
      description: 'Fragrant native coriander bunches with roots intact for longer freshness.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: 'svg:coriander',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fHassan,
      categoryId: catMap.get('leafy-vegetables')!,
      name: 'Green Cabbage',
      nameKn: 'ಎಲೆಕೋಸು',
      unit: 'piece',
      pricePerUnit: 30,
      availableQty: 80,
      harvestDate: today,
      description: 'Tightly packed, crisp sweet green cabbage heads (~800g each).',
      farmLocation: 'Alur, Hassan',
      district: 'Hassan',
      imageUrl: 'svg:cabbage',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fHassan,
      categoryId: catMap.get('seasonal-vegetables')!,
      name: 'Snowball Cauliflower',
      nameKn: 'ಹೂಕೋಸು',
      unit: 'piece',
      pricePerUnit: 38,
      availableQty: 55,
      harvestDate: today,
      description: 'Creamy-white, compact cauliflower florets wrapped in fresh outer leaves.',
      farmLocation: 'Alur, Hassan',
      district: 'Hassan',
      imageUrl: 'svg:cauliflower',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fKolar,
      categoryId: catMap.get('organic-vegetables')!,
      name: 'Purple Brinjal (Badanekayi)',
      nameKn: 'ಬದನೆಕಾಯಿ',
      unit: 'kg',
      pricePerUnit: 40,
      availableQty: 70,
      harvestDate: today,
      description: 'Glossy organic Karnataka brinjals ideal for ennegayi and sambar.',
      farmLocation: 'Vemagal Hobli, Kolar',
      district: 'Kolar',
      imageUrl: 'svg:brinjal',
      isAvailable: true,
      isSeasonal: false,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('seasonal-vegetables')!,
      name: 'Desi Cucumber (Southekayi)',
      nameKn: 'ಸೌತೆಕಾಯಿ',
      unit: 'kg',
      pricePerUnit: 34,
      availableQty: 65,
      harvestDate: today,
      description: 'Cooling, crunchy country cucumbers grown along river-irrigated trellises.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: 'svg:cucumber',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fKolar,
      categoryId: catMap.get('other-vegetables')!,
      name: 'Guntur Green Chillies',
      nameKn: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ',
      unit: 'kg',
      pricePerUnit: 68,
      availableQty: 45,
      harvestDate: today,
      description: 'Aromatic, spicy farm-fresh green chillies harvested daily.',
      farmLocation: 'Vemagal Hobli, Kolar',
      district: 'Kolar',
      imageUrl: '/src/assets/images/single_green_chillies_1796307044280.jpg',
      isAvailable: true,
      isSeasonal: false,
      isDemo: true,
    },
    {
      farmerId: fKolar,
      categoryId: catMap.get('other-vegetables')!,
      name: "Ladies' Finger (Bhindi)",
      nameKn: 'ಬೆಂಡೆಕಾಯಿ',
      unit: 'kg',
      pricePerUnit: 46,
      availableQty: 50,
      harvestDate: today,
      description: 'Soft, young okra pods free from tough fibers.',
      farmLocation: 'Vemagal Hobli, Kolar',
      district: 'Kolar',
      imageUrl: 'svg:bhindi',
      isAvailable: true,
      isSeasonal: false,
      isDemo: true,
    },
    {
      farmerId: fBelagavi,
      categoryId: catMap.get('fresh-fruits')!,
      name: 'Fresh Bhagwa Pomegranates',
      nameKn: 'ದಾಳಿಂಬೆ',
      unit: 'kg',
      pricePerUnit: 115,
      availableQty: 85,
      harvestDate: today,
      description: 'Ruby-red Bhagwa pomegranates direct from Belagavi orchards.',
      farmLocation: 'Bailhongal, Belagavi',
      district: 'Belagavi',
      imageUrl: 'svg:pomegranate',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('fresh-fruits')!,
      name: 'Yelakki Bananas (Nanjangud Variety)',
      nameKn: 'ಏಲಕ್ಕಿ ಬಾಳೆಹಣ್ಣು',
      unit: 'kg',
      pricePerUnit: 72,
      availableQty: 110,
      harvestDate: today,
      description: 'Naturally ripened aromatic sweet Yelakki bananas from Cauvery basin groves.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: 'svg:banana',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('organic-vegetables')!,
      name: 'Organic Finger Millet (Ragi)',
      nameKn: 'ಸಾವಯವ ರಾಗಿ',
      unit: 'kg',
      pricePerUnit: 52,
      availableQty: 300,
      harvestDate: yesterday,
      description: 'Sun-dried, stone-cleaned Indaf-9 organic finger millet from Mandya dryland plots.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: 'svg:ragi',
      isAvailable: true,
      isSeasonal: false,
      isDemo: true,
    },
    {
      farmerId: fBelagavi,
      categoryId: catMap.get('other-vegetables')!,
      name: 'Golden Sweet Maize',
      nameKn: 'ಮೆಕ್ಕೆಜೋಳ',
      unit: 'kg',
      pricePerUnit: 35,
      availableQty: 150,
      harvestDate: today,
      description: 'Sweet, plump golden maize cobs harvested at peak milk stage.',
      farmLocation: 'Bailhongal, Belagavi',
      district: 'Belagavi',
      imageUrl: 'svg:maize',
      isAvailable: true,
      isSeasonal: true,
      isDemo: true,
    },
    {
      farmerId: fMandya,
      categoryId: catMap.get('fresh-fruits')!,
      name: 'Mandya Tender & Culinary Coconut',
      nameKn: 'ತೆಂಗಿನಕಾಯಿ',
      unit: 'piece',
      pricePerUnit: 36,
      availableQty: 180,
      harvestDate: today,
      description: 'Thick-kernel coconuts directly from Maddur palm groves.',
      farmLocation: 'Maddur, Mandya',
      district: 'Mandya',
      imageUrl: 'svg:coconut',
      isAvailable: true,
      isSeasonal: false,
      isDemo: true,
    },
  ]);

  await db.insert(marketBenchmarks).values([
    {
      cropName: 'Tomatoes',
      cropNameKn: 'ಟೊಮೆಟೊ',
      mandiName: 'Bengaluru KR Market / APMC (Demo Benchmark)',
      minPrice: 24,
      modalPrice: 32,
      maxPrice: 40,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
    {
      cropName: 'Red Onions',
      cropNameKn: 'ಕೆಂಪು ಈರುಳ್ಳಿ',
      mandiName: 'Yeshwanthpur APMC (Demo Benchmark)',
      minPrice: 36,
      modalPrice: 44,
      maxPrice: 52,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
    {
      cropName: 'Potatoes',
      cropNameKn: 'ಆಲೂಗಡ್ಡೆ',
      mandiName: 'Hassan APMC (Demo Benchmark)',
      minPrice: 30,
      modalPrice: 36,
      maxPrice: 44,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
    {
      cropName: 'Carrots',
      cropNameKn: 'ಕ್ಯಾರೆಟ್',
      mandiName: 'Binny Mill Mandi (Demo Benchmark)',
      minPrice: 45,
      modalPrice: 56,
      maxPrice: 65,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
    {
      cropName: 'French Beans',
      cropNameKn: 'ಹುರುಳಿಕಾಯಿ',
      mandiName: 'Kolar APMC (Demo Benchmark)',
      minPrice: 50,
      modalPrice: 60,
      maxPrice: 70,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
    {
      cropName: 'Ragi (Finger Millet)',
      cropNameKn: 'ರಾಗಿ',
      mandiName: 'Mandya APMC (Demo Benchmark)',
      minPrice: 44,
      modalPrice: 50,
      maxPrice: 58,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
    {
      cropName: 'Yelakki Bananas',
      cropNameKn: 'ಏಲಕ್ಕಿ ಬಾಳೆಹಣ್ಣು',
      mandiName: 'Mysuru APMC (Demo Benchmark)',
      minPrice: 64,
      modalPrice: 74,
      maxPrice: 86,
      unit: 'kg',
      sourceNote: 'Sample Demonstration APMC Benchmark (Not live external feed)',
      recordedDate: today,
    },
  ]);
}
