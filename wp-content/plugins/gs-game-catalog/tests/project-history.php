<?php
if (!defined('WP_CLI') || !WP_CLI || getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes') {
    throw new RuntimeException('Use apenas instalação descartável de QA.');
}
function history_assert(bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException($message);
}
$admin = get_users(['role' => 'administrator', 'number' => 1])[0];
wp_set_current_user($admin->ID);
$id = wp_insert_post(['post_type' => 'gs_project', 'post_status' => 'publish', 'post_title' => 'Fixture de histórico'], true);
history_assert(is_int($id), 'Criação falhou');
$nonce = wp_create_nonce('gs_save_history_' . $id);
$release = ['version' => '1.0', 'date' => '2024-02-29', 'source' => 'https://example.invalid/project/v1',
    'license' => 'Licença do fixture', 'notes' => '<b>Correção fictícia</b>'];
$save = static fn (array $rows, string $token = '') =>
    \Gameshow\Catalog\save_history($id, ['gs_history_nonce' => $token ?: $nonce, 'gs_history_rows' => wp_slash($rows)]);
history_assert(!$save([$release], 'invalid'), 'Nonce incorreto aceito');
history_assert($save([$release, ['version' => '0']]), 'Versões válidas não gravadas');
$rows = \Gameshow\Catalog\project_history($id);
history_assert(count($rows) === 2 && $rows[1]['version'] === '0' && $rows[0]['notes'] === 'Correção fictícia', 'Gravação não saneou e preservou versões');
foreach ([['date' => '2023-02-29'], ['source' => 'javascript:bad'], ['source' => '//example.invalid']] as $override) {
    history_assert(!$save([$override + $release]), 'Valor inválido aceito');
}
history_assert(!$save([$release, $release]), 'Duplicidade aceita');
history_assert(!$save(array_fill(0, 13, [])), 'Limite excedido aceito');
history_assert(\Gameshow\Catalog\project_history($id) === $rows, 'Erro modificou histórico anterior');
wp_set_current_user(0);
$public = rest_do_request(new \WP_REST_Request('GET', '/wp/v2/gs_project/' . $id));
history_assert(!isset($public->get_data()['meta'][\Gameshow\Catalog\HISTORY_META]), 'Metadado privado exposto na API nativa');
history_assert(!$save([]), 'Gravação anônima aceita');
// The enclosing run removes the entire disposable database.
echo 'History fixture post ID: ' . $id . PHP_EOL;
