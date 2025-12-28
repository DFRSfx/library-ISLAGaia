# Change Request Template
## Sistema de Gestão Bibliotecária ISLA GAIA

### Informação do Pedido de Alteração

**CR ID:** CR-[AAAA]-[NNN] _(Exemplo: CR-2025-001)_
**Data de Criação:** [AAAA-MM-DD]
**Criado Por:** [Nome completo e email do solicitante]
**Organização/Departamento:** [Departamento ou unidade organizacional]
**Tipo de Alteração:** [Escolher: Funcionalidade Nova / Melhoria / Correção / Configuração / Infraestrutura / Segurança]
**Prioridade:** [Escolher: Crítica / Alta / Média / Baixa]
**Estado:** [Escolher: Submetido / Em Análise / Aprovado / Rejeitado / Em Implementação / Completo / Cancelado]

### Descrição da Alteração

**Resumo:**
[Descrição breve em 1-2 frases do que se pretende alterar]

**Descrição Detalhada:**
[Explicação completa da alteração pretendida, incluindo contexto, comportamento atual vs comportamento desejado, e qualquer informação técnica relevante. Utilizar parágrafos estruturados para facilitar leitura.]

**Caso de Uso / User Story:**
[Descrever cenário concreto onde a alteração será utilizada. Formato sugerido: "Como [tipo de utilizador], quero [objetivo] para [benefício]"]

### Justificação e Motivação

**Problema a Resolver:**
[Qual o problema, limitação ou necessidade que esta alteração endereça? Incluir impacto atual se aplicável.]

**Benefícios Esperados:**
[Listar benefícios tangíveis da alteração:]
- Benefício 1: [Descrição]
- Benefício 2: [Descrição]
- Benefício 3: [Descrição]

**Consequências se Não For Implementado:**
[O que acontece se esta alteração não for realizada? Qual o impacto de manter status quo?]

**Urgência:**
[Explicar porque esta alteração tem a prioridade indicada. Existem deadlines? Dependências de outros projetos?]

### Análise de Impacto

**Componentes Afetados:**
[Listar todos os componentes do sistema que serão impactados:]
- [ ] Frontend (especificar páginas/componentes)
- [ ] Backend (especificar APIs/serviços)
- [ ] Base de Dados (especificar tabelas/schema)
- [ ] Infraestrutura (especificar servidores/configurações)
- [ ] Integrações Externas (especificar quais)
- [ ] Documentação (especificar documentos)
- [ ] Outro: [especificar]

**Utilizadores Afetados:**
[Quem será impactado por esta alteração?]
- [ ] Todos os Utilizadores
- [ ] Estudantes
- [ ] Professores
- [ ] Bibliotecários
- [ ] Administradores
- [ ] Utilizadores Externos: [especificar]

**Nível de Impacto:**
- **Técnico:** [Baixo / Médio / Alto] - [Explicar complexidade técnica]
- **Utilizadores:** [Baixo / Médio / Alto] - [Explicar mudanças na experiência de utilizador]
- **Operacional:** [Baixo / Médio / Alto] - [Explicar impacto em operações diárias]
- **Dados:** [Baixo / Médio / Alto] - [Explicar se há migração ou alteração de dados]

**Compatibilidade e Breaking Changes:**
- [ ] Totalmente retrocompatível
- [ ] Requer migração de dados
- [ ] Altera comportamento existente (breaking change)
- [ ] Requer atualizações em integrações externas
- [ ] Outro: [especificar]

### Avaliação de Risco

**Riscos Identificados:**

**Risco 1:** [Título do risco]
- **Probabilidade:** [Baixa / Média / Alta]
- **Impacto:** [Baixo / Médio / Alto]
- **Mitigação:** [Como reduzir ou eliminar este risco]

**Risco 2:** [Título do risco]
- **Probabilidade:** [Baixa / Média / Alta]
- **Impacto:** [Baixo / Médio / Alto]
- **Mitigação:** [Estratégia de mitigação]

[Adicionar mais riscos conforme necessário]

**Classificação de Risco Global:** [Baixo / Médio / Alto / Crítico]

### Ambientes Afetados

**Ambientes que Requerem Alterações:**
- [ ] Desenvolvimento
- [ ] Staging/Homologação
- [ ] Produção
- [ ] Outro: [especificar]

**Sequência de Deploy:**
[Descrever ordem em que ambientes devem ser atualizados e se há dependências entre eles]

**Downtime Necessário:**
- **Desenvolvimento:** [Sim/Não] - [Duração estimada]
- **Staging:** [Sim/Não] - [Duração estimada]
- **Produção:** [Sim/Não] - [Duração estimada]

**Janela de Manutenção Proposta:**
[Data e hora preferencial para implementação em produção, considerando impacto mínimo aos utilizadores]

### Plano de Rollback

**Estratégia de Rollback:**
[Descrever como reverter a alteração se algo correr mal]

**Passos de Rollback:**
1. [Passo 1]
2. [Passo 2]
3. [Passo 3]
[Continuar conforme necessário]

**Tempo Estimado de Rollback:** [Minutos/Horas]

**Critérios para Acionar Rollback:**
[Em que condições deve ser feito rollback imediatamente?]
- Critério 1: [Exemplo: Taxa de erro > 5%]
- Critério 2: [Exemplo: Funcionalidade crítica X não funciona]
- Critério 3: [Exemplo: Performance degradada > 50%]

