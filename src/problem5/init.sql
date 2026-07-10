CREATE TABLE `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NULL,
  `email` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_key` (`email`)
);

INSERT INTO `users` (`name`, `email`) VALUES
  ('user1', 'user1@example.com'),
  ('user2', 'user2@example.com');

CREATE TABLE `products` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `deleted_at` DATETIME NULL,
  PRIMARY KEY (`id`)
);

INSERT INTO `products` (`name`, `description`, `created_at`, `updated_at`) VALUES
  ('Laptop',               '14-inch ultrabook with 16GB RAM',         '2026-01-01 08:00:00', '2026-01-01 08:00:00'),
  ('Mechanical Keyboard',  'Hot-swappable RGB keyboard',              '2026-01-05 09:00:00', '2026-01-05 09:00:00'),
  ('Wireless Mouse',       'Ergonomic mouse with silent clicks',      '2026-01-10 10:00:00', '2026-01-10 10:00:00'),
  ('Monitor',              '27-inch 4K IPS display',                  '2026-01-15 11:00:00', '2026-01-15 11:00:00'),
  ('USB-C Hub',            '7-in-1 hub with HDMI and card reader',    '2026-02-01 08:30:00', '2026-02-01 08:30:00'),
  ('Webcam',               '1080p webcam with privacy shutter',       '2026-02-10 09:30:00', '2026-02-10 09:30:00'),
  ('Desk Lamp',            'Dimmable LED lamp with USB port',         '2026-03-01 10:30:00', '2026-03-01 10:30:00'),
  ('Headphones',           'Noise-cancelling over-ear headphones',    '2026-03-15 11:30:00', '2026-03-15 11:30:00'),
  ('External SSD',         '1TB portable NVMe drive',                 '2026-04-01 08:00:00', '2026-04-01 08:00:00'),
  ('Standing Desk',        'Electric height-adjustable desk',         '2026-04-15 09:00:00', '2026-04-15 09:00:00');