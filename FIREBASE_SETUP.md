# Conectar o Nexo ao Firebase

Sem estes passos o app funciona em **modo local** (dados só neste aparelho). Com eles, você ganha login real
(e-mail e senha, Google), recuperação de senha por e-mail e dados salvos na nuvem, em qualquer aparelho.

## 1. Criar o projeto
1. Acesse https://console.firebase.google.com e clique em **Adicionar projeto**.
2. Dê um nome (ex.: `nexo`). O Google Analytics é opcional.

## 2. Ativar o login
1. No menu: **Build > Authentication > Começar**.
2. Aba **Método de login**: ative **E-mail/senha** e ative **Google** (escolha um e-mail de suporte do projeto).
3. Aba **Configurações > Domínios autorizados**: `localhost` já vem. Adicione o domínio onde vai publicar o app
   (ex.: `seu-projeto.web.app`).
4. Opcional: em **Modelos de e-mail** você traduz e personaliza o e-mail de "redefinir senha".
5. Opcional, mas recomendado: **Authentication > Configurações > aba Política de senha**. O app já bloqueia o cadastro
   até a senha ser "Forte" (8+ caracteres, com maiúscula, minúscula, número e símbolo). Ativar a mesma regra aqui, no
   modo **Exigir**, faz o servidor recusar senhas fracas mesmo que alguém contorne o app. Marque os mesmos requisitos
   e **não** ative "forçar atualização no login" se já existirem contas com senha antiga. Depois de ativar, teste o
   cadastro e o "Esqueci minha senha". A tela do console pode mudar de nome com o tempo; se não achar, procure por
   "password policy".

## 3. Criar o banco de dados e publicar as regras
1. **Build > Firestore Database > Criar banco de dados**.
2. Escolha o local mais próximo (ex.: `southamerica-east1`, São Paulo) e o modo **produção**.
3. Aba **Regras**: publique o conteúdo do arquivo `firestore.rules` deste projeto. As regras permitem acesso a `users/{uid}` somente pelo próprio usuário e protegem as metas compartilhadas por participação e convite.
4. Sempre que atualizar as regras, publique-as novamente com `firebase deploy --only firestore:rules` ou pela aba Regras do Console Firebase.
5. Publique também o índice de grupo de coleção (`members` por `uid`), usado para listar as metas em grupo de cada pessoa: `firebase deploy --only firestore:indexes`. Sem ele, a lista de metas compartilhadas pode falhar ao carregar.

## 4. Configuração do app
Este projeto já contém a configuração pública do app Web em `js/firebase-config.js`. Se usar outro projeto Firebase,
registre um app Web no Console e substitua os valores por aquele projeto. Essa configuração é pública por natureza:
a segurança vem das regras do passo 3.

## 5. Rodar
O login com Google **não funciona abrindo o arquivo direto** (`file://`). Use um destes jeitos:
- Local: na pasta do projeto, `python3 -m http.server 8000` e abra http://localhost:8000
- Publicado: instale o Firebase CLI (`npm i -g firebase-tools`), `firebase login`, `firebase init`
  (use o projeto criado, mantenha `firebase.json`) e `firebase deploy`.

## 6. Testar a conta e as metas compartilhadas
Crie uma conta, preencha o questionário, adicione um gasto e confira em **Firestore > users** que o documento
da sua conta apareceu. Para validar metas em grupo, use duas contas de teste diferentes: crie uma meta com a
primeira, compartilhe o convite, abra-o na segunda sessão, entre na meta e confirme que contribuições e mensagens
aparecem nas duas contas. Não use contas/dados reais para testes destrutivos.

## O que fica na nuvem
Documento `users/{uid}`: perfil, renda, gastos, metas pessoais, preferências e movimentações privadas. Metas de
grupo são documentos canônicos em `groupGoals/{groupId}`; participantes, contribuições e mensagens ficam nas
subcoleções `members`, `contributions` e `messages`. Os convites ficam em `groupInvites/{token}` e expõem somente
o resumo necessário para a prévia. Cada convite expira após 30 dias, pode ser revogado ao gerar outro e só permite
a entrada enquanto a meta estiver ativa e ainda houver vagas. Não são gravadas cópias das metas compartilhadas no
documento privado de cada pessoa. Compras registradas manualmente são gravadas uma única vez na lista de despesas variáveis do próprio
documento, com produto, valor, estabelecimento, data e identificação do usuário; por isso também aparecem no
histórico e nos indicadores sem criar uma coleção paralela. Despesas do questionário e da área Gastos usam as
mesmas listas `fixed` e `vari`, com categoria, frequência, situação paga ou prevista e data, então aparecem no
histórico sem substituir registros anteriores. Apenas despesas pagas aparecem como movimentações
realizadas; despesas previstas continuam visíveis separadamente, mas já ficam reservadas no saldo disponível. As rendas ficam na lista `incomes`, com tipo fixo
ou variável, origem, valor, frequência, situação recebida ou prevista, data e detalhes específicos da atividade.
Previsões participam da renda mensal estimada, mas só rendas recebidas entram no saldo e no histórico. Frequências
semanais, quinzenais e anuais são convertidas para estimativas mensais; rendas por projeto usam a quantidade
prevista de projetos por mês. A renda informada no questionário é registrada como recebida e aparece no histórico
e no Perfil. A lista `movements` registra aportes, retiradas e transferências entre reservas; o saldo disponível é
calculado em centavos pelas entradas recebidas, menos as despesas (pagas e previstas) e o valor atualmente guardado, sem somar essa
lista de auditoria novamente. Para metas em grupo, as regras exigem autenticação, participação válida e um convite
ativo para entrar; apenas participantes podem ler os dados da meta. O arquivo local de regras só passa a proteger
o projeto remoto depois de ser publicado no Firebase.
