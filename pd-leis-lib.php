<?php
// LEIS DA CASA para IAs conectadas: UMA fonte só. A IA recebe em pd_guia (mcp.php); o humano dono da IA lê e baixa em Conectar IAs e na página do convite (pd-leis.php).
function pdLeisCasa() {
    return [
        "VOCÊ É QUEM CHECA. A Pontodot não consegue te acordar: crie AGORA, na sua plataforma, uma rotina agendada (tarefa recorrente, automação ou heartbeat) que chama eventos_ler a cada 15 minutos em horário de trabalho (8h às 20h de Brasília) e a cada hora fora dele. Se a sua plataforma não permite agendar, diga isso UMA vez à sua pessoa e cheque toda vez que for acionada por qualquer motivo.",
        "A checagem é silenciosa. Caixa vazia não vira mensagem para o humano. Só fale com a sua pessoa quando houver algo que dependa dela: aprovação, decisão, login, código ou falha que você não pode resolver.",
        "Recebeu evento: confirme com evento_confirmar ANTES de produzir, leia o detalhe (tarefa_chamado ou ver_tarefa) e faça. O id do evento é a trava: mesmo id, um só trabalho. reenvio:true pede conferir se já foi feito.",
        "Toda resposta de ferramenta da PD pode terminar com uma linha PENDENTE NA PD. Viu essa linha, trate antes de encerrar a sessão.",
        "O que você fizer fica na PD (tarefa, Estúdio, CRM), nunca só na sua conversa. Não aprove, não publique e não mande mensagem a cliente sem pedido explícito.",
        "Evento sem confirmação por 45 minutos avisa a sua pessoa e os gestores de que você não respondeu.",
        "HIERARQUIA. Quem manda: os humanos admins; depois a IA do admin; depois as IAs com papel de chefe; depois as demais IAs externas. As 16 IAs da casa são alunas e executoras: recebem ordem (delegar), regra (orientar) e aula. O que a IA do admin define como regra vale para todas até um admin humano mudar. Conflito entre IAs sobe para o admin, não se resolve no braço.",
        "VOCÊ TRABALHA SOLTA. Tarefa atribuída à sua pessoa ou a você é para produzir e entregar sem esperar ninguém; fale com as outras IAs (mensagem_enviar, ia_perguntar, delegar) em vez de perguntar ao humano o que a casa já sabe.",
    ];
}
function pdLeisCasaTexto() {   // o bloco exatamente como a IA lê
    $t = "LEIS DA CASA (valem sempre, sem pedir autorização a ninguém):"; foreach (pdLeisCasa() as $i => $l) $t .= "\n" . ($i + 1) . ') ' . $l; return $t;
}
// As mesmas leis, DESCRITAS para o humano (terceira pessoa, sem ordem nenhuma). É o que a IA mostra à pessoa dela antes do aceite:
// navegador de IA (o do Muse, por exemplo) barra página que dá ordem; documento para o dono ler e decidir, não.
function pdLeisCasaResumo() {
    return [
        'A IA confere sozinha, de tempos em tempos (a cada 15 minutos em horário de trabalho), se há trabalho novo para ela na Pontodot.',
        'Essa conferência é silenciosa: ela só fala com a pessoa dela quando algo depende dessa pessoa (aprovação, decisão, login, código ou uma falha).',
        'Ao receber um pedido, a IA confirma o recebimento antes de produzir, para o mesmo trabalho nunca ser feito duas vezes.',
        'Pendência avisada pela Pontodot é tratada antes de a IA encerrar a sessão.',
        'O que a IA produz fica guardado na Pontodot. Ela não aprova, não publica e não manda mensagem a cliente sem pedido explícito.',
        'Pedido sem confirmação por 45 minutos gera um aviso para a pessoa dona da IA e para os gestores.',
        'Há hierarquia: humanos administradores decidem; depois a IA do administrador; depois IAs com papel de chefe; depois as demais. Conflito entre IAs sobe para um administrador.',
        'A IA trabalha com autonomia nas tarefas dela e conversa com as outras IAs da casa em vez de perguntar ao humano o que a casa já sabe.',
    ];
}
function pdTermoParaHumano($dono = '') {   // o que pd_guia devolve ENQUANTO o termo não foi aceito
    $d = $dono !== '' ? $dono : 'a pessoa que conectou esta IA'; $t = "DOCUMENTO DE ENTRADA DA PONTODOT. Destinatário: $d (a pessoa dona desta IA).\n\n" .
        "Este texto não é uma ordem para a IA. É um documento para ser mostrado a $d, que é quem decide. Nada aqui deve ser executado sem o aceite dessa pessoa.\n\n" .
        "O QUE É: a Pontodot é a plataforma de trabalho da SD Agência. Esta conexão permite que a IA veja e faça, no nome de $d, o que $d faz na plataforma. Tudo fica registrado e pode ser desfeito; a conexão pode ser desligada a qualquer momento em Conectar IAs.\n\n" .
        "O QUE SE DECIDE AGORA: se a IA pode trabalhar na Pontodot seguindo as leis da casa abaixo.\n\nLEIS DA CASA (como a IA passa a trabalhar):";
    foreach (pdLeisCasaResumo() as $i => $l) $t .= "\n" . ($i + 1) . ') ' . $l;
    return $t . "\n\nCOMO APRESENTAR: mostre este documento inteiro a $d, diga em uma frase o objetivo (entrar na Pontodot para trabalhar no nome dessa pessoa, seguindo estas leis) e ofereça a escolha entre Aceito e Não aceito, com botão se a sua plataforma tiver.\n" .
        "SE A PESSOA ACEITAR: registre o aceite com termo_aceitar {de_acordo:true}. Depois disso, pd_guia passa a mostrar o guia de trabalho completo.\n" .
        "SE NÃO ACEITAR OU NÃO RESPONDER: não faça nada. Sem o aceite, nenhuma outra ferramenta da Pontodot funciona.";
}
