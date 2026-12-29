import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Fontes do bloco "Por que agir cedo": mesmas URLs de api/knowledge/01, 02 e 08, lidas em 26/12/2026. */
const FONTES = {
  mapa: 'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/plano-de-contingencia-de-moniliase-do-cacaueiro',
  cartilha: 'https://repositorio-dspace.agricultura.gov.br/bitstream/1/267/1/moniliase-do-cacaueiro-portugues.pdf',
  adab: 'http://www.adab.ba.gov.br/servicos/sanidade-vegetal/programas-sanitarios/projeto-fitossanitario-de-prevencao-a-moniliase-do-cacaueiro/',
};

@Component({
  selector: 'app-sobre',
  imports: [RouterLink],
  template: `
    <article class="pagina texto">
      <h1>Como funciona</h1>
      <p class="intro">Um projeto acadêmico para ajudar técnicos de campo a perceber cedo possíveis focos de monilíase no cacau.</p>

      <ol class="passos" aria-label="Três passos">
        <li><span><strong>Fotografe o fruto e marque os sinais.</strong> A inteligência artificial lê a foto e você marca o que viu.</span></li>
        <li><span><strong>Registre a região.</strong> Só com a sua permissão, e arredondada para cerca de 1 km.</span></li>
        <li><span><strong>Veja a fila.</strong> As áreas aparecem em ordem, com o motivo de cada posição.</span></li>
      </ol>
      <p>
        Depois do registro, o aplicativo monta um relatório. Quem avisa a Adab é o técnico, pelo canal oficial. A situação
        de cada suspeita é atualizada na tela Focos até ser confirmada por laudo oficial ou descartada.
      </p>

      <section class="agir-cedo" aria-labelledby="t-cedo">
        <h2 id="t-cedo">Por que agir cedo</h2>
        <ul>
          <li>
            A monilíase está na lista de pragas quarentenárias ausentes do Brasil. Há áreas em quarentena no Acre e no
            Amazonas. <a class="fonte" [href]="fontes.mapa">Fonte: Ministério da Agricultura</a>
          </li>
          <li>
            Um fruto infectado pode parecer sadio por semanas antes dos sintomas.
            <a class="fonte" [href]="fontes.mapa">Fonte: Ministério da Agricultura</a>
          </li>
          <li>
            Depois, o fruto se cobre de um pó de esporos, levado pelo vento e, principalmente, por pessoas que transportam
            material contaminado. <a class="fonte" [href]="fontes.mapa">Fonte: Ministério da Agricultura</a>
          </li>
          <li>
            Os esporos se soltam com facilidade e continuam capazes de infectar por muitos meses.
            <a class="fonte" [href]="fontes.adab">Fonte: Adab</a>
          </li>
          <li>
            Diante de uma suspeita, não retire o fruto da árvore e avise logo a Adab: mexer no fruto pode espalhar a doença.
            <a class="fonte" [href]="fontes.cartilha">Fonte: cartilha MAPA/Ceplac</a>
          </li>
        </ul>
      </section>

      <h2>Como a fila é ordenada</h2>
      <p>
        É uma regra de pontos fixa. Ela soma os sinais que o técnico viu, as outras suspeitas recentes por perto e a leitura
        da foto. O sinal visto pesa mais do que a foto. Os pesos são escolhas do projeto, <strong>sem validação em campo</strong>:
        a fila sugere por onde começar e não mede a chance de haver monilíase.
      </p>

      <h2>Limites do modelo</h2>
      <ul>
        <li>Aprendeu com fotos de frutos inteiros, vistos por fora, tiradas na Colômbia. Não foi testado com fotos da Bahia.</li>
        <li>No teste com fotos inteiras da Colômbia, encontrou 97% dos casos de monilíase e acusou por engano 30% dos frutos sadios. Com fotos do Peru, acusou 51% dos sadios.</li>
        <li>Não percebe quando a foto é de fruto aberto ou de outra coisa. Por isso o aplicativo pergunta antes de analisar.</li>
      </ul>

      <h2>Onde há inteligência artificial</h2>
      <ul>
        <li><strong>Leitura da foto:</strong> um modelo treinado para este projeto com fotos de cacau.</li>
        <li>
          <strong>Resposta às dúvidas:</strong> o aplicativo busca trechos em documentos oficiais e o Gemini, do Google,
          escreve a resposta com a fonte. Se o Gemini não responder, aparecem os próprios trechos.
        </li>
      </ul>

      <h2>O que ele não faz</h2>
      <ul>
        <li>Não dá diagnóstico nem laudo, e pode errar.</li>
        <li>Não garante que um fruto está sadio. A monilíase pode passar semanas sem sinal visível.</li>
        <li>Não indica defensivo nem dose.</li>
        <li>Não avisa a Adab sozinho.</li>
      </ul>

      <h2>Fotos de exemplo</h2>
      <p class="fonte">
        Fotos de exemplo e da tela de entrada: CocoaMoniliaDataSet (Alvarado et al., 2025),
        <a href="https://doi.org/10.5281/zenodo.17716661" target="_blank" rel="noopener">doi.org/10.5281/zenodo.17716661</a>,
        licença CC BY 4.0. Imagens recortadas, reduzidas e, em um exemplo, escurecida.
      </p>

      <h2>Dados</h2>
      <p>
        A foto não fica guardada e a localização é arredondada. O que é guardado, por quanto tempo e quem acessa está na
        página <a routerLink="/privacidade">Privacidade</a>.
      </p>
    </article>
  `,
})
export class Sobre {
  protected readonly fontes = FONTES;
}
