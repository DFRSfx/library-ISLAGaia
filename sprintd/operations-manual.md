# Manual de Operações
## Sistema de Gestão Bibliotecária ISLA GAIA

### Introdução

Este manual descreve os procedimentos operacionais para manutenção diária, monitorização e gestão de incidentes do Sistema de Gestão Bibliotecária ISLA GAIA. Destina-se a administradores de sistemas, operadores de infraestrutura e equipas de suporte técnico responsáveis por garantir disponibilidade, performance e segurança contínuas do sistema.

### Tarefas Operacionais Diárias

As seguintes tarefas devem ser executadas diariamente para garantir operação estável do sistema.

**Verificação de Health Status dos Serviços**

Todos os dias de manhã, verificar que os serviços principais estão operacionais executando os seguintes comandos no servidor de produção:

```bash
# Verificar status PM2 do backend
sudo -u biblioteca pm2 status

# Verificar health endpoint
curl https://biblioteca-islagaia.pt/api/health

# Verificar status Nginx
sudo systemctl status nginx

# Verificar status MySQL
sudo systemctl status mysql
```

Resultados esperados: PM2 deve mostrar todos os processos com status "online" e uptime superior a 0s, health endpoint deve retornar JSON com `"status":"ok"`, Nginx e MySQL devem estar "active (running)". Se algum serviço estiver down, seguir playbook de "Serviço em Baixo" descrito na secção de Playbooks de Incidentes.

**Revisão de Logs de Erro**

Analisar logs das últimas 24 horas para identificar padrões de erro ou avisos:

```bash
# Logs do backend via PM2
sudo -u biblioteca pm2 logs biblioteca-backend --lines 500 --nostream | grep -i error

# Logs Nginx de erros
sudo tail -n 500 /var/log/nginx/error.log | grep -v "client denied"

# Logs MySQL de erros
sudo tail -n 200 /var/log/mysql/error.log
```

Procurar por erros recorrentes (mais de 10 ocorrências do mesmo erro), stack traces que indiquem bugs não conhecidos, erros de conexão à base de dados ou timeouts frequentes. Se forem encontrados padrões anómalos, criar ticket no sistema de tracking e escalar para equipa de desenvolvimento se necessário.

**Validação de Jobs Agendados**

Verificar que o job de processamento de multas executou corretamente na madrugada anterior:

```bash
# Verificar log do job de multas (executa diariamente às 2h00)
sudo tail -n 100 /var/log/biblioteca-fines.log

# Procurar linha indicando sucesso, exemplo:
# [2025-12-20 02:00:15] Fine processing completed: 23 fines processed, 15 emails sent
```

Se o job não tiver executado ou apresentar erros, verificar configuração cron com `sudo crontab -l` e executar manualmente se necessário: `sudo /usr/local/bin/process-fines.sh`.

**Verificação de Espaço em Disco**

Monitorizar uso de disco para evitar situações de disco cheio que causariam falhas do sistema:

```bash
# Verificar uso geral de disco
df -h

# Verificar tamanho da pasta de uploads
du -sh /var/www/biblioteca/app/isla-gaia-backend/uploads/

# Verificar tamanho dos logs
du -sh /var/log/nginx /var/log/mysql /var/log/pm2
```

Alertar se partição principal ultrapassar 80% de uso, pasta uploads ultrapassar 10 GB (indicador de crescimento a monitorizar) ou logs ultrapassarem 5 GB (activar rotação de logs). Se espaço for crítico, seguir procedimento de limpeza descrito abaixo.

### Tarefas Operacionais Semanais

As seguintes tarefas devem ser executadas semanalmente, preferencialmente aos domingos de manhã.

**Validação de Backups de Base de Dados**

Verificar que os backups automáticos estão a ser criados corretamente:

```bash
# Listar backups recentes (devem existir 7 backups dos últimos 7 dias)
ls -lh /var/backups/mysql/ | tail -n 10

# Verificar tamanho do backup mais recente (deve ser > 50MB para base de dados com dados)
ls -lh /var/backups/mysql/ | head -n 3
```

Testar restauro de um backup aleatório num ambiente de teste para garantir integridade:

