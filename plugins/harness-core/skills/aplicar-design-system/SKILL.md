---
name: aplicar-design-system
description: Transforma uma exportação do Claude Design em sistema de design integrado ao projeto, com tokens, componentes, referências, página de demonstração e DESIGN.md.
argument-hint: "[pasta da exportação] [pasta de destino] [rota da demonstração] [temas e componentes]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para alinhar objetivo, escopo, limites e critério de
pronto. Sem a skill, avise e não simule. Alinhado, execute até o fim sem reconfirmar. Em dúvida
técnica reversível, mantenha o que funciona e anote a decisão; pare só por impedimento real.

## Entrada

Padrões: exportação em `design-system-export` na raiz, destino `design-system`, demonstração na
página existente ou em `/design-system`. A chamada pode trocar caminhos e dizer temas e
componentes necessários; o que faltar, pergunte no alinhamento. Sem a exportação, pare e diga
onde procurou. No alinhamento, avise que a pasta de exportação é apagada ao final; se ela não
estiver no Git, pergunte se a pessoa quer guardar uma cópia.

## Etapas

1. **Diagnóstico, sem alterar nada.** Framework e versões; Tailwind e shadcn/ui (se há, qual
   versão); carga de fontes; temas claro e escuro; estilos, componentes, lint. Consulte a
   documentação dessas versões. Liste os Markdown que valem como contrato ou instrução (README.md,
   CLAUDE.md, AGENTS.md, DESIGN.md, `docs/` e afins).
2. **Triagem.** Separe o útil de duplicatas e artefatos internos da ferramenta; entre repetidos,
   fique com o mais completo em variantes e estados. Recupere os DESIGN.md relevantes, também de
   subpastas, e as regras de lint de aderência. Copie os HTMLs de referência para
   `<destino>/references`, com recursos e caminhos funcionando sem a origem.
3. **Integração.** Em `<destino>`, só o necessário: tokens, componentes funcionais (não só
   tokens), recursos, padrões de composição e diretrizes. Variantes e estados aplicáveis (foco,
   desabilitado, carregando, erro, selecionado), acessíveis. Use Tailwind e shadcn/ui na versão do
   projeto e reaproveite equivalentes, sem biblioteca paralela; sem Tailwind, tokens em variáveis
   CSS. Cor, fonte, espaçamento e raio só via token. Fontes com licença conferida, pelo loader do
   framework. Adote o lint útil e compatível. Sem dependência, upgrade ou refatoração dispensável.
   A demonstração exibe cada componente trazido em seus estados e nos temas do projeto; se não
   deve ser pública, tire-a do build de produção ou registre a decisão.
4. **Documentação.** DESIGN.md da raiz vira contrato visual e fonte dos tokens: estrutura de
   `<destino>`, onde estão as referências, como se usa ou cria um componente. Nas instruções dos
   agentes, aponte a biblioteca e os tokens. Mude só as seções da tarefa. Antes de renomear ou
   fundir arquivos, confira a convenção atual; na dúvida, acrescente. Sem documento redundante.
5. **Validação e limpeza.** Instale só o indispensável. Lint, typecheck, build e testes que se
   aplicam. Abra a demonstração em todos os temas e estados e os HTMLs no caminho novo; corrija o
   que quebrou. Busque importações, caminhos e scripts ainda ligados à exportação; validado e sem
   dependentes, apague a pasta de exportação inteira. Validação bloqueada: mantenha a pasta e diga
   por quê.

## Entrega

Resumo: o que entrou, o que saiu, o que virou token e o que foi validado; decisões, rota da
demonstração e pendências.
