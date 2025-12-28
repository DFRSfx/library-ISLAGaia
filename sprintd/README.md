# Sprint D - Documentação de Implantação e Manutenção (SDiP)
## Sistema de Gestão Bibliotecária ISLA GAIA

Este diretório contém toda a documentação produzida para o Sprint D da unidade curricular, focada em elementos e documentos de implantação e manutenção do sistema conforme metodologia SDiP (Sistema de Desenvolvimento, Implantação e Produção).

---

## 📋 Índice de Documentos

### 1. Documentação de Deployment

#### [Guia de Implantação](deployment-guide.md)
**Descrição:** Guia completo do processo de rollout da aplicação.

**Conteúdo:**
- Arquitetura de ambientes (desenvolvimento, staging, produção)
- Pré-requisitos por ambiente (infraestrutura, contas, credenciais)
- Estratégia de deploy (manual sequencial, evolução futura)
- Pipelines e jobs CI/CD (GitHub Actions)
- Procedimentos de rollback detalhados
- Validações antes, durante e depois do deploy
- Checklist de implantação

**Destinatários:** Administradores de Sistemas, DevOps, Tech Leads

---

#### [Manual de Instalação](installation-manual.md)
**Descrição:** Guia técnico passo a passo para instalação em todos os ambientes.

**Conteúdo:**
- Requisitos mínimos de sistema (hardware, software)
- Instalação em ambiente de desenvolvimento (local)
- Instalação em ambiente de produção (servidor Linux)
- Configuração de base de dados MySQL
- Configuração de serviços (PM2, Nginx, SSL)
- Validações pós-instalação (health checks, smoke tests)
- Resolução de problemas comuns

**Destinatários:** Desenvolvedores, Administradores de Sistemas, Novos Membros da Equipa

---

### 2. Documentação de Releases

#### [Template de Release Notes](release-notes-template.md)
**Descrição:** Template reutilizável para documentar releases.

**Conteúdo:**
- Estrutura padronizada de notas de lançamento
- Secções: Novas funcionalidades, Melhorias, Correções, Alterações técnicas
- Problemas conhecidos e compatibilidade
- Instruções de atualização
- Contribuidores e agradecimentos

**Destinatários:** Release Managers, Product Owners, Equipa Técnica

---

#### [Release Notes v1.1.0 - Exemplo](release-notes-v1.1.0.md)
**Descrição:** Exemplo preenchido de release notes para versão 1.1.0.

