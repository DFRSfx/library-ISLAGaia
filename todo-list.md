# interfacesusabilidade

remover translations nao usadas e optimizar
melhorar pagina tutorial
adicionar translations ao footer.

implementar o fix do chatgpt dc.

 ---
  🔴 DADOS HARDCODED NO PROJETO

  ---
  2. OPÇÕES DE FILTROS

  SearchFilters.tsx

  - Linha 27-33: Categorias fallback (Gestão, Tecnologia, Turismo, Comunicação, Multidisciplinar)
  - Linha 95: Tipos de recursos (['Livro', 'Artigo', 'Tese', 'Multimédia', 'Documento'])
  - Linha 96: Disponibilidades (['Disponível', 'Emprestado', 'Só Digital', 'Reservado'])
  - Linha 97: Idiomas (['Português', 'Inglês', 'Espanhol', 'Francês'])
  - Linhas 101-114: Intervalos de anos (1800-2024)

  Deveria vir de: API Backend para obter opções dinâmicas

  ---
  3. MAPEAMENTOS DE VALORES (Frontend/Backend)

  App.tsx

  - Linhas 290-297: Mapeamento de tipos PT→EN (typeMap)
  - Linhas 300-306: Mapeamento de idiomas PT→EN (langMap)
  - Linhas 309-315: Mapeamento de disponibilidade PT→EN (availMap)
  - Linhas 346-351: Mapeamento de tipos EN→PT (tipoMap)
  - Linhas 354-367: Mapeamento de idiomas EN→PT (idiomaMap)
  - Linhas 370-378: Mapeamento de disponibilidade EN→PT (dispMap)

  SearchResults.tsx

  - Linhas 80-126: Objeto translations gigante com 40+ mapeamentos de valores

  Backend books.js

  - Linhas 43-48: Mapeamento de idiomas
  - Linhas 77-82: Mapeamento de disponibilidades

  Deveria vir de: Tabelas de configuração na base de dados ou ficheiro de constantes centralizado

  ---

  5. DADOS DE CONTACTO/CONFIGURAÇÃO

  Footer.tsx

  - Linha 22: Nome da instituição ("Instituto Politécnico de Gestão e Tecnologia")
  - Linha 27: Localização ("Vila Nova de Gaia, Portugal")
  - Linha 31-32: Telefone ("+351 223 456 789")
  - Linha 37-38: Email ("biblioteca@islagaia.pt")
  - Linhas 49-65: Links do rodapé (todos apontam para "#")

  App.tsx (página Help)

  - Linha 628: Telefone ("+351 227 155 853")

  Deveria vir de: Base de dados ou ficheiro de configuração centralizado

  ---
  6. CONSTANTES E CONFIGURAÇÕES

  App.tsx

  - Linha 100: Timeout de inatividade (15 * 60 * 1000 = 15 minutos)

  SearchResults.tsx

  - Linha 36: Itens por página (10)

  Navigation.tsx

  - Linha 101: Quantidade de scroll (200 pixels)

  Backend auth.js

  - Linhas 41, 48, 111: Tempos de expiração de tokens ('15m', '7d')

  Deveria vir de: Ficheiro de configuração centralizado ou variáveis de ambiente

  ---
  7. MAPEAMENTOS DE STATUS (Backend)

  admin.js

  - Linhas 29-35: User roles defaults (student, teacher, researcher, staff, admin)
  - Linhas 53-60: Resource types defaults (book, article, thesis, ebook, multimedia, document)
  - Linhas 269-273: Status mapping (active → activo, etc.)
  - Linhas 301-303: Status translation reversa

  Deveria vir de: Enums ou tabelas de configuração na base de dados

  ---


  ---
  ⚠️ IMPACTO

  Problemas atuais:
  1. Manutenção difícil - Alterar um idioma/tipo/status requer mudanças em múltiplos ficheiros
  2. Inconsistências - Risco de valores diferentes em locais diferentes
  3. Escalabilidade - Adicionar novos idiomas/tipos requer código
  4. Performance - Ficheiro de traduções gigante carrega tudo de uma vez
  5. Duplicação - Mesmos mapeamentos repetidos em frontend e backend