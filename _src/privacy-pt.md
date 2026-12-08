---
title: Política de privacidade | TCG-T
out: privacy/pt/index.html
lang: pt
eyebrow: PRIVACY POLICY
heading: Política de privacidade
description: Como o TCG-T (TCG Training) trata informações pessoais.
alt: /privacy/en/
altlabel: English (versão oficial)
updated: 2026-12-08
---
> Esta página é uma tradução de referência. Se houver diferença entre esta tradução e a versão em inglês, prevalece a [versão em inglês](/privacy/en/).

Esta política explica como o aplicativo móvel «TCG-T» (o «App») trata suas informações.

---

## 1. Resumo

- **Não é preciso criar conta.** Enquanto você usa o App sem entrar em uma conta, não coletamos seu nome, endereço de e-mail nem número de telefone.
- **Só se você entrar com Apple ou Google recebemos o endereço de e-mail dessa conta (ou o endereço de encaminhamento emitido pela Apple, se você escolher «Ocultar Meu E-mail») e um identificador.** Usamos esses dados apenas para manter seu saldo de pontos e seus direitos de decoração entre dispositivos.
- **As cartas, os decks, as configurações de jogo e as imagens que você cria ficam no seu dispositivo.**
- Enviamos aos servidores apenas: **as imagens que você envia para o preenchimento automático com IA ou para a importação de partidas com IA**, **as cartas de um deck usado em uma partida online (só durante a partida)**, **o saldo de pontos e os registros relacionados**, **as informações da conta, se você entrar** e **análises de uso opcionais**.
- O App mostra anúncios (Google AdMob). Você pode recusar o uso de identificadores de publicidade nos ajustes do sistema e na tela de consentimento.

## 2. O que coletamos e por quê

### 2-1. Guardado só no seu dispositivo (nunca enviado)

| Dados | Exemplos |
|---|---|
| Configuração de jogo | Atributos, estrutura do deck, design do tabuleiro, regras |
| Dados das cartas | Nome da carta, código, atributos, **imagens das cartas** |
| Decks | Composição, carta de capa, decorações como sleeves |
| Estado do jogo solo | Disposição do tabuleiro, número do turno, jogos salvos |
| Ajustes do App | Idioma, tema, número de colunas |

Esses dados ficam no armazenamento e na área de arquivos do próprio App no seu dispositivo.
**Ao excluir o App, eles são apagados do dispositivo.**

### 2-2. Enviado aos servidores

