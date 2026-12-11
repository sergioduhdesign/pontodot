/* SIMM Brasil 2027 — o que muda sem mexer no resto da página.
   Venda: preencher checkoutUrl (ou consultaUrl) quando a oferta 2027 estiver aprovada. */
window.SIMM = {
  checkoutUrl: null,          // ex.: "https://..."  -> botão "Comprar ingresso" vai direto para o checkout
  consultaUrl: null,          // ex.: link de WhatsApp aprovado -> botão "Consultar ingressos"
  vendaAbertura: "12 de dezembro de 2026",
  /* Filme oficial (Data-Store-Evento-web.mp4, retrospectiva SIMM 2026): fundo da abertura no computador e primeiro filme do bloco 2026. No celular só carrega sob demanda. */
  filme: { mp4: "img/retrospectiva-2026.mp4", titulo: "Retrospectiva SIMM Brasil 2026" },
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
    { id: "rodrigo-faro", nome: "Rodrigo Faro", tema: "Atenção e confiança",
      frase: "Como conquistar a atenção de quem está à sua frente?",
      bio: "Em conversa com Marcus, o apresentador leva a experiência dos palcos e da televisão para a venda de imóveis." },
    { id: "marcelo-demarzo", nome: "Prof. Marcelo Demarzo", tema: "Inteligência atencional",
      frase: "Como manter o foco em quem está falando com você?",
      bio: "Médico, professor e pesquisador sênior em mindfulness e medicina do estilo de vida, com passagens pelas universidades de Oxford, Zaragoza e Melbourne. No SIMM Brasil 2027, mostra como a atenção plena ajuda quem lidera e vende a manter o foco, tomar decisões melhores e reduzir o desgaste." }
  ],
  /* SIMMERS CONFIRMADOS: para incluir alguém, copie um bloco, ponha a foto em img/s/ (retrato 4:5, WebP ~540 px) e preencha "foto".
     Quem está sem "foto" não aparece; sem nenhum card pronto, a seção e o item do menu ficam ocultos. */
  simmers: [
    { id: "cleiton-friederich", nome: "Cleiton Friederich", cargo: "IPSE Marketing Estratégico", foto: "img/s/cleiton-friederich.webp",
      bio: "Cleiton Friederich é sócio-fundador e diretor da IPSE Marketing Estratégico. Há duas décadas, atua em estratégia, posicionamento e vendas. No mercado imobiliário, integra o trabalho estratégico de marketing do lançamento do primeiro Faro Concept do Brasil." },
    { id: "marcelo-demarzo", nome: "Prof. Marcelo Demarzo", cargo: "Inteligência atencional", foto: "img/s/marcelo-demarzo.webp",
      bio: "Médico, professor e pesquisador sênior em mindfulness e medicina do estilo de vida, com passagens pelas universidades de Oxford, Zaragoza e Melbourne. No SIMM Brasil 2027, mostra como a atenção plena ajuda quem lidera e vende a manter o foco, tomar decisões melhores e reduzir o desgaste." },
    { id: "andre-vernei", nome: "André Vernei", cargo: "Construtora Vortex", foto: "img/s/andre-vernei.webp",
      bio: "André Vernei é fundador e CEO da Construtora Vortex, com atuação no Rio Grande do Sul. A empresa já entregou 23 empreendimentos, que somam mais de mil unidades e R$ 500 milhões em VGV. Antes de construir, financiou quem construía. Foram 13 anos como executivo da Caixa Econômica Federal, onde conheceu por dentro o crédito imobiliário e o financiamento à produção. Hoje, como investidor, incorporador e mentor de empresários do mercado imobiliário, une as duas pontas do negócio: o banco e o canteiro de obras. É especialista em gestão comercial, gestão empresarial e estruturação de crédito para incorporação imobiliária. Seus conteúdos nas redes sociais influenciam empreendedores de todo o Brasil." }
  ],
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
