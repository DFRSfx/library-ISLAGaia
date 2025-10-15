# 1️⃣ Visão Geral

Sistema de **Biblioteca Universitária Online** com:

* Catálogo de livros, artigos e teses.
* Gestão de **empréstimos e reservas**.
* Upload de PDFs (ficheiros privados) e imagens (capa, etc.).
* Notificações automáticas (email + in-app).
* Políticas de empréstimo e multas configuráveis.
* Autenticação JWT para API + sessions para web.

Objetivo: **consultar, reservar, emprestar e devolver recursos**, com gestão de utilizadores e controlo de direitos.

---

# 2️⃣ Roles / Perfis

| Role                   | Permissões principais                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| **Admin**              | Tudo: gerir utilizadores, categorias, livros, relatórios, políticas.                          |
| **Bibliotecário**      | Gerir catálogo, validar empréstimos e devoluções, aplicar multas, aprovar uploads.            |
| **Estudante**          | Pesquisar, reservar, requisitar empréstimos (5, 14 dias), ver histórico, renovar 1x se livre. |
| **API key / serviços** | Acesso limitado a endpoints públicos ou integrados.                                           |

---

# 3️⃣ Tabelas DB (MariaDB)
Usar mariadb localhost, nopassword, porta 3306,
**Sugestões de índices para pesquisa rápida:** FULLTEXT em `titulo`, `resumo`, `authors.nome`, `categories.nome`.

### Users

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  password_hash VARCHAR(255),
  role ENUM('STUDENT','LIBRARIAN','ADMIN'),
  numero_estudante VARCHAR(50),
  departamento_id INT,
  estado ENUM('activo','suspenso') DEFAULT 'activo',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
);
```

### Department

```sql
CREATE TABLE department (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255),
  sigla VARCHAR(10)
);
```

### Book

```sql
CREATE TABLE books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipo ENUM('book','article','thesis','ebook'),
  titulo VARCHAR(512),
  subtitulo VARCHAR(255),
  resumo TEXT,
  isbn VARCHAR(50),
  ano SMALLINT,
  edicao VARCHAR(50),
  idioma VARCHAR(50),
  paginas INT,
  editora VARCHAR(255),
  capa BLOB, -- imagem armazenada na DB
  ficheiro_url VARCHAR(1024), -- signed URL para PDF
  disponibilidade_status ENUM('disponivel','emprestado','reservado'),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FULLTEXT INDEX ft_titulo_resumo (titulo,resumo)
);
```

### Author

```sql
CREATE TABLE authors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255),
  bio TEXT
);
```

### BookAuthor (pivot)

```sql
CREATE TABLE book_author (
  book_id INT,
  author_id INT,
  PRIMARY KEY(book_id, author_id),
  FOREIGN KEY(book_id) REFERENCES books(id),
  FOREIGN KEY(author_id) REFERENCES authors(id)
);
```

### Category

```sql
CREATE TABLE category (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255),
  descricao TEXT,
  parent_id INT,
  FOREIGN KEY(parent_id) REFERENCES category(id)
);
```

### Copy

```sql
CREATE TABLE copy (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT,
  codigo_exemplar VARCHAR(50) UNIQUE,
  estado ENUM('bom','danificado','perdido') DEFAULT 'bom',
  localizacao_fisica VARCHAR(255),
  ativo BOOLEAN DEFAULT TRUE,
  FOREIGN KEY(book_id) REFERENCES books(id)
);
```

### Loan

```sql
CREATE TABLE loan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  copy_id INT,
  data_inicio DATETIME DEFAULT CURRENT_TIMESTAMP,
  data_fim_prevista DATETIME,
  data_devolucao DATETIME NULL,
  estado ENUM('activo','devolvido','atrasado','perdido'),
  multa_aplicada DECIMAL(10,2) DEFAULT 0,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(copy_id) REFERENCES copy(id)
);
```

### Reservation

```sql
CREATE TABLE reservation (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  book_id INT,
  data_reserva DATETIME DEFAULT CURRENT_TIMESTAMP,
  estado ENUM('pendente','disponivel','cancelada','expirada'),
  notified_at DATETIME NULL,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(book_id) REFERENCES books(id)
);
```

### Fine

```sql
CREATE TABLE fine (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  loan_id INT,
  valor DECIMAL(10,2),
  pago BOOLEAN DEFAULT FALSE,
  data_emitido DATETIME DEFAULT CURRENT_TIMESTAMP,
  data_pago DATETIME NULL,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(loan_id) REFERENCES loan(id)
);
```

### AuditLog

```sql
CREATE TABLE audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(255),
  target_type VARCHAR(50),
  target_id INT,
  meta JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

