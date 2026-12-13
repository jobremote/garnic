import type { Metadata } from 'next';
import { Link } from 'nogasds';
import { LegalPage } from '../_components/LegalPage';

export const metadata: Metadata = { title: 'Política de Privacidade' };

/** Texto aprovado em `04_conteudo/legal/politica-de-privacidade.md` (fora do repositório). */
export default function PrivacyPage() {
  return (
    <LegalPage title="Política de Privacidade">
      <p><strong>Versão:</strong>{" 10 de dezembro de 2026"}</p>
      <p>{"Esta política explica, em linguagem simples, quais dados o Garnic coleta, para quê, com quem compartilha, por quanto tempo guarda e como você exerce os seus direitos. Ela segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, \"LGPD\")."}</p>
      <h2>1. Quem cuida dos seus dados</h2>
      <p>{"O controlador dos dados é "}<strong>Leonardo Nogueira de Souza</strong>, pessoa física.</p>
      <p>{"Contato para assuntos de privacidade (encarregado): "}<strong>Leonardo Nogueira de Souza</strong>{", "}<Link href="mailto:contact@garnicgames.com">contact@garnicgames.com</Link>.</p>
      <h2>2. Que dados coletamos e para quê</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Dado</th>
            <th scope="col">De onde vem</th>
            <th scope="col">Para que usamos</th>
            <th scope="col">Base legal (LGPD)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-label="Dado">Nome, @usuário e e-mail</td>
            <td data-label="De onde vem">Você, no cadastro</td>
            <td data-label="Para que usamos">Criar e identificar a sua conta, entrar, recuperar a senha</td>
            <td data-label="Base legal (LGPD)">Execução do contrato (art. 7º, V)</td>
          </tr>
          <tr>
            <td data-label="Dado">Data de nascimento</td>
            <td data-label="De onde vem">Você, no cadastro</td>
            <td data-label="Para que usamos">Confirmar que você tem 16 anos ou mais</td>
            <td data-label="Base legal (LGPD)">Cumprimento de obrigação legal (art. 7º, II; Lei nº 15.211/2025)</td>
          </tr>
          <tr>
            <td data-label="Dado">Senha</td>
            <td data-label="De onde vem">Você</td>
            <td data-label="Para que usamos">Entrar na conta. Guardamos só um código embaralhado (hash); ninguém consegue ver a sua senha</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Dados do Google (nome, e-mail e o identificador da sua conta Google)</td>
            <td data-label="De onde vem">Google, se você entrar com o Google</td>
            <td data-label="Para que usamos">Criar a conta e fazer o login</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Foto de perfil, capa e bio</td>
            <td data-label="De onde vem">Você</td>
            <td data-label="Para que usamos">Mostrar o seu perfil</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Game Shelf (jogos, colunas, notas, reviews, tempos, datas, plataformas, coleções e screenshots)</td>
            <td data-label="De onde vem">Você</td>
            <td data-label="Para que usamos">Mostrar a sua coleção e calcular a nota média e o tempo médio da comunidade</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Posts, imagens, comentários, curtidas e quem você segue</td>
            <td data-label="De onde vem">Você</td>
            <td data-label="Para que usamos">Funcionamento do feed</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">{"Atividades do Game Shelf (por exemplo, \"Zerou\")"}</td>
            <td data-label="De onde vem">Geradas quando você usa o Game Shelf</td>
            <td data-label="Para que usamos">Oferecer o compartilhamento. Só viram post se você clicar</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Notificações (quem curtiu ou comentou seus posts, respondeu seus comentários ou seguiu você) e a última vez que você as abriu</td>
            <td data-label="De onde vem">Geradas a partir das curtidas, comentários e seguidores</td>
            <td data-label="Para que usamos">Avisar você dentro do Garnic. Não enviamos por e-mail</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Denúncias que você faz (motivo e detalhes)</td>
            <td data-label="De onde vem">Você</td>
            <td data-label="Para que usamos">Analisar e moderar conteúdo</td>
            <td data-label="Base legal (LGPD)">Legítimo interesse (art. 7º, IX) e obrigação legal</td>
          </tr>
          <tr>
            <td data-label="Dado">Histórico de troca de nome e @usuário</td>
            <td data-label="De onde vem">Gerado quando você troca</td>
            <td data-label="Para que usamos">Evitar que alguém se passe por outra pessoa e investigar abusos</td>
            <td data-label="Base legal (LGPD)">Legítimo interesse</td>
          </tr>
          <tr>
            <td data-label="Dado">Sessão (um código aleatório num cookie)</td>
            <td data-label="De onde vem">Gerado ao entrar</td>
            <td data-label="Para que usamos">Manter você conectado</td>
            <td data-label="Base legal (LGPD)">Execução do contrato</td>
          </tr>
          <tr>
            <td data-label="Dado">Dados técnicos de acesso (endereço IP, navegador, data e hora)</td>
            <td data-label="De onde vem">Registros automáticos dos nossos provedores de hospedagem</td>
            <td data-label="Para que usamos">Segurança e funcionamento</td>
            <td data-label="Base legal (LGPD)">Legítimo interesse e obrigação legal (Marco Civil da Internet)</td>
          </tr>
        </tbody>
      </table>
      <p><strong>Não coletamos:</strong>{" documentos, telefone, endereço, localização, dados de pagamento, nem dados sensíveis. "}<strong>Não usamos</strong>{" seus dados para publicidade, não vendemos dados e não criamos perfis de comportamento para anúncios."}</p>
      <h2>3. O que é público</h2>
      <p>{"Tudo o que você publica no Garnic (perfil, Game Shelf, posts, comentários, curtidas e quem você segue) pode ser visto por "}<strong>qualquer pessoa com conta no Garnic</strong>{". Seu "}<strong>e-mail</strong>{", sua "}<strong>data de nascimento</strong>{", as "}<strong>denúncias</strong>{" que você faz e o "}<strong>histórico de nomes</strong>{" nunca ficam públicos."}</p>
      <h2>4. Com quem compartilhamos</h2>
      <p>Usamos alguns serviços de terceiros para o Garnic funcionar. Eles recebem só o necessário e agem sob as nossas instruções:</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Serviço</th>
            <th scope="col">O que faz</th>
            <th scope="col">O que recebe</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-label="Serviço">Vercel</td>
            <td data-label="O que faz">Hospeda o site e as imagens enviadas (Vercel Blob)</td>
            <td data-label="O que recebe">Dados técnicos de acesso e as imagens que você envia</td>
          </tr>
          <tr>
            <td data-label="Serviço">Neon</td>
            <td data-label="O que faz">Banco de dados</td>
            <td data-label="O que recebe">Todos os dados da sua conta</td>
          </tr>
          <tr>
            <td data-label="Serviço">Resend</td>
            <td data-label="O que faz">Envia os e-mails (código de confirmação, recuperação de senha)</td>
            <td data-label="O que recebe">Seu nome e e-mail</td>
          </tr>
          <tr>
            <td data-label="Serviço">Google</td>
            <td data-label="O que faz">Login com o Google, se você escolher</td>
            <td data-label="O que recebe">O que você autorizar na tela do Google</td>
          </tr>
          <tr>
            <td data-label="Serviço">IGDB (Twitch)</td>
            <td data-label="O que faz">Fornece os dados dos jogos</td>
            <td data-label="O que recebe"><strong>Nenhum dado seu.</strong>{" Só pedimos informações de jogos"}</td>
          </tr>
          <tr>
            <td data-label="Serviço">DeepL</td>
            <td data-label="O que faz">Traduz o resumo dos jogos para o português</td>
            <td data-label="O que recebe"><strong>Nenhum dado seu.</strong>{" Só o texto do resumo do jogo"}</td>
          </tr>
        </tbody>
      </table>
      <p>Também podemos compartilhar dados quando a lei, uma ordem judicial ou uma autoridade competente exigir.</p>
      <p><strong>Transferência internacional:</strong>{" esses serviços podem guardar dados fora do Brasil (por exemplo, nos Estados Unidos). Fazemos isso com base nas garantias previstas na LGPD (art. 33). Região dos servidores: "}<strong>São Paulo, Brasil</strong>{" (banco de dados no Neon e servidores da Vercel). O envio de e-mails (Resend), o login com Google e as imagens (Vercel Blob) podem passar por servidores nos Estados Unidos."}</p>
      <h2>5. Por quanto tempo guardamos</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Dado</th>
            <th scope="col">Por quanto tempo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-label="Dado">Dados da conta, perfil, Game Shelf, posts, comentários, curtidas, imagens, denúncias e histórico de nomes</td>
            <td data-label="Por quanto tempo">{"Enquanto a conta existir. Ao excluir a conta (botão \"Excluir minha conta\" em Editar perfil), "}<strong>apagamos na hora</strong>, salvo o que a lei mandar guardar. Respostas de outras pessoas aos seus comentários também são apagadas</td>
          </tr>
          <tr>
            <td data-label="Dado">Cadastro por e-mail não confirmado</td>
            <td data-label="Por quanto tempo">24 horas</td>
          </tr>
          <tr>
            <td data-label="Dado">Código de confirmação do e-mail</td>
            <td data-label="Por quanto tempo">10 minutos</td>
          </tr>
          <tr>
            <td data-label="Dado">Link de recuperação de senha</td>
            <td data-label="Por quanto tempo">Até ser usado ou vencer</td>
          </tr>
          <tr>
            <td data-label="Dado">Sessão (estar conectado)</td>
            <td data-label="Por quanto tempo">30 dias, ou até você sair</td>
          </tr>
          <tr>
            <td data-label="Dado">Histórico de nome e @usuário</td>
            <td data-label="Por quanto tempo">Enquanto a conta existir</td>
          </tr>
          <tr>
            <td data-label="Dado">Denúncias</td>
            <td data-label="Por quanto tempo">Enquanto a conta de quem denunciou e o conteúdo denunciado existirem</td>
          </tr>
          <tr>
            <td data-label="Dado">Registros de acesso (IP, data e hora)</td>
            <td data-label="Por quanto tempo">O Garnic não guarda. Os provedores de hospedagem podem guardar por pouco tempo, pelas regras deles</td>
          </tr>
        </tbody>
      </table>
      <p>Um post de atividade que você compartilhou continua existindo mesmo se você tirar o jogo do Game Shelf, até você apagar o post.</p>
      <h2>6. Cookies</h2>
      <p>{"Usamos "}<strong>só cookies necessários</strong>, sem publicidade e sem rastreamento de terceiros:</p>
      <ul>
        <li><strong>Sessão:</strong>{" mantém você conectado (até 30 dias)."}</li>
        <li><strong>Cadastro em andamento:</strong>{" guarda o passo do cadastro enquanto você confirma o e-mail (até 24 horas)."}</li>
        <li><strong>Login com o Google:</strong>{" protege o retorno do Google (até 10 minutos)."}</li>
      </ul>
      <p>Esses cookies não podem ser lidos por scripts da página e só trafegam em conexão segura. Se você bloquear os cookies, não conseguirá entrar.</p>
      <h2>7. Seus direitos</h2>
      <p>Pela LGPD (art. 18), você pode pedir, a qualquer momento e de graça:</p>
      <ul>
        <li>{"confirmação de que tratamos seus dados e "}<strong>acesso</strong>{" a eles;"}</li>
        <li><strong>correção</strong>{" de dados errados ou desatualizados;"}</li>
        <li><strong>exclusão</strong>{" da conta e dos dados (salvo o que a lei mandar guardar), que você mesmo faz em Editar perfil, \"Excluir minha conta\";"}</li>
        <li><strong>portabilidade</strong>{" (uma cópia dos seus dados);"}</li>
        <li>informação sobre com quem compartilhamos;</li>
        <li><strong>revogação</strong>{" do consentimento, quando ele for a base do uso;"}</li>
        <li><strong>oposição</strong>{" a um uso feito com base em legítimo interesse."}</li>
      </ul>
      <p>{"Muita coisa você mesmo faz no Garnic (editar perfil, apagar posts, comentários e jogos). O resto, peça pelo e-mail "}<strong><Link href="mailto:contact@garnicgames.com">contact@garnicgames.com</Link></strong>{". Respondemos em até 15 dias. Você também pode reclamar à "}<strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong>.</p>
      <h2>8. Idade mínima e adolescentes</h2>
      <ul>
        <li>{"O Garnic é, por enquanto, para pessoas com "}<strong>16 anos ou mais</strong>. Não aceitamos contas de pessoas mais novas, porque a lei exige que contas de até 16 anos sejam ligadas a um responsável, e isso ainda não existe no Garnic.</li>
        <li>Se soubermos que uma conta é de alguém com menos de 16 anos, ela será suspensa. Se o responsável não comprovar a idade pelo contato acima em 30 dias, a conta e os dados são apagados.</li>
        <li>{"Para quem tem 16 ou 17 anos, tratamos os dados no "}<strong>melhor interesse do adolescente</strong>{" (LGPD, art. 14), não usamos dados para publicidade nem criamos perfis de comportamento (Lei nº 15.211/2025), e mantemos os mecanismos de denúncia."}</li>
        <li>Pais e responsáveis podem falar com a gente pelo contato acima para tirar dúvidas, pedir a exclusão de uma conta ou relatar um problema.</li>
      </ul>
      <h2>9. Segurança</h2>
      <p>Protegemos os dados com conexão criptografada (HTTPS), senhas guardadas só como hash, sessões com prazo e acesso restrito aos sistemas. Nenhum sistema é totalmente seguro: se acontecer um incidente que possa trazer risco a você, avisaremos você e a ANPD, como manda a lei.</p>
      <h2>10. Mudanças nesta política</h2>
      <p>Se mudarmos esta política de forma importante, avisaremos no Garnic ou por e-mail antes de a mudança valer.</p>
      <h2>11. Contato</h2>
      <p>{"Privacidade: "}<strong><Link href="mailto:contact@garnicgames.com">contact@garnicgames.com</Link></strong>{". Controlador: "}<strong>Leonardo Nogueira de Souza</strong>.</p>
    </LegalPage>
  );
}
