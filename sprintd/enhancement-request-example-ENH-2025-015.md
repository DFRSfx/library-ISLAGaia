# Enhancement Request - ENH-2025-015
## Sistema de Recomendação Personalizada de Livros

### Informação Básica

**Enhancement ID:** ENH-2025-015
**Data de Submissão:** 2025-11-28
**Submetido Por:** Dr. Carlos Mendes (diretor.biblioteca@islagaia.pt)
**Departamento/Papel:** Direção da Biblioteca - Product Owner
**Estado:** Aprovado
**Prioridade:** Média

### Classificação

**Tipo de Melhoria:**
- [x] Nova Funcionalidade
- [ ] Melhoria de Funcionalidade Existente
- [ ] Melhoria de Usabilidade
- [ ] Melhoria de Performance
- [ ] Melhoria de Acessibilidade
- [ ] Melhoria de Segurança
- [ ] Melhoria de Interface/Design
- [ ] Automação de Processo
- [ ] Integração com Sistema Externo

**Categoria Funcional:**
- [x] Catálogo e Pesquisa
- [ ] Empréstimos e Devoluções
- [ ] Reservas
- [ ] Gestão de Utilizadores
- [ ] Relatórios e Analytics
- [ ] Notificações
- [ ] Administração
- [ ] Integrações

**Prioridade:** Média - Melhoria desejável que aumentará engagement de utilizadores mas não é bloqueador de negócio

### Descrição da Melhoria

**Título Descritivo:**
Sistema de Recomendação Personalizada de Livros Baseado em Histórico e Interesses

**Descrição Detalhada:**
Implementar um sistema de recomendações que sugira livros relevantes a cada utilizador baseado no seu histórico de empréstimos, livros favoritos, área de estudo (para estudantes) e requisitos de curso (para professores). O sistema deve aparecer em múltiplos pontos da interface: página inicial após login, página de perfil e após visualizar detalhes de um livro (recomendações relacionadas).

As recomendações devem ser calculadas usando algoritmo híbrido que combina:
1. Filtração colaborativa (utilizadores com perfil similar gostam de quais livros)
2. Filtração baseada em conteúdo (livros similares aos que utilizador já emprestou/favoritou)
3. Regras de negócio (priorizar livros do curso do estudante, novidades recentes)

O sistema deve ser discreto mas visível, permitindo ocultar recomendações e fornecer feedback (gostei/não gostei, não é relevante) para melhorar sugestões futuras.

**User Story:**
Como Estudante,
Quero receber recomendações personalizadas de livros relevantes para meus estudos e interesses,
Para que possa descobrir conteúdo útil que não encontraria através de pesquisa normal e enriquecer minha aprendizagem.

### Contexto e Motivação

**Problema ou Necessidade:**
Atualmente, o sistema de biblioteca é puramente transacional - utilizadores vêm procurar livros específicos que já conhecem (normalmente indicados por professores) mas não há mecanismo para descoberta de conteúdo relacionado. A biblioteca tem um acervo rico de mais de 15.000 títulos mas muitos livros valiosos são subutilizados porque estudantes não sabem da sua existência.

**Situação Atual:**
Utilizadores dependem inteiramente de pesquisa manual por palavras-chave ou navegação por categorias. Não há personalização - dois estudantes de cursos diferentes vêem exatamente a mesma homepage. Bibliotecários frequentemente recebem pedidos de "livros sobre X tema" que poderiam ser respondidos por sistema de recomendações.

Taxa de descoberta orgânica (livros emprestados que não foram explicitamente pesquisados) é inferior a 5% dos empréstimos totais.

**Situação Desejada:**
Ao fazer login, utilizador vê secção "Recomendado Para Si" com 6-8 livros relevantes, com breve explicação de porquê (exemplo: "Porque leste 'Algoritmos'", "Popular no teu curso", "Novo na biblioteca"). Utilizador pode clicar para ver detalhes, adicionar a favoritos ou emprestar diretamente se disponível.

Ao visualizar detalhes de um livro, secção "Livros Relacionados" sugere títulos similares. Sistema aprende com comportamento - se utilizador frequentemente ignora certas recomendações, ajusta algoritmo.

