/* SIMM Brasil 2027 — o que muda sem mexer no resto da página.
   Venda: preencher checkoutUrl (ou consultaUrl) quando a oferta 2027 estiver aprovada. */
window.SIMM = {
  checkoutUrl: "https://datastore.com.br/produto/simm-brasil-2027-foco-no-foco/",          // ex.: "https://..."  -> botão "Comprar ingresso" vai direto para o checkout
  consultaUrl: null,          // ex.: link de WhatsApp aprovado -> botão "Consultar ingressos"
  vendaAbertura: "12 de dezembro de 2026",
  /* Filme oficial (Data-Store-Evento-web.mp4, retrospectiva SIMM 2026): fundo da abertura no computador e primeiro filme do bloco 2026. No celular só carrega sob demanda. */
  filme: { mp4: "img/retrospectiva-2026.mp4", hero: "img/retrospectiva-2026-hero.mp4", titulo: "Retrospectiva SIMM Brasil 2026" },
  /* Ordem dos três rostos: no computador, Marcus | Faro | Demarzo; no celular, Faro | Marcus | Demarzo. A lista de Convidados segue "lista". */
  ordem: {
    desktop: ["marcus-araujo", "rodrigo-faro", "marcelo-demarzo"],
    celular: ["rodrigo-faro", "marcus-araujo", "marcelo-demarzo"],
    lista:   ["rodrigo-faro", "marcus-araujo", "marcelo-demarzo"]
  },
  pessoas: [
    { id: "marcus-araujo", nome: "Marcus Araujo", tema: "Demanda imobiliária",
      frase: "Onde as famílias querem morar e o que conseguem comprar?",
      bio: "Anfitrião do SIMM, Marcus apresenta a leitura da Datastore sobre a demanda imobiliária para 2027." },
    { id: "rodrigo-faro", nome: "Rodrigo Faro", tema: "Produtividade e confiança",
      frase: "Como conquistar a atenção de quem está à sua frente?",
      bio: "Em conversa com Marcus, o apresentador leva a experiência dos palcos e da televisão para a venda de imóveis." },
    { id: "marcelo-demarzo", nome: "Prof. Marcelo Demarzo", tema: "Inteligência atencional",
      frase: "Como manter o foco em quem está falando com você?",
      bio: "Médico (USP/Unifesp), professor e pesquisador sênior, referência global em mindfulness e medicina do estilo de vida, com passagens pelas universidades de Oxford, Zaragoza e Melbourne. No SIMM Brasil 2027, compartilha como a atenção plena e a inteligência atencional se traduzem em mais foco, decisões melhores e menos desgaste no dia a dia de quem lidera e vende." }
  ],
  /* SIMMERS CONFIRMADOS: 10 fichas (palestrantes e painelistas), na ordem do site. Fonte: pasta "SIMM Brasil 2027 • Destaques e Simmers do site" (revisão 2).
     Foto de cada um: img/s/<id>-400.webp e -640.webp (quadrada). Destaques (retrato 4:5): img/d/<id>-720.webp e -1080.webp. "resto" = demais parágrafos da bio (o primeiro é a prévia). */
  simmers: [
  {
    "id": "rodrigo-faro",
    "nome": "Rodrigo Faro",
    "titulo": "Rodrigo Faro – Palestrante confirmado.",
    "credencial": "Apresentador de televisão e convidado especial do SIMM",
    "curto": "Rodrigo Faro – Apresentador de televisão e convidado especial do SIMM",
    "alt": "Retrato de Rodrigo Faro",
    "previa": "Rodrigo Faro tem mais de 40 anos de carreira nos palcos e na televisão brasileira.",
    "resto": [
      "Em conversa com Marcus Araujo no SIMM Brasil 2027, o apresentador leva uma pergunta do palco para a venda de imóveis. Como conquistar a atenção de quem está à sua frente e transformá-la em confiança?"
    ],
    "destaque": true,
    "ordemDestaque": 1
  },
  {
    "id": "marcus-araujo",
    "nome": "Marcus Araujo",
    "titulo": "Marcus Araujo – Palestrante confirmado.",
    "credencial": "Anfitrião do SIMM e fundador da Datastore",
    "curto": "Marcus Araujo – Anfitrião do SIMM e fundador da Datastore",
    "alt": "Retrato de Marcus Araujo",
    "previa": "Marcus Araujo é o anfitrião do SIMM. À frente da Datastore, estuda o mercado imobiliário brasileiro desde 1994, atingindo em 2026 a marca de R$ 1,5 trilhão em VGV imobiliário pesquisado.",
    "resto": [
      "Em Campinas, apresenta o que as pesquisas de demanda revelam sobre a distância entre o imóvel que uma família procura e o que ela consegue comprar. Essa diferença orienta decisões de quem escolhe onde lançar, o que construir e como vender."
    ],
    "destaque": true,
    "ordemDestaque": 2
  },
  {
    "id": "marcelo-demarzo",
    "nome": "Prof. Marcelo Demarzo",
    "titulo": "Prof. Marcelo Demarzo – Palestrante confirmado.",
    "credencial": "Médico e professor da Escola Paulista de Medicina da Unifesp",
    "curto": "Prof. Marcelo Demarzo – Médico e professor da Escola Paulista de Medicina da Unifesp",
    "alt": "Retrato de Prof. Marcelo Demarzo",
    "previa": "Marcelo Demarzo é médico (USP/Unifesp), professor e pesquisador sênior, referência global em mindfulness e medicina do estilo de vida, com passagens pelas universidades de Oxford, Zaragoza e Melbourne.",
    "resto": [
      "No SIMM Brasil 2027, compartilha como a atenção plena e a inteligência atencional se traduzem em mais foco, decisões melhores e menos desgaste no dia a dia de quem lidera e vende."
    ],
    "destaque": true,
    "ordemDestaque": 3
  },
  {
    "id": "simone-zavaschi",
    "nome": "Simone Zavaschi",
    "titulo": "Simone Zavaschi – Palestrante confirmada.",
    "credencial": "CEO da Conceito Empreendimentos",
    "curto": "Simone Zavaschi – CEO da Conceito Empreendimentos",
    "alt": "Retrato de Simone Zavaschi",
    "previa": "Simone Zavaschi é CEO da Conceito Empreendimentos, incorporadora catarinense com mais de 1.300 unidades entregues.",
    "resto": [
      "Fundada em Xanxerê, em 2011, a empresa ampliou sua atuação para Chapecó. É lá que a Conceito desenvolve o Faro Concept Eleven, primeiro empreendimento da marca Faro Concept no Brasil."
    ],
    "destaque": true,
    "ordemDestaque": 4
  },
  {
    "id": "vanderson-abrantes",
    "nome": "Vanderson Abrantes",
    "titulo": "Vanderson Abrantes – Palestrante confirmado.",
    "credencial": "CEO da Conecta Urbanismo",
    "curto": "Vanderson Abrantes – CEO da Conecta Urbanismo",
    "alt": "Retrato de Vanderson Abrantes",
    "previa": "Vanderson Abrantes é CEO da Conecta Urbanismo e atua há mais de 20 anos no desenvolvimento de negócios imobiliários no Brasil e no exterior.",
    "resto": [
      "Em Minas Gerais e no Espírito Santo, lidera um portfólio de mais de 10 empreendimentos, com cerca de 3 mil unidades e potencial de R$ 500 milhões em valor geral de vendas (VGV).",
      "No exterior, fundou uma das principais operações da rede Comprar Casa, passou pela RE/MAX e foi reconhecido como Top Producer na ERA Imobiliária. Atuou também como agente bancário na Europa para o BPI, o BCP, o Banco Espírito Santo e a Caixa Geral de Depósitos.",
      "É formado em Gestão e Tecnologia em Negócios Imobiliários, tem pós-graduação em Comunicação e Marketing e cursa Arquitetura e Urbanismo. Com certificações em análise comportamental e vendas de alta performance, desenvolve projetos de alto padrão com foco em sustentabilidade e valorização patrimonial."
    ],
    "destaque": true,
    "ordemDestaque": 5
  },
  {
    "id": "cleiton-friederich",
    "nome": "Cleiton Friederich",
    "titulo": "Cleiton Friederich – Painelista confirmado.",
    "credencial": "Sócio-fundador e diretor da IPSE Marketing Estratégico",
    "curto": "Cleiton Friederich – Sócio-fundador e diretor da IPSE Marketing Estratégico",
    "alt": "Retrato de Cleiton Friederich",
    "previa": "Cleiton Friederich é sócio-fundador e diretor da IPSE Marketing Estratégico. Há duas décadas, atua em estratégia, posicionamento de marca e vendas.",
    "resto": [
      "No mercado imobiliário, integra a equipe responsável pela estratégia de marketing do lançamento do Faro Concept Eleven, o primeiro Faro Concept do Brasil, em Chapecó."
    ],
    "destaque": false,
    "ordemDestaque": null
  },
  {
    "id": "andre-vernei",
    "nome": "André Vernei",
    "titulo": "André Vernei – Palestrante confirmado.",
    "credencial": "Fundador e CEO da Construtora Vortex",
    "curto": "André Vernei – Fundador e CEO da Construtora Vortex",
    "alt": "Retrato de André Vernei",
    "previa": "André Vernei é fundador e CEO da Construtora Vortex, no Rio Grande do Sul. A empresa já entregou 23 empreendimentos, com mais de mil unidades e R$ 500 milhões em VGV.",
    "resto": [
      "Antes de construir, financiou quem construía. Durante 13 anos como executivo da Caixa Econômica Federal, conheceu por dentro o crédito imobiliário e o financiamento à produção. Hoje, como investidor, incorporador e mentor de empresários do setor, aproxima o banco e o canteiro de obras.",
      "É especialista em gestão comercial, gestão empresarial e estruturação de crédito para incorporação imobiliária. Nas redes sociais, compartilha essa experiência com empreendedores de todo o Brasil."
    ],
    "destaque": false,
    "ordemDestaque": null
  },
  {
    "id": "alex-sanders",
    "nome": "Alex Sanders",
    "titulo": "Alex Sanders – Palestrante confirmado.",
    "credencial": "Fundador e CEO da Cerne Inteligência Imobiliária",
    "curto": "Alex Sanders – Fundador e CEO da Cerne Inteligência Imobiliária",
    "alt": "Retrato de Alex Sanders Estevam de Sousa",
    "previa": "Alex Sanders Estevam de Sousa é fundador e CEO da Cerne Inteligência Imobiliária, empresa especializada em desenvolvimento urbano.",
    "resto": [
      "Bacharel em Administração de Empresas, com formações executivas pelo IPOG e pelo IBC, especializou-se no desenvolvimento estratégico de projetos imobiliários.",
      "À frente da Cerne, integra a definição do produto, o planejamento e a execução comercial de cada empreendimento a partir das demandas do mercado local."
    ],
    "destaque": false,
    "ordemDestaque": null
  },
  {
    "id": "rosy-viana",
    "nome": "Rosy Viana",
    "titulo": "Rosy Viana – Palestrante confirmada.",
    "credencial": "À frente da RV Aceleradora de Lançamentos",
    "curto": "Rosy Viana – À frente da RV Aceleradora de Lançamentos",
    "alt": "Retrato de Rosy Viana",
    "previa": "Rosy Viana está à frente da RV Aceleradora de Lançamentos. Com mais de 20 anos no mercado imobiliário, reúne um portfólio de lançamentos que somam R$ 4,5 bilhões em VGV.",
    "resto": [
      "Atua em todo o Brasil, com forte presença em São Paulo. Especialista em aceleração de vendas e inteligência de mercado, combina tecnologia e análise de dados para definir estratégias comerciais para empreendimentos de alto VGV.",
      "É pós-graduada em Gestão Empresarial pela FGV e tem especialização em Real Estate pela University of Miami. Atualmente, cursa a pós-graduação em Arquitetura e Urbanismo de Luxo na Belas Artes."
    ],
    "destaque": false,
    "ordemDestaque": null
  },
  {
    "id": "rodrigo-harlley",
    "nome": "Rodrigo Harlley",
    "titulo": "Rodrigo Harlley – Painelista confirmado.",
    "credencial": "Fundador da RHLA",
    "curto": "Rodrigo Harlley – Fundador da RHLA",
    "alt": "Retrato de Rodrigo Harlley",
    "previa": "Rodrigo Harlley é marido, pai, administrador e empreendedor. É fundador da RHLA, incorporadora dedicada a imóveis voltados à geração de renda.",
    "resto": [
      "Em 2006, criou uma empresa de tecnologia que atendia alguns dos maiores grupos de educação do Brasil. Em 2013, estudou Tecnologia Empreendedora na Universidade Stanford. Em 2018, a empresa foi adquirida por uma companhia americana do portfólio da H.I.G. Capital, gestora global de private equity.",
      "Em 2019, levou para a construção civil a experiência em desenvolvimento de produtos que acumulou no setor de tecnologia. Honra, integridade, trabalho e oração orientam seus negócios."
    ],
    "destaque": false,
    "ordemDestaque": null
  }
],
  /* Destaques: no computador, a montagem pronta (img/d/cinco-destaques-*.webp); no celular, os retratos em rotação, nesta ordem. */
  destaques: {
    montagem: { alt: "Marcus Araujo, Rodrigo Faro e Marcelo Demarzo na fileira de cima. Simone Zavaschi e Vanderson Abrantes à frente.", ordemLista: ["marcus-araujo","rodrigo-faro","marcelo-demarzo","simone-zavaschi","vanderson-abrantes"] },
    celular: ["rodrigo-faro","marcus-araujo","marcelo-demarzo","simone-zavaschi","vanderson-abrantes"], msPorPessoa: 2200, fadeMs: 300
  },
  temas: [
    ["Onde lançar", "O que mudou de endereço na demanda imobiliária? A leitura de Marcus parte das pesquisas da Datastore e chega às escolhas de região, produto e preço."],
    ["O que cabe no bolso", "Como crédito, juros e transição tributária entram na conta de quem compra e de quem lança? Dois dias de discussão, com mais palestras do que painéis."],
    ["Como vender", "Que atenção o comprador espera de quem o atende? No palco, a conversa de Marcus com Rodrigo Faro e a contribuição de Marcelo Demarzo trazem duas perspectivas sobre essa pergunta."]
  ],
  faq: [
    ["Quando e onde acontece?", "Nos dias 7 e 8 de abril de 2027, no auditório do Sky Galleria, em Campinas, São Paulo."],
    ["Para quem é o congresso?", "Para quem decide o que lançar, onde investir e como vender no mercado imobiliário. O encontro reúne lideranças de incorporadoras, construtoras, loteadoras e imobiliárias."],
    ["Já há uma programação por dia?", "Esta edição terá mais palestras do que painéis. A programação por dia e os horários serão divulgados nesta página."],
    ["O ingresso dá acesso ao palco como palestrante?", "O ingresso é para assistir ao congresso. A participação como palestrante ou painelista é tratada separadamente com a organização."]
  ],
  edicoes: [
    { ano: 2022, cor: "#01B5B5", foto: "22-001", nome: "Sapiens Immobilis, Campinas",
      texto: "Mais de 250 empreendedores e 16 painelistas. Augusto Cury e Marcus Araujo estiveram no palco." },
    { ano: 2023, cor: "#E900BC", foto: "23-007", nome: "Campinas", yt: "jfw4PY-WNL4", filme: "Reel oficial 2023",
      texto: "Mais de 350 empreendedores e 20 painelistas. Entre os convidados, Augusto Cury e Cauã Reymond." },
    { ano: 2024, cor: "#F46201", foto: "24-004", nome: "Campinas", yt: "rWjZRIf4968", filme: "Retrospectiva 2024 e chamada para 2025",
      texto: "350 empreendedores e 24 painelistas. Romero Britto, Massimo Forte e Cauã Reymond participaram da edição." },
    { ano: 2025, cor: "#C7D502", foto: "25-013", nome: "Campinas", yt: "zHSOST2brtY", filme: "Pré-lançamento 2025",
      texto: "350 empreendedores e 24 painelistas. Entre os convidados, Diego Perez, Samy Dana e Priscila Triska." },
    { ano: 2026, cor: "#EAEAE8", foto: "26-009", nome: "Open House", filmes: [ { oficial: true, filme: "Retrospectiva 2026" } ],
      texto: "Em 2026, o SIMM foi para o Sky Galleria, com Marcus e Rodrigo Faro. Foram anunciados 240 lugares." }
  ]
};
