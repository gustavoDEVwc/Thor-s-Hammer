# Thor's Hammer

Aplicativo de treino em HTML, CSS e JavaScript, com dados locais e sincronização opcional pelo Firebase. A identidade visual usa preto, cinza metálico e azul elétrico, com ícone vetorial de um martelo inspirado no Mjölnir.

## Funcionalidades

- Biblioteca com 77 exercícios (básico e intermediário), busca e filtros por grupo, equipamento e nível.
- Execução em GIF: toque no exercício (biblioteca ou durante o treino) para ver o GIF, a descrição e o equipamento.
- Técnicas: bi-set, tri-set, super-set, drop-set, rest-pause e pirâmide, no editor de treino e na tela de treino.
- 10 treinos prontos (ABC, superiores/inferiores básico, super-set, tri-set, pernas intensivo, casa) e rotinas pessoais editáveis.
- Aba **Gestão**: cadastro e edição de exercícios, GIF, dicas, nome/número/foto do equipamento e nome da academia.
- Registro de peso, séries e repetições, com última carga usada e cronômetro de descanso (inicia ao concluir a série, com pausa, continuar e desligar).
- Alongamentos para superiores e inferiores antes dos treinos.
- Meta semanal, sequência de dias, troféus personalizáveis e cardio progressivo.
- Salvamento local e sincronização opcional via Firebase Authentication e Firestore.
- Interface responsiva para celular e desktop.

## Publicar no GitHub Pages

1. Envie os arquivos deste diretório para a raiz do repositório GitHub.
2. No repositório, abra **Settings → Pages**, selecione **Deploy from a branch**, a branch principal e a pasta `/ (root)`.
3. Abra a URL HTTPS publicada. O service worker funciona em contexto seguro (HTTPS; `localhost` também serve para desenvolvimento).

O app funciona sem configuração Firebase e salva no navegador atual. Para sincronizar em outros aparelhos, configure Firebase antes de publicar.

## Modo academia (administrador, personal e aluno)

Com o Firebase configurado, o app passa a ter três perfis:

- **Aluno:** vê os treinos que o personal montou, ajusta somente as cargas e continua podendo usar treinos próprios. A carga alterada só passa a valer depois que o personal aprova.
- **Personal:** vê só os alunos atribuídos a ele, cria e edita treinos (séries, exercícios, técnicas e carga por série), aprova ou recusa alterações de carga e guarda modelos no seu catálogo para reutilizar em outros alunos.
- **Administrador:** distribui os alunos entre os personais, define quem é personal e é o único que cadastra GIFs, vídeos e fotos dos exercícios, além do nome da academia.

### Ativar, uma etapa por vez

1. **Regras do Firestore:** Console do Firebase → Firestore → Regras. Cole o conteúdo de `firestore.rules` e publique.
2. **Crie a sua conta** no app (botão de conta no topo, "Criar conta"). Depois, em Authentication → Usuários, copie o seu UID.
3. **Defina o administrador:** em Firestore, crie a coleção `admins` e um documento cujo ID seja o seu UID (pode ter um campo `ok` = true). Isso só pode ser feito pelo Console, nunca pelo app.
4. **Alunos e personais** criam conta pelo app (entram como aluno). Em Academia → Equipe e alunos, o administrador define quem é personal e escolhe o personal responsável por cada aluno.
5. **Mídia dos exercícios (opcional):** em Academia → Exercícios e mídia, cole links de GIF, vídeo e foto. Para enviar arquivos pelo app é preciso ativar o Firebase Storage (plano Blaze), publicar `storage.rules` e acrescentar `storageBucket` ao `firebaseConfig`.

### Testar sem Firebase

Abra o app com `?demo=1` no final do endereço. Ele cria contas de demonstração (administrador, dois personais e quatro alunos) salvas só no navegador, para testar e apresentar o fluxo completo. O modo demonstração não tem segurança; para sair, use `?demo=0`.

### Avisos

- As notificações são dentro do app: o personal vê um selo na aba Academia e um aviso com o app aberto. Aviso com o app fechado exige Cloud Functions e notificações push (plano Blaze).
- Cada projeto Firebase atende uma academia. Para outra academia, use outro projeto e outro `firebase-config.js`.
- O personal consegue ver o histórico de treinos dos seus alunos. Informe isso aos alunos.

## GIFs de execução

Cada exercício tem um campo de link de GIF (aba **Gestão → Editar**). O link precisa ser HTTPS e apontar direto para a imagem. Use apenas GIFs que você tenha licença ou autorização para usar: o Gif do Treino informa "todos os direitos reservados" (contato: gifdotreino@gmail.com).

## Publicar o catálogo da academia

1. Na aba **Gestão**, cadastre exercícios, GIFs e equipamentos e crie os treinos da academia.
2. Clique em **Exportar catalog.json** e coloque o arquivo na raiz do repositório, junto de `index.html`.
3. Todos os alunos passam a ver o mesmo catálogo ao abrir o app. Para atualizar, exporte e publique de novo.

## Configurar Firebase

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/) e adicione um app Web.
2. Copie `apiKey`, `authDomain`, `projectId` e `appId` para `firebase-config.js`, substituindo os valores `SUA_...` e `SEU_...`.
3. Em **Authentication → Sign-in method**, habilite **E-mail/senha**.
4. Crie o Firestore e publique as regras do arquivo `firestore.rules` (incluído). Com Firebase CLI autenticado e o projeto selecionado, execute `firebase deploy --only firestore:rules`.
5. Em **Authentication → Settings → Authorized domains**, adicione `SEU_USUARIO.github.io` (e o domínio personalizado, se usar).
6. Publique `firebase-config.js`. Use o botão de conta no app para criar uma conta.

As regras limitam leitura e gravação aos dados do UID autenticado em `users/{uid}`. A configuração do app Web não substitui essas regras.

## Abrir no iPhone

Abra a URL HTTPS no Safari. Para uma experiência de app, use **Compartilhar → Adicionar à Tela de Início**. Entre com a mesma conta Firebase para sincronizar seus treinos entre o Safari e outros dispositivos.

## Cronômetro

O cronômetro de descanso tem botões de iniciar, pausar, continuar e desligar. A contagem segue enquanto o app está em execução; o estado pausado e a sessão podem ser retomados ao reabrir o app. Ao terminar o descanso o app emite um aviso sonoro e vibra, quando o aparelho permite (o iPhone não suporta vibração em sites).

## Dados

Sem login, os dados ficam no armazenamento local do navegador. Ao entrar, o estado é sincronizado em um documento privado da conta no Firestore. Use HTTPS ao publicar.