**Justificação de Negócio:**
- **Aumento de Engagement:** Utilizadores visitam sistema mais frequentemente para ver novas recomendações
- **Descoberta de Conteúdo:** Aumentar taxa de empréstimos de livros menos conhecidos mas valiosos
- **Satisfação de Utilizador:** Experiência mais personalizada e moderna, alinhada com expectativas criadas por plataformas como Netflix, Spotify
- **Eficiência de Biblioteca:** Redução de pedidos manuais a bibliotecários por recomendações
- **Dados para Aquisições:** Insights sobre que tipos de livros são mais procurados podem informar decisões de compra

**Métricas de Sucesso:**
- Métrica 1: Aumentar taxa de descoberta orgânica de 5% para 20% nos primeiros 6 meses
- Métrica 2: 30% de utilizadores ativos clicam em pelo menos uma recomendação por mês
- Métrica 3: Taxa de conversão (recomendação → empréstimo/favorito) de pelo menos 8%
- Métrica 4: Satisfação de utilizadores com recomendações >3.5/5 em survey trimestral
- Métrica 5: Redução de 25% em pedidos manuais de recomendações a bibliotecários

### Impacto no Utilizador

**Quem Beneficia:**
- [x] Todos os Utilizadores (primariamente)
- [x] Estudantes [Número estimado: ~2000 utilizadores ativos]
- [x] Professores [Número estimado: ~150]
- [ ] Bibliotecários (indiretamente - menos pedidos manuais)
- [ ] Administradores
- [ ] Utilizadores Externos

**Frequência de Uso Esperada:**
- [x] Diariamente (para utilizadores frequentes)
- [x] Semanalmente (para maioria)

**Impacto na Experiência de Utilizador:**
- **Positivo:** Interface mais rica e personalizada sem sobrecarregar. Facilita descoberta de conteúdo relevante. Sensação de que sistema "conhece" o utilizador.
- **Neutro:** Utilizadores que apenas procuram livros específicos podem ignorar recomendações sem impacto negativo
- **Requer Aprendizagem:** Minimal - feature é intuitiva. Talvez 2-3 minutos para explorar e fornecer feedback inicial.

### Requisitos Funcionais

**Requisito 1: Geração de Recomendações**
- **Entrada:** Utilizador autenticado acede a página com recomendações (homepage, perfil)
- **Processamento:**
  - Sistema recupera perfil do utilizador (curso, histórico de empréstimos, favoritos, requisitos de curso se professor)
  - Executa algoritmo de recomendações consultando base de dados e índice pré-calculado
  - Aplica regras de negócio (não recomendar livros já emprestados recentemente, priorizar disponíveis)
  - Retorna lista ordenada de 6-8 recomendações com scores e razões
- **Saída:** Componente UI apresenta recomendações com capa, título, autor, razão ("Porque leste X") e botões de ação

**Requisito 2: Livros Relacionados na Página de Detalhes**
- **Entrada:** Utilizador visualiza detalhes de um livro específico
- **Processamento:**
  - Sistema encontra livros similares baseado em categorias, autores, keywords em resumo
  - Filtra livros já emprestados/favoritados pelo utilizador
  - Ordena por relevância
- **Saída:** Secção "Livros Relacionados" com 4-6 sugestões similares

**Requisito 3: Feedback de Utilizador**
- **Entrada:** Utilizador clica em "Gostei" / "Não é relevante" numa recomendação
- **Processamento:**
  - Sistema regista feedback em tabela `recommendation_feedback`
  - Atualiza modelo de preferências do utilizador
  - Re-calcula recomendações para próxima sessão
- **Saída:** Toast de confirmação, recomendação removida da vista se "Não é relevante"

**Requisito 4: Ocultar/Mostrar Secção de Recomendações**
- **Entrada:** Utilizador clica em toggle "Ocultar recomendações"
- **Processamento:** Preferência guardada em localStorage ou user settings
- **Saída:** Secção de recomendações é ocultada, pode ser reativada via settings

**Requisito 5: Dashboard Administrativo de Recomendações**
- **Entrada:** Admin acede a painel de analytics de recomendações
- **Processamento:** Sistema agrega métricas (taxa de clique, conversão, feedback)
- **Saída:** Dashboard mostra KPIs, livros mais recomendados, eficácia do algoritmo

