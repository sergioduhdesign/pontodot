// Pontodot · estado e início: variáveis de topo, ligações de evento e a partida do app, NA ORDEM ORIGINAL.
// Carregado por último: quando roda, todas as funções dos outros arquivos já existem.
// =====================================================================
// PROTÓTIPO — tudo simulado. Fundo e frases trocam devagar; o S vira a
// tela pro "verso" branco (a estrutura atual do SD, repaginada).
// =====================================================================
const $ = s => document.querySelector(s);
// window.SD_VERSAO mora no index.html (logo antes destes arquivos): é lá que se sobe a versão e é lá que o aviso de "versão nova" confere.
   // botão direito → Sobre o SD mostra a versão que está no ar

// ---------- carinhas (traço fino, acesas na cor do humor) ----------
const COR_CARA = { feliz:'var(--verde)', radiante:'var(--verde)', piscada:'var(--azul)',
  neutra:'currentColor', uau:'var(--laranja)', sono:'currentColor', braba:'var(--rosa)' };
// destaque da tarefa selecionada = a cor da carinha dela
const COR_SEL = { feliz:'var(--verde)', radiante:'var(--verde)', piscada:'var(--azul)',
  uau:'var(--laranja)', braba:'var(--rosa)', neutra:'#53555C', sono:'#43454B' };
const HUMOR = { feliz:'andando bem', radiante:'aprovada / entregue', piscada:'com a IA agora', neutra:'na fila', uau:'esperando aprovação', sono:'pausada', braba:'atrasada / travada' };
// ---------- dados de exemplo ----------
const TAREFAS = [
  { id:'SD-0023', nome:'Kit de marca Juju Bernardes', cara:'piscada',
    proj:'Projeto | Cliente', prazo:'23/10/26',
    desc:'A IA terminou a rodada 1 agora há pouco: 8 arquivos na SAIDA e 2 dúvidas registradas. Pronto pra sua revisão.',
    acoes:[['Ver as peças','azul','abrirArtes(0)'],['Ver tarefa','','abrirTarefa()']] },
  { id:'SD-0019', nome:'Brand do Hermisfério', cara:'radiante',
    proj:'Branding | Hermisfério', prazo:'30/10/26',
    desc:'Revisão interna aprovada ontem. Falta só mandar o lote pro cliente — o link de aprovação já está pronto.',
    acoes:[['Enviar pro cliente','verde','toast(\'Lote enviado — cliente avisado por e-mail e push.\')'],['Ver a tarefa','','abrirTarefa()']] },
  { id:'SD-0017', nome:'Site da Maria Rita Bolos', cara:'braba',
    proj:'Site | Maria Rita', prazo:'20/10/26',
    desc:'O cliente está com o lote parado há 3 dias e o prazo aperta. Sugiro cobrar com delicadeza hoje.',
    acoes:[['Cobrar no zap','rosa','toast(\'Mensagem de cobrança pronta no WhatsApp.\')'],['Esperar um dia','','toast(\'Tá bom. Eu lembro você amanhã.\')']] },
  { id:'SD-0025', nome:'Corrigir textos Pedro Lob…', cara:'piscada', play:true,
    proj:'Conteúdo | Pedro Lobato', prazo:'24/10/26',
    desc:'Com a IA em correção, rodada 2. As 4 mudanças de texto do cliente estão sendo aplicadas agora.',
    acoes:[['Acompanhar','azul','toast(\'Correção r2 · começou 15h42.\')'],['Pausar IA','','toast(\'Chamado PAUSAR enviado.\')']] },
  { id:'SD-0021', nome:'Aprovar identidade Jorge Ar…', cara:'uau',
    proj:'Branding | Jorge Arantes', prazo:'27/10/26',
    desc:'Esperando a bênção do Jorge desde terça. 14 peças no lote, nenhuma resposta ainda.',
    acoes:[['Cobrar no zap','laranja','toast(\'Mensagem pronta no WhatsApp.\')'],['Ver o lote','','toast(\'Abre o lote de aprovação.\')']] },
];
const TAREFAS_MAIS = [
  ['SD-0014','Press Terras de Santa Maria','feliz'],
  ['SD-0012','Troca de logo · 250 artes','piscada'],
  ['SD-0011','E-mail mkt Prima Vera','uau'],
  ['SD-0009','Stories tour da obra','neutra'],
  ['SD-0008','Folheto Live On','sono'],
  ['SD-0006','Reels institucional','radiante'],
];
const QUOTES = [{"t":"Não é o ângulo reto que me atrai, nem a linha reta, dura, inflexível, criada pelo homem. O que me atrai é a curva livre e sensual.","a":"Oscar Niemeyer"},{"t":"A vida é um sopro.","a":"Oscar Niemeyer"},{"t":"O importante não é a forma em si, mas o que ela pode provocar de sonho, de emoção, de poesia.","a":"Oscar Niemeyer"},{"t":"Não creio na criatividade individual. Acho que existe conhecimento e trabalho.","a":"Lina Bo Bardi"},{"t":"O povo tem sempre razão.","a":"Lina Bo Bardi"},{"t":"Arquitetura não é para ser vista, é para ser vivida.","a":"Paulo Mendes da Rocha"},{"t":"Arte pra mim não é produto de mercado. Podem me chamar de romântico. Arte pra mim é missão, vocação e festa.","a":"Ariano Suassuna"},{"t":"O jardim é uma natureza organizada pelo homem.","a":"Roberto Burle Marx"},{"t":"Tudo vale a pena se a alma não é pequena.","a":"Fernando Pessoa"},{"t":"O poeta é um fingidor. Finge tão completamente que chega a fingir que é dor a dor que deveras sente.","a":"Fernando Pessoa"},{"t":"A literatura é a maneira mais agradável de ignorar a vida.","a":"Fernando Pessoa"},{"t":"Eu escrevo como se fosse para salvar a vida de alguém. Provavelmente a minha própria.","a":"Clarice Lispector"},{"t":"Escrever é uma maldição que salva.","a":"Clarice Lispector"},{"t":"O real não está na saída nem na chegada: ele se dispõe para a gente é no meio da travessia.","a":"Guimarães Rosa"},{"t":"A vida é a arte do encontro, embora haja tanto desencontro pela vida.","a":"Vinicius de Moraes"},{"t":"É preciso estar atento e forte, não temos tempo de temer a morte.","a":"Caetano Veloso"},{"t":"Eu vejo o futuro repetir o passado, eu vejo um museu de grandes novidades.","a":"Cazuza"},{"t":"Mundo mundo vasto mundo, se eu me chamasse Raimundo seria uma rima, não seria uma solução.","a":"Carlos Drummond de Andrade"},{"t":"Quero ser a pintora do meu país.","a":"Tarsila do Amaral"},{"t":"A cidade não é o problema, a cidade é a solução.","a":"Jaime Lerner"},{"t":"Se você quer criatividade, tire um zero do orçamento. Se quer sustentabilidade, tire dois zeros.","a":"Jaime Lerner"},{"t":"Uma câmera na mão e uma ideia na cabeça.","a":"Glauber Rocha"},{"t":"Toda unanimidade é burra.","a":"Nelson Rodrigues"},{"t":"Se podes olhar, vê. Se podes ver, repara.","a":"José Saramago"},{"t":"A arquitetura já está lá; nós apenas temos de descobri-la.","a":"Eduardo Souto de Moura"},{"t":"La originalidad consiste en volver al origen.","a":"Antoni Gaudí"},{"t":"La línea recta pertenece a los hombres, la curva a Dios.","a":"Antoni Gaudí"},{"t":"Todo niño es un artista. El problema es cómo seguir siendo artista una vez que crecemos.","a":"Pablo Picasso"},{"t":"La inspiración existe, pero tiene que encontrarte trabajando.","a":"Pablo Picasso"},{"t":"No temas a la perfección, nunca la alcanzarás.","a":"Salvador Dalí"},{"t":"Pinto flores para que no mueran.","a":"Frida Kahlo"},{"t":"Yo pinto mi propia realidad.","a":"Frida Kahlo"},{"t":"El teatro es la poesía que se levanta del libro y se hace humana.","a":"Federico García Lorca"},{"t":"La poesía es siempre un acto de paz.","a":"Pablo Neruda"},{"t":"La vida no es la que uno vivió, sino la que uno recuerda y cómo la recuerda para contarla.","a":"Gabriel García Márquez"},{"t":"Yo, que me figuraba el Paraíso bajo la especie de una biblioteca.","a":"Jorge Luis Borges"},{"t":"Yo trabajo como un jardinero.","a":"Joan Miró"},{"t":"El arte será revolucionario o no será.","a":"Diego Rivera"},{"t":"Escribir novelas es un acto de rebeldía.","a":"Mario Vargas Llosa"},{"t":"Preguntar es el gerundio de pensar.","a":"Eduardo Chillida"},{"t":"La pittura è cosa mentale.","a":"Leonardo da Vinci"},{"t":"Chi poco pensa, molto erra.","a":"Leonardo da Vinci"},{"t":"Ho visto l'angelo nella pietra e ho scolpito finché non l'ho liberato.","a":"Michelangelo Buonarroti"},{"t":"Il sogno dell'artista è comunque quello di arrivare al Museo, mentre il sogno del designer è quello di arrivare ai mercati rionali.","a":"Bruno Munari"},{"t":"Quando tutto è arte niente è arte.","a":"Bruno Munari"},{"t":"Il design per me è un modo di discutere la vita, la società, la politica, l'alimentazione e perfino il design.","a":"Ettore Sottsass"},{"t":"Tutta l'arte è autobiografica; la perla è l'autobiografia dell'ostrica.","a":"Federico Fellini"},{"t":"Fare architettura significa costruire edifici per la gente.","a":"Renzo Piano"},{"t":"I cretini non sono mai eleganti.","a":"Giorgio Armani"},{"t":"Un classico è un libro che non ha mai finito di dire quel che ha da dire.","a":"Italo Calvino"},{"t":"Un'opera d'arte deve raccontare qualcosa che non appare nella sua forma visibile.","a":"Giorgio de Chirico"},{"t":"Torniamo all'antico e sarà un progresso.","a":"Giuseppe Verdi"},{"t":"Facciamo le liste perché non vogliamo morire.","a":"Umberto Eco"},{"t":"Il buon senso c'era, ma se ne stava nascosto per paura del senso comune.","a":"Alessandro Manzoni"},{"t":"Tutti gli usi della parola a tutti.","a":"Gianni Rodari"},{"t":"Une maison est une machine à habiter.","a":"Le Corbusier"},{"t":"L'espace et la lumière et l'ordre. Voilà ce dont les hommes ont besoin autant que du pain ou d'un lieu où dormir.","a":"Le Corbusier"},{"t":"La mode se démode, le style jamais.","a":"Coco Chanel"},{"t":"Le luxe, c'est ce qui ne s'use pas.","a":"Coco Chanel"},{"t":"Je ne fais pas la mode. Je suis la mode.","a":"Coco Chanel"},{"t":"Créer, c'est exprimer ce qu'on a en soi.","a":"Henri Matisse"},{"t":"La perfection est atteinte, non pas lorsqu'il n'y a plus rien à ajouter, mais lorsqu'il n'y a plus rien à retirer.","a":"Antoine de Saint-Exupéry"},{"t":"Tout dans la nature se modèle selon la sphère, le cône et le cylindre.","a":"Paul Cézanne"},{"t":"Le style est une façon très simple de dire des choses compliquées.","a":"Jean Cocteau"},{"t":"Le devoir de la comédie étant de corriger les hommes en les divertissant.","a":"Molière"},{"t":"Le mieux est l'ennemi du bien.","a":"Voltaire"},{"t":"Le beau est toujours bizarre.","a":"Charles Baudelaire"},{"t":"L'art n'est pas ce que vous voyez, mais ce que vous faites voir aux autres.","a":"Edgar Degas"},{"t":"Le seul véritable voyage... ce ne serait pas d'aller vers de nouveaux paysages, mais d'avoir d'autres yeux.","a":"Marcel Proust"},{"t":"Le bleu n'a pas de dimensions, il est hors dimension.","a":"Yves Klein"},{"t":"Good design is as little design as possible.","a":"Dieter Rams"},{"t":"Less, but better.","a":"Dieter Rams"},{"t":"Design is not just what it looks like and feels like. Design is how it works.","a":"Steve Jobs"},{"t":"The details are not the details. They make the design.","a":"Charles Eames"},{"t":"Design depends largely on constraints.","a":"Charles Eames"},{"t":"Design is so simple, that's why it is so complicated.","a":"Paul Rand"},{"t":"Don't try to be original, just try to be good.","a":"Paul Rand"},{"t":"If you can design one thing, you can design everything.","a":"Massimo Vignelli"},{"t":"Design is one. Whether it's a graphic design, or architecture, or industrial design, it's one.","a":"Massimo Vignelli"},{"t":"There are three responses to a piece of design – yes, no, and WOW! Wow is the one to aim for.","a":"Milton Glaser"},{"t":"Good design is good citizenship.","a":"Milton Glaser"},{"t":"Form follows function — that has been misunderstood. Form and function should be one, joined in a spiritual union.","a":"Frank Lloyd Wright"},{"t":"Form ever follows function.","a":"Louis Sullivan"},{"t":"When I'm working on a problem, I never think about beauty. I think only how to solve the problem. But when I have finished, if the solution is not beautiful, I know it is wrong.","a":"Buckminster Fuller"},{"t":"If it doesn't sell, it isn't creative.","a":"David Ogilvy"},{"t":"Design is thinking made visual.","a":"Saul Bass"},{"t":"Drama is life with the dull bits cut out.","a":"Alfred Hitchcock"},{"t":"Art is what you can get away with.","a":"Andy Warhol"},{"t":"I found I could say things with color and shapes that I couldn't say any other way.","a":"Georgia O'Keeffe"},{"t":"There are 360 degrees, so why stick to one?","a":"Zaha Hadid"},{"t":"Architecture should speak of its time and place, but yearn for timelessness.","a":"Frank Gehry"},{"t":"Architecture is the very mirror of life.","a":"I. M. Pei"},{"t":"Less is more.","a":"Ludwig Mies van der Rohe"},{"t":"God is in the details.","a":"Ludwig Mies van der Rohe"},{"t":"Great dancers are not great because of their technique, they are great because of their passion.","a":"Martha Graham"},{"t":"Inspiration is for amateurs – the rest of us just show up and get to work.","a":"Chuck Close"},{"t":"Art is the only way to run away without leaving home.","a":"Twyla Tharp"},{"t":"You can't use up creativity. The more you use, the more you have.","a":"Maya Angelou"},{"t":"Have nothing in your house that you do not know to be useful, or believe to be beautiful.","a":"William Morris"},{"t":"Ideas are like fish. If you want to catch little fish, you can stay in the shallow water. But if you want to catch the big fish, you've got to go deeper.","a":"David Lynch"}];
const FRASES = QUOTES.map(q=>`${q.t} <span class="autor">${q.a}</span>`);
const FRASES_LG = QUOTES.map(q=>q.t.length>110);
const IAS = [
  { n:'Dot · GPT', on:true,
    d:'2 tarefas agora · último TERMINEI há 1 h · 78% aprovado de primeira' },
  { n:'Claude · o maestro da pontodot', on:true,
    d:'3 chamados hoje · 8 peças revisadas · 2 briefings escritos' },
];
const CONVERSAS = [
  { quem:'Luana', ini:'LU', tarefa:'SD-0019', tnome:'Brand do Hermisfério', ultima:'Subi as 3 opções de capa na pasta. Qual segue?', h:'17h41' },
  { quem:'Joice', ini:'JO', tarefa:'SD-0023', tnome:'Kit de marca Juju Bernardes', ultima:'Cliente pediu um vídeo extra com o Marcus.', h:'15h02' },
  { quem:'Cliente Fodão', ini:'CF', tarefa:'SD-0023', tnome:'Trocar os logos do material impresso', ultima:'Aprovadíssimo. Só aumenta o logo no story 2.', h:'ontem' },
];
const THREADS = { sd: [] };
// a conversa com a SD sobrevive ao F5 (e a IA não "esquece" o que combinaram)
let chatMexidoEm = 0;
   // quando a conversa foi tocada pela última vez (pra saber se está fria)
// uma mensagem guardada nunca volta girando: o que estava "em andamento" vira interrompido
const semGiro = t => String(t||'').replace(/<span class="spin"><\/span>/g, '<span style="opacity:.6">⋯ interrompido</span>');
try { const s = JSON.parse(localStorage.getItem('sd_chat')||'null');
  if (Array.isArray(s) && s.length) THREADS.sd = s;                       // formato antigo
  else if (s && Array.isArray(s.msgs)){ THREADS.sd = s.msgs.map(m=>Object.assign({}, m, { t: semGiro(m.t) })); chatMexidoEm = s.em || 0; } } catch(e){}
let atual = 'sd';
let vTarefas = 'fechada';
   // fechada | aberta | tudo
let selecionada = -1;
let painel = null;
          // 'ia' | null
let chat = false;
let playFlash = null;
   // {id, tipo:'play'|'pause', n}
let playTick = 0;
let frase = Math.floor(Math.random()*QUOTES.length), fundoN = Math.floor(Math.random()*30)+1, lado = false;
// ---------- montagem ----------
let _prev = {};
let fundoForcado = false;
 // clique em área vazia traz o fundo de volta
