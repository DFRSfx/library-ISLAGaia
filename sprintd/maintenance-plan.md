# Plano de Manutenção
## Sistema de Gestão Bibliotecária ISLA GAIA

### Introdução

Este documento define as políticas, procedimentos e calendários para manutenção contínua do Sistema de Gestão Bibliotecária ISLA GAIA. O objetivo é garantir segurança, estabilidade, performance e evolução sustentável do sistema através de práticas preventivas e corretivas sistemáticas. O plano integra-se com as práticas de Definition of Done (DoD), Definition of Ready (DoR) e políticas de releases da equipa de desenvolvimento.

### Tipos de Manutenção

A manutenção do sistema divide-se em cinco categorias principais, cada uma com objetivos e procedimentos específicos.

**Manutenção Corretiva** consiste na correção de defeitos e bugs identificados em produção. Inclui resolução de erros funcionais, correção de problemas de usabilidade, eliminação de comportamentos inesperados e reparação de integrações quebradas. Esta manutenção é reativa, desencadeada por reports de utilizadores ou deteção em monitorização. As correções podem ser aplicadas via hotfix para bugs críticos ou incluídas em releases planeadas para bugs de severidade baixa/média.

**Manutenção Preventiva** visa evitar problemas futuros através de atualizações proativas. Compreende aplicação de patches de segurança, atualização de dependências para versões estáveis, otimização de queries de base de dados antes de se tornarem bottlenecks, refactoring de código técnico que acumula debt e revisão periódica de configurações de segurança. Esta manutenção é planeada e agendada regularmente conforme calendário definido neste documento.

**Manutenção Evolutiva** refere-se a adição de novas funcionalidades ou melhorias significativas solicitadas por stakeholders. Inclui desenvolvimento de features novas, extensão de funcionalidades existentes, integrações com novos sistemas externos e modernização de tecnologias. Segue processo completo de gestão de produto com user stories, sprints e releases versionadas.

**Manutenção Adaptativa** adapta o sistema a mudanças no ambiente operacional. Engloba compatibilidade com novas versões de browsers, adaptação a mudanças de infraestrutura (migração de servidores, cloud), conformidade com novas regulamentações (RGPD, acessibilidade) e ajustes para suportar novos dispositivos ou resoluções. É desencadeada por mudanças externas ao sistema.

**Manutenção Perfectiva** melhora aspectos não funcionais do sistema. Foca-se em otimização de performance, melhoria de usabilidade sem alterar funcionalidade, refinamento de interfaces, aprimoramento de documentação e redução de complexidade de código. Geralmente executada com base em análise de métricas e feedback de utilizadores.

### Políticas de Aplicação de Patches de Segurança

A segurança é prioritária e patches de segurança seguem políticas rigorosas independentes do ciclo de release normal.

**Classificação de Severidade de Vulnerabilidades**

Vulnerabilidades são classificadas em quatro níveis seguindo framework CVSS (Common Vulnerability Scoring System):

**Crítica (CVSS 9.0-10.0):** Vulnerabilidades que permitem execução remota de código, acesso não autorizado completo ao sistema, exfiltração massiva de dados ou comprometimento total da aplicação. Exemplos incluem SQL injection em endpoints autenticados, remote code execution, falhas de autenticação que permitem bypass total. Tempo máximo para correção: 24 horas.

**Alta (CVSS 7.0-8.9):** Vulnerabilidades que permitem acesso não autorizado a dados sensíveis, escalação de privilégios ou denial of service. Exemplos incluem XSS que pode roubar tokens de sessão, path traversal para acesso a ficheiros sensíveis, CSRF em operações críticas. Tempo máximo para correção: 7 dias.

**Média (CVSS 4.0-6.9):** Vulnerabilidades que requerem condições específicas para serem exploradas ou têm impacto limitado. Exemplos incluem information disclosure de dados não críticos, XSS em áreas de baixo impacto, rate limiting insuficiente. Tempo máximo para correção: 30 dias.

**Baixa (CVSS 0.1-3.9):** Vulnerabilidades com impacto mínimo ou que requerem acesso já privilegiado. Exemplos incluem headers de segurança em falta sem exploração prática, exposição de informação de debug em ambientes protegidos. Tempo máximo para correção: 90 dias ou próxima release.

**Processo de Aplicação de Patches**

Quando uma vulnerabilidade de segurança é identificada, seguir o seguinte processo:

