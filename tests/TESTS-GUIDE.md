# ISLA GAIA - Guia de Testes

---

## Início Rápido

### Pré-requisito: Frontend e Backend a Funcionar

Antes de executar os testes E2E:

- Frontend rodando em `http://localhost:5173`
- Backend/API a funcionar
- Base de dados MySQL configurada

### Executar Testes

**Terminal 1 - Backend:**
```cmd
cd isla-gaia-backend
npm install
npm start
```

**Terminal 2 - Frontend:**
```cmd
cd isla-gaia-frontend
npm install
npm run dev
```

**Terminal 3 - Testes:**

Deve colocar a pasta tests ao lado as pastas isla-gaia-frontend e isla-gaia-backend.

```cmd
cd tests
npm install
npx playwright install
npm test
```

Interface visual do Playwright abre automaticamente.

---

## Credenciais de Teste

Os testes E2E usam:

- **Email:** `dariosoares2005@gmail.com`
- **Password:** `Password123#`

---

## Scripts Disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm test` | Interface visual (PADRÃO) |
| `npm run test:ui` | Interface visual |
| `npm run test:e2e` | Executar no terminal |
| `npm run test:chrome` | Apenas Chrome |
| `npm run test:firefox` | Apenas Firefox |
| `npm run test:mobile` | Mobile (iOS/Android) |
| `npm run test:headed` | Browser visível |
| `npm run test:debug` | Modo debug |
| `npm run report` | Ver relatório HTML |

---

## Estrutura do Projeto

```
tests/
├── TESTS-GUIDE.md              ← Este ficheiro
├── package.json                ← Configuração npm
├── playwright.config.ts        ← Configuração Playwright
│
├── e2e/                        ← TESTES E2E
│   └── scenarios/
│       └── user-flows.spec.ts  ← Fluxos completos
│
├── backend/                    ← Testes Backend (documentação)
│   ├── unit/
│   ├── integration/
│   └── setup/
│
└── frontend/                   ← Testes Frontend (documentação)
    ├── unit/
    └── setup/
```

---

## Fluxos E2E

**Student User Flow:**
1. **E2E-001:** Jornada completa do estudante (Browse → Favoritos → Perfil)
2. **E2E-002:** Pesquisa e filtros de livros

**Librarian User Flow:**
3. **E2E-003:** Pesquisar e gerir livros e empréstimos

**Professor User Flow:**
4. **E2E-004:** Verificar requisitos de curso criados

**Admin User Flow:**
5. **E2E-005:** Admin dashboard e gestão de utilizadores
6. **E2E-006:** Visualizar logs de auditoria

**Accessibility Tests:**
7. **E2E-007:** Navegação por teclado
8. **E2E-008:** Compatibilidade com screen readers

**Error Handling:**
9. **E2E-009:** Gestão de erros 404 - Redirecionamento para home

---

## Troubleshooting

### "Cannot find module 'X'"
```cmd
npm install
```

### "Playwright browsers not installed"
```cmd
npx playwright install
```

### "Port 5173 already in use" (Windows)
```cmd
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Testes E2E falhando

Certifique-se que:
- Frontend está rodando em `localhost:5173`
- Backend está rodando
- Base de dados configurada

---

## Comandos Debug

```cmd
# Modo debug
npx playwright test --debug

# Browser visível
npx playwright test --headed

# Executar teste específico
npx playwright test --grep "E2E-001"

# Ver relatório
npx playwright show-report
```

---

## Links Úteis

- [Playwright Docs](https://playwright.dev/)
- [Playwright UI Mode](https://playwright.dev/docs/test-ui-mode)
- [Testing Library](https://testing-library.com/)

---
