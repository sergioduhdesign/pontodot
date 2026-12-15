<?php
/** Acervo Monitor: acesso por conta e retorno ao conteúdo. */
if (!defined('ABSPATH')) { exit; }
function dts_monitor_catalog() {
    return array(2241=>'pdfmonitor',3554=>'pdf-monitor-34',4435=>'pdf-monitor-35',7478=>'pdf-monitor-36',11572=>'pdf-monitor-37',11882=>'pdf-monitor-38');
}
function dts_monitor_allowed($product_id) {
    if (!function_exists('wc_get_product') || !isset(dts_monitor_catalog()[(int)$product_id])) { return false; }
    $p = wc_get_product($product_id);
    return $p && $p->get_status()==='publish' && $p->get_price()!=='' && (float)$p->get_price()===0.0;
}
function dts_monitor_target() {
    $slug = sanitize_title(wp_unslash($_POST['dts_next'] ?? $_GET['monitor'] ?? ''));
    return in_array($slug,dts_monitor_catalog(),true) ? $slug : '';
}
function dts_monitor_login_url($slug='') {
    $url=home_url('/area-do-cliente/');
    return $slug ? add_query_arg('monitor',$slug,$url) : $url;
}
function dts_monitor_after_login($user_id) {
    $slug=dts_monitor_target();
    if (!$slug) { $slug=get_user_meta($user_id,'_dts_monitor_next',true); }
    delete_user_meta($user_id,'_dts_monitor_next');
    $id=array_search($slug,dts_monitor_catalog(),true);
    $page=$slug ? get_page_by_path($slug) : null;
    return $id && dts_monitor_allowed($id) && $page && $page->post_status==='publish'
        ? get_permalink($page) : home_url('/area-do-cliente/');
}
function dts_monitor_available_products($user_id,$purchased) {
    if (!$user_id || (int)$user_id!==get_current_user_id()) { return $purchased; }
    $items=array();$urls=array();
    foreach (dts_monitor_catalog() as $id=>$slug) {
        $page=get_page_by_path($slug);
        if (!dts_monitor_allowed($id) || !$page || $page->post_status!=='publish') { continue; }
        $p=wc_get_product($id);$url=get_permalink($page);
        $items[]=array('title'=>$p->get_name(),'url'=>$url,'date'=>'Acervo Monitor · acesso gratuito','image'=>get_the_post_thumbnail_url($id,'thumbnail'));
        $urls[$url]=true;
    }
    foreach ($purchased as $item) {
        if (!isset($urls[$item['url']])) { $items[]=$item;$urls[$item['url']]=true; }
    }
    // Do mais recente para o mais antigo: Monitor pela data da edição; os demais pela data do pedido.
    $ts=array();
    foreach ($items as $k=>$item) { $ts[$k]=dts_monitor_item_ts($item); }
    $ord=array_keys($items);
    usort($ord,function($a,$b) use ($ts){ return $ts[$a]===$ts[$b] ? $a-$b : ($ts[$a]>$ts[$b] ? -1 : 1); });
    $out=array();
    foreach ($ord as $k) { $out[]=$items[$k]; }
    return $out;
}
function dts_monitor_item_ts($item) {
    $slug=basename(untrailingslashit((string)wp_parse_url((string)($item['url'] ?? ''),PHP_URL_PATH)));
    $pid=$slug ? (int)array_search($slug,dts_monitor_catalog(),true) : 0;
    if (!$pid && $slug && function_exists('dts_get_product_id_for_page_slug')) { $pid=(int)dts_get_product_id_for_page_slug($slug); }
    if ($pid && function_exists('wc_get_product')) {
        $p=wc_get_product($pid);
        if ($p && $p->get_price()!=='' && (float)$p->get_price()===0.0 && $p->get_date_created()) { return (int)$p->get_date_created()->getTimestamp(); }
    }
    if (preg_match('~^(\d{2})/(\d{2})/(\d{4})$~',(string)($item['date'] ?? ''),$m)) { return (int)mktime(12,0,0,(int)$m[2],(int)$m[1],(int)$m[3]); }
    return 0;
}
add_filter('post_password_required',function($required,$post){
    if (!is_user_logged_in() || !($post instanceof WP_Post)) { return $required; }
    $id=array_search($post->post_name,dts_monitor_catalog(),true);
    return $id && dts_monitor_allowed($id) && $post->post_status==='publish' ? false : $required;
},30,2);
add_action('template_redirect',function(){
    if (is_admin() || wp_doing_ajax()) { return; }
    $path=trim((string)wp_parse_url(wp_unslash($_SERVER['REQUEST_URI'] ?? ''),PHP_URL_PATH),'/');
    $base=trim((string)wp_parse_url(home_url('/'),PHP_URL_PATH),'/');
    if ($base && strpos($path,$base.'/')===0) { $path=substr($path,strlen($base)+1); }
    // URLs presentes nos e-mails antigos. Redirecionamento temporário durante a transição.
    $aliases=array('acesso-ao-pdf-monitor-38-2o-tri-2026'=>'pdf-monitor-38','pdf-monitor-33'=>'pdfmonitor');
    if (isset($aliases[$path])) {
        nocache_headers();
        $slug=$aliases[$path];
        wp_safe_redirect(is_user_logged_in()?home_url('/'.$slug.'/'):dts_monitor_login_url($slug),302);exit;
    }
    // Cobrir também URLs como ?page_id=..., além do slug amigável.
    if (is_singular(array('page','post'))) {
        $queried=get_queried_object();
        if ($queried instanceof WP_Post && in_array($queried->post_name,dts_monitor_catalog(),true)) { $path=$queried->post_name; }
    }
    $id=array_search($path,dts_monitor_catalog(),true);
    if ($id && dts_monitor_allowed($id)) {
        nocache_headers();
        if (!is_user_logged_in()) { wp_safe_redirect(dts_monitor_login_url($path),302);exit; }
    }
    if (is_page(array('area-do-cliente','redefinir-senha','meu-perfil'))) { nocache_headers(); }
},1);
// Cadastro só habilita a conta após o link individual de definição de senha.
add_action('wp_ajax_nopriv_dts_monitor_register','dts_monitor_register');
add_action('wp_ajax_dts_monitor_register','dts_monitor_register');
function dts_monitor_register() {
    if (!isset($_POST['dts_register_nonce']) || !wp_verify_nonce($_POST['dts_register_nonce'],'dts_monitor_register')) { wp_die('Requisição expirada. Atualize a página e tente novamente.'); }
    $next=dts_monitor_target();$back=dts_monitor_login_url($next);
    if (is_user_logged_in()) { wp_safe_redirect(dts_monitor_after_login(get_current_user_id()));exit; }
    // Perfil Datastore (dts-perfil.php): essencial obrigatório + consentimento.
    $perfil=dts_perfil_limpar(wp_unslash((array)($_POST['dts_p'] ?? array())));
    $email=$perfil['email'];$name=$perfil['nome'];
    if (!dts_perfil_essencial_ok($perfil) || empty($_POST['dts_p_lgpd']) || !empty($_POST['dts_website'])) { wp_safe_redirect(add_query_arg('cadastro','dados',$back));exit; }
    $ipkey='dts_reg_ip_'.hash('sha256',($_SERVER['REMOTE_ADDR'] ?? '').wp_salt());
    $mailkey='dts_reg_mail_'.hash('sha256',strtolower($email).wp_salt());
    $count=(int)get_transient($ipkey);
    if ($count>=5 || get_transient($mailkey)) { wp_safe_redirect(add_query_arg('cadastro','aguarde',$back));exit; }
    set_transient($ipkey,$count+1,10*MINUTE_IN_SECONDS);set_transient($mailkey,1,2*MINUTE_IN_SECONDS);
    $existing=get_user_by('email',$email);
    if ($existing) {
        // Não muda perfil nem destino de uma conta existente a pedido de visitante.
        $sent=retrieve_password($existing->user_login);
    } else {
        if (!get_role('customer')) { wp_die('Cadastro indisponível. Verifique a instalação do WooCommerce.'); }
        $login='cliente_'.strtolower(wp_generate_password(16,false,false));
        $parts=explode(' ',$name,2);
        $uid=wp_insert_user(array('user_login'=>$login,'user_email'=>$email,'user_pass'=>wp_generate_password(40,true,true),'display_name'=>$name,'first_name'=>$parts[0],'last_name'=>$parts[1] ?? '','role'=>'customer','meta_input'=>array('_dts_monitor_pending'=>1,'_dts_monitor_next'=>$next,'dts_lgpd'=>time())));
        if (is_wp_error($uid)) { wp_safe_redirect(add_query_arg('cadastro','falha',$back));exit; }
        dts_perfil_salvar($uid,$perfil);
        $sent=retrieve_password($login);
    }
    wp_safe_redirect(add_query_arg('cadastro',is_wp_error($sent)?'email':'enviado',$back));exit;
}
add_filter('wp_authenticate_user',function($user){
    if (!is_wp_error($user) && get_user_meta($user->ID,'_dts_monitor_pending',true)) { return new WP_Error('dts_pending','Defina sua senha pelo link enviado ao seu e-mail.'); }
    return $user;
},30);
add_action('after_password_reset',function($user){delete_user_meta($user->ID,'_dts_monitor_pending');},10,1);
add_filter('retrieve_password_message',function($message,$key,$login,$user){
    if (!get_user_meta($user->ID,'_dts_monitor_pending',true)) { return $message; }
    $url=add_query_arg(array('login'=>$login,'key'=>$key,'monitor'=>get_user_meta($user->ID,'_dts_monitor_next',true)),home_url('/redefinir-senha/'));
    return "Olá,\n\nRecebemos seu cadastro na Datastore. Confirme seu e-mail e escolha sua senha pelo link abaixo:\n\n".$url."\n\nDepois, entre na Área do Cliente para consultar o acervo gratuito Datastore Monitor.\n\nSe você não solicitou o cadastro, ignore esta mensagem.\n";
},30,4);
function dts_monitor_registration_form() {
    $state=sanitize_key($_GET['cadastro'] ?? '');
    if ($state==='enviado') { ?>
      <div class="dtsp-intro dts-cad-ok">
        <div class="dtsp-intro-h">Amostra recebida.</div>
        <p class="dtsp-intro-p">Enviamos um link para o seu e-mail. É por ele que você define sua senha e ativa a conta. Depois, entre e veja seu nível de confiança na Área do Cliente.</p>
        <button type="button" class="login-btn" data-dts-tab="entrar">Já defini minha senha. Entrar</button>
      </div>
      <script>try{sessionStorage.removeItem('dts_cadastro_rascunho')}catch(e){}</script>
    <?php return; }
    $messages=array('dados'=>'Confira nome completo, e-mail, WhatsApp, empresa e a autorização de uso dos dados.','aguarde'=>'Aguarde alguns minutos antes de solicitar outro link.','falha'=>'Não foi possível concluir. Tente novamente.','email'=>'Não foi possível enviar o e-mail. Tente recuperar sua senha ou fale com a equipe.');
    $next=dts_monitor_target();
    ?>
    <div class="dtsp-intro">
      <div class="dtsp-intro-h">Antes de te entregar dados, a gente coleta os seus.</div>
      <p class="dtsp-intro-p">É assim em toda pesquisa Datastore, há 32 anos. Quanto mais a gente te conhece, mais precisa fica cada entrega: conteúdo, Monitor e atendimento pensados pra você.</p>
    </div>
    <?php if (isset($messages[$state])) { echo '<div class="login-erro">'.esc_html($messages[$state]).'</div>'; } ?>
    <form method="post" action="<?php echo esc_url(admin_url('admin-ajax.php')); ?>" class="dts-cad-form"<?php echo dts_perfil_form_attr('cadastro',array('restaurar'=>isset($messages[$state]))); ?>>
      <input type="hidden" name="action" value="dts_monitor_register">
      <input type="hidden" name="dts_next" value="<?php echo esc_attr($next); ?>">
      <?php wp_nonce_field('dts_monitor_register','dts_register_nonce'); ?>
      <?php dts_perfil_meter(0); ?>
      <?php dts_perfil_campos(array(),'cadastro'); ?>
      <div hidden><label>Website<input name="dts_website" tabindex="-1" autocomplete="off"></label></div>
      <button class="login-btn" type="submit" style="margin-top:20px"><?php echo $next ? 'Criar conta e acessar o acervo' : 'Criar minha conta'; ?></button>
      <p class="dtsp-after">Você recebe no e-mail um link para definir sua senha.</p>
    </form>
    <?php
}
