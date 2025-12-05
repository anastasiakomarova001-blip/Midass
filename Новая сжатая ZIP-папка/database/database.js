const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'midas.db');

let db = null;

function getDatabase() {
  if (!db) {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('✅ Connected to SQLite database');
      }
    });
  }
  return db;
}

function initDatabase() {
  return new Promise((resolve, reject) => {
    const database = getDatabase();

    // Products/Menu table
    database.serialize(() => {
      database.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          description TEXT,
          price REAL NOT NULL,
          weight TEXT,
          category TEXT,
          image TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Orders table
      database.run(`
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT,
          delivery TEXT NOT NULL,
          street TEXT,
          house TEXT,
          apartment TEXT,
          comment TEXT,
          payment TEXT,
          total REAL NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Order items table
      database.run(`
        CREATE TABLE IF NOT EXISTS order_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id TEXT NOT NULL,
          product_name TEXT NOT NULL,
          price REAL NOT NULL,
          quantity INTEGER NOT NULL,
          FOREIGN KEY (order_id) REFERENCES orders(order_id)
        )
      `);

      // Feedback table
      database.run(`
        CREATE TABLE IF NOT EXISTS feedback (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT NOT NULL,
          message TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Promotions table
      database.run(`
        CREATE TABLE IF NOT EXISTS promotions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          discount INTEGER NOT NULL,
          status TEXT DEFAULT 'active',
          featured INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Users table
      database.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT,
          email TEXT,
          phone TEXT,
          address TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Insert initial products if table is empty
      database.get('SELECT COUNT(*) as count FROM products', (err, row) => {
        if (err) {
          console.error('Error checking products:', err);
          reject(err);
          return;
        }

        if (row.count === 0) {
          const initialProducts = [
            {
              name: 'Хачапури по-аджарски',
              description: 'Хачапури "Лодочка" с начинкой из расплавленного сыра сулугуни, яйца и масла',
              price: 490,
              weight: '430',
              category: 'bakery',
              image: 'C:\\Users\\123\\Desktop\\Mask Group.png'
            },
            {
              name: 'Хинкали традиционные',
              description: 'Пряные хинкали с начинкой из ароматной баранины со специями',
              price: 495,
              weight: '350',
              category: 'khinkali',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png'
            },
            {
              name: 'Стейк из лосося с овощами',
              description: 'Нежный стейк дикого лосося, пропитанный соком и ароматом слегка обжаренных фермерских овощей',
              price: 1200,
              weight: null,
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (1).png'
            },
            {
              name: 'Хачапури по-мегрельски',
              description: 'Невероятно ароматная лепешка с сыром внутри и снаружи',
              price: 490,
              weight: '400',
              category: 'bakery',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (4).png'
            },
            {
              name: 'Ланч низкокалорийный',
              description: 'Греческий йогурт с ягодами, 3 хинкали традиционные, салат цезарь, пирожки с уткой, морс',
              price: 1148,
              weight: '520',
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (5).png'
            },
            {
              name: 'Котлета с картофелем по-деревенски',
              description: 'По семейному рецепту: нежнейшее рубленое мясо с экологически чистыми фермерскими овощами',
              price: 430,
              weight: '380',
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (6).png'
            },
            {
              name: 'Оджахури из телятины',
              description: 'Невероятно ароматная лепёшка с сыром сулугуни внутри и снаружи',
              price: 490,
              weight: '80',
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (15).png'
            },
            {
              name: 'Долма',
              description: 'Невероятно ароматная начинка из рубленого мяса и свежей зелени, завернутая в виноградные листья',
              price: 430,
              weight: '80',
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (16).png'
            },
            {
              name: 'Чихохбили',
              description: 'Невероятно ароматная начинка из рубленого мяса и свежей зелени, завернутая в виноградные листья',
              price: 495,
              weight: '80',
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (17).png'
            },
            {
              name: 'Лобио по-имеретински',
              description: 'Невероятно ароматная лепёшка с сыром сулугуни внутри и снаружи',
              price: 490,
              weight: '80',
              category: 'hot',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (18).png'
            },
            {
              name: 'Наполеон',
              description: 'Классический торт из тонких слоёв теста с нежным заварным кремом',
              price: 320,
              weight: '150',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group.png'
            },
            {
              name: 'Медовик',
              description: 'Нежный торт из медовых коржей со сметанным кремом',
              price: 350,
              weight: '150',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (5).png'
            },
            {
              name: 'Тирамису',
              description: 'Итальянский десерт с кофе, маскарпоне и сабельными бисквитами',
              price: 420,
              weight: '120',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png'
            },
            {
              name: 'Чизкейк',
              description: 'Классический чизкейк с нежным творожным кремом на песочной основе',
              price: 380,
              weight: '150',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (15).png'
            },
            {
              name: 'Павлова',
              description: 'Воздушный десерт из меренги со свежими ягодами и взбитыми сливками',
              price: 290,
              weight: '120',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (16).png'
            },
            {
              name: 'Шоколадный фондан',
              description: 'Тёплый шоколадный кекс с жидкой начинкой',
              price: 340,
              weight: '100',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (17).png'
            },
            {
              name: 'Крем-брюле',
              description: 'Нежный заварной крем с хрустящей карамельной корочкой',
              price: 310,
              weight: '120',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (18).png'
            },
            {
              name: 'Эклер с заварным кремом',
              description: 'Воздушное пирожное из заварного теста с нежным заварным кремом и глазурью',
              price: 180,
              weight: '60',
              category: 'desserts',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (6).png'
            },
            {
              name: 'Хинкали с сыром',
              description: 'Хинкали с начинкой из сыра',
              price: 125,
              weight: '80',
              category: 'khinkali',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png'
            },
            {
              name: 'Хинкали из баранины',
              description: 'Хинкали с начинкой из баранины с таркуном',
              price: 125,
              weight: '80',
              category: 'khinkali',
              image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png'
            }
          ];

          const stmt = database.prepare(`
            INSERT INTO products (name, description, price, weight, category, image)
            VALUES (?, ?, ?, ?, ?, ?)
          `);

          initialProducts.forEach(product => {
            stmt.run(
              product.name,
              product.description,
              product.price,
              product.weight,
              product.category,
              product.image
            );
          });

          stmt.finalize();
          console.log('✅ Initial products inserted');
        }

        resolve();
      });
    });
  });
}

function closeDatabase() {
  if (db) {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed');
      }
    });
  }
}

module.exports = {
  getDatabase,
  initDatabase,
  closeDatabase
};


