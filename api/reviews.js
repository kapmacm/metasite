import { neon } from '@neondatabase/serverless';
import { createHmac } from 'crypto';

function verifyTelegramInitData(initData, botToken) {
    try {
        const params = new URLSearchParams(initData);
        const hash = params.get('hash');
        if (!hash) return null;
        params.delete('hash');
        const dataCheckString = [...params.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}=${v}`)
            .join('\n');
        const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
        const calculatedHash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
        if (calculatedHash !== hash) return null;
        const userJson = params.get('user');
        return userJson ? JSON.parse(userJson) : null;
    } catch (e) {
        return null;
    }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Init-Data');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (!process.env.DATABASE_URL) return res.status(500).json({ error: 'DATABASE_URL не настроен' });

    try {
        const sql = neon(process.env.DATABASE_URL);

        await sql`
            CREATE TABLE IF NOT EXISTS reviews (
                id SERIAL PRIMARY KEY,
                author VARCHAR(255) NOT NULL,
                username VARCHAR(255) DEFAULT '',
                photo_url TEXT DEFAULT '',
                stars INTEGER NOT NULL,
                text TEXT NOT NULL,
                date VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;

        try {
            await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS username VARCHAR(255) DEFAULT ''`;
            await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS photo_url TEXT DEFAULT ''`;
        } catch (e) {}

        if (req.method === 'GET') {
            const reviews = await sql`SELECT id, author, username, photo_url, stars, text, date FROM reviews ORDER BY id DESC`;
            return res.status(200).json(reviews);
        }

        if (req.method === 'POST') {
            const { author, username, photo_url, stars, text, date } = req.body;
            if (!author || !stars || !text) return res.status(400).json({ error: 'Заполните все поля' });
            await sql`INSERT INTO reviews (author, username, photo_url, stars, text, date)
                      VALUES (${author}, ${username || ''}, ${photo_url || ''}, ${stars}, ${text}, ${date})`;
            return res.status(200).json({ success: true });
        }

        if (req.method === 'DELETE') {
            const initData = req.headers['x-init-data'] || '';
            const user = verifyTelegramInitData(initData, process.env.BOT_TOKEN || '');
            const ADMIN_ID = parseInt(process.env.ADMIN_ID || '0', 10);

            if (!user || user.id !== ADMIN_ID) {
                return res.status(403).json({ error: 'Доступ только для админа' });
            }

            const { id } = req.query;
            if (!id) return res.status(400).json({ error: 'Не указан ID отзыва' });

            await sql`DELETE FROM reviews WHERE id = ${parseInt(id, 10)}`;
            return res.status(200).json({ success: true });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Ошибка сервера' });
    }
}
