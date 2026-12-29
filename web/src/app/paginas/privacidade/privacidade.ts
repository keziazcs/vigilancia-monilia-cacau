import { Component } from '@angular/core';
import { CONTATO, HOSPEDAGEM, PRAZO_GUARDA, RESPONSAVEL } from '../../core/textos';

/**
 * Cada frase confere com o código em 28/12/2026: api/app/contas.py (conta, sessão, tentativas), api/app/ocorrencias.py
 * (campos e arredondamento), api/app/main.py (foto e registros técnicos), api/app/rag.py (pergunta e LLM),
 * web/src/app/core/imagem.ts (redução e EXIF) e componentes/mapa.ts (OpenStreetMap). Mudou lá, revise aqui.
 */
@Component({
  selector: 'app-privacidade',
  template: `
    <article class="pagina texto privacidade">
      <h1>Privacidade</h1>
      <p class="intro">
        O que o aplicativo guarda, para quê, por quanto tempo e como pedir uma mudança. Esta página descreve o que ele faz
        hoje. Atualizada em 28/12/2026.
      </p>

      <h2>Responsável</h2>
      <p>
        {{ responsavel }}, autora deste projeto acadêmico (Desafio 08, SENAI CIMATEC). Contato:
        <a [href]="'mailto:' + contato">{{ contato }}</a>.
      </p>

      <h2>Quais dados são tratados e para quê</h2>
      <dl>
        <dt>Pedido de acesso</dt>
        <dd>
          Chega por e-mail, com nome, instituição e município. Esses dados são usados só para avaliar o pedido.
        </dd>
        <dt>Conta do técnico</dt>
        <dd>
          E-mail, data de criação e um código calculado a partir da senha, que serve para conferi-la. A senha em si não fica
          guardada. Serve para entrar e para liberar ou retirar o acesso de cada pessoa.
        </dd>
        <dt>Sessão</dt>
        <dd>
          Ao entrar, o navegador guarda um código de sessão até você fechar a aba ou sair. O servidor guarda um resumo desse
          código, o e-mail e a validade de 12 horas.
        </dd>
        <dt>Registro de suspeita</dt>
        <dd>
          Município, região aproximada (só se você permitir), resultado da triagem, sinais marcados, versão do modelo,
          situação, datas e a versão do texto de consentimento aceito. Serve para montar a fila, o mapa e o acompanhamento.
          O registro não guarda nome, CPF, telefone nem quem o fez.
        </dd>
        <dt>Foto</dt>
        <dd>Enviada ao servidor só para a triagem. Veja abaixo o que acontece com ela.</dd>
        <dt>Pergunta sobre a orientação</dt>
        <dd>
          Enviada ao servidor para buscar trechos dos documentos oficiais. A pergunta, o resultado da triagem e os trechos
          encontrados vão para o Gemini, serviço de inteligência artificial do Google, que escreve a resposta. A foto e a
          localização não vão. No plano gratuito, usado aqui, o Google pode usar esse texto para melhorar os produtos dele,
          e pessoas podem lê-lo. Não escreva dados pessoais na pergunta.
        </dd>
        <dt>Registros técnicos do servidor</dt>
        <dd>
          Como em qualquer site, o servidor anota o endereço de rede, a página pedida e o horário de cada acesso. Também
          anota o resultado de cada triagem, sem a foto e sem a localização.
        </dd>
        <dt>Mapa</dt>
        <dd>
          As imagens do mapa vêm do OpenStreetMap. Ao abrir um mapa, o seu navegador pede essas imagens a ele, que recebe o
          seu endereço de rede e a área mostrada.
        </dd>
        <dt>Rota</dt>
        <dd>
          O botão “Abrir rota” abre o Google Maps em outra aba com a região da área, arredondada em cerca de 1 km. A partir
          daí vale a política de privacidade do Google. A região só vai para o Google Maps se você tocar no botão.
        </dd>
      </dl>

      <h2>O que não é guardado e o que é arredondado</h2>
      <ul>
        <li>
          <strong>A foto não é guardada.</strong> Ela é reduzida no aparelho, o que também apaga a localização embutida no
          arquivo, e é descartada depois da triagem.
        </li>
        <li>
          <strong>A localização é arredondada</strong> para cerca de 1 km no aparelho e de novo no servidor. O ponto exato
          aparece só no relatório que você copia no aparelho e não vai para o servidor.
        </li>
      </ul>

      <h2>Por quanto tempo</h2>
      <ul>
        <li>Registros e contas: {{ prazo }}. A exclusão ao fim do prazo é feita manualmente pela responsável.</li>
        <li>Sessão: até 12 horas, ou até você sair ou trocar a senha.</li>
        <li>Contagem de tentativas de senha: fica só na memória do servidor e some em 1 minuto.</li>
        <li>Qualquer técnico com conta pode apagar um registro a qualquer momento, na tela Focos.</li>
      </ul>

      <h2>Quem acessa</h2>
      <ul>
        <li>
          Técnicos com conta, que veem, mudam e apagam registros. Todas as contas têm as mesmas permissões, inclusive a
          conta de demonstração usada para apresentar o projeto.
        </li>
        <li>A responsável, que administra o servidor e o banco de dados.</li>
        <li>Os dados não são vendidos nem passados a compradores de cacau.</li>
        <li>O aplicativo não envia nada à Adab. Quem decide avisar é o técnico, pelo canal oficial.</li>
      </ul>

      <h2>Onde fica hospedado</h2>
      <p>
        O aplicativo fica na {{ hospedagem.front }}, o servidor no {{ hospedagem.api }} e os registros e contas no
        {{ hospedagem.banco }}. Esses serviços guardam os dados na infraestrutura deles.
      </p>

      <h2>Como pedir acesso, correção ou exclusão</h2>
      <p>
        Escreva para <a [href]="'mailto:' + contato">{{ contato }}</a>. Como o registro não diz quem o fez, informe o
        município e a data para localizá-lo. Técnicos também podem corrigir a situação ou apagar um registro na tela Focos.
      </p>

    </article>
  `,
})
export class Privacidade {
  protected readonly responsavel = RESPONSAVEL;
  protected readonly contato = CONTATO;
  protected readonly prazo = PRAZO_GUARDA;
  protected readonly hospedagem = HOSPEDAGEM;
}
