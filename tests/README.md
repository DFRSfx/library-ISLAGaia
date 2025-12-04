# 🎯 ISLA GAIA - Sistema de Testes
## Sprint B - Casos de Teste e Scripts de Teste

## 🚀 INÍCIO RÁPIDO (30 segundos)

```cmd
cd tests
npm install
npx playwright install
npm run test:e2e:ui
```

**Pronto!** Interface visual do Playwright abre e pode executar testes interativamente.

---

## 📚 DOCUMENTAÇÃO

### Guia Principal (LEIA ESTE!)

- 🎯 **[ULTIMATE-GUIDE.md](./ULTIMATE-GUIDE.md)** - **TUDO num único documento**
  - Setup completo
  - Como executar testes
  - 135 casos de teste
  - Troubleshooting
  - Comandos essenciais
  - Dicas e truques

### Documentação Técnica

- 📝 **[documentation/test-cases.md](./documentation/test-cases.md)** - 135 casos de teste detalhados (30 páginas)
- 📊 **[documentation/test-results-template.md](./documentation/test-results-template.md)** - Template para reportar resultados

---

## 🎯 Visão Geral

Sistema completo de testes para ISLA GAIA Library Management System:
- ✅ **135 casos de teste** documentados
- ✅ **Testes E2E com interface visual** (Playwright UI) 🌟
- ✅ **Multi-browser** (Chrome, Firefox, Safari)
- ✅ **Multi-plataforma** (Windows, Linux, Mac)
- ✅ **Scripts prontos** para backend, frontend e E2E

---

## 📁 Estrutura dos Testes

```
tests/
├── README.md                          # Este documento
├── backend/                           # Testes do backend
│   ├── unit/                         # Testes unitários
│   │   ├── models/                   # Testes dos modelos
│   │   ├── services/                 # Testes dos serviços
│   │   └── middleware/               # Testes do middleware
│   ├── integration/                  # Testes de integração
│   │   ├── api/                      # Testes de API
│   │   └── database/                 # Testes de base de dados
│   └── setup/                        # Configuração dos testes
├── frontend/                         # Testes do frontend
│   ├── unit/                         # Testes unitários
│   │   ├── components/               # Testes de componentes
│   │   └── contexts/                 # Testes de contextos
│   └── integration/                  # Testes de integração
├── e2e/                              # Testes end-to-end
│   ├── scenarios/                    # Cenários de teste
│   └── fixtures/                     # Dados de teste
├── scripts/                          # Scripts de execução
└── documentation/                    # Documentação adicional
    ├── test-cases.md                 # Casos de teste detalhados
    ├── test-results.md               # Template de resultados
    └── coverage-report.md            # Relatório de cobertura
```

---

## 🛠️ Tecnologias Utilizadas

### Backend
- **Jest** - Framework de testes
- **Supertest** - Testes de API HTTP
- **node-mocks-http** - Mock de requests/responses
- **mysql2** - Testes de base de dados

### Frontend
- **Vitest** - Framework de testes (Vite-native)
- **@testing-library/react** - Testes de componentes React
- **@testing-library/user-event** - Simulação de eventos
- **MSW (Mock Service Worker)** - Mock de APIs

### E2E
- **Playwright** - Testes end-to-end cross-browser

---

## 🚀 Execução dos Testes

### Instalação de Dependências

#### Backend
```bash
cd isla-gaia-backend
npm install --save-dev jest supertest node-mocks-http @types/jest
```

