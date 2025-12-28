# Manual de Instalação
## Sistema de Gestão Bibliotecária ISLA GAIA

### Introdução

Este manual fornece instruções passo a passo para instalação do Sistema de Gestão Bibliotecária ISLA GAIA em ambiente de desenvolvimento local e em ambientes de staging/produção. O sistema é composto por três componentes principais que devem ser instalados e configurados: base de dados MySQL, backend Node.js/Express e frontend React/TypeScript servido através de Vite (desenvolvimento) ou Nginx (produção).

### Requisitos Mínimos do Sistema

Antes de iniciar a instalação, garanta que o sistema cumpre os requisitos mínimos especificados.

**Para Ambiente de Desenvolvimento:**
- Sistema Operativo: Windows 10/11, macOS 11+ ou Linux (Ubuntu 20.04+, Debian 11+)
- Processador: 2 cores (Intel i3 ou equivalente AMD)
- Memória RAM: 8 GB mínimo, 16 GB recomendado
- Espaço em Disco: 20 GB livres (5 GB para aplicação, 15 GB para dependências e dados)
- Conectividade: Ligação à internet para download de dependências

**Para Ambientes de Staging e Produção:**
- Sistema Operativo: Ubuntu Server 20.04 LTS ou 22.04 LTS (recomendado)
- Processador: 4 cores (Intel Xeon ou equivalente)
- Memória RAM: 8 GB mínimo, 16 GB recomendado para produção
- Espaço em Disco: 50 GB SSD mínimo (100 GB recomendado para produção)
- Conectividade: IP público estático, porta 80/443 acessível, largura de banda mínima de 100 Mbps

**Software Obrigatório (Todas as Instalações):**
- Node.js versão 18.0.0 ou superior (LTS recomendado)
- npm versão 9.0.0 ou superior (incluído com Node.js)
- MySQL versão 8.0 ou superior com suporte para utf8mb4
- Git versão 2.30 ou superior

