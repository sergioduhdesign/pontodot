<?php
/**
 * Área do Cliente: conteúdos que entram sozinhos.
 * 1) Sucessometria: posts da categoria "sucessometria" deste site.
 * 2) Direto do Marcus: artigos novos da revista Futurologia do Morar (lidos da revista a cada 30 min).
 * Aparece pelo gancho dts_area_cliente_feed, chamado em page-area-do-cliente.php. Criado em 15/12/2026.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

if ( ! defined( 'DTS_FUT_URL' ) ) { define( 'DTS_FUT_URL', 'https://futurologiadomorar.com.br' ); }

/** Artigos da revista, com guarda de 30 min e cópia de reserva se a revista não responder. */
function dts_area_fut_posts( $qtd = 6 ) {
	$chave = 'dts_fut_posts_v1';
	$cache = get_transient( $chave );
	if ( is_array( $cache ) ) { return array_slice( $cache, 0, $qtd ); }
	$itens = array();
	$r     = wp_remote_get( DTS_FUT_URL . '/wp-json/wp/v2/posts?per_page=12&_embed=wp:featuredmedia,wp:term', array( 'timeout' => 6, 'redirection' => 2 ) );
	if ( ! is_wp_error( $r ) && 200 === (int) wp_remote_retrieve_response_code( $r ) ) {
		$j = json_decode( wp_remote_retrieve_body( $r ), true );
		if ( is_array( $j ) ) {
			foreach ( $j as $p ) {
				if ( empty( $p['id'] ) || empty( $p['title']['rendered'] ) ) { continue; }
				$em  = isset( $p['_embedded'] ) && is_array( $p['_embedded'] ) ? $p['_embedded'] : array();
				$img = '';
				if ( ! empty( $em['wp:featuredmedia'][0] ) ) {
					$m = $em['wp:featuredmedia'][0];
					if ( ! empty( $m['media_details']['sizes']['medium_large']['source_url'] ) ) { $img = $m['media_details']['sizes']['medium_large']['source_url']; }
					elseif ( ! empty( $m['media_details']['sizes']['large']['source_url'] ) ) { $img = $m['media_details']['sizes']['large']['source_url']; }
					elseif ( ! empty( $m['source_url'] ) ) { $img = $m['source_url']; }
				}
				$cat = ! empty( $em['wp:term'][0][0]['name'] ) ? $em['wp:term'][0][0]['name'] : '';
				$itens[] = array(
					'id'     => (int) $p['id'],
					'titulo' => wp_strip_all_tags( html_entity_decode( $p['title']['rendered'], ENT_QUOTES, 'UTF-8' ) ),
					'link'   => isset( $p['link'] ) ? (string) $p['link'] : DTS_FUT_URL,
					'data'   => isset( $p['date'] ) ? (string) $p['date'] : '',
					'img'    => (string) $img,
					'cat'    => wp_strip_all_tags( html_entity_decode( (string) $cat, ENT_QUOTES, 'UTF-8' ) ),
				);
			}
		}
	}
	if ( $itens ) {
		set_transient( $chave, $itens, 30 * MINUTE_IN_SECONDS );
		update_option( 'dts_fut_posts_reserva', $itens, false );
	} else {
		$res = get_option( 'dts_fut_posts_reserva' );
		if ( is_array( $res ) ) { $itens = $res; }
		set_transient( $chave, $itens, 5 * MINUTE_IN_SECONDS );
	}
	return array_slice( $itens, 0, $qtd );
}

function dts_area_marcus_svg() {
	$f = __DIR__ . '/dts-marcus-araujo.svg';
	return is_readable( $f ) ? (string) file_get_contents( $f ) : '';
}

