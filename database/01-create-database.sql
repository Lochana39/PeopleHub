-- Run once as the MySQL root user (for example in MySQL Workbench).
-- Replace CHANGE_ME with your own password. Never commit a real password.

CREATE DATABASE IF NOT EXISTS peoplehub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'peoplehub_user'@'localhost' IDENTIFIED BY 'CHANGE_ME';

GRANT ALL PRIVILEGES ON peoplehub.* TO 'peoplehub_user'@'localhost';

FLUSH PRIVILEGES;