document.addEventListener('pointerdown', e=>{
  if (mostrarSug && !e.target.closest('.fala,.sugs,.mais-top,.chat-topo')){ mostrarSug=false; if(chat) render(); }
  if (ehDesk() && selecionada>=0 && !e.target.closest('.det-pop,.t-linha,.gad-ico,.gad-aba,.aba-acoes')){ selecionada=-1; render(); }
});
document.addEventListener('click', e=>{
  const emNada = !e.target.closest('.caixa,.gad,.gad-aba,.rodape,.meio,.chat-topo,.chat-palco,.sugs,.barra-chat,.menu-ctx,.det-pop,.historico,.hist-handle,.hist-veu,.cfg-area,.picker-pop,.picker-veu,.tarefa-cheia,.arte-view,.verso,button,input,a');
  if (chat && emNada){ if (Date.now() - (window._chatAbriuEm||0) < 700) return; modoChat(false); return; }   // o clique do mesmo toque que abriu o chat cai no vazio (a tela se moveu): não fecha   // clicou no nada → chat recolhe
  if (!emNada) return;
  const f = document.querySelector('.fundo');
  if (f && f.classList.contains('fumado')) { fundoForcado = true; f.classList.remove('fumado'); }
});
// QUEM É QUEM NAS TAREFAS. tasks.resp guarda a CHAVE da equipe (SERGIO, JOY,
// LUANA, JUAN, DESIGN, CLIENTE…) — a mesma profiles.team_key do verso. O nome
// da pessoa só entra quando ela não tem chave. Sem acento, sem caixa.
const semAcento = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
// As semanas chegam da pasta "narrativas pontodot" (pd-narrativas.php).
// Sem semana nenhuma ainda, vale a legenda que veio no cânone.
let SEMANAS = null;
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const diaDoMes = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]} de ${MESES[+m[2]-1]}` : ''; };
let curtidas = {};
 try { curtidas = JSON.parse(localStorage.getItem('pd_curtidas') || '{}') || {}; } catch(e){}
const chaveCurtida = alvo => `${jeito.personagem}:${semanaChave()}:${alvo}`;
const curtido = alvo => !!curtidas[chaveCurtida(alvo)];
// Comentário na própria foto: abre ali mesmo, embaixo da imagem, e fica guardado (por aparelho, como o curtir).
let vidaComent = {};
 try { vidaComent = JSON.parse(localStorage.getItem('pd_coment_vida') || '{}') || {}; } catch(e){}
const vidaAberto = {}, vidaRascunho = {};
const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// ---------- conversas salvas: como no Claude — nome automático, renomeável,
// por usuário, com opção pública/particular (tabela chat_threads) ----------
let threadId = null, threadTitulo = '', threadsSalvas = [];
// várias conversas abertas ao mesmo tempo: cada "slot" guarda o seu próprio array de mensagens,
// então uma resposta que chega depois cai na conversa certa, mesmo que você já tenha trocado de aba
let SLOTS = [], slotAtual = null;
let SUGESTOES = [
  ['➕','Criar uma tarefa nova','campo','Job novo da [cliente]: [o que é], prazo [dia]. Já manda pra IA.'],
  ['●','O que está atrasado?','envia','O que está atrasado?'],
  ['●','O que as IAs estão fazendo agora?','envia','O que as IAs estão fazendo agora?'],
  ['●','Resumo de hoje, cliente por cliente','envia','Me dá um resumo de hoje, cliente por cliente.'],
];
// avatar de verdade nas bolhas do chat ('S' só pra SD)
// A CARINHA DA SD. Mora em /avatares no servidor: jogou a imagem lá,
// ela aparece aqui. Segure o avatar pra trocar.
let avatarIA = '';
 try { avatarIA = localStorage.getItem('sd_avatar_ia') || ''; } catch(e){}
// ON e OFF. Quem está fora NÃO some: fica mais apagado, e continua
// legível. Informação escondida é informação perdida.
const PRESENCA = { online:'no ar', ocupado:'ocupado', reuniao:'em reunião', ausente:'ausente', offline:'' };
// fio do contorno se desenhando quando uma caixa nasce ou muda de tamanho
let fioInicial = true;
let _tJan = '';
// PILHA: abrir algo por cima de outra janela guarda a de baixo; fechar (✕) devolve a anterior, não o início.
let _pilha = [], _janSai = null;
const _fechaPorToque = () => { if (window._toqueNada) return true; const ev = window.event; return !!(ev && ev.type === 'click' && ev.target && ev.target.closest && (ev.target.id === 'janela' || ev.target.closest('#janela [aria-label="Fechar"],#janela .fechar,#janela .gad-x'))); };
// tocar no "nada" (fundo da caixa, fora de botão/texto) volta: janela → tela anterior; caixa da home → fecha. Caixa com campo de digitar não reage (não perde o que escreveu).
document.addEventListener('click', e => {
  const t = e.target; if (!t || !t.classList) return;
  if (Date.now() - (window._gadTs || 0) < 700) return;      // o mesmo toque que acabou de abrir a caixa não pode fechá-la
  if (window.getSelection && String(window.getSelection()).length) return;
  const j = document.getElementById('janela');
  if (j && !j.classList.contains('oculto') && !j.classList.contains('saindo') && j.contains(t) && (t === j || t.classList.contains('j-caixa') || t.classList.contains('caixa'))){
    if (j.querySelector('input:not([type=hidden]),textarea,select,iframe')) return;
    window._toqueNada = true; try { fecharJanela(); } finally { window._toqueNada = false; } return; }
  if (!ehDesk()){
    const g = t.closest && t.closest('.gad:not(.fechado)'); if (!g) return;
    if (t === g || t.classList.contains('gad-corpo') || (t.classList.contains('caixa') && g.contains(t))){
      if (g.querySelector('input:not([type=hidden]),textarea,select,iframe')) return;
      const id = (g.dataset.fk || '').replace('gad-', ''); if (id) alternarAbertura(id); }
  }
});
// O filtro das tarefas LEMBRA. Escolheu "só as minhas"? Fica assim até você
// mudar ou limpar — fechar a janela não apaga a sua escolha.
const fTvazio = () => ({resp:'',cli:'',st:'',q:'',atras:false,ia:false});
let fT = fTvazio();
try { const g = JSON.parse(localStorage.getItem('sd_filtro_tarefas')||'null');
  if (g && typeof g === 'object') fT = Object.assign(fTvazio(), g); } catch(e){}
let _voltarLista = false, _jScroll = 0;
let mostrarSug = false;
window.addEventListener('resize', ()=>layoutChatDesk(chat, true));
let _gadsAntesChat = null;
// Esperar sem saber se quebrou é pior que esperar. A bolha conta os segundos
// e diz onde ela provavelmente está — reunião é consulta pesada, vai ao Drive.
let _esperaT = null;
// Ditado: transcreve no campo; a pessoa revisa e manda. (Chrome/Safari/Edge)
let _reco = null;
// ---------- fundo + frases, bem devagar ----------
// fotos reais, direto da pasta do servidor (30 fotos rotativas)
const BASE = location.origin + '/intros2026/';
// ---------- fundo escolhido (álbum): memória do aparelho, aplicada já na abertura ----------
let FUNDOS = { albuns:null }, fundoCfg = { album:'', modo:'roda', idx:0 }, fundoAlbIdx = Math.floor(Math.random()*1000), _fundoAtual = '';
try { fundoCfg = Object.assign(fundoCfg, JSON.parse(localStorage.getItem('sd_fundo')||'{}')); } catch(e){}
let _fundoEscolhido = false;
 try { _fundoEscolhido = !!JSON.parse(localStorage.getItem('sd_fundo')||'{}').escolhido; } catch(e){}
if (fundoCfg.modo !== 'fixo') fundoCfg.modo = 'roda';
let ladoBg = false, tentativasFundo = 0;
window._capasCatum = [];
document.addEventListener('scroll', e=>{ if (e.target && e.target.id==='rolo') atualizarBarra(); }, true);
window.addEventListener('resize', atualizarBarra);
(function(){
  const bc = $('#barraChat'); if (!bc) return;
  bc.addEventListener('pointerdown', e=>{
    e.preventDefault(); bc.classList.add('pegando'); bc.setPointerCapture(e.pointerId);
    const r = $('#rolo'); if (!r) return;
    const y0 = e.clientY, s0 = r.scrollTop;
    const cp = r.getBoundingClientRect();
    const razao = r.scrollHeight / (cp.height - 8);
    const mv = ev=>{ r.scrollTop = s0 + (ev.clientY - y0) * razao; };
    const up = ()=>{ bc.classList.remove('pegando'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });
})();
// ---------- botão direito: menu da área de trabalho ----------
let fundoDesligado = false, fraseDesligada = false;
try { fundoDesligado = localStorage.getItem('sd_fundo_off')==='1'; fraseDesligada = localStorage.getItem('sd_frase_off')==='1'; } catch(e){}
aplicarFundoFlag();
// versão nova no ar = o app se atualiza sozinho (uma vez por versão), sem depender de limpar cache
(function(){
  const checa = async () => { try {
    const r = await fetch('index.html?_=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const m = (await r.text()).match(/window\.SD_VERSAO\s*=\s*'([^']+)'/); if (!m || m[1] === window.SD_VERSAO) return;
    const k = 'sd_auto_upd'; if (sessionStorage.getItem(k) === m[1]) return; sessionStorage.setItem(k, m[1]); location.reload();
  } catch(e){} };
  setTimeout(checa, 4000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checa(); });
})();
// ELÁSTICO UNIVERSAL (celular): qualquer caixa/folha que rola cede ao dedo nas pontas e volta com mola — sem pulo seco.
// Folha do menu: puxar pra baixo no topo acompanha o dedo e fecha se for o caso.
(function(){
  const SEL = '.menu-ctx,#janela .j-caixa,.gad:not(.fechado) .gad-corpo,.historico,.det-pop,.tc-caixa,.mc-corpo,.picker-pop,#pdSheet';
  const MOLA = 'transform .55s cubic-bezier(.34,1.5,.5,1),opacity .3s ease';
  let raiz=null, rolo=null, x0=0, y0=0, ult=0, raw=0, el=false, dir=0, eixo=0, t0=0;
  const rolavel = n => { for (; n && n!==document.body; n=n.parentElement){ const o=getComputedStyle(n).overflowY; if ((o==='auto'||o==='scroll') && n.scrollHeight>n.clientHeight+1) return n; if (n.matches && n.matches(SEL)) break; } return null; };
  document.addEventListener('touchstart', e=>{
    raiz=null; if (e.touches.length!==1 || ehDesk()) return;
    const r=e.target.closest(SEL); if (!r || e.target.closest('input,textarea,[contenteditable],canvas')) return;
    raiz=r; rolo=rolavel(e.target) || r; x0=e.touches[0].clientX; y0=ult=e.touches[0].clientY; raw=0; el=false; eixo=0; t0=performance.now();
  },{passive:true});
  document.addEventListener('touchmove', e=>{
    if (!raiz) return; const t=e.touches[0];
    if (!eixo){ const ax=Math.abs(t.clientX-x0), ay=Math.abs(t.clientY-y0); if (ax<6 && ay<6) return; eixo = ay>=ax ? 1 : 2; }
    if (eixo===2){ raiz=null; return; }
    const dy=t.clientY-ult; ult=t.clientY;
    const topo = rolo.scrollTop<=0, fundo = rolo.scrollTop+rolo.clientHeight>=rolo.scrollHeight-1;
    if (!el){ if ((dy>0&&topo)||(dy<0&&fundo)){ el=true; dir=dy>0?1:-1; raw=0; raiz.style.transition='none'; if(dir<0) raiz.style.boxShadow='0 160px 0 0 '+getComputedStyle(raiz).backgroundColor; } else return; }
    raw += dy;
    if (raw*dir<=0){ el=false; raw=0; raiz.style.transform=''; return; }       // voltou: o scroll normal assume
    const livre = raiz.matches('.menu-ctx.folha') && dir>0;                  // folha acompanha o dedo 1:1 pra fechar
    const v = livre ? raw : dir*(raw*dir*.4/(1+raw*dir/260));
    raiz.style.transform='translateY('+v+'px)';
    if (e.cancelable) e.preventDefault();
  },{passive:false});
  const fim=()=>{ const r=raiz; raiz=null; if (!r) return;
    const dt=Math.max(1,performance.now()-t0);
    if (el && r.matches('.menu-ctx.folha') && dir>0 && (raw>40 || (raw>14 && raw/dt>.25))){
      r.style.transition='transform .24s cubic-bezier(.22,.8,.24,1)'; r.style.transform='translateY(120%)';
      setTimeout(()=>{ fecharMenuCtx(); setTimeout(()=>{ r.style.transition=''; r.style.transform=''; },450); },240); el=false; return; }
    if (!el) return;
    r.style.transition = MOLA; r.style.transform='';
    setTimeout(()=>{ r.style.transition=''; r.style.boxShadow=''; },600); el=false; };
  document.addEventListener('touchend', fim); document.addEventListener('touchcancel', fim);
})();
document.addEventListener('contextmenu', e=>{
  if (!ehDesk()) return;
  if (e.target.closest('input,textarea,a,.menu-ctx,.conversa')) return;
  e.preventDefault(); abrirMenuCtx(e.clientX, e.clientY);
});
// No celular não existe botão direito — e metade do app morava lá dentro.
// Segurar o fundo (meio segundo) abre o mesmo menu, como folha de baixo.
let _segFundo = null;
document.addEventListener('pointerdown', e=>{
  if (ehDesk()) return;
  if (e.target.closest('input,textarea,a,button,[role="button"],.menu-ctx,.conversa,.caixa,.gad,.gad-aba,.rodape,.board-rolo,.av-sd')) return;
  clearTimeout(_segFundo);
  _segFundo = setTimeout(()=>{ _segFundo=null; if (navigator.vibrate) navigator.vibrate(12); abrirMenuCtx(0,0); }, 520);
}, true);
['pointerup','pointercancel','pointermove','scroll'].forEach(ev=>
  document.addEventListener(ev, ()=>{ clearTimeout(_segFundo); _segFundo=null; }, true));
document.addEventListener('pointerdown', e=>{ if (!e.target.closest('.menu-ctx')) fecharMenuCtx(); });
document.addEventListener('keydown', e=>{ if (e.key==='Escape'){ fecharMenuCtx(); fecharConvVerso(); } });
trocarFundo();
setInterval(()=>{ if(!telaOcupada()) trocarFundo(); }, 58000);
setInterval(()=>{ if(!telaOcupada()) trocarFrase(); }, 17000);
const GADGETS_CLIENTE = ['fila', 'aprovacoes', 'tarefas', 'minhaia', 'equipe'];
const IAS_ATENDIMENTO = ['gigi', 'raku', 'tumi'];
let _planoTimer = null;
const vIco = p => `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const MODULOS1 = [
  ['Tarefas', '11 abertas · 3 com a IA', '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 12l2.4 2.4 4.6-5"/>'],
  ['Aprovações', '2 lotes no ar · 1 esperando bênção', '<path d="M7 11.5l3.2 3.2L17.5 7"/><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/>'],
  ['Ponte do Drive · IA', 'chamados, pastas e TERMINEI', '<path d="M8.5 4h7l5 8.5-3.5 6h-10L3.5 12.5z"/><circle cx="12" cy="12.5" r="2.4"/>'],
  ['Cronograma', 'semana com 9 entregas', '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>'],
  ['Social & publicação', '4 posts agendados', '<path d="M20 4L10.5 13.5M20 4l-6 16-3.5-6.5L4 10z"/>'],
  ['Design & biblioteca', 'peças, masters e kits', '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/>'],
];
const MODULOS2 = [
  ['Clientes', '9 ativos', '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.5-3.4 2.7-5.2 5.5-5.2s5 1.8 5.5 5.2"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 13.6c2.6.2 4.4 1.8 4.9 4.9"/>'],
  ['Equipe', 'Joy · Luana · Juan', '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c.6-4 3.4-6.2 7-6.2s6.4 2.2 7 6.2"/>'],
  ['IAs conectadas', 'Dot ON · Claude maestro', '<rect x="5" y="7" width="14" height="11" rx="2.5"/><path d="M12 4v3M9 12h.01M15 12h.01M9.5 15h5"/>'],
  ['Termômetro da agência', 'tempo, aprovação e mídia', '<path d="M4.5 19.5v-6M10 19.5V9M15.5 19.5v-9.5M21 19.5V5"/>'],
  ['Configurações', 'motor de IA, push, contas', '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3 18 18M18 6l-1.7 1.7M7.7 16.3 6 18"/>'],
];
(function(){
  const no = (x,y,w,h,nome,sub,peq) => `
    <g style="cursor:pointer" onclick="vAbrir('${nome.replace(/'/g,'’')}')">
      <rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="8" style="fill:var(--vcard);stroke:var(--vtx)" stroke-width="${peq?1:1.2}"/>
      <text x="${x}" y="${y+(sub?-1:4)}" text-anchor="middle" font-size="${peq?10.5:12.5}" font-weight="${peq?400:600}" style="fill:var(--vtx)">${nome}</text>
      ${sub?`<text x="${x}" y="${y+12}" text-anchor="middle" font-size="9" style="fill:var(--vtx)" fill-opacity=".55">${sub}</text>`:''}
    </g>`;
  const SPINE = [
    [40,'Pedido · chat ou voz','vira tarefa na hora'],
    [116,'Tarefa','11 abertas hoje'],
    [192,'IA produz · Drive','chamados por e-mail'],
    [268,'Revisão · bênção','nada passa sem humano'],
    [344,'Cliente aprova','link + push + e-mail'],
    [420,'Publicação','agenda e posta'],
    [496,'Desempenho','mede por peça'],
  ];
  const SAT = [
    [62,116,'Clientes'],[62,192,'IAs de Catum'],[62,268,'Aprovações'],
    [338,116,'Equipe'],[338,420,'Social'],[338,496,'Termômetro da agência'],
  ];
  const el = document.getElementById('vMapaNos');
  if (el) el.innerHTML =
    SPINE.map(n=>no(200,n[0],160,38,n[1],n[2],false)).join('') +
    SAT.map(n=>no(n[0],n[1],96,30,n[2],null,true)).join('');
})();
const ROTULO_FUNCAO = { JOY:'Atendimento / Fluxo', LUANA:'Design / Produção', JUAN:'Web / Campanha', SERGIO:'Brand / Conceito / Design', OUTROS:'Outros', CLIENTE:'Cliente', admin:'Administrador', team:'Equipe', client:'Cliente' };
const ROTULO_PRESENCA = { online:'Online', ocupado:'Ocupado', ausente:'Ausente', reuniao:'Em reunião', offline:'Offline' };
const REC_ROT = { nenhuma:'uma vez', diaria:'todo dia', dias_uteis:'dias úteis', semanal:'toda semana', mensal:'todo mês' };
$('#vGrade1').innerHTML = MODULOS1.map(vMod).join('');
$('#vGrade2').innerHTML = MODULOS2.map(vMod).join('');
// ---------- visualizador de artes (simulação de aprovação) ----------
const PECAS = [
  { n:'01 · Feed', t:'Lançamento Prima Vera', img:5,  st:null },
  { n:'02 · Stories', t:'Tour do decorado', img:12, st:null },
  { n:'03 · Carrossel', t:'A vida perto da água', img:18, st:'ok' },
  { n:'04 · Feed', t:'Chamada de obras', img:22, st:null },
];
let pecaIdx = 0;
// ---------- DESK: gadgets ----------
const ehDesk = () => matchMedia('(min-width:1000px)').matches;
// =====================================================================
// NOVIDADES — a bolinha vermelha das caixas fechadas (FOMO bom).
// Cada caixa diz o que há de novo; o que você clica deixa de ser novo.
// O "visto" fica guardado neste aparelho.
// =====================================================================

// =====================================================================
// ZAP — o WhatsApp da plataforma, na frente. Mesma conversa do chat da
// casa (balões, rodapé, voltar), só que a pessoa do outro lado está no
// WhatsApp. Só admin. Lê/escreve em pd_avisos_log; envia por pd-zap-agora.
// =====================================================================
const ZAP = { rows: [], av: {}, avOk: false, em: 0, ultimo: 0, conv: {}, urls: {}, arq: false, novo: true, confirma: null, verEquipe: false };
const zapDig = x => { let d = String(x||'').replace(/\D/g,''); if (d.length===10||d.length===11) d='55'+d; if (d.length===12 && d.startsWith('55') && '6789'.includes(d[4])) d = d.slice(0,4)+'9'+d.slice(4); return d; };
let VISTOS = {};
 try { VISTOS = JSON.parse(localStorage.getItem('sd_vistos') || '{}') || {}; } catch(e){}
const _salvarVistos = () => { try { localStorage.setItem('sd_vistos', JSON.stringify(VISTOS)); } catch(e){} };
const eNovo = (g, k) => !(VISTOS[g] && VISTOS[g][k]);
const NOVIDADES = {
  // tudo que está com o cliente ou voltou com alteração
  aprovacoes: () => !window.REAL ? [] : tasksReais.filter(t => t.status === 'DELEGADA' || t.status === 'ALTERAÇÃO').map(t => ({ k: t.id + ':' + t.status })),
  // post que caiu ou passou da hora sem sair (Social e Publicação)
  social: () => !window.REAL || !PUB.dados ? [] : [...PUB.dados.todos.filter(a=>a.status==='erro'), ...PUB.dados.atrasados].map(a => ({ k: String(a.id) })),
  publicacao: () => !window.REAL || !PUB.dados ? [] : PUB.dados.todos.filter(a=>a.status==='erro').map(a => ({ k: String(a.id) })),
  // mensagem de WhatsApp que chegou e ninguém abriu
  zap: () => !window.REAL || !zapLiberado() ? [] : ZAP.rows.filter(r => r.direcao === 'entrada' && !(ZAP.conv[zapDig(r.para)] || {}).arquivada).slice(0, 60).map(r => ({ k: String(r.id) })),
  // lead novo que ninguém atendeu
  anuncios: () => !window.REAL || !ADS.leads ? [] : ADS.leads.filter(l=>l.status==='novo').map(l => ({ k: String(l.id) })),
  // prova que já passou pelo professor e espera a sua decisão
  escola: () => !window.REAL || !ehAdmin() || !ESC.dados ? [] : (ESC.dados.aulas || []).filter(a => a.status === 'validacao_humana').map(a => ({ k: String(a.id) })),
  // material que a oficina terminou (ou que deu erro) e ninguém abriu ainda
  oficina: () => !window.REAL || !OFI.d ? [] : OFI.d.trabalhos.filter(t => ['pronto', 'erro'].includes(t.status) && !t.oculto).map(t => ({ k: t.id + ':' + t.status })),
  // rodada de derivações que a IA terminou e ninguém olhou (lote em revisão)
  estudio: () => !window.REAL || !OFI.pautas ? [] : OFI.pautas.filter(p => p.status === 'revisao' || p.status === 'erro').map(p => ({ k: p.id + ':' + p.status + ':' + (p.rodada || 0) })),
  // comentários de outras pessoas
  tarefas: () => !window.REAL ? [] : comentsReais.filter(c => c.quem !== perfil.name && (!ehCliente() || tasksReais.some(t => t.id === c.tarefa))).slice(0, 12).map(c => ({ k: c.tarefa + ':' + c.quando })),
};
const temNovo = (g, tid) => { try { return (NOVIDADES[g] ? NOVIDADES[g]() : []).some(x => x.k.startsWith(tid + ':') && eNovo(g, x.k)); } catch(e){ return false; } };
// ---- Aprovações: TUDO que está com o cliente, com a mesma busca e memória ----
const APROV_ABAS = { cliente:['Com o cliente','DELEGADA'], alteracao:['Pediu alteração','ALTERAÇÃO'], aprovadas:['Aprovadas · falta finalizar','ATENÇÃO'] };
let aprovAba = 'cliente', aprovQ = '';
try { const g = JSON.parse(localStorage.getItem('sd_filtro_aprov') || 'null'); if (g){ if (APROV_ABAS[g.aba]) aprovAba = g.aba; aprovQ = g.q || ''; } } catch(e){}
const guardarAprov = () => { try { localStorage.setItem('sd_filtro_aprov', JSON.stringify({ aba: aprovAba, q: aprovQ })); } catch(e){} };
const listaAprovTotal = aba => tasksReais.filter(t => t.status === APROV_ABAS[aba][1]).length;
// Um quadradinho que quebra mostra o erro DELE e o resto da tela continua
// de pé. Já perdi uma entrega inteira porque uma função sumiu e levou o
// render junto — não acontece de novo.
const nomeGad = id => { const n = GADGETS[id] && GADGETS[id].nome;
  try { return typeof n === 'function' ? n() : (n || ''); } catch(e){ return ''; } };
// =====================================================================
// PUBLICAÇÃO — o quadradinho que diz a verdade da fila: o que sai hoje,
// o que está agendado, o que falhou (e por quê) e o que está aprovado
// mas ainda fora da fila. E os relatórios diários de campanha, abertos.
// =====================================================================
let PUB = { em:0, dados:null, erro:'' };
let SOC = { aba:'fila', periodo:'last_7d', contas:null, dados:{}, erro:'', carregando:false, em:0 };
// ---- toda cifra da Publicação leva à lista dela ----
const PLAT = a => (a.platform==='instagram'?'Instagram':'Facebook') + (a.placement && a.placement!=='feed' ? ' · ' + a.placement : '');
const quandoPost = ms => { const d = new Date(ms); const h = d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  const hoje = new Date(); const amanha = new Date(Date.now()+864e5);
  const dia = d.toDateString()===hoje.toDateString() ? 'Hoje' : d.toDateString()===amanha.toDateString() ? 'Amanhã' : d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'});
  return dia + ' ' + h; };
