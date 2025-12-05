# Как проверить, что бэкенд работает

## 1. Проверка структуры файлов

Убедитесь, что у вас есть следующие файлы и папки:

```
📁 Ваш проект/
├── 📄 server.js              ← Главный сервер
├── 📄 package.json           ← Зависимости
├── 📁 database/
│   └── 📄 database.js        ← База данных SQLite
├── 📁 routes/
│   ├── 📄 products.js        ← API для продуктов
│   ├── 📄 cart.js            ← API для корзины
│   ├── 📄 orders.js          ← API для заказов
│   ├── 📄 feedback.js        ← API для отзывов
│   ├── 📄 promotions.js      ← API для акций
│   ├── 📄 menu.js            ← API для меню
│   ├── 📄 users.js           ← API для пользователей
│   └── 📄 statistics.js      ← API для статистики
└── 📄 README.md              ← Документация
```

## 2. Установка зависимостей

Откройте терминал в папке проекта и выполните:

```bash
npm install
```

Это установит все необходимые пакеты (express, sqlite3, cors, body-parser).

## 3. Запуск сервера

```bash
npm start
```

Или для режима разработки (с автоперезагрузкой):

```bash
npm run dev
```

Вы должны увидеть сообщение:
```
🚀 MIDAS Backend Server running on http://localhost:3000
📊 API endpoints available at http://localhost:3000/api
✅ Connected to SQLite database
```

## 4. Проверка через браузер

Откройте в браузере:

1. **Проверка здоровья сервера:**
   ```
   http://localhost:3000/api/health
   ```
   Должен вернуть: `{"status":"ok","message":"MIDAS API is running"}`

2. **Получить все продукты:**
   ```
   http://localhost:3000/api/products
   ```
   Должен вернуть массив продуктов в формате JSON
   

3. **Получить статистику:**
   ```
   http://localhost:3000/api/statistics/dashboard
   ```
   Должен вернуть статистику (заказы, выручка, клиенты)

## 5. Проверка через Postman или curl

### Тест 1: Получить все продукты
```bash
curl http://localhost:3000/api/products
```

### Тест 2: Создать продукт
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Тестовое блюдо",
    "description": "Описание",
    "price": 500,
    "category": "hot",
    "weight": "300"
  }'
```

### Тест 3: Получить продукт по ID
```bash
curl http://localhost:3000/api/products/1
```

### Тест 4: Обновить продукт
```bash
curl -X PUT http://localhost:3000/api/products/1 \
  -H "Content-Type: application/json" \
  -d '{
    "price": 600
  }'
```

### Тест 5: Удалить продукт
```bash
curl -X DELETE http://localhost:3000/api/products/1
```

### Тест 6: Создать заказ
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Иван Иванов",
    "phone": "+79991234567",
    "email": "ivan@test.com",
    "delivery": "contactless",
    "street": "Ленина",
    "house": "10",
    "items": [
      {
        "name": "Хачапури по-аджарски",
        "price": 490,
        "quantity": 2
      }
    ],
    "total": 980
  }'
```

## 6. Проверка базы данных

После первого запуска сервера будет создан файл:
```
database/midas.db
```

Это SQLite база данных со всеми таблицами:
- products (продукты)
- orders (заказы)
- order_items (позиции заказов)
- feedback (отзывы)
- promotions (акции)
- users (пользователи)

## 7. Список всех доступных endpoints

### Продукты
- `GET /api/products` - все продукты
- `GET /api/products/:id` - продукт по ID
- `POST /api/products` - создать продукт
- `PUT /api/products/:id` - обновить продукт
- `DELETE /api/products/:id` - удалить продукт

### Заказы
- `GET /api/orders` - все заказы
- `GET /api/orders/:id` - заказ по ID
- `POST /api/orders` - создать заказ
- `PUT /api/orders/:id` - обновить заказ
- `DELETE /api/orders/:id` - удалить заказ

### Статистика
- `GET /api/statistics/dashboard` - статистика дашборда
- `GET /api/statistics/products/popular` - популярные продукты
- `GET /api/statistics/revenue/daily` - ежедневная выручка

И много других! См. README.md для полного списка.

## 8. Что должно работать

✅ Сервер запускается без ошибок
✅ База данных создается автоматически
✅ API endpoints отвечают на запросы
✅ CRUD операции работают (создание, чтение, обновление, удаление)
✅ Статистика вычисляется корректно
✅ Валидация данных работает

## 9. Если что-то не работает

1. Проверьте, что установлены зависимости: `npm install`
2. Проверьте, что порт 3000 свободен
3. Проверьте логи в консоли на наличие ошибок
4. Убедитесь, что Node.js установлен: `node --version`

## 10. Быстрая проверка всех CRUD операций

Запустите этот скрипт для автоматической проверки:

```bash
node test-api.js
```

(Скрипт создан ниже)