```bash
# Em ambiente de teste, restaurar backup mais recente
gunzip < /var/backups/mysql/biblioteca_YYYYMMDD_HHMMSS.sql.gz | mysql -u test_user -p test_database
```

Se restauro falhar ou dados parecerem corruptos, investigar script de backup e reportar imediatamente ao DBA.

**Análise de Performance e Uso de Recursos**

Recolher métricas de performance da última semana:

```bash
# Uso médio de CPU e memória do processo Node.js
sudo -u biblioteca pm2 monit

# Tempo médio de queries lentas MySQL (> 1 segundo)
sudo mysql -e "SELECT * FROM mysql.slow_log WHERE query_time > 1 ORDER BY start_time DESC LIMIT 20;"
```

Documentar valores médios e comparar com semana anterior. Se houver degradação superior a 20% em qualquer métrica, investigar causas e criar ticket de performance.

**Rotação Manual de Logs se Necessário**

Se logs estiverem a crescer excessivamente:

```bash
# Rodar logs Nginx
sudo nginx -s reopen
sudo find /var/log/nginx -type f -name "*.log.1" -mtime +7 -delete

# Rodar logs PM2
sudo -u biblioteca pm2 flush

# Limpar logs MySQL antigos (se não houver logrotate configurado)
sudo find /var/log/mysql -type f -name "*.log.*" -mtime +30 -delete
```

**Atualização de Certificados SSL**

Verificar validade dos certificados SSL e forçar renovação se necessário:

```bash
# Verificar data de expiração
sudo certbot certificates

# Se expiração for em menos de 30 dias, forçar renovação
sudo certbot renew --force-renewal
sudo systemctl reload nginx
```

### Tarefas Operacionais Mensais

Executar as seguintes tarefas no primeiro domingo de cada mês.

**Revisão de Segurança e Atualizações**

Verificar atualizações de segurança disponíveis para sistema operativo e dependências:

```bash
# Ubuntu/Debian - listar atualizações de segurança
sudo apt update
sudo apt list --upgradable | grep -i security

# Verificar vulnerabilidades em dependências npm do backend
cd /var/www/biblioteca/app/isla-gaia-backend
npm audit

# Verificar vulnerabilidades em dependências npm do frontend
cd /var/www/biblioteca/app/isla-gaia-frontend
npm audit
```

Agendar janela de manutenção para aplicar atualizações críticas conforme descrito em `sprintd/maintenance-plan.md`.

**Análise de Capacidade e Planeamento**

Avaliar tendências de crescimento para planear escalabilidade:

```bash
# Crescimento da base de dados
sudo mysql -e "SELECT table_schema AS 'Database',
  ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
  FROM information_schema.tables
  WHERE table_schema = 'biblioteca_universitaria'
  GROUP BY table_schema;"

# Número total de registos principais
sudo mysql biblioteca_universitaria -e "
  SELECT 'users' AS tabela, COUNT(*) AS total FROM users
  UNION SELECT 'books', COUNT(*) FROM books
  UNION SELECT 'loan', COUNT(*) FROM loan
  UNION SELECT 'reservation', COUNT(*) FROM reservation;"

# Taxa de crescimento (comparar com mês anterior)
```

Documentar valores num ficheiro de tracking de capacidade e alertar gestão se crescimento indicar necessidade de upgrade de infraestrutura nos próximos 3-6 meses.

**Auditoria de Utilizadores e Permissões**

Rever lista de utilizadores com privilégios administrativos:

```bash
sudo mysql biblioteca_universitaria -e "SELECT id, nome, email, role, estado, created_at FROM users WHERE role IN ('ADMIN', 'LIBRARIAN') ORDER BY role, nome;"
```

Confirmar que todos os administradores listados devem ter acesso. Remover ou suspender contas de pessoal que já não trabalha na instituição.

### Mecanismos de Monitorização

O sistema deve ser monitorizado continuamente através das seguintes ferramentas e métricas.

**Métricas Principais a Monitorizar**

**Disponibilidade e Uptime:**
- Uptime do backend Node.js (via PM2)
- Uptime do Nginx
- Uptime da base de dados MySQL
- Objetivo (SLA): 99.5% uptime mensal (aproximadamente 3.6 horas de downtime permitido por mês)

