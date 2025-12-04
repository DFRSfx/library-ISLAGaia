# 🔐 Credenciais de Teste

## Conta de Teste Padrão

**Email:** `dariosoares2005@gmail.com`
**Password:** `Password123#`

## Como Atualizar Credenciais

Se precisar usar outras credenciais nos testes E2E, edite o ficheiro:

```
tests/e2e/scenarios/user-flows.spec.ts
```

### Função Helper de Login

O ficheiro contém uma função `login()` que centraliza o processo de autenticação:

```typescript
async function login(page, email: string, password: string) {
  await page.waitForLoadState('networkidle');

  // Procura botão "Entrar" (português) ou "Login" (inglês)
  const loginButton = page.locator(
    'button:has-text("Entrar"), ' +
    'a:has-text("Entrar"), ' +
    '[aria-label="Entrar"], ' +
    'button:has-text("Login"), ' +
    'a:has-text("Login"), ' +
    '[data-testid="login-button"]'
  ).first();
  await loginButton.click({ timeout: 15000 });

  await page.waitForSelector('input[name="email"], input[type="email"]', { timeout: 10000 });
  await page.fill('input[name="email"], input[type="email"]', email);
  await page.fill('input[name="password"], input[type="password"]', password);

  // Submit - procura "Entrar" primeiro (português), depois "Login" (inglês)
  await page.click(
    'button[type="submit"]:has-text("Entrar"), ' +
    'button:has-text("Entrar"), ' +
    'button[type="submit"]:has-text("Login"), ' +
    'button:has-text("Sign in")'
  );

  await page.waitForTimeout(2000);
}
```

**Nota:** A aplicação está em português, por isso procuramos "Entrar" primeiro!

### Como Usar

Nos testes, simplesmente chame:

```typescript
await login(page, 'dariosoares2005@gmail.com', 'Password123#');
```

## Timeouts Aumentados

Para evitar erros de timeout, os seguintes valores foram configurados:

- **Test Timeout:** 60 segundos
- **Action Timeout:** 15 segundos (clicks, fills, etc.)
- **Navigation Timeout:** 30 segundos
- **Expect Timeout:** 10 segundos

Estes valores estão configurados em `playwright.config.ts`.

## Troubleshooting

### Erro: "Test timeout exceeded"

**Causa:** O botão de login ou campos não foram encontrados a tempo.

**Solução:**
1. Verifique se o frontend está rodando em `http://localhost:5173`
2. Verifique se o modal de login está a aparecer corretamente
3. Ajuste os seletores no ficheiro `user-flows.spec.ts` se necessário

### Erro: "Cannot find element"

**Causa:** Os seletores não correspondem aos elementos da sua aplicação.

**Solução:**
Inspecione a página e atualize os seletores na função `login()`:

```typescript
// Exemplo: Se o botão de login tem uma classe específica
const loginButton = page.locator('.btn-login, button:has-text("Login")');
```

## Diferentes Tipos de Utilizadores

Se tiver contas com diferentes roles, pode criar funções específicas:

```typescript
// Login como estudante
await login(page, 'student@example.com', 'password');

// Login como bibliotecário
await login(page, 'librarian@example.com', 'password');

// Login como admin
await login(page, 'admin@example.com', 'password');
```

Atualmente, todos os testes estão a usar a mesma conta. Ajuste conforme necessário quando tiver múltiplas contas configuradas.

## Notas Importantes

⚠️ **NUNCA faça commit de credenciais reais para repositórios públicos!**

✅ Para produção, use variáveis de ambiente:

```typescript
const email = process.env.TEST_USER_EMAIL || 'dariosoares2005@gmail.com';
const password = process.env.TEST_USER_PASSWORD || 'Password123#';
```

Crie um ficheiro `.env.test`:

```env
TEST_USER_EMAIL=dariosoares2005@gmail.com
TEST_USER_PASSWORD=Password123#
```

E adicione `.env.test` ao `.gitignore`!

---

**Última atualização:** 2024-12-04