**Software Adicional para Produção:**
- Nginx versão 1.18 ou superior
- PM2 (gestor de processos Node.js) - instalado via npm
- Certbot (para certificados SSL Let's Encrypt)
- Ferramentas de sistema: curl, wget, unzip, rsync

### Instalação em Ambiente de Desenvolvimento

A instalação em ambiente de desenvolvimento permite aos programadores executar o sistema localmente para desenvolvimento de funcionalidades e correção de bugs.

**Passo 1: Instalar Dependências do Sistema**

Em sistemas Ubuntu/Debian, executar os seguintes comandos no terminal:

```bash
sudo apt update
sudo apt install -y curl git mysql-server mysql-client
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

Em sistemas macOS com Homebrew:

```bash
brew install node@18 mysql git
brew services start mysql
```

Em sistemas Windows, descarregar e instalar manualmente Node.js do site oficial (nodejs.org), MySQL Community Server do site oficial (mysql.com) e Git do site oficial (git-scm.com). Após instalação, verificar que os comandos estão disponíveis no PATH abrindo PowerShell e executando `node --version`, `npm --version`, `mysql --version` e `git --version`.

**Passo 2: Clonar o Repositório**

Criar uma pasta para projetos e clonar o repositório:

```bash
mkdir -p ~/projetos
cd ~/projetos
git clone https://github.com/[ORGANIZACAO]/library-ISLAGaia.git
cd library-ISLAGaia
```

Substituir [ORGANIZACAO] pelo nome correto da organização GitHub onde o projeto está alojado.

**Passo 3: Configurar Base de Dados MySQL**

Iniciar o cliente MySQL como root:

```bash
mysql -u root -p
```

Criar a base de dados e utilizador dedicado:

```sql
CREATE DATABASE biblioteca_universitaria CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'biblioteca_user'@'localhost' IDENTIFIED BY 'senha_segura_aqui';
GRANT ALL PRIVILEGES ON biblioteca_universitaria.* TO 'biblioteca_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

Importar o schema e dados iniciais:

```bash
mysql -u biblioteca_user -p biblioteca_universitaria < database.sql
```

Este comando importa todas as tabelas, índices, dados de exemplo e configurações necessárias. O processo pode demorar alguns minutos dependendo do tamanho do ficheiro database.sql.

**Passo 4: Configurar Backend**

Navegar para a pasta do backend:

```bash
cd isla-gaia-backend
```

Instalar dependências:

```bash
npm install
```

Criar ficheiro de configuração `.env` baseado no template:

```bash
cp .env.example .env
```

Editar o ficheiro `.env` com um editor de texto (nano, vim, VSCode) e configurar as seguintes variáveis:

```env
# Base de Dados
DB_HOST=localhost
DB_PORT=3306
DB_USER=biblioteca_user
DB_PASSWORD=senha_segura_aqui
DB_NAME=biblioteca_universitaria

# JWT Secrets (gerar strings aleatórias únicas)
JWT_SECRET=desenvolvimento_secret_minimo_64_caracteres_aleatorios_aqui_gerar_com_openssl
JWT_REFRESH_SECRET=desenvolvimento_refresh_secret_tambem_64_caracteres_diferentes

# Tempo de expiração dos tokens
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Servidor
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

# Email (configurar com conta Gmail de teste)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=seuemail.teste@gmail.com
EMAIL_PASSWORD=sua_app_password_aqui

# Uploads
UPLOAD_MAX_SIZE=52428800
PDF_SIGNED_URL_EXPIRY=600

# Multas
FINE_PER_DAY=0.50
```

Para gerar secrets JWT seguros, executar:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Para configurar email com Gmail, aceder a Conta Google, Segurança, Verificação em dois passos (ativar se não estiver), App passwords e gerar nova password para "Aplicação personalizada". Usar essa password no campo EMAIL_PASSWORD.

Criar pastas de upload:

```bash
mkdir -p uploads/capas uploads/pdfs
```

**Passo 5: Configurar Frontend**

Abrir novo terminal e navegar para pasta do frontend:

```bash
cd ~/projetos/library-ISLAGaia/isla-gaia-frontend
```

Instalar dependências:

```bash
npm install
```

Criar ficheiro `.env`:

```bash
echo "VITE_API_URL=http://localhost:3000/api" > .env
```

**Passo 6: Iniciar Serviços de Desenvolvimento**

Manter dois terminais abertos. No primeiro terminal, iniciar o backend:

```bash
cd ~/projetos/library-ISLAGaia/isla-gaia-backend
npm run dev
```

O backend iniciará com nodemon na porta 3000 e reiniciará automaticamente quando ficheiros forem modificados.

No segundo terminal, iniciar o frontend:

```bash
cd ~/projetos/library-ISLAGaia/isla-gaia-frontend
npm run dev
```

O Vite dev server iniciará na porta 5173 com hot module replacement ativo.

**Passo 7: Validar Instalação de Desenvolvimento**

Abrir navegador web e aceder a `http://localhost:5173`. A página inicial do catálogo deve carregar. Testar as seguintes funcionalidades:

- Visualizar catálogo de livros
- Pesquisar por título ou autor
- Clicar num livro para ver detalhes
- Abrir modal de login
- Realizar login com credenciais de teste (consultar database.sql para utilizadores de exemplo)
- Aceder ao painel administrativo se login for com conta ADMIN

Verificar terminal do backend para confirmar que pedidos API estão a ser processados sem erros. Verificar terminal do frontend para confirmar que não existem erros de compilação TypeScript ou avisos críticos.

### Instalação em Ambiente de Produção

A instalação em produção requer configurações adicionais de segurança, performance e estabilidade.

**Passo 1: Preparar Servidor**

Aceder ao servidor via SSH:

```bash
ssh usuario@servidor-producao.biblioteca-islagaia.pt
```

Atualizar sistema operativo:

```bash
sudo apt update
sudo apt upgrade -y
```

Instalar dependências de sistema:

```bash
sudo apt install -y curl git nginx mysql-server certbot python3-certbot-nginx ufw
```

Configurar firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

**Passo 2: Instalar Node.js e PM2**

Instalar Node.js LTS via NodeSource:

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

Instalar PM2 globalmente:

```bash
sudo npm install -g pm2
```

Configurar PM2 para iniciar no boot:

```bash
pm2 startup systemd
```

Executar o comando que PM2 mostrar na resposta anterior (será algo como `sudo env PATH=$PATH:/usr/bin...`).

**Passo 3: Configurar MySQL para Produção**

Executar script de segurança do MySQL:

```bash
sudo mysql_secure_installation
```

Responder às perguntas: definir password forte para root, remover utilizadores anónimos, desativar login root remoto, remover base de dados de teste e recarregar privilégios.

Criar base de dados de produção:

```bash
sudo mysql -u root -p
```

```sql
CREATE DATABASE biblioteca_universitaria CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'biblioteca_prod'@'localhost' IDENTIFIED BY 'PASSWORD_FORTE_E_UNICA_GERACAO_ALEATORIA';
GRANT ALL PRIVILEGES ON biblioteca_universitaria.* TO 'biblioteca_prod'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

Transferir ficheiro database.sql para servidor usando scp e importar:

```bash
mysql -u biblioteca_prod -p biblioteca_universitaria < /tmp/database.sql
```

Configurar backups automáticos (criar script em `/usr/local/bin/backup-biblioteca-db.sh`):

```bash
#!/bin/bash
DATA=$(date +%Y%m%d_%H%M%S)
mysqldump -u biblioteca_prod -p'PASSWORD' biblioteca_universitaria | gzip > /var/backups/mysql/biblioteca_${DATA}.sql.gz
find /var/backups/mysql/ -type f -mtime +30 -delete
```

Tornar executável e agendar via cron:

```bash
sudo chmod +x /usr/local/bin/backup-biblioteca-db.sh
sudo crontab -e
```

Adicionar linha: `0 3 * * * /usr/local/bin/backup-biblioteca-db.sh`

**Passo 4: Preparar Aplicação Backend**

Criar utilizador de sistema dedicado:

```bash
sudo useradd -r -s /bin/bash -m -d /var/www/biblioteca biblioteca
```

Clonar repositório:

```bash
sudo mkdir -p /var/www/biblioteca
sudo chown biblioteca:biblioteca /var/www/biblioteca
sudo -u biblioteca git clone https://github.com/[ORGANIZACAO]/library-ISLAGaia.git /var/www/biblioteca/app
```

Configurar backend:

```bash
cd /var/www/biblioteca/app/isla-gaia-backend
sudo -u biblioteca npm ci --production
```

Criar ficheiro `.env` de produção:

```bash
sudo -u biblioteca nano .env
```

Configurar com valores de produção:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=biblioteca_prod
DB_PASSWORD=PASSWORD_FORTE_AQUI
DB_NAME=biblioteca_universitaria

JWT_SECRET=GERAR_SECRET_UNICO_64_CARACTERES_PRODUCAO
JWT_REFRESH_SECRET=GERAR_OUTRO_SECRET_UNICO_64_CARACTERES_PRODUCAO
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

PORT=3000
NODE_ENV=production
FRONTEND_URL=https://biblioteca-islagaia.pt
CORS_ORIGIN=https://biblioteca-islagaia.pt

EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=apikey
EMAIL_PASSWORD=SUA_SENDGRID_API_KEY

UPLOAD_MAX_SIZE=52428800
PDF_SIGNED_URL_EXPIRY=600
FINE_PER_DAY=0.50
```

Criar pastas de upload com permissões corretas:

```bash
sudo -u biblioteca mkdir -p uploads/capas uploads/pdfs
sudo chmod 755 uploads
sudo chmod 755 uploads/capas uploads/pdfs
```

**Passo 5: Iniciar Backend com PM2**

Criar ficheiro de configuração PM2 (`ecosystem.config.js`):

```javascript
module.exports = {
  apps: [{
    name: 'biblioteca-backend',
    script: './server.js',
    cwd: '/var/www/biblioteca/app/isla-gaia-backend',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production'
    },
    error_file: '/var/log/pm2/biblioteca-backend-error.log',
    out_file: '/var/log/pm2/biblioteca-backend-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
```

Iniciar aplicação:

```bash
cd /var/www/biblioteca/app/isla-gaia-backend
sudo -u biblioteca pm2 start ecosystem.config.js
sudo -u biblioteca pm2 save
```

Verificar status:

```bash
sudo -u biblioteca pm2 status
sudo -u biblioteca pm2 logs biblioteca-backend --lines 50
```

**Passo 6: Preparar e Instalar Frontend**

No servidor de desenvolvimento ou CI/CD, fazer build do frontend:

```bash
cd isla-gaia-frontend
echo "VITE_API_URL=https://biblioteca-islagaia.pt/api" > .env
npm ci
npm run build
```

Transferir pasta `dist` para servidor de produção:

```bash
scp -r dist/ usuario@servidor-producao:/tmp/frontend-build
```

No servidor de produção, mover para localização final:

```bash
sudo mkdir -p /var/www/biblioteca/frontend
sudo mv /tmp/frontend-build/* /var/www/biblioteca/frontend/
sudo chown -R www-data:www-data /var/www/biblioteca/frontend
sudo chmod -R 755 /var/www/biblioteca/frontend
```

**Passo 7: Configurar Nginx**

Criar ficheiro de configuração Nginx (`/etc/nginx/sites-available/biblioteca`):

```nginx
server {
    listen 80;
    server_name biblioteca-islagaia.pt www.biblioteca-islagaia.pt;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name biblioteca-islagaia.pt www.biblioteca-islagaia.pt;

    # SSL certificates (will be configured by certbot)
    ssl_certificate /etc/letsencrypt/live/biblioteca-islagaia.pt/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/biblioteca-islagaia.pt/privkey.pem;

    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Root directory for frontend
    root /var/www/biblioteca/frontend;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Frontend routes (SPA)
    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "public, max-age=3600";
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API reverse proxy
    location /api/ {
        proxy_pass http://localhost:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Uploaded files
    location /uploads/ {
        alias /var/www/biblioteca/app/isla-gaia-backend/uploads/;
        add_header Cache-Control "private, max-age=600";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Max upload size
    client_max_body_size 50M;
}
```

Ativar configuração:

```bash
sudo ln -s /etc/nginx/sites-available/biblioteca /etc/nginx/sites-enabled/
sudo nginx -t
```

Se validação passar, recarregar Nginx:

```bash
sudo systemctl reload nginx
```

**Passo 8: Configurar Certificado SSL**

Obter certificado Let's Encrypt:

```bash
sudo certbot --nginx -d biblioteca-islagaia.pt -d www.biblioteca-islagaia.pt
```

Seguir instruções interativas, fornecer email para notificações de expiração e aceitar termos de serviço. Certbot configurará automaticamente SSL no Nginx e agendará renovação automática.

Testar renovação automática:

```bash
sudo certbot renew --dry-run
```

**Passo 9: Configurar Job Agendado de Multas**

O backend inclui um serviço de processamento de multas que deve executar diariamente. Criar script (`/usr/local/bin/process-fines.sh`):

```bash
#!/bin/bash
cd /var/www/biblioteca/app/isla-gaia-backend
/usr/bin/node -e "require('./services/fineService').processFines()"
```

Tornar executável e agendar:

```bash
sudo chmod +x /usr/local/bin/process-fines.sh
sudo crontab -e
```

Adicionar: `0 2 * * * /usr/local/bin/process-fines.sh >> /var/log/biblioteca-fines.log 2>&1`

### Validações Pós-Instalação

Após concluir a instalação, executar as seguintes validações para garantir que o sistema está operacional.

**Health Check do Backend**

Executar:

```bash
curl http://localhost:3000/api/health
```

Resposta esperada:

```json
{"status":"ok","timestamp":"2025-12-20T10:30:00.000Z","uptime":120}
```

**Validação do Frontend**

Aceder via navegador ao endereço configurado (desenvolvimento: `http://localhost:5173`, produção: `https://biblioteca-islagaia.pt`). Verificar que a página inicial carrega sem erros no console do navegador.

**Smoke Tests Funcionais**

Realizar os seguintes testes manuais:

1. Pesquisar livro no catálogo por palavra-chave
2. Visualizar detalhes de um livro
3. Realizar login com utilizador de teste
4. Aceder ao perfil de utilizador
5. Para conta admin, aceder ao painel administrativo
6. Testar envio de email através de funcionalidade de recuperação de password

**Verificação de Logs**

Em desenvolvimento, verificar terminais onde backend e frontend estão a executar. Em produção, verificar logs PM2:

```bash
sudo -u biblioteca pm2 logs biblioteca-backend --lines 100
```

Verificar logs Nginx:

```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

Não devem existir erros críticos (status 500, stack traces, connection refused).

**Verificação de Performance**

Testar latência de endpoints principais:

```bash
curl -w "@-" -o /dev/null -s 'http://localhost:3000/api/health' <<'EOF'
time_namelookup:  %{time_namelookup}\n
time_connect:  %{time_connect}\n
time_starttransfer:  %{time_starttransfer}\n
time_total:  %{time_total}\n
EOF
```

O `time_total` deve ser inferior a 500ms para health check.

**Verificação de Conectividade de Base de Dados**

No backend, verificar que conexões MySQL estão funcionais através dos logs ou executando query de teste:

```bash
mysql -u biblioteca_user -p biblioteca_universitaria -e "SELECT COUNT(*) FROM users;"
```

Deve retornar número de utilizadores sem erros.

### Resolução de Problemas Comuns

**Problema: Backend não inicia - erro "EADDRINUSE"**

Causa: Porta 3000 já está em uso por outro processo.

Solução: Identificar processo `sudo lsof -i :3000` e terminá-lo ou alterar PORT no ficheiro `.env` do backend.

**Problema: Frontend não consegue comunicar com backend - erro CORS**

Causa: Configuração CORS_ORIGIN incorreta ou frontend a aceder de URL não permitida.

Solução: Verificar que FRONTEND_URL e CORS_ORIGIN no `.env` do backend correspondem exatamente ao URL usado pelo frontend. Em desenvolvimento, deve ser `http://localhost:5173`.

**Problema: MySQL connection refused**

Causa: Serviço MySQL não está a executar ou credenciais incorretas.

Solução: Verificar status `sudo systemctl status mysql`, reiniciar se necessário `sudo systemctl restart mysql` e validar credenciais no `.env`.

**Problema: Uploads de ficheiros falham**

Causa: Pastas uploads não existem ou permissões incorretas.

Solução: Criar pastas `mkdir -p uploads/capas uploads/pdfs` e garantir permissões de escrita para utilizador que executa Node.js.

**Problema: Certificado SSL não renova automaticamente**

Causa: Certbot cron job não configurado ou falha na validação.

Solução: Verificar `sudo systemctl status certbot.timer` e testar renovação manual `sudo certbot renew --dry-run`.

**Problema: PM2 não reinicia após reboot do servidor**

Causa: PM2 startup não foi configurado.

Solução: Executar `pm2 startup systemd` e seguir instruções mostradas.

### Próximos Passos Após Instalação

Após instalação bem-sucedida, consultar os seguintes documentos para operação e manutenção contínua:

- `sprintd/operations-manual.md` - Procedimentos operacionais diários
- `sprintd/maintenance-plan.md` - Plano de atualizações e manutenção
- `sprintd/deployment-guide.md` - Guia para deploys de novas versões

Para configuração de monitorização e alertas, consultar secção de monitorização no Operations Manual.

---

**Documento:** Manual de Instalação v1.0
**Última Atualização:** 2025-12-20
**Próxima Revisão:** 2026-03-20
