---
name: criar-projeto
description: Monta a base técnica de uma aplicação Next.js nova (estrutura, ferramentas, PostgreSQL local, Docker, CI e docs), sem as funcionalidades do produto.
argument-hint: "[nome] [problema] [público] [fluxos principais] [restrições]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para alinhar contexto, objetivo, escopo, restrições e critério de pronto. Sem a skill, avise do impedimento e não simule.

## Entrada

Nome, problema, público, fluxos principais e restrições (prazo, orçamento, dispositivos, integrações). O que faltar entra no alinhamento.

## Limites

- Entregue só a base técnica rodando. Os fluxos vão para `PRODUCT.md`; cada funcionalidade será uma tarefa futura.
- Trabalhe no diretório da aplicação, fora de guias e do toolkit; se já houver código, pergunte antes de sobrescrever.
- Fora de Next.js o roteiro não serve: avise. Trocar o banco exige ajustar variáveis, Compose e testes junto.
- Versões estáveis atuais, conferidas na hora. Reaproveite o instalado; menor solução completa.

## Etapas

1. Leia o roteiro em `https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/7ef68dd7b00ddfc5cd464458855e4ab66dd2128f/docs/prompts/11-next-project-bootstrap.md` (commit fixo; não troque por `main`) ainda no alinhamento e mostre o que ele instala ou baixa; aprovado, cumpra a seção "Prompt" aqui. Arquivos do toolkit que o roteiro citar: leia no mesmo commit. Inacessível: pare e informe. Em conflito, valem estes limites e os itens abaixo.
2. npm com `package-lock.json`; uma só versão LTS do Node em `.nvmrc`, `engines`, Docker e CI.
3. shadcn/ui, Lucide e Prettier; só os componentes da página inicial mínima, responsiva, acessível e com tokens visuais.
4. Funcionalidades futuras em `src/domains`, integrações em `src/infrastructure`, contratos em `src/contracts`. Rotas enxutas, serviços sem acoplamento ao Next.js, banco só via repositórios. Documente as fronteiras, sem camada vazia.
5. Compose com PostgreSQL local, volume persistente e healthcheck. Dockerfile de produção multi-stage, saída standalone, usuário não root e `.dockerignore`.
6. `.env.example` completo e `.env.local` fora do Git, com valores só locais, lidos do mesmo jeito por app, Drizzle, scripts e Compose. Separe e documente variáveis de build e de runtime; segredo não entra na imagem nem no bundle do navegador.
7. GitHub Actions com `npm ci`, formatação, lint, typecheck, testes, build e as checagens do roteiro, sem credencial real.
8. Prove que o app sobe, conecta ao banco local, aplica migrações se houver schema, e que a imagem compila e inicia. Nenhuma tabela inventada para demonstrar. Porta ocupada: use outra e documente.
9. Atualize a documentação canônica que o roteiro define com comandos e resultados reais, sem duplicar. Texto em português; nomes oficiais, comandos e identificadores como são.

## Entrega

Base configurada, comando para iniciar, verificações com resultado, pendências e a próxima tarefa do MVP.
