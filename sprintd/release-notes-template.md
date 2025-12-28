# Notas de Lançamento - Template
## Sistema de Gestão Bibliotecária ISLA GAIA

### Informação da Release

**Versão:** [Número da versão seguindo semantic versioning, ex: 1.2.0]
**Data de Lançamento:** [AAAA-MM-DD]
**Responsável pela Release:** [Nome e email do responsável]
**Tipo de Release:** [Major / Minor / Patch / Hotfix]
**Branch de Origem:** [Nome da branch, ex: main, release/1.2.0]
**Commit SHA:** [Hash do commit principal desta release]

### Resumo Executivo

[Parágrafo resumido descrevendo o objetivo principal desta release. Responder às questões: Qual o foco desta versão? Que problemas resolve? Que valor acrescenta aos utilizadores?]

### Novas Funcionalidades

#### [Nome da Funcionalidade 1]
**Descrição:** [Descrição detalhada da funcionalidade, como funciona e para que serve]
**Utilizadores Afetados:** [Quem beneficia: Todos / Estudantes / Professores / Bibliotecários / Administradores]
**Como Usar:** [Instruções breves de como aceder e utilizar a nova funcionalidade]
**Relacionado com:** [Issue #XXX, User Story #YYY]

#### [Nome da Funcionalidade 2]
**Descrição:** [Descrição detalhada]
**Utilizadores Afetados:** [Perfil]
**Como Usar:** [Instruções]
**Relacionado com:** [Referências]

### Melhorias e Otimizações

#### [Nome da Melhoria 1]
**Descrição:** [O que foi melhorado e qual o impacto esperado]
**Impacto:** [Performance / Usabilidade / Segurança / Acessibilidade]
**Métricas:** [Se aplicável, indicar melhorias mensuráveis, ex: "Redução de 40% no tempo de carregamento do catálogo"]
**Relacionado com:** [Issue #XXX]

#### [Nome da Melhoria 2]
**Descrição:** [Descrição detalhada]
**Impacto:** [Categoria]
**Métricas:** [Dados quantitativos se disponíveis]
**Relacionado com:** [Referências]

### Correções de Bugs

#### Bug #[Número]: [Título Resumido do Bug]
**Problema:** [Descrição do comportamento incorreto antes da correção]
**Solução:** [Descrição da correção implementada]
**Severidade:** [Crítica / Alta / Média / Baixa]
**Componentes Afetados:** [Backend / Frontend / Base de Dados / API]
**Relacionado com:** [Issue #XXX, Commit SHA]

#### Bug #[Número]: [Título Resumido]
**Problema:** [Descrição]
**Solução:** [Como foi corrigido]
**Severidade:** [Nível]
**Componentes Afetados:** [Módulos]
**Relacionado com:** [Referências]

### Alterações Técnicas e Dependências

#### Atualizações de Dependências
- [Nome da biblioteca]: [versão antiga] → [versão nova] - [Razão da atualização]
- [Nome da biblioteca]: [versão antiga] → [versão nova] - [Razão]

#### Alterações de Configuração
- [Descrição de alterações em ficheiros de configuração, variáveis de ambiente adicionadas/removidas/modificadas]
- [Ações necessárias pelos administradores de sistema]

#### Migrações de Base de Dados
- [Descrição de alterações no schema: tabelas adicionadas, colunas modificadas, índices criados]
- [Script de migração: sprintd/migrations/migration-[versão].sql]
- [Script de rollback: sprintd/database-rollbacks/rollback-[versão].sql]

#### Alterações de API
- [Endpoints adicionados, modificados ou descontinuados]
- [Alterações em contratos de API que possam afetar integrações]
- [Breaking changes marcados claramente com ⚠️]

### Problemas Conhecidos

#### [Título do Problema 1]
**Descrição:** [Descrição do problema conhecido que não foi resolvido nesta release]
**Impacto:** [Quem é afetado e com que frequência]
**Workaround:** [Solução temporária se existir]
**Planeamento:** [Quando será resolvido, ex: "Planeado para versão 1.3.0"]
**Tracking:** [Issue #XXX]

#### [Título do Problema 2]
**Descrição:** [Descrição]
**Impacto:** [Severidade e âmbito]
**Workaround:** [Solução alternativa]
**Planeamento:** [Previsão de resolução]
**Tracking:** [Referência]

### Requisitos e Compatibilidade

**Requisitos Mínimos Alterados:**
- [Indicar se houve alterações nos requisitos de sistema, por exemplo: "Requer agora Node.js 18+ (anteriormente 16+)"]
- [Alterações em versões de base de dados, browsers suportados, etc.]

**Compatibilidade:**
- Navegadores Suportados: [Chrome 90+, Firefox 88+, Safari 14+, Edge 90+]
- Dispositivos Móveis: [iOS 14+, Android 10+]
- Compatibilidade com Versões Anteriores: [Sim / Não / Parcial - com detalhes]

### Instruções de Atualização

**Para Ambiente de Desenvolvimento:**
1. [Passo a passo para atualizar ambiente local]
2. [Exemplo: git pull, npm install, executar migrações]

**Para Ambiente de Produção:**
1. [Referência ao Deployment Guide: sprintd/deployment-guide.md]
2. [Destacar passos específicos desta release se aplicável]
3. [Tempo estimado de downtime]

**Validações Pós-Atualização:**
- [ ] [Checklist de validações específicas desta release]
- [ ] [Testes funcionais a executar]
- [ ] [Verificações de performance]

### Documentação Atualizada

**Documentos Criados/Modificados:**
- [Lista de ficheiros de documentação afetados por esta release]
- [Exemplo: Manual do Utilizador - Secção de Requisitos de Curso (novo)]
- [README.md - Atualizada secção de instalação]

**Onde Encontrar:**
- Documentação Técnica: [Link ou caminho]
- Manual do Utilizador: [Link ou caminho]
- API Documentation: [Link ou caminho]

### Contribuidores

**Desenvolvimento:**
- [Nome do Desenvolvedor 1] - [Principais contribuições]
- [Nome do Desenvolvedor 2] - [Principais contribuições]

**Testes e QA:**
- [Nome do Tester 1]
- [Nome do Tester 2]

**Gestão de Projeto:**
- [Nome do Product Owner/Scrum Master]

**Agradecimentos Especiais:**
- [Reconhecimento a contribuidores externos, beta testers, etc.]

### Informação de Suporte

**Reportar Problemas:**
- GitHub Issues: [URL do repositório]
- Email: [suporte.biblioteca@islagaia.pt]

**Recursos Adicionais:**
- Change Log Completo: sprintd/change-log.md
- Guia de Deployment: sprintd/deployment-guide.md
- Manual de Operações: sprintd/operations-manual.md

---

**Preparado por:** [Nome]
**Revisto por:** [Nome do revisor técnico]
**Aprovado por:** [Nome do responsável final]
**Data de Aprovação:** [AAAA-MM-DD]
