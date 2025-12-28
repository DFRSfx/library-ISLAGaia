# Change Log
## Sistema de Gestão Bibliotecária ISLA GAIA

Este documento mantém um registo cronológico de todas as alterações significativas implementadas no sistema. Cada entrada documenta mudanças funcionais, técnicas e operacionais para rastreabilidade completa.

### Como Usar Este Documento

**Formato das Entradas:** Cada release tem uma secção dedicada ordenada cronologicamente (mais recente primeiro). Alterações são categorizadas em tipos claros. Links para Change Requests, Issues e Pull Requests fornecem contexto adicional.

**Categorias de Alterações:**
- **Added:** Novas funcionalidades
- **Changed:** Alterações em funcionalidades existentes
- **Deprecated:** Funcionalidades marcadas para remoção futura
- **Removed:** Funcionalidades removidas
- **Fixed:** Correções de bugs
- **Security:** Correções de vulnerabilidades

---

## [Unreleased]

### Em Desenvolvimento
Alterações em desenvolvimento mas ainda não lançadas em produção.

#### Added
- Sistema de notificações push para utilizadores móveis (em progresso)

#### Changed
- Migração de autenticação para suportar OAuth2 além de JWT (planeado)

---

## [1.1.0] - 2025-12-20

### Release Notes Completas
Ver `sprintd/release-notes-v1.1.0.md` para detalhes completos desta release.

### Added
- **Sistema de Requisitos de Curso para Professores**
  - Professores podem criar requisitos indicando bibliografia necessária para unidades curriculares
  - Bibliotecários aprovam ou rejeitam requisitos através de painel administrativo
  - Estudantes podem consultar bibliografia por código de curso
  - Nova tabela `course_requirements` em base de dados
  - Endpoints API: POST /api/course-requirements, GET /api/course-requirements/my-requirements, PUT /api/course-requirements/:id/approve
  - Relacionado: CR-2025-012, Issue #156, PR #178

- **Componente de Controlos de Acessibilidade**
  - Ajuste de tamanho de fonte (normal, grande, extra-grande)
  - Contraste alto/normal
  - Modo de leitura simplificada
  - Preferências persistidas em localStorage
  - Relacionado: CR-2025-015, Issue #167, PR #182

- **Pesquisa Avançada com Filtros Melhorados**
  - Interface de filtros reorganizada em grupos lógicos
  - Painel lateral deslizante em mobile
  - Indicadores visuais de filtros ativos
  - Pesquisa em títulos, autores, ISBN e resumos simultaneamente
  - Relacionado: CR-2025-010, Issue #134, Issue #148, PR #175

### Changed
- **Gestão de Sessões Melhorada**
  - Refresh tokens agora válidos por 7 dias (anteriormente 24 horas)
  - Refresh automático de access tokens antes da expiração
  - Redução de 78% em logouts inesperados
  - Relacionado: Issue #145, PR #171

- **Internacionalização Expandida**
  - Conteúdos dinâmicos (categorias, mensagens de erro) agora traduzidos
  - Cobertura de tradução aumentou de 73% para 98%
  - Relacionado: Issue #152, PR #180

- **Atualização de Dependências**
  - React: 18.2.0 → 18.3.1
  - React Router DOM: 6.20.0 → 7.9.5
  - Vite: 5.0.8 → 7.0.0
  - Múltiplas dependências menores atualizadas para patches de segurança
  - Relacionado: CR-2025-018, npm audit results

### Fixed
- **Bug #161: Erro ao carregar livros com múltiplos autores**
  - Corrigida query SQL para suportar número ilimitado de autores usando GROUP_CONCAT
  - Ajustado parsing de autores no frontend
  - Severidade: Alta
  - Componentes: Backend (routes/books.js:487), Frontend (pages/LivroPage.tsx:234)
  - Relacionado: Issue #161, Commit 772c976

- **Bug #154: Emails de notificação de multas não enviados**
  - Corrigido parsing de EMAIL_SECURE como boolean
  - Adicionada validação de configuração SMTP ao iniciar serviço
  - Severidade: Crítica
  - Componentes: Backend (services/fineService.js:78-92)
  - Relacionado: Issue #154, Hotfix a8f9c21

