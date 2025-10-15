# Sistema de Biblioteca Universitária - Backend

Sistema de gestão de biblioteca universitária online com catálogo de livros, empréstimos, reservas e multas automáticas.

## 🚀 Tecnologias

- Node.js + Express
- MariaDB
- JWT Authentication
- Bcrypt
- Nodemailer

## 📋 Pré-requisitos

- Node.js >= 16
- MariaDB
- npm ou yarn

## ⚙️ Instalação

1. Instalar dependências:
```bash
npm install
```

2. Configurar variáveis de ambiente (`.env` já criado):
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=biblioteca_universitaria

JWT_SECRET=your_jwt_secret_key_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

PORT=3000
```

3. Criar base de dados:
```bash
# A partir da raiz do projeto
mysql -u root < db.sql
```

## 🏃 Executar

### Desenvolvimento
```bash
npm run dev
```

### Produção
```bash
npm start
```

## 📚 API Endpoints

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh token

### Livros
- `GET /api/books` - Listar livros (com filtros)
- `GET /api/books/:id` - Detalhe do livro
- `POST /api/books` - Criar livro (bibliotecário)
- `POST /api/books/:id/upload` - Upload PDF (bibliotecário)

### Empréstimos
- `POST /api/loans` - Criar empréstimo (bibliotecário)
- `PUT /api/loans/:id/return` - Registar devolução (bibliotecário)
- `GET /api/loans/my-loans` - Empréstimos do utilizador

### Reservas
- `POST /api/reservations` - Criar reserva
- `PUT /api/reservations/:id/cancel` - Cancelar reserva
- `GET /api/reservations/my-reservations` - Reservas do utilizador

### Utilizadores
- `GET /api/users/:id/loans` - Histórico de empréstimos
- `GET /api/users/:id/fines` - Multas pendentes

### Relatórios
- `GET /api/reports/overdue` - Empréstimos atrasados (bibliotecário)

## 👥 Roles

- **ADMIN** - Acesso total
- **LIBRARIAN** - Gestão de catálogo, empréstimos, devoluções
- **STUDENT** - Pesquisar, reservar, emprestar (max 5 livros, 14 dias)

## 🔒 Segurança

- Autenticação JWT
- Rate limiting
- Helmet.js
- Validação de inputs
- CORS configurado

## 📧 Notificações

- Lembretes 48h antes da devolução
- Notificação de atraso
- Notificação de reserva disponível

## 🔄 Multas Automáticas

Sistema processa multas automaticamente:
- Verifica empréstimos atrasados diariamente
- Calcula multas (€0.50/dia por defeito)
- Envia notificações por email

## 📁 Estrutura

```
isla-gaia-backend/
├── app.js                 # Aplicação Express
├── server.js             # Servidor HTTP
├── config/
│   └── database.js       # Configuração BD
├── models/               # Modelos de dados
├── routes/               # Rotas API
├── middleware/           # Middlewares
└── services/             # Serviços (multas, etc)
```
