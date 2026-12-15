<?php
if (!defined('WP_CLI') || !WP_CLI || getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes') {
    throw new RuntimeException('Use somente banco descartável.');
}
function checked_review(bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException($message);
}
wp_set_current_user(get_users(['role' => 'administrator', 'number' => 1])[0]->ID);
$id = wp_insert_post(['post_type'=>'post','post_title'=>'Review QA fictícia','post_status'=>'publish'], true);
checked_review(is_int($id), 'Fixture ausente');
$category = get_category_by_slug('reviews');
if (!$category) {
    $new = wp_insert_term('Reviews', 'category', ['slug'=>'reviews']);
    $category = get_category($new['term_id']);
}
$nonce = wp_create_nonce('gs_save_review_' . $id);
$save = static fn (string $score, string $token = '') => \Gameshow\Catalog\save_review_score($id, [
    'gs_review_nonce' => $token ?: $nonce,
    'gs_review_score' => $score,
]);
checked_review(!$save('10', 'wrong'), 'Nonce incorreto aceito');
checked_review($save('0,0'), 'Zero não gravado');
checked_review(\Gameshow\Catalog\public_review_facts($id) === null, 'Nota publicada fora da categoria');
wp_set_post_categories($id, [$category->term_id]);
checked_review(\Gameshow\Catalog\public_review_facts($id)['score'] !== '', 'Zero desapareceu da leitura');
checked_review($save('8,3'), 'Nota decimal não gravada');
foreach (['10,1', '-1', '1e1', '8,37', '<b>7</b>'] as $bad) {
    checked_review(!$save($bad), 'Nota inválida aceita');
    checked_review((string) get_post_meta($id, \Gameshow\Catalog\REVIEW_SCORE, true) === '83', 'Nota válida alterada');
}
wp_set_object_terms($id, 'Plataforma QA', 'gs_platform');
checked_review(\Gameshow\Catalog\public_review_facts($id)['platforms'] === ['Plataforma QA'], 'Plataforma não persistida');
wp_set_current_user(0);
checked_review(!$save('10'), 'Anônimo alterou nota');
echo 'Review fixture post ID: ' . $id . PHP_EOL;
