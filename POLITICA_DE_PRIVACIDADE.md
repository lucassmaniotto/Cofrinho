# Política de Privacidade

Última atualização: 9 de dezembro de 2026.

Esta política explica quais dados o **Cofrinho em Dia** trata, para quê, com quem são compartilhados e quais são os seus direitos, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). Ela vale para a instância mantida por Lucas Smaniotto ("mantenedor"), que é o controlador dos dados nessa instância. Quem publicar uma cópia própria do código é o controlador dos dados da sua cópia.

Resumo: o app só guarda o que é necessário para funcionar, **não usa publicidade, não usa ferramentas de análise e não vende dados**.

## 1. Dados que tratamos

| Dado | Quando é coletado | Para quê |
| --- | --- | --- |
| E-mail e senha | Ao criar a conta | Login e identificação. A senha é guardada apenas como hash pelo Supabase Auth; o mantenedor não a vê. |
| Nome de exibição | Ao criar ou entrar em um financeiro | Mostrar "lançado por" e o nome nas notificações. |
| Nome do financeiro e código de convite | Ao criar o financeiro | Reunir as duas pessoas no mesmo financeiro. |
| Lançamentos (valor, data, descrição, tipo, categoria, caixinha, marcação de CNPJ, autor) | Quando você lança | Funcionalidade principal: saldos, listas e relatórios. |
| Categorias, contas fixas e caixinhas | Quando você cria | Organizar e automatizar os lançamentos. |
| Inscrição de notificações push (endereço do navegador e chaves de criptografia do aparelho) | Quando você toca em "Ativar neste aparelho" | Enviar avisos de novos lançamentos e alertas de caixinha. |
| Preferência de tema e sessão de login | No seu aparelho, via `localStorage` | Lembrar o tema e manter você conectado. |

O app **não** pede nem acessa localização, contatos, câmera, dados bancários, CPF ou CNPJ. A marcação "Relacionado ao CNPJ" é só uma etiqueta num lançamento. As descrições são texto livre: evite digitar dados sensíveis ou de terceiros nelas.

Os dados financeiros são dados pessoais, mas não são "dados pessoais sensíveis" nos termos da LGPD, a não ser que você os escreva nas descrições.

## 2. Base legal

Tratamos os dados para **executar o serviço que você pediu** ao criar a conta (art. 7º, V, da LGPD) e, no caso das notificações, com o seu **consentimento**, dado ao ativar a permissão no aparelho (art. 7º, I). Você pode retirá-lo quando quiser, em Configurações > "Desativar neste aparelho" ou nos ajustes do navegador.

## 3. Quem vê os seus dados

- **A outra pessoa do financeiro** vê todos os lançamentos, categorias, contas fixas e caixinhas e o seu nome de exibição. O seu e-mail não é exibido a ela pelo app. Isso é o propósito do aplicativo.
- **Nenhum outro usuário** do app enxerga os seus dados: o banco usa Row Level Security para isolar cada financeiro.
- **O mantenedor**, como administrador do banco de dados, tem acesso técnico a ele. Só o consulta para manutenção, suporte pedido por você ou obrigação legal.

## 4. Serviços de terceiros (operadores)

| Serviço | Função |
| --- | --- |
| [Supabase](https://supabase.com/privacy) | Autenticação, banco de dados PostgreSQL, tempo real e a função que envia notificações. |
| Hospedagem estática (por exemplo, [Vercel](https://vercel.com/legal/privacy-policy)) | Entregar os arquivos do aplicativo. Pode registrar logs de acesso, como o endereço IP. |
| Serviços de push do navegador (Google, Apple ou Mozilla, conforme o aparelho) | Entregar a notificação. O conteúdo vai criptografado, mas o fabricante do navegador recebe o endereço da inscrição. |

Esses serviços podem armazenar dados fora do Brasil. Nesses casos, a transferência se dá para executar o serviço contratado, com base no art. 33 da LGPD.

O app não carrega fontes, scripts, anúncios nem rastreadores de terceiros, e não usa cookies de publicidade ou de análise.

## 5. Notificações

O texto da notificação ("Fulano lançou uma despesa", valor e descrição) é montado no servidor e enviado ao outro aparelho do financeiro. As notificações geradas por contas fixas automáticas não são enviadas. Se alguém lançar uma despesa que faça uma caixinha de gasto chegar a 80% ou 100% do limite, ou um lançamento (entrada ou despesa) que faça o saldo contínuo chegar a 80% ou 100% de uma meta de economia, os dois membros recebem um alerta.

## 6. Por quanto tempo guardamos

Guardamos os dados enquanto a conta e o financeiro existirem. A exclusão de conta é feita manualmente pelo mantenedor, a seu pedido (veja o item 7): ela remove o seu acesso e as suas inscrições de notificação. Os lançamentos que você fez pertencem ao financeiro e permanecem para a outra pessoa, a menos que você peça a eliminação deles ou do financeiro inteiro. Cópias de segurança do provedor podem manter dados por um período curto adicional.

## 7. Seus direitos

Pela LGPD (art. 18) você pode pedir: confirmação do tratamento, acesso, correção, anonimização ou eliminação de dados, portabilidade, informação sobre o compartilhamento e a revogação do consentimento.

- **Portabilidade e cópia:** exporte tudo em CSV em Configurações > Backup.
- **Corrigir ou apagar lançamentos, categorias, contas fixas e caixinhas:** direto no app.
- **Excluir a conta ou o financeiro inteiro, ou qualquer outro pedido:** o app ainda não tem esse botão. Peça pelo contato abaixo, a partir do e-mail cadastrado, e responderemos em prazo razoável.

## 8. Segurança

Usamos conexão criptografada (HTTPS), senhas com hash, isolamento por financeiro no banco (RLS), validação do usuário na função de notificações e a chave pública do Supabase no app (a chave de serviço nunca vai para o código do aplicativo). Nenhum sistema é 100% seguro: use uma senha forte e exclusiva, não compartilhe o código de convite com quem você não conhece e mantenha o aparelho protegido.

Em caso de incidente que possa causar risco relevante a você, avisaremos você e a ANPD, conforme a lei.

## 9. Crianças e adolescentes

O aplicativo não é voltado a menores de 18 anos. Se for usado por um menor, deve ser com o consentimento e o acompanhamento de um responsável.

## 10. Mudanças nesta política

Se houver mudança relevante, atualizaremos a data no topo deste arquivo. A versão vigente é sempre a que está no repositório.

## 11. Contato

Para exercer seus direitos ou tirar dúvidas, abra uma [issue no repositório](https://github.com/lucassmaniotto/Cofrinho/issues) (sem incluir dados pessoais ou financeiros) ou fale com o mantenedor pelo perfil [@lucassmaniotto](https://github.com/lucassmaniotto).

Veja também os [Termos de Uso](./TERMOS_DE_USO.md).