**Regras de Negócio:**
1. Não recomendar livros que utilizador já emprestou nos últimos 6 meses
2. Não recomendar livros que utilizador explicitamente marcou como "Não é relevante"
3. Priorizar livros disponíveis (75% das recomendações devem estar disponíveis)
4. Para estudantes, pelo menos 40% das recomendações devem ser do curso/área de estudo
5. Para professores, incluir livros relacionados com requisitos de curso que definiram
6. Recomendações atualizam diariamente (não em tempo real para reduzir carga computacional)
7. Máximo de 8 recomendações visíveis de cada vez (pode haver mais calculadas mas UI mostra top 8)

**Validações Necessárias:**
- Validação 1: Utilizador deve estar autenticado para ver recomendações personalizadas
- Validação 2: Livros recomendados devem existir e estar ativos no catálogo
- Validação 3: Feedback só pode ser fornecido por utilizador autenticado que viu a recomendação

### Requisitos Não Funcionais

**Performance:**
- Tempo de resposta: Recomendações devem carregar em <500ms (cálculo pré-feito, não em tempo real)
- Volume de dados: Algoritmo deve escalar para 10.000 utilizadores e 50.000 livros
- Concorrência: 100 utilizadores simultâneos visualizando recomendações

**Segurança:**
- Autenticação: Apenas utilizadores autenticados vêem recomendações personalizadas
- Autorização: Utilizadores só podem fornecer feedback nas próprias recomendações
- Privacidade: Histórico de empréstimos usado para recomendações não é partilhado entre utilizadores
- Auditoria: Não necessária para visualização mas feedback deve ser logado para análise

**Usabilidade:**
- Interface: Design minimalista, integrado naturalmente na página sem parecer invasivo
- Acessibilidade: Componente deve ser acessível via teclado e screen reader compatível
- Multilíngue: Razões de recomendação ("Porque leste X") devem ser traduzidas em PT/EN/FR
- Responsivo: Funcionar bem em mobile (mostrar 3 recomendações em vez de 6-8)

**Compatibilidade:**
- Navegadores: Todos os browsers suportados pelo sistema (Chrome, Firefox, Safari, Edge)
- Dispositivos: Desktop, tablet, mobile (layout adaptativo)
- Integrações: Integrar com sistema de favoritos e empréstimos existente

**Manutenibilidade:**
- Algoritmo deve ser modular para permitir substituição/melhoria sem afetar resto do sistema
- Parâmetros do algoritmo (pesos, thresholds) devem ser configuráveis via admin sem deploy
- Logs detalhados para debugging de recomendações incorretas

### Mockups e Exemplos

**Wireframes/Mockups:**
- Mockup 1: Homepage com secção "Recomendado Para Si" (wireframe em Figma: [link])
- Mockup 2: Página de perfil mostrando recomendações personalizadas
- Mockup 3: Página de detalhes de livro com secção "Livros Relacionados" no final
- Mockup 4: Botões de feedback (polegar cima/baixo) em cada recomendação

(Mockups anexados em: sprintd/enhancement-attachments/ENH-2025-015/)

**Exemplos de Uso:**

**Cenário 1: Estudante de Engenharia Informática**
1. João (estudante de EI, 2º ano) faz login no sistema
2. Na homepage, vê secção "Recomendado Para Si" com 8 livros:
   - "Design Patterns" (Porque é popular no teu curso: Engenharia Informática)
   - "Clean Code" (Porque emprestaste 'The Pragmatic Programmer')
   - "Introduction to Algorithms" (Novo na biblioteca na tua área)
   - "Database Systems" (Requisito do curso Bases de Dados - Prof. Ana Silva)
   - Mais 4 livros relacionados com programação, algoritmos
3. João clica em "Clean Code", vê detalhes, adiciona a favoritos
4. No final da página de detalhes, vê "Livros Relacionados": "Refactoring", "Code Complete", etc.
5. João clica em "Não é relevante" em "Introduction to Algorithms" (já conhece bem)
6. Sistema remove essa recomendação e ajusta futuras sugestões

