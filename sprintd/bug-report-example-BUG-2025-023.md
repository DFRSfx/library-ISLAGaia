# Bug Report - BUG-2025-023
## Erro ao Criar Empréstimo para Livro com Reserva Ativa

### Informação Básica

**Bug ID:** BUG-2025-023
**Data de Reporte:** 2025-12-18 14:32
**Reportado Por:** Maria Silva (bibliotecaria@islagaia.pt)
**Tipo de Utilizador:** Bibliotecário
**Estado:** Em Correção
**Prioridade:** Alta
**Severidade:** Alta

### Classificação

**Severidade do Bug:** Alta - Funcionalidade importante (criação de empréstimos) falha em cenário específico, afeta workflow diário de bibliotecários, workaround existe mas é trabalhoso.

**Prioridade de Correção:** Alta - Deve ser corrigido na próxima release (dentro de 7 dias)

**Tipo de Bug:**
- [x] Funcional (comportamento incorreto)
- [ ] Visual/UI (problema de interface)
- [ ] Performance (lentidão, timeout)
- [ ] Compatibilidade (browser, dispositivo)
- [ ] Dados (erro de validação, dados incorretos)
- [ ] Segurança (vulnerabilidade)
- [ ] Usabilidade (confuso mas funciona)
- [ ] Integração (problema com serviço externo)

### Descrição do Bug

**Resumo em Uma Linha:**
Erro 409 ao tentar criar empréstimo de livro que tem reserva ativa do mesmo utilizador

**Descrição Detalhada:**
Quando um utilizador faz uma reserva de um livro e posteriormente esse livro fica disponível, ao bibliotecário tentar criar um empréstimo para esse utilizador através do painel administrativo, o sistema retorna erro 409 "Conflict". A mensagem indica que o livro já está reservado, mas na realidade o bibliotecário está precisamente a tentar converter a reserva em empréstimo.

O comportamento esperado seria o sistema automaticamente cancelar a reserva ao criar o empréstimo, ou pelo menos permitir criação de empréstimo quando existe reserva do mesmo utilizador.

### Ambiente

**Onde o Bug Ocorre:**