**Performance de Aplicação:**
- Latência média de endpoints API (objetivo: <500ms p95)
- Tempo de resposta do health check (objetivo: <100ms)
- Tempo de carregamento da página inicial (objetivo: <2s)
- Taxa de erro HTTP 5xx (objetivo: <0.1%)
- Taxa de erro HTTP 4xx (monitorizar tendências, alta taxa pode indicar problemas de usabilidade)

**Recursos de Sistema:**
- Uso de CPU (alertar se >80% sustentado por >5 minutos)
- Uso de memória RAM (alertar se >85%)
- Uso de disco (alertar se >80%)
- IOPS de disco (monitorizar para identificar bottlenecks)
- Conexões MySQL ativas (máximo 10 no pool, alertar se atingir limite frequentemente)

**Métricas de Negócio:**
- Número de pesquisas por hora
- Número de empréstimos criados por dia
- Número de novos registos de utilizadores por dia
- Taxa de conversão de reserva para empréstimo

**Ferramentas de Monitorização Recomendadas**

Para implementação futura, recomenda-se:

**Prometheus + Grafana** para métricas técnicas e dashboards visuais. Configurar exporters para Node.js (prom-client), MySQL (mysqld_exporter) e sistema (node_exporter). Criar dashboards com gráficos de latência, throughput, uso de recursos e métricas de negócio. Configurar alertas para thresholds críticos.

**Sentry ou similar** para tracking de erros e exceções. Integrar no backend para capturar stack traces automáticos, agrupar erros similares e notificar equipa de desenvolvimento. Configurar source maps para frontend para debugging de erros de produção.

**Uptime Robot ou StatusCake** para monitorização externa de disponibilidade. Configurar checks HTTP a cada 5 minutos para `https://biblioteca-islagaia.pt/api/health`. Alertar via email/SMS se serviço estiver down por mais de 2 verificações consecutivas.

**CloudWatch, Datadog ou New Relic** para APM (Application Performance Monitoring) completo se orçamento permitir. Fornece tracing distribuído, profiling de performance e insights automáticos de anomalias.

**Monitorização Atual (Manual/Básica)**

Enquanto ferramentas automáticas não estiverem implementadas, utilizar scripts manuais:

Script de monitorização básica (`/usr/local/bin/monitor-biblioteca.sh`):

```bash
#!/bin/bash
LOG_FILE="/var/log/biblioteca-monitor.log"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] === Monitor Check ===" >> $LOG_FILE

# Check health endpoint
HEALTH=$(curl -s -o /dev/null -w "%{http_code}" https://biblioteca-islagaia.pt/api/health)
echo "Health Check: $HEALTH" >> $LOG_FILE
if [ "$HEALTH" != "200" ]; then
  echo "ALERT: Health check failed!" >> $LOG_FILE
  # Enviar alerta (configurar email ou webhook)
fi

# Check disk usage
DISK_USE=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
echo "Disk Usage: $DISK_USE%" >> $LOG_FILE
if [ "$DISK_USE" -gt 80 ]; then
  echo "ALERT: Disk usage above 80%!" >> $LOG_FILE
fi

# Check PM2 status
PM2_STATUS=$(sudo -u biblioteca pm2 jlist | jq -r '.[].pm2_env.status')
echo "PM2 Status: $PM2_STATUS" >> $LOG_FILE
if [ "$PM2_STATUS" != "online" ]; then
  echo "ALERT: Backend not online!" >> $LOG_FILE
fi

echo "" >> $LOG_FILE
```

Agendar execução a cada 15 minutos: `*/15 * * * * /usr/local/bin/monitor-biblioteca.sh`

### Dashboards e Visualizações

Até implementação de Grafana, criar dashboard manual semanal em spreadsheet com as seguintes métricas extraídas dos logs:

- Total de pedidos API processados
- Tempo médio de resposta
- Número de erros 5xx
- Número de erros 4xx
- Número de empréstimos criados
- Número de reservas criadas
- Número de logins bem-sucedidos
- Número de falhas de autenticação

Partilhar dashboard semanalmente com gestão e equipa técnica.

