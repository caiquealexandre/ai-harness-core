---
name: revisar-interface
description: Revisa UI e UX navegando de verdade pela aplicação local ou de teste, de preferência com Agent Browser, cobrindo jornadas, acessibilidade e celular. Só recomenda.
argument-hint: "[URL local ou de teste] [jornadas e resultados esperados] [perfil e contexto, sem credenciais]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para fechar objetivo, escopo, limites e critério de pronto. Se a skill faltar, avise e não simule o alinhamento.

## Entrada

Endereço autorizado, jornadas com início e resultado esperado e perfil do usuário de teste, sem credenciais. O que faltar entra no alinhamento.

## Limites

- Só revisa: código, dependências, configuração e dados existentes ficam como estão. Não instale ferramenta nem contrate serviço por causa da revisão.
- Navegue apenas no endereço autorizado. Use dados fictícios e operações de teste com efeito restrito a esse ambiente; nada de pagamento, mensagem real ou ação irreversível.
- Login só com conta de teste já autorizada. Se exigir a pessoa, diga em que passo ela entra, sem pedir senha ou código no chat. Cookies e estados autenticados não vão para arquivo público.
- Não é teste de carga nem auditoria ofensiva de segurança.

## Etapas

1. **Preparar.** Leia as instruções do projeto, o `DESIGN.md` ou equivalente e os fluxos envolvidos. Confirme que o endereço responde antes de interagir.
2. **Ferramenta.** Prefira o Agent Browser: leia a orientação da versão instalada (`agent-browser skills get core`, se houver) e a documentação oficial dos comandos, numa sessão própria, longe das sessões pessoais. Sem ele, use outra automação de navegador que o agente já tenha. Sem nenhuma, ou com a aplicação fora do ar, informe o bloqueio; leitura de código pode complementar, mas não se apresenta como navegação que não houve.
3. **Jornadas.** Percorra cada uma da entrada ao resultado. Ache elementos por snapshot atual, refeito a cada mudança de página ou estado, e registre o visual em captura. Relate o que viu, não o que o código sugere. Avalie orientação, nomes das ações, hierarquia, aderência ao design system e clareza das mensagens, e os estados vazio, carregando, sucesso, erro e validação quando alcançáveis.
4. **Telas.** Repita os pontos relevantes em larguras de computador e celular, com as medidas anotadas. Procure corte, rolagem horizontal inesperada, controle fora de alcance e informação perdida. Teste também zoom de 200%.
5. **Acessibilidade.** Teclado, ordem e visibilidade do foco, rótulos de campos, abrir e fechar diálogos, recuperação de erro, contraste perceptível. Análise automática, se a ferramenta tiver, é complemento: confirme cada achado dela.
6. **Console e rede.** Veja erros e requisições ligados ao fluxo, sem registrar conteúdo privado.
7. **Confirmar.** Reproduza cada problema importante e, com acesso ao código, aponte a origem provável. Classifique em falha funcional, barreira de acessibilidade, dificuldade de uso ou preferência visual.

## Entrega

- Jornadas concluídas e bloqueadas, ferramenta usada e verificações de fato feitas.
- Achados priorizados, cada um com página, jornada, largura, passos, esperado e observado, impacto, evidência e correção concreta ("melhorar o layout" não serve).
- Ordem sugerida de correção.
- O que depende de avaliação humana, tecnologia assistiva ou ambiente não testado; snapshot ou análise automática não provam acessibilidade completa.

Evidência que precise ser guardada vai para pasta privada fora do Git, com dados fictícios e informação sensível oculta; capturas e estados de login não se publicam. Feche só as sessões e recursos abertos aqui. Não implemente nada: a tarefa seguinte escolhe um problema, corrige e refaz a jornada dele.