**Deteção e Triagem (Dia 0):** Vulnerabilidades podem ser identificadas através de npm audit executado mensalmente, alertas de dependabot no GitHub, security advisories de fornecedores, reports de segurança externos ou auditorias de segurança. Imediatamente após deteção, avaliar severidade usando CVSS, identificar componentes afetados, determinar se produção está exposta e classificar urgência conforme tabela acima.

**Análise de Impacto (Dia 0-1):** Verificar se a vulnerabilidade afeta funcionalidade ativa no sistema (nem todas as vulnerabilidades de dependências são exploráveis no contexto específico da aplicação), avaliar se existem controlos mitigadores já implementados, determinar se é possível workaround temporário e identificar dependências da correção.

**Planeamento de Correção (Dia 1-2):** Identificar versão corrigida da dependência ou desenvolver patch customizado, avaliar breaking changes da atualização, planear testes necessários, determinar se requer hotfix urgente ou pode aguardar release planeada e agendar janela de manutenção se necessário.

**Implementação e Testes (variável conforme severidade):** Aplicar correção em ambiente de desenvolvimento, executar testes automatizados (quando disponíveis), realizar testes manuais de regressão em funcionalidades afetadas, aplicar em ambiente de staging, executar security scan para confirmar correção e validar que não introduziu novas vulnerabilidades.

**Deploy em Produção:** Seguir processo descrito em deployment-guide.md, comunicar janela de manutenção conforme política (críticas podem requerer deploy imediato com notificação mínima), executar deploy, validar correção em produção através de scan externo se aplicável e monitorizar sistema nas primeiras 24h pós-deploy.

**Documentação e Comunicação:** Registar vulnerabilidade no change log, atualizar release notes, comunicar correção a stakeholders (detalhes técnicos apenas para equipa técnica, impacto de negócio para gestão) e arquivar informação no sistema de gestão de vulnerabilidades.

**Exceções à Política:** Em casos excecionais onde patch não está disponível ou introduz breaking changes inaceitáveis, implementar controlos compensatórios temporários como desativação de funcionalidade afetada, implementação de WAF rules para bloquear exploits conhecidos, restrição de acesso a componente vulnerável ou isolamento de rede. Estas exceções devem ser documentadas e revistas semanalmente até patch definitivo.

### Procedimentos de Hotfix

Hotfixes são correções urgentes aplicadas fora do ciclo normal de releases para resolver problemas críticos em produção.

**Critérios para Hotfix**

Um hotfix é justificado quando existe bug crítico que impede funcionalidade principal (login, catálogo, empréstimos), vulnerabilidade de segurança crítica ou alta em produção, perda ou corrupção de dados, degradação severa de performance que afeta SLA (latência >5s ou taxa de erro >5%) ou problema que afeta capacidade de negócio de forma significativa.

Hotfixes não devem ser utilizados para novas funcionalidades, melhorias de usabilidade não críticas, bugs cosméticos ou problemas que afetam apenas utilizadores específicos com workaround disponível.

**Processo de Hotfix**

O processo acelerado de hotfix segue os seguintes passos:

**Declaração de Hotfix (T+0h):** Responsável técnico identifica e declara necessidade de hotfix, cria ticket urgente com label "hotfix", notifica tech lead e stakeholders principais, estima impacto e urgência e determina se requer ativação de equipa de emergência.

**Desenvolvimento da Correção (T+0h a T+4h):** Criar branch de hotfix a partir da versão de produção atual (não de develop ou main se estiverem à frente), implementar correção mínima necessária (evitar scope creep), realizar code review expedito (mínimo 1 revisor sénior, mesmo para hotfixes), executar testes manuais focados na correção e áreas de impacto e preparar notas de release simplificadas.

**Preparação para Deploy (T+4h a T+6h):** Criar backup completo de produção, preparar plano de rollback detalhado, comunicar janela de manutenção (mínimo 1h de antecedência para hotfixes, exceto emergências absolutas), preparar ambiente de staging com hotfix para smoke test final e obter aprovação final de tech lead ou direção técnica.

**Deploy em Produção (T+6h a T+8h):** Seguir deployment-guide.md com foco em validação rigorosa, aplicar hotfix em produção, executar smoke tests imediatamente pós-deploy, monitorizar logs e métricas intensivamente durante primeira hora e confirmar resolução do problema original.

**Pós-Hotfix (T+8h a T+24h):** Merge do hotfix de volta para branches principais (main e develop), atualizar documentação e change log, comunicar conclusão a stakeholders, agendar post-mortem para identificar causa raiz e melhorias de processo e planear correção definitiva se hotfix foi workaround temporário.