### Playbooks de Incidentes

Os seguintes playbooks descrevem procedimentos detalhados para resposta a incidentes comuns.

**Playbook 1: Serviço Backend em Baixo**

**Sintomas:** Health check retorna erro, utilizadores reportam erro "Cannot connect to server", PM2 mostra processo stopped ou errored.

**Severidade:** Crítica (Sev1)

**Passos de Diagnóstico:**
1. Verificar status PM2: `sudo -u biblioteca pm2 status`
2. Verificar logs recentes: `sudo -u biblioteca pm2 logs biblioteca-backend --lines 100`
3. Verificar uso de recursos: `htop` ou `top` (procurar por uso de CPU/RAM a 100%)
4. Verificar conectividade MySQL: `mysql -u biblioteca_prod -p -e "SELECT 1;"`

**Ações Recomendadas:**

Se processo PM2 crashed: Identificar causa no log (erro de aplicação, out of memory, uncaught exception). Reiniciar serviço com `sudo -u biblioteca pm2 restart biblioteca-backend`. Se continuar a crashar, investigar erro específico e potencialmente fazer rollback para versão anterior estável.

Se MySQL não está acessível: Verificar status MySQL `sudo systemctl status mysql`. Se stopped, iniciar com `sudo systemctl start mysql`. Se problema de conexão, verificar credenciais em `.env` e firewall.

Se servidor sem recursos: Identificar processo consumidor com `htop`. Se for o próprio Node.js devido a memory leak, reiniciar temporariamente e escalar para desenvolvimento investigar leak. Se for outro processo, terminá-lo ou redimensionar servidor.

**Regras de Escalação:** Escalar imediatamente para Tech Lead se restart não resolver problema em 15 minutos. Escalar para Direção de SI se downtime exceder 1 hora.

**SLA:** Tempo de resposta inicial: 15 minutos. Tempo de resolução objetivo: 1 hora.

**Playbook 2: Latência Elevada / Performance Degradada**

**Sintomas:** Utilizadores reportam lentidão, tempo de resposta de endpoints API >2 segundos, timeouts frequentes.

**Severidade:** Alta (Sev2)

**Passos de Diagnóstico:**
1. Medir latência atual: `curl -w "@curl-format.txt" -o /dev/null -s https://biblioteca-islagaia.pt/api/books` (criar ficheiro curl-format.txt com `time_total: %{time_total}\n`)
2. Verificar uso de CPU/RAM do backend: `sudo -u biblioteca pm2 monit`
3. Verificar queries lentas MySQL: `sudo mysql -e "SHOW PROCESSLIST;" | grep -v "Sleep"`
4. Verificar conexões MySQL: `sudo mysql -e "SHOW STATUS WHERE Variable_name = 'Threads_connected';"`
5. Verificar carga do servidor: `uptime` (load average)

**Ações Recomendadas:**

Se CPU/RAM elevados no Node.js: Verificar se há spike de tráfego legítimo com `sudo tail -f /var/log/nginx/access.log`. Se tráfego anormal, pode ser ataque DDoS (aplicar rate limiting mais agressivo). Se tráfego normal mas performance degradada, pode haver código ineficiente recentemente implantado (considerar rollback).

Se queries MySQL lentas: Identificar query problemática e otimizar (adicionar índice, reescrever query). Temporariamente pode-se aumentar recursos MySQL se disponível.

Se pool de conexões MySQL esgotado: Aumentar limite de conexões em `config/database.js` e reiniciar backend. Investigar se há connection leak (conexões não fechadas).

Se load average muito elevado: Identificar processo com `top`. Pode ser necessário reiniciar servidor se irrecuperável.

**Regras de Escalação:** Escalar para Tech Lead se latência >5s persistir por >30 minutos. Escalar para DBA se problema identificado for queries de base de dados.

**SLA:** Tempo de resposta inicial: 30 minutos. Tempo de resolução objetivo: 2 horas.

**Playbook 3: Muitos Erros 5xx (Erros de Servidor)**

**Sintomas:** Logs mostram múltiplos erros HTTP 500, 502, 503 ou 504. Utilizadores reportam mensagens de erro genéricas.

