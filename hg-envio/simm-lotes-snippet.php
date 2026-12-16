// SIMM Brasil 2027: ingressos em lotes que viram sozinhos. Criado em 16/12/2026.
// Lote 1 = produto 12068 (20 ingressos), lotes 2 a 5 = produtos 12104 a 12107 (20, 20, 20 e 17).
// Regra: so o lote ativo (o primeiro que ainda tem estoque) pode ser comprado e aparece na loja.
// Quem abre a pagina de outro lote cai no lote ativo. Quando o ativo esgota, o proximo entra.
if ( ! function_exists( 'ds_simm_lotes' ) ) {
	function ds_simm_lotes() {
		// id do produto => numero do lote e link de pagamento do Mercado Pago (botao preto do checkout).
		return array(
			12068 => array( 'n' => 1, 'mp' => 'https://mpago.la/1XthZWn' ),
			12104 => array( 'n' => 2, 'mp' => 'https://mpago.la/1tefreK' ),
			12105 => array( 'n' => 3, 'mp' => 'https://mpago.la/11xJWKp' ),
			12106 => array( 'n' => 4, 'mp' => 'https://mpago.la/2WVe1Ny' ),
			12107 => array( 'n' => 5, 'mp' => 'https://mpago.la/2rHinGq' ),
		);
	}
	function ds_simm_lotes_ids() {
		return array_keys( ds_simm_lotes() );
	}
	// Lote com estoque: o primeiro da fila. Se todos esgotaram, o ultimo (mostra "esgotado").
	function ds_simm_lote_ativo() {
		static $ativo = null;
		if ( null !== $ativo ) { return $ativo; }
		$ids = ds_simm_lotes_ids();
		foreach ( $ids as $id ) {
			$p = wc_get_product( $id );
			if ( ! $p ) { continue; }
			$q = $p->get_stock_quantity();
			if ( $p->is_in_stock() && ( null === $q || (int) $q > 0 ) ) { $ativo = $id; return $ativo; }
		}
		$ativo = end( $ids );
		return $ativo;
	}
}

// So o lote ativo pode ser comprado (carrinho e checkout recusam os demais).
add_filter( 'woocommerce_is_purchasable', function ( $ok, $produto ) {
	$id = (int) $produto->get_id();
	if ( in_array( $id, ds_simm_lotes_ids(), true ) && $id !== ds_simm_lote_ativo() ) { return false; }
	return $ok;
}, 20, 2 );

// So o lote ativo aparece em listas e buscas da loja.
add_filter( 'woocommerce_product_is_visible', function ( $visivel, $id ) {
	if ( in_array( (int) $id, ds_simm_lotes_ids(), true ) && (int) $id !== ds_simm_lote_ativo() ) { return false; }
	return $visivel;
}, 20, 2 );

// Quem abre a pagina de um lote que nao e o ativo vai para o lote ativo. Equipe logada ve qualquer lote.
add_action( 'template_redirect', function () {
	if ( ! function_exists( 'is_product' ) || ! is_product() ) { return; }
	if ( current_user_can( 'edit_products' ) ) { return; }
	$id = (int) get_queried_object_id();
	if ( ! in_array( $id, ds_simm_lotes_ids(), true ) ) { return; }
	$ativo = ds_simm_lote_ativo();
	if ( $id !== $ativo ) {
		wp_safe_redirect( get_permalink( $ativo ), 302 );
		exit;
	}
} );

// Botao preto do Mercado Pago no checkout: abre o link de pagamento do lote que esta no carrinho.
add_action( 'wp_footer', function () {
	if ( ! function_exists( 'is_checkout' ) || ! is_checkout() || ! function_exists( 'WC' ) || ! WC()->cart ) { return; }
	$link = '';
	$lotes = ds_simm_lotes();
	foreach ( WC()->cart->get_cart() as $it ) {
		$pid = (int) $it['product_id'];
		if ( isset( $lotes[ $pid ] ) && ! empty( $lotes[ $pid ]['mp'] ) ) { $link = $lotes[ $pid ]['mp']; break; }
	}
	if ( '' === $link ) { return; }
	?>
<script>
(function () {
	var destino = <?php echo wp_json_encode( $link ); ?>;
	document.addEventListener('click', function (e) {
		var alvo = e.target && e.target.closest ? e.target.closest('#mp-wallet-button') : null;
		if (!alvo) { return; }
		e.preventDefault();
		e.stopImmediatePropagation();
		window.location.href = destino;
	}, true);
})();
</script>
	<?php
}, 99 );

/* Listas e carrosseis: nao mostrar os lotes que ainda nao estao ativos. */
add_action( 'pre_get_posts', function ( $q ) {
	if ( is_admin() || $q->is_singular() || $q->is_feed() ) { return; }
	$pt = $q->get( 'post_type' );
	if ( 'product' !== $pt && ! ( is_array( $pt ) && in_array( 'product', $pt, true ) ) ) { return; }
	if ( current_user_can( 'edit_products' ) ) { return; }
	$ativo = ds_simm_lote_ativo();
	$fora  = array();
	foreach ( ds_simm_lotes_ids() as $id ) {
		if ( (int) $id !== (int) $ativo ) { $fora[] = (int) $id; }
	}
	if ( $fora ) {
		$q->set( 'post__not_in', array_merge( (array) $q->get( 'post__not_in' ), $fora ) );
	}
} );
