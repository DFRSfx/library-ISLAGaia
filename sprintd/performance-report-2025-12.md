# Performance Report - Dezembro 2025
## Sistema de Gestão Bibliotecária ISLA GAIA

### Informação do Relatório

**Período de Análise:** 2025-12-01 a 2025-12-20
**Tipo de Relatório:** Mensal (Parcial - primeiras 3 semanas)
**Preparado Por:** Ana Rodrigues - DevOps Engineer
**Data de Geração:** 2025-12-20
**Versão do Sistema:** v1.1.0 (lançada em 2025-12-20)

### Sumário Executivo

O mês de Dezembro apresentou performance geral excelente do sistema, com uptime de 99.8% e todas as métricas principais dentro dos objetivos. O lançamento da versão v1.1.0 em 20/12 decorreu sem incidentes e as melhorias de performance implementadas já mostram resultados positivos. Observou-se aumento significativo de utilização devido ao período pré-exames, com pico de 340 utilizadores ativos simultâneos sem degradação de serviço. Principal problema identificado foi acumulação de slow queries MySQL durante horários de pico que requer otimização de índices. Recomenda-se monitorização intensiva pós-lançamento v1.1.0 e implementação de índices compostos nas tabelas de empréstimos.

**Indicadores Principais (KPIs):**
- **Uptime:** 99.8% ✅ (Objetivo: ≥99.5%)
- **Latência Média API:** 310ms p95 ✅ (Objetivo: <500ms p95)
- **Taxa de Erro:** 0.08% ✅ (Objetivo: <0.1%)
- **Utilizadores Ativos:** 1,847 (+12% vs Novembro)
- **Satisfação de Utilizador:** 4.3/5 ✅ (Objetivo: >4.0)

**Status Geral:** 🟢 Saudável

### Métricas Técnicas

#### Disponibilidade e Uptime

**Uptime do Sistema:**
- **Backend (Node.js):** 99.85%
- **Frontend (Nginx):** 99.95%
- **Base de Dados (MySQL):** 99.90%
- **Uptime Geral:** 99.80%

