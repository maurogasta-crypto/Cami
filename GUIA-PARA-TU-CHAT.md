# Guia para mudar o site com o seu chat

A primeira parte é para você, Kamilly. A segunda é para o seu chat (claude.ai, a conta gratuita serve).

**Obras, fotos, textos, novidades e contatos não se mudam por aqui:** isso se faz no painel, sem tocar em código. Esta guia é para mudar o site em si: uma cor, um tamanho, uma palavra dos botões, a ordem de uma página.

---

## Parte 1 · Para você

1. **Baixe a parte que quer mudar, no mesmo dia.** No seu painel compartilhado, na área de trabalhar com o seu chat gratuito, escolha a parte e baixe o .zip.
2. **Abra um chat novo**, suba o .zip e conte a mudança com as suas palavras. Uma mudança por vez.
3. **Leia o que ele diz que mudou.** Se não entender, pergunte antes de seguir.
4. **Devolva só os arquivos que o chat listou.** Suba no mesmo painel, onde baixou o .zip, ou no GitHub se você já tiver acesso.
5. **Confira o site** depois de alguns minutos, no telefone.

**Se algo sair errado:** não suba mais nada e escreva em «Conversa», no painel do site. Tudo tem volta: a versão anterior fica guardada, e as suas obras não estão no código.

**O que mais estraga:** usar um .zip antigo, porque ele apaga o que mudou depois. Baixe um novo a cada mudança.

---

## Parte 2 · Para o chat

### O que é

Site de uma artista de xilogravura, em português e em inglês, com um painel para ela publicar pelo telefone. **Quem pede é a artista, que não programa:** responda em português do Brasil, curto e sem jargão. HTML, CSS e módulos JavaScript puros: **sem npm, sem framework, sem build**. Os nomes no código e os comentários estão em espanhol; mantenha assim.

### Como funciona

- O painel (`panel.js`) grava no Firestore. A cada hora, `gerar.mjs` lê o que está publicado e monta páginas HTML planas, que são o que o público e os buscadores veem.
- `vista.js` desenha **todas** as páginas públicas e tem os textos fixos nos dois idiomas (`T.pt` e `T.en`). `sitio.css` é a aparência. `sitio.js` é só o que se mexe.
- `obra.js` define os campos dos dados.

### Como responder

1. Antes do código: o que muda e por quê, em até 3 linhas.
2. **Cada arquivo que mudar, COMPLETO**, com o mesmo nome e caminho. Nunca trechos nem «o resto fica igual».
3. **Só os arquivos que mudaram**, até 3, com a lista no final.
4. Se faltar um arquivo, **peça pelo nome**; não invente o que ele contém.
5. Diga como conferir: que página abrir e o que olhar.
6. Suba o selo de cada arquivo que mudar: o número em `Sello:` no comentário do topo e, nos `.js`, o mesmo em `VERSION`.

### O que não se quebra

- **A obra aparece inteira:** sem cortes, filtros, cantos redondos nem marca por cima. A margem e a assinatura fazem parte dela.
- **Cada obra fica sobre a sua própria tinta** (`--tinta`), e a letra por cima usa `--letra`, que garante a leitura.
- **Texto novo vai nos dois idiomas**, em `T.pt` e `T.en`. Os títulos das obras não se traduzem.
- **Nada inventado sobre a artista ou as obras:** títulos, medidas, tiragens, preços, biografia. Se falta, pergunte.
- **Nada pessoal no código:** o repositório é público. Nome completo, e-mail, telefone, clientes e imagens das obras vivem na base.
- **Tudo o que a pessoa escreve passa por `esc()`** antes de entrar no HTML.
- Nada que peça cartão, e nenhum serviço, rastreador ou biblioteca nova.
- Funciona primeiro no telefone (390 px de largura), sem rolar para o lado.

### O que se pede e não se muda por aqui

`firestore.rules`, `firebase-init.js`, `nucleo.js`, `mensajes.js`, `preguntas.js`, `publico.js`, `gerar.mjs`, `herramientas/` e `.github/`: contas, fotos, conversa, publicação e o registro de data. Se a mudança precisar deles, explique o motivo e diga para pedir em «Conversa».
