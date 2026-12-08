# GogPos — Sistema ERP

**Gestão inteligente. Operação simplificada.**

O **GogPos** é um sistema de gestão empresarial (ERP) e vitrine online desenvolvido para centralizar e simplificar a administração de negócios. A proposta é oferecer uma plataforma integrada para gerenciamento de vendas, produtos, estoque, financeiro, vitrine pública e operações comerciais — acessível de qualquer computador com segurança e criptografia HTTPS.

---

## Principais módulos

- **PDV:** registro e gerenciamento de vendas presenciais e online.
- **Produtos:** cadastro, organização por categorias, precificação, fotos na nuvem e controle de catálogo.
- **Estoque:** movimentações, entradas, saídas, alertas de estoque mínimo e inventário sincronizado em tempo real.
- **Financeiro:** controle de receitas, despesas, canais de venda, margens e fluxo financeiro.
- **Fiscal:** estrutura planejada para emissão e gerenciamento de documentos fiscais.
- **Relatórios:** indicadores e acompanhamento do desempenho comercial.
- **Multiempresa (Multi-lojas):** suporte para múltiplas lojas e operações independentes na mesma plataforma, onde cada lojista gerencia apenas os seus próprios dados e sua própria vitrine.

## Tecnologia e proposta

O projeto tem como objetivo oferecer versões **Web** (com hospedagem gratuita via Vercel/Cloudflare e banco em nuvem via Supabase) e **Desktop para Windows**, com arquitetura preparada para operação offline, armazenamento local e sincronização de dados quando a conexão com a internet estiver disponível.

## Como funciona a Vitrine e o Painel Admin

O sistema separa totalmente o que o cliente vê do que o lojista gerencia:

| Área | Endereço | Quem acessa | O que faz |
| :--- | :--- | :--- | :--- |
| **Vitrine Pública** | `/vitrine.html?loja=slug-da-loja` | Clientes finais | Exibe produtos ativos, fotos, preços, busca, categorias e carrinho sem expor custos ou dados internos. |
| **Painel do Lojista** | `/admin.html` | Dono da loja (via login) | Gerencia vitrine, produtos, fotos, pedidos e importação de dados, protegido por autenticação e travas **RLS** no banco. |
| **Checkout Duplo** | Carrinho da Vitrine | Clientes finais | Permite finalizar o pedido direto pelo site (Pix/frete) ou enviar o resumo para o **WhatsApp** da loja, salvando o pedido no banco antes do redirecionamento. |

Cada lojista cadastrado recebe uma URL própria de vitrine (por exemplo, `?loja=goguen-colecionaveis`) e enxerga exclusivamente os produtos, fotos e pedidos da sua loja.

## Estrutura do projeto

- `public/index.html`: redirecionamento inicial para a vitrine.
- `public/vitrine.html`: catálogo público com busca, filtro por categoria, carrinho e checkout duplo (Site e WhatsApp).
- `public/admin.html`: painel administrativo com login, cadastro da vitrine, gestão de produtos e importador de JSON em 1 clique.
- `public/config.js`: configurações públicas do sistema (`appName`, `supabaseUrl` e `supabaseAnonKey`).
- `public/assets/gogpos-logo.jpg`: logotipo oficial do **GogPos**.
- `supabase/schema.sql`: estrutura completa do banco PostgreSQL (`stores`, `categories`, `products`, `movements`, `pricing_channels`, `orders`), view pública `public_vitrine_products` e políticas de segurança **RLS**.
- `supabase/functions/checkout-pix/`: Edge Function para validar preços/estoque no servidor e gerar pagamento Pix via Mercado Pago.
- `supabase/functions/shipping-quote/`: Edge Function para cotação de frete e rastreio via Melhor Envio.
- `scripts/migrate_goguen_json.mjs`: script opcional em Node.js para migração em lote via terminal.

## O que fazer para colocar no ar (passo a passo)

### 1. Configurar o banco de dados e Storage (Supabase)

1. Crie um projeto gratuito no **Supabase** (`https://supabase.com`).
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/schema.sql` e execute (**Run**).
3. Em **Storage**, crie um bucket chamado `product-images` marcado como **Public**.
4. Em **Storage → Policies**, adicione políticas de `INSERT` e `UPDATE` no bucket `product-images` para usuários autenticados (`authenticated`).
5. Em **Project Settings → API**, copie a **Project URL** e a chave **`anon` `public`** e confirme que estão preenchidas em `public/config.js`.
6. *(Opcional durante testes)* Em **Authentication → Sign In / Providers**, desative **Allow new users to sign up** se quiser impedir que terceiros criem novas lojas enquanto você testa.

### 2. Publicar no GitHub e na Vercel (HTTPS gratuito)

1. Crie um repositório (pode ser **Private**) no GitHub e envie os arquivos do projeto.
2. Acesse `https://vercel.com/new`, importe o repositório do GitHub e, em **Root Directory**, aponte para a pasta `public` (ou `gogpos-saas/public`, conforme a estrutura enviada).
3. Clique em **Deploy** para gerar seu endereço `https://...` com certificado SSL automático.

### 3. Cadastrar sua loja e importar os produtos

1. Acesse `https://seu-site.vercel.app/admin.html`.
2. Crie sua conta de lojista com e-mail e senha forte e faça login.
3. Em **Dados da sua Vitrine**, preencha o nome da loja (ex.: `Goguen Colecionáveis`), o link curto sem espaços (ex.: `goguen-colecionaveis`), o WhatsApp com DDI+DDD (ex.: `5562986369673`) e o CEP de origem, depois clique em **Salvar / Cadastrar Vitrine**.
4. Na seção **Importar dados do seu goguen.json**, selecione o arquivo `.json` local e clique em **Importar Produtos e Fotos** para enviar todo o catálogo e as imagens automaticamente para a nuvem.

### 4. Ativar pagamentos e frete no servidor (opcional)

Nunca coloque chaves secretas (`service_role`, `MP_ACCESS_TOKEN` ou `MELHOR_ENVIO_TOKEN`) dentro da pasta `public/` nem no GitHub. Para ativar o Pix e o cálculo de frete direto no site, configure os segredos e faça o deploy das Edge Functions pelo Supabase CLI:

```bash
supabase secrets set MP_ACCESS_TOKEN="SUA_CHAVE_MERCADO_PAGO" MELHOR_ENVIO_TOKEN="SEU_TOKEN_MELHOR_ENVIO"
supabase functions deploy checkout-pix
supabase functions deploy shipping-quote
```

## Próximas evoluções planejadas

- Portar as abas completas do ERP local (PDV completo, Compras, Fornecedores, Contas a Pagar/Receber, Fluxo de Caixa e Calculadora de Precificação por canal) para dentro do `admin.html`.
- Adicionar Webhook do Mercado Pago para confirmação automática de pagamento e baixa imediata no estoque.
- Exibir código de rastreio e acompanhamento de entrega para o cliente final na vitrine.
- Criar página inicial institucional do **GogPos** com planos de assinatura para novos lojistas.

---

## Objetivo

Construir uma solução de gestão comercial moderna, acessível, confiável e escalável, reunindo as principais ferramentas administrativas em um único ambiente.

**GogPos — Sua gestão, em um só lugar.**
