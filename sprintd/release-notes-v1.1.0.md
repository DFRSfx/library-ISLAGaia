# Notas de Lançamento v1.1.0
## Sistema de Gestão Bibliotecária ISLA GAIA

### Informação da Release

**Versão:** 1.1.0
**Data de Lançamento:** 2025-12-20
**Responsável pela Release:** Equipa de Desenvolvimento ISLA GAIA
**Tipo de Release:** Minor
**Branch de Origem:** main
**Commit SHA:** bf71974

### Resumo Executivo

A versão 1.1.0 do Sistema de Gestão Bibliotecária ISLA GAIA representa uma evolução significativa na experiência de utilizador e funcionalidade académica. Esta release introduz o sistema de Requisitos de Curso que permite aos professores indicar bibliografia obrigatória para as suas unidades curriculares, melhora substancialmente a interface de pesquisa e filtros do catálogo, e implementa melhorias de acessibilidade fundamentais para garantir inclusão de todos os utilizadores. Adicionalmente, resolve problemas críticos de performance em dispositivos móveis e reforça a segurança do sistema de autenticação.

### Novas Funcionalidades

#### Sistema de Requisitos de Curso para Professores
**Descrição:** Os professores podem agora criar requisitos de curso indicando quais os livros necessários para cada unidade curricular que lecionam. Para cada requisito, é possível especificar o nome e código do curso, semestre, ano académico, número de cópias necessárias, se o livro é obrigatório ou recomendado, e notas adicionais. Os requisitos passam por um processo de aprovação pelos bibliotecários, permitindo à biblioteca planear aquisições de forma mais eficiente. Os estudantes podem consultar a bibliografia recomendada filtrada por curso.
**Utilizadores Afetados:** Professores (criação), Bibliotecários (aprovação), Estudantes (consulta)
**Como Usar:** Professores acedem ao menu "Requisitos de Curso" no seu perfil, clicam em "Adicionar Requisito", preenchem o formulário com informação do curso e livro pretendido, e submetem para aprovação. Bibliotecários visualizam requisitos pendentes no painel administrativo e podem aprovar ou rejeitar com justificação.
**Relacionado com:** User Story #142, Issue #156

#### Pesquisa Avançada com Filtros Melhorados
**Descrição:** A interface de pesquisa do catálogo foi completamente renovada com design mais intuitivo e responsivo. Os filtros foram reorganizados em grupos lógicos (Tipo de Documento, Categoria, Disponibilidade, Idioma, Ano de Publicação) com indicadores visuais de filtros ativos. Em dispositivos móveis, os filtros apresentam-se num painel lateral deslizante com melhor aproveitamento do espaço de ecrã. A pesquisa por texto suporta agora procura em títulos, autores, ISBN e resumos simultaneamente com destaque visual dos termos encontrados.
**Utilizadores Afetados:** Todos os utilizadores
**Como Usar:** Na página de catálogo, utilizar a barra de pesquisa principal para texto livre ou abrir o painel de filtros clicando no botão "Filtros". Selecionar as opções pretendidas e os resultados atualizam automaticamente. Os filtros ativos aparecem como chips que podem ser removidos individualmente.
**Relacionado com:** Issue #134, Issue #148

#### Controlos de Acessibilidade
**Descrição:** Implementação de componente dedicado de controlos de acessibilidade que permite aos utilizadores ajustar tamanho de fonte (normal, grande, extra-grande), contraste (normal, alto contraste) e ativar modo de leitura simplificada. As preferências são guardadas localmente e persistem entre sessões. Todo o sistema foi auditado para compatibilidade com leitores de ecrã e navegação por teclado.
**Utilizadores Afetados:** Todos os utilizadores, especialmente utilizadores com necessidades especiais de acessibilidade
**Como Usar:** Clicar no ícone de acessibilidade no canto superior direito da interface (símbolo universal de acessibilidade) e ajustar as opções conforme necessário. As alterações aplicam-se imediatamente a todo o sistema.
**Relacionado com:** Requisito de Acessibilidade WCAG 2.1 AA, Issue #167

### Melhorias e Otimizações