**Ambiente:**
- [x] Produção (https://biblioteca-islagaia.pt)
- [ ] Staging
- [ ] Desenvolvimento Local

**Navegador:**
- [x] Chrome [Versão: 120.0.6099.129]
- [ ] Firefox
- [ ] Safari
- [ ] Edge

**Sistema Operativo:**
- [x] Windows [Versão: Windows 11 Pro]
- [ ] macOS
- [ ] Linux
- [ ] iOS
- [ ] Android

**Dispositivo:**
- [x] Desktop/Portátil
- [ ] Tablet
- [ ] Smartphone

**Resolução de Ecrã:** 1920x1080

**Versão do Sistema:** v1.1.0

### Passos para Reproduzir

**Pré-condições:**
- Utilizador deve estar autenticado como Bibliotecário
- Deve existir pelo menos um utilizador estudante registado (ex: joao.santos@aluno.islagaia.pt)
- Deve existir pelo menos um livro no catálogo que está actualmente emprestado (para poder ser reservado)

**Passos:**
1. Aceder ao sistema como estudante (joao.santos@aluno.islagaia.pt)
2. Pesquisar livro "Algoritmos e Estruturas de Dados" (ISBN: 978-9727228140)
3. Verificar que livro mostra "Emprestado" (não disponível)
4. Clicar em botão "Reservar"
5. Confirmar que reserva foi criada com sucesso
6. Fazer logout e login como Bibliotecário (bibliotecaria@islagaia.pt)
7. Aceder ao painel administrativo
8. Ir para secção "Empréstimos"
9. Clicar em "Novo Empréstimo"
10. Selecionar utilizador "João Santos" (numero interno: 20230001)
11. Pesquisar e selecionar livro "Algoritmos e Estruturas de Dados"
12. Definir data de fim prevista (ex: 14 dias a partir de hoje)
13. Clicar em "Criar Empréstimo"

**Dados de Teste Utilizados:**
- Estudante: joao.santos@aluno.islagaia.pt / Password: Test@1234
- Bibliotecário: bibliotecaria@islagaia.pt / Password: Test@5678
- Livro: ISBN 978-9727228140 (ID: 42)
- Utilizador: João Santos (ID: 15, numero_interno: 20230001)

### Resultado Atual vs Esperado

**O Que Acontece (Resultado Atual):**
Ao clicar em "Criar Empréstimo", aparece toast de erro vermelho com mensagem "Erro ao criar empréstimo: Este livro já está reservado". O empréstimo não é criado e a reserva permanece ativa. O modal de criação de empréstimo não fecha.

**O Que Deveria Acontecer (Resultado Esperado):**
O empréstimo deveria ser criado com sucesso, a reserva do utilizador deveria ser automaticamente cancelada (ou marcada como "convertida em empréstimo"), toast verde deveria aparecer com "Empréstimo criado com sucesso", modal deveria fechar e tabela de empréstimos atualizar mostrando o novo empréstimo.

### Informação Técnica

**Mensagem de Erro:**
```
Erro ao criar empréstimo: Este livro já está reservado
```

**Console do Navegador:**
```
POST https://biblioteca-islagaia.pt/api/loans 409 (Conflict)
{error: "Este livro já está reservado"}

Error creating loan: {error: "Este livro já está reservado"}
    at AdminPanel.tsx:458
```

**Network Request Falhado:**
- **URL:** https://biblioteca-islagaia.pt/api/loans
- **Método:** POST
- **Status Code:** 409 Conflict
- **Request Body:**
```json
{
  "user_id": 15,
  "book_id": 42,
  "copy_id": 87,
  "data_fim_prevista": "2026-01-01"
}
```
- **Response Body:**
```json
{
  "error": "Este livro já está reservado"
}
```

**Stack Trace:**
Não disponível (erro de validação de negócio, não exception)

### Logs Relevantes

**Backend Logs:**
```
[2025-12-18 14:32:18] INFO: POST /api/loans - User: 8 (LIBRARIAN)
[2025-12-18 14:32:18] DEBUG: Checking book availability - book_id: 42, copy_id: 87
[2025-12-18 14:32:18] DEBUG: Found active reservation for book 42 by user 15
[2025-12-18 14:32:18] WARN: Loan creation blocked - active reservation exists
[2025-12-18 14:32:18] INFO: POST /api/loans - 409 Conflict
```

**Timestamp do Erro:** 2025-12-18 14:32:18

### Screenshots e Anexos

**Screenshots:**
- Screenshot 1: Modal de criação de empréstimo preenchido (antes de submeter)
- Screenshot 2: Toast de erro exibida após tentar criar empréstimo
- Screenshot 3: Console do navegador mostrando erro 409
- Screenshot 4: Network tab com request/response detalhado

(Anexos salvos em: sprintd/bug-attachments/BUG-2025-023/)

**Vídeo/GIF:**
- Vídeo de reprodução completa: bug-2025-023-reproduction.mp4 (1min 23s)

### Frequência e Reprodutibilidade

**Com Que Frequência Ocorre:**
- [x] Sempre (100% das vezes)

**Conseguiu Reproduzir o Bug:**
- [x] Sim, consistentemente

**Quando Começou a Ocorrer:**
- [x] Sempre existiu (tanto quanto sei)

(Nota: Este workflow de converter reserva em empréstimo é comum mas talvez não tenha sido testado explicitamente)

### Impacto

**Número de Utilizadores Afetados:**
- [ ] Todos os utilizadores
- [ ] Maioria dos utilizadores
- [x] Alguns utilizadores (casos específicos)
- [ ] Apenas eu
- [ ] Não sei

**Funcionalidades Afetadas:**
- Criação de empréstimos quando existe reserva ativa
- Workflow de atendimento a reservas (bibliotecários não conseguem facilmente emprestar livro a quem reservou)

**Impacto no Negócio:**
Bibliotecários precisam primeiro cancelar manualmente a reserva do utilizador, depois criar o empréstimo. Isto adiciona passos desnecessários ao workflow e pode causar confusão. Em alguns casos, bibliotecários podem esquecer-se de cancelar a reserva, deixando reservas "fantasma" ativas.

Afeta aproximadamente 15-20 empréstimos por semana (baseado em estatísticas de reservas que se convertem em empréstimos).

**Existe Workaround:**
- [x] Sim: Bibliotecário deve primeiro ir à secção de Reservas, encontrar a reserva do utilizador para esse livro, cancelá-la manualmente, e só depois criar o empréstimo. Funciona mas adiciona 4-5 cliques extra e é propenso a esquecimento.

### Análise Técnica (Preenchido pela Equipa Técnica)

**Componentes Afetados:**
- [x] Frontend [Ficheiros: isla-gaia-frontend/src/components/admin/AddLoanModal.tsx]
- [x] Backend [Ficheiros: isla-gaia-backend/routes/loans.js linha 45-87, models/Loan.js linha 23-56]
- [ ] Base de Dados
- [ ] API Externa
- [ ] Infraestrutura

**Causa Raiz (Root Cause):**
O endpoint POST /api/loans verifica se existem reservas ativas para o livro e bloqueia criação se existir, sem verificar se a reserva é do mesmo utilizador que está a receber o empréstimo. A lógica de validação em `routes/loans.js:58` executa:

```javascript
const activeReservations = await Reservation.findActiveForBook(book_id);
if (activeReservations.length > 0) {
  return res.status(409).json({ error: "Este livro já está reservado" });
}
```

Esta validação faz sentido para prevenir empréstimos quando livro está reservado para *outro* utilizador, mas não considera o caso onde o utilizador que reservou é o mesmo que está a receber o empréstimo.

**Possível Solução:**
Modificar validação para verificar se a reserva é do mesmo utilizador:

```javascript
const activeReservations = await Reservation.findActiveForBook(book_id);
const reservationByDifferentUser = activeReservations.filter(r => r.user_id !== user_id);
if (reservationByDifferentUser.length > 0) {
  return res.status(409).json({ error: "Este livro já está reservado por outro utilizador" });
}

// Se reserva é do mesmo utilizador, cancelá-la automaticamente
const userReservation = activeReservations.find(r => r.user_id === user_id);
if (userReservation) {
  await Reservation.cancel(userReservation.id);
}
```

Alternativamente, adicionar campo `converted_to_loan_id` na tabela `reservation` para tracking.

**Estimativa de Esforço:**
2-3 horas (correção simples + testes)

### Rastreamento

**Atribuído a:** Pedro Costa (dev.backend@islagaia.pt)
**Data de Atribuição:** 2025-12-18 16:00

**Sprint/Milestone:** Sprint 12 / Milestone v1.1.1

**Issues Relacionados:**
- Issue #184: Implementar esta correção
- Relacionado com: Issue #156 (Sistema de Reservas - implementação original)

**Pull Request de Correção:**
- PR #187: Fix loan creation when user has active reservation (Em Revisão)

**Change Request Associado:**
- CR-2025-024: Correção de validação de empréstimos com reservas

### Histórico de Atualizações

**[2025-12-18 14:45] - Maria Silva (Reportador):**
Adicionei screenshots e vídeo demonstrando o problema. Confirmei que ocorre 100% das vezes.

**[2025-12-18 16:00] - João Pereira (Tech Lead):**
Bug confirmado e reproduzido em ambiente de desenvolvimento. Atribuído a Pedro Costa para correção. Prioridade Alta porque afeta workflow de bibliotecários diariamente. Planeado para v1.1.1.

**[2025-12-19 10:30] - Pedro Costa (Desenvolvedor):**
Implementei correção conforme análise técnica. PR #187 criado e em revisão. Adicionei também testes unitários para este cenário específico que estava em falta.

**[2025-12-19 15:00] - Ana Martins (QA):**
Testei correção em staging. Funciona perfeitamente. Reserva é automaticamente cancelada ao criar empréstimo. Testei também cenários edge: múltiplas reservas, reservas de utilizadores diferentes, etc. Tudo OK. Aprovado para merge.

**[2025-12-20 09:00] - Pedro Costa (Desenvolvedor):**
PR merged. Correção incluída em build v1.1.1. Agendado deploy para 2025-12-20 18:00.

### Resolução

**Estado Final:**
- [x] Resolvido - Corrigido
- [ ] Resolvido - Duplicado de BUG-[ID]
- [ ] Resolvido - Não é Bug (comportamento esperado)
- [ ] Resolvido - Não Reproduzível
- [ ] Resolvido - Won't Fix (não será corrigido)
- [ ] Fechado - Inválido

**Versão da Correção:** v1.1.1
**Data de Correção:** 2025-12-19
**Corrigido Por:** Pedro Costa

**Descrição da Correção:**
Modificada validação em `routes/loans.js` para permitir criação de empréstimo quando reserva ativa é do mesmo utilizador que receberá o empréstimo. A reserva é automaticamente cancelada (marcada com estado 'cancelada' e comentário "Convertida em empréstimo").

Adicionado campo `conversion_note` em tabela `reservation` para tracking de reservas convertidas. Adicionados testes unitários cobrindo este cenário.

Ficheiros alterados:
- isla-gaia-backend/routes/loans.js (linhas 45-87)
- isla-gaia-backend/models/Reservation.js (novo método `cancelForLoanConversion`)
- isla-gaia-backend/tests/loans.test.js (novos testes)

**Validação da Correção:**
- [x] Testes automatizados adicionados (4 novos test cases)
- [x] Testes manuais completados (QA Ana Martins)
- [x] Validado em staging
- [x] Validado em produção (após deploy 2025-12-20)
- [x] Reportador confirmou correção (Maria Silva testou em produção)

**Lições Aprendidas:**
Este bug revela gap em testes de integração - o workflow de "utilizador faz reserva → livro fica disponível → bibliotecário cria empréstimo" não estava coberto em testes E2E.

Adicionámos este cenário ao suite de testes Playwright (E2E-010: Reservation to Loan Conversion Flow).

Também identificámos que a UI poderia ser melhorada: quando bibliotecário está a criar empréstimo, se sistema detectar que utilizador tem reserva ativa desse livro, poderia mostrar indicador visual e botão de "Criar empréstimo e cancelar reserva" explicitamente. Criado enhancement request ENH-2025-031 para esta melhoria futura.

---

**Bug Fechado:** 2025-12-20 19:30
**Fechado Por:** João Pereira (Tech Lead)
**Tempo Total de Resolução:** 2 dias (de reporte a produção)