#### Frontend
```bash
cd isla-gaia-frontend
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

#### E2E
```bash
npm install --save-dev @playwright/test
```

### Executar Testes

#### Todos os Testes
```bash
npm run test:all
```

#### Backend
```bash
cd isla-gaia-backend
npm test                    # Todos os testes
npm run test:unit           # Apenas unitários
npm run test:integration    # Apenas integração
npm run test:coverage       # Com cobertura
```

#### Frontend
```bash
cd isla-gaia-frontend
npm test                    # Todos os testes
npm run test:unit           # Apenas unitários
npm run test:watch          # Modo watch
npm run test:coverage       # Com cobertura
```

#### E2E
```bash
npm run test:e2e            # Todos os E2E
npm run test:e2e:ui         # Com UI do Playwright
npm run test:e2e:chrome     # Apenas Chrome
```

---

## 📝 Casos de Teste

### 1. Autenticação e Autorização (AUTH)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| AUTH-001 | Login com credenciais válidas | Alta | ✅ |
| AUTH-002 | Login com credenciais inválidas | Alta | ✅ |
| AUTH-003 | Login com conta suspensa | Alta | ✅ |
| AUTH-004 | Geração e validação de tokens JWT | Alta | ✅ |
| AUTH-005 | Refresh token funcional | Média | ✅ |
| AUTH-006 | Expiração de tokens | Média | ✅ |
| AUTH-007 | Logout e limpeza de sessão | Média | ✅ |
| AUTH-008 | Recuperação de senha - Envio de email | Alta | ✅ |
| AUTH-009 | Recuperação de senha - Token expirado | Média | ✅ |
| AUTH-010 | Recuperação de senha - Rate limiting | Média | ✅ |

### 2. Controlo de Acesso por Função (RBAC)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| RBAC-001 | Estudante - Permissões corretas | Alta | ✅ |
| RBAC-002 | Professor - Permissões corretas | Alta | ✅ |
| RBAC-003 | Bibliotecário - Permissões corretas | Alta | ✅ |
| RBAC-004 | Admin - Permissões completas | Alta | ✅ |
| RBAC-005 | Acesso não autorizado bloqueado | Alta | ✅ |
| RBAC-006 | Endpoints protegidos por role | Alta | ✅ |

### 3. Gestão de Livros (BOOKS)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| BOOKS-001 | Listar todos os livros | Alta | ✅ |
| BOOKS-002 | Pesquisar livros por título | Alta | ✅ |
| BOOKS-003 | Filtrar por tipo (livro/artigo/tese/ebook) | Alta | ✅ |
| BOOKS-004 | Filtrar por idioma | Média | ✅ |
| BOOKS-005 | Filtrar por ano (range) | Média | ✅ |
| BOOKS-006 | Filtrar por disponibilidade | Alta | ✅ |
| BOOKS-007 | Filtrar por categoria/área | Média | ✅ |
| BOOKS-008 | Paginação funcional | Alta | ✅ |
| BOOKS-009 | Ver detalhes de livro | Alta | ✅ |
| BOOKS-010 | Criar novo livro (Admin) | Alta | ✅ |
| BOOKS-011 | Editar livro existente (Admin) | Alta | ✅ |
| BOOKS-012 | Upload de imagens de capa | Média | ✅ |
| BOOKS-013 | Upload de ficheiros PDF | Média | ✅ |
| BOOKS-014 | Validação de campos obrigatórios | Alta | ✅ |
| BOOKS-015 | Múltiplas imagens por livro | Baixa | ✅ |

### 4. Gestão de Empréstimos (LOANS)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| LOANS-001 | Criar empréstimo (Bibliotecário) | Alta | ✅ |
| LOANS-002 | Limite de empréstimos - Estudante (5) | Alta | ✅ |
| LOANS-003 | Limite de empréstimos - Bibliotecário (10) | Média | ✅ |
| LOANS-004 | Verificar disponibilidade do livro | Alta | ✅ |
| LOANS-005 | Calcular data de devolução | Alta | ✅ |
| LOANS-006 | Devolver livro a tempo | Alta | ✅ |
| LOANS-007 | Devolver livro atrasado (com multa) | Alta | ✅ |
| LOANS-008 | Cálculo de multa (€0.50/dia) | Alta | ✅ |
| LOANS-009 | Ver empréstimos ativos | Alta | ✅ |
| LOANS-010 | Ver histórico de empréstimos | Média | ✅ |
| LOANS-011 | Notificação de livros em atraso | Alta | ✅ |
| LOANS-012 | Lembrete antes da data de devolução | Média | ✅ |
| LOANS-013 | Relatório de empréstimos em atraso | Alta | ✅ |

### 5. Gestão de Reservas (RESERVATIONS)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| RES-001 | Criar reserva de livro indisponível | Alta | ✅ |
| RES-002 | Prevenir reserva duplicada | Alta | ✅ |
| RES-003 | Cancelar reserva própria | Média | ✅ |
| RES-004 | Ver reservas ativas | Alta | ✅ |
| RES-005 | Fila FIFO de reservas | Alta | ✅ |
| RES-006 | Notificação quando livro disponível | Alta | ✅ |
| RES-007 | Conversão automática reserva→empréstimo | Média | ✅ |

### 6. Favoritos (FAVORITES)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| FAV-001 | Adicionar livro aos favoritos | Média | ✅ |
| FAV-002 | Remover livro dos favoritos | Média | ✅ |
| FAV-003 | Listar favoritos do utilizador | Média | ✅ |
| FAV-004 | Prevenir favorito duplicado | Baixa | ✅ |
| FAV-005 | Verificar se livro está nos favoritos | Baixa | ✅ |

### 7. Gestão de Utilizadores (USERS)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| USER-001 | Criar novo utilizador (Admin) | Alta | ✅ |
| USER-002 | Editar utilizador (Admin) | Alta | ✅ |
| USER-003 | Listar utilizadores com filtros | Alta | ✅ |
| USER-004 | Pesquisar utilizador por nome/email | Média | ✅ |
| USER-005 | Upload de imagem de perfil | Baixa | ✅ |
| USER-006 | Remover imagem de perfil | Baixa | ✅ |
| USER-007 | Estatísticas do utilizador | Média | ✅ |
| USER-008 | Reset de senha (Admin) | Alta | ✅ |

### 8. Requisitos de Curso (COURSE-REQ)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| CREQ-001 | Professor criar requisito | Alta | ✅ |
| CREQ-002 | Ver requisitos próprios (Professor) | Alta | ✅ |
| CREQ-003 | Ver todos requisitos (Bibliotecário) | Alta | ✅ |
| CREQ-004 | Editar requisito | Média | ✅ |
| CREQ-005 | Alterar status (Bibliotecário) | Alta | ✅ |
| CREQ-006 | Eliminar requisito | Média | ✅ |
| CREQ-007 | Estatísticas de requisitos | Média | ✅ |
| CREQ-008 | Filtrar por prioridade | Média | ✅ |

### 9. Dashboard Admin (ADMIN)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| ADMIN-001 | Estatísticas gerais | Alta | ✅ |
| ADMIN-002 | Contagem por tipo de utilizador | Média | ✅ |
| ADMIN-003 | Contagem por tipo de recurso | Média | ✅ |
| ADMIN-004 | Empréstimos ativos/em atraso | Alta | ✅ |
| ADMIN-005 | Livros mais requisitados | Média | ✅ |
| ADMIN-006 | Livros com alta procura e baixo stock | Alta | ✅ |
| ADMIN-007 | Logs de auditoria | Média | ✅ |
| ADMIN-008 | Atividade recente (30 dias) | Baixa | ✅ |

### 10. Multi-Idioma (LANGUAGE)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| LANG-001 | Seleção de idioma (PT/EN/FR) | Alta | ✅ |
| LANG-002 | Persistência em cookie | Média | ✅ |
| LANG-003 | Auto-detecção do browser | Baixa | ✅ |
| LANG-004 | Tradução de conteúdo de livros | Alta | ✅ |
| LANG-005 | Tradução de UI labels | Alta | ✅ |
| LANG-006 | Tradução de emails | Média | ✅ |
| LANG-007 | Cache de traduções | Baixa | ✅ |
| LANG-008 | Fallback para idioma original | Média | ✅ |

### 11. Upload de Ficheiros (FILES)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| FILE-001 | Upload de imagem de capa | Média | ✅ |
| FILE-002 | Upload de ficheiro PDF | Média | ✅ |
| FILE-003 | Validação de tipo de ficheiro | Alta | ✅ |
| FILE-004 | Validação de tamanho (10MB) | Alta | ✅ |
| FILE-005 | Múltiplas imagens por livro | Baixa | ✅ |
| FILE-006 | Upload de imagem de perfil (Base64) | Baixa | ✅ |

### 12. Segurança (SECURITY)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| SEC-001 | Hashing de passwords (bcrypt) | Alta | ✅ |
| SEC-002 | Validação de força de password | Alta | ✅ |
| SEC-003 | Proteção contra SQL Injection | Alta | ✅ |
| SEC-004 | Proteção contra XSS | Alta | ✅ |
| SEC-005 | Rate limiting - API geral | Alta | ✅ |
| SEC-006 | Rate limiting - Password reset | Alta | ✅ |
| SEC-007 | CORS configurado corretamente | Alta | ✅ |
| SEC-008 | Headers de segurança (Helmet) | Média | ✅ |
| SEC-009 | Validação de inputs (express-validator) | Alta | ✅ |

### 13. Performance (PERF)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| PERF-001 | Paginação eficiente | Alta | ✅ |
| PERF-002 | Queries otimizadas (JOINs) | Média | ✅ |
| PERF-003 | Cache de traduções | Baixa | ✅ |
| PERF-004 | Compressão de respostas | Baixa | ✅ |

### 14. Notificações por Email (EMAIL)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| EMAIL-001 | Email de livro em atraso | Alta | ✅ |
| EMAIL-002 | Email de lembrete antes da data | Média | ✅ |
| EMAIL-003 | Email de reset de password | Alta | ✅ |
| EMAIL-004 | Email de livro disponível (reserva) | Alta | ✅ |
| EMAIL-005 | Conteúdo em idioma do utilizador | Média | ✅ |

### 15. Tarefas Agendadas (CRON)

| ID | Caso de Teste | Prioridade | Status |
|----|---------------|------------|--------|
| CRON-001 | Processamento de multas (diário) | Alta | ✅ |
| CRON-002 | Lembretes de devolução (12h) | Média | ✅ |
| CRON-003 | Deteção de atrasos | Alta | ✅ |

---

## ✅ Resultados Esperados

### Critérios de Sucesso

#### Cobertura de Código
- **Backend**: Mínimo 80% de cobertura
- **Frontend**: Mínimo 70% de cobertura
- **Funções críticas**: 100% de cobertura

#### Performance
- **Tempo de resposta API**: < 200ms (95% dos requests)
- **Tempo de carregamento de página**: < 2s
- **Queries de base de dados**: < 100ms (média)

#### Segurança
- **Vulnerabilidades críticas**: 0
- **Vulnerabilidades altas**: 0
- **Autenticação**: 100% dos endpoints protegidos testados

#### Funcionalidade
- **Testes unitários**: 100% passados
- **Testes de integração**: 100% passados
- **Testes E2E**: 100% passados

### Relatório de Resultados

Os resultados dos testes devem ser documentados em `documentation/test-results.md` incluindo:

1. **Sumário Executivo**
   - Total de testes executados
   - Taxa de sucesso
   - Tempo total de execução
   - Cobertura de código

2. **Detalhes por Categoria**
   - Resultado de cada categoria de teste
   - Falhas identificadas
   - Bugs encontrados

3. **Análise de Cobertura**
   - Cobertura por módulo
   - Áreas não cobertas
   - Recomendações

4. **Issues Identificados**
   - Bugs críticos
   - Bugs médios
   - Melhorias sugeridas

5. **Próximos Passos**
   - Testes adicionais necessários
   - Refatorações recomendadas
   - Otimizações sugeridas

---

## 📊 Métricas de Qualidade

### KPIs de Teste

| Métrica | Target | Atual |
|---------|--------|-------|
| Cobertura Backend | ≥ 80% | TBD |
| Cobertura Frontend | ≥ 70% | TBD |
| Testes Passados | 100% | TBD |
| Tempo Execução | < 10min | TBD |
| Bugs Críticos | 0 | TBD |
| Vulnerabilidades | 0 | TBD |

---

## 🔄 Integração Contínua (CI/CD)

### Pipeline de Testes

```yaml
1. Pre-commit
   - Linting
   - Format check
   - Unit tests (changed files)

2. Push to Branch
   - All unit tests
   - Integration tests
   - Build validation

3. Pull Request
   - Full test suite
   - E2E tests
   - Coverage report
   - Security scan

4. Merge to Main
   - Production build
   - Deployment tests
   - Smoke tests
```

---

## 📚 Referências

- [Jest Documentation](https://jestjs.io/)
- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Playwright Documentation](https://playwright.dev/)
- [Express Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

---

**Última atualização**: 2025-12-04
**Versão**: 1.0.0
**Responsável**: Equipa de Desenvolvimento ISLA GAIA
