# ISLA GAIA Library System - Technical Manual (Developer Guide)

## Table of Contents

1. [Introduction](#1-introduction)
   - [System Overview](#system-overview)
   - [Key Features](#key-features)
2. [Getting Started](#2-getting-started)
   - [Prerequisites](#prerequisites)
   - [Initial Setup](#initial-setup)
3. [Project Architecture](#3-project-architecture)
   - [Technology Stack](#technology-stack)
   - [Application Layers](#application-layers)
4. [Directory Structure](#4-directory-structure)
   - [Backend Structure](#backend-structure)
   - [Frontend Structure](#frontend-structure)
   - [Key Directory Purposes](#key-directory-purposes)
5. [Testing Guidelines](#5-testing-guidelines)
   - [Backend API Testing](#backend-api-testing)
   - [Frontend Testing](#frontend-testing)
   - [Test User Accounts](#test-user-accounts)
   - [Common Test Scenarios](#common-test-scenarios)
6. [API Documentation](#6-api-documentation)
   - [Authentication](#authentication)
   - [Books](#books)
   - [Loans](#loans)
   - [Error Responses](#error-responses)
7. [Appendices](#7-appendices)
   - [Appendix A: Quick Reference](#appendix-a-quick-reference)
   - [Appendix B: Glossary](#appendix-b-glossary)

---

## 1. Introduction

Welcome to the ISLA GAIA Library System development team. This technical manual serves as your comprehensive guide to understanding the codebase, development standards, and best practices for contributing to the project.

### System Overview

The ISLA GAIA Library System is a full-stack web application consisting of:
- **Backend**: Node.js/Express REST API
- **Frontend**: React with TypeScript and Vite
- **Database**: MySQL
- **Authentication**: JWT-based with role-based access control

### Key Features

- Digital library management
- Multi-language support (Portuguese, English, French)
- Role-based access (Student, Librarian, Admin)
- Book loans and reservations
- PDF reader integration
- Audit logging
- Email notifications

---

## 2. Getting Started

### Prerequisites

- **Node.js**: >= 16.0.0
- **npm**: >= 8.0.0
- **MySQL**: >= 8.0
- **Git**: Latest version

### Initial Setup

#### 1. Clone the Repository
```bash
git clone https://github.com/DFRSfx/library-ISLAGaia.git
cd library-ISLAGaia
```

#### 2. Backend Setup
```bash
cd isla-gaia-backend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# Required variables:
# - DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
# - JWT_SECRET
# - EMAIL_USER, EMAIL_PASS
# - PORT (default: 3000)

# Run database migrations
mysql -u root -p < ../db.sql

# Start development server
npm run dev
```

#### 3. Frontend Setup
```bash
cd isla-gaia-frontend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with backend URL
# VITE_API_URL=http://localhost:3000/api

# Start development server
npm run dev
```

#### 4. Verify Setup

- Backend should be running at `http://localhost:3000`
- Frontend should be running at `http://localhost:5173`
- Access the application in your browser

---

## 3. Project Architecture

### Technology Stack

#### Backend
- **Framework**: Express.js
- **Database**: MySQL with mysql2/promise
- **Authentication**: JWT (jsonwebtoken)
- **Validation**: express-validator
- **Security**: helmet, cors, express-rate-limit
- **File Upload**: multer
- **Email**: nodemailer
- **Caching**: node-cache
- **Translation**: google-translate-api-x

#### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Routing**: React Router DOM v7
- **Icons**: Lucide React
- **Notifications**: react-hot-toast

### Application Layers
```
┌─────────────────────────────────────┐
│          Frontend (React)           │
│  - Components                       │
│  - Pages                            │
│  - Services                         │
│  - Contexts                         │
└──────────────┬──────────────────────┘
               │ HTTP/REST
┌──────────────▼──────────────────────┐
│       Backend API (Express)         │
│  - Routes                           │
│  - Middleware                       │
│  - Controllers (in routes)          │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         Business Logic              │
│  - Models                           │
│  - Services                         │
│  - Utils                            │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│          Database (MySQL)           │
│  - Tables                           │
│  - Stored Procedures                │
│  - Triggers                         │
└─────────────────────────────────────┘
```

---

## 4. Directory Structure

### Backend Structure
```
isla-gaia-backend/
├── config/
│   └── database.js           # Database connection pool configuration
├── middleware/
│   ├── auth.js               # Authentication and authorization
│   ├── languageMiddleware.js # Language detection and translation
│   ├── passwordValidator.js  # Password validation rules
│   └── upload.js             # File upload configuration (Multer)
├── models/
│   ├── Author.js             # Author model
│   ├── Book.js               # Book model
│   ├── Category.js           # Category model
│   ├── CourseRequirement.js  # Course requirement model
│   ├── Favorite.js           # Favorite model
│   ├── Fine.js               # Fine model
│   ├── Loan.js               # Loan model
│   ├── PasswordReset.js      # Password reset token model
│   ├── Reservation.js        # Reservation model
│   └── User.js               # User model
├── routes/
│   ├── admin.js              # Admin-specific routes
│   ├── auth.js               # Authentication routes (login, register)
│   ├── authors.js            # Author CRUD routes
│   ├── books.js              # Book CRUD and search routes
│   ├── categories.js         # Category routes
│   ├── course-requirements.js# Course requirement routes
│   ├── favorites.js          # User favorites routes
│   ├── language.js           # Translation routes
│   ├── loans.js              # Loan management routes
│   ├── password-reset.js     # Password reset routes
│   ├── reports.js            # Reporting routes
│   ├── reservations.js       # Reservation routes
│   ├── secretary.js          # Secretary-specific routes
│   └── users.js              # User management routes
├── services/
│   └── scheduledTasks.js     # Cron jobs and scheduled operations
├── utils/
│   └── emailService.js       # Email sending utilities
├── uploads/
│   ├── capas/                # Book cover images
│   │   └── .gitkeep
│   └── pdfs/                 # Book PDF files
│       └── .gitkeep
├── .env                      # Environment variables (not in git)
├── .env.example              # Environment template
├── app.js                    # Express app configuration
├── server.js                 # Server entry point
└── package.json              # Dependencies and scripts
```

### Frontend Structure
```
isla-gaia-frontend/
├── public/                   # Static assets
│   └── logo.svg
├── src/
│   ├── components/           # Reusable React components
│   │   ├── admin/            # Admin-specific components
│   │   │   ├── AdminPanel.tsx
│   │   │   ├── AuditLogViewer.tsx
│   │   │   ├── ManageAuthors.tsx
│   │   │   ├── ManageBooks.tsx
│   │   │   ├── ManageCategories.tsx
│   │   │   ├── ManageLoans.tsx
│   │   │   └── ManageReservations.tsx
│   │   ├── modals/           # Modal dialogs
│   │   │   ├── AddAuthorModal.tsx
│   │   │   ├── AddBookModal.tsx
│   │   │   ├── AddCategoryModal.tsx
│   │   │   └── EditUserModal.tsx
│   │   ├── BookCard.tsx      # Book display card
│   │   ├── Footer.tsx        # Page footer
│   │   ├── Header.tsx        # Page header with navigation
│   │   ├── LanguageSelector.tsx
│   │   ├── PDFViewer.tsx     # PDF reader component
│   │   └── ProtectedRoute.tsx# Route authentication wrapper
│   ├── contexts/             # React Context providers
│   │   └── AuthContext.tsx   # Authentication state management
│   ├── hooks/                # Custom React hooks
│   │   └── useAuth.tsx       # Authentication hook
│   ├── locales/              # Translation files
│   │   ├── en.json           # English translations
│   │   ├── fr.json           # French translations
│   │   └── pt.json           # Portuguese translations
│   ├── pages/                # Page components (routes)
│   │   ├── admin/
│   │   │   └── AdminPage.tsx # Admin dashboard page
│   │   ├── CatalogoPage.tsx  # Book catalog page
│   │   ├── HomePage.tsx      # Landing page
│   │   ├── HelpPage.tsx      # Help and FAQ page
│   │   ├── LivroPage.tsx     # Book detail page
│   │   ├── LoginPage.tsx     # Login page
│   │   ├── PerfilPage.tsx    # User profile page
│   │   ├── PrivacyPage.tsx   # Privacy policy page
│   │   ├── RegisterPage.tsx  # Registration page
│   │   └── TermsPage.tsx     # Terms of service page
│   ├── services/             # API service layer
│   │   └── api.ts            # API client and methods
│   ├── types/                # TypeScript type definitions
│   │   └── index.ts          # Shared type definitions
│   ├── App.tsx               # Main application component
│   ├── index.css             # Global styles
│   ├── main.tsx              # Application entry point
│   ├── routes.tsx            # Route definitions
│   └── vite-env.d.ts         # Vite type declarations
├── .env                      # Environment variables (not in git)
├── .env.example              # Environment template
├── index.html                # HTML entry point
├── package.json              # Dependencies and scripts
├── postcss.config.js         # PostCSS configuration
├── tailwind.config.js        # TailwindCSS configuration
├── tsconfig.json             # TypeScript configuration
├── tsconfig.app.json         # App-specific TS config
├── tsconfig.node.json        # Node-specific TS config
├── vite.config.ts            # Vite build configuration
└── eslint.config.js          # ESLint configuration
```

### Key Directory Purposes

| Directory | Purpose |
|-----------|---------|
| `config/` | Configuration files (database, services) |
| `middleware/` | Express middleware functions |
| `models/` | Database models and data access layer |
| `routes/` | API route definitions and controllers |
| `services/` | Business logic and external service integrations |
| `utils/` | Helper functions and utilities |
| `components/` | Reusable UI components |
| `pages/` | Page-level components (one per route) |
| `contexts/` | React Context providers for global state |
| `hooks/` | Custom React hooks |
| `types/` | TypeScript type and interface definitions |
| `locales/` | i18n translation files |

---

## 5. Testing Guidelines

### Backend API Testing

Use tools like Postman or curl to test API endpoints:
```bash
# Test login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Test authenticated endpoint
curl http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Frontend Testing

**Testing Checklist:**
1. Test in multiple browsers (Chrome, Firefox, Safari)
2. Test responsive design (mobile, tablet, desktop)
3. Test different user roles (student, librarian, admin)
4. Test all user flows:
   - Registration and login
   - Browsing and searching books
   - Making reservations
   - Admin operations

### Test User Accounts

Create test accounts for each role:
```sql
-- Student account
INSERT INTO users (nome, email, password_hash, role, numero_interno, estado)
VALUES ('Test Student', 'student@test.com', '$2b$10$...', 'STUDENT', 'S12345', 'activo');

-- Librarian account
INSERT INTO users (nome, email, password_hash, role, numero_interno, estado)
VALUES ('Test Librarian', 'librarian@test.com', '$2b$10$...', 'LIBRARIAN', 'L12345', 'activo');

-- Admin account
INSERT INTO users (nome, email, password_hash, role, numero_interno, estado)
VALUES ('Test Admin', 'admin@test.com', '$2b$10$...', 'ADMIN', 'A12345', 'activo');
```

### Common Test Scenarios

**1. Authentication**
- Login with valid credentials
- Login with invalid credentials
- Token expiration handling
- Logout functionality

**2. Book Operations**
- Search books by title, author, category
- View book details
- Add/edit/delete books (admin)
- Upload book PDFs and covers

**3. Loan Management**
- Create loan
- Extend loan
- Return book
- Handle overdue loans

**4. Reservations**
- Make reservation
- Cancel reservation
- Automatic loan creation when available

**5. User Management**
- Register new user
- Edit profile
- Change password
- Admin user management

---

## 6. API Documentation

### Authentication

#### POST /api/auth/register
Register a new user account

**Request:**
```json
{
    "nome": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!",
    "numero_interno": "20240001",
    "role": "STUDENT"
}
```

**Response (201):**
```json
{
    "message": "User registered successfully",
    "userId": 123
}
```

#### POST /api/auth/login
Authenticate user and receive JWT token

**Request:**
```json
{
    "email": "john@example.com",
    "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
        "id": 123,
        "nome": "John Doe",
        "email": "john@example.com",
        "role": "STUDENT"
    }
}
```

### Books

#### GET /api/books
Get list of books with optional filters

**Query Parameters:**
- `titulo` - Filter by title (partial match)
- `autor` - Filter by author name
- `categoria` - Filter by category
- `disponivel` - Filter by availability (true/false)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)

**Response (200):**
```json
{
    "books": [
        {
            "id": 1,
            "titulo": "Clean Code",
            "isbn": "9780132350884",
            "autor": "Robert C. Martin",
            "categoria": "Programação",
            "ano_publicacao": 2008,
            "disponivel": true,
            "capa_url": "/uploads/capas/clean-code.jpg"
        }
    ],
    "total": 150,
    "page": 1,
    "totalPages": 8
}
```

#### GET /api/books/:id
Get detailed information about a specific book

**Response (200):**
```json
{
    "id": 1,
    "titulo": "Clean Code",
    "isbn": "9780132350884",
    "autor": {
        "id": 5,
        "nome": "Robert C. Martin"
    },
    "categoria": "Programação",
    "ano_publicacao": 2008,
    "disponivel": true,
    "capa_url": "/uploads/capas/clean-code.jpg",
    "pdf_url": "/uploads/pdfs/clean-code.pdf",
    "descricao": "A handbook of agile software craftsmanship"
}
```

#### POST /api/books
Create a new book entry *(Admin/Librarian only)*

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data:**
- `titulo` - Book title
- `isbn` - ISBN number
- `autor_id` - Author ID
- `categoria` - Category name
- `ano_publicacao` - Publication year
- `descricao` - Description
- `capa` - Cover image file
- `pdf` - PDF file

**Response (201):**
```json
{
    "message": "Book created successfully",
    "bookId": 456
}
```

### Loans

#### GET /api/loans/my-loans
Get current user's active loans *(Authenticated)*

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
    "loans": [
        {
            "id": 789,
            "book": {
                "id": 1,
                "titulo": "Clean Code",
                "autor": "Robert C. Martin"
            },
            "data_emprestimo": "2024-11-01",
            "data_devolucao_prevista": "2024-11-15",
            "estado": "active",
            "diasRestantes": 5
        }
    ]
}
```

#### POST /api/loans
Create a new loan *(Librarian/Admin only)*

**Request:**
```json
{
    "book_id": 1,
    "user_id": 123,
    "data_devolucao_prevista": "2024-12-01"
}
```

**Response (201):**
```json
{
    "message": "Loan created successfully",
    "loanId": 789
}
```

### Error Responses

All endpoints may return these standard error responses:

**400 Bad Request:**
```json
{
    "error": "Invalid input data",
    "details": ["Email is required", "Password must be at least 8 characters"]
}
```

**401 Unauthorized:**
```json
{
    "error": "Authentication required"
}
```

**403 Forbidden:**
```json
{
    "error": "Insufficient permissions"
}
```

**404 Not Found:**
```json
{
    "error": "Resource not found"
}
```

**500 Internal Server Error:**
```json
{
    "error": "Internal server error"
}
```

---

## 7. Appendices

### Appendix A: Quick Reference

#### Essential Commands
```bash
# Backend
cd isla-gaia-backend
npm install              # Install dependencies
npm run dev             # Start dev server
npm start               # Start production server

# Frontend
cd isla-gaia-frontend
npm install             # Install dependencies
npm run dev             # Start dev server
npm run build           # Build for production
npm run preview         # Preview production build

# Database
mysql -u root -p        # Connect to MySQL
SHOW DATABASES;         # List databases
USE biblioteca_universitaria;  # Select database
SHOW TABLES;            # List tables
DESCRIBE users;         # Show table structure
```

#### File Locations

| What | Location |
|------|----------|
| Backend code | `isla-gaia-backend/` |
| Frontend code | `isla-gaia-frontend/src/` |
| Database config | `isla-gaia-backend/config/database.js` |
| API routes | `isla-gaia-backend/routes/` |
| Models | `isla-gaia-backend/models/` |
| React components | `isla-gaia-frontend/src/components/` |
| Pages | `isla-gaia-frontend/src/pages/` |
| Translations | `isla-gaia-frontend/src/locales/` |
| Environment vars | `.env` (root of each project) |

#### Key Environment Variables
```bash
# Backend
DB_HOST=localhost
DB_NAME=biblioteca_universitaria
JWT_SECRET=your-secret-key
PORT=3000

# Frontend
VITE_API_URL=http://localhost:3000/api
```

### Appendix B: Glossary

| Term | Definition |
|------|------------|
| API | Application Programming Interface - way for frontend to communicate with backend |
| JWT | JSON Web Token - used for authentication |
| CRUD | Create, Read, Update, Delete - basic database operations |
| REST | Representational State Transfer - architectural style for APIs |
| ORM | Object-Relational Mapping - database abstraction layer |
| Middleware | Function that runs between request and response |
| Hook | React function that lets you use state and lifecycle features |
| Component | Reusable piece of UI in React |
| Route | URL path that maps to a page or API endpoint |
| Model | Class that represents and manages database table |
| Pool | Collection of reusable database connections |
| Transaction | Group of database operations that succeed or fail together |
| Parameterized Query | SQL query with placeholders to prevent injection |

---

## Conclusion

This technical manual provides the foundation for contributing to the ISLA GAIA Library System. As you become more familiar with the codebase, remember to:

- Follow established patterns and conventions
- Ask questions when uncertain
- Contribute to improving this documentation

Welcome to the team! Happy coding! 🚀

---

**Document Version:** 1.0  
**Last Updated:** November 25, 2024  
**Maintained By:** Dário Soares