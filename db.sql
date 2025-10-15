-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Server version:               10.4.32-MariaDB - mariadb.org binary distribution
-- Server OS:                    Win64
-- HeidiSQL Version:             12.10.0.7000
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Dumping database structure for biblioteca_universitaria
CREATE DATABASE IF NOT EXISTS `biblioteca_universitaria` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;
USE `biblioteca_universitaria`;

-- Dumping structure for table biblioteca_universitaria.audit_log
CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `action` varchar(255) DEFAULT NULL,
  `target_type` varchar(50) DEFAULT NULL,
  `target_id` int(11) DEFAULT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.audit_log: ~0 rows (approximately)

-- Dumping structure for table biblioteca_universitaria.authors
CREATE TABLE IF NOT EXISTS `authors` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nome` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  FULLTEXT KEY `ft_nome` (`nome`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.authors: ~3 rows (approximately)
REPLACE INTO `authors` (`id`, `nome`, `bio`) VALUES
	(1, 'José Saramago', 'Escritor português, Nobel da Literatura'),
	(2, 'Fernando Pessoa', 'Poeta e escritor português'),
	(3, 'Eça de Queirós', 'Escritor realista português');

-- Dumping structure for table biblioteca_universitaria.books
CREATE TABLE IF NOT EXISTS `books` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tipo` enum('book','article','thesis','ebook') DEFAULT NULL,
  `titulo` varchar(512) DEFAULT NULL,
  `subtitulo` varchar(255) DEFAULT NULL,
  `resumo` text DEFAULT NULL,
  `isbn` varchar(50) DEFAULT NULL,
  `ano` smallint(6) DEFAULT NULL,
  `edicao` varchar(50) DEFAULT NULL,
  `idioma` varchar(50) DEFAULT NULL,
  `paginas` int(11) DEFAULT NULL,
  `editora` varchar(255) DEFAULT NULL,
  `capa` blob DEFAULT NULL,
  `ficheiro_url` varchar(1024) DEFAULT NULL,
  `disponibilidade_status` enum('disponivel','emprestado','reservado') DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  FULLTEXT KEY `ft_titulo_resumo` (`titulo`,`resumo`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.books: ~3 rows (approximately)
REPLACE INTO `books` (`id`, `tipo`, `titulo`, `subtitulo`, `resumo`, `isbn`, `ano`, `edicao`, `idioma`, `paginas`, `editora`, `capa`, `ficheiro_url`, `disponibilidade_status`, `created_at`, `updated_at`) VALUES
	(1, 'book', 'Ensaio sobre a Cegueira', NULL, 'Romance de José Saramago sobre uma epidemia de cegueira', '978-9722019798', 1995, '1ª edição', 'Português', 310, 'Caminho', NULL, NULL, 'disponivel', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(2, 'book', 'Mensagem', NULL, 'Obra poética de Fernando Pessoa', '978-9722018661', 1934, '5ª edição', 'Português', 96, 'Ática', NULL, NULL, 'disponivel', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(3, 'book', 'Os Maias', NULL, 'Romance realista de Eça de Queirós', '978-9722020404', 1888, '3ª edição', 'Português', 768, 'Livros do Brasil', NULL, NULL, 'disponivel', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(4, 'book', 'JavaScript: The Good Parts', NULL, 'Guia essencial de JavaScript', '978-0596517748', 2008, '1st edition', 'English', 176, 'O\'Reilly Media', NULL, NULL, 'disponivel', '2025-10-02 16:25:20', '2025-10-02 16:25:20');

-- Dumping structure for table biblioteca_universitaria.book_author
CREATE TABLE IF NOT EXISTS `book_author` (
  `book_id` int(11) NOT NULL,
  `author_id` int(11) NOT NULL,
  PRIMARY KEY (`book_id`,`author_id`),
  KEY `author_id` (`author_id`),
  CONSTRAINT `book_author_ibfk_1` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE CASCADE,
  CONSTRAINT `book_author_ibfk_2` FOREIGN KEY (`author_id`) REFERENCES `authors` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.book_author: ~3 rows (approximately)
REPLACE INTO `book_author` (`book_id`, `author_id`) VALUES
	(1, 1),
	(2, 2),
	(3, 3);

-- Dumping structure for table biblioteca_universitaria.book_category
CREATE TABLE IF NOT EXISTS `book_category` (
  `book_id` int(11) NOT NULL,
  `category_id` int(11) NOT NULL,
  PRIMARY KEY (`book_id`,`category_id`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `book_category_ibfk_1` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE CASCADE,
  CONSTRAINT `book_category_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `category` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.book_category: ~4 rows (approximately)
REPLACE INTO `book_category` (`book_id`, `category_id`) VALUES
	(1, 2),
	(2, 3),
	(3, 2),
	(4, 5);

-- Dumping structure for table biblioteca_universitaria.category
CREATE TABLE IF NOT EXISTS `category` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nome` varchar(255) DEFAULT NULL,
  `descricao` text DEFAULT NULL,
  `parent_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `parent_id` (`parent_id`),
  FULLTEXT KEY `ft_nome` (`nome`),
  CONSTRAINT `category_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `category` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.category: ~5 rows (approximately)
REPLACE INTO `category` (`id`, `nome`, `descricao`, `parent_id`) VALUES
	(1, 'Literatura Portuguesa', 'Obras de literatura portuguesa', NULL),
	(2, 'Ficção', 'Obras de ficção', 1),
	(3, 'Poesia', 'Obras de poesia', 1),
	(4, 'Tecnologia', 'Livros técnicos e de tecnologia', NULL),
	(5, 'Programação', 'Livros de programação', 4);

-- Dumping structure for table biblioteca_universitaria.copy
CREATE TABLE IF NOT EXISTS `copy` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `book_id` int(11) DEFAULT NULL,
  `codigo_exemplar` varchar(50) DEFAULT NULL,
  `estado` enum('bom','danificado','perdido') DEFAULT 'bom',
  `localizacao_fisica` varchar(255) DEFAULT NULL,
  `ativo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_exemplar` (`codigo_exemplar`),
  KEY `book_id` (`book_id`),
  CONSTRAINT `copy_ibfk_1` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.copy: ~6 rows (approximately)
REPLACE INTO `copy` (`id`, `book_id`, `codigo_exemplar`, `estado`, `localizacao_fisica`, `ativo`) VALUES
	(1, 1, 'LIT-001-001', 'bom', 'Estante A, Prateleira 3', 1),
	(2, 1, 'LIT-001-002', 'bom', 'Estante A, Prateleira 3', 1),
	(3, 2, 'LIT-002-001', 'bom', 'Estante A, Prateleira 5', 1),
	(4, 3, 'LIT-003-001', 'bom', 'Estante B, Prateleira 1', 1),
	(5, 4, 'TEC-004-001', 'bom', 'Estante C, Prateleira 2', 1),
	(6, 4, 'TEC-004-002', 'danificado', 'Estante C, Prateleira 2', 1);

-- Dumping structure for table biblioteca_universitaria.department
CREATE TABLE IF NOT EXISTS `department` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nome` varchar(255) DEFAULT NULL,
  `sigla` varchar(10) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.department: ~3 rows (approximately)
REPLACE INTO `department` (`id`, `nome`, `sigla`) VALUES
	(1, 'Informática', 'INF'),
	(2, 'Gestão', 'GES'),
	(3, 'Turismo', 'TUR');

-- Dumping structure for table biblioteca_universitaria.fine
CREATE TABLE IF NOT EXISTS `fine` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `loan_id` int(11) DEFAULT NULL,
  `valor` decimal(10,2) DEFAULT NULL,
  `pago` tinyint(1) DEFAULT 0,
  `data_emitido` datetime DEFAULT current_timestamp(),
  `data_pago` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `loan_id` (`loan_id`),
  CONSTRAINT `fine_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fine_ibfk_2` FOREIGN KEY (`loan_id`) REFERENCES `loan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.fine: ~0 rows (approximately)

-- Dumping structure for table biblioteca_universitaria.loan
CREATE TABLE IF NOT EXISTS `loan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `copy_id` int(11) DEFAULT NULL,
  `data_inicio` datetime DEFAULT current_timestamp(),
  `data_fim_prevista` datetime DEFAULT NULL,
  `data_devolucao` datetime DEFAULT NULL,
  `estado` enum('activo','devolvido','atrasado','perdido') DEFAULT NULL,
  `multa_aplicada` decimal(10,2) DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `copy_id` (`copy_id`),
  CONSTRAINT `loan_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `loan_ibfk_2` FOREIGN KEY (`copy_id`) REFERENCES `copy` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.loan: ~0 rows (approximately)

-- Dumping structure for table biblioteca_universitaria.password_reset_attempts
CREATE TABLE IF NOT EXISTS `password_reset_attempts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ip_address` varchar(45) NOT NULL,
  `email` varchar(255) NOT NULL,
  `attempt_count` int(11) DEFAULT 1,
  `blocked_until` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_ip_email` (`ip_address`,`email`),
  KEY `idx_blocked_until` (`blocked_until`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.password_reset_attempts: ~0 rows (approximately)

-- Dumping structure for table biblioteca_universitaria.password_reset_tokens
CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int(11) DEFAULT 0,
  `is_used` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_token_hash` (`token_hash`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_expires_at` (`expires_at`),
  CONSTRAINT `password_reset_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.password_reset_tokens: ~0 rows (approximately)
REPLACE INTO `password_reset_tokens` (`id`, `user_id`, `token_hash`, `expires_at`, `attempts`, `is_used`, `created_at`) VALUES
	(4, 5, 'd10e38a65f2269e0086b02b45303b058b47c8471b99e6a85870eed958729d198', '2025-10-14 19:01:45', 0, 1, '2025-10-14 17:46:45'),
	(5, 5, '3cb90878360b7159a57b045f8495768a95b86ebdcb5f554b1dfcec0feca7ea06', '2025-10-14 19:11:22', 0, 1, '2025-10-14 17:56:22');

-- Dumping structure for table biblioteca_universitaria.reservation
CREATE TABLE IF NOT EXISTS `reservation` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `book_id` int(11) DEFAULT NULL,
  `data_reserva` datetime DEFAULT current_timestamp(),
  `estado` enum('pendente','disponivel','cancelada','expirada') DEFAULT NULL,
  `notified_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `book_id` (`book_id`),
  CONSTRAINT `reservation_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `reservation_ibfk_2` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.reservation: ~0 rows (approximately)

-- Dumping structure for table biblioteca_universitaria.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nome` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `role` enum('STUDENT','LIBRARIAN','ADMIN') DEFAULT NULL,
  `numero_estudante` varchar(50) DEFAULT NULL,
  `departamento_id` int(11) DEFAULT NULL,
  `estado` enum('activo','suspenso') DEFAULT 'activo',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_email` (`email`),
  KEY `departamento_id` (`departamento_id`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`departamento_id`) REFERENCES `department` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table biblioteca_universitaria.users: ~4 rows (approximately)
REPLACE INTO `users` (`id`, `nome`, `email`, `password_hash`, `role`, `numero_estudante`, `departamento_id`, `estado`, `created_at`, `updated_at`) VALUES
	(1, 'Admin User', 'admin@biblioteca.pt', '$2b$12$L9Jn79Rrc9GmPdXLj5L4reZQeMja/WVdDeZfdlA..2sNT669yzUaS', 'ADMIN', NULL, NULL, 'activo', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(2, 'Bibliotecário Silva', 'bibliotecario@biblioteca.pt', '$2b$12$L9Jn79Rrc9GmPdXLj5L4reZQeMja/WVdDeZfdlA..2sNT669yzUaS', 'LIBRARIAN', NULL, 1, 'activo', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(3, 'João Estudante', 'joao@estudante.pt', '$2b$12$L9Jn79Rrc9GmPdXLj5L4reZQeMja/WVdDeZfdlA..2sNT669yzUaS', 'STUDENT', '20240001', 1, 'activo', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(4, 'Maria Aluna', 'maria@estudante.pt', '$2b$12$L9Jn79Rrc9GmPdXLj5L4reZQeMja/WVdDeZfdlA..2sNT669yzUaS', 'STUDENT', '20240002', 2, 'activo', '2025-10-02 16:25:20', '2025-10-02 16:25:20'),
	(5, 'Dário Soares', 'dariosoares2005@gmail.com', '$2b$10$zh.736rYkXYPxLd6hVA18OKwqEAv3TOjB50XsIkskoPICJU7Kt2UK', 'ADMIN', NULL, NULL, 'activo', '2025-10-02 16:25:20', '2025-10-14 17:57:37');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
