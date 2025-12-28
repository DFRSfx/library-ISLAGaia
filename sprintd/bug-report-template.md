# Bug Report Template
## Sistema de Gestão Bibliotecária ISLA GAIA

### Informação Básica

**Bug ID:** BUG-[AAAA]-[NNN] _(Exemplo: BUG-2025-001)_
**Data de Reporte:** [AAAA-MM-DD HH:MM]
**Reportado Por:** [Nome completo e email]
**Tipo de Utilizador:** [Estudante / Professor / Bibliotecário / Administrador / Visitante]
**Estado:** [Novo / Em Análise / Confirmado / Em Correção / Resolvido / Fechado / Duplicado / Não é Bug]
**Prioridade:** [Crítica / Alta / Média / Baixa]
**Severidade:** [Crítica / Alta / Média / Baixa]

### Classificação

**Severidade do Bug:**

- **Crítica:** Sistema indisponível, perda de dados, vulnerabilidade de segurança grave, funcionalidade principal completamente quebrada (login, catálogo, empréstimos)
- **Alta:** Funcionalidade importante não funciona, workaround difícil ou inexistente, afeta muitos utilizadores
- **Média:** Funcionalidade funciona parcialmente, workaround disponível, afeta utilizadores específicos
- **Baixa:** Problema cosmético, funcionalidade menor afetada, impacto mínimo

**Prioridade de Correção:**

- **Crítica:** Corrigir imediatamente (hotfix em <24h)
- **Alta:** Corrigir na próxima release (<7 dias)
- **Média:** Corrigir em 2-4 semanas
- **Baixa:** Corrigir quando possível (backlog)

**Tipo de Bug:**
- [ ] Funcional (comportamento incorreto)
- [ ] Visual/UI (problema de interface)
- [ ] Performance (lentidão, timeout)
- [ ] Compatibilidade (browser, dispositivo)
- [ ] Dados (erro de validação, dados incorretos)
- [ ] Segurança (vulnerabilidade)
- [ ] Usabilidade (confuso mas funciona)
- [ ] Integração (problema com serviço externo)
- [ ] Outro: [especificar]

### Descrição do Bug

**Resumo em Uma Linha:**
[Descrição muito breve do problema - exemplo: "Erro ao submeter formulário de empréstimo"]

**Descrição Detalhada:**
[Explicação completa do problema observado. Ser específico e objetivo. Incluir contexto relevante.]

### Ambiente

**Onde o Bug Ocorre:**