**Dados em Risco Durante Rollback:**
[Existem dados criados durante a alteração que seriam perdidos em rollback? Como preservá-los?]

### Planeamento e Recursos

**Estimativa de Esforço:**
- **Análise:** [Horas/Dias]
- **Desenvolvimento:** [Horas/Dias]
- **Testes:** [Horas/Dias]
- **Documentação:** [Horas/Dias]
- **Deploy:** [Horas/Dias]
- **Total:** [Horas/Dias]

**Recursos Necessários:**

**Equipa:**
- Desenvolvedor(es): [Número ou nomes]
- Tester/QA: [Número ou nomes]
- DBA: [Sim/Não]
- DevOps/Infraestrutura: [Sim/Não]
- UI/UX: [Sim/Não]
- Outro: [Especificar]

**Ferramentas/Tecnologias:**
[Listar ferramentas, bibliotecas ou tecnologias adicionais necessárias]

**Orçamento:**
[Se aplicável, custos associados: licenças, infraestrutura adicional, serviços externos]

**Dependências:**
[Outras alterações, projetos ou recursos de que esta alteração depende]
- Dependência 1: [Descrição e estado]
- Dependência 2: [Descrição e estado]

**Data de Conclusão Desejada:** [AAAA-MM-DD]

### Testes e Validação

**Estratégia de Testes:**
[Descrever abordagem de testes para validar a alteração]

**Casos de Teste Principais:**
1. [Caso de teste 1 - cenário a validar]
2. [Caso de teste 2 - cenário a validar]
3. [Caso de teste 3 - cenário a validar]
[Continuar conforme necessário]

**Critérios de Aceitação:**
[Condições que devem ser cumpridas para alteração ser considerada completa]
- [ ] Critério 1
- [ ] Critério 2
- [ ] Critério 3
- [ ] Testes automatizados passam (se aplicável)
- [ ] Testes manuais completados sem bugs críticos
- [ ] Performance dentro de parâmetros aceitáveis
- [ ] Documentação atualizada
- [ ] Aprovação de stakeholders

**Ambiente de Testes:**
[Onde serão realizados testes? Staging? Ambiente dedicado?]

**Participantes nos Testes:**
[Quem estará envolvido na validação? Equipa técnica? Utilizadores beta?]

### Comunicação

**Stakeholders a Notificar:**
[Listar pessoas ou grupos que devem ser informados sobre esta alteração]
- [Nome/Grupo 1] - [Motivo]
- [Nome/Grupo 2] - [Motivo]

**Plano de Comunicação:**
- **Pré-Implementação:** [O que comunicar e quando]
- **Durante Implementação:** [Atualizações de progresso]
- **Pós-Implementação:** [Confirmação de conclusão e instruções]

**Canais de Comunicação:**
- [ ] Email institucional
- [ ] Banner no sistema
- [ ] Reunião de apresentação
- [ ] Documentação atualizada
- [ ] Outro: [especificar]

**Formação Necessária:**
[Utilizadores ou administradores necessitam de formação para utilizar as alterações?]
- [ ] Sim - [Descrição do tipo de formação]
- [ ] Não

### Aprovações

**Aprovação Técnica:**
- **Tech Lead:** [Nome] - [Data] - [Assinatura/Aprovação]
- **DBA (se aplicável):** [Nome] - [Data] - [Assinatura/Aprovação]
- **Segurança (se aplicável):** [Nome] - [Data] - [Assinatura/Aprovação]

**Aprovação de Negócio:**
- **Product Owner:** [Nome] - [Data] - [Assinatura/Aprovação]
- **Gestor de Departamento:** [Nome] - [Data] - [Assinatura/Aprovação]

**Aprovação Final:**
- **Direção de SI:** [Nome] - [Data] - [Assinatura/Aprovação]

**Comentários da Revisão:**
[Espaço para reviewers adicionarem comentários, condições ou preocupações]

### Implementação e Fecho

**Data de Implementação:** [AAAA-MM-DD HH:MM]
**Versão do Sistema:** [Versão em que foi incluído, ex: v1.2.0]
**Resultado da Implementação:**
- [ ] Sucesso
- [ ] Sucesso com problemas menores
- [ ] Falhou - Rollback executado
- [ ] Cancelado

**Problemas Encontrados Durante Implementação:**
[Descrever qualquer problema inesperado e como foi resolvido]

**Lições Aprendidas:**
[O que correu bem? O que pode ser melhorado em futuras alterações?]

**Validação Pós-Implementação:**
- [ ] Testes pós-deploy completados
- [ ] Métricas de performance dentro do esperado
- [ ] Sem erros críticos reportados
- [ ] Feedback inicial de utilizadores positivo

**Data de Fecho:** [AAAA-MM-DD]
**Fechado Por:** [Nome]

### Referências

**Documentação Relacionada:**
- [Link para requisitos originais]
- [Link para design técnico]
- [Link para testes]
- [Link para release notes]

**Tickets/Issues Relacionados:**
- Issue #[número]: [descrição]
- Pull Request #[número]: [descrição]

**Contacto para Questões:**
[Nome e email da pessoa responsável por responder a questões sobre esta alteração]

---

**Template Version:** 1.0
**Última Atualização do Template:** 2025-12-20