**Cenário 2: Professor de História**
1. Prof. Teresa (História Medieval) faz login
2. Vê recomendações incluindo livros que adicionou como requisitos para o curso dela
3. Também vê novos títulos de História Medieval que chegaram à biblioteca
4. Clica num livro recomendado, reserva-o para consulta

**Exemplo de Output:**

Componente de Recomendação (card):
```
+------------------------------------------+
| [Imagem Capa]  | Clean Code             |
|                | Robert C. Martin       |
|                |                        |
|                | ⭐ Porque emprestaste |
|                | 'Pragmatic Programmer' |
|                |                        |
|                | [Ver Detalhes] [❤️]   |
|                | [👍] [👎]             |
+------------------------------------------+
```

### Critérios de Aceitação

- [ ] Secção "Recomendado Para Si" visível na homepage após login com 6-8 livros
- [ ] Secção "Livros Relacionados" visível em página de detalhes de livro com 4-6 sugestões
- [ ] Cada recomendação mostra: capa, título, autor, razão (1 frase) e botões de ação
- [ ] Ao clicar "Gostei", sistema regista feedback e mostra toast de confirmação
- [ ] Ao clicar "Não é relevante", recomendação desaparece da vista
- [ ] Recomendações atualizam diariamente baseado em novo comportamento do utilizador
- [ ] Para utilizadores sem histórico (novos), mostrar recomendações genéricas (mais populares do curso/biblioteca)
- [ ] Pelo menos 75% das recomendações são de livros disponíveis
- [ ] Para estudantes, pelo menos 40% são da área de estudo
- [ ] Tempo de carregamento de recomendações <500ms (95 percentil)
- [ ] Componente é acessível via teclado e screen reader
- [ ] Funciona em mobile, tablet e desktop de forma responsiva
- [ ] Admin dashboard mostra métricas: taxa de clique, conversão, feedback positivo/negativo
- [ ] Documentação de administrador explica como ajustar parâmetros do algoritmo
- [ ] Testes E2E cobrem fluxo completo de visualizar e interagir com recomendações

### Dependências e Restrições

**Dependências Técnicas:**
- Dependência 1: Requer biblioteca Python para algoritmo de ML (scikit-learn ou similar) ou uso de serviço externo de recomendações
- Dependência 2: Requer job agendado diário para re-calcular recomendações de todos utilizadores ativos
- Dependência 3: Depende de dados de histórico de empréstimos, favoritos e curso de utilizador já existentes no sistema

**Dependências de Negócio:**
- Dependência 1: Requer aprovação de proteção de dados sobre uso de histórico para recomendações (RGPD)
- Dependência 2: Depende de bibliotecários categorizarem livros corretamente (algoritmo depende de metadados de qualidade)

**Restrições:**
- Restrição 1: Não pode usar serviços externos pagos (ex: AWS Personalize) - deve ser implementado internamente ou com bibliotecas open-source
- Restrição 2: Deve ser implementado de forma a não aumentar significativamente carga de base de dados (usar cache, pré-cálculo)
- Restrição 3: Preferência por algoritmo simples inicialmente (pode ser sofisticado em iterações futuras)

**Bloqueadores Conhecidos:**
- Bloqueador 1: Se histórico de empréstimos for muito limitado (poucos utilizadores, poucos empréstimos), algoritmo colaborativo será pouco eficaz - Resolução: usar abordagem híbrida com maior peso em content-based inicialmente

### Alternativas Consideradas

**Alternativa 1: Recomendações Puramente Baseadas em Regras**
- **Descrição:** Usar apenas regras simples (mesmo autor, mesma categoria, popular no curso) sem ML
- **Prós:** Implementação muito mais simples e rápida, previsível, sem dependências de ML
- **Contras:** Menos personalizado, não aprende com comportamento, recomendações genéricas
- **Razão de Rejeição:** Não atinge objetivo de personalização verdadeira, experiência seria similar a apenas navegar por categoria

**Alternativa 2: Integração com Serviço Externo (Ex: AWS Personalize)**
- **Descrição:** Usar plataforma cloud de recomendações pronta
- **Prós:** Estado-da-arte em termos de algoritmos, menos esforço de desenvolvimento
- **Contras:** Custo mensal significativo (estimado €500-1000/mês), dependência externa, questões de privacidade enviando dados para fora
- **Razão de Rejeição:** Orçamento não permite custos recorrentes elevados, preferência por solução interna

