-- 1. Kullanıcılar Tablosu (Öğrenci ve Admin)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'student', -- 'student' veya 'admin'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Günlük Menüler Tablosu
CREATE TABLE menus (
    id SERIAL PRIMARY KEY,
    menu_date DATE UNIQUE NOT NULL,
    meal_type VARCHAR(30) DEFAULT 'Öğle Yemeği',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Menüdeki Yemekler Tablosu (Çorba, Ana Yemek, Yardımcı, Tatlı vb.)
CREATE TABLE menu_items (
    id SERIAL PRIMARY KEY,
    menu_id INTEGER REFERENCES menus(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    dish_name VARCHAR(100) NOT NULL,
    calories INTEGER
);

-- 4. Puanlama ve Yorumlar Tablosu
CREATE TABLE reviews (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    menu_id INTEGER REFERENCES menus(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, menu_id) -- Bir öğrenci aynı günün menüsüne en fazla 1 kez oy verebilir
);