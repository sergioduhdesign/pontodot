/* Nova interface. Cada título conhecido aponta para uma cena conferida.
   Título dinâmico ou cena ainda a produzir: deixar a faixa tipográfica.
   Em banners e folhas, só criar a imagem se o retorno for não vazio. */
const faixaArtePorTitulo = (() => {
  const porTitulo = new Map();
  const chave = titulo => String(titulo || '').normalize('NFC').trim().toLowerCase();
  const usar = (arquivo, ...nomes) => {
    for (const nome of nomes) porTitulo.set(chave(nome), 'pd/' + arquivo + '.webp');
  };
  // As mesmas cinco cenas de pd-studio.js, nos arquivos leves de novo/pd.
  usar('capa-01-o-ultimo-cotoco', 'Copys', 'Copy', 'Redator');
  usar('faixa-social', 'Arte digital', 'Social', 'Social media', 'Social · próximas publicações');
  usar('capa-07-a-xerox-da-turma', 'Edição gráfica', 'Arte gráfica');
  usar('capa-06-quatro-no-mesmo-fone', 'Locução e trilha', 'Locução e Off', 'Áudio');
  usar('capa-16-prova-de-contato', 'Vídeos', 'Vídeo', 'Cortes inteligentes', 'Aprovações', 'Aprovação', 'Aprovação do cliente', 'Saída de materiais');
  usar('05-leque-de-amostras', 'Estúdio', 'Designer', 'Ferramentas', 'Perfil de trabalho');
  usar('07-a-letra-de-madeira', 'Pontodot Design', 'Design', 'Manual de marca');
  usar('capa-21-o-mapa-que-se-dobra', 'Trabalhos', 'Funil', 'Lista', 'Cronograma', 'Cronograma da semana', 'Mapa de Catum', 'Oito endereços');
  usar('capa-02-a-escalada-do-papel', 'Gestor', 'Administração', 'Painel de administração', 'Oficina', 'Produção', 'Carga da equipe', 'Modelos e padrões');
  usar('capa-19-passo-de-impressao', 'Nova tarefa', 'Tarefa', 'Novo visualizador', 'Lembretes', 'Histórico e conversas', 'Recentes', 'Retrospectiva semanal');
  usar('capa-08-correio-aereo', 'Publicação', 'Subir material', 'Avisos externos', 'E-mail de convite', 'Tráfego', 'Campanhas');
  usar('faixa-atendimento', 'Atendimento', 'Comits', 'Zap', 'Zap da Pontodot', 'Pedidos', 'Mural', 'Mural da equipe', 'Mural de avisos');
  usar('faixa-vendas', 'Vendas', 'CRM', 'CRM · negócios', 'Leads', 'Leads que chegaram', 'Nova oportunidade', 'Novo lead');
  usar('faixa-geral', 'Geral', 'Equipe', 'Equipe e usuários', 'Eu e minha IA', 'Minhas IAs', 'IAs externas', 'Minha IA', 'Conectar IAs', 'Agentes', 'Clientes', 'Painel do cliente');
  return titulo => porTitulo.get(chave(titulo)) || '';
})();