**Alternativa 3: Crowdsourcing de Recomendações**
- **Descrição:** Permitir utilizadores e bibliotecários criarem listas curadas de recomendações manualmente
- **Prós:** Muito simples tecnicamente, recomendações com "toque humano"
- **Contras:** Não escala, não é personalizado por utilizador, requer esforço manual contínuo
- **Razão de Rejeição:** Não resolve problema de personalização automática

**Workaround Atual:**
Utilizadores podem navegar por categorias ou ver secção "Mais Emprestados" que é genérica. Bibliotecários criam ocasionalmente displays de "Livros Recomendados" fisicamente na biblioteca mas não há equivalente digital personalizado.

### Estimativa de Esforço

**Análise Técnica:**
- Análise de Requisitos: 1 dia (já parcialmente feito)
- Design Técnico: 2 dias (arquitetura do sistema de recomendações, escolha de algoritmo)
- Revisão de Arquitetura: 0.5 dia

**Desenvolvimento:**
- Backend - Algoritmo de Recomendações: 5 dias (implementar, testar, otimizar)
- Backend - API Endpoints: 2 dias (endpoints para buscar recomendações, registar feedback)
- Backend - Job Agendado: 1 dia (cron job para pré-calcular recomendações)
- Frontend - Componentes UI: 3 dias (cards de recomendação, integração em páginas)
- Frontend - Feedback e Interação: 1 dia
- Base de Dados - Novas Tabelas: 1 dia (recommendations, recommendation_feedback, user_preferences)
- Admin Dashboard: 2 dias (métricas e visualização)

**Testes e QA:**
- Desenvolvimento de Testes Unitários: 2 dias
- Testes de Integração: 1 dia
- Testes E2E: 1 dia
- Teste de Algoritmo (precisão, qualidade): 2 dias
- Correção de Bugs: 2 dias (estimativa)

**Documentação e Deploy:**
- Documentação Técnica: 1 dia
- Documentação de Utilizador/FAQ: 0.5 dia
- Deploy e Validação: 1 dia

**Total Estimado:** 28 dias (aproximadamente 6 semanas com 1 desenvolvedor, ou 3 semanas com 2)

**Complexidade:**
- [ ] Baixa (1-2 dias)
- [ ] Média (3-5 dias)
- [x] Alta (1-2 semanas) - complexidade vem do algoritmo de ML e performance
- [ ] Muito Alta (>2 semanas)

### Riscos

**Risco 1: Recomendações de Baixa Qualidade Inicialmente**
- **Descrição:** Com poucos dados de histórico, recomendações podem ser genéricas/irrelevantes
- **Probabilidade:** Alta (especialmente nos primeiros meses)
- **Impacto:** Médio (utilizadores podem ignorar feature se não for útil)
- **Mitigação:** Começar com algoritmo híbrido que mistura regras simples (popular no curso) com ML. Comunicar aos utilizadores que sistema "aprende" e melhora com o tempo. Fornecer mecanismo de feedback para ajustes.

**Risco 2: Performance e Carga de Sistema**
- **Descrição:** Cálculo de recomendações para milhares de utilizadores pode sobrecarregar servidor
- **Probabilidade:** Média
- **Impacto:** Alto (pode degradar performance geral do sistema)
- **Mitigação:** Pré-calcular recomendações via job noturno em vez de tempo real. Usar cache agressivo. Implementar throttling. Monitorizar performance de perto nos primeiros meses.

**Risco 3: Privacidade e RGPD**
- **Descrição:** Utilizadores podem ter preocupações sobre uso de histórico pessoal
- **Probabilidade:** Baixa (dados já são recolhidos para empréstimos)
- **Impacto:** Médio (pode requerer mudanças no consentimento)
- **Mitigação:** Incluir informação clara na política de privacidade. Permitir opt-out de recomendações. Anonimizar dados quando possível. Obter parecer jurídico antes de lançar.