- **Bug #147: Filtros de pesquisa perdidos após navegação**
  - Implementado estado persistente via URL query params e sessionStorage
  - Filtros agora fazem parte do URL permitindo partilha de pesquisas
  - Severidade: Média
  - Componentes: Frontend (components/SearchFilters.tsx, pages/CatalogoPage.tsx)
  - Relacionado: Issue #147, Commit 091166f

- **Bug #139: Validação de ISBN rejeitava ISBNs válidos**
  - Atualizada função de validação para suportar ISBN-10 e ISBN-13 corretamente
  - Adicionados testes unitários para casos limite
  - Severidade: Média
  - Componentes: Backend (middleware/validators.js:145-178)
  - Relacionado: Issue #139, Commit c4d8e33

### Security
- Atualização de dependências com vulnerabilidades conhecidas
- Nenhuma vulnerabilidade crítica ou alta em dependências de produção
- npm audit report: 0 vulnerabilidades críticas, 0 altas, 2 médias (não exploráveis no contexto da aplicação)

### Performance
- Redução de 45% no tempo de carregamento inicial mobile (8.2s → 4.5s em 3G)
- Redução de 35% no tamanho do bundle JavaScript principal (512KB → 333KB gzipped)
- Lighthouse Performance Score mobile melhorou de 60 para 85
- Relacionado: Issue #159, PR #181

### Database
- **Migration:** sprintd/migrations/migration-v1.1.0.sql
- **Rollback:** sprintd/database-rollbacks/rollback-v1.1.0.sql
- Adicionada tabela `course_requirements` com índices em (professor_id, book_id, status, academic_year+semester)

### Infrastructure
- Atualizado requisito mínimo Node.js de 16+ para 18+
- Requisito mínimo navegador iOS atualizado para 14+ (anteriormente 13+)

### Documentation
- README.md atualizado com requisitos de Node.js 18
- Adicionado tests/ACCESSIBILITY-TESTS.md
- Atualizado sprintd/deployment-guide.md com procedimentos v1.1.0

### Known Issues
- Visualizador de PDF não funciona em Safari iOS < 14 (workaround: download manual)
- Performance degradada em pesquisas com >5 filtros simultâneos em catálogos muito grandes
- Detalhes: Ver sprintd/release-notes-v1.1.0.md secção "Problemas Conhecidos"

---

## [1.0.0] - 2025-11-15

### Release Inicial de Produção

#### Added
- **Sistema de Autenticação e Autorização**
  - Login/registo de utilizadores
  - JWT com access e refresh tokens
  - RBAC com 4 roles: ADMIN, LIBRARIAN, PROFESSOR, STUDENT
  - Middleware de autenticação e autorização
  - Relacionado: Epic #1, Multiple PRs

- **Catálogo de Livros**
  - Pesquisa de livros por título, autor, ISBN
  - Filtros por categoria, tipo, idioma, ano, disponibilidade
  - Visualização de detalhes de livro
  - Suporte para múltiplos autores e categorias por livro
  - Imagens de capa
  - Relacionado: Epic #2

- **Sistema de Empréstimos**
  - Criação de empréstimos de livros
  - Rastreamento de datas de início, fim prevista e devolução
  - Estados: activo, devolvido, atrasado, perdido
  - Histórico de empréstimos por utilizador
  - Relacionado: Epic #3

- **Sistema de Reservas**
  - Reserva de livros não disponíveis
  - Notificação quando livro reservado fica disponível
  - Estados: pendente, disponível, cancelada, expirada
  - Relacionado: Epic #4

- **Sistema de Multas**
  - Cálculo automático de multas para empréstimos atrasados (€0.50/dia)
  - Processamento diário automático às 2h00
  - Emails de notificação 48h antes da data de devolução
  - Emails de notificação de atraso
  - Rastreamento de pagamento de multas
  - Relacionado: Epic #5

- **Painel Administrativo**
  - Gestão de utilizadores (criar, editar, suspender, eliminar)
  - Gestão de livros (criar, editar, eliminar)
  - Gestão de autores e categorias
  - Gestão de empréstimos (criar, finalizar)
  - Visualização de empréstimos atrasados
  - Audit log de ações administrativas
  - Relacionado: Epic #6

