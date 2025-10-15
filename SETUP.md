# 🚀 Guia de Instalação - Sistema de Biblioteca Universitária

## 📋 Pré-requisitos

- Node.js >= 16
- MariaDB
- npm

## 🔧 Configuração do Backend

### 1. Navegar para a pasta do backend
```bash
cd isla-gaia-backend
```

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar base de dados (já executado)
O ficheiro `.env` já está criado com:
- MariaDB: localhost:3306
- User: root
- Password: (vazio)
- Database: biblioteca_universitaria

### 4. Criar base de dados e inserir dados de teste

Execute o script SQL na raiz do projeto:
```bash
# A partir da raiz do projeto (interfacesusabilidade/)
mysql -u root < db.sql
```

Este script irá:
- Criar a base de dados `biblioteca_universitaria`
- Criar todas as tabelas
- Inserir dados de teste (utilizadores, livros, etc)

### 5. Iniciar o servidor backend
```bash
npm run dev
```

O servidor irá correr em: `http://localhost:3000`

### 6. Testar o login (opcional)
```bash
node test-login.js
```

---

## 🎨 Configuração do Frontend

### 1. Navegar para a pasta do frontend
```bash
cd ../isla-gaia-frontend
```

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar variáveis de ambiente
O ficheiro `.env` já foi criado com:
```
# Leave empty to use Vite proxy
VITE_API_URL=
```

O frontend usa um proxy do Vite para rotear requests `/api` para `http://localhost:3000/api` automaticamente.

### 4. Iniciar o servidor frontend
```bash
npm run dev
```

O frontend irá correr em: `http://localhost:5173`

---

## 👥 Contas de Teste

Após executar `npm run setup` no backend, terá as seguintes contas disponíveis:

| Tipo | Email | Password | Permissões |
|------|-------|----------|------------|
| **Admin** | admin@biblioteca.pt | password123 | Acesso total |
| **Bibliotecário** | bibliotecario@biblioteca.pt | password123 | Gestão de livros e empréstimos |
| **Estudante** | joao@estudante.pt | password123 | Pesquisa e empréstimos (max 5) |
| **Estudante** | maria@estudante.pt | password123 | Pesquisa e empréstimos (max 5) |

---

## 🔍 Resolução de Problemas

### NetworkError ao fazer login

**Problema:** Frontend não consegue conectar ao backend

**Soluções:**

1. **Verificar se o backend está a correr:**
   ```bash
   cd isla-gaia-backend
   npm run dev
   ```

2. **Verificar a porta correta:**
   - Backend: `http://localhost:3000`
   - Frontend: `.env` deve ter `VITE_API_URL=http://localhost:3000/api`

3. **Reiniciar o frontend após alterar `.env`:**
   ```bash
   # Parar o servidor (Ctrl+C)
   npm run dev
   ```

4. **Testar o backend diretamente:**
   Abra `http://localhost:3000/api/books` no navegador para verificar se a API está a funcionar.

### Base de dados não existe

**Solução:**
Execute o script SQL na raiz do projeto:
```bash
mysql -u root < db.sql
```

### CORS Error

O CORS já está configurado para aceitar:
- http://localhost:5173
- http://localhost:3000
- http://127.0.0.1:5173
- http://127.0.0.1:3000

---

## 📚 Estrutura do Projeto

```
interfacesusabilidade/
├── isla-gaia-backend/          # API Backend (Node.js + Express)
│   ├── config/                 # Configuração da BD
│   ├── models/                 # Modelos de dados
│   ├── routes/                 # Rotas da API
│   ├── middleware/             # Middlewares (auth, upload)
│   └── services/               # Serviços (multas, notificações)
│
└── isla-gaia-frontend/         # Frontend (React + Vite)
    ├── src/
    │   ├── components/         # Componentes React
    │   └── assets/             # Assets estáticos
    └── public/                 # Ficheiros públicos
```

---

## 🎯 Próximos Passos

1. ✅ Backend configurado e a correr
2. ✅ Frontend configurado e a correr
3. ✅ Base de dados com dados de teste
4. 🔄 Fazer login com uma das contas de teste
5. 🔄 Explorar funcionalidades (pesquisa, empréstimos, reservas)

---

## 📞 Suporte

Se continuar a ter problemas:

1. Verificar console do navegador (F12)
2. Verificar logs do backend
3. Confirmar que MariaDB está a correr
4. Verificar que as portas 3000 e 5173 estão livres