# 4️⃣ Relações ER (simplificado)

* User 1..* Loan
* User 1..* Reservation
* User 1..* Fine
* Book *..* Author (via BookAuthor)
* Book 1..* Copy
* Copy 1..1 Book
* Loan refere Copy
* Reservation refere Book
* AuditLog opcional para qualquer entidade

---

# 5️⃣ Rotas API (Express + JWT)

| Endpoint                   | Método | Função                                            |
| -------------------------- | ------ | ------------------------------------------------- |
| `/auth/login`              | POST   | Gera JWT + session                                |
| `/auth/logout`             | POST   | Invalida session                                  |
| `/books`                   | GET    | Listagem livros (filtros, paginação, cache)       |
| `/books/:id`               | GET    | Detalhe livro                                     |
| `/books`                   | POST   | Criar livro (bibliotecário)                       |
| `/books/:id/upload`        | POST   | Upload PDF (verificação copyright, mime, scan AV) |
| `/copies`                  | POST   | Criar exemplar físico                             |
| `/loans`                   | POST   | Criar empréstimo (com transação)                  |
| `/loans/:id/return`        | PUT    | Registar devolução, calcular multa                |
| `/reservations`            | POST   | Criar reserva                                     |
| `/reservations/:id/cancel` | PUT    | Cancelar reserva                                  |
| `/reports/overdue`         | GET    | Relatórios de empréstimos atrasados               |
| `/users/:id/loans`         | GET    | Histórico de empréstimos                          |
| `/users/:id/fines`         | GET    | Multas pendentes                                  |

---

# 6️⃣ Páginas (React) e funcionalidades

### Home

* Pesquisa rápida, destaques, categorias
* **Filtros:** título, autor, categoria, ano, idioma
* **Paginação:** 20 livros por página, botões de navegação
* **Cache:** guardar resultados de pesquisa em memória ou React Query por 5-10 min

### Catalog

* Lista livros com thumbnails
* Ordenação por título, ano, autor
* Filtros persistentes, pesquisa full-text

### Book Detail

* Metadata: autores, categoria, resumo, ISBN, exemplares disponíveis
* Botão de **reserva** (se disponível)
* Botão de **download PDF** com signed URL válido por X minutos
* Prevenção de acesso sem login ou permissão

### Dashboard User

* Histórico de empréstimos
* Empréstimos ativos com data de devolução prevista
* Renovação de empréstimos (1x) se não houver reservas
* Multas pendentes

### Dashboard Bibliotecário/Admin

* Lista de reservas pendentes
* Aprovar / negar uploads
* Criar novos livros/exemplares
* Ver relatórios (empréstimos atrasados, multas)

---

# 7️⃣ Políticas de Empréstimos

| Perfil    | Limite empréstimos | Dias | Renovação         |
| --------- | ------------------ | ---- | ----------------- |
| Estudante | 5                  | 14   | 1x se sem reserva |
| Docente   | 10                 | 60   | 1x se sem reserva |

* **Multa por dia:** X (configurável)
* **Notificações automáticas:**

  * 48h antes de devolução → aviso
  * Reserva disponível → notificação + email
  * Atraso → notificação + multa criada

---

# 8️⃣ Upload de ficheiros

* **Imagens** → armazenadas na DB (BLOB)
* **PDFs** → upload externo (S3 ou serviço equivalente), gerar **signed URLs temporários**
* **Segurança:**

  * Verificação de mime
  * Scan antivirus (ClamAV)
  * Direitos de autor obrigatórios (só bibliotecário aprova)

---

# 9️⃣ Pesquisa rápida em MariaDB

* **FULLTEXT** index em `titulo` e `resumo`
* Índices simples em `isbn`, `autor`, `categoria`
* Queries paginadas, ex:

```sql
SELECT id, titulo, resumo FROM books
WHERE MATCH(titulo,resumo) AGAINST(? IN NATURAL LANGUAGE MODE)
LIMIT 20 OFFSET 0;
```

---

# 1️⃣0️⃣ Autenticação e segurança

* **JWT** para API → short-lived tokens + refresh tokens
* **Sessions** para frontend web
* Middleware para verificar roles e permissões antes de qualquer rota crítica