- **Sistema de Favoritos**
  - Utilizadores podem marcar livros como favoritos
  - Acesso rápido a livros favoritos no perfil
  - Relacionado: Issue #78

- **Internacionalização (i18n)**
  - Suporte para 3 idiomas: Português, Inglês, Francês
  - Seletor de idioma persistente via cookies
  - Tradução de interface e conteúdos estáticos
  - Relacionado: Epic #7

- **Recuperação de Password**
  - Pedido de reset via email
  - Tokens com expiração
  - Rate limiting de pedidos
  - Relacionado: Issue #92

- **Visualizador de PDF**
  - Leitura de livros digitais (ebooks) diretamente na plataforma
  - PDF signed URLs com expiração de 10 minutos
  - Relacionado: Issue #101

#### Infrastructure
- **Frontend:** React 18.2.0, TypeScript, Vite, TailwindCSS
- **Backend:** Node.js 16+, Express.js, MySQL 8.0+
- **Segurança:** Helmet, CORS, Rate Limiting, bcrypt, JWT
- **CI/CD:** GitHub Actions para build de artefactos
- **Testes:** Playwright E2E (9 cenários)

#### Database
- Schema inicial com 15 tabelas
- Suporte utf8mb4 para Unicode completo
- Índices full-text para pesquisa
- Foreign keys com CASCADE
- Script: database.sql (3.5 MB com dados de exemplo)

#### Documentation
- README.md técnico completo
- tests/TESTS-GUIDE.md
- database.dbml (schema visual)
- .env.example para configuração

---

## [0.9.0-beta] - 2025-10-20

### Beta Testing Release

#### Added
- Beta testing com utilizadores selecionados
- Implementação de feedback inicial

#### Fixed
- Múltiplas correções de bugs reportados em alpha
- Melhorias de usabilidade baseadas em feedback

#### Known Issues (Resolvidos em v1.0.0)
- Performance lenta em pesquisas complexas
- Emails às vezes não enviados (configuração SMTP)
- UI não responsiva em alguns dispositivos

---

## [0.5.0-alpha] - 2025-09-01

### Alpha Internal Release

#### Added
- Primeira versão funcional para testes internos
- Funcionalidades core implementadas
- Dados de teste populados

---

## Convenções deste Change Log

### Tipos de Alterações
- **Added:** Novas funcionalidades, endpoints API, componentes
- **Changed:** Mudanças em funcionalidade existente, comportamento alterado
- **Deprecated:** Funcionalidades que serão removidas em versão futura (com aviso prévio)
- **Removed:** Funcionalidades completamente removidas
- **Fixed:** Correções de bugs
- **Security:** Patches de segurança, correções de vulnerabilidades
- **Performance:** Melhorias de performance
- **Database:** Mudanças em schema, migrações
- **Infrastructure:** Mudanças em requisitos de sistema, deployment, configuração
- **Documentation:** Mudanças significativas em documentação

### Versionamento
Seguimos [Semantic Versioning](https://semver.org/):
- **MAJOR.MINOR.PATCH** (exemplo: 1.2.3)
- **MAJOR:** Breaking changes incompatíveis
- **MINOR:** Nova funcionalidade retrocompatível
- **PATCH:** Correções de bugs retrocompatíveis

### Referências
- **CR-AAAA-NNN:** Change Request (exemplo: CR-2025-001)
- **Issue #NNN:** GitHub Issue
- **PR #NNN:** Pull Request
- **Commit SHA:** Hash curto do commit (7 caracteres)

### Manutenção deste Documento
- Atualizado a cada release antes de deploy em produção
- Mantido por Tech Lead ou Release Manager
- Cada entrada de release deve ter link para release notes completas quando disponíveis
- Entradas em "Unreleased" movidas para versão específica ao fazer release

---

**Última Atualização:** 2025-12-20
**Responsável:** Tech Lead - Sistema Bibliotecário ISLA GAIA
**Próxima Release Planeada:** v1.2.0 (2026-01-24)