**Severidade:** Alta (Sev2) se taxa >5%, Crítica (Sev1) se taxa >20%

**Passos de Diagnóstico:**
1. Quantificar taxa de erro: `sudo tail -n 1000 /var/log/nginx/access.log | grep " 5[0-9][0-9] " | wc -l`
2. Identificar endpoints afetados: `sudo grep " 5[0-9][0-9] " /var/log/nginx/access.log | awk '{print $7}' | sort | uniq -c | sort -rn`
3. Analisar stack traces: `sudo -u biblioteca pm2 logs biblioteca-backend --err --lines 100`
4. Verificar se é erro de aplicação ou infraestrutura

**Ações Recomendadas:**

Se erro específico de endpoint: Identificar bug no código através do stack trace. Se bug crítico, desativar endpoint temporariamente ou fazer rollback. Criar ticket urgente para correção.

Se erro 502 Bad Gateway: Indica que Nginx não consegue comunicar com backend. Verificar se backend está running e se porta 3000 está listening `sudo netstat -tlnp | grep 3000`. Reiniciar backend se necessário.

Se erro 503 Service Unavailable: Indica sobrecarga. Verificar recursos e considerar escalar horizontalmente (adicionar workers PM2) temporariamente.

Se erro relacionado com base de dados (visible em logs): Verificar conexão e estado de MySQL. Pode ser necessário reiniciar MySQL se houver deadlocks ou corrupção.

**Regras de Escalação:** Escalar imediatamente para Tech Lead se taxa >10%. Informar gestão se problema afetar utilizadores por >1 hora.

**SLA:** Tempo de resposta inicial: 20 minutos. Tempo de resolução objetivo: 1.5 horas.

**Playbook 4: Jobs Assíncronos a Falhar (Fine Processing)**

**Sintomas:** Log de fines mostra erros, utilizadores não recebem emails de notificação de multas, multas não são processadas automaticamente.

**Severidade:** Média (Sev3) - não afeta disponibilidade imediata mas impacta operação de negócio

**Passos de Diagnóstico:**
1. Verificar log do job: `sudo tail -n 200 /var/log/biblioteca-fines.log`
2. Verificar configuração cron: `sudo crontab -l | grep fines`
3. Executar job manualmente: `sudo /usr/local/bin/process-fines.sh`
4. Verificar erros específicos (email não enviado, erro de query SQL, etc.)

**Ações Recomendadas:**

Se erro de envio de email: Verificar configuração SMTP em `.env`. Testar conectividade SMTP manualmente. Verificar se credenciais expiraram (especialmente app passwords do Gmail). Verificar se conta está bloqueada por atividade suspeita.

Se erro de query SQL: Pode haver alteração de schema não sincronizada. Verificar que migrações foram aplicadas corretamente. Corrigir query ou aplicar migração em falta.

Se cron não executou: Verificar que serviço cron está ativo `sudo systemctl status cron`. Verificar permissões do script. Adicionar logging verbose ao script para debugging.

Após correção, executar job manualmente para processar multas pendentes do período afetado.

**Regras de Escalação:** Escalar para Tech Lead se job falhar por 3 dias consecutivos.

**SLA:** Tempo de resposta inicial: 4 horas (durante horário de trabalho). Tempo de resolução objetivo: 1 dia.

**Playbook 5: Base de Dados com Problemas de Performance**

**Sintomas:** Queries lentas, timeouts de conexão, CPU de MySQL a 100%.

**Severidade:** Alta (Sev2)

**Passos de Diagnóstico:**
1. Verificar queries ativas: `sudo mysql -e "SHOW FULL PROCESSLIST;"`
2. Identificar queries lentas: `sudo mysql -e "SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 10;"`
3. Verificar uso de recursos MySQL: `sudo mysqladmin -u root -p status`
4. Verificar tabelas com lock: `sudo mysql -e "SHOW OPEN TABLES WHERE In_use > 0;"`

**Ações Recomendadas:**

Se query específica bloqueada: Identificar query e potencialmente matá-la se for seguro `KILL [thread_id];`. Investigar porque query está lenta (falta de índice, dados cresceram muito).

