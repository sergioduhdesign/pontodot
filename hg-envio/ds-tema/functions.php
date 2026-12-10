<?php
/**
 * functions.php — Datastore 2026
 * Tema de migração institucional. Mantém o site atual intocado;
 * este tema só deve ficar ativo em ambiente de staging/preview controlado.
 */

// Carrega o CSS do tema pai (Hello Elementor) por segurança de compatibilidade,
// mesmo que nossas páginas não dependam dele visualmente.
add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_style( 'hello-elementor-parent', get_template_directory_uri() . '/style.css' );
} );

/**
 * LIMPEZA DE CSS/JS DE PLUGINS NAS PÁGINAS DATASTORE 2026
 * ---------------------------------------------------------
 * Nossas 12 páginas institucionais são 100% autocontidas — todo o
 * CSS necessário já vem embutido no próprio template (page-*.php).
 * Plugins como Elementor, WooCommerce, Yoast, etc. injetam seus
 * próprios estilos via wp_head(), e como carregam DEPOIS do nosso
 * <style> inline, algumas regras deles (cores, tipografia, botões)
 * acabavam sobrescrevendo o design aprovado.
 *
 * Esta função roda bem tarde (prioridade 9999) e remove qualquer
 * style/script de plugin nessas páginas específicas, mantendo
 * apenas o essencial do WordPress core. Não afeta artigos, loja, nem
 * nenhuma outra página do site.
 */
add_action( 'wp_enqueue_scripts', function () {
	if ( ! is_page() ) {
		return;
	}
	$template_slug = get_page_template_slug();
	if ( ! $template_slug || strpos( $template_slug, 'page-' ) !== 0 ) {
		return; // não é uma das nossas páginas, não mexe em nada
	}

	global $wp_styles, $wp_scripts;

	// Lista de handles que SEMPRE podem ficar (WordPress core essencial)
	$allowed_style_handles = array( 'hello-elementor-parent', 'admin-bar' );
	$allowed_script_handles = array( 'jquery', 'jquery-core', 'jquery-migrate', 'admin-bar', 'hoverIntent' );

	if ( ! empty( $wp_styles->queue ) ) {
		foreach ( $wp_styles->queue as $handle ) {
			if ( ! in_array( $handle, $allowed_style_handles, true ) ) {
				wp_dequeue_style( $handle );
				wp_deregister_style( $handle );
			}
		}
	}
	if ( ! empty( $wp_scripts->queue ) ) {
		foreach ( $wp_scripts->queue as $handle ) {
			if ( ! in_array( $handle, $allowed_script_handles, true ) ) {
				wp_dequeue_script( $handle );
				wp_deregister_script( $handle );
			}
		}
	}
}, 9999 );

/**
 * MODO PREVIEW PRIVADO
 * ---------------------------------------------------------
 * Enquanto MODO_PREVIEW_DATASTORE_2026 estiver true:
 * - Visitantes comuns (não logados no wp-admin) NÃO conseguem
 *   ver nenhuma página que usa os templates deste tema — recebem 404.
 * - Você (e qualquer usuário logado no wp-admin) continua vendo normalmente.
 * - O site atual (páginas antigas, artigos, loja) continua 100% acessível
 *   pra qualquer visitante, sem nenhuma alteração.
 * - Motores de busca são instruídos a não indexar essas páginas.
 *
 * Pra liberar o preview pra alguém sem login no WP (ex: enviar pro
 * cliente aprovar), use MODO_PREVIEW_SENHA abaixo.
 */
define( 'MODO_PREVIEW_DATASTORE_2026', false );
define( 'MODO_PREVIEW_SENHA', 'datastore2026preview' ); // troque como quiser

add_action( 'template_redirect', function () {
	if ( ! MODO_PREVIEW_DATASTORE_2026 ) {
		return;
	}

	// Só se aplica a páginas que usam um template deste tema (page-*.php)
	if ( ! is_page() ) {
		return;
	}
	$template_slug = get_page_template_slug();
	if ( ! $template_slug || strpos( $template_slug, 'page-' ) !== 0 ) {
		return; // não usa template nosso, não mexe em nada
	}

	// Usuário logado no wp-admin sempre pode ver
	if ( is_user_logged_in() ) {
		return;
	}

	// Cookie de acesso via senha de preview (dura a sessão do navegador)
	if ( isset( $_COOKIE['dts2026_preview_ok'] ) && $_COOKIE['dts2026_preview_ok'] === '1' ) {
		return;
	}

	// Permite acesso pontual via ?preview_key=SENHA (seta cookie e libera)
	if ( isset( $_GET['preview_key'] ) && $_GET['preview_key'] === MODO_PREVIEW_SENHA ) {
		setcookie( 'dts2026_preview_ok', '1', time() + DAY_IN_SECONDS, '/', COOKIE_DOMAIN, is_ssl(), true );
		return;
	}

	// Caso contrário: 404 simples e à prova de falha (não depende de template externo)
	status_header( 404 );
	nocache_headers();
	header( 'Content-Type: text/html; charset=utf-8' );
	echo '<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="dts-build" content="v22-cta-video"><title>Página não encontrada</title></head><body style="font-family:sans-serif;text-align:center;padding:80px 20px;color:#333;"><h1>404</h1><p>A página que você procura não foi encontrada.</p></body></html>';
	exit;
}, 1 );

// Impede indexação em buscadores enquanto o preview estiver ativo
add_action( 'wp_head', function () {
	if ( MODO_PREVIEW_DATASTORE_2026 ) {
		echo '<meta name="robots" content="noindex, nofollow">' . "\n";
	}
}, 1 );

/**
 * COMPENSAÇÃO GLOBAL DE ALTURA DO MENU FIXO
 * ---------------------------------------------------------
 * O nav do Datastore 2026 é position:fixed (64px de altura).
 * Cada uma das 12 páginas institucionais já compensa isso no
 * próprio .hero (padding-top:64px). Mas Artigos, Loja e qualquer
 * outra página do site que também usa este header (por ele
 * agora ser o header global do tema ativo) precisam da mesma
 * compensação — senão o conteúdo real começa colado embaixo
 * do menu.
 *
 * Esta regra é global (todas as páginas do site), leve, e não
 * duplica a compensação nas páginas que já têm a própria (usamos
 * :not() para não afetar páginas com a classe pg-* que já tratam
 * isso no .hero deles).
 */
add_action( 'wp_head', function () {
	echo '<style id="dts2026-nav-offset">
		body:not([class*="pg-"]) { padding-top: 64px; }
		@media(max-width:860px){ body:not([class*="pg-"]) { padding-top: 56px; } }
	</style>' . "\n";
}, 999 );

/**
 * BARRA SECUNDÁRIA PARA LOJA/PRODUTO (WooCommerce)
 * ---------------------------------------------------------
 * As páginas de loja e produto individual não usam nenhum dos
 * nossos templates — usam o padrão do WooCommerce/Elementor, que
 * renderiza um breadcrumb quebrado e sem nosso design. Em vez de
 * tentar consertar o breadcrumb nativo (frágil), escondemos ele
 * e colocamos uma barra secundária nossa, limpa, com link de volta
 * pra Loja — abaixo do nosso nav principal, sem sobrepor nada.
 */
