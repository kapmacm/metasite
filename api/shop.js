import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (!process.env.DATABASE_URL) return res.status(500).json({ error: 'DATABASE_URL не настроен' });

    try {
        const sql = neon(process.env.DATABASE_URL);

        // Создаём таблицу, если её нет
        await sql`
            CREATE TABLE IF NOT EXISTS shop_countries (
                id SERIAL PRIMARY KEY,
                country VARCHAR(255) UNIQUE NOT NULL,
                country_flag VARCHAR(50) DEFAULT '🏴',
                count INTEGER DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;

        if (req.method === 'GET') {
            const rows = await sql`SELECT country, country_flag, count FROM shop_countries WHERE count > 0 ORDER BY country`;
            return res.status(200).json(rows);
        }

        if (req.method === 'POST') {
            // Синхронизация: бот присылает массив стран и товаров
            const { countries } = req.body;
            if (!Array.isArray(countries)) return res.status(400).json({ error: 'countries must be array' });

            // Очищаем старые данные
            await sql`DELETE FROM shop_countries`;

            // Вставляем новые
            for (const c of countries) {
                await sql`
                    INSERT INTO shop_countries (country, country_flag, count)
                    VALUES (${c.country}, ${c.country_flag || '🏴'}, ${c.count || 0})
                    ON CONFLICT (country) DO UPDATE SET count = ${c.count || 0}, country_flag = ${c.country_flag || '🏴'}, updated_at = CURRENT_TIMESTAMP
                `;
            }
            return res.status(200).json({ success: true, count: countries.length });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Ошибка сервера' });
    }
}
