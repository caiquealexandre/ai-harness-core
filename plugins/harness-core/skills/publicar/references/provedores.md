# Provedores padrão

## App Platform

- Gatilho nativo: no spec, `github.repo` (`dono/repo` real), `github.branch: main` e
  `github.deploy_on_push: true` em cada componente. Arquivo: `.do/app.yaml`, se não houver outro.
- `doctl apps update <id> --spec` substitui o spec inteiro: parta de `doctl apps spec get <id>`
  para não perder componentes nem segredos (`type: SECRET`, valor só no provedor).
- Versionar o spec não o aplica; mudança de infraestrutura pede novo `update`.
- Migrações num job `PRE_DEPLOY`. Variável que o navegador lê precisa existir no build.
- DNS externo: adicione o domínio no app e um CNAME para o endereço `ondigitalocean.app` que ele
  indicar; o App Platform emite o certificado.

## Supabase

- Conexão direta é IPv6; o App Platform sai por IPv4, então use o pooler.
- App no modo transação (6543), sem prepared statements (Prisma: `pgbouncer=true`); migrações
  pela conexão direta ou modo sessão (Prisma: URL direta separada, em `directUrl` ou em
  `prisma.config.ts`, conforme a versão do projeto).
- TLS com certificado validado: `sslmode=verify-full` e a CA do Supabase. `require` sozinho
  cifra, mas não valida.
- Chave publicável (`sb_publishable_…`, antes `anon`) vai ao navegador com RLS; a secreta
  (`sb_secret_…`, antes `service_role`) ignora RLS e fica no servidor.

## Cloudflare

- Nuvem cinza (só DNS), para o certificado do App Platform renovar. CNAME na raiz é achatado.
- Delegar a zona troca os nameservers: copie antes todos os registros. Com DNSSEC ativo a ordem
  importa: remova o DS no registrador e espere o TTL antes de trocar os nameservers; religue com
  o DS da Cloudflare só depois de a zona ativar. Fora dessa ordem o domínio para de resolver.

Outro provedor: o equivalente, provado como na etapa 4.

## Links

- [Git e deploy automático](https://docs.digitalocean.com/products/app-platform/how-to/manage-source-repo/), [app spec](https://docs.digitalocean.com/products/app-platform/reference/app-spec/), [atualizar spec](https://docs.digitalocean.com/products/app-platform/how-to/update-app-spec/), [domínios](https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/), [CDN externo](https://docs.digitalocean.com/products/app-platform/how-to/configure-external-cdn/), [variáveis](https://docs.digitalocean.com/products/app-platform/how-to/use-environment-variables/)
- [Supabase: conexões](https://supabase.com/docs/guides/database/connecting-to-postgres), [chaves](https://supabase.com/docs/guides/getting-started/api-keys)
- [Cloudflare: delegação](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