// =====================================================================
// ANÚNCIOS — o que a Meta diz das campanhas e os leads que chegaram.
// Só LÊ: nada aqui cria, liga ou gasta. Os números vêm do meta-ads.php
// (que guarda 10 min pra não queimar o limite da Meta); os leads vêm do
// banco, que a própria Meta alimenta na hora pelo meta-webhook.php.
// =====================================================================
let ADS = { periodo:'last_7d', dados:null, erro:'', carregando:false, em:0, leads:null, aba:'leads', avs:null };
const ADS_PERIODOS = [['last_7d','7 dias'],['last_30d','30 dias'],['this_month','Este mês']];
const brl = (v, moeda) => { try { return Number(v || 0).toLocaleString('pt-BR', { style:'currency', currency: moeda || 'BRL', maximumFractionDigits: 2 }); } catch(e){ return 'R$ ' + Number(v||0).toFixed(2); } };
const socFala = dados => adsFala(dados, '/social-desempenho.php');
const ICO_MEGA = '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M22.5 11.4 22.3 11.3 21.4 11.3 21.2 11.4 19.9 11.5 19.6 11.7 19.6 12.1 19.9 12.3 20.1 12.3 20.2 12.2 21.1 12.2 21.2 12.1 22.0 12.1 22.1 12.0 22.3 12.0 22.5 11.8zM20.8 9.0 20.5 8.7 20.1 8.7 19.5 9.1 19.3 9.1 19.0 9.4 19.0 9.7 19.1 9.9 19.5 9.9 19.6 9.8 19.9 9.8 20.4 9.5 20.8 9.1zM20.3 5.9 20.0 5.6 19.8 5.6 19.4 6.0 19.3 6.0 19.0 6.2 18.5 6.5 18.2 6.9 18.0 6.9 17.6 7.3 17.7 7.6 18.1 7.8 18.5 7.5 18.9 7.2 19.0 7.2 19.3 6.9 19.8 6.7 20.3 6.2zM17.4 4.3 17.0 4.3 16.0 5.3 16.0 5.5 16.3 5.8 16.6 5.8 17.6 4.8 17.6 4.4zM10.5 3.2 10.3 3.3 10.0 3.3 9.6 3.9 9.6 4.4 9.5 4.6 9.5 4.9 9.4 5.0 9.4 5.3 9.3 5.4 9.3 5.7 9.1 5.8 9.1 6.0 9.0 6.2 8.9 6.8 8.6 7.1 8.6 7.4 7.5 9.6 7.3 9.8 7.3 10.0 7.0 10.2 7.0 10.3 6.8 10.6 6.5 11.1 6.1 11.6 6.1 11.7 4.2 13.5 4.2 13.8 4.3 14.0 4.6 14.3 4.8 14.8 5.2 15.1 5.4 15.6 5.8 16.0 5.8 16.1 6.1 16.4 6.3 16.9 6.7 17.2 6.7 17.4 6.9 17.6 6.9 17.8 5.5 18.9 5.2 19.0 5.0 19.0 4.9 19.2 4.2 19.2 4.1 19.0 3.8 19.0 3.5 18.9 2.7 18.1 2.3 17.4 2.3 16.4 2.4 16.2 2.4 16.0 2.6 15.8 3.3 15.1 3.4 15.1 3.8 14.7 3.9 14.4 3.7 14.1 3.4 14.1 3.1 14.2 2.2 14.9 1.9 15.4 1.6 15.9 1.6 16.2 1.5 16.4 1.5 17.4 1.6 17.5 1.6 17.7 1.9 18.2 2.1 18.5 2.4 19.0 2.8 19.4 2.9 19.4 3.4 19.7 3.6 19.7 3.8 19.9 4.2 19.9 4.4 20.0 4.6 20.0 4.7 19.9 5.2 19.9 5.4 19.7 5.6 19.7 5.8 19.6 7.3 18.5 7.6 18.5 9.9 20.8 9.9 20.9 9.4 21.2 9.0 21.4 8.8 21.1 8.7 21.1 7.0 19.9 6.6 19.9 6.4 20.1 6.4 20.4 6.8 20.8 7.0 20.8 7.2 21.1 7.3 21.1 9.0 22.3 9.4 22.2 10.2 21.6 10.6 21.3 10.9 21.0 10.9 20.7 8.3 18.1 8.4 17.9 9.2 17.5 9.4 17.5 9.8 17.3 10.0 17.3 10.2 17.1 10.4 17.1 10.5 17.0 10.8 17.0 11.3 16.8 12.1 16.7 12.2 16.5 12.9 16.5 13.0 16.4 13.7 16.4 13.8 16.3 15.4 16.3 15.5 16.2 15.7 16.3 17.9 16.3 18.0 16.4 18.9 16.4 19.1 16.3 19.4 15.9 19.4 15.4 19.3 15.1 19.1 14.9 18.8 14.4 18.4 14.0 18.2 13.5 17.8 13.2 17.8 13.0 17.6 12.8 17.3 12.3 16.7 11.6 17.1 10.8 17.1 9.5 17.0 9.4 17.0 9.1 16.8 8.9 16.6 8.6 16.3 8.1 15.4 7.3 15.2 7.3 15.1 7.2 14.7 7.2 14.6 7.1 14.1 7.1 14.0 7.2 13.7 7.2 13.1 6.5 12.9 6.0 12.5 5.7 12.5 5.5 12.3 5.3 12.0 4.8 11.7 4.4 11.7 4.3 11.4 4.1 11.2 3.6 10.9 3.3 10.6 3.3zM5.4 13.6 5.5 13.6 5.8 13.9 5.8 14.0 6.1 14.3 6.3 14.8 6.7 15.1 6.9 15.6 7.3 16.0 7.3 16.1 8.0 17.1 7.9 17.3 7.7 17.3 7.5 17.1 7.5 17.0 7.1 16.6 6.9 16.1 6.5 15.8 6.5 15.6 6.3 15.4 6.0 14.9 5.6 14.5 5.6 14.4 5.2 13.8zM14.4 7.9 14.7 7.9 15.2 8.2 16.0 9.0 16.3 9.5 16.3 9.7 16.4 9.8 16.4 10.5 16.2 10.6 15.9 10.3 15.9 10.2 15.5 9.8 15.5 9.7 15.2 9.5 15.0 9.0 14.6 8.6 14.6 8.5 14.3 8.0zM10.5 4.1 10.7 4.3 10.7 4.4 11.3 5.2 11.3 5.3 11.6 5.5 11.8 6.0 12.2 6.4 12.2 6.5 12.8 7.3 12.8 7.4 13.1 7.6 13.3 8.1 13.7 8.5 13.7 8.6 14.3 9.4 14.3 9.5 14.5 9.7 14.8 10.2 15.2 10.6 15.2 10.7 15.4 11.0 15.7 11.4 16.0 11.8 16.0 11.9 16.6 12.7 16.6 12.8 16.9 13.0 17.1 13.5 17.5 13.9 17.7 14.4 18.1 14.8 18.1 14.9 18.6 15.5 18.5 15.6 17.8 15.6 17.7 15.5 14.2 15.5 14.1 15.6 13.2 15.6 13.1 15.7 12.5 15.7 12.4 15.8 11.3 16.0 11.1 16.1 10.9 16.1 10.8 16.2 10.5 16.2 10.4 16.3 10.2 16.3 10.0 16.5 9.8 16.5 9.7 16.6 9.4 16.6 9.3 16.7 9.0 16.7 8.8 16.8 8.5 16.5 8.5 16.4 8.2 16.1 8.0 15.6 7.6 15.3 7.6 15.1 7.4 14.9 7.1 14.4 6.8 14.0 6.5 13.5 6.1 13.2 6.0 12.8 6.8 12.1 6.8 11.9 7.1 11.6 7.1 11.4 7.4 11.1 7.6 11.1 8.0 11.6 8.0 11.7 8.3 11.9 8.5 12.4 8.9 12.8 8.9 12.9 9.5 13.7 9.5 13.8 9.7 14.0 10.0 14.5 10.4 14.9 10.4 15.0 10.8 15.4 11.0 15.4 11.3 15.1 11.1 14.5 10.7 14.2 10.4 13.7 10.1 13.3 10.1 13.2 9.8 12.9 9.6 12.4 9.2 12.1 9.2 11.9 8.6 11.2 8.6 11.1 8.3 10.8 8.3 10.7 8.0 10.3 9.3 7.8 9.3 7.5 9.6 7.1 9.6 6.9 9.7 6.8 9.7 6.5 9.8 6.4 9.8 6.2 9.9 6.0 9.9 5.8 10.2 5.3 10.2 4.9 10.3 4.8 10.3 4.3zM15.6 1.7 15.2 1.7 15.0 1.8 14.7 2.7 14.4 3.0 14.0 4.0 14.1 4.4 14.3 4.4 14.6 4.4 14.7 4.2 15.0 3.6 15.2 3.3 15.7 2.3 15.7 1.8z"/>';
const ICO_CIFRA = '<path d="M12 2.5v19"/><path d="M16.8 7.3c0-2.1-2.1-3.3-4.8-3.3S7.2 5.2 7.2 7.5c0 4.5 9.6 2.2 9.6 7 0 2.2-2.1 3.5-4.8 3.5s-4.8-1.3-4.8-3.3"/>';
const ICO_FUNIL = '<path d="M3.5 4.5h17l-6.5 8v6.5l-4 1.8v-8.3z"/>';
const adsSvg = (d, t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO_CIFRA_ABA = ICO_CIFRA;
const abasAds = ativa => abasHtml([['leads', ICO_FUNIL, 'Leads', 'abrirLeads()'], ['campanhas', ICO_CIFRA, 'Campanhas', 'abrirTodasCampanhas()']], ativa);
const quando = iso => { if (!iso) return ''; const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m/60)} h` : new Date(iso).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }); };
const adsNomeProd = id => ((ADS.prods || []).find(x => x.id === id) || {}).name || '';
// =====================================================================
// CAMPANHAS — lista, campanha por dentro, público, IA de Campanhas, PDF
// =====================================================================
const nf = v => Number(v||0).toLocaleString('pt-BR');
const pct = v => (Math.round(v * 100) / 100).toLocaleString('pt-BR') + '%';
const STAN = st => st==='ACTIVE' ? ['ativa','on'] : st==='PAUSED' ? ['pausada',''] : [String(st||'').toLowerCase().replace(/_/g,' '),''];
const MET_CAMP = [
  ['gasto','Investido',o=>brl(o.gasto,o.moeda)], ['leads','Leads',o=>nf(o.leads)], ['cpl','CPL',o=>o.cpl!=null?brl(o.cpl,o.moeda):'—'],
  ['alcance','Alcance',o=>nf(o.alcance)], ['impressoes','Impressões',o=>o.impressoes!=null?nf(o.impressoes):'—'], ['cliques','Cliques',o=>nf(o.cliques)],
  ['ctr','CTR',o=>o.impressoes?pct(o.cliques/o.impressoes*100):(o.ctr!=null?String(o.ctr).replace('.',',')+'%':'—')],
  ['cpc','CPC',o=>o.cliques?brl(o.gasto/o.cliques,o.moeda):'—'], ['cpm','CPM',o=>o.impressoes?brl(o.gasto/o.impressoes*1000,o.moeda):'—'],
  ['freq','Frequência',o=>o.alcance&&o.impressoes?(o.impressoes/o.alcance).toFixed(1).replace('.',','):'—'],
  ['conv','Clique → lead',o=>o.cliques?pct(o.leads/o.cliques*100):'—'],
  ['orc','Orçamento/dia',o=>o.orcamento_dia?brl(o.orcamento_dia,o.moeda):'—'],
  ['obj','Objetivo',o=>o.objetivo?String(o.objetivo).replace(/^OUTCOME_/,'').toLowerCase():'—'],
];
const MET_SOC = [
  ['seguidores','Seguidores',o=>o.seguidores!=null?nf(o.seguidores):'—'], ['alcance','Alcance',o=>o.alcance!=null?nf(o.alcance):'—'],
  ['visualizacoes','Visualizações',o=>o.visualizacoes!=null?nf(o.visualizacoes):'—'], ['interacoes','Interações',o=>o.interacoes!=null?nf(o.interacoes):'—'],
  ['posts','Posts no período',o=>nf(o.posts)], ['curtidas','Curtidas',o=>nf(o.curtidas)], ['comentarios','Comentários',o=>nf(o.comentarios)],
  ['engaj','Engajamento',o=>o.alcance&&o.interacoes!=null?pct(o.interacoes/o.alcance*100):'—'],
  ['porpost','Interações por post',o=>o.posts&&o.interacoes!=null?nf(Math.round(o.interacoes/o.posts)):'—'],
];
const PAD_KIT = { camp:['gasto','leads','cpl','alcance','impressoes','cliques'], soc:['seguidores','alcance','interacoes','posts','engaj'] };
let KIT = 'camp', MET = MET_CAMP;
const setKit = k => { KIT = k; MET = k === 'soc' ? MET_SOC : MET_CAMP; };
const metCard = (m, o) => `<div data-m="${m[0]}"><small>${m[1]}</small><b>${esc(m[2](o))}</b></div>`;
const metCards = o => MET.filter(m => metSel().includes(m[0])).map(m => metCard(m, o)).join('');
const CP = { todas:null, conta:null, id:null, camp:null, tot:null, ads:[], perfil:null };
const somaO = (arr) => { const o = { gasto:0, leads:0, alcance:0, impressoes:0, cliques:0, moeda: (arr[0]||{}).moeda || 'BRL' }; arr.forEach(x => { o.gasto += x.gasto||0; o.leads += x.leads||0; o.alcance += x.alcance||0; o.impressoes += x.impressoes||0; o.cliques += x.cliques||0; if (x.orcamento_dia) o.orcamento_dia = (o.orcamento_dia || 0) + x.orcamento_dia; });
  const ob = [...new Set(arr.map(x => x.objetivo).filter(Boolean))]; o.objetivo = ob.length === 1 ? ob[0] : (ob.length ? 'vários' : null);
  o.cpl = o.leads ? o.gasto/o.leads : null; return o; };
// ---- IA de Campanhas: painel no canto direito ----
// ---- IAs de área: Sumi Sulo (Campanhas) e Muru Mara (Social) — mesmo painel, canto direito ----
window.PD_AJUDA_DIN = Object.assign(window.PD_AJUDA_DIN || {}, (() => {
  const hora = id => { const l = ((typeof CAT !== 'undefined' && CAT.d && CAT.d.leituras) || []).find(x => String(x.personagem || '').toLowerCase() === id);
    return !l || l.estado === 'sem_leitura' ? 'Hora de Catum: ainda sem trabalhos medidos. Quando ela entregar e a equipe aprovar de primeira, o termômetro começa a andar.' : 'Hora de Catum: acertou ' + l.primeira + ' de ' + l.avaliadas + ' trabalhos de primeira' + (l.tendencia === 'sobe' ? ' (subindo)' : l.tendencia === 'cai' ? ' (caindo)' : '') + '.'; };
  return {
    ia_muru: () => ({ t:'Muru Mara · IA de Social', img:fotoDe('muru','avatar'), p:'Beluga-coelho de Catum, calma e atenta. Lê os números reais das redes, compara até 5 perfis, descobre onde cada player ganha e entrega a direção criativa e a copy derivada. Pode ser chamada em qualquer conta. ' + hora('muru') }),
    ia_tumi: () => ({ t:'Tumi Tua · Rede e conexões', img:fotoDe('tumi','avatar'), p:'Tucano de Catum, de bico curioso. Percorre a web aberta atrás de quem concorre com o seu cliente: mesmo tipo de produto, mesma região, mesma faixa de preço. Traz o Instagram público deles para você ver número, imagem e legenda aqui dentro. Dê ou em cada escolha: ele aprende e não repete o erro. ' + hora('tumi') }),
    ia_sumi: () => ({ t:'Sumi Sulo · IA de Campanhas', img:fotoDe('sumi','avatar'), p:'Lula-coruja de Catum que desenha diagramas para explicar o que parece confuso. Cruza investido, leads e custo por lead dos seus clientes, aponta o que escalar ou pausar e escreve a copy dos anúncios. Pesquisa de concorrentes vem do Tumi. ' + hora('sumi') })
  };
})());
const IA_PERS = {
  sumi: { nome:'Sumi Sulo', cor:'#18155F', ini:'S', papel:'IA de Campanhas', placeholder:'Pergunte ao Sumi…', lendo:'Sumi está lendo os dados…',
    boas:'Oi! Sou o Sumi Sulo, a lula-coruja que cuida dos resultados dos anúncios aqui da PD. Gosto de desenhar o que parece confuso em diagrama simples. Me pergunta de números, público, horários, comparações ou concorrentes: eu leio os dados reais desta conta e saio pra pesquisar o mercado.' },
  tumi: { nome:'Tumi Tua', cor:'#11BA98', ini:'T', papel:'Rede e conexões', placeholder:'', lendo:'', boas:'' },
  muru: { nome:'Muru Mara', cor:'#145DEC', ini:'M', papel:'IA de Social', placeholder:'Pergunte à Muru…', lendo:'Muru está olhando as redes…',
    boas:'Oi, eu sou a Muru Mara, a beluga-coelho que acompanha o ritmo das redes por aqui. Faço uma volta calma pelos números antes de responder. Pode perguntar o que rendeu, o que repetir, o que parar, ou como os concorrentes estão postando.' },
};
const iaAv = (id, t=40) => { const p = IA_PERS[id]; return `<img src="${fotoDe(id,'avatar')}" alt="${esc(p.nome)}" style="width:${t}px;height:${t}px;border-radius:50%;object-fit:cover;flex:0 0 ${t}px;background:${p.cor}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${p.ini}',style:'width:${t}px;height:${t}px;border-radius:50%;display:grid;place-items:center;background:${p.cor};color:#fff;flex:0 0 ${t}px'}))">`; };
const IAC = { chave:null, cfg:null, hist:[], seg:0, custo:0, ocupada:false };
const SUG_CAMP = ['Quantos leads chegaram depois da meia-noite?','Qual faixa de idade e gênero custa menos por lead?','Quais regiões trazem mais leads?','Qual o melhor dia e horário?','Quem são os concorrentes mais próximos e o que eles estão fazendo?'];
const SUG_SOC = ['Qual post rendeu mais e por quê?','Que tipo de conteúdo devo repetir?','Estamos postando com constância?','Qual o melhor dia para postar?','Como os concorrentes estão postando?'];
const iaFmt = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
// COMPARAR CAMPANHAS: até 5 clientes lado a lado (investido, leads, CPL, cliques, alcance)

// FOCO da comparação: um anúncio, um post ou um produto específico (pente fino). Vale para Campanhas e Social.
let ALVO = null;
const alvoOut = () => ALVO ? { tipo:ALVO.tipo, titulo:ALVO.titulo, texto:ALVO.texto, metricas:ALVO.metricas } : null;
const CCMP = { sel:[], notas:'', foco:'', players:null, resp:null, msg:'', custo:0, seg:0, dados:{}, lendo:false, votos:(() => { try { return JSON.parse(localStorage.getItem('pd_votos_conc') || '{}'); } catch(e){ return {}; } })() };
CCMP.aberto = {};
const ccmpVk = n => (CCMP.sel[0] || '') + '|' + String(n || '').toLowerCase();
const CCMP_SALVA = () => { CCMP.notas = (document.getElementById('ccmpNotas') || {}).value ?? CCMP.notas; CCMP.foco = (document.getElementById('ccmpFoco') || {}).value ?? CCMP.foco; };
// SUBIR CAMPANHA NA META — do documento final da Sumi até o play (tudo nasce PAUSADO; o play é humano e admin)
const LC = { passo:1, tarefa:null, busca:'', conta:'', cid:'', pid:'', doc:'', docId:null, opc:null, plano:null, pagina:'', instagram:'', pixel:'', formulario:'', link:'', whatsapp:'', pecas:[], bus:{}, est:{}, carreg:'', msg:'', feito:null, lista:null, confirmo:false, zoomPeca:null };
const LC_DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const lcFala = d => adsFala(d, '/meta-lancar.php');
let lcBT = null;
// APROVAÇÃO DO PLANO PELO CLIENTE + PLAY AGENDADO (mesmo lote e link das peças; o worker liga na hora marcada, só com plano aprovado)
const LC_APR = { rascunho:['Sem aprovação do cliente',''], pendente:['Aguardando o cliente',''], ajuste:['Cliente pediu ajuste','var(--rosa)'], aprovada:['Cliente aprovou','var(--verde,#1f8a55)'] };
// CONFIGURAÇÃO DA ESCOLA (caixa no painel): horários da noite, rodadas, teto, aula de arte, e as ORIENTAÇÕES VIGENTES (valem para todas as IAs)
const ESCF = { d:null, em:0, msg:'', aberta:false, salvando:false };
// AULAS DE JOB REAL — o box de aulas (admin e quem tem "acompanhar"): lista, placar por persona/habilidade, decisão da lição
const AUL = { d:null, msg:'', aberta:null, toda:null, carregando:false };
const escolaFala = d => adsFala(d, '/pd-escola.php');
// DOCUMENTO → TAREFAS: pega o que a Sumi/Muru escreveu, sugere 3+ tarefas (avaliar estratégia, avaliar copy, criativos detalhados) com responsável pela função
const DT = { itens:[], cliente:'', clientId:'', carregando:false, criando:false, msg:'', origem:'camp', professora:false, afinacao:'' };
const PDF_LIBS = [['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', () => window.html2canvas], ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', () => window.jspdf && window.jspdf.jsPDF]];
const pdfSel = () => MET.filter(m => metSel().includes(m[0]));
const pdfKpis = o => `<div class="kk">${pdfSel().map(m => `<div class="k"><small>${m[1]}</small><b>${esc(m[2](o))}</b></div>`).join('')}</div>`;
const pdfPer = () => esc((ADS_PERIODOS.find(p => p[0] === ADS.periodo) || [,''])[1]);
// =====================================================================
// SOCIAL — mesma estrutura de Campanhas: abas (Fila | Desempenho), seletor de cliente, período, destaques,
// conta por dentro (voltar no topo, período, PDF em qualquer nível), Comparar (até 5 perfis) e as IAs Muru e Tumi.
// =====================================================================
const ICO_FILA = '<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>';
const ICO_BARRAS = '<path d="M5 20V11M12 20V4M19 20v-6"/>';
const ICO_UPLOAD = '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>';
const ICO_COMPARA = '<rect x="3" y="4" width="7.5" height="16" rx="1.6"/><rect x="13.5" y="4" width="7.5" height="16" rx="1.6"/>';
const netIco = (p, s = 15) => p === 'instagram'
  ? `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-label="Instagram" style="flex:0 0 ${s}px"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/></svg>`
  : p === 'facebook' ? `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Facebook" style="flex:0 0 ${s}px"><circle cx="12" cy="12" r="9"/><path d="M13.2 20.5v-7.3h2.4l.4-2.8h-2.8V8.7c0-.8.3-1.3 1.4-1.3H16V5a17 17 0 0 0-2-.1c-2.1 0-3.5 1.3-3.5 3.6v1.9H8.2v2.8h2.3v7.3"/></svg>`
  : `<span style="font-size:10px">${esc(p || '')}</span>`;
