/* Formas oficiais da PD · v921 */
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
const MC_ICO = {feed:'<path d="M3 11 12 3l9 8v10H3z"/>',kanban:'<rect x="3" y="3" width="7" height="18" rx="1.5"/><rect x="14" y="3" width="7" height="11" rx="1.5"/>',
  lista:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',gantt:'<path d="M4 6h10M8 12h12M6 18h9"/>',
  mural:'<path d="M12 17v5M8 3h8l-1 7 3 3v4H6v-4l3-3z"/>',fila:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  admin:'<circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.2 4.2l2.8 2.8M17 17l2.8 2.8M1 12h4M19 12h4"/>',
  clientes:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
  saude:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',intensivo:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'};
const CATUM = [
 {
  "id": "nix",
  "name": "Nix",
  "full_name": "Nix Ena",
  "profile_title": "Caçador de possibilidades",
  "bio": "Fotografa reflexos e transforma caminhos comuns em pequenas descobertas. Mora sobre uma galeria de Catum e sempre acha que o próximo desvio vai render uma boa história.",
  "school_course": "Curiosidade efetiva",
  "especialidade": "Criação · alternativas"
 },
 {
  "id": "kiro",
  "name": "Kiro",
  "full_name": "Kiro Vela",
  "profile_title": "Cartógrafo de ideias",
  "bio": "Desenha mapas de lugares onde ainda não esteve e cultiva uma floresta no apartamento. Gosta de entender como as peças se relacionam antes de começar.",
  "school_course": "Pergunta honesta",
  "especialidade": "Estratégia · revisão"
 },
 {
  "id": "brum",
  "name": "Brum",
  "full_name": "Brum Nara",
  "profile_title": "Construtor de constância",
  "bio": "Conserta bancos, frequenta o cinema de bairro e prepara pão nos dias de folga. Parece uma fortaleza andando, mas guarda todos os bilhetes de agradecimento.",
  "school_course": "Pedir ajuda",
  "especialidade": "Operação · planos e prazos"
 },
 {
  "id": "gigi",
  "name": "Gigi",
  "full_name": "Gigi Lila",
  "profile_title": "Anfitriã de encontros",
  "bio": "Produz encontros culturais e conhece o nome de quem cuida de cada esquina. Seu pescoço ajuda a enxergar de longe; sua curiosidade ajuda a chegar perto.",
  "school_course": "Convite gentil",
  "especialidade": "Atendimento · alinhamento"
 },
 {
  "id": "iro",
  "name": "Iro",
  "full_name": "Iro Yara",
  "profile_title": "Explorador de caminhos",
  "bio": "Escala paredes e inventa objetos que às vezes resolvem problemas que ninguém tinha. Seu estúdio cabe numa mochila e seu bom humor aparece nas tentativas.",
  "school_course": "Experimento simples",
  "especialidade": "Criação · testes de campanha"
 },
 {
  "id": "sago",
  "name": "Sago",
  "full_name": "Sago Oto",
  "profile_title": "Leitor de contextos",
  "bio": "Observa os ritmos da cidade enquanto a roupa gira na lavanderia. Escuta histórias até perceber o detalhe que muda a compreensão de tudo.",
  "school_course": "Raciocínio aberto",
  "especialidade": "Atendimento · briefing"
 },
 {
  "id": "taro",
  "name": "Taro",
  "full_name": "Taro Teca",
  "profile_title": "Inventor em movimento",
  "bio": "Monta pranchas, ajusta rodas e testa o resultado no skatepark. Prefere um primeiro protótipo funcionando a uma tarde inteira imaginando o perfeito.",
  "school_course": "Protótipo em grupo",
  "especialidade": "Operação · próxima ação"
 },
 {
  "id": "raku",
  "name": "Raku",
  "full_name": "Raku Sora",
  "profile_title": "Coreógrafa de acordos",
  "bio": "Organiza pequenos bailes nos terraços e percebe quando alguém ficou sem espaço na roda. Adora dançar, mas seus melhores encontros também têm pausas.",
  "school_course": "Perguntar primeiro",
  "especialidade": "Atendimento · feedback"
 },
 {
  "id": "zumi",
  "name": "Zumi",
  "full_name": "Zumi Zeno",
  "profile_title": "Faísca de ideias",
  "bio": "Joga basquete, inventa cantos de torcida e rabisca cartazes para eventos dos amigos. Quando se anima, as ideias chegam antes de terminar a frase.",
  "school_course": "Escuta e foco",
  "especialidade": "Conteúdo · conversa com cliente"
 },
 {
  "id": "oru",
  "name": "Oru",
  "full_name": "Oru Ora",
  "profile_title": "Curador de perspectivas",
  "bio": "Frequenta a biblioteca submersa e promove rodas de leitura em câmera lenta. Gosta de juntar visões diferentes sem apressar uma conclusão.",
  "school_course": "Conclusão visível",
  "especialidade": "Estratégia · síntese"
 },
 {
  "id": "koda",
  "name": "Koda",
  "full_name": "Koda Ken",
  "profile_title": "Guardião dos combinados",
  "bio": "Restaura luminárias e encontra os amigos em terraços depois do expediente. Gosta de cumprir o combinado e avisa cedo quando o vento muda.",
  "school_course": "Combinado transparente",
  "especialidade": "Gestão · riscos e combinados"
 },
 {
  "id": "tumi",
  "name": "Tumi",
  "full_name": "Tumi Tua",
  "profile_title": "Colecionador de conversas",
  "bio": "Percorre mercados e entrevista quem cozinha para os outros. Tem um bico curioso, um corpo que ocupa dois bancos e memória para receitas de família.",
  "school_course": "Ouvir até o fim",
  "especialidade": "Rede · conexões"
 },
 {
  "id": "nami",
  "name": "Nami",
  "full_name": "Nami Nera",
  "profile_title": "Tecelã de possibilidades",
  "bio": "Lê no metrô, faz colagens e combina materiais que parecem incompatíveis. Tem oito braços e está aprendendo que isso não obriga a começar oito coisas.",
  "school_course": "Limite criativo",
  "especialidade": "Páginas e sites · estrutura"
 },
 {
  "id": "sumi",
  "name": "Sumi",
  "full_name": "Sumi Sulo",
  "profile_title": "Arquiteto de sentidos",
  "bio": "Visita museus e desenha diagramas para explicar o que parece confuso. Adora conversar sobre uma ideia quando já encontrou as perguntas certas.",
  "school_course": "Exemplo concreto",
  "especialidade": "Mídia · resultados de anúncios"
 },
 {
  "id": "boku",
  "name": "Boku",
  "full_name": "Boku Boro",
  "profile_title": "Cuidador de projetos",
  "bio": "Cultiva flores e ajuda vizinhos a transportar o que parece impossível. Suas pinças enormes também conseguem escolher a haste mais delicada do mercado.",
  "school_course": "Ajuda dividida",
  "especialidade": "Operação · orçamento"
 },
 {
  "id": "muru",
  "name": "Muru",
  "full_name": "Muru Mara",
  "profile_title": "Companhia de travessia",
  "bio": "Nada cedo e escuta longas histórias sem disputar o centro da conversa. Prefere gestos simples e tem um talento especial para acolher quem acaba de chegar.",
  "school_course": "Voz própria",
  "especialidade": "Acompanhamento · ritmo"
 }
];
Object.assign(icons,{CircleCheck:ICONE_GAD.aprovacoes,Columns3:MC_ICO.kanban,CalendarDays:ICONE_GAD.cronograma,Layers:ICONE_GAD.tarefas,List:MC_ICO.lista,MessageCircle:ICONE_GAD.conversas,Activity:ICONE_GAD.oficina,UserRound:ICONE_GAD.equipe,Orbit:ICONE_GAD.ias,BriefcaseBusiness:ICONE_GAD.clientes,Wallet:ICONE_GAD.financeiro,Handshake:ICONE_GAD.vendas,BookOpen:ICONE_GAD.escola,Palette:ICONE_GAD.estudio});