add_action( 'dts_area_cliente_feed', function () {
	if ( ! is_user_logged_in() ) { return; }

	$suc = new WP_Query( array(
		'category_name'       => 'sucessometria',
		'posts_per_page'      => 6,
		'post_status'         => 'publish',
		'ignore_sticky_posts' => true,
	) );
	$suc_cat  = get_category_by_slug( 'sucessometria' );
	$suc_link = $suc_cat ? get_category_link( $suc_cat ) : '';
	$fut      = dts_area_fut_posts( 6 );
	?>
	<style>
	.cliente-feed-title:has(+ .cliente-feed-empty),.cliente-feed-empty{display:none}
	.dtsf-sec{margin-top:56px}
	.cliente-feed-empty + .dtsf-sec{margin-top:0}
	.dtsf-top{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}
	.dtsf-top .cliente-feed-title{margin-bottom:0}
	.dtsf-todas{font-weight:700;font-size:12px;letter-spacing:.02em;color:var(--page-color);text-decoration:none;white-space:nowrap}
	.dtsf-todas:hover{text-decoration:underline}
	.dtsf-marcus{display:flex;align-items:center;gap:18px;padding:0 0 20px;margin-bottom:22px;border-bottom:1px solid rgba(255,255,255,.1)}
	.dtsf-marcus .dtsf-ma{height:44px;width:auto;flex-shrink:0;opacity:.92}
	.dtsf-marcus-t{min-width:0}
	.dtsf-selo{display:block;font-weight:700;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--page-color);margin-bottom:6px}
	.dtsf-marcus h3{font-weight:700;font-size:20px;letter-spacing:-.02em;line-height:1.2;color:var(--pure);margin:0 0 4px;text-wrap:balance}
	.dtsf-marcus p{font-weight:400;font-size:13px;line-height:1.5;color:var(--silver);margin:0;text-wrap:pretty}
	.dtsf-sec .card-v{cursor:pointer}
	#dtsf-ler{position:fixed;inset:0;z-index:600;background:rgba(0,0,0,.72);display:none;align-items:flex-start;justify-content:center;padding:5vh 16px;overflow:auto}
	#dtsf-ler.on{display:flex}
	.dtsf-folha{background:#fff;color:#0A0A0A;border-radius:16px;max-width:780px;width:100%;padding:0 0 40px;position:relative;overflow:hidden}
	.dtsf-barra{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;background:#0A0A0A;color:#fff;padding:12px 18px}
	.dtsf-barra .dtsf-ma{height:26px;width:auto}
	.dtsf-barra span{font-weight:700;font-size:11px;letter-spacing:.12em;text-transform:uppercase;flex:1;min-width:0}
	.dtsf-barra button{background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:99px;padding:8px 14px;font-weight:700;font-size:12px;cursor:pointer}
	.dtsf-barra button:hover{background:rgba(255,255,255,.22)}
	.dtsf-corpo{padding:32px 36px 0}
	.dtsf-corpo .dtsf-d{font-size:12px;color:#777;margin-bottom:10px}
	.dtsf-corpo h2{font-weight:700;font-size:clamp(24px,3.4vw,34px);letter-spacing:-.03em;line-height:1.12;margin:0 0 24px;color:#0A0A0A;text-wrap:balance}
	.dtsf-txt{font-size:16px;line-height:1.75;color:#222}
	.dtsf-txt p{margin:0 0 18px;text-wrap:pretty}
	.dtsf-txt h1,.dtsf-txt h2,.dtsf-txt h3,.dtsf-txt h4{font-weight:700;letter-spacing:-.02em;line-height:1.25;margin:30px 0 12px;font-size:21px;color:#0A0A0A}
	.dtsf-txt img,.dtsf-txt video,.dtsf-txt iframe{max-width:100%;height:auto;border-radius:10px}
	.dtsf-txt figure{margin:0 0 20px}
	.dtsf-txt a{color:#335DA8}
	.dtsf-txt blockquote{border-left:3px solid #0A0A0A;margin:0 0 20px;padding:4px 0 4px 18px;font-size:18px}
	.dtsf-fim{margin:28px 36px 0;padding-top:18px;border-top:1px solid #e6e6e6;font-size:13px;color:#666}
	.dtsf-fim a{color:#335DA8;font-weight:700;text-decoration:none}
	@media(max-width:860px){.dtsf-marcus{align-items:flex-start;gap:14px}.dtsf-marcus .dtsf-ma{height:34px}.dtsf-marcus h3{font-size:18px}.dtsf-corpo{padding:24px 20px 0}.dtsf-fim{margin:24px 20px 0}#dtsf-ler{padding:0}.dtsf-folha{border-radius:0;min-height:100vh}}
	</style>

	<?php if ( $suc->have_posts() ) : ?>
	<div class="dtsf-sec">
		<div class="dtsf-top">
			<div class="cliente-feed-title">Sucessometria</div>
			<?php if ( $suc_link ) : ?><a class="dtsf-todas" href="<?php echo esc_url( $suc_link ); ?>">Ver todas</a><?php endif; ?>
		</div>
		<div class="cliente-feed-grid">
			<?php while ( $suc->have_posts() ) : $suc->the_post(); ?>
			<a href="<?php the_permalink(); ?>" class="card-v">
				<?php if ( has_post_thumbnail() ) : ?>
					<?php the_post_thumbnail( 'large', array( 'class' => 'card-v-img', 'loading' => 'lazy' ) ); ?>
				<?php else : ?>
					<div class="card-v-img-placeholder" style="background:linear-gradient(135deg,var(--mid),var(--smoke));"></div>
				<?php endif; ?>
				<div class="card-v-body">
					<div class="card-v-tag" style="color:var(--page-color)"><?php echo esc_html( get_the_date() ); ?></div>
					<div class="card-v-title"><?php the_title(); ?></div>
					<span class="card-v-cta" style="color:var(--page-color)">Ler artigo</span>
				</div>
			</a>
			<?php endwhile; wp_reset_postdata(); ?>
		</div>
	</div>
	<?php endif; ?>

	<?php if ( $fut ) : $ma = dts_area_marcus_svg(); ?>
	<div class="dtsf-sec" id="dtsf-fut">
		<div class="dtsf-marcus">
			<?php echo $ma; // SVG do próprio tema ?>
			<div class="dtsf-marcus-t">
				<span class="dtsf-selo">Exclusivo para clientes Datastore</span>
				<h3>Direto do Marcus</h3>
				<p>Os artigos novos de Marcus Araujo na Futurologia do Morar chegam aqui assim que são publicados.</p>
			</div>
		</div>
		<div class="cliente-feed-grid">
			<?php foreach ( $fut as $a ) : $ts = $a['data'] ? strtotime( $a['data'] ) : 0; ?>
			<a href="<?php echo esc_url( $a['link'] ); ?>" class="card-v" data-fut="<?php echo (int) $a['id']; ?>" target="_blank" rel="noopener">
				<?php if ( $a['img'] ) : ?>
					<img class="card-v-img" src="<?php echo esc_url( $a['img'] ); ?>" alt="" loading="lazy" decoding="async">
				<?php else : ?>
					<div class="card-v-img-placeholder" style="background:linear-gradient(135deg,var(--mid),var(--smoke));"></div>
				<?php endif; ?>
				<div class="card-v-body">
					<div class="card-v-tag" style="color:var(--page-color)"><?php echo esc_html( $ts ? date_i18n( get_option( 'date_format' ), $ts ) : $a['cat'] ); ?></div>
					<div class="card-v-title"><?php echo esc_html( $a['titulo'] ); ?></div>
					<span class="card-v-cta" style="color:var(--page-color)">Ler aqui</span>
				</div>
			</a>
			<?php endforeach; ?>
		</div>
	</div>

	<div id="dtsf-ler" role="dialog" aria-modal="true" aria-label="Artigo de Marcus Araujo">
		<div class="dtsf-folha">
			<div class="dtsf-barra"><?php echo $ma; ?><span>Direto do Marcus</span><button type="button" id="dtsf-x">Fechar</button></div>
			<div class="dtsf-corpo"><div class="dtsf-d" id="dtsf-d"></div><h2 id="dtsf-h"></h2><div class="dtsf-txt" id="dtsf-t"></div></div>
			<div class="dtsf-fim">Publicado na revista Futurologia do Morar. <a id="dtsf-l" href="#" target="_blank" rel="noopener">Abrir na revista</a></div>
		</div>
	</div>
	<script>
	(function(){
		var FUT=<?php echo wp_json_encode( DTS_FUT_URL ); ?>,box=document.getElementById('dtsf-ler');if(!box)return;
		var h=document.getElementById('dtsf-h'),t=document.getElementById('dtsf-t'),d=document.getElementById('dtsf-d'),l=document.getElementById('dtsf-l');
		function fecha(){box.classList.remove('on');document.documentElement.style.overflow='';t.innerHTML=''}
		function limpa(html){var x=new DOMParser().parseFromString('<div>'+html+'</div>','text/html');x.querySelectorAll('script,style,link,form,input,button').forEach(function(e){e.remove()});x.querySelectorAll('*').forEach(function(e){[].slice.call(e.attributes).forEach(function(a){if(/^on/i.test(a.name)||(/^(href|src)$/i.test(a.name)&&/^\s*javascript:/i.test(a.value)))e.removeAttribute(a.name)})});x.querySelectorAll('a').forEach(function(a){a.target='_blank';a.rel='noopener'});return x.body.firstChild.innerHTML}
		document.addEventListener('click',function(ev){
			var c=ev.target.closest&&ev.target.closest('[data-fut]');
			if(c){if(ev.metaKey||ev.ctrlKey||ev.shiftKey)return;ev.preventDefault();var id=c.getAttribute('data-fut');
				h.textContent=c.querySelector('.card-v-title').textContent;d.textContent=c.querySelector('.card-v-tag').textContent;l.href=c.href;t.innerHTML='<p>Carregando o artigo.</p>';
				box.classList.add('on');box.scrollTop=0;document.documentElement.style.overflow='hidden';
				fetch(FUT+'/wp-json/wp/v2/posts/'+id+'?_fields=content,link').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){t.innerHTML=limpa(j.content.rendered)}).catch(function(){t.innerHTML='<p>Não consegui abrir o artigo aqui agora. Use o link abaixo para ler na revista.</p>'});
				return}
			if(ev.target.id==='dtsf-x'||ev.target===box)fecha();
		});
		document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&box.classList.contains('on'))fecha()});
	})();
	</script>
	<?php endif; ?>
	<?php
} );