**Ambiente:**
- [ ] Produção (https://biblioteca-islagaia.pt)
- [ ] Staging
- [ ] Desenvolvimento Local

**Navegador:**
- [ ] Chrome [Versão: ]
- [ ] Firefox [Versão: ]
- [ ] Safari [Versão: ]
- [ ] Edge [Versão: ]
- [ ] Outro: [especificar]

**Sistema Operativo:**
- [ ] Windows [Versão: ]
- [ ] macOS [Versão: ]
- [ ] Linux [Distribuição: ]
- [ ] iOS [Versão: ]
- [ ] Android [Versão: ]

**Dispositivo:**
- [ ] Desktop/Portátil
- [ ] Tablet
- [ ] Smartphone [Modelo: ]

**Resolução de Ecrã:** [Exemplo: 1920x1080, 375x667 mobile]

**Versão do Sistema:** [Exemplo: v1.1.0] _(encontrada em rodapé ou settings)_

### Passos para Reproduzir

Descrever exatamente os passos necessários para reproduzir o bug. Ser específico e sequencial.

**Pré-condições:**
[Estado necessário antes de iniciar - exemplo: "Utilizador deve estar autenticado como Estudante"]

**Passos:**
1. [Passo 1 - exemplo: "Aceder a https://biblioteca-islagaia.pt/catalogo"]
2. [Passo 2 - exemplo: "Pesquisar por 'Programação'"]
3. [Passo 3 - exemplo: "Clicar no primeiro resultado"]
4. [Passo 4 - exemplo: "Clicar em 'Reservar'"]
5. [Continuar conforme necessário]

**Dados de Teste Utilizados:**
[Se aplicável, valores específicos introduzidos - exemplo: "Email: teste@islagaia.pt, Password: Test@1234"]

### Resultado Atual vs Esperado

**O Que Acontece (Resultado Atual):**
[Descrever exatamente o que acontece quando se reproduz o bug]
[Exemplo: "Aparece mensagem de erro 'Erro de servidor (500)' e reserva não é criada"]

**O Que Deveria Acontecer (Resultado Esperado):**
[Descrever o comportamento correto esperado]
[Exemplo: "Reserva deveria ser criada com sucesso e aparecer mensagem 'Reserva criada com sucesso'"]

### Informação Técnica

**Mensagem de Erro:**
```
[Colar mensagem de erro exata se disponível]
[Exemplo: "TypeError: Cannot read property 'id' of undefined at ReservationService.create"]
```

**Console do Navegador:**
[Abrir Developer Tools (F12) → Console e colar erros JavaScript]
```
[Colar output do console aqui]
```

**Network Request Falhado:**
[Se aplicável, Developer Tools → Network]
- **URL:** [Exemplo: https://biblioteca-islagaia.pt/api/reservations]
- **Método:** [GET / POST / PUT / DELETE]
- **Status Code:** [Exemplo: 500 Internal Server Error]
- **Response Body:**
```json
{
  "error": "mensagem de erro aqui"
}
```

**Stack Trace:**
[Se disponível em logs ou console]
```
[Colar stack trace aqui]
```

### Logs Relevantes

**Backend Logs:**
[Se tiver acesso, colar logs relevantes do servidor]
```
[2025-12-20 14:30:45] ERROR: Database query failed...
```

**Timestamp do Erro:** [AAAA-MM-DD HH:MM:SS]
[Ajuda a correlacionar com logs de servidor]

### Screenshots e Anexos

**Screenshots:**
[Anexar capturas de ecrã que demonstrem o problema]
- Screenshot 1: [Descrição - exemplo: "Modal de erro exibida"]
- Screenshot 2: [Descrição - exemplo: "Console com erro JavaScript"]
- Screenshot 3: [Descrição - exemplo: "Network tab mostrando 500"]

**Vídeo/GIF:**
[Se possível, gravar reprodução do bug]
- Link: [URL para vídeo ou anexo]

**Ficheiros Relevantes:**
[Anexar ficheiros de configuração, dados de teste, exports, etc.]
- Ficheiro 1: [nome_ficheiro.ext] - [Descrição]

### Frequência e Reprodutibilidade

**Com Que Frequência Ocorre:**
- [ ] Sempre (100% das vezes)
- [ ] Frequentemente (>50% das vezes)
- [ ] Ocasionalmente (10-50% das vezes)
- [ ] Raramente (<10% das vezes)
- [ ] Apenas uma vez (não consegui reproduzir)

**Conseguiu Reproduzir o Bug:**
- [ ] Sim, consistentemente
- [ ] Sim, mas intermitente
- [ ] Não, aconteceu apenas uma vez
- [ ] Não tentei reproduzir

**Quando Começou a Ocorrer:**
- [ ] Sempre existiu (tanto quanto sei)
- [ ] Desde última atualização [versão/data]
- [ ] Primeira vez hoje
- [ ] Não tenho certeza

### Impacto

**Número de Utilizadores Afetados:**
- [ ] Todos os utilizadores
- [ ] Maioria dos utilizadores
- [ ] Alguns utilizadores (casos específicos)
- [ ] Apenas eu
- [ ] Não sei

**Funcionalidades Afetadas:**
[Listar funcionalidades que não podem ser usadas devido a este bug]
- [Funcionalidade 1]
- [Funcionalidade 2]

**Impacto no Negócio:**
[Descrever consequências práticas - exemplo: "Estudantes não conseguem reservar livros necessários para exames"]

**Existe Workaround:**
- [ ] Sim: [Descrever solução temporária]
- [ ] Não

### Análise Técnica (Preenchido pela Equipa Técnica)

**Componentes Afetados:**
- [ ] Frontend [Ficheiros: ]
- [ ] Backend [Ficheiros: ]
- [ ] Base de Dados
- [ ] API Externa
- [ ] Infraestrutura

**Causa Raiz (Root Cause):**
[A ser preenchido após investigação técnica]

**Possível Solução:**
[Sugestão de como corrigir]

**Estimativa de Esforço:**
[Horas/Dias para corrigir]

### Rastreamento

**Atribuído a:** [Nome do desenvolvedor]
**Data de Atribuição:** [AAAA-MM-DD]

**Sprint/Milestone:** [Sprint número ou milestone]

**Issues Relacionados:**
- Issue #[número]: [descrição]
- Duplicado de: BUG-[ID]
- Bloqueia: BUG-[ID]
- Bloqueado por: BUG-[ID]

**Pull Request de Correção:**
- PR #[número]: [descrição]

**Change Request Associado:**
- CR-[ID]: [descrição]

### Histórico de Atualizações

**[AAAA-MM-DD HH:MM] - [Nome]:**
[Atualização de estado, comentário, nova informação]

**[AAAA-MM-DD HH:MM] - [Nome]:**
[Próxima atualização]

### Resolução

**Estado Final:**
- [ ] Resolvido - Corrigido
- [ ] Resolvido - Duplicado de BUG-[ID]
- [ ] Resolvido - Não é Bug (comportamento esperado)
- [ ] Resolvido - Não Reproduzível
- [ ] Resolvido - Won't Fix (não será corrigido)
- [ ] Fechado - Inválido

**Versão da Correção:** [Exemplo: v1.1.1]
**Data de Correção:** [AAAA-MM-DD]
**Corrigido Por:** [Nome do desenvolvedor]

**Descrição da Correção:**
[Breve descrição de como o bug foi corrigido]

**Validação da Correção:**
- [ ] Testes automatizados adicionados
- [ ] Testes manuais completados
- [ ] Validado em staging
- [ ] Validado em produção
- [ ] Reportador confirmou correção

**Lições Aprendidas:**
[O que causou este bug e como prevenir similares no futuro]

---

**Template Version:** 1.0
**Última Atualização do Template:** 2025-12-20
