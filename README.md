# Leituras

PWA para controlar o que você lê: listas, progresso, notas e sincronização opcional com Google Sheets via Apps Script. Interface em português, tema iOS (Konsta UI), uso offline com IndexedDB.

**Produção:** [https://sschonss.github.io/leituras/](https://sschonss.github.io/leituras/)

## Funcionalidades

- Listas: **Lendo**, **Próximas leituras** (fila com arrastar para reordenar), **Quero ler**, **Lidos**
- Busca por título/ISBN (Google Books + enriquecimento Open Library), entrada manual, escaneamento de ISBN (câmera) e importação assistida por IA
- Progresso de páginas, datas de início/fim, histórico de leitura, nota (0–5 com meias estrelas) e resenha
- Estatísticas: lidos no ano, páginas, sequência de dias e nota média
- Modo demo sem planilha; sincronização opcional com planilha Google

## Desenvolvimento

```bash
npm ci
npm run generate-icons
npm run dev
```

| Variável | Padrão | Uso |
|----------|--------|-----|
| `VITE_BASE_PATH` | `/leituras/` | Base do Vite e do PWA (GitHub Pages) |

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

## Google Sheets + Apps Script

1. Crie uma planilha em [Google Sheets](https://sheets.google.com).
2. **Extensões → Apps Script**, apague o conteúdo padrão e cole o arquivo `apps-script/Code.gs` deste repositório.
3. **Projeto → Configurações do projeto → Propriedades do script** e adicione `SYNC_TOKEN` com um segredo longo.
4. **Implantar → Nova implantação → Aplicativo da Web**
   - Executar como: **Eu**
   - Quem tem acesso: **Qualquer pessoa**
   - Autorize a conta (aceite o aviso de app não verificado se aparecer).
5. Copie a **URL do aplicativo da Web**.
6. No PWA: **Ajustes** → cole a URL e o mesmo token → **Testar conexão** → **Salvar**.

O endpoint aceita apenas `POST` com corpo JSON em `text/plain`:

```json
{
  "token": "seu-token",
  "action": "list | upsertBook | deleteBook | logProgress | reorder",
  "payload": {}
}
```

### Esquema JSON do livro (importação IA / `upsertBook`)

Objeto único ou array:

```json
{
  "titulo": "string (obrigatório)",
  "autores": "string ou [\"Autor\"]",
  "isbn": "opcional",
  "capa": "URL",
  "paginas": 0,
  "editora": "",
  "publicado_em": "2020 ou 2020-01-01",
  "idioma": "pt",
  "categorias": "string ou array",
  "descricao": "",
  "status": "lendo | proximas | quero_ler | lidos",
  "pagina_atual": 0,
  "nota": 4.5,
  "resenha": ""
}
```

### Preencher com IA (sem API paga)

1. Em **Adicionar → IA**, use **Copiar prompt**.
2. Cole no ChatGPT, Grok, Gemini ou outro chat e peça **somente JSON** no esquema acima.
3. Cole a resposta em **Importar JSON** (validação Zod).

**Deep link:**

```text
https://sschonss.github.io/leituras/#/importar?dados=<JSON em base64url>
```

**Automação HTTP:** agente com URL do Apps Script e token pode chamar `upsertBook`.

### Exemplo de prompt

```text
Você é um assistente bibliográfico. Retorne APENAS JSON válido, sem markdown.
Um único livro como objeto ou vários livros como array, neste esquema:
{ "titulo": "obrigatório", "autores": "...", "isbn": "...", "capa": "...", "paginas": 0, "editora": "...", "publicado_em": "...", "idioma": "pt", "categorias": "...", "descricao": "...", "status": "quero_ler" }
Título informado: Senhor dos Anéis
ISBN informado: 9788533613379
Preencha todos os campos que encontrar com dados confiáveis.
```

## Deploy (GitHub Pages)

O workflow `.github/workflows/ci.yml` roda lint, typecheck, Vitest e Playwright em PRs. No push na `main`, após os testes, publica com `actions/deploy-pages` em [https://sschonss.github.io/leituras/](https://sschonss.github.io/leituras/).

URL e token da planilha ficam só no `localStorage` de cada dispositivo.

## Estrutura

- `src/` — app React + Vite + Dexie + Konsta
- `apps-script/Code.gs` — backend na planilha
- `apps-script/handler.mjs` — lógica testada em Node
- `e2e/` — Playwright
- `docs/screenshots/` — capturas de tela