add_action( 'wp_head', function () {
	if ( function_exists( 'is_woocommerce' ) && ( is_woocommerce() || is_shop() || is_product() || is_product_category() ) ) {
		echo '<style id="dts2026-woo-header-fix">
			.woocommerce-breadcrumb { display: none !important; }
			.dts-woo-subbar { background:#0A0A0A; border-bottom:1px solid rgba(255,255,255,0.08); padding:16px 60px; display:flex; align-items:center; gap:10px; }
			.dts-woo-subbar a { font-weight:700; font-size:14px; color:rgba(255,255,255,0.85); text-decoration:none; display:flex; align-items:center; gap:6px; }
			.dts-woo-subbar a:hover { color:#fff; }
		</style>' . "\n";
	}
}, 999 );

add_action( 'wp_body_open', function () {
	if ( function_exists( 'is_woocommerce' ) && ( is_woocommerce() || is_shop() || is_product() || is_product_category() ) ) {
		$loja_url = home_url( '/loja/' );
		echo '<div class="dts-woo-subbar" id="dts-woo-subbar"><a href="' . esc_url( $loja_url ) . '"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg> Voltar para a Loja</a></div>';
	}
}, 5 );

// Fallback: caso o tema pai não dispare wp_body_open, insere a barra via JS
add_action( 'wp_footer', function () {
	if ( function_exists( 'is_woocommerce' ) && ( is_woocommerce() || is_shop() || is_product() || is_product_category() ) ) {
		$loja_url = esc_js( home_url( '/loja/' ) );
		echo "<script>
			document.addEventListener('DOMContentLoaded', function(){
				if (!document.getElementById('dts-woo-subbar')) {
					var bar = document.createElement('div');
					bar.className = 'dts-woo-subbar';
					bar.id = 'dts-woo-subbar';
					bar.innerHTML = '<a href=\"{$loja_url}\"><svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polyline points=\"15 18 9 12 15 6\"/></svg> Voltar para a Loja</a>';
					document.body.insertBefore(bar, document.body.firstChild);
				}
			});
		</script>\n";
	}
}, 5 );

/**
 * ROLL DE ARTIGOS POR CATEGORIA
 * ---------------------------------------------------------
 * Renderiza um grid de cards puxando posts reais de artigos, filtrados
 * por categoria. Usado dentro das páginas institucionais (ex: Eventos
 * mostra posts da categoria "eventos", Sucessometria mostra posts da
 * categoria "sucessometria", etc.)
 *
 * Categorias existentes em artigos (id | slug | qtd. de posts):
 *   32 | artigos              | 98
 *   35 | blog-do-livro        | 4
 *   33 | colunistas           | 2
 *   27 | cursos               | 0
 *   26 | dados                | 1
 *   29 | eventos              | 3
 *   28 | livros               | 0
 *   36 | missao               | 3
 *   34 | pesquisa-de-demanda  | 3
 *   25 | pesquisas            | 64
 *   30 | projetos             | 2
 *   37 | sucessometria        | 36
 *
 * @param string $category_slug Slug da categoria (ex: 'eventos', 'sucessometria')
 * @param int    $count         Quantidade de posts a exibir
 * @param string $title         Título da seção (opcional, use '' para omitir)
 */
function dts_blog_roll( $category_slug, $count = -1, $title = 'News relacionadas' ) {
	$query = new WP_Query( array(
		'category_name'       => $category_slug,
		'posts_per_page'      => $count,
		'post_status'         => 'publish',
		'ignore_sticky_posts' => true,
	) );

	if ( ! $query->have_posts() ) {
		return; // não renderiza nada se não houver posts (evita seção vazia)
	}
	$carousel_id = 'dts-roll-' . sanitize_html_class( $category_slug );
	?>
	<section style="background:var(--charcoal);padding:96px 60px;overflow:hidden;" class="dts-roll-section">
		<style>@media(max-width:640px){.dts-roll-section{padding:56px 20px!important}}</style>
		<div style="max-width:1280px;margin:0 auto;">
			<?php if ( $title ) : ?>
			<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:40px;flex-wrap:wrap;gap:16px;">
				<h2 style="font-weight:700;font-size:clamp(24px,2.8vw,36px);color:var(--pure);letter-spacing:-0.03em;margin:0;"><?php echo esc_html( $title ); ?></h2>
				<?php if ( $query->post_count > 1 ) : ?>
				<div style="display:flex;gap:8px;">
					<button type="button" id="<?php echo esc_attr( $carousel_id ); ?>-prev" style="width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,0.2);background:none;color:var(--pure);cursor:pointer;display:flex;align-items:center;justify-content:center;">
						<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
					</button>
					<button type="button" id="<?php echo esc_attr( $carousel_id ); ?>-next" style="width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,0.2);background:none;color:var(--pure);cursor:pointer;display:flex;align-items:center;justify-content:center;">
						<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
					</button>
				</div>
				<?php endif; ?>
			</div>
			<?php endif; ?>
			<div id="<?php echo esc_attr( $carousel_id ); ?>" style="display:flex;gap:24px;overflow-x:auto;scroll-behavior:smooth;scrollbar-width:none;-ms-overflow-style:none;" class="dts-roll-track">
				<style>
					#<?php echo esc_attr( $carousel_id ); ?>::-webkit-scrollbar{display:none;}
					@media(max-width:640px){ .dts-roll-track{gap:14px!important} .dts-roll-track > a{flex-basis:72vw!important} }
				</style>
				<?php while ( $query->have_posts() ) : $query->the_post(); ?>
				<a href="<?php the_permalink(); ?>" style="flex:0 0 260px;text-decoration:none;color:inherit;border-radius:var(--r-md);overflow:hidden;background:var(--mid);">
					<div style="aspect-ratio:1/1;overflow:hidden;background:#000;">
						<?php if ( has_post_thumbnail() ) : ?>
							<?php the_post_thumbnail( 'large', array( 'style' => 'width:100%;height:100%;object-fit:cover;display:block;' ) ); ?>
						<?php else : ?>
							<div style="width:100%;height:100%;background:linear-gradient(135deg,var(--mid),var(--smoke));"></div>
						<?php endif; ?>
					</div>
					<div style="padding:20px;">
						<div style="font-weight:400;font-size:13px;color:var(--silver);letter-spacing:0.04em;margin-bottom:8px;text-transform:uppercase;"><?php echo get_the_date(); ?></div>
						<h3 style="font-weight:700;font-size:15px;color:var(--pure);line-height:1.35;margin:0 0 12px;"><?php the_title(); ?></h3>
						<span style="font-weight:700;font-size:13px;color:var(--olive);letter-spacing:0.02em;">Leia mais →</span>
					</div>
				</a>
				<?php endwhile; ?>
			</div>
		</div>
	</section>
	<?php if ( $query->post_count > 1 ) : ?>
	<script>
	document.addEventListener('DOMContentLoaded', function(){
		var track = document.getElementById('<?php echo esc_js( $carousel_id ); ?>');
		var prev = document.getElementById('<?php echo esc_js( $carousel_id ); ?>-prev');
		var next = document.getElementById('<?php echo esc_js( $carousel_id ); ?>-next');
		if(!track || !prev || !next) return;
		var amt = 284;
		function atEnd(){ return track.scrollLeft + track.clientWidth >= track.scrollWidth - 5; }
		function atStart(){ return track.scrollLeft <= 5; }
		prev.addEventListener('click', function(){
			if (atStart()) { track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' }); }
			else { track.scrollBy({ left: -amt, behavior: 'smooth' }); }
		});
		next.addEventListener('click', function(){
			if (atEnd()) { track.scrollTo({ left: 0, behavior: 'smooth' }); }
			else { track.scrollBy({ left: amt, behavior: 'smooth' }); }
		});
	});
	</script>
	<?php endif; ?>
	<?php
	wp_reset_postdata();
}

/**
 * REGRAS GERAIS DE MOBILE
 * ---------------------------------------------------------
 * Imagens "wide" (banners, capas largas) mantêm a proporção,
 * só reduzem para caber na tela — nunca esticam/cortam errado.
 */
add_action( 'wp_head', function () {
	if ( ! is_page() ) { return; }
	$template_slug = get_page_template_slug();
	if ( ! $template_slug || strpos( $template_slug, 'page-' ) !== 0 ) { return; }
	echo '<style id="dts2026-mobile-rules">
		@media(max-width:720px){
			/* Imagens wide reduzem mantendo proporção, sem cortar estranho */
			div[style*="aspect-ratio:16/9"],
			div[style*="aspect-ratio:16/10"],
			a[style*="aspect-ratio:16/9"],
			a[style*="aspect-ratio:16/10"] {
				aspect-ratio: 1/1 !important;
			}
			div[style*="aspect-ratio:16/9"] img,
			div[style*="aspect-ratio:16/10"] img,
			a[style*="aspect-ratio:16/9"] img,
			a[style*="aspect-ratio:16/10"] img {
				object-fit: cover !important;
			}
		}
	</style>' . "\n";
}, 999 );
/**
 * ═══════════════════════════════════════════════════════════════
 * ÁREA DO CLIENTE — DATASTORE 2026
 * ═══════════════════════════════════════════════════════════════
 * Sistema de login/perfil construído sobre o WooCommerce (autenticação,
 * sessão e "esqueci minha senha" reaproveitam o core do Woo — não
 * reinventamos nada disso). O que é customizado aqui:
 *   1. Avatar local (upload próprio, SEM Gravatar/serviço externo)
 *   2. Formulário de login/perfil com nosso design
 *   3. Feed de artigos exclusivos por categoria (categoria: exclusivo-cliente)
 *   4. Lista de produtos adquiridos (pedidos WooCommerce do usuário)
 *   5. Botão dinâmico no header: "Área do cliente" (deslogado) <-> Avatar (logado)
 *
 * REQUER que exista uma página no WP com o slug /meu-perfil/ usando
 * o template "Meu Perfil Datastore 2026" (page-meu-perfil.php).
 * REQUER uma categoria de posts com slug exato: exclusivo-cliente
 * (criar em Posts → Categorias). Posts nela só aparecem pra logados.
 */

/**
 * Avatar local — sem Gravatar, sem serviço externo.
 * Se o usuário tiver foto enviada (dts_avatar_id em user_meta), usa ela.
 * Senão, mostra um círculo com a inicial do nome (cor da marca).
 */
function dts_get_avatar_html( $user_id, $size = 34 ) {
	$attachment_id = get_user_meta( $user_id, 'dts_avatar_id', true );
	$url  = $attachment_id ? wp_get_attachment_image_url( $attachment_id, 'thumbnail' ) : '';
	$size = (int) $size;
	$classes = 'avatar avatar-' . $size . ' photo dts-avatar';

	if ( $url ) {
		return '<img src="' . esc_url( $url ) . '" alt="" class="' . esc_attr( $classes ) . '" width="' . $size . '" height="' . $size . '" style="width:' . $size . 'px;height:' . $size . 'px;max-width:' . $size . 'px;max-height:' . $size . 'px;border-radius:50%;object-fit:cover;display:inline-block;flex-shrink:0;">';
	}

	$user = get_userdata( $user_id );
	$name = $user ? $user->display_name : '?';
	$initial = mb_strtoupper( mb_substr( trim( $name ), 0, 1 ) );
	// Trava o tamanho visual da bolinha de iniciais em no máximo 120px —
	// diferente de uma foto real, uma letra gigante fica feia em widgets
	// que pedem avatar "grande" (ex: caixa de autor do Elementor).
	$tamanho = min( $size, 120 );
	$font = round( $tamanho * 0.42 );

	return '<span class="' . esc_attr( $classes ) . '" style="width:' . $tamanho . 'px;height:' . $tamanho . 'px;max-width:' . $tamanho . 'px;max-height:' . $tamanho . 'px;border-radius:50%;background:#335DA8;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:' . $font . 'px;flex-shrink:0;font-family:var(--f);vertical-align:middle;">' . esc_html( $initial ) . '</span>';
}

/**
 * Bloqueia o filtro padrão de avatar do WordPress (que cai no Gravatar)
 * e força o uso do nosso avatar local em qualquer get_avatar() do core.
 */
/**
 * Sem avatar em posts/comentários/autor de blog — pedido explícito.
 * O avatar de usuário (header logado, Meu Perfil) não passa por aqui —
 * essas telas chamam dts_get_avatar_html() diretamente, então continuam
 * funcionando normal mesmo com isso retornando vazio.
 */
add_filter( 'get_avatar', function () {
	return '';
}, 10, 3 );

/**
 * Botão do header: "Área do cliente" (deslogado) ou Avatar+menu (logado).
 * Chamado nos 13 templates no lugar do link estático antigo.
 */
function dts_client_nav_button() {
	ob_start();
	if ( is_user_logged_in() ) {
		$user = wp_get_current_user();
		?>
		<div class="dts-account-menu">
			<button type="button" class="dts-account-trigger" aria-label="Minha conta">
				<?php echo dts_get_avatar_html( $user->ID, 32 ); ?>
			</button>
			<div class="dts-account-drop">
				<div class="dts-account-drop-head">
					<?php echo dts_get_avatar_html( $user->ID, 40 ); ?>
					<div>
						<strong><?php echo esc_html( $user->display_name ); ?></strong>
						<span><?php echo esc_html( $user->user_email ); ?></span>
					</div>
				</div>
				<a href="<?php echo esc_url( home_url( '/area-do-cliente/' ) ); ?>">Área do cliente</a>
				<a href="<?php echo esc_url( home_url( '/meu-perfil/' ) ); ?>">Meu perfil</a>
				<a href="<?php echo esc_url( wp_logout_url( home_url( '/area-do-cliente/' ) ) ); ?>" class="dts-logout">Sair</a>
			</div>
		</div>
		<style>
		.dts-account-menu{position:relative}
		.dts-account-trigger{width:34px;height:34px;border-radius:50%;padding:0;border:1px solid rgba(255,255,255,0.15);display:flex;align-items:center;justify-content:center;overflow:hidden;background:none;cursor:pointer}
		.dts-account-trigger:hover{border-color:rgba(255,255,255,0.4)}
		.dts-account-drop{position:absolute;top:calc(100% + 10px);right:0;width:240px;background:#fff;border-radius:var(--r-md);box-shadow:0 16px 48px rgba(0,0,0,0.24);opacity:0;visibility:hidden;transform:translateY(-6px);transition:all .2s var(--ease);z-index:400;overflow:hidden}
		.dts-account-menu:hover .dts-account-drop,.dts-account-menu:focus-within .dts-account-drop{opacity:1;visibility:visible;transform:translateY(0)}
		.dts-account-drop-head{display:flex;align-items:center;gap:10px;padding:16px;border-bottom:1px solid #EFEFED}
		.dts-account-drop-head strong{display:block;font-weight:700;font-size:13px;color:#0A0A0A;line-height:1.3}
		.dts-account-drop-head span{display:block;font-weight:400;font-size:11px;color:#888;word-break:break-all}
		.dts-account-drop a{display:block;padding:12px 16px;font-weight:400;font-size:13px;color:#1A1A1A;text-decoration:none;border-bottom:1px solid #F2F2F2}
		.dts-account-drop a:hover{background:#F8F8F8}
		.dts-account-drop a.dts-logout{color:#CE3F5A;border-bottom:none}
		</style>
		<?php
	} else {
		?>
		<a href="<?php echo esc_url( home_url( '/area-do-cliente/' ) ); ?>" class="btn-ghost<?php echo ( isset( $GLOBALS['dts_slug'] ) && $GLOBALS['dts_slug'] === 'area-do-cliente' ? ' ativo' : '' ); ?>">Área do cliente</a>
		<?php
	}
	return ob_get_clean();
}

/**
 * Versão pro item de menu mobile (gaveta) — mesma lógica, layout de lista.
 */
function dts_client_nav_mobile_item() {
	ob_start();
	if ( is_user_logged_in() ) {
		$user = wp_get_current_user();
		?>
		<li><a href="<?php echo esc_url( home_url( '/area-do-cliente/' ) ); ?>"><span class="mob-nav-icon" style="overflow:hidden;background:none;"><?php echo dts_get_avatar_html( $user->ID, 28 ); ?></span>Área do Cliente</a></li>
		<li><a href="<?php echo esc_url( home_url( '/meu-perfil/' ) ); ?>"><span class="mob-nav-icon" style="background:#335DA8"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>Meu Perfil</a></li>
		<li><a href="<?php echo esc_url( wp_logout_url( home_url( '/area-do-cliente/' ) ) ); ?>"><span class="mob-nav-icon" style="background:#CE3F5A"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></span>Sair</a></li>
		<?php
	} else {
		?>
		<li><a href="<?php echo esc_url( home_url( '/area-do-cliente/' ) ); ?>"><span class="mob-nav-icon" style="background:#E0E0E0"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0A0A0A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>Área do Cliente</a></li>
		<?php
	}
	return ob_get_clean();
}

/**
 * LOGIN — processa o formulário da Área do Cliente via wp_signon().
 * Reaproveita autenticação nativa do WordPress/WooCommerce.
 */
add_action( 'wp_ajax_nopriv_dts_do_login', 'dts_handle_login' );
add_action( 'wp_ajax_dts_do_login', 'dts_handle_login' );
function dts_handle_login() {
	if ( ! isset( $_POST['dts_login_nonce'] ) || ! wp_verify_nonce( $_POST['dts_login_nonce'], 'dts_login' ) ) {
		wp_die( 'Requisição inválida.' );
	}
	$creds = array(
		'user_login'    => sanitize_text_field( wp_unslash( $_POST['dts_email'] ?? '' ) ),
		'user_password' => wp_unslash( $_POST['dts_password'] ?? '' ),
		'remember'      => true,
	);
	$user = wp_signon( $creds, is_ssl() );

	if ( is_wp_error( $user ) ) {
		wp_safe_redirect( add_query_arg( 'erro', '1', dts_monitor_login_url( dts_monitor_target() ) ) );
		exit;
	}
	wp_safe_redirect( dts_monitor_after_login( $user->ID ) );
	exit;
}

/**
 * PERFIL — atualiza nome, telefone, senha (opcional) e avatar (opcional).
 */
add_action( 'wp_ajax_dts_update_profile', 'dts_handle_profile_update' );
function dts_handle_profile_update() {
	if ( ! is_user_logged_in() ) {
		wp_die( 'Você precisa estar logado.' );
	}
	if ( ! isset( $_POST['dts_profile_nonce'] ) || ! wp_verify_nonce( $_POST['dts_profile_nonce'], 'dts_profile' ) ) {
		wp_die( 'Requisição inválida.' );
	}

	$user_id = get_current_user_id();
	$erro    = array();

	// Perfil Datastore (nome, WhatsApp, empresa e respostas) — ver dts-perfil.php
	if ( isset( $_POST['dts_p'] ) ) {
		$dts_p = dts_perfil_limpar( wp_unslash( (array) $_POST['dts_p'] ) );
		if ( $dts_p['whatsapp'] !== '' && ! dts_perfil_valido( 'whatsapp', $dts_p ) ) {
			$erro[] = 'whatsapp';
		}
		dts_perfil_salvar( $user_id, $dts_p );
	}

	// Senha (só troca se os dois campos vierem preenchidos e iguais)
	if ( ! empty( $_POST['dts_new_password'] ) || ! empty( $_POST['dts_new_password_confirm'] ) ) {
		if ( $_POST['dts_new_password'] !== $_POST['dts_new_password_confirm'] ) {
			$erro[] = 'senha_diferente';
		} elseif ( strlen( $_POST['dts_new_password'] ) < 6 ) {
			$erro[] = 'senha_curta';
		} else {
			wp_set_password( $_POST['dts_new_password'], $user_id );
			// wp_set_password derruba a sessão atual — relogamos o usuário.
			$user = get_user_by( 'id', $user_id );
			wp_clear_auth_cookie();
			wp_set_current_user( $user_id );
			wp_set_auth_cookie( $user_id );
		}
	}

	// Avatar (upload de arquivo, vira attachment normal da biblioteca de mídia)
	if ( ! empty( $_FILES['dts_avatar']['name'] ) ) {
		if ( ! empty( $_FILES['dts_avatar']['error'] ) && $_FILES['dts_avatar']['error'] !== UPLOAD_ERR_OK ) {
			// Upload falhou antes mesmo de chegar no WordPress — quase sempre é
			// arquivo grande demais pro limite do servidor (foto direto do celular, por ex).
			$erro[] = 'upload_grande';
		} else {
		require_once ABSPATH . 'wp-admin/includes/image.php';
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';

		$allowed = array( 'image/jpeg', 'image/png', 'image/webp' );
		if ( in_array( $_FILES['dts_avatar']['type'], $allowed, true ) ) {
			$attachment_id = media_handle_upload( 'dts_avatar', 0 );
			if ( ! is_wp_error( $attachment_id ) ) {
				// Remove avatar antigo da biblioteca pra não acumular lixo
				$old = get_user_meta( $user_id, 'dts_avatar_id', true );
				if ( $old && $old != $attachment_id ) {
					wp_delete_attachment( $old, true );
				}
				update_user_meta( $user_id, 'dts_avatar_id', $attachment_id );
			} else {
				$erro[] = 'upload_falhou';
			}
		} else {
			$erro[] = 'formato_invalido';
		}
		}
	}

	$redirect = home_url( '/meu-perfil/' );
	if ( ! empty( $erro ) ) {
		$redirect = add_query_arg( 'erro', implode( ',', $erro ), $redirect );
	} else {
		$redirect = add_query_arg( 'ok', '1', $redirect );
	}
	wp_safe_redirect( $redirect );
	exit;
}

/**
 * Produtos adquiridos pelo cliente logado — pedidos WooCommerce concluídos/em processamento.
 * Retorna array de ['title'=>, 'url'=>, 'date'=>, 'image'=>]
 */
function dts_get_purchased_products( $user_id ) {
	$items = array();
	if ( ! function_exists( 'wc_get_orders' ) ) {
		return $items;
	}
	$orders = wc_get_orders( array(
		'customer' => $user_id,
		'limit'    => -1,
		'orderby'  => 'date',
		'order'    => 'DESC',
	) );
	foreach ( $orders as $order ) {
		$status = $order->get_status();
		// Ignora pedido cancelado, estornado, falho ou lixeira.
		if ( in_array( $status, array( 'cancelled', 'refunded', 'failed', 'trash' ), true ) ) {
			continue;
		}
		// Pedido pago conta. Pedido gratuito (total R$0, como o Monitor) também
		// conta mesmo sem gateway de pagamento processar nada — só não conta
		// se for pago e ainda estiver pendente de pagamento.
		if ( ! $order->is_paid() && (float) $order->get_total() > 0 ) {
			continue;
		}
		foreach ( $order->get_items() as $item ) {
			$product = $item->get_product();
			if ( ! $product ) {
				continue;
			}
			// Se o produto tem uma página protegida vinculada (campo no produto),
			// linka direto pra ela em vez da página do produto na Loja — o usuário
			// logado que comprou entra sem precisar de senha (ver post_password_required abaixo).
			$url = get_permalink( $product->get_id() );
			$pagina_protegida = dts_get_protected_page_for_product( $product->get_id() );
			if ( $pagina_protegida ) {
				$url = get_permalink( $pagina_protegida->ID );
			}
			$items[] = array(
				'title' => $item->get_name(),
				'url'   => $url,
				'date'  => $order->get_date_created() ? $order->get_date_created()->date_i18n( 'd/m/Y' ) : '',
				'image' => get_the_post_thumbnail_url( $product->get_id(), 'thumbnail' ),
			);
		}
	}
	return dts_monitor_available_products( $user_id, $items );
}

/**
 * BLOQUEIO DE ACESSO AO WP-ADMIN PARA CLIENTES
 * ---------------------------------------------------------
 * Usuários sem capacidade de "edit_posts" (Cliente, Assinante — ou
 * seja, qualquer papel abaixo de Colaborador) nunca devem enxergar
 * o painel administrativo, mesmo que vazio. Redireciona pra Área
 * do Cliente e some com a barra preta de admin no front-end.
 * Administradores, Editores e Colaboradores continuam acessando
 * o wp-admin normalmente — esta regra não afeta a equipe.
 */
add_action( 'admin_init', function () {
	if ( is_admin() && ! current_user_can( 'edit_posts' ) && ! wp_doing_ajax() ) {
		wp_safe_redirect( home_url( '/area-do-cliente/' ) );
		exit;
	}
} );

add_action( 'after_setup_theme', function () {
	if ( is_user_logged_in() && ! current_user_can( 'edit_posts' ) ) {
		show_admin_bar( false );
	}
} );

/**
 * BLINDAGEM DA CATEGORIA "EXCLUSIVO-CLIENTE"
 * ---------------------------------------------------------
 * Posts marcados com a categoria "exclusivo-cliente" NUNCA devem
 * aparecer em nenhuma listagem pública do site (página Artigos,
 * carrosséis "artigos relacionados" de Eventos/Sucessometria/Missão
 * via dts_blog_roll(), RSS, busca, etc.) — só devem aparecer dentro
 * do feed da Área do Cliente pra quem está logado.
 *
 * Isso é resolvido em UM lugar só (aqui), então funciona automaticamente
 * em qualquer lugar do site que listar posts, sem precisar editar cada
 * página manualmente toda vez que uma nova listagem for criada.
 *
 * Efeito 1 — some de toda listagem/consulta que não seja a busca
 * explícita por essa categoria (a do feed da Área do Cliente).
 * Efeito 2 — mesmo com o link direto do post, quem não está logado
 * é redirecionado pra Área do Cliente (o conteúdo não fica acessível
 * só porque "não aparece na lista").
 */
add_action( 'pre_get_posts', function ( $query ) {
	if ( is_admin() ) {
		return;
	}
	// Não mexe na consulta que está explicitamente buscando essa categoria
	// (é exatamente o que o feed da Área do Cliente faz).
	if ( $query->get( 'category_name' ) === 'exclusivo-cliente' ) {
		return;
	}

	$categoria = get_category_by_slug( 'exclusivo-cliente' );
	if ( ! $categoria ) {
		return; // categoria ainda não foi criada no WP — não faz nada
	}

	$not_in = $query->get( 'category__not_in' );
	if ( ! is_array( $not_in ) ) {
		$not_in = $not_in ? array( $not_in ) : array();
	}
	$not_in[] = $categoria->term_id;
	$query->set( 'category__not_in', $not_in );
} );

// Bloqueia acesso direto ao post via link, se não estiver logado.
add_action( 'template_redirect', function () {
	if ( ! is_singular( 'post' ) || is_user_logged_in() ) {
		return;
	}
	if ( has_category( 'exclusivo-cliente' ) ) {
		wp_safe_redirect( home_url( '/area-do-cliente/' ) );
		exit;
	}
} );

/**
 * ═══════════════════════════════════════════════════════════════
 * ACESSO DIRETO AOS PDFs PROTEGIDOS (MONITOR) — VIA LOGIN, SEM SENHA
 * ═══════════════════════════════════════════════════════════════
 * O fluxo antigo (senha fixa por e-mail) fica marcado como legado —
 * o vínculo produto → página protegida agora é um CAMPO no próprio
 * produto do WooCommerce, preenchido direto no wp-admin. Nenhuma
 * edição de código é necessária pra cada novo Monitor/PDF: cria o
 * produto, cria a página protegida com senha (como já é feito hoje),
 * preenche o slug dessa página no campo do produto, e pronto — o
 * vínculo já existe. Quem compra e está logado entra sem senha.
 * A senha nativa da página continua existindo como redundância pra
 * quem ainda usa o fluxo antigo por e-mail.
 */

// Campo customizado na aba "Geral" de cada produto do WooCommerce.
add_action( 'woocommerce_product_options_general_product_data', function () {
	echo '<div class="options_group">';
	woocommerce_wp_text_input( array(
		'id'          => '_dts_content_page_slug',
		'label'       => 'Página protegida (Datastore)',
		'placeholder' => 'ex: pdf-monitor-38',
		'description' => 'Slug da página onde o PDF está embutido (a mesma que tem "Proteger com senha" ativado). Deixe vazio se este produto não tiver conteúdo protegido.',
		'desc_tip'    => true,
	) );
	echo '</div>';
} );

add_action( 'woocommerce_process_product_meta', function ( $post_id ) {
	if ( isset( $_POST['_dts_content_page_slug'] ) ) {
		update_post_meta( $post_id, '_dts_content_page_slug', sanitize_title( wp_unslash( $_POST['_dts_content_page_slug'] ) ) );
	}
} );

/**
 * Dado o ID de um produto, retorna o objeto WP_Post da página protegida
 * vinculada a ele (ou null se não houver vínculo configurado).
 */
function dts_get_protected_page_for_product( $product_id ) {
	$slug = get_post_meta( $product_id, '_dts_content_page_slug', true );
	if ( ! $slug ) {
		return null;
	}
	// Busca tanto em "Página" quanto em "Post" — o conteúdo protegido pode
	// ter sido criado como qualquer um dos dois tipos ao longo do tempo.
	$encontrado = get_page_by_path( $slug, OBJECT, array( 'page', 'post' ) );
	if ( $encontrado ) {
		return $encontrado;
	}
	// Reforço: busca direta caso o slug tenha algum formato que o método acima não pegue.
	$query = new WP_Query( array(
		'name'           => $slug,
		'post_type'      => 'any',
		'post_status'    => 'publish',
		'posts_per_page' => 1,
	) );
	return $query->have_posts() ? $query->posts[0] : null;
}

/**
 * Caminho inverso: dado o slug de uma página, retorna o ID do produto
 * que aponta pra ela (ou 0 se nenhum produto estiver vinculado).
 */
function dts_get_product_id_for_page_slug( $page_slug ) {
	global $wpdb;
	$product_id = $wpdb->get_var( $wpdb->prepare(
		"SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_dts_content_page_slug' AND meta_value = %s LIMIT 1",
		$page_slug
	) );
	return $product_id ? (int) $product_id : 0;
}

/**
 * Verifica se um usuário comprou um produto específico (pedido válido,
 * não cancelado/estornado/falho — mesma regra usada em "produtos adquiridos").
 */
function dts_user_has_purchased_product( $user_id, $product_id ) {
	if ( ! function_exists( 'wc_get_orders' ) ) {
		return false;
	}
	$orders = wc_get_orders( array(
		'customer' => $user_id,
		'limit'    => -1,
	) );
	foreach ( $orders as $order ) {
		$status = $order->get_status();
		if ( in_array( $status, array( 'cancelled', 'refunded', 'failed', 'trash' ), true ) ) {
			continue;
		}
		if ( ! $order->is_paid() && (float) $order->get_total() > 0 ) {
			continue;
		}
		foreach ( $order->get_items() as $item ) {
			if ( (int) $item->get_product_id() === (int) $product_id ) {
				return true;
			}
		}
	}
	return false;
}

/**
 * O gancho que efetivamente libera a página sem pedir senha.
 */
add_filter( 'post_password_required', function ( $required, $post ) {
	if ( ! $required || ! is_user_logged_in() ) {
		return $required; // já tá liberado, ou visitante não logado segue fluxo antigo (senha por e-mail)
	}

	$product_id = dts_get_product_id_for_page_slug( $post->post_name );
	if ( ! $product_id ) {
		return $required; // essa página não está vinculada a nenhum produto, não mexe em nada
	}

	if ( dts_user_has_purchased_product( get_current_user_id(), $product_id ) ) {
		return false; // é dono do produto, libera sem senha
	}
	return $required;
}, 10, 2 );

/**
 * MARCA D'ÁGUA + BLOQUEIO DE SELEÇÃO/CÓPIA NAS PÁGINAS PROTEGIDAS
 * ---------------------------------------------------------
 * Sobrepõe o nome e e-mail de quem está logado, discretamente, sobre
 * o conteúdo — desincentiva print/compartilhamento porque identifica
 * quem vazou. Importante: isso é um DESINCENTIVO, não um bloqueio
 * técnico real — não existe forma de impedir 100% uma captura de tela
 * (câmera de celular na tela sempre funciona, por exemplo). Combine
 * isso com o modo "Secure" do plugin PDF Embedder (já instalado) pra
 * reforçar ainda mais.
 */
add_filter( 'the_content', function ( $content ) {
	if ( is_admin() || ! is_singular( 'page' ) || ! is_user_logged_in() ) {
		return $content;
	}
	global $post;
	if ( ! dts_get_product_id_for_page_slug( $post->post_name ) ) {
		return $content; // não é uma página protegida vinculada a produto
	}
	$user = wp_get_current_user();
	$marca = esc_html( $user->display_name . ' · ' . $user->user_email . ' · ' . current_time( 'd/m/Y H:i' ) );
	$overlay = '<div aria-hidden="true" style="position:fixed;inset:0;pointer-events:none;z-index:99999;overflow:hidden;display:flex;flex-wrap:wrap;align-content:space-around;justify-content:space-around;transform:rotate(-28deg) scale(1.4);">';
	for ( $i = 0; $i < 12; $i++ ) {
		$overlay .= '<span style="font-family:sans-serif;font-weight:700;font-size:14px;color:rgba(0,0,0,0.06);white-space:nowrap;margin:40px;">' . $marca . '</span>';
	}
	$overlay .= '</div>';
	$overlay .= '<style>body.logged-in{-webkit-user-select:none;-moz-user-select:none;user-select:none}</style>';
	return $overlay . $content;
}, 20 );

/**
 * ═══════════════════════════════════════════════════════════════
 * RECUPERAÇÃO DE SENHA — 100% DENTRO DO SITE, SEM PASSAR PELO WP-LOGIN
 * ═══════════════════════════════════════════════════════════════
 */

// Reescreve o e-mail de recuperação pra apontar pra nossa página, não wp-login.php.
add_filter( 'retrieve_password_message', function ( $message, $key, $user_login, $user_data ) {
	$reset_url = add_query_arg( array(
		'login' => rawurlencode( $user_login ),
		'key'   => $key,
        'monitor' => dts_monitor_target(),
	), home_url( '/redefinir-senha/' ) );

	$msg  = "Olá,\n\n";
	$msg .= "Alguém solicitou a redefinição de senha da sua conta na Datastore.\n\n";
	$msg .= "Se foi você, clique no link abaixo para escolher uma nova senha:\n";
	$msg .= $reset_url . "\n\n";
	$msg .= "Se você não solicitou isso, pode ignorar este e-mail com segurança — sua senha continua a mesma.\n";
	return $msg;
}, 10, 4 );

add_filter( 'retrieve_password_title', function () {
	return 'Redefinição de senha — Datastore';
} );

// Processa o pedido de recuperação (form "Esqueci minha senha" na Área do Cliente).
add_action( 'wp_ajax_nopriv_dts_do_lostpassword', 'dts_handle_lostpassword' );
add_action( 'wp_ajax_dts_do_lostpassword', 'dts_handle_lostpassword' );
function dts_handle_lostpassword() {
	if ( ! isset( $_POST['dts_lost_nonce'] ) || ! wp_verify_nonce( $_POST['dts_lost_nonce'], 'dts_lost' ) ) {
		wp_die( 'Requisição inválida.' );
	}
	$email = sanitize_email( wp_unslash( $_POST['dts_lost_email'] ?? '' ) );
	if ( $email && is_email( $email ) && email_exists( $email ) ) {
		retrieve_password( $email );
	}
	// Redireciona com a mesma mensagem exista ou não a conta — não revela
	// se um e-mail está cadastrado no site (boa prática de segurança).
	wp_safe_redirect( add_query_arg( 'lost', '1', dts_monitor_login_url( dts_monitor_target() ) ) );
	exit;
}

// Processa a definição da nova senha (página /redefinir-senha/).
add_action( 'wp_ajax_nopriv_dts_do_resetpassword', 'dts_handle_resetpassword' );
add_action( 'wp_ajax_dts_do_resetpassword', 'dts_handle_resetpassword' );
function dts_handle_resetpassword() {
	if ( ! isset( $_POST['dts_reset_nonce'] ) || ! wp_verify_nonce( $_POST['dts_reset_nonce'], 'dts_reset' ) ) {
		wp_die( 'Requisição inválida.' );
	}
	$login = sanitize_text_field( wp_unslash( $_POST['dts_login'] ?? '' ) );
	$key   = sanitize_text_field( wp_unslash( $_POST['dts_key'] ?? '' ) );
	$pass1 = wp_unslash( $_POST['dts_new_password'] ?? '' );
	$pass2 = wp_unslash( $_POST['dts_new_password_confirm'] ?? '' );

	$user = check_password_reset_key( $key, $login );
	$voltar = add_query_arg( array( 'login' => rawurlencode( $login ), 'key' => $key, 'monitor' => dts_monitor_target() ), home_url( '/redefinir-senha/' ) );

	if ( is_wp_error( $user ) ) {
		wp_safe_redirect( add_query_arg( 'erro', 'link_invalido', $voltar ) );
		exit;
	}
	if ( empty( $pass1 ) || $pass1 !== $pass2 ) {
		wp_safe_redirect( add_query_arg( 'erro', 'senha_diferente', $voltar ) );
		exit;
	}
	if ( strlen( $pass1 ) < 6 ) {
		wp_safe_redirect( add_query_arg( 'erro', 'senha_curta', $voltar ) );
		exit;
	}

	reset_password( $user, $pass1 );
	wp_safe_redirect( add_query_arg( 'senha_redefinida', '1', dts_monitor_login_url( dts_monitor_target() ) ) );
	exit;
}

/**
 * UNIFICAR "MINHA CONTA" NATIVA DO WOOCOMMERCE COM A ÁREA DO CLIENTE
 * ---------------------------------------------------------
 * O WooCommerce tem sua própria página "Minha Conta" (/minha-conta/),
 * que continua existindo e sendo usada internamente pra fluxos como
 * o link de "definir senha" no e-mail de conta criada no checkout.
 * Isso criava dois ambientes de conta paralelos e confusos.
 *
 * Esta regra redireciona a página raiz e "Editar conta" do Woo pra
 * nossa Área do Cliente / Meu Perfil — vira um só lugar. Fluxos de
 * troca de senha em andamento (que chegam com parâmetros de chave
 * na URL) são deixados passar intactos, porque o WooCommerce precisa
 * processar essa chave nativamente antes de logar o usuário; depois
 * que a chave é consumida e a pessoa já está logada, a próxima
 * visita já cai no redirecionamento normal.
 */
add_action( 'template_redirect', function () {
	if ( is_admin() || ! function_exists( 'is_account_page' ) || ! is_account_page() ) {
		return;
	}
	// Deixa passar o fluxo nativo de redefinição/definição de senha em andamento.
	if ( isset( $_GET['action'] ) || isset( $_GET['reset-key'] ) || isset( $_GET['key'] ) || isset( $_GET['login'] ) ) {
		return;
	}

	global $wp;
	$is_edit_account = isset( $wp->query_vars['edit-account'] );
	$is_other_endpoint = false;
	foreach ( array( 'orders', 'downloads', 'edit-address', 'payment-methods', 'view-order' ) as $ep ) {
		if ( isset( $wp->query_vars[ $ep ] ) ) {
			$is_other_endpoint = true;
			break;
		}
	}
	if ( $is_other_endpoint ) {
		return; // Pedidos, Downloads, Endereços continuam nativos do Woo por enquanto.
	}

	wp_safe_redirect( $is_edit_account ? home_url( '/meu-perfil/' ) : home_url( '/area-do-cliente/' ) );
	exit;
} );

/**
 * CONTROLE DE TAMANHO DE FONTE — botão A-/A+ discreto, canto da tela.
 * ---------------------------------------------------------
 * Em vez de reescrever centenas de declarações de font-size espalhadas
 * pelos 13 templates (cada um com seu próprio bloco <style>), a pessoa
 * ganha controle direto: aumenta/diminui o zoom da página inteira,
 * preferência salva no navegador (localStorage), persiste entre visitas.
 * Usa "zoom" (suportado em Chrome/Safari/Edge — não em Firefox) por
 * escalar proporcionalmente tudo (texto, espaçamento, imagens) de uma vez,
 * sem quebrar nenhum layout em pixels fixos.
 */
add_action( 'wp_footer', function () {
	?>
	<div class="dts-font-adjust" role="group" aria-label="Ajustar tamanho do texto">
		<button type="button" data-df="-1" aria-label="Diminuir tamanho do texto">A−</button>
		<button type="button" data-df="0" aria-label="Tamanho padrão do texto">A</button>
		<button type="button" data-df="1" aria-label="Aumentar tamanho do texto">A+</button>
	</div>
	<style>
	.dts-font-adjust{position:fixed;bottom:20px;left:20px;z-index:500;display:flex;gap:2px;background:rgba(10,10,10,0.85);backdrop-filter:blur(10px);border-radius:999px;padding:4px;box-shadow:0 8px 24px rgba(0,0,0,0.25);}
	.dts-font-adjust button{border:none;background:none;color:rgba(255,255,255,0.75);font-family:var(--f, sans-serif);font-weight:700;font-size:12px;width:30px;height:30px;border-radius:999px;cursor:pointer;transition:background .2s,color .2s;display:flex;align-items:center;justify-content:center}
	.dts-font-adjust button:hover{background:rgba(255,255,255,0.12);color:#fff}
	.dts-font-adjust button[data-df="1"]{font-size:14px}
	@media(max-width:860px){.dts-font-adjust{bottom:14px;left:14px;transform:scale(0.92)}}
	</style>
	<script>
	(function(){
		var passos = [1, 1.08, 1.16, 1.24]; // padrão, +1, +2, +3 níveis
		var passosBaixo = [1, 0.94, 0.88];   // padrão, -1, -2 níveis
		var chave = 'dts_zoom_nivel';
		var nivel = parseInt(localStorage.getItem(chave) || '0', 10);

		function aplicar() {
			var fator = 1;
			if (nivel > 0) fator = passos[Math.min(nivel, passos.length - 1)];
			if (nivel < 0) fator = passosBaixo[Math.min(-nivel, passosBaixo.length - 1)];
			document.documentElement.style.zoom = fator;
		}
		aplicar();

		document.querySelectorAll('.dts-font-adjust button').forEach(function(btn){
			btn.addEventListener('click', function(){
				var acao = parseInt(btn.getAttribute('data-df'), 10);
				if (acao === 0) { nivel = 0; }
				else { nivel = Math.max(-2, Math.min(3, nivel + acao)); }
				localStorage.setItem(chave, nivel);
				aplicar();
			});
		});
	})();
	</script>
	<?php
} );

/**
 * TELA DE RECIBO (obrigado pelo pedido) — avisa que o produto já está
 * disponível na Área do Cliente e leva a pessoa pra lá automaticamente
 * com um contador regressivo, sem precisar adivinhar e-mail/onde clicar.
 */
add_action( 'woocommerce_thankyou', function ( $order_id ) {
	if ( ! $order_id ) {
		return;
	}
	$url_destino = home_url( '/area-do-cliente/' );
	?>
	<div style="margin:24px 0;padding:20px 24px;background:#EFF5FF;border:1px solid #C9DDFB;border-radius:14px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
		<div style="flex:1;min-width:240px;">
			<strong style="display:block;font-size:15px;color:#0A0A0A;margin-bottom:4px;">🎉 Seu produto já está disponível!</strong>
			<span style="font-size:13px;color:#444;">Acesse tudo o que você comprou direto na sua Área do Cliente.</span>
		</div>
		<a href="<?php echo esc_url( $url_destino ); ?>" style="font-weight:700;font-size:14px;color:#fff;background:#335DA8;padding:12px 20px;border-radius:8px;text-decoration:none;white-space:nowrap;">Ir agora →</a>
	</div>
	<div id="dts-thankyou-countdown" style="text-align:center;font-size:13px;color:#888;margin-bottom:24px;">
		Indo para sua Área do Cliente em <strong id="dts-countdown-num">6</strong>...
		<button type="button" id="dts-countdown-cancel" style="margin-left:10px;background:none;border:1px solid #ccc;border-radius:6px;padding:2px 10px;font-size:12px;color:#666;cursor:pointer;">Ficar aqui</button>
	</div>
	<script>
	(function(){
		var n = 6;
		var el = document.getElementById('dts-countdown-num');
		var wrap = document.getElementById('dts-thankyou-countdown');
		var cancelBtn = document.getElementById('dts-countdown-cancel');
		var cancelado = false;
		cancelBtn.addEventListener('click', function(){
			cancelado = true;
			wrap.style.display = 'none';
		});
		var timer = setInterval(function(){
			if (cancelado) { clearInterval(timer); return; }
			n--;
			if (n <= 0) {
				clearInterval(timer);
				window.location.href = <?php echo wp_json_encode( $url_destino ); ?>;
				return;
			}
			el.textContent = n;
		}, 1000);
	})();
	</script>
	<?php
}, 5 );

/**
 * CORREÇÃO DEFENSIVA — BOTÕES INVISÍVEIS NO CHECKOUT (texto branco em fundo branco)
 * ---------------------------------------------------------
 * O Fluid Checkout / WooCommerce nativo às vezes herdam estilo de botão
 * escuro (texto branco) sem herdar o fundo escuro correspondente, deixando
 * texto branco sobre fundo branco — ilegível. Isso não está nos meus 13
 * templates (é gerado pelo próprio WooCommerce/plugin), então a correção
 * é via CSS de reforço, direto nas páginas de carrinho/finalização.
 */
add_action( 'wp_head', function () {
	if ( ! function_exists( 'is_checkout' ) || ! ( is_checkout() || is_cart() ) ) {
		return;
	}
	?>
	<style>
	/* Garante contraste em qualquer botão/link de ação nessas páginas,
	   mesmo que o plugin não defina fundo explícito. */
	.woocommerce-checkout button, .woocommerce-checkout input[type="submit"],
	.woocommerce-cart button, .woocommerce-cart input[type="submit"],
	.fc-step__substep button, .fc-step__submit button,
	.wc-proceed-to-checkout .button, .checkout-button, #place_order {
		background-color: #0A0A0A !important;
		color: #ffffff !important;
		border-color: #0A0A0A !important;
	}
	.woocommerce-checkout button:hover, .woocommerce-checkout input[type="submit"]:hover,
	.woocommerce-cart button:hover, .woocommerce-cart input[type="submit"]:hover,
	#place_order:hover {
		background-color: #335DA8 !important;
		border-color: #335DA8 !important;
	}
	/* Links de texto simples (não-botão) continuam legíveis em fundo claro */
	.woocommerce-checkout a:not(.button), .woocommerce-cart a:not(.button) {
		color: #335DA8;
	}
	
/* ═══ TIPOGRAFIA v20 — corpo em fonte de sistema (à prova de erro) ═══
   CORPO DE TEXTO (tudo que herda de --f): pilha de sistema nativa — cada
   máquina usa a própria fonte (SF no Mac/iPhone, Segoe no Windows, Roboto
   no Android). Zero download, zero cache, zero clone pirata: não tem como falhar.
   TÍTULOS (h1-h6, incluindo os spans claros dentro deles): mantêm a
   Helvetica Neue da identidade — 'HN' embutida; no Safari, a de sistema Apple. */
:root{--f:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;--fhead:'HN','Helvetica Neue',Helvetica,Arial,sans-serif}
@supports (font:-apple-system-body){:root{--fhead:'Helvetica Neue',Helvetica,Arial,sans-serif}}
body{font-family:var(--f)}
h1,h2,h3,h4,h5,h6{font-family:var(--fhead)}
</style>
	<?php
} );

/* ─────────────────────────────────────────────
 * FORMULÁRIO DE CONTATO — envio via admin-ajax
 * Destino: contato@datastore.com.br
 * ───────────────────────────────────────────── */
function dts_contato_handler() {
	$nome     = isset( $_POST['nome'] ) ? sanitize_text_field( wp_unslash( $_POST['nome'] ) ) : '';
	$empresa  = isset( $_POST['empresa'] ) ? sanitize_text_field( wp_unslash( $_POST['empresa'] ) ) : '';
	$email    = isset( $_POST['email'] ) ? sanitize_email( wp_unslash( $_POST['email'] ) ) : '';
	$telefone = isset( $_POST['telefone'] ) ? sanitize_text_field( wp_unslash( $_POST['telefone'] ) ) : '';
	$mensagem = isset( $_POST['mensagem'] ) ? sanitize_textarea_field( wp_unslash( $_POST['mensagem'] ) ) : '';

	if ( empty( $nome ) || empty( $email ) || empty( $mensagem ) || ! is_email( $email ) ) {
		wp_send_json_error( array( 'msg' => 'invalid' ) );
	}

	$destino = 'contato@datastore.com.br';
	$assunto = 'Contato pelo site — ' . $nome;
	$corpo   = "Nome: {$nome}\n";
	$corpo  .= "Empresa: {$empresa}\n";
	$corpo  .= "E-mail: {$email}\n";
	$corpo  .= "Telefone: {$telefone}\n\n";
	$corpo  .= "Mensagem:\n{$mensagem}\n";

	$headers = array(
		'Content-Type: text/plain; charset=UTF-8',
		'Reply-To: ' . $nome . ' <' . $email . '>',
	);

	$ok = wp_mail( $destino, $assunto, $corpo, $headers );

	if ( $ok ) {
		wp_send_json_success();
	}
	wp_send_json_error( array( 'msg' => 'mail_failed' ) );
}
add_action( 'wp_ajax_dts_contato', 'dts_contato_handler' );
add_action( 'wp_ajax_nopriv_dts_contato', 'dts_contato_handler' );

// Acervo Monitor e cadastro — patch de migração.
require_once __DIR__ . '/dts-monitor-access.php';
// Perfil Datastore — cadastro com nível de confiança (barra gamificada).
require_once __DIR__ . '/dts-perfil.php';

/* ------------------------------------------------------------------
 * "Artigos" -> "News" nos rotulos que vem do banco (categoria e titulo da pagina)
 * ------------------------------------------------------------------ */
function dts_news_nome( $n ) { return ( is_string( $n ) && 0 === strcasecmp( trim( $n ), 'Artigos' ) ) ? 'News' : $n; }
add_filter( 'get_term', function ( $t ) { if ( $t instanceof WP_Term && 'category' === $t->taxonomy ) { $t->name = dts_news_nome( $t->name ); } return $t; } );
add_filter( 'get_terms', function ( $ts ) { if ( is_array( $ts ) ) { foreach ( $ts as $t ) { if ( $t instanceof WP_Term && 'category' === $t->taxonomy ) { $t->name = dts_news_nome( $t->name ); } } } return $ts; } );
add_filter( 'document_title_parts', function ( $p ) { if ( isset( $p['title'] ) ) { $p['title'] = dts_news_nome( $p['title'] ); } return $p; }, 99 );
add_filter( 'wpseo_title', function ( $t ) { return is_string( $t ) ? preg_replace( '/^Artigos\b/u', 'News', $t ) : $t; }, 99 );
add_filter( 'wpseo_opengraph_title', function ( $t ) { return is_string( $t ) ? preg_replace( '/^Artigos\b/u', 'News', $t ) : $t; }, 99 );
add_filter( 'the_title', function ( $t, $id = 0 ) { return ( ! is_admin() && 'page' === get_post_type( $id ) ) ? dts_news_nome( $t ) : $t; }, 99, 2 );

