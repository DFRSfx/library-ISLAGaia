# Sistema de Citações - Implementação Completa

## Resumo
Implementação de um sistema completo de geração de citações bibliográficas com suporte para múltiplos formatos académicos (APA, ABNT, MLA, Chicago).

## Funcionalidades Implementadas

### 1. Modal de Citação
- **Componente**: `CitationModal.tsx`
- **Funcionalidades**:
  - Seleção de formato de citação (dropdown)
  - Geração automática de citação
  - Visualização da citação formatada
  - Botão de copiar para clipboard
  - Botão de exportar para ficheiro .txt
  - Notas informativas sobre cada formato
  - Design responsivo e acessível
  - Suporte para modo escuro

### 2. Formatos de Citação Suportados

#### APA 7ª Edição
```
Formato: Autor, A., & Autor, B. (Ano). Título do Livro. Editora.
Exemplo: Silva, M., & Costa, J. (2023). Gestão Estratégica em Turismo. Lisboa: ISLA Editora.
```

#### ABNT NBR 6023:2018
```
Formato: AUTOR, A.; AUTOR, B. Título do Livro. Local, Ano.
Exemplo: SILVA, M.; COSTA, J. Gestão Estratégica em Turismo. Lisboa, 2023.
```

#### MLA 9ª Edição
```
Formato: Autor, Nome. Título do Livro. Editora, Ano.
Exemplo: Silva, Maria. Gestão Estratégica em Turismo. ISLA Editora, 2023.
```

#### Chicago 17ª Edição
```
Formato: Autor, Nome. Ano. Título do Livro. Editora.
Exemplo: Silva, Maria. 2023. Gestão Estratégica em Turismo. ISLA Editora.
```

### 3. Integração no Catálogo
- **Ficheiro**: `SearchResults.tsx`
- Botão de citação em cada livro (ícone Quote)
- Disponível em versão mobile e desktop
- Abre modal ao clicar

### 4. Funcionalidades de Usabilidade

#### Copiar para Clipboard
- Um clique para copiar a citação completa
- Feedback visual (ícone muda para "Check")
- Anúncio de acessibilidade
- Reset automático após 2 segundos

#### Exportar Citação
- Gera ficheiro .txt com a citação
- Nome do ficheiro: `citation-{bookId}.txt`
- Download automático

#### Acessibilidade
- Modal com ARIA labels adequados
- Foco gerido corretamente
- Anúncios para screen readers
- Navegação por teclado
- Suporte completo para modo escuro

### 5. Traduções
- **Português**: Implementado
- **Inglês**: Implementado
- **Francês**: Implementado

Chaves de tradução adicionadas:
- `citation.title`
- `citation.format`
- `citation.result`
- `citation.copy`
- `citation.copied`
- `citation.copyError`
- `citation.export`
- `citation.exported`
- `citation.note`
- `citation.apaNote`
- `citation.abntNote`
- `citation.mlaNote`
- `citation.chicagoNote`
- `citation.modalOpened`

## Como Utilizar

### Como Utilizador
1. No catálogo, encontrar o livro desejado
2. Clicar no ícone de citação (aspas) nos botões de ação
3. No modal, selecionar o formato desejado (APA, ABNT, MLA ou Chicago)
4. Visualizar a citação gerada
5. Opções:
   - **Copiar**: Clicar no botão "Copiar" para copiar para clipboard
   - **Exportar**: Clicar no botão "Exportar" para descarregar ficheiro .txt
   - **Fechar**: Clicar no X ou fora do modal para fechar

### Para Developers

#### Usar o CitationModal noutros componentes:
```tsx
import { CitationModal } from './CitationModal';
import { ResourceItem } from '../types/library';

function MeuComponente() {
  const [citationModalOpen, setCitationModalOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<ResourceItem | null>(null);

  const handleOpenCitation = (book: ResourceItem) => {
    setSelectedBook(book);
    setCitationModalOpen(true);
  };

  return (
    <>
      <button onClick={() => handleOpenCitation(book)}>
        Citar
      </button>

      {selectedBook && (
        <CitationModal
          isOpen={citationModalOpen}
          onClose={() => setCitationModalOpen(false)}
          book={selectedBook}
          announce={announce}
        />
      )}
    </>
  );
}
```

## Detalhes Técnicos

### Formatação de Autores
- **APA**: Usa vírgula e "&" para separar autores
- **ABNT**: Sobrenomes em maiúsculas, separados por ponto e vírgula
- **MLA**: Primeiro autor apenas (para múltiplos autores)
- **Chicago**: Similar ao APA

### Validação de Dados
- Tratamento de campos em falta
- Fallbacks para informação incompleta
- Formatação consistente independente da qualidade dos dados

### UI/UX
- Modal centralizado e responsivo
- Transições suaves
- Feedback imediato nas ações
- Fechamento por overlay ou botão X
- Prevenção de propagação de eventos

## Limitações Conhecidas

1. **Informação Incompleta**:
   - Alguns livros podem não ter todos os campos (editora, local)
   - Sistema usa fallbacks apropriados

2. **Formatação Simplificada**:
   - Citações são geradas com informação básica
   - Para citações académicas formais, recomenda-se verificação manual

3. **Campos Não Implementados**:
   - Edição do livro
   - Número de páginas
   - ISBN
   - DOI (para artigos)

## Melhorias Futuras Sugeridas

1. **Mais Formatos**:
   - Vancouver (medicina)
   - IEEE (engenharia)
   - Turabian

2. **Exportação Avançada**:
   - Exportar para BibTeX (LaTeX)
   - Exportar para RIS (EndNote, Zotero, Mendeley)
   - Exportar para Word/Google Docs

3. **Gestão de Bibliografia**:
   - Lista de citações salvas
   - Exportar múltiplas citações
   - Criar bibliografia completa

4. **Melhorias de Precisão**:
   - Incluir mais campos do livro
   - Formatação de nomes de autores mais sofisticada
   - Deteção automática de tipo de publicação

5. **Funcionalidades Adicionais**:
   - Citar capítulos específicos
   - Citações inline (in-text)
   - Verificador de formato
   - Integração com ferramentas de escrita

## Compatibilidade
- ✅ Desktop (Chrome, Firefox, Safari, Edge)
- ✅ Mobile (iOS Safari, Chrome Android)
- ✅ Tablets
- ✅ Screen readers
- ✅ Modo escuro

## Conformidade
- ✅ WCAG 2.1 AA
- ✅ ARIA 1.2
- ✅ Keyboard navigation
- ✅ Responsive design
