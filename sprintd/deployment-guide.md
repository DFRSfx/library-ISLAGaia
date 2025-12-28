# Guia de Implantação
## Sistema de Gestão Bibliotecária ISLA GAIA

### Visão Geral do Processo de Implantação

O Sistema de Gestão Bibliotecária ISLA GAIA é uma aplicação web full-stack composta por um frontend React com TypeScript e um backend Node.js/Express com base de dados MySQL. O processo de implantação envolve a preparação de artefactos de build, configuração de ambientes, migração de dados e validação de serviços. Este guia descreve os procedimentos necessários para realizar uma implantação bem-sucedida em qualquer um dos ambientes disponíveis.

### Arquitetura de Ambientes

O sistema opera em três ambientes distintos, cada um com finalidades e configurações específicas:

**Ambiente de Desenvolvimento** destina-se ao trabalho ativo dos programadores, permitindo testes rápidos e iteração de funcionalidades. Este ambiente executa localmente em máquinas de desenvolvimento e não requer infraestrutura partilhada. As configurações incluem CORS permissivo para facilitar o desenvolvimento, rate limiting relaxado (1000 pedidos por 15 minutos) e base de dados local MySQL com dados de teste. O frontend é servido através do Vite dev server na porta 5173 e o backend através do nodemon na porta 3000.

**Ambiente de Staging** replica o ambiente de produção para validação de releases antes da implantação final. Este ambiente serve para testes de integração, validação de performance e aprovação de stakeholders. Utiliza uma instância dedicada de servidor (VM ou container), base de dados MySQL isolada com dados anonimizados de produção e configurações idênticas ao ambiente de produção. Os artefactos de build são mantidos durante 90 dias e o acesso é restrito a equipas de desenvolvimento e QA.

**Ambiente de Produção** é o ambiente operacional onde os utilizadores finais acedem ao sistema. Requer máxima estabilidade, segurança reforçada e monitorização contínua. A configuração inclui servidor web Nginx como reverse proxy, Node.js em modo produção com PM2 para gestão de processos, base de dados MySQL com backups automáticos e replicação, certificados SSL/TLS para HTTPS, rate limiting rigoroso (100 pedidos por 15 minutos para utilizadores não autenticados) e CORS configurado apenas para domínios autorizados (biblioteca-islagaia.pt). Os artefactos de build são retidos durante 365 dias para fins de auditoria.

### Pré-Requisitos por Ambiente

Cada ambiente requer um conjunto específico de recursos e configurações antes de qualquer implantação poder ser realizada.

**Infraestrutura Necessária**

Para desenvolvimento, é necessário um computador com sistema operativo Windows, Linux ou macOS, mínimo de 8 GB RAM e 20 GB de espaço livre em disco. Para staging e produção, recomenda-se um servidor Linux (Ubuntu 20.04 LTS ou superior) com 4 CPU cores, 8 GB RAM e 50 GB SSD, conectividade de rede estável e IP público para produção.

**Software e Runtimes Obrigatórios**

Todos os ambientes requerem Node.js versão 18 ou superior com npm, MySQL versão 8.0 ou superior com suporte utf8mb4 e Git para clone do repositório. Adicionalmente, staging e produção necessitam de Nginx versão 1.18 ou superior, PM2 para gestão de processos Node.js e certbot para certificados SSL (apenas produção).

**Contas e Credenciais**

É necessário acesso ao repositório GitHub do projeto, conta SMTP para envio de emails (recomenda-se Gmail com app password para desenvolvimento, SendGrid ou AWS SES para produção), e acesso administrativo à base de dados MySQL. Para produção, também é necessário acesso SSH ao servidor, acesso DNS para configuração de domínio e credenciais de serviços de monitorização.

**Variáveis de Ambiente e Secrets**

Cada ambiente requer configuração específica através de ficheiros `.env`. As variáveis críticas incluem credenciais de base de dados (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME), secrets JWT (JWT_SECRET, JWT_REFRESH_SECRET) que devem ser strings aleatórias de pelo menos 64 caracteres, configuração de email (EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASSWORD), URLs de frontend (FRONTEND_URL, CORS_ORIGIN) e configurações de ambiente (NODE_ENV). Todos os secrets devem ser gerados unicamente por ambiente e nunca reutilizados entre desenvolvimento, staging e produção. Os ficheiros `.env` nunca devem ser commitados ao repositório Git.

