const TEST_PORT = 8099
process.env.PORT = String(TEST_PORT)

const assert = require('assert')
const WebSocket = require('ws')
const { SubscriptionClient } = require('subscriptions-transport-ws')
const { startServer } = require('../src/index')
const { disconnectDatabase } = require('../src/config/database')
const { User, Order, ChatMessage, Review, Restaurant } = require('../src/models')

const GQL_URL = `http://127.0.0.1:${TEST_PORT}/graphql`
const WS_URL = `ws://127.0.0.1:${TEST_PORT}/graphql`

async function gqlRequest(query, variables = {}, token = '') {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(GQL_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables })
  })
  return res.json()
}

async function runTests() {
  const { httpServer, apolloServer, subscriptionServer } = await startServer()
  const createdUserIds = []
  const createdOrderIds = []

  try {
    // 1. Health check
    const healthRes = await fetch(`http://127.0.0.1:${TEST_PORT}/health`)
    const health = await healthRes.json()
    assert.strictEqual(healthRes.status, 200)
    assert.strictEqual(health.status, 'ok')
    assert.strictEqual(health.database, 'nomm')
    console.log('[PASS] 1. Health check & MongoDB Atlas "nomm" connected')

    // 2. Public access token (metricsGeneral)
    const pubRes = await gqlRequest(`mutation { metricsGeneral { experience hehe } }`)
    assert.ok(pubRes.data?.metricsGeneral?.experience, 'Expected public token')
    assert.ok(pubRes.data?.metricsGeneral?.hehe, 'Expected expiry ISO string')
    console.log('[PASS] 2. Public access token (metricsGeneral)')

    // 3. System config, zones, nearby restaurants preview (incl. QUAL-012 flags)
    const configRes = await gqlRequest(`
      query {
        configuration { _id currency currencySymbol deliveryRate }
        zones { _id title isActive }
        nearByRestaurantsPreview(latitude: 10.7769, longitude: 106.7009) {
          restaurants { _id name freeDelivery acceptVouchers reviewCount reviewAverage }
        }
      }
    `)
    assert.ok(!configRes.errors, `Unexpected errors: ${JSON.stringify(configRes.errors)}`)
    assert.ok(configRes.data.configuration.currency)
    const restaurants = configRes.data.nearByRestaurantsPreview.restaurants
    assert.ok(restaurants.length > 0, 'Expected at least 1 seeded restaurant')
    assert.strictEqual(typeof restaurants[0].freeDelivery, 'boolean')
    assert.strictEqual(typeof restaurants[0].acceptVouchers, 'boolean')
    console.log('[PASS] 3. Configuration, Zones, and Geo nearByRestaurantsPreview')

    // 4. Invalid ObjectId handling
    const badIdRes = await gqlRequest(`query { restaurant(id: "not-an-object-id") { _id name } }`)
    assert.strictEqual(badIdRes.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT')
    console.log('[PASS] 4. Invalid ObjectId returns clean BAD_USER_INPUT')

    // 5. Unauthenticated access blocked
    const unauthProfile = await gqlRequest(`query { profile { _id email } }`)
    assert.strictEqual(unauthProfile.errors?.[0]?.extensions?.code, 'UNAUTHENTICATED')
    console.log('[PASS] 5. Unauthenticated profile query blocked')

    // 6. Create User A, verify bcrypt password hashing & login
    const suffix = Date.now()
    const emailA = `test-user-a-${suffix}@example.com`
    const emailB = `test-user-b-${suffix}@example.com`
    const pass = 'StrongPass!2026'

    const regA = await gqlRequest(
      `mutation($input: UserInput!) {
        createUser(userInput: $input) { userId token name email }
      }`,
      { input: { name: 'Test User A', email: emailA, password: pass, phone: '0900000001' } }
    )
    assert.ok(!regA.errors, `createUser error: ${JSON.stringify(regA.errors)}`)
    const tokenA = regA.data.createUser.token
    const userIdA = regA.data.createUser.userId
    createdUserIds.push(userIdA)

    const dbUserA = await User.findById(userIdA).select('+password').lean()
    assert.ok(dbUserA.password && dbUserA.password.startsWith('$2'), 'Password must be bcrypt-hashed')
    assert.notStrictEqual(dbUserA.password, pass)

    const badLogin = await gqlRequest(
      `mutation($email: String, $password: String) {
        login(email: $email, password: $password, type: "default") { token }
      }`,
      { email: emailA, password: 'WrongPassword' }
    )
    assert.strictEqual(badLogin.errors?.[0]?.extensions?.code, 'UNAUTHENTICATED')

    const goodLogin = await gqlRequest(
      `mutation($email: String, $password: String) {
        login(email: $email, password: $password, type: "default") { userId token }
      }`,
      { email: emailA, password: pass }
    )
    assert.ok(goodLogin.data?.login?.token)
    console.log('[PASS] 6. User registration, bcrypt password hashing & login verification')

    // 7. RBAC: Customer cannot access ADMIN-only users query
    const adminOnlyRes = await gqlRequest(`query { users { _id email } }`, {}, tokenA)
    assert.strictEqual(adminOnlyRes.errors?.[0]?.extensions?.code, 'FORBIDDEN')
    console.log('[PASS] 7. RBAC blocks CUSTOMER from ADMIN-only query')

    // 8. Address, Favourite, Coupon, Place Order
    const addrRes = await gqlRequest(
      `mutation($addr: AddressInput!) {
        createAddress(addressInput: $addr) { _id addresses { _id label deliveryAddress selected } }
      }`,
      {
        addr: {
          label: 'Home',
          deliveryAddress: '10 Demo St, District 1',
          details: 'Floor 2',
          longitude: '106.7009',
          latitude: '10.7769'
        }
      },
      tokenA
    )
    assert.strictEqual(addrRes.data.createAddress.addresses.length, 1)

    const restDoc = await Restaurant.findById(restaurants[0]._id).lean()
    const food = restDoc.categories[0].foods[0]
    const variation = food.variations[0]

    const couponRes = await gqlRequest(
      `mutation($code: String!, $rid: ID!) {
        coupon(coupon: $code, restaurantId: $rid) { success coupon { title discount } }
      }`,
      { code: 'NOMM10', rid: String(restDoc._id) },
      tokenA
    )
    assert.strictEqual(couponRes.data.coupon.success, true)

    const orderRes = await gqlRequest(
      `mutation($rid: String!, $items: [OrderInput!]!, $addr: AddressInput!, $date: String!) {
        placeOrder(
          restaurant: $rid
          orderInput: $items
          paymentMethod: "COD"
          couponCode: "NOMM10"
          tipping: 10000
          taxationAmount: 5000
          address: $addr
          orderDate: $date
          isPickedUp: false
          deliveryCharges: 15000
          instructions: "No chili"
        ) {
          _id orderId orderStatus orderAmount discountAmount
        }
      }`,
      {
        rid: String(restDoc._id),
        items: [{ food: String(food._id), variation: String(variation._id), quantity: 2 }],
        addr: {
          label: 'Home',
          deliveryAddress: '10 Demo St, District 1',
          longitude: '106.7009',
          latitude: '10.7769'
        },
        date: new Date().toISOString()
      },
      tokenA
    )
    assert.ok(!orderRes.errors, `placeOrder error: ${JSON.stringify(orderRes.errors)}`)
    const orderId = orderRes.data.placeOrder._id
    createdOrderIds.push(orderId)
    assert.strictEqual(orderRes.data.placeOrder.orderStatus, 'PENDING')
    console.log('[PASS] 8. Address, Coupon, and Place Order flow')

    // 9. Ownership check: User B cannot read or cancel User A's order
    const regB = await gqlRequest(
      `mutation($input: UserInput!) {
        createUser(userInput: $input) { userId token }
      }`,
      { input: { name: 'Test User B', email: emailB, password: pass, phone: '0900000002' } }
    )
    const tokenB = regB.data.createUser.token
    createdUserIds.push(regB.data.createUser.userId)

    const stealOrder = await gqlRequest(`query($id: String!) { order(id: $id) { _id } }`, { id: orderId }, tokenB)
    assert.strictEqual(stealOrder.errors?.[0]?.extensions?.code, 'FORBIDDEN')

    const cancelOther = await gqlRequest(
      `mutation($id: String!) { abortOrder(id: $id) { _id } }`,
      { id: orderId },
      tokenB
    )
    assert.strictEqual(cancelOther.errors?.[0]?.extensions?.code, 'FORBIDDEN')
    console.log('[PASS] 9. Cross-user ownership protection (FORBIDDEN)')

    // 10. WebSocket Subscription (subscriptions-transport-ws) + Chat
    const wsClient = new SubscriptionClient(
      WS_URL,
      { reconnect: false, connectionParams: { authorization: `Bearer ${tokenA}` } },
      WebSocket
    )

    const receivedMessage = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('WS subscription timed out')), 8000)
      const sub = wsClient
        .request({
          query: `subscription($order: ID!) { subscriptionNewMessage(order: $order) { id message } }`,
          variables: { order: orderId }
        })
        .subscribe({
          next: (val) => {
            clearTimeout(timeout)
            sub.unsubscribe()
            resolve(val)
          },
          error: (err) => {
            clearTimeout(timeout)
            reject(err)
          }
        })
    })

    await new Promise((r) => setTimeout(r, 400))
    const chatRes = await gqlRequest(
      `mutation($orderId: ID!, $msg: ChatMessageInput!) {
        sendChatMessage(orderId: $orderId, message: $msg) { success data { id message } }
      }`,
      { orderId, msg: { message: 'Hello rider from test!', user: { id: userIdA, name: 'Test User A' } } },
      tokenA
    )
    assert.strictEqual(chatRes.data.sendChatMessage.success, true)

    const subPayload = await receivedMessage
    assert.strictEqual(subPayload.data.subscriptionNewMessage.message, 'Hello rider from test!')
    wsClient.close()
    console.log('[PASS] 10. WebSocket Subscription (subscriptionNewMessage) realtime delivery')

    // 11. Review & Cancel order
    const revRes = await gqlRequest(
      `mutation($o: String!) {
        reviewOrder(reviewInput: { order: $o, rating: 5, description: "Great!" }) { _id review { _id } }
      }`,
      { o: orderId },
      tokenA
    )
    assert.ok(revRes.data?.reviewOrder?.review?._id)

    const abortRes = await gqlRequest(
      `mutation($id: String!) { abortOrder(id: $id) { _id orderStatus } }`,
      { id: orderId },
      tokenA
    )
    assert.strictEqual(abortRes.data.abortOrder.orderStatus, 'CANCELLED')
    console.log('[PASS] 11. Review Order & Abort Order')

    console.log('\nALL 11 INTEGRATION, SECURITY & WEBSOCKET TESTS PASSED!')
  } finally {
    // Cleanup only ephemeral test records created by this run
    if (createdOrderIds.length) {
      await ChatMessage.deleteMany({ order: { $in: createdOrderIds } })
      await Review.deleteMany({ order: { $in: createdOrderIds } })
      await Order.deleteMany({ _id: { $in: createdOrderIds } })
    }
    if (createdUserIds.length) {
      await User.deleteMany({ _id: { $in: createdUserIds } })
    }
    subscriptionServer.close()
    await apolloServer.stop()
    await new Promise((resolve) => httpServer.close(resolve))
    await disconnectDatabase()
  }
}

runTests().catch((err) => {
  console.error('[FAIL]', err)
  process.exit(1)
})