**Versionamento de Hotfix:** Hotfixes incrementam a versão patch seguindo semantic versioning. Exemplo: se produção está em v1.2.3 e hotfix é aplicado, nova versão é v1.2.4. Se múltiplos hotfixes num curto período, incrementar sequencialmente (v1.2.5, v1.2.6, etc.).

### Atualização de Dependências

Dependências de terceiros (bibliotecas npm, frameworks) devem ser mantidas atualizadas para garantir segurança e acesso a melhorias.

**Política de Atualização**

Dependências críticas de segurança (autenticação, criptografia, parsing de dados de utilizador) são atualizadas imediatamente quando novas versões corrigem vulnerabilidades. Frameworks principais (React, Express, Vue) são atualizados para versões minor/patch dentro de 30 dias de release estável, major versions requerem planeamento e testes extensivos. Utilitários e ferramentas são atualizados trimestralmente em janela dedicada de manutenção técnica.

**Processo de Atualização Trimestral**

A cada trimestre (Janeiro, Abril, Julho, Outubro), dedicar uma sprint ou parte dela a atualização de dependências:

**Inventário (Semana 1):** Executar `npm outdated` em backend e frontend, listar todas as dependências desatualizadas, categorizar por tipo de atualização (major, minor, patch) e priorizar baseado em segurança, breaking changes e valor de novas funcionalidades.

**Testes e Validação (Semana 1-2):** Atualizar dependências patch primeiro (menos risco), executar testes automatizados após cada grupo de atualizações, testar manualmente funcionalidades principais, atualizar dependências minor com cuidado, revisando changelogs para breaking changes e atualizações major em branches separadas com testes extensivos.

**Deploy (Semana 2):** Incluir atualizações em próxima release planeada, documentar mudanças em release notes e monitorizar sistema após deploy para detetar regressões.

**Casos Especiais:** Node.js runtime é atualizado para novas versões LTS dentro de 60 dias de release. MySQL major versions requerem planeamento de 3-6 meses e testes de migração rigorosos. Sistema operativo (Ubuntu) é atualizado para novas versões LTS durante janela de manutenção de verão (Julho/Agosto).

### Upgrades de Versão Major

Atualizações major de componentes principais (Node.js, React, MySQL) requerem planeamento cuidadoso e testes extensivos.

**Planeamento de Upgrade Major**

Três meses antes do upgrade planeado, realizar as seguintes atividades:

**Análise de Viabilidade:** Rever release notes e migration guides da nova versão, identificar breaking changes e incompatibilidades, avaliar benefícios (performance, segurança, novas funcionalidades) versus esforço, verificar compatibilidade de todas as dependências com nova versão e estimar esforço de migração em story points ou dias.

**Preparação:** Criar ambiente de teste isolado com nova versão, migrar código progressivamente (começar por dependências, depois código próprio), resolver deprecations e warnings, atualizar testes automatizados para nova versão e documentar mudanças necessárias em deployment e configuração.

**Testes:** Executar suite completa de testes automatizados (quando disponíveis), realizar testes de regressão manual completos, executar testes de performance comparando com versão atual, testar deploy e rollback em staging e realizar testes de carga se aplicável.

**Migração:** Agendar janela de manutenção alargada (tipicamente 3-4 horas), comunicar com 2 semanas de antecedência, executar deploy seguindo processo standard mas com validação extra, manter versão anterior disponível para rollback rápido durante 48h e monitorizar intensivamente durante primeira semana.

### Relação com Definition of Done e Definition of Ready

Atividades de manutenção integram-se nas práticas ágeis da equipa através de critérios claros.

**Definition of Ready para Tarefas de Manutenção**

Uma tarefa de manutenção está pronta para ser trabalhada quando cumpre os seguintes critérios:

Objetivo está claramente definido (qual bug corrigir, qual dependência atualizar, qual optimização realizar). Severidade e prioridade estão classificadas conforme políticas deste documento. Existe análise de impacto identificando componentes e utilizadores afetados. Há estimativa de esforço (mesmo que rough). Critérios de aceitação estão documentados (como validar que correção/atualização funciona). Dependências estão identificadas (outras tarefas que devem completar primeiro). Se for patch de segurança, vulnerabilidade está documentada com CVE ou referência.

**Definition of Done para Tarefas de Manutenção**

Uma tarefa de manutenção está completa quando cumpre:

Correção/atualização está implementada conforme especificado. Código foi revisto por pelo menos um peer. Testes automatizados passam (quando existentes). Testes manuais de regressão foram executados e documentados. Documentação técnica foi atualizada se aplicável (README, guias de instalação). Mudanças foram adicionadas ao change log com versão e data. Deploy foi realizado em staging e validado. Para patches de segurança, scan confirma que vulnerabilidade foi resolvida. Monitorização pós-deploy não apresenta regressões. Stakeholders foram notificados se aplicável.

### Políticas de Releases

O sistema segue políticas de release estruturadas para equilibrar velocidade de entrega com estabilidade.

**Cadência de Releases**

**Releases Planeadas** ocorrem mensalmente, tipicamente na última sexta-feira de cada mês. Incluem novas funcionalidades, melhorias de usabilidade, correções de bugs não críticos e atualizações de dependências não urgentes. Comunicadas com 1 semana de antecedência. Janela de deploy é sexta-feira das 18h às 21h (fora de horário de pico).

**Hotfixes** podem ocorrer a qualquer momento conforme necessidade. Limitados a correções críticas. Requerem aprovação de tech lead ou direção técnica. Comunicados com mínimo 1 hora de antecedência quando possível.

**Releases Major** (mudança de versão major, exemplo 1.x → 2.0) ocorrem anualmente ou quando mudanças arquiteturais significativas justificam. Planeadas com 3-6 meses de antecedência. Requerem período de beta testing. Comunicadas com 1 mês de antecedência. Incluem período de suporte alargado para versão anterior.

**Versionamento Semântico**

O sistema segue Semantic Versioning (semver): **MAJOR.MINOR.PATCH**

**MAJOR** incrementa quando há breaking changes incompatíveis com versão anterior. Exemplos: remoção de endpoints API, mudança de schema de base de dados não retrocompatível, alteração de comportamento fundamental.

**MINOR** incrementa quando há adição de funcionalidade retrocompatível. Exemplos: novo endpoint API, nova feature de interface, melhoria significativa de performance.

**PATCH** incrementa quando há correções de bugs retrocompatíveis. Exemplos: correção de bug, patch de segurança, atualização de dependência sem mudança funcional.

### Calendário de Manutenção Periódica

As seguintes atividades de manutenção estão agendadas em calendário fixo:

**Diariamente (Automático):**
- Backup de base de dados (3h00)
- Processamento de multas e emails (2h00)
- Rotação de logs (0h00)

**Semanalmente (Domingos 2h00-4h00):**
- Validação de integridade de backups
- Otimização de tabelas MySQL
- Limpeza de ficheiros temporários
- Revisão de logs de erro da semana
- Atualização de métricas de performance

**Mensalmente (Primeira Sexta-feira, 18h-21h):**
- Auditoria de npm audit para vulnerabilidades
- Revisão de utilizadores e permissões
- Análise de capacidade e crescimento
- Atualização de certificados SSL se necessário
- Deploy de release mensal planeada

**Trimestralmente (Janeiro, Abril, Julho, Outubro):**
- Atualização de dependências não críticas
- Revisão e otimização de queries de base de dados
- Auditoria de segurança completa
- Revisão de documentação técnica
- Análise de technical debt e planeamento de refactoring

**Anualmente (Julho/Agosto - Período de Férias Académicas):**
- Upgrade de sistema operativo se aplicável
- Avaliação de upgrades major de tecnologias
- Revisão completa de arquitetura
- Atualização de DR (Disaster Recovery) plan
- Testes de restore completo de backups

### Critérios de Aceitação para Correções

Todas as correções de bugs devem cumprir critérios mínimos de qualidade antes de serem consideradas completas:

**Reprodução:** Bug deve ser reproduzível de forma consistente antes da correção. Passos de reprodução devem estar documentados no ticket.

**Root Cause Analysis:** Causa raiz do bug deve ser identificada, não apenas sintomas. Documentar porque o bug ocorreu e como a correção previne recorrência.

**Scope da Correção:** Correção deve ser mínima e focada no problema específico. Evitar refactorings extensos ou mudanças de escopo durante correção de bug.

**Testes:** Bug corrigido deve ser validado com testes automatizados quando possível (adicionar test case que falhava antes e passa depois). Testes de regressão devem confirmar que correção não quebrou funcionalidade relacionada.

**Documentação:** Se bug revelou lacuna em documentação ou usabilidade confusa, atualizar documentação relevante.

**Comunicação:** Bugs reportados por utilizadores devem ter resposta comunicando que foram corrigidos, preferencialmente com número de versão onde correção estará disponível.

### Regras de Versionamento