const voltaBtn = (rot, fn) => `<button class="cp-voltar" onclick="${fn}" aria-label="Voltar para ${esc(rot)}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg><span>${esc(rot)}</span></button>`;
const socAbas = ativa => abasHtml([['fila', ICO_FILA, 'Fila de publicações', "abrirListaPub('fila')"], ['desemp', ICO_BARRAS, 'Desempenho das redes sociais', 'abrirSocialTodas()']], ativa);
let _socT = 0;
const socLista = () => (SOC.contas || []).map(c => (SOC.dados || {})[c.id]).filter(Boolean).map(d => ({ ...d, product_id: ((SOC.contas || []).find(c => c.id === d.id) || {}).product_id || null }));
const socNomeRede = p => p === 'instagram' ? 'Instagram' : p === 'facebook' ? 'Facebook' : p;
const socCliId = c => c.client_id || null;
const socCli = c => (clientesReais.find(x => x.id === c.client_id) || {}).name || c.cliente || '';
const socProd = c => c.product_id ? ((SOC.prods || []).find(p => p.id === c.product_id) || {}).name || '' : '';
const socFiltro = () => socLista().filter(c => !SOC.cli || c.client_id === SOC.cli);
const somaSoc = arr => { const o = { seguidores:0, alcance:0, visualizacoes:0, interacoes:0, posts:0, curtidas:0, comentarios:0 };
  arr.filter(c => !c.erro).forEach(c => Object.keys(o).forEach(k => { o[k] += c[k] || 0; })); return o; };
const mini = (c) => c.erro ? `<span class="rd" title="${esc(c.erro)}">${netIco(c.plataforma)}<i>sem dados</i></span>`
  : `<span class="rd">${netIco(c.plataforma)}<b>${c.alcance != null ? nf(c.alcance) : '—'}</b><i>alc.</i><b>${c.interacoes != null ? nf(c.interacoes) : '—'}</b><i>int.</i></span>`;
const rdLinha = c => `<div class="ads-linha" style="cursor:pointer;gap:9px" onclick="abrirSocialConta('${esc(c.id)}')">${socAvatar(c, 30)}<div class="c"><div class="n">${esc(c.nome || '')}</div>
  <div class="d">${esc(socProd(c) || 'Empresa toda')}${c.erro ? ' · ' + esc(c.erro) : ''}</div></div><div class="v" style="display:flex;gap:10px;align-items:center">${netIco(c.plataforma, 17)}${c.erro ? '' : `<span>${nf(c.interacoes || 0)}<small>interações</small></span>`}</div></div>`;
