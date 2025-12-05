/**
 * Простой тестовый скрипт для проверки работы API
 * Запустите: node test-api.js
 * Убедитесь, что сервер запущен на http://localhost:3000
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';
let testsPassed = 0;
let testsFailed = 0;

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function test(name, testFn) {
  try {
    await testFn();
    console.log(`✅ ${name}`);
    testsPassed++;
  } catch (error) {
    console.log(`❌ ${name}: ${error.message}`);
    testsFailed++;
  }
}

async function runTests() {
  console.log('🧪 Начинаем тестирование API...\n');

  // Тест 1: Health check
  await test('Health check', async () => {
    const result = await makeRequest('GET', '/api/health');
    if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    if (result.data.status !== 'ok') throw new Error('Status is not ok');
  });

  // Тест 2: Получить все продукты
  await test('GET /api/products', async () => {
    const result = await makeRequest('GET', '/api/products');
    if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    if (!Array.isArray(result.data)) throw new Error('Response is not an array');
  });

  // Тест 3: Получить продукт по ID
  await test('GET /api/products/1', async () => {
    const result = await makeRequest('GET', '/api/products/1');
    if (result.status !== 200 && result.status !== 404) {
      throw new Error(`Expected 200 or 404, got ${result.status}`);
    }
  });

  // Тест 4: Создать продукт
  let createdProductId = null;
  await test('POST /api/products (CREATE)', async () => {
    const newProduct = {
      name: 'Тестовое блюдо ' + Date.now(),
      description: 'Тестовое описание',
      price: 500,
      category: 'hot',
      weight: '300'
    };
    const result = await makeRequest('POST', '/api/products', newProduct);
    if (result.status !== 201) throw new Error(`Expected 201, got ${result.status}`);
    if (result.data.product) {
      createdProductId = result.data.product.id;
    } else if (result.data.id) {
      createdProductId = result.data.id;
    }
  });

  // Тест 5: Обновить продукт
  if (createdProductId) {
    await test('PUT /api/products/:id (UPDATE)', async () => {
      const result = await makeRequest('PUT', `/api/products/${createdProductId}`, {
        price: 600
      });
      if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    });
  }

  // Тест 6: Получить статистику
  await test('GET /api/statistics/dashboard', async () => {
    const result = await makeRequest('GET', '/api/statistics/dashboard');
    if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    if (!result.data.totalOrders !== undefined) {
      throw new Error('Statistics data is missing');
    }
  });

  // Тест 7: Получить все заказы
  await test('GET /api/orders', async () => {
    const result = await makeRequest('GET', '/api/orders');
    if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    if (!Array.isArray(result.data)) throw new Error('Response is not an array');
  });

  // Тест 8: Создать заказ
  await test('POST /api/orders (CREATE)', async () => {
    const newOrder = {
      name: 'Тестовый пользователь',
      phone: '+79991234567',
      email: 'test@test.com',
      delivery: 'contactless',
      street: 'Тестовая',
      house: '1',
      items: [
        {
          name: 'Хачапури по-аджарски',
          price: 490,
          quantity: 1
        }
      ],
      total: 490
    };
    const result = await makeRequest('POST', '/api/orders', newOrder);
    if (result.status !== 201) throw new Error(`Expected 201, got ${result.status}`);
  });

  // Тест 9: Получить категории
  await test('GET /api/products/categories/list', async () => {
    const result = await makeRequest('GET', '/api/products/categories/list');
    if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    if (!Array.isArray(result.data)) throw new Error('Response is not an array');
  });

  // Тест 10: Популярные продукты
  await test('GET /api/statistics/products/popular', async () => {
    const result = await makeRequest('GET', '/api/statistics/products/popular');
    if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
  });

  // Удаление тестового продукта
  if (createdProductId) {
    await test('DELETE /api/products/:id (DELETE)', async () => {
      const result = await makeRequest('DELETE', `/api/products/${createdProductId}`);
      if (result.status !== 200) throw new Error(`Expected 200, got ${result.status}`);
    });
  }

  // Итоги
  console.log('\n' + '='.repeat(50));
  console.log(`✅ Тестов пройдено: ${testsPassed}`);
  console.log(`❌ Тестов провалено: ${testsFailed}`);
  console.log(`📊 Всего тестов: ${testsPassed + testsFailed}`);
  console.log('='.repeat(50));

  if (testsFailed === 0) {
    console.log('\n🎉 Все тесты пройдены! Бэкенд работает корректно!');
  } else {
    console.log('\n⚠️  Некоторые тесты провалены. Проверьте сервер.');
  }
}

// Проверка, что сервер запущен
makeRequest('GET', '/api/health')
  .then(() => {
    console.log('✅ Сервер доступен, начинаем тесты...\n');
    runTests();
  })
  .catch((err) => {
    console.error('❌ Ошибка: Сервер не запущен или недоступен!');
    console.error('   Убедитесь, что сервер запущен: npm start');
    console.error('   Ошибка:', err.message);
    process.exit(1);
  });