| Dados | Destinatário | Finalidade | Observações |
|---|---|---|---|
| Identificador de conta anônima (um ID aleatório) | Nosso servidor (Supabase) | Manter o saldo de pontos e os direitos de decoração de cada usuário | Não é vinculado ao seu nome |
| **Se você entrar:** endereço de e-mail e identificador de login (Apple / Google) | Nosso servidor (Supabase) | Manter o mesmo saldo de pontos e os mesmos direitos de decoração ao trocar de dispositivo ou reinstalar | Entrar é opcional. Não guardamos seu nome |
| Histórico de movimentação de pontos | Nosso servidor | Calcular o saldo, evitar concessões duplicadas ou fraudulentas | Quantidade, motivo, data e hora |
| Registros de uso da IA | Nosso servidor | Aplicar limites de uso, acompanhar os custos de operação | Data e hora e volume processado (sem o conteúdo das imagens ou dos resultados) |
| **Imagens das cartas** | Anthropic, por meio do nosso servidor | Preencher automaticamente o nome, o código e os atributos da carta (só quando você inicia) | Nosso servidor não as guarda |
| **Imagens de resultados de partidas** (capturas de um histórico de partidas ou uma imagem de resultados de um torneio) e os nomes das suas tags de deck desse jogo | Anthropic, por meio do nosso servidor | Importar partidas para o seu registro de partidas (leitura de datas, resultados, decks etc.; só quando você inicia) | Nosso servidor não as guarda. Se o nome de um oponente aparecer na imagem, ele não é lido nem incluído no resultado ou nos seus registros |
| Direitos de decoração e validade | Nosso servidor | Registrar pelo que você trocou seus pontos | As imagens em si não são enviadas |
| Cartas de um deck usado em uma **partida online** (nome, atributos, imagens das cartas) | Nosso servidor (Supabase) | Mostrar suas cartas na tela do seu oponente | Visíveis só para o seu oponente. Apagadas automaticamente quando a mesa é fechada ou expira (no máximo 3 horas) |
| **Se você escolher «Compartilhar com todos»:** o nome do jogo, a configuração do tabuleiro e o idioma de exibição no momento do compartilhamento | Nosso servidor (Supabase) | Permitir que outros usuários encontrem e importem o tabuleiro | Compartilhar é opcional e exige login. **Visível para todos os outros usuários.** Seu nome não é mostrado. Não inclui imagens das cartas nem os detalhes de cada carta. Apagado quando você para de compartilhar |
| Registros em «Tabuleiros da comunidade»: tabuleiros que você importou, denunciou ou cujo autor ocultou, e cupons de agradecimento recebidos por emblemas | Nosso servidor | Contar cada importação uma única vez por usuário, ajustar o que é exibido e evitar recompensas duplicadas | Qual conta fez o quê com qual tabuleiro, e quando |
| **Destino das notificações (token push)**, sistema operacional do dispositivo, idioma de exibição | Nosso servidor (Supabase); Expo e Apple / Google para a entrega | Avisar você sobre novidades | Guardado só se você permitir notificações. Pode ser desativado em Ajustes → «Avisar sobre novidades» |
| Registros de compra (produto e data) | RevenueCat | Verificar compras no app e conceder pontos / Premium | Não recebemos dados de pagamento, como números de cartão |
| Identificador de publicidade, informações do dispositivo, localização aproximada (a partir do IP) | Google | Exibir e medir anúncios | Veja a seção 3 |
| Análises de uso (telas vistas, número de usos dos recursos) | PostHog | Entender e corrigir problemas | Podem ser desativadas nos ajustes |

**O recurso de IA só envia imagens quando você toca em «Preencher com IA» ou «Importar de imagem (IA)», e apenas as que você escolhe.** O App nunca envia imagens por conta própria.

## 3. Publicidade

O App mostra anúncios por meio do Google AdMob (eles não aparecem enquanto um plano pago estiver ativo).

- Para exibir e medir anúncios, seu **identificador de publicidade (IDFA no iOS / ID de publicidade no Android), informações do dispositivo e a localização aproximada com base no endereço IP** podem ser enviados ao Google.
- **No iOS, pedimos permissão de rastreamento na primeira abertura.** Se você recusar, o identificador não é usado (os anúncios continuam aparecendo, mas não são escolhidos com base em você).
- **No Espaço Econômico Europeu e no Reino Unido, pedimos seu consentimento** antes de usar dados para publicidade. Se você não consentir, não os usamos. Você pode mudar sua escolha a qualquer momento em **Ajustes → Anúncios → Configurações de privacidade dos anúncios**.
- Assistir a um vídeo premiado até o fim dá pontos. Isso é confirmado por uma notificação do Google e aplicado no nosso servidor.

Consulte também as políticas do próprio Google sobre como o Google trata esses dados.

## 4. Prestadores de serviço

Usamos os serviços abaixo e não compartilhamos seus dados além dessas finalidades.

| Prestador | Uso |
|---|---|
| Supabase | Contas (anônimas / com login), registro de pontos, partidas online, funções do servidor |
| Anthropic | Extração de atributos a partir de imagens das cartas e leitura de resultados de partidas a partir de imagens (IA) |
| Google (AdMob) | Exibição e medição de anúncios, gestão do consentimento |
| PostHog | Análises de uso |
| Apple / Google (lojas de apps) | Processamento de pagamentos |
| Apple / Google (login) | Verificação de identidade se você escolher entrar |
| RevenueCat | Verificação de compras no app |
| Expo | Entrega de notificações |
| Apple / Google (notificações; Google via Firebase Cloud Messaging) | Entrega de notificações |

