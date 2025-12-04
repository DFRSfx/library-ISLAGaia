# ISLA GAIA - Casos de Teste Detalhados
## Sprint B - Especificação Completa de Testes

---

## 📋 Índice

1. [Autenticação e Autorização](#autenticação-e-autorização)
2. [Gestão de Livros](#gestão-de-livros)
3. [Gestão de Empréstimos](#gestão-de-empréstimos)
4. [Gestão de Reservas](#gestão-de-reservas)
5. [Gestão de Utilizadores](#gestão-de-utilizadores)
6. [Segurança](#segurança)
7. [Performance](#performance)

---

## 1. Autenticação e Autorização

### AUTH-001: Login com Credenciais Válidas

**Objetivo:** Verificar que um utilizador pode fazer login com credenciais válidas.

**Pré-condições:**
- Base de dados contém utilizador ativo
- Email: `test@example.com`
- Password: `Password123!`

**Passos:**
1. Navegar para a página de login
2. Inserir email: `test@example.com`
3. Inserir password: `Password123!`
4. Clicar em "Login"

**Resultado Esperado:**
- Login bem-sucedido
- Token JWT gerado
- Refresh token criado
- Redirecionamento para dashboard
- Mensagem de sucesso exibida
- Status code: 200

**Dados de Teste:**
```json
{
  "email": "test@example.com",
  "password": "Password123!"
}
```

**Resposta Esperada:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "nome": "Test User",
    "email": "test@example.com",
    "role": "student"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### AUTH-002: Login com Credenciais Inválidas

**Objetivo:** Verificar que o sistema rejeita credenciais inválidas.

**Pré-condições:**
- Sistema operacional

**Passos:**
1. Navegar para a página de login
2. Inserir email válido: `test@example.com`
3. Inserir password incorreta: `WrongPassword`
4. Clicar em "Login"

**Resultado Esperado:**
- Login rejeitado
- Mensagem de erro: "Credenciais inválidas"
- Utilizador permanece na página de login
- Status code: 401
- Password hash não exposto

**Variações de Teste:**
- Email inexistente
- Password vazia
- Email vazio
- Ambos vazios
- Email com formato inválido

---

### AUTH-003: Login com Conta Suspensa

**Objetivo:** Verificar que contas suspensas não podem fazer login.

**Pré-condições:**
- Utilizador com estado "suspended" na base de dados

**Passos:**
1. Tentar fazer login com conta suspensa
2. Inserir credenciais corretas

**Resultado Esperado:**
- Login bloqueado
- Mensagem: "Conta suspensa. Contacte o administrador."
- Status code: 403
- Não é gerado token

---

### AUTH-004: Geração e Validação de Tokens JWT

**Objetivo:** Verificar que tokens JWT são gerados e validados corretamente.

**Testes:**

**4.1. Geração de Token:**
```javascript
const payload = { userId: 1, role: 'student' };
const token = jwt.sign(payload, SECRET_KEY, { expiresIn: '1h' });
```

**Verificações:**
- Token tem 3 partes separadas por `.`
- Payload contém userId e role
- Token tem data de expiração
- Assinatura é válida

**4.2. Validação de Token Válido:**
```javascript
const decoded = jwt.verify(token, SECRET_KEY);
```

**Verificações:**
- Token é decodificado com sucesso
- userId correto
- role correto
- Não expirado

**4.3. Rejeição de Token Inválido:**

Testes:
- Token com assinatura incorreta → Erro de verificação
- Token expirado → "jwt expired"
- Token malformado → Erro de parsing
- Token vazio → Erro

---

## 2. Gestão de Livros

### BOOKS-001: Listar Todos os Livros

**Objetivo:** Verificar que todos os livros são listados corretamente.

**Endpoint:** `GET /api/books`

**Parâmetros de Query:**
```
?page=1&limit=10
```

**Resultado Esperado:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "codigo": "BK001",
      "titulo": "JavaScript: The Good Parts",
      "tipo": "book",
      "ano": 2008,
      "disponibilidade_status": "available"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 150,
    "pages": 15
  }
}
```

**Verificações:**
- Status code: 200
- Array de livros retornado
- Paginação funcional
- Dados completos de cada livro

---

### BOOKS-002: Pesquisar Livros por Título

**Objetivo:** Verificar funcionalidade de pesquisa.

**Endpoint:** `GET /api/books?search=JavaScript`

**Casos de Teste:**

**2.1. Pesquisa com Resultados:**
- Query: `search=JavaScript`
- Resultado: Livros com "JavaScript" no título
- Mínimo 1 resultado

**2.2. Pesquisa Sem Resultados:**
- Query: `search=XYZ123NonExistent`
- Resultado: Array vazio
- Mensagem: "Nenhum livro encontrado"

**2.3. Pesquisa Case-Insensitive:**
- Query: `search=javascript` (lowercase)
- Resultado: Mesmos resultados que "JavaScript"

**2.4. Pesquisa Parcial:**
- Query: `search=Java`
- Resultado: Livros com "Java" ou "JavaScript"

---

### BOOKS-003: Filtrar por Tipo

**Objetivo:** Verificar filtros por tipo de recurso.

**Endpoint:** `GET /api/books?type=article`

**Tipos Válidos:**
- `book` - Livro físico
- `article` - Artigo científico
- `thesis` - Tese/dissertação
- `ebook` - Livro digital

**Resultado Esperado:**
- Apenas livros do tipo especificado
- Filtro funciona com outros filtros combinados

---

### BOOKS-006: Filtrar por Disponibilidade

**Objetivo:** Filtrar livros por status de disponibilidade.

**Status Válidos:**
- `available` - Disponível
- `borrowed` - Emprestado
- `reserved` - Reservado
- `digital_only` - Apenas digital

**Casos de Teste:**

**6.1. Disponíveis:**
```
GET /api/books?availability=available
```
- Retorna apenas livros disponíveis
- Stock > 0 ou tipo digital

**6.2. Emprestados:**
```
GET /api/books?availability=borrowed
```
- Retorna livros sem cópias disponíveis

---

### BOOKS-008: Paginação Funcional

**Objetivo:** Verificar paginação de resultados.

**Testes:**

**8.1. Primeira Página:**
```
GET /api/books?page=1&limit=10
```
- Retorna 10 resultados
- Offset = 0

**8.2. Segunda Página:**
```
GET /api/books?page=2&limit=10
```
- Retorna resultados 11-20
- Offset = 10

**8.3. Limite Customizado:**
```
GET /api/books?page=1&limit=50
```
- Retorna até 50 resultados

**8.4. Página Inexistente:**
```
GET /api/books?page=999&limit=10
```
- Retorna array vazio
- Sem erro

---

### BOOKS-010: Criar Novo Livro (Admin/Bibliotecário)

**Objetivo:** Verificar criação de novo livro.

**Endpoint:** `POST /api/books`

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "codigo": "NEW001",
  "tipo": "book",
  "titulo": "New Test Book",
  "subtitulo": "A Test Subtitle",
  "resumo": "Test description",
  "isbn": "978-1234567890",
  "ano": 2024,
  "idioma": "Portuguese",
  "editora": "Test Publisher",
  "stock": 5
}
```

**Resultado Esperado:**
```json
{
  "success": true,
  "book": {
    "id": 151,
    "codigo": "NEW001",
    "titulo": "New Test Book",
    ...
  }
}
```

**Verificações:**
- Status code: 201
- Livro criado na base de dados
- ID gerado automaticamente
- Campos validados

**Casos de Erro:**

**10.1. Sem Permissão:**
- Utilizador: student
- Resultado: 403 Forbidden

**10.2. Campos Obrigatórios:**
- Faltando `titulo`
- Resultado: 400 Bad Request
- Mensagem: "Campo titulo é obrigatório"

**10.3. Código Duplicado:**
- Código já existe
- Resultado: 409 Conflict

---

## 3. Gestão de Empréstimos

### LOANS-001: Criar Empréstimo

**Objetivo:** Verificar criação de empréstimo.

**Endpoint:** `POST /api/loans`

**Permissões:** Bibliotecário, Admin

**Body:**
```json
{
  "user_id": 5,
  "book_id": 10,
  "loan_days": 14
}
```

**Processamento:**
1. Verificar disponibilidade do livro
2. Verificar limite de empréstimos do utilizador
3. Selecionar cópia disponível
4. Calcular data de devolução
5. Criar registo de empréstimo
6. Atualizar status da cópia
7. Enviar email de confirmação

**Resultado Esperado:**
```json
{
  "success": true,
  "loan": {
    "id": 123,
    "user_id": 5,
    "copy_id": 45,
    "data_inicio": "2024-01-15",
    "data_fim_prevista": "2024-01-29",
    "estado": "active"
  }
}
```

---

### LOANS-002: Limite de Empréstimos - Estudante (5)

**Objetivo:** Verificar que estudantes não podem ter mais de 5 empréstimos ativos.

**Pré-condições:**
- Utilizador: role = student
- 5 empréstimos ativos

**Teste:**
1. Tentar criar 6º empréstimo
2. Sistema rejeita

**Resultado Esperado:**
```json
{
  "success": false,
  "error": "Limite de empréstimos atingido (5)",
  "current_loans": 5,
  "limit": 5
}
```

---

### LOANS-007: Devolver Livro Atrasado (com Multa)

**Objetivo:** Verificar cálculo de multa em devolução atrasada.

**Cenário:**
- Data de devolução prevista: 2024-01-15
- Data de devolução real: 2024-01-25
- Dias de atraso: 10
- Multa: €0.50/dia = €5.00

**Endpoint:** `PUT /api/loans/:id/return`

**Processamento:**
1. Calcular dias de atraso
2. Calcular multa (dias × €0.50)
3. Criar registo de multa
4. Atualizar status do empréstimo
5. Atualizar status da cópia
6. Enviar email com informação de multa
7. Notificar próximo utilizador da fila (se houver)

**Resultado Esperado:**
```json
{
  "success": true,
  "loan": {
    "id": 123,
    "estado": "returned",
    "data_fim": "2024-01-25",
    "days_overdue": 10
  },
  "fine": {
    "id": 45,
    "valor": 5.00,
    "estado": "pending"
  }
}
```

---

### LOANS-008: Cálculo de Multa (€0.50/dia)

**Objetivo:** Verificar cálculo correto de multas.

**Casos de Teste:**

| Dias Atraso | Cálculo | Multa Esperada |
|-------------|---------|----------------|
| 1 | 1 × €0.50 | €0.50 |
| 7 | 7 × €0.50 | €3.50 |
| 14 | 14 × €0.50 | €7.00 |
| 30 | 30 × €0.50 | €15.00 |
| 60 | 60 × €0.50 | €30.00 |

**Fórmula:**
```javascript
const daysOverdue = Math.floor(
  (returnDate - dueDate) / (1000 * 60 * 60 * 24)
);
const fine = daysOverdue * 0.50;
```

---

## 4. Gestão de Reservas

### RES-001: Criar Reserva

**Objetivo:** Verificar criação de reserva.

**Pré-condições:**
- Livro sem cópias disponíveis
- Utilizador autenticado

**Endpoint:** `POST /api/reservations`

**Body:**
```json
{
  "book_id": 10
}
```

**Resultado Esperado:**
```json
{
  "success": true,
  "reservation": {
    "id": 67,
    "user_id": 5,
    "book_id": 10,
    "data_reserva": "2024-01-15T10:30:00Z",
    "estado": "active",
    "queue_position": 3
  }
}
```

**Verificações:**
- Posição na fila calculada
- Não permite reserva duplicada
- Email de confirmação enviado

---

### RES-002: Prevenir Reserva Duplicada

**Objetivo:** Verificar que utilizador não pode reservar o mesmo livro duas vezes.

**Cenário:**
- Utilizador já tem reserva ativa do livro

**Resultado Esperado:**
```json
{
  "success": false,
  "error": "Já existe uma reserva ativa para este livro",
  "existing_reservation": {
    "id": 67,
    "queue_position": 3
  }
}
```

---

### RES-005: Fila FIFO de Reservas

**Objetivo:** Verificar que reservas seguem ordem FIFO.

**Cenário:**
```
Livro ID: 10
Reservas:
1. User 5  - 2024-01-10 10:00 (Posição 1)
2. User 8  - 2024-01-10 11:30 (Posição 2)
3. User 12 - 2024-01-10 14:00 (Posição 3)
```

**Quando livro fica disponível:**
1. User 5 recebe notificação
2. Empréstimo criado automaticamente (ou prazo de 24h)
3. Se User 5 não requisitar, passa para User 8

**Verificações:**
- Ordem cronológica respeitada
- Notificações enviadas por ordem
- Posições atualizadas ao remover reserva

---

## 5. Gestão de Utilizadores

### USER-001: Criar Novo Utilizador (Admin)

**Objetivo:** Verificar criação de utilizador.

**Endpoint:** `POST /api/admin/users`

**Permissões:** Admin

**Body:**
```json
{
  "nome": "João Silva",
  "email": "joao.silva@example.com",
  "numero_interno": "T12345",
  "role": "student",
  "password": "Password123!"
}
```

**Validações:**
- Email único
- Formato de email válido
- Password forte (8+ chars, maiúscula, minúscula, número, especial)
- Role válida (student, professor, librarian, admin)
- Numero interno único

**Resultado Esperado:**
```json
{
  "success": true,
  "user": {
    "id": 234,
    "nome": "João Silva",
    "email": "joao.silva@example.com",
    "role": "student",
    "estado": "active"
  }
}
```

**Verificações:**
- Password é hasheada (bcrypt)
- Password plain text não é armazenada
- Email de boas-vindas enviado

---

## 6. Segurança

### SEC-001: Hashing de Passwords (bcrypt)

**Objetivo:** Verificar que passwords são armazenadas com segurança.

**Teste:**
```javascript
const password = "Password123!";
const hash = await bcrypt.hash(password, 10);

// Hash deve ser diferente da password
assert(hash !== password);

// Hash deve ter formato bcrypt
assert(hash.startsWith('$2b$10$'));

// Verificação deve funcionar
const isValid = await bcrypt.compare(password, hash);
assert(isValid === true);
```

**Verificações:**
- Password nunca armazenada em plain text
- Salt rounds = 10 (mínimo)
- Cada hash é único (mesmo para mesma password)

---

### SEC-003: Proteção contra SQL Injection

**Objetivo:** Verificar que queries são seguras.

**Payloads de Teste:**
```javascript
const maliciousInputs = [
  "' OR '1'='1",
  "'; DROP TABLE users; --",
  "1' UNION SELECT * FROM users--",
  "admin'--",
  "' OR 1=1--"
];
```

**Teste:**
```javascript
// ❌ INSEGURO (vulnerável)
db.query(`SELECT * FROM users WHERE email = '${email}'`);

// ✅ SEGURO (prepared statement)
db.query('SELECT * FROM users WHERE email = ?', [email]);
```

**Verificações:**
- Todos os queries usam prepared statements
- Input é escapado
- Erros SQL não são expostos ao cliente

---

### SEC-005: Rate Limiting - API Geral

**Objetivo:** Verificar rate limiting.

**Configuração:**
- Produção: 100 requisições / 15 minutos
- Desenvolvimento: sem limite

**Teste:**
```javascript
for (let i = 0; i < 101; i++) {
  const response = await fetch('/api/books');
  if (i < 100) {
    assert(response.status === 200);
  } else {
    assert(response.status === 429); // Too Many Requests
  }
}
```

**Resposta ao Atingir Limite:**
```json
{
  "error": "Too many requests, please try again later",
  "retryAfter": 900 // seconds
}
```

---

### SEC-006: Rate Limiting - Password Reset

**Objetivo:** Verificar rate limiting em reset de password.

**Limite:** 3 tentativas por hora por IP

**Teste:**
1. Fazer 3 requests de password reset
2. 4ª request deve ser bloqueada

**Resultado Esperado:**
```json
{
  "success": false,
  "error": "Demasiadas tentativas. Tente novamente em 1 hora.",
  "retryAfter": 3600
}
```

---

## 7. Performance

### PERF-001: Paginação Eficiente

**Objetivo:** Verificar performance de paginação.

**Métricas:**
- Query time < 100ms
- Consistent performance com grandes datasets

**Query Otimizada:**
```sql
SELECT * FROM books
LIMIT 10 OFFSET 0;
```

**vs Query Ineficiente:**
```sql
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER() as rn FROM books
) WHERE rn BETWEEN 1 AND 10;
```

---

### PERF-002: Queries Otimizadas (JOINs)

**Objetivo:** Verificar queries com JOINs são eficientes.

**Query Otimizada:**
```sql
SELECT
  b.*,
  GROUP_CONCAT(DISTINCT a.nome) as authors,
  GROUP_CONCAT(DISTINCT c.nome) as categories
FROM books b
LEFT JOIN book_author ba ON b.id = ba.book_id
LEFT JOIN authors a ON ba.author_id = a.id
LEFT JOIN book_category bc ON b.id = bc.book_id
LEFT JOIN category c ON bc.category_id = c.id
WHERE b.id = ?
GROUP BY b.id;
```

**Verificações:**
- Índices em foreign keys
- EXPLAIN mostra uso de índices
- Query time < 50ms

---

## 📊 Resumo de Prioridades

| Prioridade | Número de Testes |
|------------|------------------|
| Alta | 78 |
| Média | 45 |
| Baixa | 12 |
| **Total** | **135** |

---

## ✅ Critérios de Aceitação

Para cada caso de teste, considerar PASSOU se:

1. ✅ Resultado esperado alcançado
2. ✅ Status code correto
3. ✅ Dados retornados corretos
4. ✅ Performance aceitável
5. ✅ Segurança não comprometida
6. ✅ Logs corretos gerados

---

**Documento criado por:** Equipa de Desenvolvimento ISLA GAIA
**Data:** 2024-12-04
**Versão:** 1.0.0
