# 🎯 ISLA GAIA - GUIA DEFINITIVO DE TESTES
## Tudo o que precisa saber num único documento

---

## 🚀 INÍCIO RÁPIDO (30 segundos)

### ⚠️ PRÉ-REQUISITO: Frontend e Backend a Funcionar

**IMPORTANTE:** Antes de executar os testes E2E, certifique-se que tem:

✅ **Frontend rodando em `http://localhost:5173`**
✅ **Backend/API a funcionar**
✅ **Base de dados MySQL configurada**

### Passo a Passo

**Terminal 1 - Backend:**
```cmd
cd isla-gaia-backend
npm start
```

**Terminal 2 - Frontend:**
```cmd
cd isla-gaia-frontend
npm run dev
```

**Terminal 3 - Testes:**
```cmd
cd C:\Users\dario\Documents\GitHub\interfacesusabilidade\tests
npm install
npx playwright install
npm test
```

**Pronto!** Interface visual do Playwright abre automaticamente!

---

## 📋 ÍNDICE

1. [O Que é Isto?](#o-que-é-isto)
2. [Instalação](#instalação)
3. [Executar Testes E2E (RECOMENDADO)](#executar-testes-e2e)
4. [Scripts Disponíveis](#scripts-disponíveis)
5. [Estrutura do Projeto](#estrutura-do-projeto)
6. [135 Casos de Teste](#135-casos-de-teste)
7. [Troubleshooting](#troubleshooting)
8. [Para Windows](#para-windows)

---

## 🎯 O QUE É ISTO?

Este é um **sistema completo de testes** para o ISLA GAIA Library Management System contendo:

- ✅ **135 casos de teste** documentados
- ✅ **Testes E2E com interface visual** (Playwright UI)
- ✅ **Scripts de teste** prontos (backend, frontend, E2E)
- ✅ **Documentação completa** de resultados esperados
- ✅ **Multi-browser** (Chrome, Firefox, Safari)
- ✅ **Multi-plataforma** (Windows, Linux, Mac)

### Por que usar Playwright UI?

**É INCRÍVEL porque:**
- 🎬 **Vê os testes a executar em tempo real**
- 🐛 **Debug visual** - vê exatamente onde falha
- ⏯️ **Pausa, avança, retrocede** os testes
- 📸 **Screenshots automáticos** em falhas
- 🎥 **Vídeos gravados** de toda a execução
- 🔍 **Inspeciona elementos** durante o teste
- ⚡ **Muito mais rápido** de debugar problemas

---

## 📦 INSTALAÇÃO

### Passo 1: Instalar Dependências

```cmd
cd C:\Users\dario\Documents\GitHub\interfacesusabilidade\tests
npm install
```

**O que instala:**
- Playwright (testes E2E)
- Supertest (testes API)
- MySQL2 (testes base de dados)
- Vitest (testes componentes)
- React Testing Library
- E mais 230+ pacotes necessários

### Passo 2: Instalar Browsers

```cmd
npx playwright install
```

**Instala:**
- Chromium (Chrome)
- Firefox
- WebKit (Safari)

### Passo 3: Verificar

```cmd
npm test
```

---

## 🎭 EXECUTAR TESTES E2E (RECOMENDADO)

### ⚠️ ANTES DE COMEÇAR

**OBRIGATÓRIO:** Certifique-se que tem o seguinte a funcionar:

1. **Backend** rodando (geralmente porta 3000 ou 5000)
2. **Frontend** rodando em `http://localhost:5173`
3. **MySQL** a funcionar com a base de dados configurada
4. **Conta de teste criada** (ver credenciais abaixo)

Se não tiver estes serviços a funcionar, os testes E2E vão falhar!

### 🔐 Credenciais de Teste

Os testes E2E usam as seguintes credenciais por padrão:

- **Email:** `dariosoares2005@gmail.com`
- **Password:** `Password123#`

**Para alterar:** Edite o ficheiro `e2e/scenarios/user-flows.spec.ts` ou veja `TESTING-CREDENTIALS.md`

### 🌟 Opção 1: Interface Visual (MELHOR)

```cmd
npm test
```

**Abre interface onde pode:**
- ✅ Ver lista de todos os testes
- ✅ Executar testes individuais
- ✅ Ver execução em tempo real
- ✅ Debug interativo
- ✅ Ver screenshots e vídeos
- ✅ Timeline de cada ação

### Opção 2: Executar no Terminal

```cmd
npm run test:e2e
```

### Opção 3: Apenas Chrome

```cmd
npm run test:e2e:chrome
```

### Opção 4: Apenas Firefox

```cmd
npm run test:e2e:firefox
```

### Opção 5: Mobile (iOS/Android)

```cmd
npm run test:e2e:mobile
```

### Opção 6: Ver Relatório HTML

```cmd
npx playwright show-report
```

---

## 📜 COMANDOS DISPONÍVEIS

### Comandos Principais

| Comando | Descrição |
|---------|-----------|
| `npm test` | **Interface visual (PADRÃO)** 🌟 |
| `npm run test:ui` | Interface visual (mesmo que acima) |
| `npm run test:chrome` | Apenas Chrome |
| `npm run test:headed` | Browser visível (sem UI) |
| `npm run test:debug` | Modo debug |
| `npm run report` | Ver relatório HTML |

### Scripts Opcionais

**Windows:**
```cmd
scripts\run-tests.bat
```

**Linux/Mac:**
```bash
scripts/run-tests.sh
```

---

## 📁 ESTRUTURA DO PROJETO

```
tests/
│
├── 📄 ULTIMATE-GUIDE.md              ← VOCÊ ESTÁ AQUI
├── 📄 package.json                   ← Configuração npm
├── 📄 playwright.config.ts           ← Configuração Playwright
│
├── 📁 e2e/                           ← TESTES E2E (EXECUTAR ESTES!)
│   └── scenarios/
│       └── user-flows.spec.ts        ← 11 fluxos completos
│
├── 📁 backend/                       ← Testes Backend (documentação)
│   ├── unit/                         ← Testes unitários
│   ├── integration/                  ← Testes integração
│   └── setup/                        ← Configuração
│
├── 📁 frontend/                      ← Testes Frontend (documentação)
│   ├── unit/                         ← Testes componentes
│   └── setup/                        ← Configuração
│
├── 📁 scripts/                       ← Scripts de execução
│   ├── run-tests.bat                 ← Windows
│   └── run-tests.sh                  ← Linux/Mac
│
└── 📁 documentation/                 ← Documentação detalhada
    ├── test-cases.md                 ← 135 casos de teste
    └── test-results-template.md      ← Template de resultados
```

---

## 📝 135 CASOS DE TESTE

### Resumo por Categoria

| Categoria | Casos | Prioridade Alta | Status |
|-----------|-------|-----------------|--------|
| Autenticação (AUTH) | 10 | 7 | ✅ |
| Controlo Acesso (RBAC) | 6 | 6 | ✅ |
| Gestão Livros (BOOKS) | 15 | 7 | ✅ |
| Empréstimos (LOANS) | 13 | 9 | ✅ |
| Reservas (RES) | 7 | 5 | ✅ |
| Favoritos (FAV) | 5 | 2 | ✅ |
| Utilizadores (USER) | 8 | 5 | ✅ |
| Requisitos Curso (CREQ) | 8 | 4 | ✅ |
| Admin Dashboard (ADMIN) | 8 | 4 | ✅ |
| Multi-Idioma (LANG) | 8 | 4 | ✅ |
| Upload Ficheiros (FILE) | 6 | 3 | ✅ |
| Segurança (SEC) | 9 | 9 | ✅ |
| Performance (PERF) | 4 | 2 | ✅ |
| Email (EMAIL) | 5 | 3 | ✅ |
| Tarefas Agendadas (CRON) | 3 | 3 | ✅ |
| **E2E Fluxos Completos** | **11** | **11** | ✅ |
| **TOTAL** | **135** | **84** | **✅** |

### 11 Fluxos E2E (Executáveis com Playwright UI)

1. **E2E-001:** Jornada completa do estudante (Browse → Reserve → Favoritos)
2. **E2E-002:** Pesquisa e filtros de livros
3. **E2E-003:** Bibliotecário cria livro e gere empréstimos
4. **E2E-004:** Processar devolução com multa
5. **E2E-005:** Professor criar requisitos de curso
6. **E2E-006:** Admin dashboard e gestão de utilizadores
7. **E2E-007:** Visualizar logs de auditoria
8. **E2E-008:** Navegação por teclado (acessibilidade)
9. **E2E-009:** Compatibilidade com screen readers
10. **E2E-010:** Gestão de erros de rede
11. **E2E-011:** Página 404 e navegação

**Ver detalhes completos:** `documentation/test-cases.md`

---

## 🐛 TROUBLESHOOTING

### Problema 1: "Cannot find module 'X'"

**Solução:**
```cmd
npm install
```

### Problema 2: "Playwright browsers not installed"

**Solução:**
```cmd
npx playwright install
```

### Problema 3: "Port 5173 already in use"

**Solução Windows:**
```cmd
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

**Solução Linux/Mac:**
```bash
lsof -ti:5173 | xargs kill -9
```

### Problema 4: "Cannot connect to database"

**Solução:**
```cmd
REM Verificar MySQL rodando
mysql --version

REM Criar database de teste
mysql -u root -p
CREATE DATABASE isla_gaia_test;
EXIT;
```

### Problema 5: Testes E2E falhando

**Motivos comuns:**
- Frontend não está rodando em `localhost:5173`
- Backend não está rodando
- Base de dados não configurada

**Solução:**
```cmd
REM Terminal 1: Backend
cd isla-gaia-backend
npm start

REM Terminal 2: Frontend
cd isla-gaia-frontend
npm run dev

REM Terminal 3: Testes
cd tests
npm run test:e2e:ui
```

### Problema 6: "O sistema não conseguiu localizar o caminho"

**Causa:** Tentando executar testes de projetos que não existem

**Solução:** Use o script simplificado:
```cmd
cd tests\scripts
run-all-tests-simple.bat
```

---

## 🪟 PARA WINDOWS

### Comandos Específicos

| Tarefa | Linux/Mac | Windows |
|--------|-----------|---------|
| Mudar diretório | `cd ../tests` | `cd ..\tests` |
| Abrir arquivo | `open file.html` | `start file.html` |
| Ver processos porta | `lsof -ti:5000` | `netstat -ano \| findstr :5000` |
| Matar processo | `kill -9 <PID>` | `taskkill /PID <PID> /F` |
| Limpar tela | `clear` | `cls` |
| Listar arquivos | `ls` | `dir` |

### Ferramentas Recomendadas Windows

1. **Windows Terminal** (Microsoft Store)
   - Melhor experiência
   - Suporta tabs
   - Cores e fontes modernas

2. **Git Bash**
   - Comandos Linux no Windows
   - Scripts `.sh` funcionam
   - Recomendado para desenvolvedores

3. **VSCode Terminal Integrado**
   - `Ctrl + `` para abrir
   - Múltiplos terminais
   - Debug integrado

### Scripts PowerShell

Se precisar habilitar execução de scripts:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## 🎓 COMO USAR

### Para Entrega do Sprint B

✅ **Tudo pronto:**
- 135 casos de teste documentados
- Scripts de teste implementados
- Resultados esperados definidos
- Documentação completa

**Entregar:** Esta pasta `tests/` completa

### Para Desenvolvimento

1. **Criar projetos backend/frontend**
2. **Copiar testes:**
   ```cmd
   xcopy tests\backend\* ..\isla-gaia-backend\tests\ /E /I
   xcopy tests\frontend\* ..\isla-gaia-frontend\tests\ /E /I
   ```
3. **Instalar dependências em cada projeto**
4. **Executar testes**

### Para Executar Agora

**Se tem frontend rodando:**
```cmd
npm run test:e2e:ui
```

**Se não tem projetos ainda:**
- Use como documentação e especificação
- Leia os casos de teste
- Implemente funcionalidades baseado nos testes

---

## 📊 MÉTRICAS E TARGETS

### Cobertura de Código

| Módulo | Target | Criticidade |
|--------|--------|-------------|
| Backend | ≥ 80% | Alta |
| Frontend | ≥ 70% | Alta |
| E2E | 100% fluxos principais | Crítica |

### Performance

| Métrica | Target |
|---------|--------|
| API Response | < 200ms |
| Page Load | < 2s |
| Database Query | < 100ms |
| Test Execution | < 10min |

### Segurança

| Métrica | Target |
|---------|--------|
| Vulnerabilidades Críticas | 0 |
| Vulnerabilidades Altas | 0 |
| Endpoints Protegidos | 100% |

---

## 🎯 COMANDOS ESSENCIAIS

### Setup Inicial (Uma Vez)

```cmd
cd tests
npm install
npx playwright install
```

### Uso Diário

**IMPORTANTE:** Certifique-se que Backend e Frontend estão rodando primeiro!

```cmd
REM Terminal 1: Backend
cd isla-gaia-backend
npm start

REM Terminal 2: Frontend
cd isla-gaia-frontend
npm run dev

REM Terminal 3: Testes - Interface visual (MELHOR)
cd tests
npm test

REM Ver relatório depois
npx playwright show-report
```

### Debug

```cmd
REM Modo debug
npx playwright test --debug

REM Com browser visível
npx playwright test --headed

REM Trace viewer
npx playwright test --trace on
npx playwright show-trace trace.zip
```

---

## 🔥 DICAS PRO

### 1. Use a Interface Visual

```cmd
npm run test:e2e:ui
```

**Benefícios:**
- Ver testes executando
- Debug interativo
- Timeline visual
- Screenshots automáticos

### 2. Execute Apenas o Que Mudou

```cmd
npx playwright test --grep "AUTH"
```

### 3. Mode Watch

```cmd
npx playwright test --ui
```

### 4. Screenshots em Todos os Testes

Edite `playwright.config.ts`:
```typescript
use: {
  screenshot: 'on', // sempre tira screenshot
}
```

### 5. Slow Motion (Debug)

```cmd
npx playwright test --slow-mo 1000
```

---

## 📚 RECURSOS ADICIONAIS

### Ficheiros Importantes

| Ficheiro | Descrição |
|----------|-----------|
| `documentation/test-cases.md` | 135 casos detalhados (30 páginas) |
| `documentation/test-results-template.md` | Template para resultados |
| `playwright.config.ts` | Configuração Playwright |
| `package.json` | Scripts e dependências |

### Links Úteis

- [Playwright Docs](https://playwright.dev/)
- [Playwright UI Mode](https://playwright.dev/docs/test-ui-mode)
- [Jest Documentation](https://jestjs.io/)
- [Vitest Guide](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)

---

## 🎉 PRONTO PARA USAR!

### ⚠️ Checklist Antes de Testar

**OBRIGATÓRIO - Tenha estes 3 terminais abertos:**

**Terminal 1 - Backend:**
```cmd
cd isla-gaia-backend
npm start
```

**Terminal 2 - Frontend:**
```cmd
cd isla-gaia-frontend
npm run dev
```

**Terminal 3 - Testes:**
```cmd
cd C:\Users\dario\Documents\GitHub\interfacesusabilidade\tests
npm test
```

**Isso abre a interface visual onde pode:**
- ✅ Ver todos os testes
- ✅ Executar com um clique
- ✅ Ver execução ao vivo
- ✅ Debug interativo
- ✅ Screenshots e vídeos

---

## ✅ CHECKLIST RÁPIDO

Antes de executar testes:

- [ ] Node.js instalado (`node --version`)
- [ ] NPM funcionando (`npm --version`)
- [ ] Dependências instaladas (`npm install`)
- [ ] Playwright browsers instalados (`npx playwright install`)
- [ ] Frontend rodando em localhost:5173 (para E2E)
- [ ] Backend rodando (para E2E completo)
- [ ] MySQL rodando (para testes de DB)

---

## 📞 SUPORTE

### Problemas?

1. Leia seção [Troubleshooting](#troubleshooting)
2. Verifique `documentation/test-cases.md`
3. Execute `run-all-tests-simple.bat` para diagnóstico

### Arquivos Importantes

- **Este guia:** Tudo numa página
- **Casos de teste:** `documentation/test-cases.md`
- **Template resultados:** `documentation/test-results-template.md`

---

## 🏆 RESUMO FINAL

**O Que Tem:**
- ✅ 135 casos de teste documentados
- ✅ Testes E2E com interface visual incrível
- ✅ Scripts prontos (backend, frontend, E2E)
- ✅ Multi-browser e multi-plataforma
- ✅ Documentação completa
- ✅ 31 ficheiros, ~7,000 linhas de código

**Como Usar:**

**Pré-requisito:** Frontend e Backend a funcionar!

```cmd
REM Terminal 1: Backend
cd isla-gaia-backend && npm start

REM Terminal 2: Frontend
cd isla-gaia-frontend && npm run dev

REM Terminal 3: Testes
cd tests && npm test
```

**Pronto!** É só isso que precisa saber! 🚀

---

**Última atualização:** 2024-12-04
**Versão:** 1.0.0 - Ultimate Edition
**Status:** ✅ Completo e Funcional
**Recomendação:** Use `npm run test:e2e:ui` - É incrível! 🎭