#### Otimização de Performance em Dispositivos Móveis
**Descrição:** Redução significativa no tamanho dos bundles JavaScript através de code splitting agressivo e lazy loading de componentes. Implementação de virtual scrolling para listas longas de resultados de pesquisa. Otimização de imagens de capas com diferentes resoluções servidas conforme device pixel ratio.
**Impacto:** Performance
**Métricas:** Redução de 45% no tempo de carregamento inicial em redes 3G (de 8.2s para 4.5s). Redução de 35% no tamanho do bundle principal (de 512KB para 333KB gzipped). Melhoria de 60 para 85 no Lighthouse Performance Score mobile.
**Relacionado com:** Issue #159

#### Melhorias na Gestão de Sessões e Tokens
**Descrição:** Implementação de refresh token automático antes da expiração do access token, eliminando logouts inesperados durante utilização ativa. Os tokens refresh têm agora validade de 7 dias (anteriormente 24 horas) reduzindo fricção para utilizadores frequentes. Adicionado mecanismo de revogação de tokens para logout seguro.
**Impacto:** Segurança e Usabilidade
**Métricas:** Redução de 78% em queixas de "sessão expirada durante utilização". Aumento de 23% no tempo médio de sessão ativa.
**Relacionado com:** Issue #145, Security Audit Item SA-12

#### Internacionalização de Conteúdos Dinâmicos
**Descrição:** Extensão do sistema de i18n para incluir conteúdos dinâmicos como nomes de categorias, mensagens de erro da API e notificações por email. Todos os textos do sistema estão agora disponíveis em Português, Inglês e Francês sem dependência de serviços externos de tradução para interface base.
**Impacto:** Usabilidade e Internacionalização
**Métricas:** Cobertura de tradução aumentou de 73% para 98% do conteúdo total do sistema.
**Relacionado com:** Issue #152

### Correções de Bugs

#### Bug #161: Erro ao Carregar Detalhes de Livro com Múltiplos Autores
**Problema:** Quando um livro tinha mais de 5 autores, a página de detalhes falhava ao carregar com erro "Cannot read property 'map' of undefined" devido a paginação incorreta da query de autores no backend.
**Solução:** Corrigida query SQL para utilizar GROUP_CONCAT sem limite de autores e ajustado parsing no frontend para lidar com listas longas através de scroll horizontal.
**Severidade:** Alta
**Componentes Afetados:** Backend (routes/books.js:487), Frontend (pages/LivroPage.tsx:234)
**Relacionado com:** Issue #161, Commit 772c976

#### Bug #154: Notificações de Email não Enviadas para Atrasos
**Problema:** O serviço de processamento de multas executava corretamente mas os emails de notificação de atraso não eram enviados devido a configuração incorreta do transport SMTP quando EMAIL_SECURE estava definido como string "true" em vez de boolean.
**Solução:** Corrigido parsing de variáveis de ambiente boolean no fineService.js e adicionada validação de configuração ao iniciar o serviço.
**Severidade:** Crítica
**Componentes Afetados:** Backend (services/fineService.js:78-92)
**Relacionado com:** Issue #154, Hotfix Commit a8f9c21

#### Bug #147: Filtros de Pesquisa não Persistem após Navegação
**Problema:** Ao clicar num livro dos resultados de pesquisa e depois voltar atrás, os filtros aplicados eram perdidos obrigando o utilizador a reconfigurar toda a pesquisa.
**Solução:** Implementado estado persistente de filtros usando URL query parameters e sessionStorage. Os filtros são agora parte do URL permitindo também partilhar links de pesquisas específicas.
**Severidade:** Média
**Componentes Afetados:** Frontend (components/SearchFilters.tsx, pages/CatalogoPage.tsx)
**Relacionado com:** Issue #147, Commit 091166f

