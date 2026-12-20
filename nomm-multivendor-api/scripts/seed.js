const { connectDatabase, disconnectDatabase } = require('../src/config/database')
const {
  Configuration,
  Tax,
  Tip,
  AppVersion,
  CountryCity,
  Zone,
  ShopType,
  Cuisine,
  Restaurant,
  Coupon,
  Offer,
  Section,
  Banner
} = require('../src/models')

async function seedIfEmpty() {
  await connectDatabase()

  try {
    if ((await Configuration.countDocuments()) === 0) {
      await Configuration.create({
        currency: 'VND',
        currencySymbol: '₫',
        deliveryRate: 15000,
        costType: 'perKM',
        twilioEnabled: false,
        skipMobileVerification: true,
        skipEmailVerification: true,
        enableCustomerDemoMode: false
      })
      console.log('[Seed] Created default configuration')
    }

    if ((await Tax.countDocuments()) === 0) {
      await Tax.create({ taxationCharges: 8, enabled: true })
      console.log('[Seed] Created default tax')
    }

    if ((await Tip.countDocuments()) === 0) {
      await Tip.create({ tipVariations: [10000, 20000, 30000], enabled: true })
      console.log('[Seed] Created default tip variations')
    }

    if ((await AppVersion.countDocuments()) === 0) {
      await AppVersion.create({
        customerAppVersion: { android: '5.0.0', ios: '5.0.0' },
        riderAppVersion: { android: '1.0.0', ios: '1.0.0' },
        restaurantAppVersion: { android: '1.0.0', ios: '1.0.0' }
      })
      console.log('[Seed] Created default app versions')
    }

    if ((await CountryCity.countDocuments()) === 0) {
      await CountryCity.create({
        iso: 'VN',
        name: 'Vietnam',
        cities: [
          { id: 'hcm', name: 'Ho Chi Minh City', latitude: 10.7769, longitude: 106.7009 },
          { id: 'hn', name: 'Ha Noi', latitude: 21.0285, longitude: 105.8542 },
          { id: 'dn', name: 'Da Nang', latitude: 16.0544, longitude: 108.2022 }
        ]
      })
      console.log('[Seed] Created default Vietnam cities')
    }

    let zone = await Zone.findOne()
    if (!zone) {
      zone = await Zone.create({
        title: 'Ho Chi Minh Central',
        description: 'Demo delivery zone for Ho Chi Minh City',
        tax: 8,
        isActive: true,
        location: {
          type: 'Polygon',
          coordinates: [
            [
              [106.60, 10.70],
              [106.80, 10.70],
              [106.80, 10.85],
              [106.60, 10.85],
              [106.60, 10.70]
            ]
          ]
        }
      })
      console.log('[Seed] Created demo zone')
    }

    if ((await ShopType.countDocuments()) === 0) {
      await ShopType.insertMany([
        { name: 'Restaurants', slug: 'restaurant', image: '', isActive: true },
        { name: 'Groceries', slug: 'grocery', image: '', isActive: true }
      ])
      console.log('[Seed] Created demo shop types')
    }

    if ((await Cuisine.countDocuments()) === 0) {
      await Cuisine.insertMany([
        { name: 'Vietnamese', description: 'Pho, Banh Mi, Com Tam', shopType: 'restaurant' },
        { name: 'Drinks & Tea', description: 'Milk tea, Coffee', shopType: 'restaurant' }
      ])
      console.log('[Seed] Created demo cuisines')
    }

    if ((await Restaurant.countDocuments()) === 0) {
      const rest = await Restaurant.create({
        name: 'Nomm Demo Kitchen',
        slug: 'nomm-demo-kitchen',
        orderPrefix: 'NOM',
        address: '123 Demo Street, District 1, Ho Chi Minh City',
        location: { type: 'Point', coordinates: [106.7009, 10.7769] },
        zone: zone._id,
        deliveryTime: 25,
        minimumOrder: 30000,
        tax: 8,
        rating: 4.8,
        reviewCount: 1,
        reviewAverage: 4.8,
        shopType: 'restaurant',
        cuisines: ['Vietnamese'],
        tags: ['Demo', 'Popular'],
        isActive: true,
        isAvailable: true,
        freeDelivery: true,
        acceptVouchers: true,
        openingTimes: [
          { day: 'MON', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] },
          { day: 'TUE', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] },
          { day: 'WED', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] },
          { day: 'THU', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] },
          { day: 'FRI', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] },
          { day: 'SAT', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] },
          { day: 'SUN', times: [{ startTime: ['07', '00'], endTime: ['22', '00'] }] }
        ],
        categories: [
          {
            title: 'Best Sellers',
            foods: [
              {
                title: 'Pho Bo Dac Biet',
                description: 'Traditional Vietnamese beef noodle soup',
                variations: [{ title: 'Regular', price: 65000, discounted: 0, addons: [] }]
              },
              {
                title: 'Banh Mi Thit Nuong',
                description: 'Crispy baguette with grilled pork',
                variations: [{ title: 'Regular', price: 35000, discounted: 0, addons: [] }]
              }
            ]
          }
        ]
      })
      console.log('[Seed] Created demo restaurant')

      if ((await Offer.countDocuments()) === 0) {
        await Offer.create({ name: 'Featured Offers', tag: 'HOT', restaurants: [rest._id] })
      }
      if ((await Section.countDocuments()) === 0) {
        await Section.create({ name: 'Popular Near You', restaurants: [rest._id] })
      }
    }

    if ((await Coupon.countDocuments()) === 0) {
      await Coupon.create({ title: 'NOMM10', discount: 10, enabled: true })
      console.log('[Seed] Created demo coupon NOMM10')
    }

    if ((await Banner.countDocuments()) === 0) {
      await Banner.create({
        title: 'Welcome to Nomm',
        description: 'Fast food delivery powered by MongoDB Atlas',
        action: 'navigate',
        screen: 'Menu'
      })
      console.log('[Seed] Created demo banner')
    }

    console.log('[Seed] Completed idempotent seed check (no existing data was modified).')
  } finally {
    await disconnectDatabase()
  }
}

seedIfEmpty().catch((err) => {
  console.error('[Seed] Error:', err.message)
  process.exit(1)
})
