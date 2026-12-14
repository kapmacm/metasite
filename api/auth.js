import { createHmac } from 'crypto';

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { initData } = req.body;
    if (!initData) return res.status(400).json({ error: 'Нет initData' });

    const BOT_TOKEN = process.env.BOT_TOKEN;
    if (!BOT_TOKEN) return res.status(500).json({ error: 'BOT_TOKEN не настроен' });

    try {
        const params = new URLSearchParams(initData);
        const hash = params.get('hash');
        if (!hash) return res.status(400).json({ error: 'Нет hash' });

        params.delete('hash');
        const dataCheckString = [...params.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}=${v}`)
            .join('\n');

        const secretKey = createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
        const calculatedHash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

        if (calculatedHash !== hash) return res.status(403).json({ error: 'Неверная подпись' });

        const userJson = params.get('user');
        const user = userJson ? JSON.parse(userJson) : null;
        if (!user) return res.status(400).json({ error: 'Нет данных пользователя' });

        return res.status(200).json({
            id: user.id,
            first_name: user.first_name || '',
            last_name: user.last_name || '',
            username: user.username || '',
            photo_url: user.photo_url || ''
        });
    } catch (e) {
        return res.status(500).json({ error: 'Ошибка проверки' });
    }
}