Para manter consistência entre componentes, seguir estas regras:

**Versão de Backend e Frontend:** Devem ser sincronizadas. Se release inclui mudanças em ambos, ambos incrementam para mesma versão. Se apenas um componente muda, ambos incrementam na mesma (exemplo: frontend v1.3.0 → v1.3.1 mesmo que mudança seja só backend).

**Versão de Base de Dados:** Schema de base de dados é versionado através de scripts de migração numerados sequencialmente. Cada script inclui versão de aplicação correspondente. Exemplo: `migration-v1.2.0.sql`, `migration-v1.3.0.sql`.

**Branches Git:** `main` contém sempre código de produção atual, `develop` contém próxima versão em desenvolvimento, branches `feature/*` para desenvolvimento de funcionalidades, branches `hotfix/*` para correções urgentes criadas a partir de main, branches `release/*` para preparação de releases quando necessário.

**Tags Git:** Cada release é tagged com versão exata. Exemplo: `git tag -a v1.2.0 -m "Release 1.2.0"`. Tags permitem checkout de versão específica para debug ou rollback.

### Gestão de Technical Debt

Manutenção proativa inclui gestão contínua de dívida técnica para prevenir degradação da qualidade do código.

**Identificação de Technical Debt:** Durante code reviews, identificar código que "funciona mas devia ser melhorado" e criar tickets dedicados. Em retrospectivas, discutir áreas problemáticas. Métricas de código (code complexity, duplicação) ajudam a identificar hotspots.

**Categorização:** **Crítico** - afeta segurança ou causa bugs frequentes. **Alto** - dificulta significativamente adição de funcionalidades. **Médio** - torna código difícil de manter. **Baixo** - melhorias cosméticas de código.

**Política de Endereçamento:** Dedicar 20% da capacidade de cada sprint a redução de technical debt. Priorizar debt crítico e alto. Incluir refactorings significativos como tarefas explícitas nas releases planeadas. Nunca adicionar nova funcionalidade sobre código com debt conhecido sem antes refactorá-lo.

### Métricas de Manutenção

Monitorizar as seguintes métricas mensalmente para avaliar eficácia da manutenção:

**Métricas de Bugs:**
- Número de bugs reportados vs bugs resolvidos
- Tempo médio de resolução por severidade
- Taxa de reincidência de bugs (bug voltou depois de corrigido)
- Número de hotfixes necessários

**Métricas de Segurança:**
- Número de vulnerabilidades identificadas por severidade
- Tempo médio de correção de vulnerabilidades
- Percentagem de dependências desatualizadas
- Resultado de auditorias de segurança

**Métricas de Qualidade:**
- Cobertura de testes automatizados (objetivo: >70%)
- Número de code smells identificados
- Complexidade ciclomática média
- Percentagem de documentação atualizada

**Métricas de Performance:**
- Evolução de latência de endpoints ao longo do tempo
- Evolução de tamanho de base de dados
- Uso de recursos (CPU, RAM, disco) em tendência
- Tempo de build e deploy

Estas métricas devem ser incluídas em relatórios mensais para gestão e equipa técnica.

### Comunicação e Notificações

**Janelas de Manutenção Planeadas:** Comunicar via email institucional e banner no sistema com pelo menos 7 dias de antecedência para releases planeadas, 1 dia de antecedência para manutenção preventiva urgente.

**Hotfixes e Emergências:** Comunicar via email e, se possível, banner no sistema com pelo menos 1 hora de antecedência. Se impossível (emergência absoluta), comunicar assim que possível com explicação do motivo.

**Atualizações de Status:** Durante janela de manutenção, fornecer atualizações de 30 em 30 minutos sobre progresso. Após conclusão, enviar comunicação de conclusão com resumo de mudanças.

**Canais:** Email institucional para comunicações formais. Sistema de notificações interno (se disponível). Página de status do sistema (se disponível). Para emergências, considerar SMS para stakeholders críticos.

### Revisão e Atualização deste Plano

Este plano de manutenção deve ser revisto e atualizado trimestralmente ou quando mudanças significativas na arquitetura, equipa ou processos justificarem. Responsável pela revisão é o Tech Lead em coordenação com equipa de operações. Mudanças ao plano devem ser comunicadas a toda a equipa técnica e stakeholders.

---

**Documento:** Plano de Manutenção v1.0
**Última Atualização:** 2025-12-20
**Próxima Revisão:** 2026-03-20
**Responsável:** Tech Lead - Sistema Bibliotecário ISLA GAIA