Se muitas conexões abertas: Aumentar limite de conexões MySQL temporariamente. Investigar se há connection leak na aplicação.

Se tabelas corrompidas: Executar repair `mysqlcheck --repair --all-databases`. Se corrupção grave, restaurar de backup.

Se disco cheio: Limpar binlogs antigos `PURGE BINARY LOGS BEFORE NOW() - INTERVAL 7 DAY;`. Aumentar disco se necessário.

**Regras de Escalação:** Escalar imediatamente para DBA se problema persistir >30 minutos ou se houver risco de corrupção de dados.

**SLA:** Tempo de resposta inicial: 30 minutos. Tempo de resolução objetivo: 2 horas.

### Procedimentos de Limpeza e Manutenção

**Limpeza de Ficheiros Temporários**

Mensalmente, limpar ficheiros temporários acumulados:

```bash
# Limpar uploads órfãos (ficheiros não referenciados na BD)
# CUIDADO: Executar script de validação antes de apagar permanentemente
cd /var/www/biblioteca/app/isla-gaia-backend/uploads
# Script personalizado recomendado para identificar órfãos vs ficheiros ativos

# Limpar logs antigos
sudo find /var/log -type f -name "*.log.*" -mtime +60 -delete
sudo find /var/backups/mysql -type f -mtime +30 -delete

# Limpar cache de npm se existir
npm cache clean --force
```

**Otimização de Base de Dados**

Trimestralmente, executar otimização de tabelas:

```bash
sudo mysqlcheck -o biblioteca_universitaria --all-tables
sudo mysql biblioteca_universitaria -e "ANALYZE TABLE users, books, loan, reservation, fine;"
```

**Auditoria de Segurança**

Mensalmente, executar verificações de segurança:

```bash
# Verificar logins falhados recentes
sudo grep "authentication failure" /var/log/auth.log | tail -n 50

# Verificar tentativas de SQL injection em logs Nginx
sudo grep -i "union select\|drop table\|insert into" /var/log/nginx/access.log

# Verificar permissões críticas de ficheiros
sudo find /var/www/biblioteca -type f -name ".env" -ls
# Devem ser 600 ou 640, não world-readable
```

### Contactos de Escalação

**Nível 1 - Operações:**
- Equipa de Suporte Técnico
- Email: suporte.tecnico@islagaia.pt
- Horário: 24/7 para incidentes Sev1

**Nível 2 - Engenharia:**
- Tech Lead / Arquiteto de Sistemas
- Email: techleadbiblioteca@islagaia.pt
- Horário: Dias úteis 9h-18h, on-call para Sev1

**Nível 3 - Gestão:**
- Direção de Sistemas de Informação
- Email: dsi@islagaia.pt
- Contactar para: Decisões de budget, downtime prolongado >4h, incidentes de segurança graves

**Especialistas:**
- DBA (Database Administrator): dba@islagaia.pt
- Segurança: security@islagaia.pt
- Rede e Infraestrutura: infra@islagaia.pt

### Políticas de SLA

**Objetivos de Disponibilidade:**
- Produção: 99.5% uptime mensal (máximo 3.6 horas de downtime)
- Staging: 95% uptime mensal
- Desenvolvimento: Sem SLA garantido

**Objetivos de Performance:**
- Latência API p95: <500ms
- Latência API p99: <1s
- Tempo de carregamento página inicial: <2s
- Taxa de erro 5xx: <0.1%

**Tempos de Resposta a Incidentes:**
- Sev1 (Crítico): Resposta em 15min, resolução em 1h
- Sev2 (Alto): Resposta em 30min, resolução em 2h
- Sev3 (Médio): Resposta em 4h, resolução em 24h
- Sev4 (Baixo): Resposta em 1 dia, resolução em 5 dias

### Documentos Relacionados

- `sprintd/deployment-guide.md` - Procedimentos de deploy
- `sprintd/installation-manual.md` - Instalação e configuração
- `sprintd/maintenance-plan.md` - Plano de manutenção preventiva
- `sprintd/performance-report-template.md` - Template de relatórios de performance

---

**Documento:** Manual de Operações v1.0
**Última Atualização:** 2025-12-20
**Próxima Revisão:** 2026-01-20