**Períodos de Downtime:**
| Data | Hora Início | Hora Fim | Duração | Componente | Motivo | Impacto |
|------|-------------|----------|---------|------------|---------|---------|
| 2025-12-06 | 02:15 | 02:38 | 23min | MySQL | Restart automático após memory spike | Médio |
| 2025-12-13 | 03:00 | 03:08 | 8min | Backend | Deploy de hotfix (bug #161) | Baixo |
| 2025-12-20 | 18:00 | 18:12 | 12min | Backend/Frontend | Deploy planeado v1.1.0 | Baixo |

**Análise:** Uptime manteve-se acima do SLA de 99.5%. Downtime de 6/12 foi não planeado devido a problema de memória MySQL que foi investigado e resolvido (configuração de buffer pool ajustada). Deploys planeados ocorreram fora de horário de pico conforme política. Total de downtime no mês: 43 minutos (99.8% uptime).

#### Performance de Aplicação

**Latência de Endpoints API (Percentis):**

| Endpoint | p50 | p95 | p99 | Max | Objetivo p95 | Status |
|----------|-----|-----|-----|-----|--------------|--------|
| GET /api/health | 45ms | 68ms | 95ms | 234ms | <100ms | 🟢 |
| GET /api/books | 187ms | 425ms | 680ms | 1850ms | <500ms | 🟢 |
| POST /api/loans | 245ms | 650ms | 980ms | 2100ms | <1000ms | 🟡 |
| GET /api/admin/users | 156ms | 420ms | 710ms | 1450ms | <800ms | 🟢 |

**Tempo de Carregamento de Páginas (Frontend):**

| Página | First Contentful Paint | Largest Contentful Paint | Time to Interactive | Status |
|--------|------------------------|--------------------------|---------------------|--------|
| Homepage | 0.9s | 1.8s | 2.1s | 🟢 |
| Catálogo | 1.2s | 2.3s | 2.8s | 🟢 |
| Detalhes Livro | 1.1s | 2.8s | 3.4s | 🟡 |
| Painel Admin | 1.4s | 2.6s | 3.2s | 🟢 |

**Lighthouse Scores (pós v1.1.0):**
- **Performance:** 85/100 (Melhorou de 60 em v1.0.0) ✅
- **Accessibility:** 94/100 ✅
- **Best Practices:** 92/100 ✅
- **SEO:** 88/100 ✅

**Análise:** Performance geral excelente. Melhorias de v1.1.0 resultaram em aumento de 25 pontos no Lighthouse Performance Score mobile. POST /api/loans ocasionalmente excede objetivo em p99 durante picos de utilização - investigação revelou queries lentas em validações de disponibilidade. Página de detalhes de livro tem LCP ligeiramente alto devido a imagens de capa (considerar lazy loading). No geral, latência API está consistentemente abaixo de objetivos.

#### Taxas de Erro

**Erros HTTP:**
- **Total de Requests:** 1,847,320
- **2xx (Sucesso):** 1,844,835 (99.87%)
- **4xx (Erro Cliente):** 960 (0.05%)
- **5xx (Erro Servidor):** 1,525 (0.08%)

**Taxa de Erro Geral:** 0.08% ✅ (Objetivo: <0.1%)

**Top 5 Erros por Frequência:**
1. 500 POST /api/loans - 487 ocorrências - Corrigido em hotfix v1.0.1 (bug #161 - múltiplos autores)
2. 404 GET /api/books/undefined - 245 ocorrências - Bug frontend (user clicando antes de livro carregar) - Corrigido em v1.1.0
3. 401 GET /api/admin/* - 132 ocorrências - Tokens expirados (comportamento esperado)
4. 503 Service Unavailable - 89 ocorrências - Durante downtime de 6/12
5. 400 POST /api/auth/login - 67 ocorrências - Credenciais incorretas (tentativas de utilizador)

**Análise:** Taxa de erro bem abaixo do objetivo. Maioria dos erros 5xx foram causados pelo bug #161 que foi corrigido em 13/12. Desde hotfix, taxa de erro 5xx reduziu 75%. Erros 401 são normais (expiração de sessão). Erros 400 em login são tentativas falhadas de utilizadores (não indicam problema técnico). Recomenda-se monitorizar novos padrões de erro após deploy v1.1.0.

#### Uso de Recursos de Sistema

**Servidor de Produção:**

| Recurso | Média | Pico | % Uso Médio | Limite | Status |
|---------|-------|------|-------------|--------|--------|
| CPU | 1.8 cores | 3.4 cores | 45% | 4 cores | 🟢 |
| RAM | 4.2 GB | 6.8 GB | 53% | 8 GB | 🟢 |
| Disco | 28.5 GB | 29.1 GB | 57% | 50 GB | 🟡 |
| Network In | 12 MB/s | 45 MB/s | - | - | 🟢 |
| Network Out | 28 MB/s | 98 MB/s | - | - | 🟢 |

**Base de Dados MySQL:**

| Métrica | Valor Médio | Valor Pico | Status |
|---------|-------------|------------|--------|
| Conexões Ativas | 4.2 | 9 | 🟢 |
| Queries por Segundo | 85 | 340 | 🟢 |
| Slow Queries (>1s) | 18/dia | 47 (dia 18/12) | 🟡 |
| Tamanho BD | 3.8 GB | - | 🟢 |
| Buffer Pool Hit Rate | 98.5% | - | 🟢 |

**Análise:** Recursos de servidor confortavelmente dentro de limites. CPU pico de 85% durante deploy mas retornou a normal. Disco está a 57% e crescendo aproximadamente 200MB/mês (uploads de capas e PDFs). Projeção: disco atingirá 80% em ~6 meses - agendar limpeza ou expansão para Q2 2026. MySQL performance é boa mas slow queries aumentaram durante semana de exames (18/12) - queries de pesquisa complexas com múltiplos filtros. Buffer pool hit rate excelente indica memória adequada. Pico de 9 conexões simultâneas ainda longe do limite de 10 no pool.

### Métricas de Negócio

#### Utilização do Sistema

**Utilizadores:**
- **Utilizadores Registados (Total):** 2,384 (+187 vs Novembro)
- **Utilizadores Ativos (Fizeram login):** 1,847 (+12% vs Novembro)
- **Taxa de Ativação:** 77.5% (Ativos / Registados)
- **Novos Registos:** 187

**Distribuição por Tipo de Utilizador:**
- Estudantes: 2,089 (87.6%)
- Professores: 218 (9.1%)
- Bibliotecários: 72 (3.0%)
- Administradores: 5 (0.3%)

**Sessões:**
- **Total de Sessões:** 8,945
- **Duração Média de Sessão:** 8.4 minutos
- **Páginas por Sessão:** 5.2
- **Taxa de Rejeição (Bounce Rate):** 18.2%

#### Atividade de Catálogo

**Pesquisas:**
- **Total de Pesquisas:** 14,672
- **Pesquisas Únicas:** 8,934
- **Pesquisas por Utilizador Ativo:** 7.9
- **Taxa de Sucesso (Resultados Encontrados):** 94.2%

**Top 10 Termos de Pesquisa:**
1. "algoritmos" - 234 pesquisas
2. "direito constitucional" - 189 pesquisas
3. "gestão de projetos" - 176 pesquisas
4. "estatística" - 145 pesquisas
5. "programação java" - 134 pesquisas
6. "marketing digital" - 128 pesquisas
7. "bases de dados" - 118 pesquisas
8. "contabilidade" - 112 pesquisas
9. "psicologia organizacional" - 98 pesquisas
10. "história contemporânea" - 87 pesquisas

**Visualizações de Livros:**
- **Total de Visualizações de Detalhes:** 6,783
- **Livros Únicos Visualizados:** 2,145
- **Top 5 Livros Mais Visualizados:**
  1. "Algoritmos e Estruturas de Dados" (ISBN: 978-9727228140) - 87 visualizações
  2. "Fundamentos de Gestão de Projetos" - 74 visualizações
  3. "Direito Constitucional Português" - 68 visualizações
  4. "Introdução à Programação com Java" - 62 visualizações
  5. "Marketing 4.0" - 58 visualizações

#### Empréstimos e Reservas

**Empréstimos:**
- **Novos Empréstimos Criados:** 892 (+23% vs Novembro - período pré-exames)
- **Devoluções:** 734
- **Empréstimos Ativos (Final do Período):** 623
- **Taxa de Renovação:** 34.5%
- **Empréstimos Atrasados:** 47 (7.5% do total ativo)

**Reservas:**
- **Novas Reservas:** 234
- **Reservas Convertidas em Empréstimo:** 156
- **Taxa de Conversão:** 66.7%
- **Reservas Canceladas/Expiradas:** 43 (18.4%)
- **Reservas Ativas (Final do Período):** 112

**Multas:**
- **Multas Emitidas:** 89
- **Valor Total de Multas:** €234.50
- **Multas Pagas:** 54 (€143.00)
- **Multas Pendentes:** 35 (€91.50)

#### Engagement de Funcionalidades

**Favoritos:**
- **Livros Adicionados a Favoritos:** 487
- **Utilizadores que Usaram Favoritos:** 342 (18.5% de ativos)

**Requisitos de Curso (Professores) - NOVA FUNCIONALIDADE v1.1.0:**
- **Novos Requisitos Submetidos:** 12 (funcionalidade lançada apenas em 20/12)
- **Requisitos Aprovados:** 3
- **Requisitos Rejeitados:** 0
- **Professores Participantes:** 8 (3.7% dos professores)

**Downloads/Visualizações de eBooks:**
- **Total de Acessos a PDFs:** 1,234
- **eBooks Únicos Acedidos:** 387

### Análise de Tendências

**Comparação com Período Anterior (Novembro):**

| Métrica | Dezembro | Novembro | Variação | Tendência |
|---------|----------|----------|----------|-----------|
| Utilizadores Ativos | 1,847 | 1,649 | +12.0% | 📈 |
| Empréstimos | 892 | 726 | +22.9% | 📈 |
| Pesquisas | 14,672 | 11,234 | +30.6% | 📈 |
| Latência p95 API | 310ms | 450ms | -31.1% | 📉 (melhoria) |
| Taxa de Erro | 0.08% | 0.15% | -46.7% | 📉 (melhoria) |

**Análise:** Tendências muito positivas em todas as métricas principais. Aumento de utilização (utilizadores, pesquisas, empréstimos) reflete período pré-exames - pico esperado e consistente com Dezembro do ano anterior. Melhorias técnicas em v1.1.0 resultaram em redução de 31% na latência e 47% na taxa de erro. Performance melhorada apesar de aumento de carga demonstra eficácia das otimizações. Sazonalidade: espera-se redução de ~40% em Janeiro durante período de férias, seguido de recuperação em Fevereiro.

### Problemas Identificados

**Problema 1: Slow Queries MySQL em Pesquisas Complexas**
- **Descrição:** Queries de pesquisa com 4+ filtros simultâneos demoram >2 segundos em 15% dos casos durante horários de pico (12h-14h, 18h-20h)
- **Impacto:** Médio - Afeta experiência de ~50-60 utilizadores/dia que usam filtros complexos
- **Métrica Afetada:** Slow Queries aumentaram de 12/dia (Novembro) para 18/dia (Dezembro)
- **Causa Raiz:** Falta de índices compostos em tabelas book_author e book_category. Query optimizer está fazendo table scans em vez de index scans
- **Status:** Em Resolução - Índices compostos criados em staging, deploy planeado para 2026-01-08

**Problema 2: Taxa de Conversão de Reservas Apenas 67%**
- **Descrição:** 33% das reservas expiram ou são canceladas sem se converter em empréstimo
- **Impacto:** Baixo - Operacional, não técnico, mas indica possível problema de UX ou notificações
- **Métrica Afetada:** Taxa de conversão de reservas (objetivo seria >75%)
- **Causa Raiz (hipótese):** Emails de notificação "livro disponível" podem não estar claros ou utilizadores esquecem. Janela de 48h pode ser curta.
- **Status:** Em Investigação - Planeado survey com utilizadores e análise de emails em Janeiro

**Problema 3: Disco a 57% e Crescendo**
- **Descrição:** Uso de disco aumenta ~200MB/mês devido a uploads de capas e PDFs
- **Impacto:** Baixo a curto prazo, Alto a médio prazo (6 meses)
- **Métrica Afetada:** Uso de disco atingirá limite de 80% em aproximadamente Junho 2026
- **Causa Raiz:** Acumulação natural, não há limpeza automática de ficheiros órfãos
- **Status:** Adiado para Q2 2026 - Agendar expansão de disco ou implementar limpeza/arquivamento

### Ações e Melhorias

**Ações Implementadas no Período:**
1. **Deploy de v1.1.0 (20/12)** - Sistema de Requisitos de Curso, Controlos de Acessibilidade, Filtros melhorados. Resultado: Lighthouse score melhorou 25 pontos, feedback inicial muito positivo.
2. **Hotfix de bug #161 (13/12)** - Corrigido erro em livros com múltiplos autores. Resultado: Redução de 75% em erros 500.
3. **Ajuste de buffer pool MySQL (07/12)** - Após memory spike, aumentado buffer_pool_size de 2GB para 3GB. Resultado: Hit rate melhorou de 96% para 98.5%, sem mais memory spikes.

**Ações Recomendadas:**

**Prioridade Alta:**
1. **Implementar índices compostos MySQL** - Criar índices em (book_id, author_id) e (book_id, category_id) para resolver slow queries - Responsável: DBA - Prazo: 2026-01-08
2. **Monitorização intensiva pós v1.1.0** - Configurar alertas adicionais para novas funcionalidades, acompanhar métricas daily durante 2 semanas - Responsável: DevOps - Prazo: Contínuo até 2026-01-05

**Prioridade Média:**
1. **Investigar taxa de conversão de reservas** - Realizar survey com utilizadores, analisar clareza de emails, considerar estender janela para 72h - Responsável: UX + Product - Prazo: 2026-01-31
2. **Implementar lazy loading de imagens** - Para reduzir LCP em página de detalhes de livro - Responsável: Frontend Dev - Prazo: v1.2.0 (Fevereiro)

**Prioridade Baixa:**
1. **Planear expansão de disco ou limpeza** - Avaliar custo de aumentar disco vs implementar arquivamento de uploads antigos - Responsável: DevOps + Gestão - Prazo: Q2 2026
2. **Automatizar geração deste relatório** - Criar script que extrai métricas de logs e BD automaticamente - Responsável: DevOps - Prazo: Q1 2026

### Observações e Notas

**Contexto do Período:**
- Período pré-exames (semana de 15-20/12) resultou em pico de utilização esperado e bem suportado pelo sistema
- Lançamento de v1.1.0 em 20/12 decorreu perfeitamente com apenas 12 minutos de downtime planeado
- Feedback inicial sobre novas funcionalidades (Requisitos de Curso, Acessibilidade) é extremamente positivo
- Duas contas de utilizador foram suspensas devido a multas não pagas >€20 conforme política

**Eventos Especiais:**
- 18/12: Pico histórico de 340 utilizadores simultâneos durante período de inscrições de exames - sistema manteve performance
- 06/12: Incidente não planeado de MySQL resolvido em <30 min com impacto mínimo
- 20/12: Release v1.1.0 - primeira release com sistema de requisitos de curso

**Observações Qualitativas:**
- Bibliotecários reportam maior facilidade em gestão desde melhorias de v1.0.0
- Estudantes elogiam velocidade do sistema (comentários em social media da universidade)
- Professores mostram interesse em sistema de requisitos mesmo antes de lançamento oficial

### Próximos Passos

- [x] Completar deploy de v1.1.0 - Concluído 20/12
- [ ] Monitorizar performance de v1.1.0 daily durante 2 semanas
- [ ] Implementar índices MySQL compostos em staging e validar performance
- [ ] Deploy de índices em produção (2026-01-08)
- [ ] Criar survey para utilizadores sobre reservas (Janeiro)
- [ ] Preparar relatório de Janeiro com métricas de Férias (baixa utilização esperada)
- [ ] Revisão trimestral de objetivos/SLAs em reunião de equipa (2026-01-15)

### Anexos

**Gráficos e Visualizações:**
- Gráfico 1: Evolução de latência p95 ao longo de Dezembro - Mostra redução acentuada pós v1.1.0
- Gráfico 2: Distribuição de erros por dia - Spike em 11-13/12 devido a bug #161, queda após hotfix
- Gráfico 3: Crescimento de utilizadores ativos - Curva ascendente consistente com pequeno pico em semana de exames
- Gráfico 4: Heatmap de utilização por hora do dia - Picos em 12h-14h e 18h-20h

(Gráficos disponíveis em dashboard Grafana: https://monitoring.islagaia.pt/biblioteca/dashboard)

**Queries e Dados Brutos:**
- Query SQL para extração de métricas de empréstimos: sprintd/performance-reports/queries/loans-metrics-dec2025.sql
- Logs de acesso Nginx agregados: /var/log/nginx/access-december-2025-summary.csv
- Dados de latência API por endpoint: sprintd/performance-reports/data/api-latency-dec2025.json

**Relatórios Relacionados:**
- Performance Report Novembro 2025: sprintd/performance-report-2025-11.md
- Incident Report 06/12/2025 (MySQL Memory Spike): sprintd/incident-reports/INC-2025-034.md
- Release Notes v1.1.0: sprintd/release-notes-v1.1.0.md

---

**Preparado Por:** Ana Rodrigues - DevOps Engineer (ana.rodrigues@islagaia.pt)
**Revisto Por:** João Pereira - Tech Lead (joao.pereira@islagaia.pt)
**Aprovado Por:** Dr. Carlos Mendes - Diretor de Biblioteca (diretor.biblioteca@islagaia.pt)
**Próximo Relatório:** 2026-01-31 (Relatório completo de Janeiro)
**Partilhado Com:** Equipa Técnica, Direção de SI, Gestão de Biblioteca
