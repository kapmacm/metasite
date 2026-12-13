import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (!process.env.DATABASE_URL) return res.status(500).json({ error: 'DATABASE_URL не настроен' });

    try {
        const sql = neon(process.env.DATABASE_URL);

        // Создаем таблицу при первом запросе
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

        if (req.method === 'GET') {
            const reviews = await sql`SELECT author, stars, text, date FROM reviews ORDER BY id DESC`;
            return res.status(200).json(reviews);
        } 
        
        if (req.method === 'POST') {
            const { author, stars, text, date } = req.body;
            if (!author || !stars || !text) return res.status(400).json({ error: 'Заполните все поля' });
            await sql`INSERT INTO reviews (author, stars, text, date) VALUES (${author}, ${stars}, ${text}, ${date})`;
            return res.status(200).json({ success: true });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (error) {
        return res.status(500).json({ error: 'Ошибка сервера' });
    }
}