### Estratégia de Deploy

O sistema utiliza uma estratégia de deploy manual com validação em múltiplas fases, adequada ao atual estágio de maturidade do projeto.

**Tipo de Deploy**

Atualmente utiliza-se deploy manual sequencial onde o backend é implantado primeiro, seguido de migrações de base de dados e finalmente o frontend. Durante a implantação, existe um breve período de downtime (aproximadamente 5-10 minutos) enquanto os serviços são reiniciados. Este modelo é apropriado para releases planeadas fora de horários de pico.

**Fases da Implantação**

A implantação segue sete fases bem definidas. Primeiro, a preparação de artefactos onde se executa o workflow GitHub Actions que gera os packages de backend e frontend, validando que todos os builds completaram com sucesso. Segundo, o backup de estado atual através de snapshot da base de dados de produção, backup dos ficheiros uploaded (capas e PDFs) e cópia dos ficheiros `.env` atuais. Terceiro, a implantação do backend onde se descarregam os artefactos do GitHub Actions, extrai-se o package para o diretório de produção, instalam-se as dependências de produção com `npm ci --production` e configuram-se as variáveis de ambiente. Quarto, as migrações de base de dados executando scripts SQL de migração em modo transacional e validando integridade dos dados após migração. Quinto, a implantação do frontend através da extração dos ficheiros build para o diretório servido pelo Nginx e configuração de regras de cache. Sexto, o reinício de serviços incluindo PM2 restart do backend Node.js, reload do Nginx e restart de workers de fine processing. Por último, a validação pós-deploy através de health checks, smoke tests funcionais e monitorização de logs.

**Gestão de Downtime**

Durante o deploy manual, os utilizadores visualizam uma página de manutenção servida pelo Nginx. Recomenda-se agendar deploys para horários de baixo tráfego, preferencialmente entre as 2h00 e 5h00. A equipa de operações deve comunicar a janela de manutenção com pelo menos 48 horas de antecedência através do sistema de notificações da biblioteca.

**Evolução Futura da Estratégia**

Para releases futuras, recomenda-se evolução para deploy automatizado blue-green onde se mantêm duas versões do ambiente em paralelo (blue = atual, green = nova), permitindo switch instantâneo e rollback imediato. Alternativamente, pode implementar-se rolling deployment onde se atualizam instâncias progressivamente mantendo sempre alguma capacidade disponível, ou canary deployment implantando para pequena percentagem de utilizadores antes de rollout completo.

### Pipelines e Jobs de CI/CD

O sistema utiliza GitHub Actions para automatização de builds e preparação de artefactos.

**Workflow Atual: build-artifacts.yml**

