# Performance Report Template
## Sistema de Gestão Bibliotecária ISLA GAIA

### Informação do Relatório

**Período de Análise:** [Data Início] a [Data Fim] _(exemplo: 2025-11-01 a 2025-11-30)_
**Tipo de Relatório:** [Semanal / Mensal / Trimestral / Anual]
**Preparado Por:** [Nome e função]
**Data de Geração:** [AAAA-MM-DD]
**Versão do Sistema:** [Exemplo: v1.1.0]

### Sumário Executivo

[Parágrafo resumido (3-5 frases) destacando principais descobertas do período. Incluir: estado geral do sistema, principais métricas de sucesso, problemas identificados e ações recomendadas.]

**Indicadores Principais (KPIs):**
- **Uptime:** [Percentagem] (Objetivo: ≥99.5%)
- **Latência Média API:** [ms] (Objetivo: <500ms p95)
- **Taxa de Erro:** [Percentagem] (Objetivo: <0.1%)
- **Utilizadores Ativos:** [Número] (Variação: [+/-X%] vs período anterior)
- **Satisfação de Utilizador:** [Score/5] (Objetivo: >4.0)

**Status Geral:** 🟢 Saudável / 🟡 Atenção Necessária / 🔴 Crítico

### Métricas Técnicas

#### Disponibilidade e Uptime

**Uptime do Sistema:**
- **Backend (Node.js):** [XX.XX%]
- **Frontend (Nginx):** [XX.XX%]
- **Base de Dados (MySQL):** [XX.XX%]
- **Uptime Geral:** [XX.XX%]

**Períodos de Downtime:**
| Data | Hora Início | Hora Fim | Duração | Componente | Motivo | Impacto |
|------|-------------|----------|---------|------------|---------|---------|
| [AAAA-MM-DD] | [HH:MM] | [HH:MM] | [Xmin] | [Backend] | [Deploy planeado] | [Baixo] |
| [AAAA-MM-DD] | [HH:MM] | [HH:MM] | [Xmin] | [MySQL] | [Reinício não planeado] | [Médio] |

**Análise:** [Comentário sobre uptime. Está dentro do SLA? Se houve downtime, foi planeado ou emergência? Que medidas foram tomadas?]

#### Performance de Aplicação

**Latência de Endpoints API (Percentis):**

| Endpoint | p50 | p95 | p99 | Max | Objetivo p95 | Status |
|----------|-----|-----|-----|-----|--------------|--------|
| GET /api/health | [Xms] | [Xms] | [Xms] | [Xms] | <100ms | 🟢 |
| GET /api/books | [Xms] | [Xms] | [Xms] | [Xms] | <500ms | 🟢 |
| POST /api/loans | [Xms] | [Xms] | [Xms] | [Xms] | <1000ms | 🟡 |
| GET /api/admin/users | [Xms] | [Xms] | [Xms] | [Xms] | <800ms | 🟢 |

**Tempo de Carregamento de Páginas (Frontend):**

| Página | First Contentful Paint | Largest Contentful Paint | Time to Interactive | Status |
|--------|------------------------|--------------------------|---------------------|--------|
| Homepage | [Xs] | [Xs] | [Xs] | 🟢 |
| Catálogo | [Xs] | [Xs] | [Xs] | 🟢 |
| Detalhes Livro | [Xs] | [Xs] | [Xs] | 🟡 |
| Painel Admin | [Xs] | [Xs] | [Xs] | 🟢 |

**Lighthouse Scores:**
- **Performance:** [Score/100] (Objetivo: >85)
- **Accessibility:** [Score/100] (Objetivo: >90)
- **Best Practices:** [Score/100] (Objetivo: >90)
- **SEO:** [Score/100] (Objetivo: >85)

**Análise:** [Comentário sobre performance. Endpoints lentos? Páginas com problemas? Regressões ou melhorias vs período anterior?]

#### Taxas de Erro

**Erros HTTP:**
- **Total de Requests:** [Número]
- **2xx (Sucesso):** [Número] ([XX.XX%])
- **4xx (Erro Cliente):** [Número] ([XX.XX%])
- **5xx (Erro Servidor):** [Número] ([XX.XX%])