// ---------------------------------------------------------------- FILA (o que vai sair, o que saiu, o que falhou)
const FILA_SUBS = [['fila','Na fila'],['hoje','Hoje'],['publicados','Publicados'],['erro','Com erro'],['fora','Sem data'],['antigos','Publicações não realizadas']];
const FILA_NOTA = {
  fora: 'Peças já aprovadas que ainda não têm data de publicação, por isso não entraram na fila. Defina a data no aprovador e elas entram sozinhas.',
  antigos: 'Publicações não realizadas: peças aprovadas cuja data e hora já passaram sem que fossem postadas. Motivo: o publicador nunca posta nada velho, para não bagunçar o planejamento do cliente. Para recolocar na fila, dê uma nova data e horário no aprovador. Peças já publicadas não aparecem aqui.',
  erro: 'Posts que o publicador tentou e a Meta recusou, ou que passaram da hora. O motivo aparece em cada um.',
  publicados: 'O que já saiu nas redes pelo publicador.',
};
const filaQt = t => filaItens(t).length;
const dtc = ms => ms ? new Date(ms).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) + ' · ' + new Date(ms).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) : 'sem data';
const GRD = { it:[] };
// ---------------------------------------------------------------- COMPARAR (até 5 perfis, dados abertos reais) + Tumi (players) + Muru (direção e copy)
const CMP = { slots:[], dados:{}, notas:'', foco:'', players:null, resp:null, lendo:false, msg:'', contas:null, custo:0, seg:0 };
const CMP_COR = ['#2f9e6b','#4c7dff','#e59a2f','#e0526b','#9a6bdb'];
const mdHtml = t => esc(t).split('\n').map(l => /^##\s/.test(l) ? `<h4>${l.slice(3)}</h4>` : /^\s*[-*]\s/.test(l) ? `<li>${l.replace(/^\s*[-*]\s/, '')}</li>` : /^\s*\d+[.)]\s/.test(l) ? `<li>${l.replace(/^\s*\d+[.)]\s/, '')}</li>` : l.trim() ? `<p>${l}</p>` : '').join('').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(<li>.*?<\/li>)+/g, m => `<ul>${m}</ul>`);
const cmpH = h => (String(h || '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').split('?')[0].replace(/^[@\/\s]+|[\/\s]+$/g, '').split('/')[0] || '').toLowerCase();
let PROG_T = null;
// PAINEL DE LEADS: todos os leads que chegaram pelos formulários da Meta, com filtro (cliente, status, datas, busca) e download em planilha
const LP = { rows:null, prods:[], carregando:false, cli:'', prod:'', st:'', pf:'', de:'', ate:'', q:'', vista:'grupo' };
// PRODUTO do lead: o que está salvo; senão, a etiqueta da campanha — "[LEADS] [SANTA MARIA] [SET 2026]" → Santa Maria — casada com os produtos dos clientes
const lpTitulo = t => String(t).toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
// =====================================================================
// ESCOLA DAS IAs — a caixa da área de trabalho: evolução, fila de provas e decisão,
// tudo aqui dentro (nada abre outra tela). Dados: pd-aula.php (só admin).
// =====================================================================
let ESC = { dados:null, erro:'', carregando:false, em:0, sel:null, det:null, msg:'' };
// ---------------------------------------------------------------------
// ESCOLA — visão do HUMANO (glass da home): cursos em detalhe, evolução da IA com amostras
// e link do repositório, receita (o que a IA sabe + instruções da pessoa) e linha do tempo de marcos.
// O que cada pessoa vê depende das permissões dadas pelo admin (matricular · acompanhar · criar).
// Treino automático e setup ficam só na página do admin (Gerenciar).
// ---------------------------------------------------------------------
let ESH = { d:null, T:null, A:null, erro:'', carregando:false, em:0, aba:'cursos', aberto:null, msg:'', ia:null, sub:'aulas', aula:null };
const ICONE_CURSO = {
  estrela:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9-4.3-4.1 5.9-.8z"/>',
  lapis:'<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
  bussola:'<circle cx="12" cy="12" r="8.4"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  alvo:'<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1"/>',
  elos:'<circle cx="8" cy="12" r="4.2"/><circle cx="16" cy="12" r="4.2"/>',
  pincel:'<path d="M4 20c3 0 5-1.5 5-4l-2-2c-2.5 0-4 2-3 6z"/><path d="M9 14L19 4l1 1-10 10z"/>',
  livro:'<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
  megafone:'<path d="M4 10v4h3l8 4V6L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  grafico:'<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  camera:'<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><circle cx="12" cy="13" r="3.4"/><path d="M9 7l1.2-2h3.6L15 7"/>',
  chave:'<circle cx="8" cy="12" r="3.6"/><path d="M11.6 12H20M17 12v3"/>',
  balao:'<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>'
};
// ---- Escola (box): CURSOS (só liberados) · IAS (matriculadas > Aulas / Cursos / Evolução) · DECIDIR (admin, com bolinha). Configuração fica só no painel do verso.
const eshCap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
const eshAvat = (p, t) => `<img src="/icone-ia.php?p=${encodeURIComponent(p)}&s=64" alt="" style="width:${t || 34}px;height:${t || 34}px;border-radius:50%;object-fit:cover;flex-shrink:0">`;
const eshSk = k => String(k || '').toLowerCase().replace(/_/g, ' ');
const eshContinuar = id => eshAcao('aula_continuar', id, null, 'Treino continuado.');
const eshAuto = (id, on) => eshAcao('aula_auto', id, { ligado: on });
// ---------------------------------------------------------------------
// BANCO DE MÍDIA — busca em Pexels / Unsplash / Pixabay (APIs oficiais) e Biblioteca da PD
// com licença e registro de uso (cliente · projeto · peça). Só equipe. Servidor: pd-banco.php.
// ---------------------------------------------------------------------
let BAN = { aba:'buscar', q:'', tipo:'foto', res:[], erros:[], fontes:null, lib:[], libQ:'', msg:'', busy:false };
// ---------------------------------------------------------------------
// OFICINA — fila de trabalhos (vídeo, PPTX, PDF…) executada fora do servidor, com cópia no Drive.
// MÓDULOS — as capacidades da PD: quem vê, com que poder, ligado/desligado (admin). Servidor: pd-oficina.php.
// ---------------------------------------------------------------------
let OFI = { aba:'fila', d:null, msg:'', mod:'ffmpeg', ver:null, edit:null, busy:false, avancado:false, admin:false, fontes:null };
const OFI_EXEMPLO = {
  eco: '{}',
  ffmpeg: '{\n  "arquivos": [{"nome":"base.mp4","url":"https://…"}, {"nome":"trilha.mp3","url":"https://…"}],\n  "receita": ["-i","{in:base.mp4}","-i","{in:trilha.mp3}","-map","0:v","-map","1:a","-shortest","{out:final.mp4}"]\n}',
  pptx: '{\n  "titulo": "Apresentacao",\n  "tema": {"fundo":"FFFFFF","cor":"1A1A1A","fonte":"Calibri"},\n  "slides": [{"titulo":"Capa","texto":"Subtítulo"}, {"titulo":"Pontos","bullets":["um","dois"],"imagem":"https://…"}]\n}',
  pdf: '{\n  "nome": "folder",\n  "formato": "A4",\n  "html": "<h1 style=\\"font-family:sans-serif\\">Olá</h1>"\n}'
};
const OFI_ST = { fila:'na fila', rodando:'rodando', pronto:'pronto', erro:'erro', cancelado:'cancelado', aguardando_ok:'aguardando OK' };
const OFI_PODER = { ler:'só consulta', propor:'propõe e espera gente', executar_ok:'executa depois de um OK', executar:'executa sozinho' };
// Derivações (lotes do Estúdio): também são saída de material — aparecem aqui, por cliente, e abrem no Estúdio
const PA_ST = { nova:'preparada', derivando:'a IA está gerando', revisao:'pronta para revisar', erro:'deu erro', aprovada:'aprovada', produzida:'produzida' };
let fO = { cli:'', st:'', tipo:'', q:'' };
const OFI_ENTREGA = [['voz','Locução','<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0M12 18v3M9 21h6"/>'],['video','Vídeo','<path d="M4 6.5h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/><path d="m17 10 5-2.5v9L17 14"/>'],['ffmpeg','Vídeo','<path d="M4 6.5h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/><path d="m17 10 5-2.5v9L17 14"/>'],['pptx','Apresentação','<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>'],['pdf','Impresso (PDF)','<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>']];
// linhas da Saída de materiais (lotes do Estúdio viram uma linha; peças por clique). opts.todos = lista completa (inclui os tirados da home)
const OFI_COR = { fila:'#8a8a8a', aguardando_ok:'#d9a400', rodando:'#2f7fd1', pronto:'var(--verde,#1f8a55)', erro:'var(--rosa,#c63d32)', cancelado:'#8a8a8a' };
// ===== SAÚDE no verso (só admin): relógios, zap e erros num olhar; o painel completo abre pelo botão =====
const SAU = { d:null, erros:null, erro:'', carregando:false, em:0 };
const SAU_RELOGIOS = { 'pd-worker':['Relógio da PD',15], 'social-publish-worker':['Publicador das redes',20], 'lembretes':['Lembretes',150], 'lembrete-prazo':['Aviso de prazo',1560], 'zap_entrada':['Zap · entrada',null], 'vigia':['Vigia de fora (GitHub)',25] };
// =====================================================================
// FINANCEIRO — Casa e Empresa. Tela própria (financeiro.html), aberta por cima.
// Só admin vê a caixa; quem o admin liberar precisa confirmar a senha de novo
// (conferido no banco). Os números não passam pelo shell: ficam dentro do iframe.
// =====================================================================
// ----- a caixinha da home: o que importa agora, clicável; a Wallet completa abre por cima -----
const FING = { d:null, erro:'', carregando:false, em:0, m0:'', m1:'' };
// ---------- SEO: caixa da home (resumo) + a ferramenta completa (seo.html) ----------
const SEOG = { d:null, erro:'', carregando:false, em:0 };
const QRG = { d:null, erro:'', carregando:false, em:0 };
// ---------------------------------------------------------------------
// ESTÚDIO — editor de peças (posts, stories, capas) dentro da PD. Abre por cima da home, como a Sala.
// ---------------------------------------------------------------------
let EST = { d:null, msg:'' };
let EST_ABAS=[];
let EST_ATUAL = null;
let EST_ARQ_ABERTO = false, EST_MIN = false;
document.addEventListener('click', e => { const b = document.getElementById('estBarra'); if (!b) return; if (EST_ARQ_ABERTO && !e.target.closest('#estArq, #estBarra .eb')) estArquivos(); if (!b.classList.contains('pdOn') || e.target.closest('#estBarra .marca')) return; b.classList.remove('pdOn'); }, true);
setInterval(()=>{ if (!document.hidden) estTema(); }, 1200);
const PD_AREAS = {
  copys:   { nome:'Copys', ico:'<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/>' },
  digital: { nome:'Arte digital', ico:'<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-.8-.5-1.2-1-1.7-.5-.6-.6-1.5.5-1.5h1.8A4.7 4.7 0 0 0 20 11.3C20 6.7 16.4 3 12 3z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>' },
  audio:   { nome:'Locução e trilha', ico:'<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0M12 18v3M9 21h6"/>' },
  video:   { nome:'Vídeos', ico:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>' },
  grafica: { nome:'Edição gráfica', ico:'<rect x="5" y="5" width="14" height="14" rx="1"/><path d="M2 5h2M2 19h2M20 5h2M20 19h2M5 2v2M19 2v2M5 20v2M19 20v2M9 15l2-6h2l2 6M10 13h4"/>' } };
// ============================================================================
// HORA DE CATUM — termômetro de produção de copy (o primeiro). Mede se o personagem já pode assumir a tarefa.
// "Aprovada de primeira" = o humano topa usar ("tá bom pra mostrar"), na aprovação interna. O cliente não entra.
// Sem trabalho avaliado = SEM LEITURA (nunca zero). Poucos trabalhos = "em formação". Correção por mudança de direção/briefing ambíguo não é erro da IA.
// ============================================================================
const CAT = { d:null, em:0, carregando:false, erro:'' };
const catNome = p => { const s = String(p || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'IA'; };
const catMinTxt = m => { m = Math.round(+m || 0); return m >= 60 ? (Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '')) : (m + ' min'); };
window.PD_AJUDA_ABRE = {};
window.PD_AJUDA_ABRE.plataforma = () => { tourFrente(); return null; };
['trabalho:estudio','copys:estudio','aprovacoes:aprovacoes','social:social','publicacao:publicacao','anuncios:anuncios','cronograma:cronograma','zap:zap','escola:escola','oficina:oficina','ias:ias'].forEach(par => {
  const [chave, id] = par.split(':');
  (window.PD_AJUDA_GRUPO = window.PD_AJUDA_GRUPO || {})[chave] = id;
  window.PD_AJUDA_ABRE[chave] = () => {
    tourFrente();
    if (!gadgetsDaTela().includes(id) || gadsAbertos[id]) return null;
    try { alternarAbertura(id); } catch(e){ return null; }
    return () => { try { if (gadsAbertos[id]) alternarAbertura(id); } catch(e){} };
  };
});
window.PD_AJUDA_ABRE.minhaia = () => {
  tourFrente();
  if (gadsAbertos.minhaia || !aindaNao(() => temIA(), false)) return null;   // sem IA, o ovo abriria a escola inteira: não abre
  try { alternarAbertura('minhaia'); } catch(e){ return null; }
  return () => { try { if (gadsAbertos.minhaia) alternarAbertura('minhaia'); } catch(e){} };
};
window.PD_AJUDA_ABRE.verso = () => { tourVira(); return null; };
window.PD_AJUDA_ABRE.escolaag = tourView('feed');
window.PD_AJUDA_ABRE.funil = tourView('kanban');
window.PD_AJUDA_ABRE.lista = tourView('lista');
window.PD_AJUDA_ABRE.fluxo = tourView('gantt');
window.PD_AJUDA_ABRE.mural = tourView('mural');
window.PD_AJUDA_ABRE.redes = tourView('fila');
window.PD_AJUDA_ABRE.clientes = tourView('clientes');
window.PD_AJUDA_ABRE.painel = tourView('admin');
window.PD_AJUDA_ABRE.pronto = () => { tourVira(); return null; };
if (!ehDesk()) window.PD_TOUR = window.PD_TOUR.filter(k => !['verso','escolaag','funil','lista','fluxo','mural','redes','clientes'].includes(k));
   // no celular o verso não gira: tour fica na frente
window.PD_AJUDA_ABRE.tarefas = () => {
  tourFrente();
  if (typeof vTarefas === 'undefined' || vTarefas !== 'fechada') return null;
  vTarefas = 'aberta'; selecionada = -1; renderFlip();
  return () => { vTarefas = 'fechada'; selecionada = -1; renderFlip(); };
};
(window.PD_AJUDA_GRUPO = window.PD_AJUDA_GRUPO || {}).tarefas = 'tarefas';
// "como ler uma tarefa": abre a lista completa de tarefas (a janela) e acende a primeira linha
window.PD_AJUDA_ABRE.lertarefa = () => {
  tourFrente();
  try { abrirTarefasTodas(); } catch(e){ return null; }
  return () => { try { fecharJanela(); } catch(e){} };
};
window.PD_AJUDA_ABRE.cli_plataforma = () => { tourFrente(); return null; };
window.PD_AJUDA_ABRE.cli_tarefas = window.PD_AJUDA_ABRE.tarefas;
window.PD_AJUDA_ABRE.cli_aprovacoes = window.PD_AJUDA_ABRE.aprovacoes;
window.PD_AJUDA_ABRE.cli_social = window.PD_AJUDA_ABRE.social;
window.PD_AJUDA_ABRE.cli_zap = window.PD_AJUDA_ABRE.zap;
(window.PD_AJUDA_GRUPO = window.PD_AJUDA_GRUPO || {}).cli_aprovacoes = 'aprovacoes';
 window.PD_AJUDA_GRUPO.cli_social = 'social';
 window.PD_AJUDA_GRUPO.cli_zap = 'zap';
 window.PD_AJUDA_GRUPO.cli_tarefas = 'tarefas';
let EST_AUD = null;
const EST_AREA_DE = { arte:'digital', grafica:'grafica', video:'video', copy:'copys', audio:'audio', lote:'lote' };
// ---------------------------------------------------------------------
// INTELIGÊNCIAS DA CASA — para todo mundo: só as IAs agênticas já habilitadas, com suas qualidades.
// Quem usa não precisa saber o motor (Claude, GPT): isso é informação de admin, no painel.
// ---------------------------------------------------------------------
let IACASA = { d:null, msg:'', sel:null, atualizando:false };
// =====================================================================
// PEDIDOS DO CLIENTE: fila e fila de prioridades (v192)
// O cliente cria o pedido e define a ordem; a equipe pega um por vez, de cima para baixo.
// A ordem mora em pd_fila (o cliente não altera a tabela de tarefas).
// =====================================================================
let FILA = { m: {}, falta: false, semTempo: false, carga: {} };
const FRENTES = ['Design', 'Imagem e 3D', 'Vídeo', 'Texto e conteúdo', 'Social media', 'Web', 'Mídia e campanhas', 'Estratégia e branding', 'Produção e eventos', 'Atendimento e gestão'];
const fmtMin = m => !m ? '' : m < 60 ? '~' + m + ' min' : m < 480 ? '~' + String(Math.round(m / 30) / 2).replace('.', ',') + ' h' : '~' + String(Math.round(m / 240) / 2).replace('.', ',') + ' dias de produção';
const FILA_PROD = ['EM ANDAMENTO', 'ALTERAÇÃO', 'BUCHA'], FILA_CLI = ['DELEGADA', 'ATENÇÃO'];
// ---- REVISÃO: cada pessoa confere a frente e o tempo das próprias tarefas (a IA sugere; a pessoa confirma) ----
const filaMinhas = () => { const eu = String(aindaNao(() => chaveDe(perfil), '') || '').toUpperCase(); return tasksReais.filter(t => t.status !== 'ENTREGUE' && String(t.resp || '').toUpperCase() === eu); };
const filaPendentes = () => (FILA.falta || FILA.semTempo || ehCliente()) ? [] : filaMinhas().filter(t => !(FILA.m[t.id] && FILA.m[t.id].est_fonte === 'pessoa'));
const GADGETS = {
  tarefas:   { nome:'Tarefas', fixo:true, html:()=>`<div class="caixa cx-tarefas">${htmlTarefas()}</div>` },
  fila:      { nome:'Pedidos', get oculto(){ return !ehCliente(); }, html:()=>htmlFila() },      // caixa só do ambiente do cliente
  conversas: { nome:'Conversas', oculto:true, html:()=>htmlConversas() },
  zap:       { nome:'Zap', libera:'zap', html:()=>htmlZap() },   // ferramenta de vendas/atendimento: só pra quem o admin libera (admin sempre)
  vendas:    { nome:'Dig', libera:'vendas', html:()=>htmlVendas() },
  minhaia:   { nome:()=>temIA()?'Minha IA':'Sua IA ainda não nasceu', html:()=>htmlMinhaIA() },
  aprovacoes:{ nome:'Aprovações', html:()=>{
    if (window.REAL) return htmlAprovacoes();
    return gadCaixa('Aprovações',`
      <div class="ia-linha"><div class="c"><div class="n" style="color:var(--laranja)">Geoville · carrossel</div><div class="d">com o cliente há 3 dias, sem resposta</div></div></div>
      <div class="ia-linha"><div class="c"><div class="n" style="color:var(--roxo)">Hermisfério · brand</div><div class="d">revisado — pronto pra enviar pro cliente</div></div></div>`,
      ['Ver aprovações',`toast('Abre as aprovações.')`]); } },
  cronograma:{ nome:'Cronograma', html:()=>{
      let ns = [26,38,18,46,30,8,4], nota = '9 entregas · pico na quinta';
      if (window.REAL){
        ns = [0,0,0,0,0,0,0];
        const seg = new Date(); seg.setDate(seg.getDate() - ((seg.getDay()+6)%7)); seg.setHours(0,0,0,0);
        tasksReais.forEach(t=>{ if(!t.date_int) return; const d=new Date(t.date_int.slice(0,10)+'T12:00:00');
          const i=Math.floor((d-seg)/864e5); if(i>=0&&i<7) ns[i]++; });
        const tot = ns.reduce((a,b)=>a+b,0);
        const pico = ['segunda','terça','quarta','quinta','sexta','sábado','domingo'][ns.indexOf(Math.max(...ns))];
        nota = tot ? `${tot} entrega${tot>1?'s':''} esta semana · pico na ${pico}` : 'semana sem prazos internos';
      }
      const mx = Math.max(...ns,1);
      return gadCaixa('Semana',`
      <div class="mini-sem">${['S','T','Q','Q','S','S','D'].map((d,i)=>`<div class="dia"><div class="bar" style="height:${6+ns[i]/mx*40}px"></div>${d}</div>`).join('')}</div>
      <div class="nota" style="margin:8px 0 0">${nota}</div>`,
      ['Ver as tarefas',`${window.REAL?'abrirTarefasTodas()':`toast('Abre o cronograma.')`}`]); } },
  social:    { nome:'Social', oculto:true, html:()=> window.REAL ? htmlSocial()
    : gadCaixa('Social',`
      <div class="ia-linha"><div class="c"><div class="n">Hoje 18h · VF feed</div><div class="d">Lançamento Prima Vera · agendado</div></div></div>
      <div class="ia-linha"><div class="c"><div class="n">Amanhã 11h · Geoville stories</div><div class="d">Tour da obra · 3 peças</div></div></div>
      <div class="nota" style="margin:8px 0 0">4 posts agendados nesta semana</div>`,
      ['Ver agenda',`toast('Abre a agenda social.')`]) },
  clientes:  { nome:'Clientes', html:()=>{
      if (window.REAL){
        const por = {}; tasksReais.forEach(t=>{ const c=t.clients?.name||'SD'; por[c]=por[c]||{n:0,atr:0}; por[c].n++;
          if (ehAtrasada(t)) por[c].atr++; });
        const rows = Object.entries(por).sort((a,b)=>b[1].n-a[1].n);
        return gadCaixa('Clientes', rows.slice(0,6).map(([c,v])=>
          `<button class="gente" style="width:100%" onclick="abrirTodasCliente('${String(c).replace(/'/g,'’')}')">${logoCliente(c,30)}<div class="c"><div style="font-size:12px">${c}</div><div class="d" style="font-size:10px;color:var(--branco2)">${v.n} aberta${v.n>1?'s':''}${v.atr?` · <span style="color:var(--rosa)">${v.atr} atrasada${v.atr>1?'s':''}</span>`:''}</div></div></button>`).join('')
          || '<div class="nota">Nenhuma tarefa aberta.</div>',
          ['Todos os clientes', `abrirClientesAdmin()`]);
      }
      return gadCaixa('Clientes',`
      ${[['VF','VF Empreendimentos','3 tarefas · 1 aprovação no ar'],['GE','Geoville','2 tarefas · cliente parado'],['DA','Datastore','250 artes com a IA']]
        .map(c=>`<button class="gente" style="width:100%" onclick="toast('Filtra o dia pela ${c[1]}.')"><span class="av">${c[0]}</span><div class="c"><div style="font-size:12px">${c[1]}</div><div class="d" style="font-size:10px;color:var(--branco2)">${c[2]}</div></div></button>`).join('')}`,
      ['Todos os 9',`toast('Abre a lista de clientes.')`]); } },
  equipe:    { nome:'Equipe', html:()=>{
      if (window.REAL){
        iaGarante();
        return gadCaixa('Equipe', (equipeParaMim().map(p=>{
          const pn = p.name.split(' ')[0];
          const n = tasksReais.filter(t=>ehDe(t,p)).length;
          return `<button class="gente" style="width:100%" onclick="abrirChatCom('${p.name.replace(/'/g,'’')}')">${avatarImg(p.name,p.avatar_url,30)}<div class="c"><div style="font-size:12px">${pn}</div><div class="d" style="font-size:10px;color:var(--branco2)">${ehCliente() ? '<b>falar</b>' : `${n} tarefa${n===1?'':'s'} aberta${n===1?'':'s'} · <b>falar</b>`}</div>${iaDe(p) && !ehCliente() ? `<div style="font-size:10px;color:var(--branco2);margin-top:1px">${iaChip(p, 14)}</div>` : ''}</div></button>`;
        }).join('') || '<div class="nota">Equipe ainda carregando…</div>'),
        ['Ver a equipe', `abrirEquipe()`]);
      }
      return gadCaixa('Equipe',`
      ${[['JO','Joy','▶ rodando SD-0021 · 1h12'],['LU','Luana','respondeu na SD-0019'],['JU','Juan','LP do Ápice · pausada']]
        .map(x=>`<div class="gente"><span class="av">${x[0]}</span><div class="c"><div style="font-size:12px">${x[1]}</div><div class="d" style="font-size:10px;color:var(--branco2)">${x[2]}</div></div></div>`).join('')}`); } },
  relatorios:{ nome:'Termômetro da agência', admin:true, html:()=>{
      if (window.REAL){
        let cfg = 'status'; try { cfg = localStorage.getItem('sd_bi') || 'status'; } catch(e){}
        const por = {};
        tasksReais.forEach(t=>{
          const k = cfg==='cliente' ? (t.clients?.name||'SD')
            : cfg==='resp' ? (t.resp||'—')
            : cfg==='semana' ? (t.week||'SEM DATA')
            : (t.status ? rotStatus(t.status) : '—');
          por[k]=(por[k]||0)+1;
        });
        const rows = Object.entries(por).sort((a,b)=>b[1]-a[1]).slice(0,7);
        const mx = Math.max(...rows.map(r=>r[1]),1);
        const ROT = { status:'por status', cliente:'por cliente', resp:'por responsável', semana:'por semana' };
        return gadCaixa('Termômetro da agência',`
      <div style="display:flex;align-items:center;gap:8px;margin:0 0 9px">
        <span class="nota" style="margin:0;flex:1">${tasksReais.length} abertas · ${ROT[cfg]}</span>
        <button class="btn" style="min-height:30px;padding:4px 11px;font-size:10.5px" onclick="event.stopPropagation();configurarBI(event)">${icoMini('engrenagem',13)} configurar</button>
      </div>
      ${rows.map(([k,n])=>`
      <div style="display:flex;align-items:center;gap:9px;margin:6px 0">
        <span style="width:94px;font-size:10.5px;letter-spacing:.03em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:lowercase;flex-shrink:0">${k}</span>
        <span style="flex:1;height:10px;border-radius:6px;background:rgba(127,127,127,.16);overflow:hidden"><span style="display:block;height:100%;width:${Math.round(n/mx*100)}%;border-radius:6px;background:currentColor;opacity:.72"></span></span>
        <b style="width:26px;text-align:right;font-size:11.5px;font-variant-numeric:tabular-nums;flex-shrink:0">${n}</b>
      </div>`).join('')}`);
      }
      return gadCaixa('Aprovação de primeira',`
      <div class="mini-sem">${[52,61,58,74].map((v,i)=>`<div class="dia"><div class="bar" style="height:${v*0.6}px;background:rgba(255,255,255,.4)"></div>s${i+1}</div>`).join('')}</div>
      <div class="nota" style="margin:8px 0 0">74% na última semana · melhor mês do ano</div>`,
      ['Ver o termômetro',`toast('Abre o termômetro.')`]); } },
  anuncios:  { nome:'Campanhas', html:()=>htmlAnuncios() },
  escola:    { nome:'Escola Agêntica', admin:true, desktopTodos:true, html:()=>htmlEscola() },   // celular: só o admin, por enquanto; na tela grande todos veem (SD-3149 item 01)
  saude:     { nome:'Saúde da plataforma', admin:true, html:()=>htmlSaudeGad() },   // só o admin: relógios, zap e erros num olhar
  financeiro:{ nome:'PD Wallet', admin:true, html:()=>htmlFinanceiroGad() },   // só o admin: resumo Casa e Empresa; abre a Wallet completa
  seo:       { nome:'SEO', html:()=>htmlSeoGad() },   
  qr:        { nome:'QR Code', admin:true, html:()=>htmlQrGad() },   // equipe: QR dinâmicos (qrcode4.fun), os mais lidos; abre a ferramenta completa   // equipe: notas dos sites dos clientes; abre a ferramenta completa
  oficina:   { nome:'Saída de materiais', html:()=>htmlOficina() },
  estudio:   { nome:'Trabalho', html:()=>htmlEstudio() },
  ias:       { nome:'Inteligências de Catum', html:()=>htmlIAs() },
  publicacao:{ nome:'Social', html:()=>htmlPublicacao() },
};
// ============================================================================
// IA CERTA PRA PESSOA CERTA. Num time pequeno, duas pessoas com a mesma IA é
// perda: cada personagem tem um ofício. (1) Na escolha: se a IA já é de um
// colega, avisa e sugere outra pelo ofício da pessoa. (2) Uma semana depois:
// se as funções da pessoa não combinam com a IA e ela é repetida no time, a
// Gigi joga um verde — trocar ou ficar, a pessoa decide.
// ============================================================================
const FUNCAO_ARQUETIPO = { estrategia:'Estrategista', trafego:'Estrategista', webdev:'Estrategista', comercial:'Estrategista', prospeccao:'Estrategista',
  copy:'Criador', designer:'Criador', video:'Criador', som:'Criador', foto3d:'Criador', direcao:'Criador',
  producao:'Realizador', gestao_equipe:'Realizador', atendimento:'Conector', social:'Conector' };
const FUNCAO_ROTULO = { direcao:'Direção criativa', estrategia:'Estratégia / planejamento', atendimento:'Atendimento', producao:'Gestão de projetos / produção', copy:'Copywriter', designer:'Designer', video:'Motion / editor de vídeo', som:'Sound designer / locução', foto3d:'Fotografia / 3D', social:'Social media', trafego:'Tráfego pago / campanhas', webdev:'Web dev / sites e LPs', gestao_equipe:'Gestão de equipe', comercial:'Comercial / vendas', prospeccao:'Prospecção de clientes' };
// RODADA: com N personagens, ninguém repete enquanto houver um que ainda não foi de ninguém.
// Só quando todos já têm dono a rodada vira e cada um pode ter o segundo dono.
const IA_RESERVADAS = ['gigi','tumi'];
let meusGadgets = ['tarefas','minhaia','aprovacoes','cronograma'];
try { const g = JSON.parse(localStorage.getItem('sd_gadgets')||'null'); if (Array.isArray(g) && g.length) meusGadgets = g; } catch(e){}
meusGadgets = meusGadgets.filter(id => id !== 'banco');
   // o banco de mídia mora dentro do Estúdio, não na home
// Caixinha NOVA se apresenta sozinha, uma vez, pra quem guardou a área
// antes de ela existir (quem tirou de propósito não ganha de volta).
try {
  const visto = JSON.parse(localStorage.getItem('sd_gadgets_vistos')||'[]');
  for (const nova of ['minhaia','anuncios','publicacao','oficina','estudio','ias','saude','financeiro','seo','qr']) {
    if (!visto.includes(nova)) {
      if (!meusGadgets.includes(nova)) meusGadgets = [...meusGadgets, nova];
      visto.push(nova);
    }
  }
  const vistoTxt = JSON.stringify(visto);
  if (localStorage.getItem('sd_gadgets_vistos') !== vistoTxt) localStorage.setItem('sd_gadgets_vistos', vistoTxt);   // só grava se mudou: gravar a cada carga brigava com o servidor (prefs) e a página recarregava sem parar
} catch(e){}
// limpeza única: quem já tinha guardado a área perde só o que foi aposentado
try { if (!localStorage.getItem('sd_gad_mig_2')) {
  meusGadgets = meusGadgets.filter(id => !['rolando','conversas','financeiro'].includes(id));
  localStorage.setItem('sd_gadgets', JSON.stringify(meusGadgets)); localStorage.setItem('sd_gad_mig_2','1'); } } catch(e){}
try { if (!localStorage.getItem('sd_gad_mig_3')) {
  meusGadgets = meusGadgets.filter(id => id !== 'ia');
  localStorage.setItem('sd_gadgets', JSON.stringify(meusGadgets)); localStorage.setItem('sd_gad_mig_3','1'); } } catch(e){}
let pickerAberto = false;
const gadsAbertos = {};
const HIST_SD = [
  ['hoje','Resumo do dia, cliente por cliente'],
  ['ontem','Briefing do kit da Juju — aprovado'],
  ['sex','Geoville: 3 variações de headline'],
  ['qui','Fechamento do mês — números rápidos'],
];
let histAberto = false;
let histFixo = false;
 try { histFixo = localStorage.getItem('sd_hist_fixo') === '1'; } catch(e){}
// largura do painel de conversas: puxe a borda direita (só no desktop); fica guardada
let HIST_W = 344;
 try { const w = parseInt(localStorage.getItem('sd_hist_w')||'0',10); if (w >= 280) HIST_W = w; } catch(e){}
aplicarHistW();
window.addEventListener('resize', aplicarHistW);
(function(){
  const r = document.getElementById('histResize'); if (!r) return;
  r.addEventListener('pointerdown', e => {
    if (!ehDesk()) return;
    e.preventDefault(); r.setPointerCapture(e.pointerId);
    const p = document.getElementById('histPainel');
    r.classList.add('arr'); if (p) p.classList.add('arr');
    document.body.style.userSelect = 'none';
    const mexe = ev => { HIST_W = Math.round(ev.clientX); aplicarHistW(); };
    const solta = () => {
      r.classList.remove('arr'); if (p) p.classList.remove('arr'); document.body.style.userSelect = '';
      r.removeEventListener('pointermove', mexe); r.removeEventListener('pointerup', solta); r.removeEventListener('pointercancel', solta);
      try { localStorage.setItem('sd_hist_w', String(HIST_W)); } catch(e){}
    };
    r.addEventListener('pointermove', mexe); r.addEventListener('pointerup', solta); r.addEventListener('pointercancel', solta);
  });
  r.addEventListener('dblclick', () => { HIST_W = 344; aplicarHistW(); try { localStorage.setItem('sd_hist_w','344'); } catch(e){} });
})();
const ICONE_GAD = {
  vendas:'<rect x="2.5" y="17.5" width="14" height="3.6" rx="1.8"/><path d="M5 17.5v-4.5h6.5v4.5"/><path d="M5 13l1.4-3.4h3.2L11.5 13"/><path d="M10.5 12.5L13.5 5.5l5 2.2"/><path d="M18.5 7.7l-1 4.6"/><path d="M15.6 12.3h3.8l-.6 3.2h-2.8z"/><path d="M6.5 19.3h.01M9.5 19.3h.01M12.5 19.3h.01" stroke-width="1.8"/>',
  tarefas:'<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 12l2.4 2.4 4.6-5"/>',
  rolando:'<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.8"/>',
  zap:'<path d="M12 3.6a8.4 8.4 0 0 0-7.2 12.7L3.6 20.4l4.2-1.1A8.4 8.4 0 1 0 12 3.6z"/><path d="M9.3 8.7c.3-.5.7-.4 1-.1l.8 1.2c.2.3.1.6-.1.9l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.3-.3.6-.3.9-.1l1.2.8c.3.2.4.6.1 1-.5.9-1.5 1.3-2.5 1-2.7-.8-4.8-2.9-5.6-5.6-.2-.7-.1-1.3.1-1.8z"/>',
  conversas:'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H9l-4 4z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  ia:'<rect x="5" y="7" width="14" height="11" rx="2.5"/><path d="M12 4v3M9 12h.01M15 12h.01M9.5 15h5"/>',
  aprovacoes:'<path d="M7 11.5l3.2 3.2L17.5 7"/><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/>',
  cronograma:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  social:'<path d="M7 10v12"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>',
  clientes:'<path d="M4 20.5V5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5v15M14 9.5h4.5A1.5 1.5 0 0 1 20 11v9.5M4 20.5h16"/><path d="M7 8h2M7 11.5h2M7 15h2M16.5 13h1M16.5 16h1"/>',
  equipe:'<circle cx="12" cy="8" r="3.4"/><path d="M5 20c.6-4 3.4-6.2 7-6.2s6.4 2.2 7 6.2"/>',
  relatorios:'<path d="M4.5 19.5v-6M10 19.5V9M15.5 19.5v-9.5M21 19.5V5"/>',
  escola:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  banco:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/>',
  oficina:'<path d="M20.5 3.5c-4.5.3-8 2.2-10.3 5.3L7 12l5 5 3.2-3.2c3.1-2.3 5-5.8 5.3-10.3z"/><circle cx="14.5" cy="9.5" r="1.4"/><path d="M7 12 4.5 11.5l2-2.5M12 17l.5 2.5 2.5-2"/><path d="M5.5 18.5c-.8.8-1.2 2-1 3 1-.2 2.2-.6 3-1.4"/>',
  estudio:'<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-.8-.5-1.2-1-1.7-.5-.6-.6-1.5.5-1.5h1.8A4.7 4.7 0 0 0 20 11.3C20 6.7 16.4 3 12 3z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/><circle cx="8" cy="15" r="1.2"/>',
  ias:'<text x="12" y="16.6" text-anchor="middle" font-size="12.5" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,Helvetica,Arial,sans-serif" letter-spacing="-.3">IA</text>',
  anuncios:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M22.5 11.4 22.3 11.3 21.4 11.3 21.2 11.4 19.9 11.5 19.6 11.7 19.6 12.1 19.9 12.3 20.1 12.3 20.2 12.2 21.1 12.2 21.2 12.1 22.0 12.1 22.1 12.0 22.3 12.0 22.5 11.8zM20.8 9.0 20.5 8.7 20.1 8.7 19.5 9.1 19.3 9.1 19.0 9.4 19.0 9.7 19.1 9.9 19.5 9.9 19.6 9.8 19.9 9.8 20.4 9.5 20.8 9.1zM20.3 5.9 20.0 5.6 19.8 5.6 19.4 6.0 19.3 6.0 19.0 6.2 18.5 6.5 18.2 6.9 18.0 6.9 17.6 7.3 17.7 7.6 18.1 7.8 18.5 7.5 18.9 7.2 19.0 7.2 19.3 6.9 19.8 6.7 20.3 6.2zM17.4 4.3 17.0 4.3 16.0 5.3 16.0 5.5 16.3 5.8 16.6 5.8 17.6 4.8 17.6 4.4zM10.5 3.2 10.3 3.3 10.0 3.3 9.6 3.9 9.6 4.4 9.5 4.6 9.5 4.9 9.4 5.0 9.4 5.3 9.3 5.4 9.3 5.7 9.1 5.8 9.1 6.0 9.0 6.2 8.9 6.8 8.6 7.1 8.6 7.4 7.5 9.6 7.3 9.8 7.3 10.0 7.0 10.2 7.0 10.3 6.8 10.6 6.5 11.1 6.1 11.6 6.1 11.7 4.2 13.5 4.2 13.8 4.3 14.0 4.6 14.3 4.8 14.8 5.2 15.1 5.4 15.6 5.8 16.0 5.8 16.1 6.1 16.4 6.3 16.9 6.7 17.2 6.7 17.4 6.9 17.6 6.9 17.8 5.5 18.9 5.2 19.0 5.0 19.0 4.9 19.2 4.2 19.2 4.1 19.0 3.8 19.0 3.5 18.9 2.7 18.1 2.3 17.4 2.3 16.4 2.4 16.2 2.4 16.0 2.6 15.8 3.3 15.1 3.4 15.1 3.8 14.7 3.9 14.4 3.7 14.1 3.4 14.1 3.1 14.2 2.2 14.9 1.9 15.4 1.6 15.9 1.6 16.2 1.5 16.4 1.5 17.4 1.6 17.5 1.6 17.7 1.9 18.2 2.1 18.5 2.4 19.0 2.8 19.4 2.9 19.4 3.4 19.7 3.6 19.7 3.8 19.9 4.2 19.9 4.4 20.0 4.6 20.0 4.7 19.9 5.2 19.9 5.4 19.7 5.6 19.7 5.8 19.6 7.3 18.5 7.6 18.5 9.9 20.8 9.9 20.9 9.4 21.2 9.0 21.4 8.8 21.1 8.7 21.1 7.0 19.9 6.6 19.9 6.4 20.1 6.4 20.4 6.8 20.8 7.0 20.8 7.2 21.1 7.3 21.1 9.0 22.3 9.4 22.2 10.2 21.6 10.6 21.3 10.9 21.0 10.9 20.7 8.3 18.1 8.4 17.9 9.2 17.5 9.4 17.5 9.8 17.3 10.0 17.3 10.2 17.1 10.4 17.1 10.5 17.0 10.8 17.0 11.3 16.8 12.1 16.7 12.2 16.5 12.9 16.5 13.0 16.4 13.7 16.4 13.8 16.3 15.4 16.3 15.5 16.2 15.7 16.3 17.9 16.3 18.0 16.4 18.9 16.4 19.1 16.3 19.4 15.9 19.4 15.4 19.3 15.1 19.1 14.9 18.8 14.4 18.4 14.0 18.2 13.5 17.8 13.2 17.8 13.0 17.6 12.8 17.3 12.3 16.7 11.6 17.1 10.8 17.1 9.5 17.0 9.4 17.0 9.1 16.8 8.9 16.6 8.6 16.3 8.1 15.4 7.3 15.2 7.3 15.1 7.2 14.7 7.2 14.6 7.1 14.1 7.1 14.0 7.2 13.7 7.2 13.1 6.5 12.9 6.0 12.5 5.7 12.5 5.5 12.3 5.3 12.0 4.8 11.7 4.4 11.7 4.3 11.4 4.1 11.2 3.6 10.9 3.3 10.6 3.3zM5.4 13.6 5.5 13.6 5.8 13.9 5.8 14.0 6.1 14.3 6.3 14.8 6.7 15.1 6.9 15.6 7.3 16.0 7.3 16.1 8.0 17.1 7.9 17.3 7.7 17.3 7.5 17.1 7.5 17.0 7.1 16.6 6.9 16.1 6.5 15.8 6.5 15.6 6.3 15.4 6.0 14.9 5.6 14.5 5.6 14.4 5.2 13.8zM14.4 7.9 14.7 7.9 15.2 8.2 16.0 9.0 16.3 9.5 16.3 9.7 16.4 9.8 16.4 10.5 16.2 10.6 15.9 10.3 15.9 10.2 15.5 9.8 15.5 9.7 15.2 9.5 15.0 9.0 14.6 8.6 14.6 8.5 14.3 8.0zM10.5 4.1 10.7 4.3 10.7 4.4 11.3 5.2 11.3 5.3 11.6 5.5 11.8 6.0 12.2 6.4 12.2 6.5 12.8 7.3 12.8 7.4 13.1 7.6 13.3 8.1 13.7 8.5 13.7 8.6 14.3 9.4 14.3 9.5 14.5 9.7 14.8 10.2 15.2 10.6 15.2 10.7 15.4 11.0 15.7 11.4 16.0 11.8 16.0 11.9 16.6 12.7 16.6 12.8 16.9 13.0 17.1 13.5 17.5 13.9 17.7 14.4 18.1 14.8 18.1 14.9 18.6 15.5 18.5 15.6 17.8 15.6 17.7 15.5 14.2 15.5 14.1 15.6 13.2 15.6 13.1 15.7 12.5 15.7 12.4 15.8 11.3 16.0 11.1 16.1 10.9 16.1 10.8 16.2 10.5 16.2 10.4 16.3 10.2 16.3 10.0 16.5 9.8 16.5 9.7 16.6 9.4 16.6 9.3 16.7 9.0 16.7 8.8 16.8 8.5 16.5 8.5 16.4 8.2 16.1 8.0 15.6 7.6 15.3 7.6 15.1 7.4 14.9 7.1 14.4 6.8 14.0 6.5 13.5 6.1 13.2 6.0 12.8 6.8 12.1 6.8 11.9 7.1 11.6 7.1 11.4 7.4 11.1 7.6 11.1 8.0 11.6 8.0 11.7 8.3 11.9 8.5 12.4 8.9 12.8 8.9 12.9 9.5 13.7 9.5 13.8 9.7 14.0 10.0 14.5 10.4 14.9 10.4 15.0 10.8 15.4 11.0 15.4 11.3 15.1 11.1 14.5 10.7 14.2 10.4 13.7 10.1 13.3 10.1 13.2 9.8 12.9 9.6 12.4 9.2 12.1 9.2 11.9 8.6 11.2 8.6 11.1 8.3 10.8 8.3 10.7 8.0 10.3 9.3 7.8 9.3 7.5 9.6 7.1 9.6 6.9 9.7 6.8 9.7 6.5 9.8 6.4 9.8 6.2 9.9 6.0 9.9 5.8 10.2 5.3 10.2 4.9 10.3 4.8 10.3 4.3zM15.6 1.7 15.2 1.7 15.0 1.8 14.7 2.7 14.4 3.0 14.0 4.0 14.1 4.4 14.3 4.4 14.6 4.4 14.7 4.2 15.0 3.6 15.2 3.3 15.7 2.3 15.7 1.8z"/>',
  publicacao:'<path d="M7 10v12"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>',
  financeiro:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 15h2"/>',
  seo:'<text x="12" y="15.8" text-anchor="middle" font-size="9.6" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,Helvetica,Arial,sans-serif" letter-spacing="-.2">SEO</text>',
  qr:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M13.5 13.5h3v3h-3zM20.5 13.5v.01M13.5 20.5h.01M17 20.5h3.5V17"/>',
};
const icoGad = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONE_GAD[id]||ICONE_GAD.tarefas}</svg>`;
// O quadradinho da SD mostra a CARINHA dela, com o mesmo canto arredondado
// da caixinha — não um ícone genérico. É ela ali, não um menu.
// O OVO. Antes de existir uma IA escolhida, o quadradinho não mostra
// um ícone genérico: mostra um ovo chocando. Ele pisca em três tempos
// — ovo, ovo rachado, passarinho — e é a única coisa na tela que chama
// sem gritar. Vira a carinha dela no instante em que ela nasce.
const OVO_SVG = `<svg class="ovo" viewBox="0 0 24 24" fill="none" stroke="currentColor"
   stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g class="ovo-1"><path d="M12 4.6c3.2 0 5.8 4.2 5.8 8.4 0 3.9-2.6 6.6-5.8 6.6s-5.8-2.7-5.8-6.6c0-4.2 2.6-8.4 5.8-8.4z"/></g>
  <g class="ovo-2"><path d="M12 4.6c3.2 0 5.8 4.2 5.8 8.4 0 .4 0 .8-.1 1.2M6.3 14.2c-.1-.4-.1-.8-.1-1.2 0-4.2 2.6-8.4 5.8-8.4"/>
    <path d="M6.3 12.6l2.5 1.7 2.1-1.7 2.1 1.7 2.1-1.7 2.5 1.6"/>
    <path d="M17.7 14.2c-.3 3.4-2.7 5.5-5.7 5.5s-5.4-2.1-5.7-5.5"/></g>
  <g class="ovo-3">
    <path d="M5.11 4.28 C5.06 4.37 4.9 4.42 4.86 4.78 C4.82 5.13 4.71 5.53 4.86 6.39 C5.01 7.25 5.37 8.97 5.77 9.94 C6.16 10.91 6.82 11.67 7.23 12.2 C7.63 12.73 7.74 12.78 8.2 13.12 C8.65 13.47 9.66 14 9.98 14.26 C10.29 14.52 10.07 14.61 10.09 14.67 C9.97 14.81 9.91 15.18 9.38 15.46 C8.85 15.74 7.68 16.16 6.9 16.35 C6.13 16.54 5.48 16.57 4.75 16.61 C4.02 16.65 2.91 16.6 2.54 16.6 C2.52 16.63 2.4 16.61 2.4 16.83 C2.4 17.04 2.45 17.49 2.54 17.9 C2.63 18.32 2.82 19 2.94 19.3 C3.06 19.6 3.12 19.62 3.26 19.69 C3.4 19.75 3.3 19.83 3.78 19.69 C4.27 19.54 5.42 19.03 6.15 18.79 C6.89 18.56 6.98 18.38 8.2 18.3 C9.41 18.23 12.37 18.36 13.47 18.33 C14.56 18.31 14.33 18.27 14.76 18.16 C15.19 18.06 15.66 17.9 16.05 17.72 C16.45 17.54 16.76 17.4 17.13 17.1 C17.5 16.81 17.82 16.66 18.26 15.97 C18.71 15.27 19.3 13.71 19.8 12.95 C20.3 12.2 20.98 11.88 21.28 11.45 C21.57 11.01 21.62 10.7 21.57 10.34 C21.52 9.98 21.19 9.57 20.97 9.29 C20.75 9.02 20.58 8.84 20.25 8.68 C19.91 8.52 19.37 8.34 18.96 8.34 C18.54 8.34 18.13 8.5 17.77 8.69 C17.41 8.89 17.13 9.15 16.8 9.51 C16.48 9.87 16.06 10.59 15.8 10.85 C15.55 11.11 15.34 11.03 15.25 11.06 C14.86 10.68 14.05 9.55 12.93 8.77 C11.81 7.99 9.65 7.06 8.52 6.37 C7.39 5.69 6.72 5 6.15 4.65 C5.58 4.3 5.28 4.34 5.11 4.28 Z"/>
    <circle cx="19.39" cy="10.48" r=".5" fill="currentColor" stroke="none"/></g>
</svg>`;
let nasceuAgora = false;
                 // o quadradinho faz a passagem com calma, uma vez
// =====================================================================
// FUNDO DO APP (celular): a pessoa escolhe um álbum no perfil e o fundo
// troca UMA vez por semana (ou fica fixo). Um dos álbuns é o da própria IA.
// =====================================================================
const semanaDoAno = (d = new Date()) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dia = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dia); const ini = new Date(Date.UTC(t.getUTCFullYear(),0,1)); return t.getUTCFullYear()*100 + Math.ceil(((t-ini)/864e5+1)/7); };
let _fundosRecarregou = false;
// =====================================================================
// A IA FALA O NOME: na 1ª abertura do dia, no login ou na volta de um turno,
// o avatar vira vídeo (pd/personagens/<id>/fala.mp4), diz o nome e volta à foto.
// Se o vídeo não existir, nada acontece — e tenta de novo na próxima abertura.
// =====================================================================
const TURNO_MS = 5 * 3600e3;
addEventListener('pagehide', marcarAtivo);
document.addEventListener('visibilitychange', () => { if (document.hidden) marcarAtivo(); else setTimeout(() => falarNome(), 600); });
// A largura de cada quadradinho fechado, guardada por id. Mora aqui fora
// de propósito: o renderBoard refaz o HTML do grid, e o que estivesse no
// elemento morreria junto — era isso que fazia a caixa encolher demais e
// depois estourar pra largura cheia ao fechar.
const larguraMini = {};
let _empRaf = 0;
let _empRO = null;
addEventListener('resize', () => empacotarLogo());
// No app (celular) o conjunto é FIXO: não dá para pôr nem tirar. Só o que importa no dia a dia.
const GADGETS_APP = ['tarefas','estudio','aprovacoes','social','publicacao','anuncios','minhaia','cronograma','zap','vendas','escola','financeiro'];
// HOME NA TELA GRANDE (SD-3149 item 01): dois blocos de quatro (2 colunas x 2 linhas) ao lado do personagem, e o bloco administrativo separado por uma linha fina.
// A ordem dentro de cada bloco é a leitura da esquerda para a direita: linha de cima, depois linha de baixo.
const GRUPOS_HOME = [
  { id:'digital',  ids:['anuncios','publicacao','seo','vendas'] },
  { id:'producao', ids:['estudio','oficina','aprovacoes','escola'] },
  { id:'admin',    admin:true, ids:['saude','financeiro','relatorios','qr'] },
];
let GRUPO_OUTROS = { id:'outros', ids:[], cols:1 };   // montado a cada desenho da Home: o que a pessoa colocou além dos atalhos fixos
const ATALHOS_HOME = () => GRUPOS_HOME.filter(g => !g.admin || aindaNao(() => ehAdmin(), false)).flatMap(g => g.ids);
document.addEventListener('scroll', e => { if (e.target && e.target.classList && e.target.classList.contains('board-rolo')) atualizarSetaBoard(); }, true);
addEventListener('resize', () => setTimeout(atualizarSetaBoard, 60));
// no celular, tocar fora da caixa aberta fecha a folha
document.addEventListener('pointerdown', e=>{
  if (ehDesk()) return;
  if (e.target.closest('.gad,.menu-ctx,.picker-pop,.picker-veu,.tarefa-cheia,#janela,.arte-view,.historico,.login-veu')) return;
  let mudou = false;
  Object.keys(gadsAbertos).forEach(k=>{ if (gadsAbertos[k]){ gadsAbertos[k]=false; mudou=true; } });
  if (mudou) renderBoard();
});
/* arrastar com ímã: segura (ou puxa) a aba, as outras dançam de lado, solta e ela gruda no lugar */
let _drag = null;
layoutChatDesk(false, true);
if (histFixo && ehDesk()){ histAberto = true; pintarHist(); }
matchMedia('(min-width:1000px)').addEventListener?.('change', ()=>{ if (vTarefas==='fechada') vTarefas='aberta'; render(); });
vTarefas = 'aberta';
// =====================================================================
// CONJUNTO DO CANTO SUPERIOR DIREITO — um só, igual na frente e no verso.
// Fica FORA do mundo que gira: não muda de lugar nem de cara ao virar.
// Cada botão sabe em que lado está e chama a coisa certa.
// =====================================================================
const noVersoAgora = () => $('#mundo')?.classList.contains('virado');
const frameVerso = () => { try { return $('#appFrame')?.contentWindow || null; } catch(e){ return null; } };
const ITENS_ADMIN = [['admin','Painel'],['clientes','Clientes']];
   // Saúde mora dentro do Painel; Intensivo virou a Escola das IAs
const ITENS_TOPO = [['feed','Escola Agêntica'],['kanban','Funil'],['lista','Lista'],['gantt','Fluxo'],['mural','Mural'],['fila','Redes sociais']];
const MC_ICO = {feed:'<path d="M3 11 12 3l9 8v10H3z"/>',kanban:'<rect x="3" y="3" width="7" height="18" rx="1.5"/><rect x="14" y="3" width="7" height="11" rx="1.5"/>',
  lista:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',gantt:'<path d="M4 6h10M8 12h12M6 18h9"/>',
  mural:'<path d="M12 17v5M8 3h8l-1 7 3 3v4H6v-4l3-3z"/>',fila:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  admin:'<circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.2 4.2l2.8 2.8M17 17l2.8 2.8M1 12h4M19 12h4"/>',
  clientes:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
  saude:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',intensivo:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'};
// Sala de aula (admin): abre por cima da tela atual, sem virar nem navegar
let VEN = { dados:null, em:0, carregando:false };
window.addEventListener('popstate', () => { if (document.documentElement.classList.contains('app-movel')) fecharAppMovel(true); });
// o conjunto se alinha, na vertical, com as abas do app (Feed, Kanban…) — nos dois lados, no mesmo ponto
let _clTop = null;
setInterval(() => { if (!document.hidden) alinharConjunto(); }, 900);
setInterval(()=>{ if (document.hidden) return; try{ $('#clAdmin')?.classList.toggle('tem', !!$('#clBadge')?.classList.contains('on')); }catch(e){} }, 1500);
document.addEventListener('click', e => { if (!e.target.closest('#clMenu,#clAdmin')) $('#clMenu')?.classList.remove('on'); });
let _clSel = -1, _clAch = [];
setInterval(()=>{ if (!document.hidden) clBadgeAtualiza(); }, 2500);
document.addEventListener('click', e => { if (!e.target.closest('#clBusca,#clRes')) { const b = $('#clBusca'); if (b && b.classList.contains('aberta')) clFecharBusca(); } });
try { if (localStorage.getItem('sd_tema') === 'dia' && !(window.matchMedia && matchMedia('(max-width:700px)').matches)) document.documentElement.classList.add('dia'); } catch(e){}
pintarBtnTema();
// =====================================================================
// O SOM DA CASA — a SD responde e você ouve, mesmo de olho em outra aba.
// Tom gerado na hora (WebAudio): nenhum arquivo, nenhuma requisição.
// =====================================================================
let somLigado = true;
 try { somLigado = localStorage.getItem('sd_som') !== '0'; } catch(e){}
let _ac = null;
// o iOS só deixa tocar depois de um toque: o primeiro toque na tela destranca
document.addEventListener('pointerdown', ()=>acordarSom(), { once:true, passive:true });
setTimeout(pintarSom,0);
 document.addEventListener('DOMContentLoaded',pintarSom);
// =====================================================================
// TROCAR A CARINHA — segure o avatar da SD (meio segundo) e escolha.
// A lista vem da pasta /avatares do servidor, não de código: carinha
// nova é arquivo novo na pasta, mais nada.
// =====================================================================
let _segurar = null, _avCache = null;
document.addEventListener('pointerdown', e=>{
  const alvo = e.target.closest('.av-sd'); if (!alvo) return;
  clearTimeout(_segurar);
  _segurar = setTimeout(()=>{ _segurar=null; if (navigator.vibrate) navigator.vibrate(12); abrirCarinhas(); }, 480);
}, true);
['pointerup','pointercancel','pointermove','scroll'].forEach(ev =>
  document.addEventListener(ev, ()=>{ clearTimeout(_segurar); _segurar=null; }, true));
// segurar uma carinha SUA dentro da grade = apagar
document.addEventListener('pointerdown', e=>{
  const b = e.target.closest('.av-op[data-minha="1"]'); if (!b) return;
  const t = setTimeout(async ()=>{
    if (!confirm('Apagar essa carinha?')) return;
    try {
      const { data:{ session } } = await sbR.auth.getSession();
      await fetch('/avatares.php', { method:'POST',
        headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+session.access_token },
        body: JSON.stringify({ acao:'apagar', arquivo: b.dataset.arq }) });
      if (avatarIA.includes(b.dataset.arq)) escolherCarinha('');
      _avCache = null; pintarCarinhas(true);
    } catch(err){ toast('Não consegui apagar.'); }
  }, 620);
  const limpa = ()=>{ clearTimeout(t); ['pointerup','pointerleave','pointercancel'].forEach(x=>b.removeEventListener(x,limpa)); };
  ['pointerup','pointerleave','pointercancel'].forEach(x=>b.addEventListener(x,limpa));
}, true);
// =====================================================================
// NOSSO JEITO DE TRABALHAR — a configuração da parceria
//
// Quatro pilares em cima, com mais e menos. Embaixo, o ajuste fino:
// as 32 perguntas com a intensidade de cada uma. Os dois lados são a
// MESMA coisa vista de longe e de perto — mexer num mexe no outro.
//
// A régua vem do cânone (pd/questionario.json), não daqui: fórmula
// 25 × (média − 1), faixa mista 40–60. Se o questionário mudar de
// versão, esta tela acompanha sem precisar de remendo.
// =====================================================================
let QUEST = null, UNIVERSO = null;
// O cânone dos personagens carregava só quando alguém abria o seletor —
// então, depois de recarregar, a IA escolhida voltava a ser ovo e a se
// chamar "SD". Agora carrega no começo, uma vez, e todo mundo usa o mesmo.
let _universoPromessa = null;
let jeito = { respostas:{}, diretas:{}, versao:'', confirmado:false, em:null };
try { const g = JSON.parse(localStorage.getItem('pd_jeito')||'null'); if (g) jeito = Object.assign(jeito, g); } catch(e){}
setTimeout(() => { garantirUniverso().then(() => { try { render(); } catch(e){} }).catch(()=>{}); carregarSemanas(); }, 0);
const PILAR = {
  interaction:    { nome:'Como pensamos junto',  esq:'sozinho primeiro',   dir:'conversando' },
  starting_point: { nome:'Por onde começar',     esq:'exemplo concreto',   dir:'visão geral' },
  support_style:  { nome:'Como me falar',        esq:'direto ao ponto',    dir:'contexto antes' },
  planning:       { nome:'Como tocar o trabalho',esq:'marcos combinados',  dir:'ajustando no caminho' },
};
// =====================================================================
// A IA MORA NO PERFIL, NÃO NO APARELHO
// Uma linha por pessoa em pd_jeito. É de lá que a IA lê como atuar com
// quem está falando. Antes, o app gravava numa tabela que não existia e
// engolia o erro — cada aparelho tinha uma IA, e a IA não via nenhuma.
// REGRA DE OURO: nunca empurrar pro servidor antes de ter LIDO dele.
// Um aparelho novo, vazio, apagaria a configuração feita no outro.
// =====================================================================
const syncJeito = { estado:'local', erro:'', timer:null, carregado:false };
// =====================================================================
// PONTODOT SCHOOL FOR AI — a janela que o ovo abre
// O ovo continua pequeno e piscando no quadradinho; quem clica nele
// recebe o convite da escola. As cenas são ficção do universo de Catum:
// apresentam a escola, não comprovam curso nem diploma de ninguém.
//
// As capas vêm da pasta "capas pontodot" no Drive (o GPT alimenta toda
// semana) via /pd-imagens.php. Sem rede ou sem Ponte, valem as 3 cenas
// embutidas no site — a janela nunca abre sem imagem.
// =====================================================================
const PD_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="171.7 331.0 1569.3 448.6" class="esc-logo" role="img" aria-label="pontodot — A School for AI"><g fill="currentColor"><path d="M231,417.2v28.2h0.8c7.4-12,16.7-20.6,28-26c11.3-5.4,23.8-8.1,37.3-8.1c17.3,0,32.1,3.3,44.6,9.8 c12.4,6.5,22.8,15.2,31,26c8.2,10.8,14.3,23.4,18.2,37.8c4,14.4,5.9,29.4,5.9,45c0,14.8-2,29-5.9,42.7c-4,13.7-10,25.8-18,36.3 c-8.1,10.5-18.1,18.9-30.1,25.2c-12,6.3-26.1,9.4-42.2,9.4c-13.6,0-26.1-2.8-37.6-8.3s-20.9-13.7-28.2-24.5h-0.8v104.6h-60.3 V417.2H231z M309.3,592.2c6.6-4,12-9.2,16.1-15.6c4.1-6.4,7-13.9,8.7-22.4s2.5-17.2,2.5-26c0-8.8-0.9-17.5-2.8-26 c-1.8-8.5-4.9-16.1-9.1-22.8c-4.2-6.7-9.7-12.1-16.3-16.2c-6.7-4.1-14.8-6.2-24.4-6.2c-9.9,0-18.2,2.1-24.8,6.2 c-6.6,4.1-12,9.5-16.1,16c-4.1,6.5-7,14.1-8.7,22.6c-1.7,8.5-2.5,17.4-2.5,26.5c0,8.8,0.9,17.5,2.8,26c1.8,8.5,4.8,16,8.9,22.4 c4.1,6.4,9.5,11.6,16.3,15.6c6.8,4,15,6,24.6,6C294.3,598.2,302.6,596.2,309.3,592.2z"/><path d="M397.7,479.7c5.4-14.4,13-26.6,22.9-36.7c9.9-10.1,21.8-17.9,35.6-23.5c13.9-5.5,29.4-8.3,46.7-8.3 c17.3,0,32.9,2.8,46.9,8.3c14,5.5,26,13.4,35.9,23.5c9.9,10.1,17.5,22.3,22.9,36.7c5.4,14.4,8.1,30.4,8.1,48 c0,17.6-2.7,33.6-8.1,47.8c-5.4,14.2-13,26.4-22.9,36.5c-9.9,10.1-21.9,17.9-35.9,23.3c-14,5.4-29.6,8.1-46.9,8.1 c-17.3,0-32.8-2.7-46.7-8.1c-13.9-5.4-25.7-13.2-35.6-23.3c-9.9-10.1-17.5-22.3-22.9-36.5c-5.4-14.2-8.1-30.2-8.1-47.8 C389.7,510.1,392.3,494.1,397.7,479.7z M452.5,553.6c1.7,8.4,4.6,15.9,8.7,22.6c4.1,6.7,9.5,12,16.3,16c6.8,4,15.3,6,25.5,6 c10.2,0,18.7-2,25.7-6c6.9-4,12.4-9.3,16.5-16c4.1-6.7,7-14.2,8.7-22.6c1.7-8.4,2.5-17,2.5-25.8c0-8.8-0.8-17.5-2.5-26 c-1.7-8.5-4.6-16.1-8.7-22.6c-4.1-6.5-9.6-11.9-16.5-16c-6.9-4.1-15.5-6.2-25.7-6.2c-10.2,0-18.7,2.1-25.5,6.2 c-6.8,4.1-12.2,9.5-16.3,16c-4.1,6.5-7,14.1-8.7,22.6c-1.7,8.5-2.5,17.2-2.5,26C449.9,536.6,450.8,545.2,452.5,553.6z"/><path d="M676.5,417.2v30.7h1.3c7.6-12.8,17.5-22.1,29.7-28c12.2-5.8,24.6-8.7,37.3-8.7c16.1,0,29.3,2.2,39.7,6.6 c10.3,4.4,18.5,10.5,24.4,18.4c5.9,7.8,10.1,17.4,12.5,28.6c2.4,11.2,3.6,23.7,3.6,37.3v135.7h-60.3V513.2 c0-18.2-2.8-31.8-8.5-40.8c-5.7-9-15.7-13.4-30.1-13.4c-16.4,0-28.3,4.9-35.6,14.7c-7.4,9.8-11,26-11,48.4v115.7h-60.3V417.2 H676.5z"/><path d="M954.9,417.2v40.5h-44.1V567c0,10.2,1.7,17.1,5.1,20.5c3.4,3.4,10.2,5.1,20.4,5.1c3.4,0,6.6-0.1,9.8-0.4 c3.1-0.3,6.1-0.7,8.9-1.3v46.9c-5.1,0.9-10.8,1.4-17,1.7c-6.2,0.3-12.3,0.4-18.2,0.4c-9.3,0-18.2-0.6-26.5-1.9 c-8.3-1.3-15.7-3.8-22.1-7.5c-6.4-3.7-11.4-9-15.1-15.8c-3.7-6.8-5.5-15.8-5.5-26.9V457.7H814v-40.5h36.5V351h60.3v66.2H954.9z"/><path d="M948.5,479.7c5.4-14.4,13-26.6,22.9-36.7c9.9-10.1,21.8-17.9,35.6-23.5c13.9-5.5,29.4-8.3,46.7-8.3 c17.3,0,32.9,2.8,46.9,8.3c14,5.5,26,13.4,35.9,23.5c9.9,10.1,17.5,22.3,22.9,36.7c5.4,14.4,8.1,30.4,8.1,48 c0,17.6-2.7,33.6-8.1,47.8c-5.4,14.2-13,26.4-22.9,36.5c-9.9,10.1-21.9,17.9-35.9,23.3c-14,5.4-29.6,8.1-46.9,8.1 c-17.3,0-32.8-2.7-46.7-8.1c-13.9-5.4-25.7-13.2-35.6-23.3c-9.9-10.1-17.5-22.3-22.9-36.5c-5.4-14.2-8.1-30.2-8.1-47.8 C940.4,510.1,943.1,494.1,948.5,479.7z M1003.2,553.6c1.7,8.4,4.6,15.9,8.7,22.6c4.1,6.7,9.5,12,16.3,16c6.8,4,15.3,6,25.5,6 c10.2,0,18.7-2,25.7-6c6.9-4,12.4-9.3,16.5-16c4.1-6.7,7-14.2,8.7-22.6c1.7-8.4,2.5-17,2.5-25.8c0-8.8-0.8-17.5-2.5-26 c-1.7-8.5-4.6-16.1-8.7-22.6c-4.1-6.5-9.6-11.9-16.5-16c-6.9-4.1-15.5-6.2-25.7-6.2c-10.2,0-18.7,2.1-25.5,6.2 c-6.8,4.1-12.2,9.5-16.3,16c-4.1,6.5-7,14.1-8.7,22.6c-1.7,8.5-2.5,17.2-2.5,26C1000.7,536.6,1001.5,545.2,1003.2,553.6z"/><path d="M1325.7,609.7c-7.1,12-16.3,20.6-27.8,25.8s-24.4,7.9-38.8,7.9c-16.4,0-30.8-3.2-43.3-9.6 c-12.5-6.4-22.7-15.1-30.8-26c-8.1-11-14.1-23.5-18.2-37.8c-4.1-14.2-6.2-29-6.2-44.4c0-14.8,2-29.1,6.2-42.9 c4.1-13.8,10.2-26,18.2-36.5c8.1-10.5,18.2-19,30.3-25.4c12.2-6.4,26.3-9.6,42.4-9.6c13,0,25.4,2.8,37.1,8.3 c11.7,5.5,21,13.7,27.8,24.5h0.8v-111h60.3v304.7h-57.3v-28.2H1325.7z M1323.2,500.6c-1.7-8.4-4.6-15.8-8.7-22.2 c-4.1-6.4-9.4-11.6-15.9-15.6c-6.5-4-14.7-6-24.6-6c-9.9,0-18.2,2-25,6c-6.8,4-12.2,9.2-16.3,15.8c-4.1,6.5-7.1,14-8.9,22.4 c-1.8,8.4-2.8,17.1-2.8,26.2c0,8.5,1,17.1,3,25.6c2,8.5,5.2,16.2,9.5,22.8c4.4,6.7,9.9,12.1,16.5,16.2c6.6,4.1,14.6,6.2,24,6.2 c9.9,0,18.2-2,24.8-6c6.6-4,11.9-9.3,15.9-16c4-6.7,6.8-14.3,8.5-22.8c1.7-8.5,2.5-17.4,2.5-26.5 C1325.7,517.8,1324.9,509,1323.2,500.6z"/><path d="M1394,479.7c5.4-14.4,13-26.6,22.9-36.7c9.9-10.1,21.8-17.9,35.6-23.5c13.9-5.5,29.4-8.3,46.7-8.3 c17.3,0,32.9,2.8,46.9,8.3c14,5.5,26,13.4,35.9,23.5c9.9,10.1,17.5,22.3,22.9,36.7c5.4,14.4,8.1,30.4,8.1,48 c0,17.6-2.7,33.6-8.1,47.8c-5.4,14.2-13,26.4-22.9,36.5c-9.9,10.1-21.9,17.9-35.9,23.3c-14,5.4-29.6,8.1-46.9,8.1 c-17.3,0-32.8-2.7-46.7-8.1c-13.9-5.4-25.7-13.2-35.6-23.3c-9.9-10.1-17.5-22.3-22.9-36.5c-5.4-14.2-8.1-30.2-8.1-47.8 C1386,510.1,1388.7,494.1,1394,479.7z M1448.8,553.6c1.7,8.4,4.6,15.9,8.7,22.6c4.1,6.7,9.5,12,16.3,16c6.8,4,15.3,6,25.5,6 c10.2,0,18.7-2,25.7-6c6.9-4,12.4-9.3,16.5-16c4.1-6.7,7-14.2,8.7-22.6c1.7-8.4,2.5-17,2.5-25.8c0-8.8-0.8-17.5-2.5-26 c-1.7-8.5-4.6-16.1-8.7-22.6c-4.1-6.5-9.6-11.9-16.5-16c-6.9-4.1-15.5-6.2-25.7-6.2c-10.2,0-18.7,2.1-25.5,6.2 c-6.8,4.1-12.2,9.5-16.3,16c-4.1,6.5-7,14.1-8.7,22.6c-1.7,8.5-2.5,17.2-2.5,26C1446.2,536.6,1447.1,545.2,1448.8,553.6z"/><path d="M1736,417.2v40.5h-44.1V567c0,10.2,1.7,17.1,5.1,20.5c3.4,3.4,10.2,5.1,20.4,5.1c3.4,0,6.6-0.1,9.8-0.4 c3.1-0.3,6.1-0.7,8.9-1.3v46.9c-5.1,0.9-10.8,1.4-17,1.7c-6.2,0.3-12.3,0.4-18.2,0.4c-9.3,0-18.2-0.6-26.5-1.9 c-8.3-1.3-15.7-3.8-22.1-7.5c-6.4-3.7-11.4-9-15.1-15.8c-3.7-6.8-5.5-15.8-5.5-26.9V457.7h-36.5v-40.5h36.5V351h60.3v66.2H1736z"/><path d="M968.7,702.6h4.9l28.7,73.1h-4.8l-9.2-23.4h-34.8l-9.3,23.4h-4.8L968.7,702.6z M986.9,748.3L971.4,707h-0.2 L955,748.3H986.9z"/><path d="M1077.9,723.5c-0.1-3.1-0.8-5.9-2-8.2c-1.2-2.3-2.8-4.3-4.8-5.8c-2-1.6-4.5-2.7-7.3-3.5 c-2.8-0.8-5.9-1.2-9.2-1.2c-2,0-4.2,0.2-6.6,0.7c-2.3,0.5-4.5,1.3-6.5,2.5c-2,1.2-3.6,2.8-4.9,4.8c-1.3,2-1.9,4.5-1.9,7.5 c0,2.9,0.7,5.3,2.1,7.2c1.4,1.8,3.3,3.3,5.6,4.5c2.3,1.1,5,2,7.9,2.7c3,0.7,6,1.3,9.1,1.9c3.1,0.6,6.2,1.3,9.1,2.2 c3,0.9,5.6,2,7.9,3.5c2.3,1.5,4.2,3.4,5.6,5.7c1.4,2.4,2.1,5.3,2.1,8.9c0,3.8-0.8,7-2.4,9.6c-1.6,2.6-3.7,4.7-6.2,6.3 c-2.5,1.6-5.2,2.8-8.2,3.5c-3,0.7-5.9,1.1-8.7,1.1c-4.3,0-8.3-0.5-12-1.4c-3.7-0.9-7-2.4-9.8-4.5c-2.8-2.1-5-4.8-6.6-8 c-1.6-3.3-2.4-7.3-2.3-12h4.5c-0.2,4,0.4,7.4,1.7,10.2c1.4,2.8,3.2,5,5.6,6.8c2.4,1.8,5.2,3.1,8.5,3.8c3.3,0.8,6.7,1.2,10.3,1.2 c2.2,0,4.5-0.3,7-0.8c2.5-0.5,4.7-1.5,6.8-2.8c2.1-1.3,3.8-3,5.2-5.1c1.4-2.1,2.1-4.8,2.1-8c0-3.1-0.7-5.6-2.1-7.5 s-3.3-3.5-5.6-4.7c-2.3-1.2-5-2.1-7.9-2.9c-3-0.7-6-1.4-9.1-2c-3.1-0.6-6.1-1.3-9.1-2.1c-3-0.8-5.6-1.9-7.9-3.3 c-2.3-1.4-4.2-3.2-5.6-5.4c-1.4-2.2-2.1-5.1-2.1-8.5c0-3.5,0.7-6.5,2.2-9c1.5-2.5,3.4-4.5,5.7-6c2.3-1.5,5-2.7,7.9-3.4 c2.9-0.7,5.8-1.1,8.6-1.1c3.8,0,7.3,0.4,10.6,1.3c3.3,0.9,6.2,2.2,8.6,4c2.5,1.8,4.5,4.1,6,7c1.5,2.9,2.3,6.3,2.5,10.3H1077.9z"/><path d="M1089.2,739.1c0-5.3,0.8-10.3,2.3-15c1.6-4.7,3.8-8.7,6.8-12.2c3-3.4,6.6-6.2,10.9-8.1c4.3-2,9.2-3,14.6-3 c4.3,0,8,0.6,11.1,1.7c3.1,1.1,5.7,2.5,7.9,4.2c2.1,1.7,3.9,3.5,5.2,5.5c1.4,2,2.4,3.8,3.1,5.6c0.7,1.7,1.2,3.2,1.5,4.5 c0.3,1.3,0.4,2,0.4,2.1h-4.5c-0.5-3.1-1.5-5.8-3-8.2c-1.5-2.4-3.4-4.5-5.6-6.2c-2.2-1.7-4.7-3-7.5-3.9c-2.7-0.9-5.6-1.3-8.7-1.3 c-4.7,0-9,0.9-12.7,2.8c-3.7,1.8-6.9,4.3-9.5,7.4c-2.6,3.1-4.5,6.7-5.9,10.9c-1.4,4.2-2,8.6-2,13.3s0.7,9.1,2,13.3 c1.4,4.2,3.3,7.8,5.9,10.9c2.6,3.1,5.7,5.6,9.5,7.4c3.7,1.8,8,2.8,12.7,2.8c3.5,0,6.8-0.7,9.9-2.2c3.1-1.5,5.8-3.4,8.1-5.8 c2.3-2.4,4.2-5.2,5.5-8.4c1.4-3.2,2.2-6.5,2.4-9.9h4.5c-0.4,4.4-1.5,8.4-3.2,12.1c-1.7,3.7-3.9,6.9-6.6,9.6 c-2.7,2.7-5.8,4.8-9.3,6.3c-3.5,1.5-7.3,2.3-11.3,2.3c-5.4,0-10.3-1-14.6-3c-4.3-2-7.9-4.7-10.9-8.1c-3-3.4-5.2-7.5-6.8-12.2 C1090,749.5,1089.2,744.5,1089.2,739.1z"/><path d="M1160.9,702.6h4.5v33.2h46.4v-33.2h4.5v73.1h-4.5v-36h-46.4v36h-4.5V702.6z"/><path d="M1292.3,739.1c0,5.3-0.8,10.3-2.3,15c-1.6,4.7-3.8,8.7-6.8,12.2c-3,3.4-6.6,6.2-10.8,8.1 c-4.3,2-9.1,3-14.6,3c-5.4,0-10.3-1-14.6-3c-4.3-2-7.9-4.7-10.9-8.1c-3-3.4-5.2-7.5-6.8-12.2c-1.6-4.7-2.3-9.7-2.3-15 s0.8-10.3,2.3-15c1.6-4.7,3.8-8.7,6.8-12.2c3-3.4,6.6-6.2,10.9-8.1c4.3-2,9.2-3,14.6-3c5.4,0,10.3,1,14.6,3 c4.3,2,7.9,4.7,10.8,8.1c3,3.4,5.2,7.5,6.8,12.2C1291.5,728.8,1292.3,733.8,1292.3,739.1z M1227.7,739.1c0,4.7,0.7,9.1,2,13.3 c1.4,4.2,3.3,7.8,5.9,10.9c2.6,3.1,5.7,5.6,9.5,7.4c3.7,1.8,8,2.8,12.7,2.8c4.7,0,9-0.9,12.7-2.8c3.7-1.8,6.8-4.3,9.4-7.4 c2.6-3.1,4.5-6.7,5.9-10.9c1.4-4.2,2-8.6,2-13.3s-0.7-9.1-2-13.3c-1.4-4.2-3.3-7.8-5.9-10.9c-2.6-3.1-5.7-5.6-9.4-7.4 c-3.7-1.8-7.9-2.8-12.7-2.8c-4.7,0-9,0.9-12.7,2.8c-3.7,1.8-6.9,4.3-9.5,7.4c-2.6,3.1-4.5,6.7-5.9,10.9 C1228.4,730,1227.7,734.4,1227.7,739.1z"/><path d="M1365.1,739.1c0,5.3-0.8,10.3-2.3,15c-1.6,4.7-3.8,8.7-6.8,12.2c-3,3.4-6.6,6.2-10.8,8.1 c-4.3,2-9.1,3-14.6,3c-5.4,0-10.3-1-14.6-3c-4.3-2-7.9-4.7-10.9-8.1c-3-3.4-5.2-7.5-6.8-12.2c-1.6-4.7-2.3-9.7-2.3-15 s0.8-10.3,2.3-15c1.6-4.7,3.8-8.7,6.8-12.2c3-3.4,6.6-6.2,10.9-8.1c4.3-2,9.2-3,14.6-3c5.4,0,10.3,1,14.6,3 c4.3,2,7.9,4.7,10.8,8.1c3,3.4,5.2,7.5,6.8,12.2C1364.3,728.8,1365.1,733.8,1365.1,739.1z M1300.4,739.1c0,4.7,0.7,9.1,2,13.3 c1.4,4.2,3.3,7.8,5.9,10.9c2.6,3.1,5.7,5.6,9.5,7.4c3.7,1.8,8,2.8,12.7,2.8c4.7,0,9-0.9,12.7-2.8c3.7-1.8,6.8-4.3,9.4-7.4 c2.6-3.1,4.5-6.7,5.9-10.9c1.4-4.2,2-8.6,2-13.3s-0.7-9.1-2-13.3c-1.4-4.2-3.3-7.8-5.9-10.9c-2.6-3.1-5.7-5.6-9.4-7.4 c-3.7-1.8-7.9-2.8-12.7-2.8c-4.7,0-9,0.9-12.7,2.8c-3.7,1.8-6.9,4.3-9.5,7.4c-2.6,3.1-4.5,6.7-5.9,10.9 C1301.1,730,1300.4,734.4,1300.4,739.1z"/><path d="M1372,702.6h4.5v69.2h41.2v3.9H1372V702.6z"/><path d="M1445.9,702.6h45.6v3.9h-41.1v29.3h37v3.9h-37v36h-4.5V702.6z"/><path d="M1561.3,739.1c0,5.3-0.8,10.3-2.3,15c-1.6,4.7-3.8,8.7-6.8,12.2c-3,3.4-6.6,6.2-10.8,8.1 c-4.3,2-9.1,3-14.6,3c-5.4,0-10.3-1-14.6-3c-4.3-2-7.9-4.7-10.9-8.1c-3-3.4-5.2-7.5-6.8-12.2c-1.6-4.7-2.3-9.7-2.3-15 s0.8-10.3,2.3-15c1.6-4.7,3.8-8.7,6.8-12.2c3-3.4,6.6-6.2,10.9-8.1c4.3-2,9.2-3,14.6-3c5.4,0,10.3,1,14.6,3 c4.3,2,7.9,4.7,10.8,8.1c3,3.4,5.2,7.5,6.8,12.2C1560.6,728.8,1561.3,733.8,1561.3,739.1z M1496.7,739.1c0,4.7,0.7,9.1,2,13.3 c1.4,4.2,3.3,7.8,5.9,10.9c2.6,3.1,5.7,5.6,9.5,7.4c3.7,1.8,8,2.8,12.7,2.8c4.7,0,9-0.9,12.7-2.8c3.7-1.8,6.8-4.3,9.4-7.4 c2.6-3.1,4.5-6.7,5.9-10.9c1.4-4.2,2-8.6,2-13.3s-0.7-9.1-2-13.3c-1.4-4.2-3.3-7.8-5.9-10.9c-2.6-3.1-5.7-5.6-9.4-7.4 c-3.7-1.8-7.9-2.8-12.7-2.8c-4.7,0-9,0.9-12.7,2.8c-3.7,1.8-6.9,4.3-9.5,7.4c-2.6,3.1-4.5,6.7-5.9,10.9 C1497.4,730,1496.7,734.4,1496.7,739.1z"/><path d="M1568.3,702.6h30.3c3.2,0,6.2,0.3,9,1c2.8,0.6,5.2,1.7,7.3,3.2c2.1,1.5,3.7,3.4,4.9,5.8 c1.2,2.4,1.8,5.4,1.8,8.9c0,4.9-1.4,9.1-4.1,12.4c-2.7,3.4-6.6,5.5-11.4,6.3v0.2c3.3,0.4,6,1.3,7.9,2.7c1.9,1.4,3.4,3,4.3,5 c0.9,2,1.6,4.2,1.8,6.6c0.3,2.4,0.4,4.8,0.4,7.2c0,1.4,0,2.8,0,4.2c0,1.4,0.1,2.6,0.2,3.8c0.1,1.2,0.4,2.3,0.7,3.3 c0.3,1,0.7,1.9,1.3,2.6h-5c-1-1.7-1.5-3.7-1.6-6c-0.1-2.3-0.2-4.7-0.2-7.1c0-2.5-0.1-4.9-0.3-7.3c-0.2-2.4-0.8-4.6-1.9-6.5 c-1.1-1.9-2.8-3.4-5.1-4.6c-2.3-1.2-5.6-1.7-9.9-1.7h-25.8v33.3h-4.5V702.6z M1598.6,738.5c2.6,0,5.1-0.3,7.4-1 c2.3-0.6,4.2-1.7,5.9-3c1.6-1.4,2.9-3.1,3.9-5.2c0.9-2.1,1.4-4.6,1.4-7.6c0-2.7-0.5-5.1-1.5-7c-1-1.9-2.4-3.5-4.1-4.8 c-1.7-1.2-3.7-2.1-5.9-2.7c-2.2-0.5-4.6-0.8-7-0.8h-25.8v32H1598.6z"/><path d="M1692.2,702.6l27.2,73.1h-16.6l-5.5-16.3h-27.2l-5.7,16.3h-16.1l27.5-73.1H1692.2z M1693.1,747.4l-9.2-26.8 h-0.2l-9.5,26.8H1693.1z"/><path d="M1739,702.6v73.1h-16v-73.1H1739z"/></g></svg>`;
const ESCOLA_LOCAL = [
  { id:'17lBPVnZWWm4xyb8-24-H1UPhduV8J2LD', nome:'Aula de emoções', base:'/pd/escola/capa-1-aula', foco:52,
    alt:'Ilustração da escola em Catum (ficção): alunos híbridos numa aula de emoções com a professora-garça.' },
  { id:'1pLqiTLPRcyB_SJOdM3JDgd4lSAZ_83xG', nome:'Jardim da vizinhança', base:'/pd/escola/capa-2-jardim', foco:42,
    alt:'Ilustração da escola em Catum (ficção): colegas híbridos cultivam um jardim juntos.' },
  { id:'1oKfIwDJdpBSQumSASeOtpshWi6SzqCGF', nome:'Formatura', base:'/pd/escola/capa-3-formatura', foco:50,
    alt:'Ilustração da escola em Catum (ficção): uma família de girafas-coelho comemora uma formatura.' },
];
const ETAPAS_ESCOLA = { conhecendo:'Conhecendo meu humano', formada:'Formação concluída' };
const escSt = { slides:[], i:0, timer:null, pausaManual:false, pausaHover:false, pausaFoco:false, reduzido:false,
              voltarPara:null, aberta:false, teclado:null, visivel:null };
let _escolaLista = null;
const escolaLocal = c => ({ id:c.id, nome:c.nome, alt:c.alt, foco:c.foco,
  src:`${c.base}-1800.jpg`, srcset:`${c.base}-1086.jpg 1086w, ${c.base}-1800.jpg 1800w` });
// =====================================================================
// O TESTE — uma frase por vez, régua de frequência, avança sozinho.
// Rápido de propósito: ler duas opções cansa, ler uma frase não.
// A conta é a do cânone; só a casca mudou.
// =====================================================================
let tst = { i:0, aberto:false };
// =====================================================================
// A FICHA DO PERSONAGEM — conhecer antes de escolher.
// Antes, clicar no avatar já fazia dele a sua IA, no susto. Agora o
// clique abre a ficha; "Escolher" pede confirmação; só o "Confirmar"
// muda alguma coisa. Avatar, fotos e história saem da MESMA pasta.
// =====================================================================
// A VIDA VIVA: o GPT solta a prova de vida da semana na pasta do Drive
// (personagens/<id>/vida-….jpg) e a foto troca sozinha. Sem foto viva
// (pasta vazia, Drive fora), vale a foto fixa do site — nunca buraco.
let IMG_VIVAS = null;
(function(){
  try { const v = JSON.parse(localStorage.getItem('pd_img_vivas3')||'null');
        if (v && Date.now() - v.em < 6*3600e3) IMG_VIVAS = v.p; } catch(e){}
  fetch('/pd-imagens.php?pasta=personagens').then(r=>r.json()).then(j=>{
    if (j && j.personagens && !Array.isArray(j.personagens)){
      IMG_VIVAS = j.personagens;
      try { localStorage.setItem('pd_img_vivas3', JSON.stringify({ em: Date.now(), p: IMG_VIVAS })); } catch(e){}
    }
  }).catch(()=>{});
})();
let fichaDe = { id:null, origem:null, confirmando:false };
// =====================================================================
// AVISOS NO CELULAR — a parte que faltava do push.
//
// A criptografia já existia no servidor. O que nunca existiu foi ISTO:
// o navegador se apresentando. Sem assinatura, o servidor manda recado
// pra ninguém — e a gente passou meses achando que o push estava quebrado.
// =====================================================================
let pushEstado = null;
// Na volta, reassina calado: assinatura expira sozinha e ninguém avisa.
// Só re-registra quem JÁ disse sim — não pede permissão do nada.
setTimeout(()=>{ try { if (window.REAL && Notification?.permission === 'granted') ligarAvisos(true); } catch(e){} }, 4000);
// ---------- toast ----------
let toastT;
if (window.visualViewport){
  visualViewport.addEventListener('resize', medirAltura);
  visualViewport.addEventListener('scroll', medirAltura);
}
window.addEventListener('orientationchange', ()=>setTimeout(medirAltura,120));
medirAltura();
render();
// ============================================================
// GO LIVE — o /novo/ ligado no SD de verdade (Supabase).
// Config idêntica à do app atual (js/supabase.js — chave publicável).
// Sem supabase (zip aberto local, CDN fora) → segue como demo.
// ============================================================
const SB_URL = 'https://ibkflplbraltewsjjsqm.supabase.co';
const SB_KEY = 'sb_publishable_M5Wws9n27ONN9JmG_qXbSg_e3U1xFxD';
const EDGE_IA = SB_URL + '/functions/v1/sd-ia';
let sbR = null, perfil = null, tasksReais = [], driveMap = {}, sessAbertas = {}, comentsReais = [], reunioesReais = [], PERFIS = [], setsReais = [], clientesReais = [];
// produto/conta de anúncio debaixo de um cliente usa SEMPRE o avatar do cliente
window.PD_PRODS = window.PD_PRODS || [];
window.REAL = false;
const LOGIN_CSS = `
.login-veu{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;
  background:rgba(5,6,5,.55);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.login-cx{width:min(380px,92vw);background:#E4E3DE;color:#1D1E22;border-radius:20px;padding:28px 26px 24px;
  box-shadow:0 30px 80px rgba(0,0,0,.5);display:flex;flex-direction:column;gap:12px}
.login-cx h2{margin:0;font-size:26px;font-weight:400;letter-spacing:-.01em}
.login-cx p{margin:-6px 0 4px;font-size:12px;color:rgba(29,30,34,.6)}
.login-cx input{border:.5px solid rgba(29,30,34,.35);border-radius:14px;padding:13px 15px;font-size:15px;
  background:#fff;color:#1D1E22;outline:none;width:100%}
.login-cx .btn-entrar{border-radius:14px;padding:13px;background:#1D1E22;color:#fff;font-size:14px;font-weight:500;width:100%;text-align:center;display:flex;justify-content:center;align-items:center;border:0;cursor:pointer}
.login-cx input{text-align:center}.login-cx .btn-sec{background:none;color:inherit;border:0;font:inherit;font-size:12.5px;opacity:.7;cursor:pointer;text-align:center;width:100%;padding:6px}
.login-err{font-size:12px;color:#DB2777;min-height:15px}
.login-legal{margin:10px 0 0;text-align:center;font-size:11px;line-height:1.6;opacity:.6}
.login-legal a{color:inherit}`;
// A Meta devolve aqui com ?meta=ok|erro|aviso&msg=… (era o app.html sozinho, sem o botão de virar)
(function retornoMeta(){
  try {
    const qs = new URLSearchParams(location.search); const m = qs.get('meta'); if (!m) return;
    const msgTudo = (qs.get('msg') || '').slice(0, 900), corte = msgTudo.indexOf(' · SEM ACESSO SEU');
    const msg = (corte >= 0 ? msgTudo.slice(0, corte) : msgTudo).slice(0, 240);
    const semAcesso = corte >= 0 ? msgTudo.slice(corte + 3).replace(/^SEM ACESSO SEU \(atribua você à Página no portfólio\):\s*/, '') : '';
    window._retornoMeta = { m, msg, semAcesso };
    history.replaceState({}, '', location.pathname + location.hash);
    setTimeout(() => toast(m === 'ok' ? 'Meta conectada — ' + msg : m === 'erro' ? 'A Meta não conectou: ' + msg : msg), 1500);
    if (semAcesso) setTimeout(() => { try { abrirJanela(`<div class="caixa invertida" style="padding:20px 18px 16px">
      <div style="display:flex;align-items:center;gap:12px"><h3 style="margin:0;flex:1;font-size:23px;font-weight:400">Páginas que a Meta não liberou pra você</h3>
        <button class="acao-cab" style="color:var(--branco)" onclick="fecharJanela()" aria-label="Fechar">✕</button></div>
      <div class="nota" style="margin:8px 0 10px;line-height:1.5">Estas Páginas existem nos seus portfólios, mas o seu login não administra nenhuma delas, por isso não entraram na plataforma:</div>
      ${semAcesso.split(';').map(x => `<div class="lead-campo"><b>${esc(x.trim())}</b></div>`).join('')}
      <div class="nota" style="margin:12px 0 0;line-height:1.5"><b>Como resolver:</b> business.facebook.com → escolha o portfólio → Configurações do negócio → Contas → Páginas → clique na Página → <b>Atribuir pessoas</b> → selecione você → ligue <b>Controle total</b> → Atribuir. Depois clique em ＋ Conectar contas de novo.</div></div>`, true); } catch(e){} }, 2600);
  } catch(e){}
})();
// ---- prefs por pessoa (profiles.prefs): espelho das chaves locais que são "do usuário" ----
const PREFS_CHAVES = ['sd_gadgets','sd_avatar_ia','sd_fundo','sd_fundo_off','sd_fundo_lista','sd_tema','sd_som','sd_hist_w','sd_hist_fixo','sd_filtro_tarefas','sd_filtro_aprov','sd_gadgets_vistos','sd_saudacao','sd_aviso_nao','sd_escola_add','sd_gad_mig_2','sd_gad_mig_3','sd_tela_aberta','sd_vistos','sd_bi','sd_fala_em','sd_recom_ia'];
let prefsServ = null, prefsT = 0;
// =====================================================================
// ROBÔ DO LOTE
// A IA escreveu TERMINEI → a tarefa fica "entregue". Com o Pontodot
// aberto aqui, este aparelho monta o lote (ou aplica a correção no lote
// que já existe) usando as MESMAS telas de quando se faz na mão, só que
// escondidas e sem clique. O servidor trava: um aparelho por tarefa.
// Na dúvida (peça sem par, nada mudou, erro) ele para e avisa alguém.
// =====================================================================
const ROBO = { rodando: false };
const fmtD = d => { if(!d) return 'sem data'; const [a,m,di] = d.slice(0,10).split('-'); return `${di}/${m}/${a.slice(2)}`; };
const hojeISO = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
const CAMPOS_V46 = 'id,action,project,status,resp,week,date_int,date_cli,obs,total_seconds,cover_url,client_id,product_id,tarefa_mae_id,prompt_ia,prompt_ia_em,clients(name),products(name)';
let CAMPOS_TAREFA = CAMPOS_V46 + ',batata,batata_em';
// migração v46 ainda não rodou? o site não pode morrer por causa disso
const CAMPOS_BASICOS = 'id,action,project,status,resp,week,date_int,date_cli,obs,total_seconds,cover_url,client_id,product_id,clients(name),products(name)';
// iconezinhos de traço fino (nada de emoji quebrado)
const ICO_MINI = {
  imagem:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20 16l-4.5-4.5L7 20"/>',
  compart:'<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8l7.2-4.2M8.4 13.2l7.2 4.2"/>',
  coracao:'<path d="M12 20s-7-4.6-9-9c-1.3-3 .9-6.4 4-6.4 2 0 3.4 1 4.4 2.6l.6 1 .6-1c1-1.6 2.4-2.6 4.4-2.6 3.1 0 5.3 3.4 4 6.4-2 4.4-9 9-9 9z"/>',
  lapis:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
  subir:'<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/><path d="M4 21h16"/>',
  externo:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M19 13v6a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5H11"/>',
  olho:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  pasta:'<path d="M3.5 7.5v10a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5h-7l-2-2.5H5a1.5 1.5 0 0 0-1.5 1.5z"/>',
  balao:'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H9l-4 4z"/>',
  engrenagem:'<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3 18 18M18 6l-1.7 1.7M7.7 16.3 6 18"/>',
};
const icoMini = (n,s=15) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px">${ICO_MINI[n]||''}</svg>`;
// ---- F5 não joga a pessoa para a home: volta para a tela do app onde ela estava ----
const _TELA = (function(){ try { const sv = JSON.parse(localStorage.getItem('sd_tela_atual')||'null');
  if (localStorage.getItem('sd_tela_aberta') === '1' && sv && sv.v && Date.now() - sv.t < 12*3600e3) return sv.v; } catch(e){} return null; })();
(function(){
  let _restaurando = !!_TELA;   // enquanto restaura, ninguém sobrescreve o "estava no app"
  const marca = () => { if (_restaurando) return; try { const ab = $('#mundo')?.classList.contains('virado') || document.documentElement.classList.contains('app-movel'); localStorage.setItem('sd_tela_aberta', ab ? '1' : '0'); } catch(e){} };
  const ligar = () => { try { const o = new MutationObserver(marca); const m = $('#mundo'); if (m) o.observe(m, { attributes:true, attributeFilter:['class'] }); o.observe(document.documentElement, { attributes:true, attributeFilter:['class'] }); } catch(e){} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(ligar, 4000)); else setTimeout(ligar, 4000);   // só depois da restauração
  if (!_TELA) return;
  let n = 0, aberto = false, mandou = false; const vistos = new WeakSet();
  // se a pessoa clicar/tocar/teclar (aqui ou dentro do app), ela manda: a restauração desiste da tela antiga
  const escuta = d => { try { if (!d || vistos.has(d)) return; vistos.add(d); ['pointerdown', 'keydown'].forEach(ev => d.addEventListener(ev, () => { mandou = true; }, true)); } catch(e){} };
  escuta(document);
  const tenta = () => {
    if (++n > 80) { _restaurando = false; return; }
    try {
      try { const fw0 = frameVerso(); if (fw0) escuta(fw0.document); } catch(e){}
      if (mandou) { _restaurando = false; return; }
      if (!perfil) return setTimeout(tenta, 400);
      if (!ehDesk()){
        if (versoMovelLiberado()) abrirAppMovel(_TELA);
        setTimeout(() => { _restaurando = false; }, 5000);
        return;
      }
      if (!versoLiberado()) return;
      if (!aberto){ aberto = true; if (!$('#mundo').classList.contains('virado')) virarJa(); }
      const w = frameVerso();
      if (w && typeof w.setView === 'function' && w.eval("!!document.getElementById('app') && document.getElementById('app').style.display !== 'none'")){
        w.setView(_TELA);
        // o app às vezes termina de carregar dados e se põe na tela inicial por cima: reafirma duas vezes
        [1500, 3500, 6000].forEach(ms => setTimeout(() => { try { if (mandou) return; const x = frameVerso(); if (x && x.eval('currentView') !== _TELA) x.setView(_TELA); } catch(e){} }, ms));
        setTimeout(() => { _restaurando = false; try { localStorage.setItem('sd_tela_aberta', '1'); } catch(e){} }, 7000);
        return;
      }
    } catch(e){}
    setTimeout(tenta, 400);
  };
  setTimeout(tenta, 800);
})();
// ações reais sobre a tarefa (status, responsável) — grava no banco
const STATUS_SD = ['BRIEFING','EM ANDAMENTO','ATENÇÃO','ALTERAÇÃO','BUCHA','DELEGADA','ENTREGUE'];
// Os códigos acima são internos. Para gente, vale o nome do FUNIL (igual ao app):
const ROT_STATUS = { 'BRIEFING':'Briefing', 'EM ANDAMENTO':'Em andamento', 'DELEGADA':'Com o cliente', 'ATENÇÃO':'Aprovado', 'ALTERAÇÃO':'Alteração', 'BUCHA':'Bucha', 'ENTREGUE':'Entregue' };
const rotStatus = s => ROT_STATUS[s] || String(s || '').toLowerCase();
window.rotStatus = rotStatus;
let EQUIPE = ['SERGIO','JOY','LUANA','JUAN'];
// ------- curtir e compartilhar (as mesmas tabelas do SD de sempre) -------
const coracaoSvg = on => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${on?'var(--rosa)':'none'}" stroke="${on?'var(--rosa)':'currentColor'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px">${ICO_MINI.coracao}</svg>`;
// ------- bloco PRODUÇÃO IA (Drive) — o mesmo da caixa antiga, vestido de novo -------
const DRIVE_ST_NOVO = {
  aguardando:['#64748b','pasta pronta'], produzir:['#2563EB','com a IA'], corrigir:['#DB2777','com a IA · correção'],
  entregue:['#16A34A','a IA entregou'], revisao:['#7C3AED','revisão interna'], liberado:['#D97706','com o cliente'],
  pausado:['#A16207','IA pausada'],
};
// Subir só a copy: popup igual ao de subir material, com o Excel padrão (modelo SD) -> lote de aprovação só de texto
window.addEventListener('message', ev => { try { const d = ev.data; if (d && d.tipo === 'copy-subida' && d.task && typeof carregarAprovacao === 'function') carregarAprovacao(d.task); } catch(e){} });
const b64Texto = s => { const u = new TextEncoder().encode(s); let bin='';
  for (let i=0;i<u.length;i+=8192) bin += String.fromCharCode(...u.subarray(i,i+8192)); return btoa(bin); };
// =====================================================================
// O MAESTRO — briefing em conversa normal vira PLANO; humano valida;
// a casa executa (tarefas encadeadas, GPT acionado, batata registrada).
// =====================================================================
const EDGE_MAESTRO = SB_URL + '/functions/v1/pd-maestro';
const MAESTRO_ICO = { gpt:'GPT', claude:'Claude', humano:'humano' };
// arrastar e soltar em qualquer lugar do SD
(function(){
  let n = 0;
  const veu = () => $('#soltaAqui');
  addEventListener('dragenter', e => { if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault(); n++; veu()?.classList.remove('oculto'); });
  addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
  addEventListener('dragleave', e => { if (--n <= 0){ n = 0; veu()?.classList.add('oculto'); } });
  addEventListener('drop', e => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault(); n = 0; veu()?.classList.add('oculto');
    if (!window.REAL){ toast('Entra na conta pra subir arquivo.'); return; }
    receberAnexos([...e.dataTransfer.files]);
  });
})();
bootReal();
setTimeout(function(){ try { if (sbR && perfil) carregarZapRecebidos(); } catch(e){} }, 4000);
// a caixinha Zap se apresenta uma vez pra admin; as mensagens novas chegam sozinhas (a cada 8 s)
setTimeout(function(){ try {
  if (!ehAdmin()) return;
  const visto = JSON.parse(localStorage.getItem('sd_gadgets_vistos')||'[]');
  if (!visto.includes('zap')){ visto.push('zap'); localStorage.setItem('sd_gadgets_vistos', JSON.stringify(visto));
    if (!meusGadgets.includes('zap')){ meusGadgets = [...meusGadgets, 'zap']; salvarGadgets(); renderBoard(); } }
  carregarZap(true);
} catch(e){} }, 3500);
// a caixinha Vendas se apresenta uma vez pra quem tem a ferramenta liberada (admin sempre)
setTimeout(function(){ try {
  if (!gadLiberado(GADGETS.vendas)) return;
  const visto = JSON.parse(localStorage.getItem('sd_gadgets_vistos')||'[]');
  if (!visto.includes('vendas')){ visto.push('vendas'); localStorage.setItem('sd_gadgets_vistos', JSON.stringify(visto));
    if (!meusGadgets.includes('vendas')){ meusGadgets = [...meusGadgets, 'vendas']; salvarGadgets(); renderBoard(); } }
} catch(e){} }, 4200);
setInterval(function(){ try { if (sbR && perfil && !document.hidden) carregarZap(); } catch(e){} }, 20000);
setInterval(function(){ try { if (sbR && perfil && !document.hidden) carregarZapRecebidos(); } catch(e){} }, 60000);
setTimeout(ofiSonda, 6000);
 setInterval(() => { if (!document.hidden) ofiSonda(); }, 90000);

// Link direto para uma tela (hoje: pontodot.ai/conectar-ia). A intenção fica guardada durante o login e some da barra de endereço.
try { const mCv = /^#c=(pdc_[0-9a-f]{40})$/.exec(location.hash || ''); if (mCv) { sessionStorage.setItem('pd_convite', mCv[1]); sessionStorage.setItem('pd_abrir', 'ias'); history.replaceState(null, '', location.pathname + location.search); } } catch(e){}   // convite para conectar IA: o código vem depois do # (não vai a servidor nenhum no endereço)
try { const mAbrir = /[?&]abrir=(ias|campanhas)\b/.exec(location.search); if (mAbrir) { sessionStorage.setItem('pd_abrir', mAbrir[1]); history.replaceState(null, '', location.pathname + (/[?&]login=1/.test(location.search) ? '?login=1' : '')); } } catch(e){}

// Legenda própria da Pontodot nos atalhos da Home: aparece assim que o cursor passa, sem a dica nativa do navegador.
try { (() => {
  let el = null, alvo = null;
  const pega = e => (e.target && e.target.closest) ? e.target.closest('#boardGrid .gad-ico[data-dica]') : null;
  const fecha = () => { alvo = null; if (el) el.classList.remove('on'); };
  document.addEventListener('pointerover', e => {
    const b = pega(e); if (!b || b === alvo) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    alvo = b;
    if (!el){ el = document.createElement('div'); el.id = 'pdDica'; el.setAttribute('role', 'tooltip'); document.body.appendChild(el); }
    el.textContent = b.dataset.dica || '';
    const r = b.getBoundingClientRect(), w = el.offsetWidth;
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    el.style.top = (r.bottom + 8) + 'px';
    el.classList.add('on');
  });
  document.addEventListener('pointerout', e => { if (alvo && pega(e) === alvo && !(e.relatedTarget && alvo.contains(e.relatedTarget))) fecha(); });
  document.addEventListener('pointerdown', fecha, true);
  window.addEventListener('scroll', fecha, true);
})(); } catch(e){}