Este workflow é acionado em push para branches main, develop ou feature/**, assim como em pull requests para main ou develop. Executa três jobs principais em paralelo.

O job de build do backend inicia num runner Ubuntu latest com Node.js 18, faz checkout do código, instala dependências com cache npm, gera metadados de build (número, commit SHA, timestamp, builder) e cria um package tar.gz excluindo node_modules, uploads e ficheiros .env. O artefacto é guardado como `backend-build` com retenção variável (30 dias para development, 90 para staging, 365 para production).

O job de build do frontend segue processo similar, executando `npm run build` para gerar os ficheiros estáticos otimizados com Vite. O output é a pasta `dist/` contendo HTML, CSS, JavaScript minificados e assets otimizados. O artefacto é guardado como `frontend-build` com a mesma política de retenção.

O job de test summary aguarda conclusão dos builds e gera um relatório consolidado visível na interface GitHub Actions.

**Metadados de Build**

Cada artefacto inclui um ficheiro `build-metadata.json` contendo número do build, SHA do commit, timestamp ISO 8601, identificação do builder, nome da branch, identificador do workflow run e informação do repositório. Estes metadados permitem rastreabilidade completa de cada versão implantada.

**Limitações Atuais**

O pipeline atual não executa testes automatizados (apesar de existirem testes Playwright no repositório), não realiza análise de código ou security scanning, não constrói imagens Docker e não implementa deploy automático. A implantação real permanece um processo manual executado por administradores de sistema.

**Próximos Passos de Automação**

Recomenda-se adicionar job de testes executando `npm test` no backend e frontend antes de criar artefactos, integração de ESLint e SonarQube para qualidade de código, scanning de vulnerabilidades com npm audit e Snyk, construção de imagens Docker com tags baseadas em commit SHA e deploy automático para staging após merge em develop.

### Procedimentos de Rollback

Todo deploy deve ter um plano de rollback testado e documentado para minimizar impacto de falhas.

**Critérios de Decisão para Rollback**

Um rollback deve ser iniciado imediatamente se o health check falhar após 3 tentativas, se a taxa de erros 5xx exceder 5% nos primeiros 10 minutos, se funcionalidades críticas estiverem inacessíveis (login, catálogo, empréstimos), se ocorrerem erros de migração de base de dados irreversíveis ou se a latência média exceder 3 segundos para endpoints principais.

**Procedimento de Rollback do Backend**

O rollback do backend segue cinco passos. Primeiro, parar o processo PM2 atual com `pm2 stop biblioteca-backend`. Segundo, restaurar versão anterior do código executando `cd /var/www/biblioteca-backend && git checkout <commit-anterior>` seguido de `npm ci --production`. Terceiro, restaurar variáveis de ambiente copiando o backup do ficheiro `.env` realizado antes do deploy. Quarto, reverter migrações de base de dados aplicando scripts de rollback correspondentes guardados em `sprintd/database-rollbacks/`. Quinto, reiniciar serviço com `pm2 restart biblioteca-backend` e validar health check.

**Procedimento de Rollback do Frontend**

Para o frontend, os passos incluem primeiro restaurar build anterior sincronizando `rsync -av /var/www/biblioteca-frontend-backup/ /var/www/biblioteca-frontend/`. Segundo, limpar cache do Nginx com `nginx -s reload`. Terceiro, validar que o frontend está a servir conteúdo através de teste manual das páginas principais.

**Procedimento de Rollback da Base de Dados**

O rollback de base de dados é o mais crítico. Primeiro, avaliar se os dados novos criados desde o deploy podem ser perdidos ou devem ser preservados. Segundo, se possível preservar dados, aplicar apenas scripts de rollback de schema. Terceiro, se necessário rollback completo, parar aplicação, restaurar snapshot da base de dados realizado antes do deploy com `mysql biblioteca_universitaria < backup_pre_deploy.sql` e reiniciar aplicação. Quarto, validar integridade dos dados com queries de verificação.

**Tempo Estimado de Rollback**

Um rollback de backend e frontend sem reversão de base de dados demora aproximadamente 5-10 minutos. Um rollback completo incluindo restauro de base de dados pode demorar 15-30 minutos dependendo do tamanho da base de dados. Por esta razão, os backups devem ser sempre testados antes de cada deploy para garantir que são restauráveis.

**Comunicação Durante Rollback**

Durante um rollback, a equipa técnica deve comunicar imediatamente via canal de incidentes, atualizar página de status se disponível e notificar stakeholders sobre previsão de resolução. Após conclusão do rollback, deve realizar-se post-mortem para identificar causa raiz e prevenir recorrência.

### Validações Antes, Durante e Depois do Deploy

As validações são essenciais para garantir qualidade e estabilidade da implantação.

**Validações Pré-Deploy**

Antes de iniciar qualquer deploy, devem ser verificados os seguintes pontos. Confirmar que todos os testes automatizados passaram no CI (quando implementados). Validar que o code review foi completado e aprovado por pelo menos um revisor sénior. Garantir que existe um backup recente da base de dados de produção (máximo 24 horas). Verificar que as release notes estão completas e comunicadas à equipa. Confirmar disponibilidade de administrador de sistema durante e após o deploy. Validar que não existem outros deploys ou manutenções planeadas em simultâneo. Verificar que os artefactos de build foram descarregados e validados (checksums se disponíveis).

**Validações Durante Deploy**

Durante a implantação, devem ser monitorizados os logs de instalação de dependências para erros, a execução de migrações para garantir sucesso de todas as transações e os processos PM2 para confirmar que iniciaram sem erros. Cada fase do deploy só deve prosseguir após validação da anterior.

**Validações Pós-Deploy**

Imediatamente após conclusão do deploy, executar as seguintes validações. Primeiro, health check do backend através de `curl https://biblioteca-islagaia.pt/api/health` que deve retornar status 200 e JSON com `{"status":"ok"}`. Segundo, smoke tests funcionais incluindo carregar página inicial do catálogo, realizar login com utilizador de teste, pesquisar livros, visualizar detalhes de um livro e aceder ao painel administrativo. Terceiro, validação de integrações externas testando envio de email (password reset), acesso a ficheiros PDF e upload de imagens. Quarto, monitorização de performance verificando latência de endpoints principais (deve ser inferior a 500ms), uso de CPU e memória do servidor e logs de erros (não devem existir erros críticos nos primeiros 30 minutos).

**Validação Estendida**

Nas primeiras 24 horas após deploy, a equipa deve monitorizar continuamente métricas de erro, realizar análise de logs para padrões anómalos, validar que jobs agendados executam corretamente (fine processing às 2h00) e recolher feedback de utilizadores sobre problemas encontrados. Se a taxa de erro se mantiver abaixo de 0.1% e não forem reportados bugs críticos, o deploy é considerado estável.

### Checklist de Implantação

Para facilitar a execução consistente de deploys, deve ser utilizada a seguinte checklist guardada em `sprintd/deployment-checklist.md`:

**Fase de Preparação**
- [ ] Release notes completas e revistas
- [ ] Code review aprovado
- [ ] Testes CI passaram (quando disponíveis)
- [ ] Artefactos de build descarregados do GitHub Actions
- [ ] Backup de base de dados criado e validado
- [ ] Backup de ficheiros uploaded criado
- [ ] Backup de ficheiros .env criado
- [ ] Equipa de deploy identificada e disponível
- [ ] Janela de manutenção comunicada aos utilizadores

**Fase de Deploy Backend**
- [ ] Código extraído para diretório de produção
- [ ] Dependências instaladas com npm ci --production
- [ ] Ficheiro .env configurado e validado
- [ ] Migrações de base de dados aplicadas com sucesso
- [ ] PM2 reiniciado sem erros
- [ ] Health check do backend retorna 200 OK

**Fase de Deploy Frontend**
- [ ] Ficheiros build extraídos para diretório Nginx
- [ ] Configuração Nginx validada com nginx -t
- [ ] Nginx recarregado com nginx -s reload
- [ ] Página inicial carrega corretamente
- [ ] Assets estáticos servidos com cache headers corretos

**Fase de Validação**
- [ ] Smoke tests funcionais completados
- [ ] Login funciona corretamente
- [ ] Pesquisa de catálogo funciona
- [ ] Envio de emails testado
- [ ] Acesso a PDFs validado
- [ ] Painel admin acessível
- [ ] Logs não apresentam erros críticos
- [ ] Performance dentro de parâmetros aceitáveis

**Fase de Encerramento**
- [ ] Documentação de deploy atualizada
- [ ] Versão implantada registada no change log
- [ ] Monitorização ativa configurada
- [ ] Equipa de suporte notificada
- [ ] Comunicação de conclusão enviada aos stakeholders

### Contactos e Responsabilidades

**Responsável de Deploy:** Administrador de Sistemas ISLA GAIA
**Backup:** Responsável Técnico do Projeto
**Suporte de Base de Dados:** DBA ISLA GAIA
**Escalação:** Direção de Sistemas de Informação

Para assistência durante implantações, consultar o canal de comunicação interno da equipa técnica ou contactar o suporte via email configurado no sistema.

### Referências de Documentação

Este guia deve ser lido em conjunto com os seguintes documentos guardados em `sprintd/`:
- `installation-manual.md` - Instruções detalhadas de instalação
- `operations-manual.md` - Procedimentos operacionais diários
- `maintenance-plan.md` - Plano de manutenção e updates
- `change-log.md` - Histórico de alterações implantadas

---

**Documento:** Guia de Implantação v1.0
**Última Atualização:** 2025-12-20
**Próxima Revisão:** 2026-03-20
