# Sistema de Favoritos - Implementação Completa

## Resumo
Implementação de um sistema dinâmico de favoritos que permite aos utilizadores guardar e gerir os seus livros favoritos.

## Alterações Realizadas

### Backend

#### 1. Base de Dados
- **Ficheiro**: `isla-gaia-backend/migrations/create_favorites_table.sql`
- **Descrição**: Script SQL para criar a tabela `favorites` com relações para `users` e `books`
- **Estado**: ✅ Executado com sucesso

#### 2. Modelo de Dados
- **Ficheiro**: `isla-gaia-backend/models/Favorite.js`
- **Métodos**:
  - `findByUserId(userId)` - Obter todos os favoritos de um utilizador
  - `create(userId, bookId)` - Adicionar favorito
  - `delete(userId, bookId)` - Remover favorito
  - `isFavorite(userId, bookId)` - Verificar se é favorito
  - `countByUserId(userId)` - Contar favoritos

#### 3. Rotas API
- **Ficheiro**: `isla-gaia-backend/routes/favorites.js`
- **Endpoints**:
  - `GET /api/favorites` - Listar favoritos do utilizador (autenticado)
  - `POST /api/favorites` - Adicionar favorito (autenticado)
  - `DELETE /api/favorites/:bookId` - Remover favorito (autenticado)
  - `GET /api/favorites/check/:bookId` - Verificar se é favorito (autenticado)

#### 4. Registo de Rotas
- **Ficheiro**: `isla-gaia-backend/app.js`
- **Alteração**: Adicionado `app.use('/api/favorites', favoriteRoutes)`

### Frontend

#### 1. Contexto de Favoritos
- **Ficheiro**: `isla-gaia-frontend/src/contexts/FavoritesContext.tsx`
- **Funcionalidades**:
  - Estado global de favoritos
  - Sincronização automática com backend quando o utilizador faz login
  - Métodos: `addFavorite()`, `removeFavorite()`, `isFavorite()`
  - Loading state durante operações

#### 2. Integração no App
- **Ficheiro**: `isla-gaia-frontend/src/App.tsx`
- **Alteração**: Envolvido toda a aplicação com `<FavoritesProvider>`

#### 3. Catálogo - Botões de Favorito
- **Ficheiro**: `isla-gaia-frontend/src/components/SearchResults.tsx`
- **Funcionalidades**:
  - Botão de favorito dinâmico (coração)
  - Visual diferente para livros já favoritados (vermelho preenchido)
  - Funcionalidade de adicionar/remover favorito com um clique
  - Anúncio de acessibilidade ao adicionar/remover
  - Implementado para versões mobile e desktop

#### 4. Perfil de Utilizador
- **Ficheiro**: `isla-gaia-frontend/src/components/UserProfile.tsx`
- **Funcionalidades**:
  - Contagem dinâmica de favoritos no dashboard
  - Lista dos 5 favoritos mais recentes no sidebar
  - Botão para remover favorito (aparece no hover)
  - Loading state enquanto carrega favoritos
  - Mensagem quando não há favoritos

#### 5. Traduções
- **Ficheiros**:
  - `isla-gaia-frontend/src/locales/pt.json`
  - `isla-gaia-frontend/src/locales/en.json`
  - `isla-gaia-frontend/src/locales/fr.json`
- **Adicionado**: `"action.removeFromFavorites"` nas 3 línguas

## Como Utilizar

### Como Utilizador
1. **Fazer Login**: É necessário estar autenticado para usar favoritos
2. **Adicionar Favorito**: No catálogo, clicar no ícone de coração em qualquer livro
3. **Ver Favoritos**: Ir ao perfil de utilizador para ver a lista completa
4. **Remover Favorito**:
   - No catálogo: clicar novamente no coração preenchido
   - No perfil: passar o rato sobre o favorito e clicar no X

### Para Developers

#### Adicionar funcionalidade de favoritos noutros componentes:
```tsx
import { useFavorites } from '../contexts/FavoritesContext';

function MeuComponente() {
  const { favorites, addFavorite, removeFavorite, isFavorite } = useFavorites();

  // Verificar se é favorito
  const ehFavorito = isFavorite('123');

  // Adicionar favorito
  await addFavorite('123');

  // Remover favorito
  await removeFavorite('123');
}
```

## Requisitos
- Utilizador deve estar autenticado (token JWT)
- Livro deve existir na base de dados
- Não é possível adicionar o mesmo livro como favorito duas vezes (constraint de BD)

## Segurança
- Todos os endpoints de favoritos requerem autenticação
- Cada utilizador só pode ver e gerir os seus próprios favoritos
- Validação de entrada nos endpoints

## Melhorias Futuras Sugeridas
1. Página dedicada a favoritos com vista completa
2. Ordenação de favoritos (por data, título, autor)
3. Exportar lista de favoritos
4. Partilhar favoritos com outros utilizadores
5. Categorias/tags para organizar favoritos
6. Sincronização offline (PWA)
