-- ISLA Gaia Library Database Schema
-- MariaDB/MySQL Database Schema for University Library System

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS isla_gaia_library CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE isla_gaia_library;

-- Drop tables in correct order (foreign key dependencies)
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS fine;
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS loan;
DROP TABLE IF EXISTS copy;
DROP TABLE IF EXISTS book_author;
DROP TABLE IF EXISTS book_category;
DROP TABLE IF EXISTS books;
DROP TABLE IF EXISTS authors;
DROP TABLE IF EXISTS category;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS department;

-- Department table
CREATE TABLE department (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    sigla VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sigla (sigla)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Users table with enhanced fields
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('STUDENT','TEACHER','LIBRARIAN','ADMIN') NOT NULL DEFAULT 'STUDENT',
    numero_estudante VARCHAR(50) NULL,
    numero_funcionario VARCHAR(50) NULL,
    departamento_id INT NULL,
    telefone VARCHAR(20) NULL,
    estado ENUM('activo','suspenso','inactivo') DEFAULT 'activo',
    email_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255) NULL,
    reset_token VARCHAR(255) NULL,
    reset_token_expires DATETIME NULL,
    last_login TIMESTAMP NULL,
    max_loans INT DEFAULT 5, -- Default for students
    loan_period_days INT DEFAULT 14, -- Default for students
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_numero_estudante (numero_estudante),
    INDEX idx_numero_funcionario (numero_funcionario),
    INDEX idx_role (role),
    INDEX idx_estado (estado),
    FOREIGN KEY (departamento_id) REFERENCES department(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authors table
CREATE TABLE authors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    bio TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nome (nome),
    FULLTEXT INDEX ft_nome_bio (nome, bio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Category table with hierarchical structure
CREATE TABLE category (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT NULL,
    parent_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nome (nome),
    INDEX idx_parent_id (parent_id),
    FOREIGN KEY (parent_id) REFERENCES category(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Books table with enhanced metadata
CREATE TABLE books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('book','article','thesis','ebook','multimedia','document') NOT NULL DEFAULT 'book',
    titulo VARCHAR(512) NOT NULL,
    subtitulo VARCHAR(255) NULL,
    resumo TEXT NULL,
    isbn VARCHAR(50) NULL,
    issn VARCHAR(50) NULL,
    doi VARCHAR(255) NULL,
    ano SMALLINT NULL,
    edicao VARCHAR(50) NULL,
    idioma ENUM('portuguese','english','spanish','french','other') DEFAULT 'portuguese',
    paginas INT NULL,
    editora VARCHAR(255) NULL,
    local_publicacao VARCHAR(255) NULL,
    capa LONGBLOB NULL, -- Image stored in DB
    ficheiro_url VARCHAR(1024) NULL, -- Signed URL for PDF
    ficheiro_size BIGINT NULL, -- File size in bytes
    ficheiro_mime VARCHAR(100) NULL, -- MIME type
    disponibilidade_status ENUM('disponivel','emprestado','reservado','manutencao','perdido') DEFAULT 'disponivel',
    total_copies INT DEFAULT 1,
    available_copies INT DEFAULT 1,
    digital_only BOOLEAN DEFAULT FALSE,
    requires_approval BOOLEAN DEFAULT FALSE, -- For copyright-protected content
    approved_by INT NULL, -- Librarian who approved
    approved_at TIMESTAMP NULL,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tipo (tipo),
    INDEX idx_isbn (isbn),
    INDEX idx_issn (issn),
    INDEX idx_ano (ano),
    INDEX idx_idioma (idioma),
    INDEX idx_disponibilidade (disponibilidade_status),
    INDEX idx_created_by (created_by),
    INDEX idx_approved_by (approved_by),
    FULLTEXT INDEX ft_titulo_resumo (titulo, subtitulo, resumo),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Book-Author pivot table (many-to-many)
CREATE TABLE book_author (
    book_id INT NOT NULL,
    author_id INT NOT NULL,
    ordem TINYINT DEFAULT 1, -- Author order for citation
    PRIMARY KEY (book_id, author_id),
    INDEX idx_author_id (author_id),
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Book-Category pivot table (many-to-many)
CREATE TABLE book_category (
    book_id INT NOT NULL,
    category_id INT NOT NULL,
    PRIMARY KEY (book_id, category_id),
    INDEX idx_category_id (category_id),
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES category(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Physical copies table
CREATE TABLE copy (
    id INT AUTO_INCREMENT PRIMARY KEY,
    book_id INT NOT NULL,
    codigo_exemplar VARCHAR(50) UNIQUE NOT NULL,
    estado ENUM('bom','danificado','perdido','manutencao') DEFAULT 'bom',
    localizacao_fisica VARCHAR(255) NULL, -- Shelf location
    ativo BOOLEAN DEFAULT TRUE,
    notas TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_book_id (book_id),
    INDEX idx_codigo_exemplar (codigo_exemplar),
    INDEX idx_estado (estado),
    INDEX idx_ativo (ativo),
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Loans table
CREATE TABLE loan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    copy_id INT NULL, -- NULL for digital-only resources
    book_id INT NOT NULL, -- Direct reference for digital resources
    data_inicio DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_fim_prevista DATETIME NOT NULL,
    data_devolucao DATETIME NULL,
    estado ENUM('activo','devolvido','atrasado','perdido','renovado') DEFAULT 'activo',
    renewal_count INT DEFAULT 0,
    max_renewals INT DEFAULT 1,
    multa_aplicada DECIMAL(10,2) DEFAULT 0.00,
    notas TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_copy_id (copy_id),
    INDEX idx_book_id (book_id),
    INDEX idx_estado (estado),
    INDEX idx_data_fim_prevista (data_fim_prevista),
    INDEX idx_data_devolucao (data_devolucao),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (copy_id) REFERENCES copy(id) ON DELETE SET NULL,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reservations table
CREATE TABLE reservation (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    book_id INT NOT NULL,
    data_reserva DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_expiracao DATETIME NOT NULL,
    estado ENUM('pendente','disponivel','cancelada','expirada','atendida') DEFAULT 'pendente',
    position_in_queue INT DEFAULT 1,
    notified_at DATETIME NULL,
    notas TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_book_id (book_id),
    INDEX idx_estado (estado),
    INDEX idx_data_expiracao (data_expiracao),
    INDEX idx_position_in_queue (position_in_queue),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Fines table
CREATE TABLE fine (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    loan_id INT NULL,
    tipo ENUM('atraso','dano','perda','outros') DEFAULT 'atraso',
    valor DECIMAL(10,2) NOT NULL,
    descricao TEXT NULL,
    pago BOOLEAN DEFAULT FALSE,
    data_emitido DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_vencimento DATETIME NULL,
    data_pago DATETIME NULL,
    metodo_pagamento ENUM('dinheiro','transferencia','cartao','outros') NULL,
    processed_by INT NULL, -- Staff member who processed payment
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_loan_id (loan_id),
    INDEX idx_tipo (tipo),
    INDEX idx_pago (pago),
    INDEX idx_data_vencimento (data_vencimento),
    INDEX idx_processed_by (processed_by),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (loan_id) REFERENCES loan(id) ON DELETE SET NULL,
    FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit log table for tracking all system actions
CREATE TABLE audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(255) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id INT NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_target_type (target_type),
    INDEX idx_target_id (target_id),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;