# ISLA GAIA Library System - Technical Manual (Developer Guide)

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Project Architecture](#project-architecture)
4. [Coding Standards](#coding-standards)
5. [Naming Conventions](#naming-conventions)
6. [Directory Structure](#directory-structure)
7. [Database Patterns](#database-patterns)
8. [Common Frameworks and Libraries](#common-frameworks-and-libraries)
9. [Development Workflow](#development-workflow)
10. [Testing Guidelines](#testing-guidelines)
11. [API Documentation](#api-documentation)
12. [Troubleshooting](#troubleshooting)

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

## 4. Coding Standards

### General Principles

1. **Write Clean Code**: Code should be self-documenting with meaningful names
2. **DRY Principle**: Don't Repeat Yourself - extract reusable logic
3. **SOLID Principles**: Follow object-oriented design principles
4. **Error Handling**: Always handle errors gracefully
5. **Security First**: Validate all inputs, sanitize outputs

### JavaScript/TypeScript Style

#### Indentation and Formatting

- **Indentation**: 4 spaces (backend), 2 spaces (frontend)
- **Line Length**: Maximum 100 characters
- **Semicolons**: Required in backend, optional in frontend TypeScript
- **Quotes**: Single quotes preferred, double quotes for JSON

#### Code Structure

```javascript
// Bad
const func=async(param1,param2)=>{const result=await doSomething(param1);return result;}

// Good
const processUserData = async (userId, options) => {
    const userData = await fetchUserData(userId);
    const processed = transformData(userData, options);
    return processed;
};
```

#### Variable Declaration

- Use `const` by default
- Use `let` only when reassignment is needed
- Never use `var`

```javascript
// Bad
var count = 0;
let name = 'John';

// Good
const userName = 'John';
let activeCount = 0;
```

#### Function Declarations

Backend (Express/Node.js):
```javascript
// Named functions for route handlers
const getUserById = async (req, res) => {
    try {
        const userId = req.params.id;
        const user = await User.findById(userId);
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(user);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
```

Frontend (React/TypeScript):
```typescript
// Arrow functions for React components
const BookCard: React.FC<BookCardProps> = ({ book, onSelect }) => {
    const [isLoading, setIsLoading] = useState(false);
    
    const handleClick = useCallback(() => {
        setIsLoading(true);
        onSelect(book.id);
    }, [book.id, onSelect]);
    
    return (
        <div className="book-card" onClick={handleClick}>
            {/* Component JSX */}
        </div>
    );
};
```

### Documentation Standards

#### JSDoc Comments

All functions must include JSDoc comments:

```javascript
/**
 * Authenticates a user and generates JWT token
 * @param {string} email - User's email address
 * @param {string} password - User's plain text password
 * @returns {Promise<Object>} Authentication result with token and user data
 * @throws {Error} If authentication fails
 * @example
 * const result = await authenticateUser('user@example.com', 'password123');
 */
const authenticateUser = async (email, password) => {
    // Implementation
};
```

#### TypeScript Type Documentation

```typescript
/**
 * Represents a book in the library system
 */
interface Book {
    /** Unique book identifier */
    id: number;
    /** Book title */
    titulo: string;
    /** ISBN-13 number */
    isbn: string;
    /** Publication year */
    anoPublicacao: number;
    /** Book availability status */
    disponivel: boolean;
}
```

---

## 5. Naming Conventions

### General Rules

All names must be descriptive and follow consistent patterns throughout the codebase.

### Variables and Functions

**Rule**: Use `camelCase` for all variables and functions

```javascript
// Backend
const userEmail = 'user@example.com';
const isAuthenticated = true;
const maxRetryAttempts = 3;

const getUserProfile = async (userId) => { /* ... */ };
const validateEmailFormat = (email) => { /* ... */ };
const sendPasswordResetEmail = async (userEmail) => { /* ... */ };

// Frontend
const [isLoading, setIsLoading] = useState(false);
const [bookList, setBookList] = useState([]);

const fetchBookDetails = async (bookId) => { /* ... */ };
const handleFormSubmit = (event) => { /* ... */ };
```

### Classes and Models

**Rule**: Use `PascalCase` for class names

```javascript
// Models
class User { /* ... */ }
class Book { /* ... */ }
class Loan { /* ... */ }
class PasswordReset { /* ... */ }

// React Components
const BookCard = () => { /* ... */ };
const LoginForm = () => { /* ... */ };
const AdminPanel = () => { /* ... */ };
```

### Constants

**Rule**: Use `UPPER_SNAKE_CASE` for constants

```javascript
const MAX_LOGIN_ATTEMPTS = 5;
const TOKEN_EXPIRY_HOURS = 24;
const API_BASE_URL = 'http://localhost:3000/api';
const DEFAULT_PAGE_SIZE = 20;
```

### Database Fields

**Rule**: Use `snake_case` for database column names

```sql
CREATE TABLE users (
    id INT PRIMARY KEY,
    nome VARCHAR(255),
    email VARCHAR(255),
    password_hash VARCHAR(255),
    numero_interno VARCHAR(50),
    profile_img TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
```

### File Names

**Backend (Node.js)**: `kebab-case.js`
```
password-reset.js
course-requirements.js
language.js
```

**Frontend (React)**: `PascalCase.tsx` for components, `camelCase.ts` for utilities
```
BookCard.tsx
LoginPage.tsx
AdminPanel.tsx
api.ts
utils.ts
```

### API Endpoints

**Rule**: Use `kebab-case` and plural nouns for collections

```javascript
// Good
GET    /api/books
POST   /api/books
GET    /api/books/:id
PUT    /api/books/:id
DELETE /api/books/:id

GET    /api/course-requirements
POST   /api/password-reset
GET    /api/audit-logs

// Bad
GET    /api/getBooks
POST   /api/book_create
GET    /api/Books/:id
```

### Environment Variables

**Rule**: Use `UPPER_SNAKE_CASE` with prefixes

```bash
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=secret
DB_NAME=biblioteca_universitaria

# Authentication
JWT_SECRET=your-secret-key
JWT_EXPIRY=24h

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=library@islagaia.pt
EMAIL_PASS=password

# Application
PORT=3000
NODE_ENV=development

# Frontend (Vite)
VITE_API_URL=http://localhost:3000/api
```

---

## 6. Directory Structure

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

## 7. Database Patterns

### Connection Management

**Pattern**: Use connection pool for all database operations

```javascript
// CORRECT - Using pool from config
const pool = require('../config/database');

const getUser = async (userId) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE id = ?',
        [userId]
    );
    return rows[0];
};
```

**Never** create individual connections:

```javascript
// WRONG - Don't do this
const mysql = require('mysql2/promise');
const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    // ...
});
```

### Query Patterns

#### 1. Parameterized Queries (Required)

Always use parameterized queries to prevent SQL injection:

```javascript
// CORRECT - Parameterized query
const [users] = await pool.execute(
    'SELECT * FROM users WHERE email = ? AND role = ?',
    [email, role]
);

// WRONG - String concatenation (SQL injection risk!)
const [users] = await pool.execute(
    `SELECT * FROM users WHERE email = '${email}'`
);
```

#### 2. Transaction Pattern

For operations requiring multiple queries:

```javascript
const createLoan = async (bookId, userId, dueDate) => {
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        // Create loan record
        const [loanResult] = await connection.execute(
            'INSERT INTO loans (book_id, user_id, due_date) VALUES (?, ?, ?)',
            [bookId, userId, dueDate]
        );
        
        // Update book availability
        await connection.execute(
            'UPDATE books SET disponivel = 0 WHERE id = ?',
            [bookId]
        );
        
        await connection.commit();
        return loanResult.insertId;
        
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};
```

#### 3. Model Pattern

All database access should go through model classes:

```javascript
// models/Book.js
class Book {
    /**
     * Find book by ID
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM books WHERE id = ?',
            [id]
        );
        return rows[0];
    }
    
    /**
     * Search books with filters
     */
    static async search(filters = {}) {
        let query = 'SELECT * FROM books WHERE 1=1';
        const params = [];
        
        if (filters.titulo) {
            query += ' AND titulo LIKE ?';
            params.push(`%${filters.titulo}%`);
        }
        
        if (filters.categoria) {
            query += ' AND categoria = ?';
            params.push(filters.categoria);
        }
        
        const [rows] = await pool.execute(query, params);
        return rows;
    }
    
    /**
     * Create new book
     */
    static async create(bookData) {
        const [result] = await pool.execute(
            `INSERT INTO books (titulo, isbn, autor_id, categoria, 
             ano_publicacao, disponivel) VALUES (?, ?, ?, ?, ?, ?)`,
            [
                bookData.titulo,
                bookData.isbn,
                bookData.autorId,
                bookData.categoria,
                bookData.anoPublicacao,
                bookData.disponivel
            ]
        );
        return result.insertId;
    }
    
    /**
     * Update existing book
     */
    static async update(id, bookData) {
        const [result] = await pool.execute(
            `UPDATE books SET titulo = ?, isbn = ?, categoria = ?,
             ano_publicacao = ? WHERE id = ?`,
            [
                bookData.titulo,
                bookData.isbn,
                bookData.categoria,
                bookData.anoPublicacao,
                id
            ]
        );
        return result.affectedRows > 0;
    }
    
    /**
     * Delete book
     */
    static async delete(id) {
        const [result] = await pool.execute(
            'DELETE FROM books WHERE id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = Book;
```

### Database Field Mapping

Database uses `snake_case`, JavaScript uses `camelCase`:

```javascript
// Convert database row to JavaScript object
const mapUserFromDb = (row) => ({
    id: row.id,
    nome: row.nome,
    email: row.email,
    passwordHash: row.password_hash,
    numeroInterno: row.numero_interno,
    profileImg: row.profile_img,
    createdAt: row.created_at,
    updatedAt: row.updated_at
});

// Convert JavaScript object to database fields
const mapUserToDb = (user) => ({
    nome: user.nome,
    email: user.email,
    password_hash: user.passwordHash,
    numero_interno: user.numeroInterno,
    profile_img: user.profileImg
});
```

---

## 8. Common Frameworks and Libraries

### Backend Dependencies

#### Core Framework

**Express.js** - Web application framework
```javascript
const express = require('express');
const app = express();

// Basic route
app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy' });
});
```

#### Database

**mysql2/promise** - MySQL client with Promise support
```javascript
const pool = require('./config/database');

// Execute query
const [rows] = await pool.execute('SELECT * FROM users');
```

#### Authentication

**jsonwebtoken** - JWT token generation and verification
```javascript
const jwt = require('jsonwebtoken');

// Generate token
const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
);

// Verify token
const decoded = jwt.verify(token, process.env.JWT_SECRET);
```

**bcrypt** - Password hashing
```javascript
const bcrypt = require('bcrypt');

// Hash password
const hashedPassword = await bcrypt.hash(plainPassword, 10);

// Verify password
const isValid = await bcrypt.compare(plainPassword, hashedPassword);
```

#### Validation

**express-validator** - Request validation
```javascript
const { body, validationResult } = require('express-validator');

// Validation middleware
const validateLogin = [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 })
];

// Check results
const errors = validationResult(req);
if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
}
```

#### Security

**helmet** - Security headers
```javascript
const helmet = require('helmet');
app.use(helmet());
```

**cors** - Cross-Origin Resource Sharing
```javascript
const cors = require('cors');

app.use(cors({
    origin: ['https://biblioteca-islagaia.pt', 'http://localhost:5173'],
    credentials: true
}));
```

**express-rate-limit** - Rate limiting
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

#### File Upload

**multer** - File upload handling
```javascript
const multer = require('multer');

const storage = multer.diskStorage({
    destination: './uploads/pdfs',
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({ storage });
```

#### Email

**nodemailer** - Email sending
```javascript
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

await transporter.sendMail({
    from: 'library@islagaia.pt',
    to: user.email,
    subject: 'Password Reset',
    html: emailTemplate
});
```

#### Caching

**node-cache** - In-memory caching
```javascript
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes

// Set cache
cache.set('key', value);

// Get cache
const value = cache.get('key');
```

### Frontend Dependencies

#### Core Framework

**React 18** - UI library
```typescript
import React, { useState, useEffect } from 'react';

const MyComponent: React.FC = () => {
    const [data, setData] = useState([]);
    
    useEffect(() => {
        fetchData();
    }, []);
    
    return <div>{/* JSX */}</div>;
};
```

#### Routing

**React Router DOM v7** - Client-side routing
```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

<BrowserRouter>
    <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/catalogo" element={<CatalogoPage />} />
        <Route path="/livro/:id" element={<LivroPage />} />
    </Routes>
</BrowserRouter>
```

#### Styling

**TailwindCSS** - Utility-first CSS framework
```typescript
<div className="flex items-center justify-between p-4 bg-white shadow-md rounded-lg">
    <h2 className="text-xl font-bold text-gray-800">Title</h2>
    <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
        Click me
    </button>
</div>
```

#### UI Components

**Lucide React** - Icon library
```typescript
import { Book, User, Search, LogOut } from 'lucide-react';

<Book className="w-6 h-6 text-blue-600" />
<User size={24} color="#333" />
```

**react-hot-toast** - Toast notifications
```typescript
import toast from 'react-hot-toast';

toast.success('Book added successfully!');
toast.error('Failed to load data');
toast.loading('Processing...');
```

#### Build Tool

**Vite** - Fast build tool and dev server
```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': 'http://localhost:3000'
        }
    }
});
```

---

## 9. Development Workflow

### Git Workflow

#### Branch Strategy

```
main (production)
  ↑
develop (staging)
  ↑
feature/feature-name (development)
```

#### Creating a Feature Branch

```bash
# Update develop
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/add-book-recommendations

# Work on feature
# ... make changes ...

# Commit changes
git add .
git commit -m "feat(books): add recommendation engine"

# Push to remote
git push origin feature/add-book-recommendations

# Create pull request to develop
```

#### Commit Message Format

Follow conventional commits:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

Examples:
```bash
git commit -m "feat(auth): add password reset functionality"
git commit -m "fix(api): resolve null pointer in user service"
git commit -m "docs(readme): update installation instructions"
git commit -m "refactor(database): optimize query performance"
```

### Development Process

#### 1. Start Development Environment

```bash
# Terminal 1 - Backend
cd isla-gaia-backend
npm run dev

# Terminal 2 - Frontend
cd isla-gaia-frontend
npm run dev
```

#### 2. Make Changes

- Edit code in your IDE
- Follow coding standards
- Add JSDoc comments
- Write clean, readable code

#### 3. Test Changes

- Test in browser during development
- Check console for errors
- Verify API responses
- Test different user roles

#### 4. Commit Changes

```bash
git status
git add <files>
git commit -m "type(scope): description"
```

#### 5. Push and Create PR

```bash
git push origin feature/your-feature-name
```

Create Pull Request on GitHub:
- Target: `develop` branch
- Title: Descriptive feature name
- Description: What changed and why
- Request review from team member

### Code Review Checklist

Reviewers should check:

- [ ] Code follows naming conventions
- [ ] Functions have JSDoc comments
- [ ] No security vulnerabilities
- [ ] Error handling is present
- [ ] Database queries are parameterized
- [ ] No sensitive data in commits
- [ ] Code is DRY (no duplication)
- [ ] TypeScript types are properly defined
- [ ] UI is responsive and accessible
- [ ] Translation keys are used (no hardcoded text)

---

## 10. Testing Guidelines

### Manual Testing

#### Backend API Testing

Use tools like Postman or curl:

```bash
# Test login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Test authenticated endpoint
curl http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Frontend Testing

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

1. **Authentication**
   - Login with valid credentials
   - Login with invalid credentials
   - Token expiration handling
   - Logout functionality

2. **Book Operations**
   - Search books by title, author, category
   - View book details
   - Add/edit/delete books (admin)
   - Upload book PDFs and covers

3. **Loan Management**
   - Create loan
   - Extend loan
   - Return book
   - Handle overdue loans

4. **Reservations**
   - Make reservation
   - Cancel reservation
   - Automatic loan creation when available

5. **User Management**
   - Register new user
   - Edit profile
   - Change password
   - Admin user management

---

## 11. API Documentation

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

#### POST /api/books (Admin/Librarian only)
Create a new book entry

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

#### GET /api/loans/my-loans (Authenticated)
Get current user's active loans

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

#### POST /api/loans (Librarian/Admin only)
Create a new loan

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

All endpoints may return these error responses:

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

## 12. Troubleshooting

### Common Issues and Solutions

#### Backend Issues

**Issue: Database connection fails**
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

Solution:
1. Verify MySQL is running: `sudo systemctl status mysql`
2. Check database credentials in `.env`
3. Verify database exists: `mysql -u root -p -e "SHOW DATABASES;"`
4. Create database if missing: `mysql -u root -p < db.sql`

**Issue: JWT token invalid**
```
Error: jwt malformed
```

Solution:
1. Ensure `JWT_SECRET` is set in `.env`
2. Clear browser cookies/localStorage
3. Generate new token by logging in again

**Issue: File upload fails**
```
Error: ENOENT: no such file or directory
```

Solution:
1. Create upload directories:
```bash
mkdir -p isla-gaia-backend/uploads/pdfs
mkdir -p isla-gaia-backend/uploads/capas
```
2. Check file permissions: `chmod 755 uploads/`

**Issue: Port already in use**
```
Error: listen EADDRINUSE: address already in use :::3000
```

Solution:
```bash
# Find process using port
lsof -i :3000  # or: netstat -ano | findstr :3000

# Kill process
kill -9 <PID>  # or: taskkill /PID <PID> /F
```

#### Frontend Issues

**Issue: API calls fail with CORS error**
```
Access to fetch at 'http://localhost:3000/api' has been blocked by CORS policy
```

Solution:
1. Verify backend CORS configuration includes frontend URL
2. Check `vite.config.ts` proxy configuration
3. Ensure credentials: 'include' in fetch requests

**Issue: Environment variables not loaded**
```
Error: VITE_API_URL is undefined
```

Solution:
1. Ensure `.env` file exists in `isla-gaia-frontend/`
2. Variables must start with `VITE_` prefix
3. Restart dev server after changing `.env`

**Issue: Module not found**
```
Error: Cannot find module 'react-router-dom'
```

Solution:
```bash
cd isla-gaia-frontend
rm -rf node_modules package-lock.json
npm install
```

**Issue: Build fails**
```
Error: TypeScript compilation errors
```

Solution:
1. Check for type errors: `npm run lint`
2. Fix type definitions in `src/types/`
3. Ensure all imports are correct

### Debugging Tips

#### Backend Debugging

1. **Add console logs:**
```javascript
console.log('Request body:', req.body);
console.log('User data:', user);
```

2. **Use nodemon for auto-reload:**
```bash
npm run dev  # Uses nodemon
```

3. **Check logs for errors:**
```bash
# Backend logs
tail -f logs/app.log
```

4. **Test API with curl:**
```bash
curl -X GET http://localhost:3000/api/books -v
```

#### Frontend Debugging

1. **Use React DevTools:**
   - Install React DevTools browser extension
   - Inspect component props and state

2. **Check browser console:**
   - Open DevTools (F12)
   - Look for errors in Console tab
   - Check Network tab for API calls

3. **Add debugging statements:**
```typescript
console.log('Props:', props);
console.log('State:', state);
console.log('API response:', data);
```

4. **Use React Error Boundaries:**
```typescript
class ErrorBoundary extends React.Component {
    componentDidCatch(error, errorInfo) {
        console.error('Error caught:', error, errorInfo);
    }
}
```

### Getting Help

1. **Check documentation:**
   - This technical manual
   - docs/ARTIFACT_MANAGEMENT.md
   - README files

2. **Review code comments:**
   - JSDoc comments in functions
   - Inline comments for complex logic

3. **Ask team members:**
   - Create issue on GitHub
   - Ask in team chat
   - Request code review

4. **External resources:**
   - Express.js docs: https://expressjs.com
   - React docs: https://react.dev
   - MySQL docs: https://dev.mysql.com/doc/
   - MDN Web Docs: https://developer.mozilla.org

---

## Appendix A: Quick Reference

### Essential Commands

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

# Git
git status              # Check status
git add .               # Stage changes
git commit -m "msg"     # Commit changes
git push                # Push to remote
git pull                # Pull from remote
git checkout -b branch  # Create new branch

# Database
mysql -u root -p        # Connect to MySQL
SHOW DATABASES;         # List databases
USE biblioteca_universitaria;  # Select database
SHOW TABLES;            # List tables
DESCRIBE users;         # Show table structure
```

### File Locations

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

### Key Environment Variables

```bash
# Backend
DB_HOST=localhost
DB_NAME=biblioteca_universitaria
JWT_SECRET=your-secret-key
PORT=3000

# Frontend
VITE_API_URL=http://localhost:3000/api
```

---

## Appendix B: Glossary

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
- Write clean, documented code
- Ask questions when uncertain
- Contribute to improving this documentation
- Help onboard new team members

Welcome to the team! Happy coding! 🚀

---

**Document Version:** 1.0  
**Last Updated:** November 25, 2024  
**Maintained By:** Dário Soares