**Risco 4: Adoção Baixa de Utilizadores**
- **Descrição:** Utilizadores podem ignorar recomendações se não confiarem ou não entenderem
- **Probabilidade:** Média
- **Impacto:** Médio (feature não atinge objetivos de negócio)
- **Mitigação:** Fazer onboarding/educação (tooltip na primeira vez, email explicativo). Transparência nas razões ("Porque..."). Iterar baseado em feedback. Considerar gamificação (badges para explorar recomendações).

### Priorização e Planeamento

**Valor de Negócio:** 7/10 (melhoria significativa de experiência, diferenciador competitivo)
**Urgência:** 5/10 (desejável mas não urgente, não há deadline)
**Esforço:** 7/10 (esforço considerável, 6 semanas)
**Risco:** 6/10 (riscos técnicos e de adoção)

**Score de Priorização:** (7 × 5) / (7 × 6) = 35/42 ≈ 0.83

**Sprint/Milestone Sugerido:** Q1 2026 (Janeiro-Março)

**Roadmap:** Release v1.3.0 ou v1.4.0

### Aprovações

**Aprovação de Negócio:**
- **Product Owner:** Dr. Carlos Mendes - 2025-12-05 - Aprovado
- **Stakeholder Principal (Direção ISLA):** Prof. Ana Costa - 2025-12-10 - Aprovado com condição de revisão de privacidade

**Aprovação Técnica:**
- **Tech Lead:** João Pereira - 2025-12-12 - Aprovado
- **Comentário Tech Lead:** "Projeto interessante. Recomendo começar com algoritmo simples (content-based + regras) e iterar para colaborativo quando tivermos mais dados. Crucial monitorizar performance."
- **Arquiteto:** N/A (não temos arquiteto dedicado)

**Comentários da Revisão:**
- Proteção de Dados solicitou adição de opt-out e secção na política de privacidade - DONE
- Sugestão de fazer MVP com apenas homepage (não página de perfil) para validar antes de expandir - ACEITE
- Considerar A/B test com 50% dos utilizadores para medir impacto real - EM ANÁLISE

**Decisão Final:**
- [x] Aprovado para Desenvolvimento
- [ ] Aprovado com Condições
- [ ] Rejeitado
- [ ] Adiado

### Implementação

**Atribuído a:** Equipa de Desenvolvimento (Lead: Pedro Costa)
**Sprint/Milestone:** Sprint 15-17 (Q1 2026)
**Data de Início:** 2026-01-13
**Data de Conclusão Planeada:** 2026-02-24
**Data de Conclusão Real:** [A preencher]

**Issues Relacionados:**
- Epic #42: Sistema de Recomendações
- Issue #201: Backend - Algoritmo de recomendações
- Issue #202: Backend - API endpoints de recomendações
- Issue #203: Frontend - Componente de recomendações
- Issue #204: Admin dashboard de analytics de recomendações
- Issue #205: Documentação e políticas de privacidade

**Pull Requests:**
[A preencher durante implementação]

**Versão de Release:** v1.3.0 (planeada para Março 2026)

### Validação e Fecho

**Testes Realizados:**
[A preencher após implementação]

**Validação de Stakeholders:**
[A preencher após demo]

**Métricas Pós-Implementação:**
[A preencher 3-6 meses após lançamento]

**Estado Final:**
[A preencher]

### Referências

**Documentação Relacionada:**
- Análise de sistemas similares: docs/research/recommendation-systems-research.md
- Política de Privacidade (atualização): docs/privacy-policy-v2.md
- Design técnico detalhado: docs/technical-design/recommendation-system-architecture.md

**Sistemas/Funcionalidades Similares:**
- Goodreads - Sistema de recomendações de livros
- Netflix - Algoritmo de recomendações (inspiração)
- Amazon - "Customers who bought this also bought"
- Bibliotecas Universitárias UK que implementaram recomendações (estudo de caso)

**Contacto para Questões:**
Dr. Carlos Mendes (diretor.biblioteca@islagaia.pt) - Product Owner
Pedro Costa (dev.backend@islagaia.pt) - Tech Lead da Feature

---

**Enhancement Criado:** 2025-11-28
**Última Atualização:** 2025-12-15
**Próxima Revisão:** 2026-01-10 (antes de iniciar implementação)
