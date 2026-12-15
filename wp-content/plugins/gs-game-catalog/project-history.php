<?php
/** Version-level Retro Lab history; separate from the project's current facts. */
declare(strict_types=1);
namespace Gameshow\Catalog;
defined('ABSPATH') || exit;

const HISTORY_META = '_gs_project_history';
const HISTORY_LIMIT = 12;
const HISTORY_FIELDS = [
    'version' => 'Versão',
    'date' => 'Data (AAAA-MM-DD)',
    'source' => 'Fonte oficial (HTTPS)',
    'license' => 'Licença informada para esta versão',
    'notes' => 'O que mudou',
];

add_action('init', static function (): void {
    register_post_meta('gs_project', HISTORY_META, [
        'type' => 'array', 'single' => true, 'show_in_rest' => false,
        'revisions_enabled' => true,
        'auth_callback' => static fn ($allowed, $key, $post_id) => current_user_can('edit_post', $post_id),
    ]);
}, 20);

function project_history(int $id): array {
    $rows = get_post_meta($id, HISTORY_META, true);
    return is_array($rows) ? $rows : [];
}

function normalize_history(array $rows): array|\WP_Error {
    if (count($rows) > HISTORY_LIMIT) {
        return new \WP_Error('gs_history_limit');
    }
    $clean = [];
    $seen = [];
    foreach ($rows as $row) {
        if (!is_array($row)) {
            return new \WP_Error('gs_history_shape');
        }
        $item = [];
        foreach (HISTORY_FIELDS as $key => $label) {
            $value = $row[$key] ?? '';
            if (!is_string($value) || strlen($value) > 500) {
                return new \WP_Error('gs_history_shape');
            }
            $item[$key] = sanitize_text_field($value);
        }
        if (implode('', $item) === '') {
            continue; // Entirely blank rows do not represent releases.
        }
        $version = strtolower($item['version']);
        if ($item['version'] === '' || isset($seen[$version]) || strlen($item['version']) > 80) {
            return new \WP_Error('gs_history_version');
        }
        $date = $item['date'];
        if ($date !== '' && (!preg_match('/\A(\d{4})-(\d{2})-(\d{2})\z/D', $date, $pieces)
            || !checkdate((int) $pieces[2], (int) $pieces[3], (int) $pieces[1]))) {
            return new \WP_Error('gs_history_date');
        }
        if ($item['source'] !== '') {
            $item['source'] = sanitize_field('gs_official_url', $item['source']);
            if ($item['source'] === '') {
                return new \WP_Error('gs_history_source');
            }
        }
        $seen[$version] = true;
        $clean[] = $item;
    }
    return $clean;
}

add_action('add_meta_boxes_gs_project', static function (): void {
    add_meta_box('gs-project-history', 'Histórico de versões do Retro Lab', __NAMESPACE__ . '\\history_box', 'gs_project');
});

function history_box(\WP_Post $post): void {
    wp_nonce_field('gs_save_history_' . $post->ID, 'gs_history_nonce');
    $rows = project_history($post->ID);
    echo '<p>Informe as versões na ordem desejada. O nome da versão é obrigatório. Não deduza data ou licença; deixe em branco quando não houver fonte. Para remover, limpe toda a linha.</p>';
    for ($i = 0; $i < HISTORY_LIMIT; $i++) {
        printf('<details%s><summary>Versão %d</summary>', isset($rows[$i]) || $i === count($rows) ? ' open' : '', $i + 1);
        foreach (HISTORY_FIELDS as $key => $label) {
            $id = 'gs-history-' . $i . '-' . $key;
            printf('<p><label for="%s">%s</label><br><input class="widefat" id="%s" name="gs_history_rows[%d][%s]" value="%s" maxlength="%d" type="%s"></p>',
                esc_attr($id), esc_html($label), esc_attr($id), $i, esc_attr($key),
                esc_attr($rows[$i][$key] ?? ''), $key === 'version' ? 80 : 500,
                $key === 'source' ? 'url' : 'text');
        }
        echo '</details>';
    }
}

function save_history(int $id, array $request): bool {
    $nonce = $request['gs_history_nonce'] ?? null;
    $rows = $request['gs_history_rows'] ?? null;
    if (get_post_type($id) !== 'gs_project' || !is_string($nonce) ||
        !wp_verify_nonce(wp_unslash($nonce), 'gs_save_history_' . $id) ||
        !is_array($rows) || !current_user_can('edit_post', $id) ||
        wp_is_post_autosave($id) || wp_is_post_revision($id)) {
        return false;
    }
    $clean = normalize_history(wp_unslash($rows));
    if (is_wp_error($clean)) {
        add_filter('redirect_post_location', static fn ($url) => add_query_arg('gs_history_invalid', '1', $url));
        return false;
    }
    update_post_meta($id, HISTORY_META, wp_slash($clean));
    return true;
}

add_action('save_post_gs_project', static function (int $id): void { save_history($id, $_POST); });
add_action('admin_notices', static function (): void {
    $screen = get_current_screen();
    if ($screen && $screen->id === 'gs_project' && ($_GET['gs_history_invalid'] ?? '') === '1') {
        echo '<div class="notice notice-error"><p>O histórico não foi alterado. Use versões distintas, datas válidas em AAAA-MM-DD, links HTTPS e apenas o número de entradas previsto no formulário.</p></div>';
    }
});
