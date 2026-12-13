import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
    // Разрешаем запросы с твоего домена
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Обработка предварительного запроса браузера
    if (req.method === 'OPTIONS') return res.status(200).end();
    
    // Проверка, что база данных подключена в Vercel
    if (!process.env.DATABASE_URL) {
        return res.status(500).json({ error: 'Переменная DATABASE_URL не настроена в Vercel' });
    }

    try {
        // Подключение к базе данных Neon
        const sql = neon(process.env.DATABASE_URL);

        // Создаем таблицу, если её еще нет
        await sql`
            CREATE TABLE IF NOT EXISTS reviews (
                id SERIAL PRIMARY KEY,
                author VARCHAR(255) NOT NULL,
                stars INTEGER NOT NULL,
                text TEXT NOT NULL,
                date VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;

        // Если сайт просит отзывы (GET)
        if (req.method === 'GET') {
            const reviews = await sql`SELECT author, stars, text, date FROM reviews ORDER BY id DESC`;
            return res.status(200).json(reviews);
        } 
        
        // Если сайт отправляет новый отзыв (POST)
        if (req.method === 'POST') {
            const { author, stars, text, date } = req.body;
            
            // Проверка на пустые поля
            if (!author || !stars || !text) {
                return res.status(400).json({ error: 'Заполните все поля' });
            }
            
            // Сохраняем отзыв в базу
            await sql`INSERT INTO reviews (author, stars, text, date) VALUES (${author}, ${stars}, ${text}, ${date})`;
            return res.status(200).json({ success: true });
        }

        // Если пришел неизвестный запрос
        return res.status(405).json({ error: 'Метод не разрешен' });
        
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Ошибка сервера' });
    }
          }