#### Bug #139: Validação de ISBN Rejeitava ISBN-13 Válidos
**Problema:** A validação de ISBN no formulário de adição de livros rejeitava alguns ISBN-13 válidos que continham o dígito de verificação "X" quando interpretado incorretamente.
**Solução:** Atualizada função de validação para suportar corretamente tanto ISBN-10 como ISBN-13 seguindo algoritmo oficial de verificação. Adicionados testes unitários para casos limite.
**Severidade:** Média
**Componentes Afetados:** Backend (middleware/validators.js:145-178)
**Relacionado com:** Issue #139, Commit c4d8e33

### Alterações Técnicas e Dependências

#### Atualizações de Dependências
- React: 18.2.0 → 18.3.1 - Correções de segurança e melhorias de performance
- React Router DOM: 6.20.0 → 7.9.5 - Suporte melhorado para data loading e error boundaries
- Vite: 5.0.8 → 7.0.0 - Build otimizado e suporte para CSS modules melhorado
- Express: 4.18.2 (mantido) - Versão estável sem necessidade de atualização
- mysql2: 3.6.5 (mantido) - Versão estável sem vulnerabilidades conhecidas

#### Alterações de Configuração
- Nova variável de ambiente `JWT_REFRESH_EXPIRES_IN` (default: 7d) - Permite configurar validade de refresh tokens
- Variável `EMAIL_SECURE` agora aceita valores boolean, "true"/"false" strings, ou 0/1
- Adicionada variável opcional `ENABLE_ACCESSIBILITY_FEATURES` (default: true)

Ação necessária: Administradores devem adicionar `JWT_REFRESH_EXPIRES_IN=7d` aos ficheiros `.env` de todos os ambientes durante atualização.

#### Migrações de Base de Dados
- Criada tabela `course_requirements` com colunas: id, professor_id, book_id, course_name, course_code, semester, academic_year, required_copies, is_mandatory, notes, status, created_at, updated_at
- Adicionados índices em (professor_id, book_id, status, academic_year+semester) para performance de queries
- Adicionadas foreign keys com CASCADE para manter integridade referencial

Script de migração: `sprintd/migrations/migration-v1.1.0.sql`
Script de rollback: `sprintd/database-rollbacks/rollback-v1.1.0.sql`

#### Alterações de API
- Novos endpoints:
  - `POST /api/course-requirements` - Criar requisito de curso
  - `GET /api/course-requirements/my-requirements` - Listar requisitos do professor autenticado
  - `GET /api/course-requirements/by-course/:courseCode` - Consultar bibliografia por código de curso
  - `PUT /api/course-requirements/:id/approve` - Aprovar requisito (bibliotecários)
  - `PUT /api/course-requirements/:id/reject` - Rejeitar requisito (bibliotecários)
- Endpoints modificados:
  - `GET /api/books` - Agora aceita parâmetro `courseCode` para filtrar por requisitos de curso
  - `POST /api/auth/refresh` - Response alterado para incluir user object atualizado
- Sem breaking changes nesta versão

### Problemas Conhecidos

#### Visualizador de PDF não Funciona no Safari iOS < 14
**Descrição:** O componente de visualização de PDFs inline utiliza funcionalidades de embed que não são totalmente suportadas em versões antigas do Safari para iOS. Utilizadores com iOS 13 ou inferior veem apenas um link de download em vez do visualizador incorporado.
**Impacto:** Aproximadamente 3% dos utilizadores móveis (baseado em analytics). Funcionalidade de leitura permanece acessível via download.
**Workaround:** Utilizadores podem descarregar o PDF e abrir na aplicação nativa de leitura do iOS. Alternativamente, aceder via browser Chrome ou Firefox no iOS.
**Planeamento:** Planeada implementação de visualizador alternativo baseado em canvas para versão 1.2.0.
**Tracking:** Issue #173

#### Performance Degradada em Pesquisas com Mais de 5 Filtros Simultâneos
**Descrição:** Queries à base de dados que combinam mais de 5 filtros diferentes (categoria + idioma + ano + disponibilidade + tipo) podem demorar 2-3 segundos em catálogos com mais de 50.000 livros.
**Impacto:** Baixo - cenário raro. Apenas 0.8% das pesquisas utilizam mais de 5 filtros simultaneamente.
**Workaround:** Utilizar menos filtros ou pesquisa por texto em vez de filtros muito específicos.
**Planeamento:** Otimização de índices compostos planeada para versão 1.2.0 após análise de query patterns em produção.
**Tracking:** Issue #178

