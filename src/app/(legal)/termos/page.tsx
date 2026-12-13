import type { Metadata } from 'next';
import { Link } from 'nogasds';
import { LegalPage } from '../_components/LegalPage';

export const metadata: Metadata = { title: 'Termos de uso' };

/** Texto aprovado em `04_conteudo/legal/termos-de-uso.md` (fora do repositório). */
export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso">
      <p><strong>Versão:</strong>{" 10 de dezembro de 2026"}</p>
      <p>{"Bem-vindo ao Garnic. Estes termos explicam as regras para usar o Garnic. Ao criar sua conta, você concorda com eles e com a nossa "}<Link href="/privacidade">Política de Privacidade</Link>. Se não concordar, não use o serviço.</p>
      <h2>1. Quem somos</h2>
      <p>{"O Garnic é uma rede social para quem joga videogame. Nele você monta o seu "}<strong>Game Shelf</strong>{" (os jogos que quer jogar, está jogando, parou ou zerou) e escreve sobre eles no feed."}</p>
      <p>{"O Garnic é mantido por "}<strong>Leonardo Nogueira de Souza</strong>{", pessoa física, que neste documento chamamos de \"Garnic\", \"nós\" ou \"nosso\". Contato: "}<strong><Link href="mailto:contact@garnicgames.com">contact@garnicgames.com</Link></strong>.</p>
      <h2>2. Quem pode usar</h2>
      <ul>
        <li><strong>Você precisa ter 16 anos ou mais.</strong>{" O Garnic é, por enquanto, um serviço para pessoas a partir de 16 anos."}</li>
        <li>{"Por que 16: a lei brasileira (Lei nº 15.211/2025, o \"ECA Digital\") exige que contas de pessoas de até 16 anos sejam ligadas à conta de um responsável, com ferramentas de supervisão. Essas ferramentas ainda não existem no Garnic. Queremos receber jogadores mais novos, com o acompanhamento de um responsável, numa próxima versão."}</li>
        <li>No cadastro, pedimos a sua data de nascimento. Se tivermos indícios fortes de que uma conta pertence a alguém com menos de 16 anos, ela será suspensa, e o responsável poderá pedir revisão e comprovar a idade pelo contato acima. Sem comprovação em 30 dias, a conta e os dados são apagados.</li>
        <li>Uma conta por pessoa. Você é responsável por manter a sua senha em segredo e pelo que acontece na sua conta.</li>
        <li>As informações do cadastro precisam ser verdadeiras. Não crie conta em nome de outra pessoa.</li>
      </ul>
      <h2>3. Sua conta</h2>
      <ul>
        <li>Você pode entrar com e-mail e senha ou com a sua conta do Google.</li>
        <li>O cadastro por e-mail só vale depois que você confirma o código enviado. Cadastros não confirmados são apagados depois de 24 horas.</li>
        <li>{"O "}<strong>nome</strong>{" pode ser trocado uma vez a cada 60 dias e o "}<strong>@usuário</strong>{" uma vez a cada 30 dias. Guardamos internamente o histórico dessas trocas para evitar que alguém se passe por outra pessoa (ver a Política de Privacidade)."}</li>
        <li>{"Você pode excluir sua conta a qualquer momento em Editar perfil, \"Excluir minha conta\". A exclusão é na hora e não dá para desfazer."}</li>
      </ul>
      <h2>4. O que fica público</h2>
      <p>{"No Garnic, tudo o que você publica pode ser visto por "}<strong>qualquer pessoa com conta no Garnic</strong>:</p>
      <ul>
        <li>seu perfil (nome, @usuário, foto, capa, bio e contadores);</li>
        <li>seu Game Shelf (jogos, colunas, notas, reviews, tempos, datas, plataformas, coleções e screenshots);</li>
        <li>seus posts, comentários e curtidas, e quem você segue. Quem recebe a curtida vê nas notificações que foi você.</li>
      </ul>
      <p>Nada é publicado no feed sem você pedir: as atividades do Game Shelf só viram post quando você clica em compartilhar. Pense antes de publicar dados pessoais seus ou de outras pessoas.</p>
      <h2>5. O que você pode e o que não pode fazer</h2>
      <p>Você pode catalogar jogos, escrever, comentar, curtir, seguir pessoas e compartilhar screenshots. Não é permitido:</p>
      <ul>
        <li>publicar conteúdo ilegal, discurso de ódio, assédio, ameaças ou incentivo à violência;</li>
        <li>publicar conteúdo sexual ou pornográfico, e qualquer conteúdo que envolva sexualização de crianças ou adolescentes;</li>
        <li>se passar por outra pessoa, marca ou empresa;</li>
        <li>publicar dados pessoais de terceiros (endereço, telefone, documentos) sem autorização;</li>
        <li>publicar spam, golpes, links maliciosos ou propaganda não autorizada;</li>
        <li>publicar conteúdo que você não tem direito de usar (por exemplo, imagens de outra pessoa como se fossem suas);</li>
        <li><strong>{"publicar spoilers sem o aviso \"contém spoiler\""}</strong>, que existe em posts, reviews e screenshots justamente para isso;</li>
        <li>tentar invadir, sobrecarregar ou copiar o Garnic em massa (por exemplo, com robôs), ou burlar limites e bloqueios.</li>
      </ul>
      <h2>6. Denúncias e moderação</h2>
      <ul>
        <li>Você pode denunciar posts, comentários, usuários e screenshots. A denúncia é registrada e analisada.</li>
        <li>Podemos remover conteúdo e suspender ou encerrar contas que descumpram estes termos ou a lei. Quando removermos algo seu, explicaremos o motivo e você poderá pedir revisão pelo contato acima.</li>
        <li>Conteúdo que viole direitos de crianças e adolescentes é removido assim que tomarmos conhecimento, e o que for crime é comunicado às autoridades.</li>
        <li>Também podemos remover conteúdo por ordem judicial ou quando a lei exigir.</li>
      </ul>
      <h2>7. O seu conteúdo</h2>
      <ul>
        <li>O que você publica continua sendo seu.</li>
        <li>{"Para o Garnic funcionar, você nos dá uma licença "}<strong>gratuita, não exclusiva e válida enquanto o conteúdo estiver no Garnic</strong>{" para guardar, exibir, adaptar o formato (por exemplo, reduzir uma imagem) e mostrar o seu conteúdo às outras pessoas do Garnic. Essa licença termina quando você apaga o conteúdo ou a conta, salvo o que precisarmos guardar por lei."}</li>
        <li>Você garante que tem o direito de publicar o que publica.</li>
      </ul>
      <h2>8. Dados de jogos (IGDB)</h2>
      <ul>
        <li>{"As informações dos jogos (nomes, capas, artes, resumos, gêneros, empresas e tempos estimados) vêm do "}<strong>IGDB</strong>{" (igdb.com), serviço da Twitch. Elas pertencem aos seus donos e são mostradas como referência."}</li>
        <li>{"O resumo do jogo pode aparecer "}<strong>traduzido automaticamente</strong>{" para o português. A tradução pode ter erros; o original está no IGDB."}</li>
        <li>Os tempos e a nota média da comunidade são calculados a partir do que as pessoas do Garnic informam. São estimativas, não garantias.</li>
      </ul>
      <h2>9. Disponibilidade e responsabilidade</h2>
      <ul>
        <li>{"O Garnic é oferecido gratuitamente e \"no estado em que se encontra\". Ele pode ficar fora do ar, mudar ou perder funções, e podemos encerrar o serviço avisando com antecedência razoável."}</li>
        <li>Não nos responsabilizamos pelo que outras pessoas publicam, mas agimos quando somos avisados de conteúdo que viola estes termos ou a lei.</li>
        <li>Nada nestes termos tira os direitos que você tem pela lei brasileira, inclusive o Código de Defesa do Consumidor, quando aplicável.</li>
      </ul>
      <h2>10. Mudanças nestes termos</h2>
      <p>Se mudarmos estes termos de forma importante, avisaremos dentro do Garnic ou por e-mail antes de a mudança valer. Se você continuar usando o Garnic depois disso, estará de acordo com a nova versão.</p>
      <h2>11. Lei e foro</h2>
      <p>{"Estes termos seguem a lei brasileira. Eventuais conflitos serão resolvidos no foro do seu domicílio, quando você for consumidor, ou, nos demais casos, no foro de "}<strong>São Bernardo do Campo/SP</strong>.</p>
      <h2>12. Contato</h2>
      <p>{"Dúvidas, pedidos de revisão e avisos: "}<strong><Link href="mailto:contact@garnicgames.com">contact@garnicgames.com</Link></strong>.</p>
    </LegalPage>
  );
}
