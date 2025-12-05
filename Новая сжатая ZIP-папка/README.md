# MIDAS Backend API

Backend сервер для веб-сайта доставки еды MIDAS.

## Технологии

- **Node.js** - серверная платформа
- **Express** - веб-фреймворк
- **SQLite** - база данных
- **CORS** - поддержка кросс-доменных запросов

## Установка

1. Установите зависимости:
```bash
npm install
```

## Запуск

### Режим разработки (с автоперезагрузкой):
```bash
npm run dev
```

### Продакшн режим:
```bash
npm start
```

Сервер запустится на `http://localhost:3000`

## API Endpoints

### Продукты (CRUD)
- `GET /api/products` - получить все продукты (READ)
- `GET /api/products?category=hot` - получить продукты по категории
- `GET /api/products?search=хачапури` - поиск продуктов
- `GET /api/products/:id` - получить продукт по ID (READ)
- `GET /api/products/search/:query` - поиск продуктов
- `GET /api/products/category/:category` - получить продукты по категории
- `GET /api/products/categories/list` - получить список всех категорий
- `POST /api/products` - создать продукт (CREATE)
- `PUT /api/products/:id` - обновить продукт (UPDATE)
- `DELETE /api/products/:id` - удалить продукт (DELETE)

### Корзина
- `GET /api/cart` - получить корзину (требует заголовок `x-session-id`)
- `POST /api/cart/add` - добавить товар в корзину
- `PUT /api/cart/update` - обновить количество товара
- `DELETE /api/cart/remove` - удалить товар из корзины
- `DELETE /api/cart/clear` - очистить корзину

### Заказы (CRUD)
- `GET /api/orders` - получить все заказы (READ, админ)
- `GET /api/orders?status=pending` - получить заказы по статусу
- `GET /api/orders/:id` - получить заказ по ID (READ)
- `GET /api/orders/user/:phone` - получить заказы пользователя
- `POST /api/orders` - создать новый заказ (CREATE)
- `PUT /api/orders/:id` - обновить заказ (UPDATE)
- `PUT /api/orders/:id/status` - обновить статус заказа
- `DELETE /api/orders/:id` - удалить заказ (DELETE)

### Обратная связь (CRUD)
- `GET /api/feedback` - получить все отзывы (READ, админ)
- `GET /api/feedback?limit=10&offset=0` - получить отзывы с пагинацией
- `GET /api/feedback/:id` - получить отзыв по ID (READ)
- `POST /api/feedback` - отправить отзыв (CREATE)
- `DELETE /api/feedback/:id` - удалить отзыв (DELETE)

### Акции (CRUD)
- `GET /api/promotions` - получить все акции (READ)
- `GET /api/promotions?status=active` - получить акции по статусу
- `GET /api/promotions/active` - получить активные акции
- `GET /api/promotions/featured` - получить рекомендуемые акции
- `GET /api/promotions/:id` - получить акцию по ID (READ)
- `POST /api/promotions` - создать акцию (CREATE)
- `PUT /api/promotions/:id` - обновить акцию (UPDATE)
- `DELETE /api/promotions/:id` - удалить акцию (DELETE)

### Меню (CRUD)
- `GET /api/menu` - получить все блюда (READ)
- `GET /api/menu?category=hot` - получить блюда по категории
- `GET /api/menu/:id` - получить блюдо по ID (READ)
- `POST /api/menu` - добавить блюдо (CREATE)
- `PUT /api/menu/:id` - обновить блюдо (UPDATE)
- `DELETE /api/menu/:id` - удалить блюдо (DELETE)

### Пользователи
- `GET /api/users` - получить всех пользователей (админ)
- `GET /api/users/:id` - получить пользователя по ID
- `GET /api/users/profile/:phone` - получить профиль пользователя
- `POST /api/users/profile` - создать/обновить профиль
- `PUT /api/users/:id` - обновить пользователя
- `DELETE /api/users/:id` - удалить пользователя

### Статистика и аналитика
- `GET /api/statistics/dashboard` - получить статистику для дашборда
- `GET /api/statistics/orders/by-status` - статистика заказов по статусам
- `GET /api/statistics/revenue?startDate=&endDate=` - выручка за период
- `GET /api/statistics/revenue/daily?days=30` - ежедневная выручка
- `GET /api/statistics/products/popular?limit=10` - популярные продукты
- `GET /api/statistics/products/by-category` - статистика по категориям
- `GET /api/statistics/customers` - статистика по клиентам
- `GET /api/statistics/customers/top?limit=10` - топ клиентов

## Структура базы данных

### products
- id, name, description, price, weight, category, image, created_at, updated_at

### orders
- id, order_id, name, phone, email, delivery, street, house, apartment, comment, payment, total, status, created_at, updated_at

### order_items
- id, order_id, product_name, price, quantity

### feedback
- id, email, message, created_at

### promotions
- id, title, description, discount, status, featured, created_at, updated_at

### users
- id, name, email, phone, address, created_at, updated_at

## Примеры запросов

### Создать заказ:
```json
POST /api/orders
{
  "name": "Иван Иванов",
  "phone": "+79991234567",
  "email": "ivan@example.com",
  "delivery": "contactless",
  "street": "Ленина",
  "house": "10",
  "apartment": "5",
  "comment": "Позвонить за 10 минут",
  "payment": "card",
  "items": [
    {
      "name": "Хачапури по-аджарски",
      "price": 490,
      "quantity": 2
    }
  ],
  "total": 980
}
```

### Добавить в корзину:
```json
POST /api/cart/add
Headers: { "x-session-id": "user123" }
{
  "name": "Хачапури по-аджарски",
  "price": 490,
  "quantity": 1
}
```

## Примечания

- База данных SQLite создается автоматически при первом запуске
- Изначальные продукты загружаются автоматически
- Корзина хранится в памяти (для продакшна рекомендуется использовать Redis)
- Статические файлы (HTML, CSS, JS) обслуживаются из корневой директории

