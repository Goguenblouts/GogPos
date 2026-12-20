# GogPos — Sistema ERP & Vitrine Online

**GogPos** é um sistema **ERP + Vitrine Online multi-tenant 100% gratuito** (sem emissão fiscal NF-e/NFC-e), hospedado na **Vercel** e sincronizado em nuvem com **Supabase**.

- **Versão atual:** `v2.4.0` (19/12/2026)
- **Painel / Vitrine:** [https://gogpos.vercel.app](https://www.google.com/search?q=https%3A%2F%2Fgogpos.vercel.app)

---

## Principais Recursos

### Painel Administrativo (`admin.html`)
- **Multi-tenant com autenticação Supabase:** cada loja possui sua própria conta, slug, catálogo, clientes e pedidos isolados por RLS.
- **Controle de versão & novidades:** botão `v2.4.0 · Novidades` no canto superior esquerdo abrindo o histórico completo de atualizações.
- **Menu de conta centralizado:** atalho único no canto superior direito com e-mail da conta, troca de senha, envio de link de redefinição, acesso rápido à Vitrine/Configurações e Sair.
- **Produtos & Categorias:**
  - Cadastro completo com SKU padronizado (`SKU - Nome do produto`), categoria, linha/franquia, estoque mínimo, **Sob encomenda** e detalhes/conservação.
  - Upload de **múltiplas fotos** com conversão automática para WebP, opção de substituir fotos antigas (limpeza no Storage com nomes únicos com carimbo de tempo) e atalhos para hospedagem externa (**Cloudinary** e **ImgBB**).
  - Preços de marketplace exibidos dentro de **Visualizar produto**, mantendo a tabela principal limpa e com ordenação pelos primeiros cadastrados.
- **Planilhas Excel (`.xlsx`):**
  - **Modelo / Exportar `.xlsx`:** abas `Catálogo e custos` e `Taxas dos canais`, com fórmulas automáticas (`=SUM`, margem, lucro e `ROUNDUP` para marketplaces), imposto separado, categoria, subcategoria e sob encomenda.
  - **Importar `.xlsx`:** atualiza custos, estoque, categorias e preços de marketplaces pelo SKU sem apagar fotos.
  - **Exportar anúncios:** gera planilha completa com `SKU`, título, descrição, estoque, **fotos 1 a 6** (URLs diretas), aviso de imagens locais e preços de todos os canais — ideal para preenchimento em massa no **Mercado Livre**.
- **Formar Preço:**
  - Busca por SKU exato ou seletor visual com mini foto.
  - Escolha de canal por botões (`pills`), atalhos rápidos de margem (`20%`, `35%`, `50%`, `75%`, `100%`), card principal com lucro líquido em R$ e % e grade comparativa de todos os canais lado a lado.
- **Compras, Insumos & Kits de Embalagem:**
  - Registro de notas com **múltiplos itens em lote** (produtos para estoque ou insumos/embalagens), controle opcional de atualização automática de estoque e **Kardex por fornecedor**.
  - Kits de embalagem com soma automática do custo no preço final de venda.
- **Pedidos, Clientes, PDV & Financeiro:**
  - Sincronização automática de pedidos e clientes vindos da vitrine, com código/link de rastreio e envio em 1 clique por WhatsApp ou e-mail.
  - PDV integrado com baixa automática de estoque e Kardex.
  - Contas a pagar/receber com **baixa parcial**, histórico de pagamentos, edição e coerência entre Tipo (`A pagar` / `A receber`) e Situação (`Pago` / `Recebido`).
- **Minha Vitrine:** layout em 2 colunas com barra de link rápido, identidade, rodapé/confiança e 3 slots dedicados para banners promocionais.
- **Manuais integrados:** guia sequencial em 10 passos cobrindo todo o fluxo do sistema.

### Vitrine Online (`vitrine.html`)
- Catálogo responsivo com filtro por categoria, busca e opção de mostrar apenas itens em estoque (mantendo itens **Sob encomenda** visíveis).
- Modal de produto com **galeria em carrossel** (setas `‹ ›`, contador `1 / N` e atalhos de teclado).
- Cálculo de frete por CEP + opção **Retirar / Entrega em mãos (Sem frete)**.
- Finalização de pedido pelo **WhatsApp** com gravação automática em `Pedidos & Vendas` e `Clientes` no painel.

---

## Estrutura dos Arquivos (`public/`)

```text
public/
├── index.html      # Página inicial / apresentação do GogPos
├── admin.html      # Painel ERP completo
├── vitrine.html    # Vitrine online pública (por ?loja=<slug>)
└── config.js       # Configuração pública do Supabase (não sobrescrever em updates)
```

O arquivo `migration_multi_tenant_rls.sql` contém a estrutura de tabelas, funções (`is_store_owner`, `is_active_store`), views públicas e políticas de RLS/Storage para o Supabase.

---

## Histórico de Versões

### `v2.4.0` — 19/12/2026
- Botão de versão e modal de novidades (changelog) no canto superior esquerdo do painel.
- Menu de conta centralizado no topo direito com troca de senha e atalhos da loja.
- Redesign da aba **Formar Preço** (pills de canal, atalhos de margem e grade de todos os canais).
- Redesign da aba **Minha Vitrine** em 2 colunas com barra de link rápido e banners separados.
- Novo botão **Exportar anúncios** (`.xlsx`) com SKU, descrição, estoque, fotos 1 a 6 e preços por canal.
- Planilha de catálogo (`.xlsx`) atualizada com aba `Taxas dos canais`, fórmulas de marketplace, imposto separado, categoria, subcategoria e sob encomenda.
- Aba **Manuais** atualizada com todos os novos fluxos.

### `v2.3.0` — 17/12/2026
- Upload múltiplo de fotos com substituição automática, botão para limpar fotos, nomes únicos no Storage e regravação do `erp_data`.
- Carrossel com setas `‹ ›`, contador e atalhos de teclado na vitrine.
- Atalhos para Cloudinary e ImgBB no cadastro de produto.

### `v2.2.0` — 15/12/2026
- Compras por nota em lote (produtos ou insumos/embalagens) e Kardex por fornecedor.
- Financeiro com baixa parcial, histórico e edição de contas.
- Padronização global `SKU - Nome do produto` em todas as listas e seletores.

### `v2.1.0` — 10/12/2026
- Aba **Manuais** em 10 passos sequenciais.
- Suporte a produtos **Sob encomenda** e **Retirar / Entrega em mãos**.
- Finalização de pedidos pelo WhatsApp sincronizada com o painel.

---

## Como Atualizar no GitHub / Vercel

1. Baixe o pacote atualizado (`gogpos-atualizacao-estrategica.zip`).
2. Suba `admin.html` (e `vitrine.html` quando houver mudança na vitrine) dentro da pasta `public/` do repositório.
3. Suba `README.md` na raiz do repositório.
4. **Não sobrescreva** `public/config.js`.
5. A Vercel publica automaticamente em poucos segundos — faça **Ctrl+F5** no navegador para carregar a nova versão.