const typeDefs = `#graphql
  type Point {
    coordinates: [Float!]
  }

  type Polygon {
    coordinates: [[[Float!]]]
  }

  type Address {
    _id: ID
    id: ID
    label: String
    deliveryAddress: String
    details: String
    location: Point
    selected: Boolean
  }

  input AddressInput {
    _id: ID
    longitude: String
    latitude: String
    deliveryAddress: String!
    details: String
    label: String
  }

  type User {
    _id: ID!
    name: String
    phone: String
    phoneIsVerified: Boolean
    email: String
    emailIsVerified: Boolean
    notificationToken: String
    isActive: Boolean
    isOrderNotification: Boolean
    isOfferNotification: Boolean
    addresses: [Address!]
    favourite: [String!]
    userType: String
    stripe_plan_id: String
    createdAt: String
    updatedAt: String
  }

  type AuthData {
    userId: ID!
    token: String!
    tokenExpiration: Int!
    isActive: Boolean
    name: String
    email: String
    phone: String
    isNewUser: Boolean
  }

  type Owner {
    _id: ID!
    email: String
  }

  type Zone {
    _id: ID!
    title: String
    description: String
    tax: Float
    location: Polygon
    isActive: Boolean
  }

  type TimeSlot {
    startTime: [String!]
    endTime: [String!]
  }

  type OpeningTimes {
    day: String
    times: [TimeSlot!]
  }

  type Variation {
    _id: ID!
    id: ID
    title: String
    price: Float
    discounted: Float
    addons: [String!]
    isOutOfStock: Boolean
  }

  type Food {
    _id: ID!
    title: String
    description: String
    image: String
    subCategory: String
    variations: [Variation!]
    isActive: Boolean
    isOutOfStock: Boolean
    createdAt: String
    updatedAt: String
  }

  type Category {
    _id: ID!
    title: String
    foods: [Food!]
    createdAt: String
    updatedAt: String
  }

  type Option {
    _id: ID!
    id: ID
    title: String
    description: String
    price: Float
  }

  type Addon {
    _id: ID!
    id: ID
    title: String
    description: String
    options: [String!]
    quantityMinimum: Int
    quantityMaximum: Int
  }

  type OrderAddon {
    _id: ID
    id: ID
    title: String
    description: String
    quantityMinimum: Int
    quantityMaximum: Int
    options: [Option!]
  }

  type OrderItem {
    _id: ID
    id: ID
    title: String
    food: String
    description: String
    image: String
    quantity: Int
    variation: Variation
    addons: [OrderAddon!]
    specialInstructions: String
    isActive: Boolean
    createdAt: String
    updatedAt: String
  }

  type Rider {
    _id: ID!
    name: String
    email: String
    username: String
    phone: String
    image: String
    location: Point
    available: Boolean
    isActive: Boolean
    accountNumber: String
    currentWalletAmount: Float
    totalWalletAmount: Float
    withdrawnWalletAmount: Float
    createdAt: String
    updatedAt: String
  }

  type RiderLocationSample {
    latitude: Float
    longitude: Float
    accuracy: Float
    heading: Float
    speed: Float
    recordedAt: String
  }

  type OrderEta {
    phase: String
    source: String
    readyAt: String
    baseArrivalAt: String
    estimatedArrivalAt: String
    windowStartAt: String
    windowEndAt: String
    durationSeconds: Int
    distanceMeters: Int
    encodedPolyline: String
    calculatedAt: String
    lastLocationAt: String
    version: Int
  }

  type OrderTracking {
    orderId: ID!
    status: String
    riderLocation: RiderLocationSample
    eta: OrderEta
  }

  type Review {
    _id: ID!
    order: Order
    restaurant: Restaurant
    rating: Int
    description: String
    isActive: Boolean
    createdAt: String
    updatedAt: String
  }

  type ReviewData {
    reviews: [Review!]
    ratings: Float
    total: Int
  }

  type Order {
    _id: ID!
    id: ID
    orderId: String
    restaurant: Restaurant
    deliveryAddress: Address
    items: [OrderItem!]
    user: User
    rider: Rider
    review: Review
    paymentMethod: String
    paymentStatus: String
    paidAmount: Float
    orderAmount: Float
    status: String
    orderStatus: String
    reason: String
    isActive: Boolean
    deliveryCharges: Float
    tipping: Float
    taxationAmount: Float
    discountAmount: Float
    instructions: String
    orderDate: String
    expectedTime: String
    preparationTime: String
    completionTime: String
    isPickedUp: Boolean
    acceptedAt: String
    assignedAt: String
    pickedAt: String
    deliveredAt: String
    cancelledAt: String
    isRinged: Boolean
    isRiderRinged: Boolean
    eta: OrderEta
    createdAt: String
    updatedAt: String
  }

  type Restaurant {
    _id: ID!
    orderId: Int
    orderPrefix: String
    name: String
    slug: String
    username: String
    image: String
    logo: String
    address: String
    phone: String
    restaurantUrl: String
    location: Point
    deliveryBounds: Polygon
    categories: [Category!]
    options: [Option!]
    addons: [Addon!]
    reviewData: ReviewData
    zone: Zone
    owner: Owner
    deliveryTime: Int
    minimumOrder: Float
    sections: [String!]
    cuisines: [String!]
    tags: [String!]
    rating: Float
    reviewCount: Int
    reviewAverage: Float
    isActive: Boolean
    isAvailable: Boolean
    freeDelivery: Boolean
    acceptVouchers: Boolean
    openingTimes: [OpeningTimes!]
    stripeDetailsSubmitted: Boolean
    tax: Float
    notificationToken: String
    enableNotification: Boolean
    shopType: String
  }

  type RestaurantPreview {
    _id: ID!
    name: String
    image: String
    logo: String
    deliveryTime: Int
    minimumOrder: Float
    isAvailable: Boolean
    tax: Float
    shopType: String
    cuisines: [String!]
    tags: [String!]
    reviewCount: Int
    reviewAverage: Float
    freeDelivery: Boolean
    acceptVouchers: Boolean
    location: Point
    openingTimes: [OpeningTimes!]
  }

  type RestaurantCarouselPreview {
    _id: ID!
    name: String
    image: String
    logo: String
    deliveryTime: Int
    minimumOrder: Float
    tax: Float
    isAvailable: Boolean
    shopType: String
    tags: [String!]
    reviewCount: Int
    reviewAverage: Float
    location: Point
    openingTimes: [OpeningTimes!]
  }

  type Offer {
    _id: ID!
    name: String
    tag: String
    restaurants: [String!]
  }

  type Section {
    _id: ID!
    name: String
    restaurants: [String!]
  }

  type NearByData {
    offers: [Offer!]
    sections: [Section!]
    restaurants: [Restaurant!]
  }

  type NearByPreviewData {
    offers: [Offer!]
    sections: [Section!]
    restaurants: [RestaurantPreview!]
  }

  type Cuisine {
    _id: ID!
    name: String
    description: String
    image: String
    shopType: String
  }

  type SubCategory {
    _id: ID!
    title: String
    parentCategoryId: String
  }

  type ShopTypeItem {
    _id: ID!
    image: String
    name: String
    slug: String
  }

  type ShopTypesResponse {
    data: [ShopTypeItem!]
  }

  type Banner {
    _id: ID!
    title: String
    description: String
    action: String
    screen: String
    file: String
    parameters: String
  }

  type Configuration {
    _id: ID!
    currency: String
    currencySymbol: String
    deliveryRate: Float
    twilioEnabled: Boolean
    appAmplitudeApiKey: String
    customerAppSentryUrl: String
    termsAndConditions: String
    privacyPolicy: String
    skipMobileVerification: Boolean
    skipEmailVerification: Boolean
    costType: String
    publishableKey: String
    enableCustomerDemoMode: Boolean
    customerDemoZoneId: String
  }

  type Tax {
    _id: ID!
    taxationCharges: Float
    enabled: Boolean
  }

  type Tip {
    _id: ID!
    tipVariations: [Float!]
    enabled: Boolean
  }

  type City {
    id: ID!
    name: String
    latitude: Float
    longitude: Float
  }

  type CountryCities {
    cities: [City!]
  }

  type AppPlatformVersion {
    android: String
    ios: String
  }

  type Versions {
    customerAppVersion: AppPlatformVersion
    riderAppVersion: AppPlatformVersion
    restaurantAppVersion: AppPlatformVersion
  }

  type PopularItemStat {
    id: ID!
    count: Int!
  }

  type CategoryDetailMobile {
    id: ID!
    category_name: String
    url: String
    food_id: String
  }

  type ChatUser {
    id: ID!
    name: String
  }

  type ChatMessage {
    id: ID!
    message: String
    image: String
    user: ChatUser
    createdAt: String
  }

  type ChatMessageResponse {
    success: Boolean!
    message: String
    data: ChatMessage
  }

  type Coupon {
    _id: ID!
    title: String
    discount: Float
    enabled: Boolean
  }

  type CouponResponse {
    coupon: Coupon
    message: String
    success: Boolean!
  }

  type SupportTicket {
    _id: ID!
    title: String
    description: String
    status: String
    category: String
    orderId: String
    otherDetails: String
    user: User
    createdAt: String
    updatedAt: String
  }

  type SupportTicketsPage {
    tickets: [SupportTicket!]
    docsCount: Int
    totalPages: Int
    currentPage: Int
  }

  type TicketMessage {
    _id: ID!
    content: String
    senderType: String
    isRead: Boolean
    ticket: ID
    createdAt: String
    updatedAt: String
  }

  type TicketMessagesPage {
    messages: [TicketMessage!]
    ticket: SupportTicket
    page: Int
    totalPages: Int
    docsCount: Int
  }

  type ResultResponse {
    result: Boolean!
  }

  type UploadImageResponse {
    imageUrl: String!
  }

  type OrderStatusChangedPayload {
    userId: String
    origin: String
    order: Order
  }

  type MetricsGeneralResponse {
    excellence: String
    topgun: String
    experience: String
    skydiver: String
    rider: String
    haha: String
    hehe: String
    huhu: String
    yoyo: String
    turu: String
  }

  input OrderInput {
    food: String!
    quantity: Int!
    variation: String!
    addons: [AddonInput!]
    specialInstructions: String
  }

  input AddonInput {
    _id: String
    options: [String!]
  }

  input ReviewInput {
    order: String!
    rating: Int!
    description: String
  }

  input UserInput {
    phone: String
    email: String
    password: String
    name: String
    notificationToken: String
    appleId: String
    emailIsVerified: Boolean
    isPhoneExists: Boolean
  }

  input UpdateUserInput {
    name: String!
    phone: String
    phoneIsVerified: Boolean
    emailIsVerified: Boolean
  }

  input ChatMessageInput {
    message: String
    image: String
    user: ChatUserInput
  }

  input ChatUserInput {
    id: ID
    name: String
  }

  input SingleUserSupportTicketsInput {
    userId: ID
    page: Int
    limit: Int
    status: String
  }

  input TicketMessagesInput {
    ticket: ID!
    page: Int
    limit: Int
  }

  input SupportTicketInput {
    title: String!
    description: String!
    category: String
    orderId: String
    otherDetails: String
  }

  input MessageInput {
    ticket: ID!
    content: String!
    senderType: String
  }

  type Query {
    users: [User!]
    profile: User
    configuration: Configuration
    taxes: Tax
    tips: Tip
    zones: [Zone!]
    banners: [Banner!]
    cuisines: [Cuisine!]
    getVersions: Versions
    getCountryByIso(iso: String!): CountryCities
    subCategories: [SubCategory!]
    subCategoriesByParentId(parentCategoryId: String!): [SubCategory!]
    fetchAllShopTypes: ShopTypesResponse

    nearByRestaurants(latitude: Float, longitude: Float, shopType: String): NearByData
    nearByRestaurantsPreview(latitude: Float, longitude: Float, shopType: String, page: Int, limit: Int): NearByPreviewData
    nearByRestaurantsCuisines(latitude: Float!, longitude: Float!, shopType: String!): [Cuisine!]
    restaurant(id: String): Restaurant
    userFavourite(latitude: Float, longitude: Float): [Restaurant!]
    topRatedVendors(latitude: Float!, longitude: Float!): [Restaurant!]
    topRatedVendorsPreview(latitude: Float!, longitude: Float!): [RestaurantCarouselPreview!]
    recentOrderRestaurants(latitude: Float!, longitude: Float!): [Restaurant!]
    recentOrderRestaurantsPreview(latitude: Float!, longitude: Float!): [RestaurantCarouselPreview!]
    mostOrderedRestaurants(latitude: Float!, longitude: Float!): [Restaurant!]
    mostOrderedRestaurantsPreview(latitude: Float!, longitude: Float!, shopType: String, page: Int, limit: Int): [RestaurantCarouselPreview!]

    popularFoodItems(restaurantId: String!): [Food!]
    popularItems(restaurantId: String!): [PopularItemStat!]
    relatedItems(itemId: String!, restaurantId: String!): [String!]
    fetchCategoryDetailsByStoreIdForMobile(storeId: String!): [CategoryDetailMobile!]
    reviewsByRestaurant(restaurant: String!): ReviewData

    order(id: String!): Order
    orders(offset: Int): [Order!]
    getUsersActiveOrders(page: Int!, limit: Int!, offset: Int!): [Order!]
    getUsersPastOrders(page: Int!, limit: Int!, offset: Int!): [Order!]
    orderTracking(id: ID!): OrderTracking
    rider(id: String): Rider
    chat(order: ID!): [ChatMessage!]

    getSingleUserSupportTickets(input: SingleUserSupportTicketsInput!): SupportTicketsPage
    getSingleSupportTicket(ticketId: ID!): SupportTicket
    getTicketMessages(input: TicketMessagesInput!): TicketMessagesPage
  }

  type Mutation {
    metricsGeneral: MetricsGeneralResponse

    login(
      email: String
      password: String
      type: String!
      appleId: String
      appleNonce: String
      idToken: String
      name: String
      notificationToken: String
    ): AuthData
    createUser(userInput: UserInput!): AuthData
    updateUser(updateUserInput: UpdateUserInput!): User
    changePassword(oldPassword: String!, newPassword: String!): Boolean
    forgotPassword(email: String!): ResultResponse
    resetPassword(password: String!, email: String!, otp: String!): ResultResponse
    emailExist(email: String!): Boolean
    phoneExist(phone: String!): Boolean
    sendOtpToEmail(email: String!): ResultResponse
    sendOtpToPhoneNumber(phone: String!): ResultResponse
    verifyOtp(otp: String!, email: String, phone: String): ResultResponse
    Deactivate(isActive: Boolean!, email: String!): User
    pushToken(token: String): User
    updateNotificationStatus(offerNotification: Boolean!, orderNotification: Boolean!): User

    createAddress(addressInput: AddressInput!): User
    editAddress(addressInput: AddressInput!): User
    deleteAddress(id: ID!): User
    deleteBulkAddresses(ids: [ID!]!): User
    selectAddress(id: String!): User
    addFavourite(id: String!): User

    coupon(coupon: String!, restaurantId: ID!): CouponResponse
    placeOrder(
      restaurant: String!
      orderInput: [OrderInput!]!
      paymentMethod: String!
      couponCode: String
      tipping: Float!
      taxationAmount: Float!
      address: AddressInput!
      orderDate: String!
      isPickedUp: Boolean!
      deliveryCharges: Float!
      instructions: String
    ): Order
    abortOrder(id: String!): Order
    reviewOrder(reviewInput: ReviewInput!): Order
    sendChatMessage(message: ChatMessageInput!, orderId: ID!): ChatMessageResponse
    uploadImageToS3(image: String!): UploadImageResponse

    createActivity(
      groupId: String!
      module: String!
      screenPath: String!
      type: String!
      details: String!
    ): Boolean

    createSupportTicket(ticketInput: SupportTicketInput!): SupportTicket
    createMessage(messageInput: MessageInput!): TicketMessage
  }

  type Subscription {
    subscriptionOrder(id: String!): Order
    subscriptionOrderTracking(id: ID!): OrderTracking
    subscriptionRiderLocation(riderId: String!): Rider
    orderStatusChanged(userId: String!): OrderStatusChangedPayload
    subscriptionNewMessage(order: ID!): ChatMessage
  }
`

module.exports = typeDefs