**Taxa de Erro Geral:** [XX.XX%] (Objetivo: <0.1%)

**Top 5 Erros por Frequência:**
1. [Código Error / Endpoint] - [Número ocorrências] - [Causa/Status]
2. [Código Error / Endpoint] - [Número ocorrências] - [Causa/Status]
3. [Código Error / Endpoint] - [Número ocorrências] - [Causa/Status]
4. [Código Error / Endpoint] - [Número ocorrências] - [Causa/Status]
5. [Código Error / Endpoint] - [Número ocorrências] - [Causa/Status]

**Análise:** [Comentário sobre erros. Há padrões? Erros estão a aumentar? Ações corretivas implementadas ou planeadas?]

#### Uso de Recursos de Sistema

**Servidor de Produção:**

| Recurso | Média | Pico | % Uso Médio | Limite | Status |
|---------|-------|------|-------------|--------|--------|
| CPU | [X cores] | [X cores] | [XX%] | 4 cores | 🟢 |
| RAM | [X GB] | [X GB] | [XX%] | 8 GB | 🟢 |
| Disco | [X GB] | [X GB] | [XX%] | 50 GB | 🟡 |
| Network In | [X MB/s] | [X MB/s] | - | - | 🟢 |
| Network Out | [X MB/s] | [X MB/s] | - | - | 🟢 |

**Base de Dados MySQL:**

| Métrica | Valor Médio | Valor Pico | Status |
|---------|-------------|------------|--------|
| Conexões Ativas | [X] | [X] | 🟢 |
| Queries por Segundo | [X] | [X] | 🟢 |
| Slow Queries (>1s) | [X/dia] | - | 🟡 |
| Tamanho BD | [X GB] | - | 🟢 |
| Buffer Pool Hit Rate | [XX%] | - | 🟢 |

**Análise:** [Comentário sobre recursos. Há bottlenecks? Recursos próximos do limite? Necessidade de scaling?]

### Métricas de Negócio

#### Utilização do Sistema

**Utilizadores:**
- **Utilizadores Registados (Total):** [Número] (+[X] vs período anterior)
- **Utilizadores Ativos (Fizeram login):** [Número]
- **Taxa de Ativação:** [XX%] (Ativos / Registados)
- **Novos Registos:** [Número]

**Distribuição por Tipo de Utilizador:**
- Estudantes: [Número] ([XX%])
- Professores: [Número] ([XX%])
- Bibliotecários: [Número] ([XX%])
- Administradores: [Número] ([XX%])

**Sessões:**
- **Total de Sessões:** [Número]
- **Duração Média de Sessão:** [X minutos]
- **Páginas por Sessão:** [X.X]
- **Taxa de Rejeição (Bounce Rate):** [XX%]

#### Atividade de Catálogo

**Pesquisas:**
- **Total de Pesquisas:** [Número]
- **Pesquisas Únicas:** [Número]
- **Pesquisas por Utilizador Ativo:** [X.X]
- **Taxa de Sucesso (Resultados Encontrados):** [XX%]

**Top 10 Termos de Pesquisa:**
1. [Termo] - [Número pesquisas]
2. [Termo] - [Número pesquisas]
3. [Termo] - [Número pesquisas]
...

**Visualizações de Livros:**
- **Total de Visualizações de Detalhes:** [Número]
- **Livros Únicos Visualizados:** [Número]
- **Top 5 Livros Mais Visualizados:** [Lista]

#### Empréstimos e Reservas

**Empréstimos:**
- **Novos Empréstimos Criados:** [Número]
- **Devoluções:** [Número]
- **Empréstimos Ativos (Final do Período):** [Número]
- **Taxa de Renovação:** [XX%]
- **Empréstimos Atrasados:** [Número] ([XX%] do total ativo)

**Reservas:**
- **Novas Reservas:** [Número]
- **Reservas Convertidas em Empréstimo:** [Número]
- **Taxa de Conversão:** [XX%]
- **Reservas Canceladas/Expiradas:** [Número]
- **Reservas Ativas (Final do Período):** [Número]