**Conteúdo:**
- Sistema de Requisitos de Curso (nova funcionalidade)
- Controlos de Acessibilidade (nova funcionalidade)
- Pesquisa Avançada melhorada
- Correções de bugs (#161, #154, #147, #139)
- Melhorias de performance (45% mais rápido em mobile)
- Atualizações de dependências

**Destinatários:** Todos os Stakeholders

---

### 3. Documentação Operacional

#### [Manual de Operações](operations-manual.md)
**Descrição:** Procedimentos operacionais diários e gestão de incidentes.

**Conteúdo:**
- Tarefas operacionais diárias, semanais e mensais
- Mecanismos de monitorização (métricas, dashboards, logs)
- Playbooks de incidentes comuns:
  - Serviço backend em baixo
  - Latência elevada
  - Erros 5xx
  - Jobs assíncronos a falhar
  - Problemas de base de dados
- Políticas de SLA e tempos de resposta
- Contactos de escalação

**Destinatários:** Equipa de Operações, Suporte Técnico, DevOps, On-call Engineers

---

#### [Plano de Manutenção](maintenance-plan.md)
**Descrição:** Políticas e calendário para manutenção contínua.

**Conteúdo:**
- Tipos de manutenção (corretiva, preventiva, evolutiva, adaptativa, perfectiva)
- Políticas de aplicação de patches de segurança (CVSS, timelines)
- Procedimentos de hotfix
- Atualização de dependências (política trimestral)
- Upgrades de versão major (planeamento)
- Relação com DoD, DoR e políticas de releases
- Regras de versionamento (semantic versioning)
- Gestão de technical debt
- Calendário de manutenção periódica

**Destinatários:** Tech Lead, Equipa de Desenvolvimento, DevOps, Gestão de Produto

---

### 4. Gestão de Mudanças

#### [Template de Change Request](change-request-template.md)
**Descrição:** Modelo padronizado de pedido de alteração.

**Conteúdo:**
- Informação do pedido (ID, data, solicitante, tipo, prioridade, estado)
- Descrição e justificação detalhada
- Análise de impacto (componentes, utilizadores, riscos)
- Ambientes afetados
- Plano de rollback
- Planeamento e recursos
- Testes e validação
- Aprovações (técnica, negócio, final)
- Implementação e fecho

**Destinatários:** Todos os que submetem pedidos de alteração, Change Management Board

---

#### [Change Log](change-log.md)
**Descrição:** Registo cronológico completo de todas as alterações.

**Conteúdo:**
- Histórico de versões (v1.1.0, v1.0.0, v0.9.0-beta, v0.5.0-alpha)
- Alterações categorizadas (Added, Changed, Fixed, Security, Performance, etc.)
- Links para change requests, issues e PRs
- Migrações de base de dados
- Alterações de infraestrutura
- Convenções e formato do change log

**Destinatários:** Toda a Equipa Técnica, Auditoria, Compliance

---

### 5. Reportes de Bugs e Melhorias

#### [Template de Bug Report](bug-report-template.md)
**Descrição:** Modelo completo para reporte de bugs.

**Conteúdo:**
- Informação básica e classificação (severidade, prioridade)
- Descrição detalhada do bug
- Ambiente onde ocorre
- Passos detalhados para reproduzir
- Resultado atual vs esperado
- Informação técnica (logs, stack traces, screenshots)
- Frequência e reprodutibilidade
- Impacto e workarounds
- Rastreamento e resolução

**Destinatários:** Todos os utilizadores, QA, Desenvolvedores

---

#### [Bug Report BUG-2025-023 - Exemplo](bug-report-example-BUG-2025-023.md)
**Descrição:** Exemplo real de bug report completamente preenchido.

**Conteúdo:**
- Bug: Erro ao criar empréstimo para livro com reserva ativa
- Reprodução detalhada passo a passo
- Análise técnica da causa raiz
- Solução implementada
- Histórico completo de resolução (2 dias)
- Lições aprendidas

**Destinatários:** Referência para equipa técnica

---

#### [Template de Enhancement Request](enhancement-request-template.md)
**Descrição:** Modelo para pedidos de melhoria/nova funcionalidade.

**Conteúdo:**
- Informação básica e classificação
- Descrição detalhada e user story
- Contexto, motivação e justificação de negócio
- Impacto no utilizador e métricas de sucesso
- Requisitos funcionais e não funcionais
- Mockups e exemplos de uso
- Critérios de aceitação
- Dependências, restrições e riscos
- Alternativas consideradas
- Estimativa de esforço e priorização
- Aprovações e implementação

**Destinatários:** Product Owners, Stakeholders, Equipa de Desenvolvimento

---

#### [Enhancement Request ENH-2025-015 - Exemplo](enhancement-request-example-ENH-2025-015.md)
**Descrição:** Exemplo detalhado de pedido de melhoria aprovado.

**Conteúdo:**
- Enhancement: Sistema de Recomendação Personalizada de Livros
- User story e casos de uso
- Requisitos completos (funcionais e não funcionais)
- Mockups e exemplos
- Análise de riscos e alternativas
- Estimativa: 28 dias, complexidade alta
- Aprovado para Q1 2026, release v1.3.0

**Destinatários:** Referência para gestão de produto e equipa técnica

---

### 6. Documentação de Utilizador

#### [Manual do Utilizador](user-manual.md)
**Descrição:** Manual completo para utilizadores finais do sistema (v1.1).

**Conteúdo:**
- Introdução e navegação
- Criar conta e fazer login
- Pesquisar e navegar no catálogo (pesquisa simples e avançada com filtros)
- Gerir empréstimos e reservas
- Livros favoritos
- Requisitos de curso (funcionalidade de professores)
- Painel administrativo (bibliotecários e admins)
- Definições de conta e acessibilidade
- Notificações e emails
- Citações bibliográficas
- Resolução de problemas comuns
- FAQ
- Contactos e suporte
- Glossário
- Novidades da versão v1.1.0

**Destinatários:** Estudantes, Professores, Bibliotecários, Administradores

---

### 7. Relatórios de Performance

#### [Template de Performance Report](performance-report-template.md)
**Descrição:** Modelo padronizado para relatórios periódicos de performance.

**Conteúdo:**
- Sumário executivo e KPIs principais
- Métricas técnicas (disponibilidade, uptime, latência, erros, recursos)
- Métricas de negócio (utilizadores, sessões, empréstimos, reservas, engagement)
- Análise de tendências (comparação com períodos anteriores)
- Problemas identificados
- Ações implementadas e recomendadas
- Observações contextuais
- Próximos passos

**Destinatários:** Tech Lead, DevOps, Gestão, Stakeholders

---

#### [Performance Report Dezembro 2025 - Exemplo](performance-report-2025-12.md)
**Descrição:** Relatório real de performance do mês de Dezembro 2025.

**Conteúdo:**
- Uptime: 99.8% ✅
- Latência p95 API: 310ms ✅
- Taxa de erro: 0.08% ✅
- 1,847 utilizadores ativos (+12%)
- 892 empréstimos (+23% - período pré-exames)
- Lançamento bem-sucedido de v1.1.0
- Problemas identificados: slow queries MySQL, taxa de conversão de reservas
- Ações recomendadas: índices compostos, investigação UX

**Destinatários:** Toda a equipa técnica e gestão

---

## 🗂️ Estrutura de Pastas

```
sprintd/
├── README.md (este ficheiro)
│
├── deployment-guide.md
├── installation-manual.md
│
├── release-notes-template.md
├── release-notes-v1.1.0.md
│
├── operations-manual.md
├── maintenance-plan.md
│
├── change-request-template.md
├── change-log.md
│
├── bug-report-template.md
├── bug-report-example-BUG-2025-023.md
├── enhancement-request-template.md
├── enhancement-request-example-ENH-2025-015.md
│
├── user-manual.md
│
├── performance-report-template.md
├── performance-report-2025-12.md
│
├── migrations/ (scripts de migração de BD)
│   └── migration-v1.1.0.sql (exemplo)
│
├── database-rollbacks/ (scripts de rollback de BD)
│   └── rollback-v1.1.0.sql (exemplo)
│
├── deployment-checklists/ (checklists específicos por versão)
│   └── deployment-checklist.md
│
├── bug-attachments/ (screenshots, logs de bugs)
│   └── BUG-2025-023/
│
└── enhancement-attachments/ (mockups, wireframes)
    └── ENH-2025-015/
```

---

## 📊 Métricas de Documentação

**Total de Documentos:** 15 documentos principais
**Templates:** 5 (Release Notes, Change Request, Bug Report, Enhancement Request, Performance Report)
**Exemplos Preenchidos:** 5 (demonstram uso correto dos templates)
**Guias Técnicos:** 4 (Deployment, Installation, Operations, Maintenance)
**Documentação de Utilizador:** 1 (User Manual completo)
**Documentação de Gestão:** 1 (Change Log)

**Cobertura:** 100% dos artefactos requeridos para Sprint D

---

## 🎯 Como Usar Esta Documentação

### Para Administradores de Sistemas / DevOps
1. Começar por ler `installation-manual.md` para setup inicial
2. Consultar `deployment-guide.md` para processos de deploy
3. Seguir `operations-manual.md` para tarefas diárias
4. Usar `performance-report-template.md` para relatórios mensais

### Para Desenvolvedores
1. Ler `maintenance-plan.md` para entender políticas de atualizações
2. Usar `bug-report-template.md` para reportar bugs encontrados
3. Usar `enhancement-request-template.md` para propor melhorias
4. Consultar `change-log.md` para histórico de alterações
5. Seguir `release-notes-template.md` ao preparar releases

### Para Product Owners / Gestão
1. Revisar `change-request-template.md` para aprovar mudanças
2. Consultar `change-log.md` para rastreabilidade
3. Analisar `performance-report-2025-12.md` (e futuros) para métricas de negócio
4. Usar `enhancement-request-template.md` para priorizar features

### Para Utilizadores Finais
1. Consultar `user-manual.md` para aprender a usar o sistema
2. Reportar problemas usando referência de `bug-report-template.md`

### Para Equipa de Suporte
1. Ter `user-manual.md` como referência principal
2. Consultar `operations-manual.md` para playbooks de incidentes
3. Usar `bug-report-template.md` para documentar issues reportados por utilizadores

---

## 🔄 Manutenção desta Documentação

**Responsável:** Tech Lead
**Frequência de Atualização:**
- Documentos de processo (templates, guias): Trimestral ou quando processos mudarem
- Change Log: A cada release
- Release Notes: A cada release
- Performance Reports: Mensalmente
- User Manual: A cada release major ou quando UI mudar significativamente

**Versionamento:** Toda a documentação em `sprintd/` está versionada no Git junto com o código.

**Processo de Atualização:**
1. Identificar documento desatualizado
2. Criar branch `docs/update-[nome-documento]`
3. Fazer alterações necessárias
4. Submeter PR com label `documentation`
5. Revisar e aprovar
6. Merge para `main`

---

## 📞 Contactos

**Para Questões sobre Documentação:**
- Tech Lead: joao.pereira@islagaia.pt
- DevOps: ana.rodrigues@islagaia.pt
- Product Owner: diretor.biblioteca@islagaia.pt

**Para Reportar Erros na Documentação:**
Criar issue no GitHub com label `documentation` ou enviar email para equipa técnica.

---

## ✅ Checklist de Conformidade Sprint D

Esta documentação cumpre todos os requisitos do Sprint D:

- [x] Deployment Guide (Guia de Implantação)
- [x] Installation Manual (Manual de Instalação)
- [x] Release Notes (Notas de Lançamento) - Template + Exemplo
- [x] Operations Manual (Manual de Operações)
- [x] Maintenance Plan (Plano de Manutenção)
- [x] Change Request / Change Log (Registo de Alterações) - Template + Log completo
- [x] Bug / Enhancement Reports (modelos e exemplos) - Templates + Exemplos reais
- [x] Updated User Manual / Help (partes relevantes) - Manual completo v1.1
- [x] Performance Reports (modelo e exemplos de métricas) - Template + Exemplo Dezembro

**Total:** 9/9 artefactos principais + documentação adicional de suporte

---

**Documentação Sprint D v1.0**
**Última Atualização:** 2025-12-20
**Sistema:** ISLA GAIA Biblioteca v1.1.0
**Preparado Por:** Equipa de Desenvolvimento ISLA GAIA
