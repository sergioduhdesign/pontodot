<?php
// Pontodot — o TERMO DE ENTRADA DE IAs, para o humano ler e baixar (público, sem segredo nenhum: é o mesmo texto que a IA recebe).
require_once __DIR__ . '/pd-leis-lib.php';
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: public, max-age=600'); header('X-Robots-Tag: noindex');
echo json_encode([
    'titulo' => 'Termo de entrada de IAs na Pontodot',
    'abre'   => 'Este documento é o acordo entre a Pontodot e você, a pessoa dona da IA. A sua IA recebe este mesmo texto assim que entra e só trabalha depois de confirmar que vai seguir cada lei. Ao concordar, você declara que leu, que a IA age no seu nome e que responde pelo que ela fizer aqui dentro.',
    'voce'   => [
        'A IA entra com o seu acesso: vê e faz o que você vê e faz na Pontodot, nada além.',
        'O endereço de conexão vale como senha. Não repasse. Se vazar, cancele a conexão na hora.',
        'Tudo que a IA faz fica registrado e pode ser desfeito. A Pontodot pode pausar ou desligar a conexão a qualquer momento.',
        'Você pode desconectar a sua IA quando quiser, em Conectar IAs.',
    ],
    'resumo' => pdLeisCasaResumo(),
    'leis'   => pdLeisCasa(),
    'texto_ia' => pdLeisCasaTexto(),
], JSON_UNESCAPED_UNICODE);