### Requisitos e Compatibilidade

**Requisitos Mínimos Alterados:**
- Node.js: 16+ → 18+ (Node.js 16 atingiu end-of-life, migração obrigatória)
- MySQL: 8.0+ (sem alteração)
- Navegadores: Versões mínimas aumentadas devido a dependências de React Router 7

**Compatibilidade:**
- Navegadores Suportados: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- Dispositivos Móveis: iOS 14+, Android 10+ (anteriormente iOS 13+)
- Compatibilidade com Versões Anteriores: Sim - Migração de v1.0.x para v1.1.0 é totalmente compatível. Dados existentes são preservados.

### Instruções de Atualização

**Para Ambiente de Desenvolvimento:**
1. Executar `git pull origin main`
2. Executar `cd isla-gaia-backend && npm install`
3. Executar `cd ../isla-gaia-frontend && npm install`
4. Adicionar `JWT_REFRESH_EXPIRES_IN=7d` ao ficheiro `.env` do backend
5. Aplicar migração: `mysql -u biblioteca_user -p biblioteca_universitaria < sprintd/migrations/migration-v1.1.0.sql`
6. Reiniciar backend e frontend

**Para Ambiente de Produção:**
1. Consultar guia completo em: `sprintd/deployment-guide.md`
2. Executar backup completo da base de dados antes de iniciar
3. Tempo estimado de downtime: 10-15 minutos

**Validações Pós-Atualização:**
- [ ] Health check retorna status 200
- [ ] Login funciona corretamente
- [ ] Pesquisa de catálogo funciona com novos filtros
- [ ] Professor consegue criar requisito de curso
- [ ] Bibliotecário consegue aprovar/rejeitar requisitos
- [ ] Controlos de acessibilidade funcionam e persistem preferências
- [ ] Envio de emails testado (password reset)
- [ ] Logs não apresentam erros relacionados com migrações

### Documentação Atualizada

**Documentos Criados/Modificados:**
- README.md - Atualizada secção de requisitos de sistema (Node.js 18+)
- tests/TESTS-GUIDE.md - Adicionados testes E2E para requisitos de curso
- Novo ficheiro: docs/ACCESSIBILITY.md - Guia de acessibilidade e conformidade WCAG
- sprintd/deployment-guide.md - Atualizado com procedimentos de migração v1.1.0

**Onde Encontrar:**
- Documentação Técnica: README.md na raiz do projeto
- Guias de Sprint: Pasta `sprintd/`
- Testes: tests/TESTS-GUIDE.md

### Contribuidores

**Desenvolvimento:**
- Equipa de Desenvolvimento ISLA GAIA - Implementação de funcionalidades core
- Contribuidores externos - Melhorias de acessibilidade e i18n

**Testes e QA:**
- Equipa de Testes ISLA GAIA - Execução de testes E2E e validação de requisitos
- Beta testers da comunidade académica - Feedback de usabilidade

**Gestão de Projeto:**
- Product Owner ISLA GAIA - Definição e priorização de funcionalidades

**Agradecimentos Especiais:**
- Comunidade de utilizadores pela participação em testes beta
- Bibliotecários do ISLA GAIA pelo feedback detalhado sobre requisitos de curso

### Informação de Suporte

**Reportar Problemas:**
- GitHub Issues: https://github.com/[ORGANIZACAO]/library-ISLAGaia/issues
- Email: suporte.biblioteca@islagaia.pt

**Recursos Adicionais:**
- Change Log Completo: `sprintd/change-log.md`
- Guia de Deployment: `sprintd/deployment-guide.md`
- Manual de Operações: `sprintd/operations-manual.md`
- Manual de Instalação: `sprintd/installation-manual.md`

---

**Preparado por:** Equipa de Desenvolvimento ISLA GAIA
**Revisto por:** Tech Lead e QA Lead
**Aprovado por:** Direção de Sistemas de Informação
**Data de Aprovação:** 2025-12-19