**Multas:**
- **Multas Emitidas:** [Número]
- **Valor Total de Multas:** €[X.XX]
- **Multas Pagas:** [Número] (€[X.XX])
- **Multas Pendentes:** [Número] (€[X.XX])

#### Engagement de Funcionalidades

**Favoritos:**
- **Livros Adicionados a Favoritos:** [Número]
- **Utilizadores que Usaram Favoritos:** [Número] ([XX%] de ativos)

**Requisitos de Curso (Professores):**
- **Novos Requisitos Submetidos:** [Número]
- **Requisitos Aprovados:** [Número]
- **Requisitos Rejeitados:** [Número]
- **Professores Participantes:** [Número]

**Downloads/Visualizações de eBooks:**
- **Total de Acessos a PDFs:** [Número]
- **eBooks Únicos Acedidos:** [Número]

### Análise de Tendências

**Comparação com Período Anterior:**

| Métrica | Período Atual | Período Anterior | Variação | Tendência |
|---------|---------------|------------------|----------|-----------|
| Utilizadores Ativos | [X] | [X] | [+/-XX%] | 📈/📉/➡️ |
| Empréstimos | [X] | [X] | [+/-XX%] | 📈/📉/➡️ |
| Pesquisas | [X] | [X] | [+/-XX%] | 📈/📉/➡️ |
| Latência p95 API | [Xms] | [Xms] | [+/-XX%] | 📈/📉/➡️ |
| Taxa de Erro | [X%] | [X%] | [+/-XX%] | 📈/📉/➡️ |

**Análise:** [Comentário sobre tendências. Crescimento é sustentável? Métricas em deterioração? Sazonalidade (época de exames, férias)?]

### Problemas Identificados

**Problema 1:**
- **Descrição:** [Descrição do problema identificado através de métricas]
- **Impacto:** [Baixo / Médio / Alto]
- **Métrica Afetada:** [Qual métrica revela este problema]
- **Causa Raiz (se conhecida):** [Explicação]
- **Status:** [Em Investigação / Em Resolução / Resolvido / Adiado]

**Problema 2:**
...

### Ações e Melhorias

**Ações Implementadas no Período:**
1. [Ação 1] - [Resultado/Impacto observado]
2. [Ação 2] - [Resultado/Impacto observado]
3. [Ação 3] - [Resultado/Impacto observado]

**Ações Recomendadas:**

**Prioridade Alta:**
1. [Ação] - [Justificação] - [Responsável] - [Prazo]
2. [Ação] - [Justificação] - [Responsável] - [Prazo]

**Prioridade Média:**
1. [Ação] - [Justificação] - [Responsável] - [Prazo]

**Prioridade Baixa:**
1. [Ação] - [Justificação] - [Responsável] - [Prazo]

### Observações e Notas

[Secção livre para comentários adicionais, contexto relevante, eventos especiais no período (lançamento de features, campanhas, período de exames), ou qualquer informação que ajude a interpretar as métricas.]

### Próximos Passos

- [ ] Ação 1 a completar antes do próximo relatório
- [ ] Ação 2
- [ ] Ação 3
- [ ] Revisão de objetivos/SLAs se necessário
- [ ] Implementação de melhorias identificadas

### Anexos

**Gráficos e Visualizações:**
- [Link para dashboard Grafana ou screenshots]
- [Gráfico 1: Evolução de latência ao longo do mês]
- [Gráfico 2: Distribuição de erros por dia]
- [Gráfico 3: Crescimento de utilizadores]

**Queries e Dados Brutos:**
- [Link para queries SQL usadas para extrair métricas]
- [Ficheiro CSV com dados detalhados se aplicável]

**Relatórios Relacionados:**
- [Link para relatório do mês anterior para comparação]
- [Link para relatórios de incidentes do período]

---

**Preparado Por:** [Nome - Função]
**Revisto Por:** [Nome - Função] (se aplicável)
**Próximo Relatório:** [Data esperada]
**Template Version:** 1.0
