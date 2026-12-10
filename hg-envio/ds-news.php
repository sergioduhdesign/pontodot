<?php
// Datastore: "Artigos" -> "News". Uso unico, protegido por token. ?t=TOKEN&m=ver (so lista) | m=aplicar. Apaga a si mesmo ao aplicar.
$HASH = '7f09854c7c4b49a4af1d4bf59e9ddc8bc30a9717595aaf11186c70d4d3876f9d';
if (!isset($_GET['t']) || !hash_equals($HASH, hash('sha256', $_GET['t']))) { http_response_code(404); exit; }
header('Content-Type: text/plain; charset=utf-8');
require __DIR__ . '/wp-load.php';
global $wpdb;
$aplicar = (($_GET['m'] ?? 'ver') === 'aplicar');
$re = '/\bartigos?\b/iu';
function troca($s) {
  return preg_replace_callback('/\b(artigos?)\b/iu', function ($m) {
    $w = $m[1]; $plural = mb_strtolower($w) === 'artigos';
    $n = 'News';
    if ($w === mb_strtoupper($w)) $n = 'NEWS';
    elseif ($w === mb_strtolower($w)) $n = 'news';
    return $n;
  }, $s);
}
function snip($s, $re) { if (preg_match($re, $s, $m, PREG_OFFSET_CAPTURE)) { $o = max(0, $m[0][1] - 40); return str_replace(["\n","\r"], ' ', mb_strcut($s, $o, 110)); } return ''; }
$log = [];
// 1) itens de menu (titulo e url), paginas (titulo e slug), termos
$rows = $wpdb->get_results("SELECT ID, post_type, post_status, post_title, post_name FROM {$wpdb->posts} WHERE post_status IN ('publish','draft','private') AND post_type IN ('nav_menu_item','page') AND (post_title REGEXP 'artigo' OR post_name REGEXP 'artigo')");
foreach ($rows as $r) {
  $log[] = "POST {$r->ID} [{$r->post_type}/{$r->post_status}] titulo='{$r->post_title}' slug='{$r->post_name}'";
  if ($aplicar) {
    $novoT = troca($r->post_title);
    $novoS = ($r->post_type === 'page') ? preg_replace('/artigos?/i', 'news', $r->post_name) : $r->post_name;
    $wpdb->update($wpdb->posts, ['post_title' => $novoT, 'post_name' => $novoS], ['ID' => $r->ID]);
  }
}
$meta = $wpdb->get_results("SELECT meta_id, post_id, meta_key, meta_value FROM {$wpdb->postmeta} WHERE meta_key='_menu_item_url' AND meta_value REGEXP 'artigo'");
foreach ($meta as $m) {
  $log[] = "MENU-URL post {$m->post_id}: {$m->meta_value}";
  if ($aplicar) $wpdb->update($wpdb->postmeta, ['meta_value' => preg_replace('/artigos?/i', 'news', $m->meta_value)], ['meta_id' => $m->meta_id]);
}
$terms = $wpdb->get_results("SELECT t.term_id, t.name, t.slug, x.taxonomy FROM {$wpdb->terms} t JOIN {$wpdb->term_taxonomy} x ON x.term_id=t.term_id WHERE t.name REGEXP 'artigo' OR t.slug REGEXP 'artigo'");
foreach ($terms as $t) {
  $log[] = "TERMO {$t->term_id} [{$t->taxonomy}] nome='{$t->name}' slug='{$t->slug}'";
  if ($aplicar) $wpdb->update($wpdb->terms, ['name' => troca($t->name), 'slug' => preg_replace('/artigos?/i', 'news', $t->slug)], ['term_id' => $t->term_id]);
}
// 2) Elementor (paginas/modelos): so textos de widgets, nao o conteudo dos artigos
$el = $wpdb->get_results("SELECT m.meta_id, m.post_id, p.post_type, p.post_title, m.meta_value FROM {$wpdb->postmeta} m JOIN {$wpdb->posts} p ON p.ID=m.post_id WHERE m.meta_key='_elementor_data' AND m.meta_value REGEXP 'artigo' AND p.post_type NOT IN ('post','revision')");
foreach ($el as $e) {
  preg_match_all('/.{0,50}artigos?.{0,50}/iu', $e->meta_value, $mm);
  $log[] = "ELEMENTOR post {$e->post_id} [{$e->post_type}] '{$e->post_title}': " . count($mm[0]) . ' ocorrencias';
  foreach ($mm[0] as $x) $log[] = '    ... ' . str_replace(["\n","\r"], ' ', $x);
  if ($aplicar) {
    $j = json_decode($e->meta_value, true);
    if (is_array($j)) {
      $f = function (&$n) use (&$f) { foreach ($n as $k => &$v) { if (is_array($v)) $f($v); elseif (is_string($v) && in_array($k, ['title','editor','text','title_text','description_text','heading_title','label','link_text','alt'], true) && preg_match('/\bartigos?\b/iu', $v)) $v = troca($v); } };
      $f($j);
      update_post_meta($e->post_id, '_elementor_data', wp_slash(wp_json_encode($j)));
    }
  }
}
// 3) opcoes (menus de tema, widgets, theme mods)
$op = $wpdb->get_results("SELECT option_id, option_name, LENGTH(option_value) len FROM {$wpdb->options} WHERE option_value REGEXP 'artigo' AND option_name NOT LIKE '\_transient%' AND option_name NOT LIKE '\_site\_transient%' AND option_name NOT LIKE 'wpseo%' AND option_name NOT LIKE 'rewrite%' LIMIT 60");
foreach ($op as $o) $log[] = "OPCAO {$o->option_name} ({$o->len} bytes)";
if ($aplicar) {
  if (function_exists('flush_rewrite_rules')) flush_rewrite_rules();
  if (class_exists('\Elementor\Plugin')) { try { \Elementor\Plugin::$instance->files_manager->clear_cache(); } catch (Throwable $e) {} }
  @unlink(__FILE__);
}
echo ($aplicar ? "APLICADO\n" : "SO LEITURA\n") . implode("\n", $log) . "\n";