Esses prestadores podem operar servidores fora do seu país.

## 5. Retenção

- Os dados no seu dispositivo ficam guardados até você apagá-los ou excluir o App.
- O registro de pontos e os direitos de decoração no nosso servidor ficam guardados **até a conta ser excluída**, pois determinam seu saldo e seus direitos.
- Os registros de uso da IA só são necessários durante o período do limite de uso.
- **As imagens das cartas enviadas ao preenchimento automático com IA são usadas apenas para o processamento e não ficam guardadas no nosso servidor.**
- **As imagens enviadas à importação de partidas também são usadas apenas para o processamento e não ficam guardadas no nosso servidor.**
- As cartas enviadas para uma partida online são apagadas automaticamente quando a mesa é fechada ou expira (no máximo 3 horas).
- As configurações de tabuleiro que você compartilhou com todos ficam guardadas até você parar de compartilhar ou excluir a conta.
- Os destinos de notificação ficam guardados até você desativar as notificações ou excluir a conta (destinos que deixam de funcionar são desativados).
- As informações da conta obtidas no login ficam guardadas até a conta ser excluída.

## 6. Suas escolhas

| Objetivo | Como |
|---|---|
| Parar de enviar análises de uso | Ajustes → Privacidade → desative «Compartilhar dados de uso» |
| Recusar o rastreamento de anúncios (iOS) | Recuse o pedido na primeira abertura, ou Ajustes do sistema → Privacidade e Segurança → Rastreamento |
| Mudar o consentimento de anúncios (EEE/Reino Unido) | Ajustes → Anúncios → Configurações de privacidade dos anúncios |
| Retirar um tabuleiro que você compartilhou | Jogos → «Compartilhar» nesse jogo → «Compartilhar com todos» → «Parar de compartilhar» |
| Parar de receber avisos de novidades | Desative Ajustes → «Avisar sobre novidades», ou use os ajustes de notificação do sistema |
| Apagar os dados do seu dispositivo | Apague os itens no App, ou exclua o App |
| Excluir sua conta e os dados do servidor (se você entrou) | Ajustes → Conta → «Excluir a conta do TCG-T» |
| Pedir a exclusão de outros dados do servidor | Fale conosco pelo endereço abaixo |

**Observação:** enquanto você usa o App sem entrar, a conta é criada de forma anônima. **Se você excluir o App, o saldo de pontos e os direitos de decoração dessa conta não podem ser restaurados.** Entrar com Apple ou Google permite mantê-los.

## 7. Crianças

O App não é destinado a crianças. Se você é pai, mãe ou responsável e tem dúvidas sobre o uso pelo seu filho ou filha, fale conosco.

## 8. Segurança

- A comunicação é criptografada (HTTPS).
- Os dados do servidor são restritos para que **só a sua própria conta possa lê-los** (controle de acesso por linha).
- Pontos e direitos só podem ser concedidos pelo servidor, nunca pelo próprio App.

## 9. Alterações desta política

Se alterarmos esta política, publicaremos o texto atualizado e a data nesta página, e avisaremos sobre mudanças importantes no App.

## 10. Contato

tcg.training.app@gmail.com

Pedidos de notificação da finalidade de uso, ou de divulgação, correção ou interrupção do uso dos dados pessoais que mantemos, também são atendidos neste endereço.

## 11. Informações do responsável

| Item | Detalhe |
|---|---|
| Nome comercial | AIyabane |
| Endereço | 2F-C Shibuya Dogenzaka Tokyu Building, 1-10-8 Dogenzaka, Shibuya-ku, Tokyo 150-0043, Japan |
| Contato para assuntos de dados pessoais | tcg.training.app@gmail.com |

O nome do representante será informado sem demora mediante pedido ao contato acima.

Publicado conforme o artigo 32 da Lei de Proteção de Informações Pessoais do Japão.
