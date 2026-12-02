DROP DATABASE IF EXISTS db_mercaa;
CREATE DATABASE db_mercaa;
USE db_mercaa;

-- 1. TABEL UTAMA
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer') DEFAULT 'customer',
    avatar_url VARCHAR(500) NOT NULL DEFAULT '',
    phone VARCHAR(30) NOT NULL DEFAULT '',
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    genre VARCHAR(100),
    description TEXT,
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    band_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 10,
    sleeve_type VARCHAR(50) DEFAULT 'Short',
    sizes VARCHAR(100) DEFAULT 'S, M, L, XL',
    colors VARCHAR(150) DEFAULT 'Hitam, Putih',
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (band_id) REFERENCES bands(id) ON DELETE CASCADE
);

CREATE TABLE carts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    selected_size VARCHAR(20) DEFAULT 'M',
    selected_color VARCHAR(50) DEFAULT 'Default',
    selected_sleeve VARCHAR(30) DEFAULT 'Short',
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    shipping_address TEXT NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'Transfer Bank',
    status ENUM('Pending', 'Diproses', 'Selesai') DEFAULT 'Diproses',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    selected_size VARCHAR(20) DEFAULT 'M',
    selected_color VARCHAR(50) DEFAULT 'Default',
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 2. DATA AWAL (SEED DENGAN CLOUDINARY)
INSERT INTO users (name, email, password, role, avatar_url, phone, address) VALUES
('Admin Mercaa', 'admin@mercaa.com', 'admin123', 'admin', 'https://res.cloudinary.com/demo/image/upload/samples/people/smiling-man.jpg', '081234567890', 'Jl. Merdeka No. 1, Jakarta'),
('Bina', 'bina@mercaa.com', '123456', 'customer', 'https://res.cloudinary.com/demo/image/upload/samples/people/boy-snow-hoodie.jpg', '081298765432', 'Jl. Pekapuran No. 10, Depok');

INSERT INTO bands (name, genre, description, image_url) VALUES
('Oasis', 'Britpop / Rock', 'Merchandise resmi dan rilisan spesial Oasis', 'https://res.cloudinary.com/cqvpzwcx/image/upload/v1796096307/2129995278f6464073bc24e562414448.jpg'),
('Avenged Sevenfold', 'Metal', 'Koleksi kaos dan apparel Avenged Sevenfold', ''),
('The Beatles', 'Rock / Pop', 'Merchandise klasik The Beatles', ''),
('FSTVLST', 'Alternative Rock', 'Merchandise dan rilisan FSTVLST', '');

INSERT INTO products (band_id, name, price, stock, sleeve_type, sizes, colors, image_url, description) VALUES
(1, 'Oasis Tour Tee Black', 185000, 20, 'Short', 'S, M, L, XL', 'Hitam, Putih', 'https://res.cloudinary.com/demo/image/upload/e_replace_color:111827:25:FFFFFF/Product%20gallery%20demo/New%20Demo%20Pages/Tshirt/tshirt1.jpg', 'Kaos katun hitam motif tur Oasis'),
(2, 'A7X Deathbat Oversized', 210000, 15, 'Short', 'M, L, XL', 'Hitam', 'https://res.cloudinary.com/demo/image/upload/Product%20gallery%20demo/New%20Demo%20Pages/Tshirt/tshirt2.jpg', 'Kaos oversized grafis Deathbat'),
(3, 'Abbey Road Classic Tee', 175000, 25, 'Long', 'S, M, L, XL', 'Putih, Hitam', 'https://res.cloudinary.com/demo/image/upload/Product%20gallery%20demo/New%20Demo%20Pages/Tshirt/tshirt3.jpg', 'Kaos lengan panjang edisi Abbey Road'),
(4, 'FSTVLST Longsleeve Edition', 190000, 12, 'Long', 'M, L, XL', 'Hitam, Abu', 'https://res.cloudinary.com/demo/image/upload/docs/jacket-2899729_1920.png', 'Kaos lengan panjang tema FSTVLST');

-- 3. SIMPAN (INSERT INTO) & UBAH (UPDATE)
INSERT INTO products (band_id, name, price, stock, sleeve_type, sizes, colors, image_url, description)
VALUES (1, 'Oasis Definitely Maybe Tee', 180000, 15, 'Short', 'S, M, L, XL', 'Hitam', 'https://res.cloudinary.com/demo/image/upload/Product%20gallery%20demo/New%20Demo%20Pages/Tshirt/tshirt4.jpg', 'Kaos edisi album');

INSERT INTO carts (user_id, product_id, selected_size, selected_color, selected_sleeve, quantity)
VALUES (2, 1, 'L', 'Hitam', 'Short', 1);

UPDATE products
SET name = 'Oasis Tour Tee Updated', price = 195000, stock = 18
WHERE id = 1;

UPDATE orders
SET status = 'Selesai'
WHERE id = 1;

UPDATE products
SET stock = GREATEST(stock - 2, 0)
WHERE id = 1;

-- 4. BACA DATA (SELECT ... FROM ...)
SELECT id, name, email, role, avatar_url, phone, address, created_at FROM users;
SELECT * FROM bands ORDER BY name ASC;

SELECT id, name, email, role, avatar_url, phone, address
FROM users
WHERE email = 'admin@mercaa.com' AND password = 'admin123';

SELECT
    p.id,
    p.band_id,
    b.name AS band_name,
    p.name AS product_name,
    p.price,
    p.stock,
    p.sleeve_type,
    p.sizes,
    p.colors,
    p.image_url,
    p.description
FROM products p
JOIN bands b ON p.band_id = b.id
ORDER BY p.id DESC;

SELECT
    c.id,
    c.user_id,
    c.product_id,
    p.name AS product_name,
    p.price,
    p.image_url,
    c.selected_size,
    c.selected_color,
    c.selected_sleeve,
    c.quantity,
    (p.price * c.quantity) AS subtotal
FROM carts c
JOIN products p ON c.product_id = p.id
WHERE c.user_id = 2;
