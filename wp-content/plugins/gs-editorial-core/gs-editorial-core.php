<?php
/**
 * Plugin Name: Núcleo Editorial
 * Description: Contrato REST para leitura pública e criação de rascunhos.
 * Version: 0.1.0
 * Requires PHP: 8.1
 */
declare(strict_types=1);
namespace Gameshow\Editorial;
defined('ABSPATH') || exit;

add_action('rest_api_init', static function (): void {
    register_rest_route('editorial/v1', '/articles', [
        [
            'methods' => 'GET',
            'permission_callback' => '__return_true',
            'args' => [
                'page' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 500, 'default' => 1],
                'per_page' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 25, 'default' => 10],
            ],
            'callback' => __NAMESPACE__ . '\\articles',
        ],
        [
            'methods' => 'POST',
            'permission_callback' => static fn () => is_user_logged_in() && current_user_can('edit_posts'),
            'args' => [
                'title' => ['type' => 'string', 'required' => true, 'minLength' => 1, 'maxLength' => 200],
                'content' => ['type' => 'string', 'required' => true, 'maxLength' => 50000],
            ],
            'callback' => __NAMESPACE__ . '\\draft',
        ],
    ]);
});

function articles(\WP_REST_Request $request): \WP_REST_Response {
    $query = new \WP_Query([
        'post_type' => 'post', 'post_status' => 'publish', 'has_password' => false,
        'ignore_sticky_posts' => true, 'orderby' => ['date' => 'DESC', 'ID' => 'DESC'],
        'paged' => (int) $request['page'], 'posts_per_page' => (int) $request['per_page'],
    ]);
    $items = [];
    foreach ($query->posts as $post) {
        $items[] = [
            'id' => $post->ID,
            'slug' => $post->post_name,
            'title' => wp_strip_all_tags($post->post_title),
            'excerpt' => wp_trim_words(wp_strip_all_tags(strip_shortcodes($post->post_excerpt ?: $post->post_content)), 35),
            'url' => get_permalink($post),
            'published_at' => get_post_time(DATE_ATOM, true, $post),
            'modified_at' => get_post_modified_time(DATE_ATOM, true, $post),
        ];
    }
    return new \WP_REST_Response(['items' => $items, 'total' => (int) $query->found_posts, 'pages' => (int) $query->max_num_pages]);
}

function draft(\WP_REST_Request $request): \WP_REST_Response|\WP_Error {
    global $wpdb;
    $key = (string) $request->get_header('idempotency-key');
    if (!preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/i', $key)) {
        return new \WP_Error('editorial_invalid_key', 'Idempotency-Key deve ser um UUID.', ['status' => 400]);
    }
    $title = sanitize_text_field((string) $request['title']);
    if ($title === '') {
        return new \WP_Error('editorial_invalid_title', 'Informe um título.', ['status' => 400]);
    }
    $content = wp_kses_post((string) $request['content']);
    $author = get_current_user_id();
    $scope = hash('sha256', DB_NAME . '|' . $wpdb->prefix . '|' . $author . '|' . strtolower($key));
    $digest = hash('sha256', wp_json_encode([$title, $content], JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR));
    // MySQL/MariaDB advisory lock; do not write if the host disallows it.
    $locked = $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 2)', $scope));
    if ((string) $locked !== '1') {
        return new \WP_Error('editorial_busy', 'Operação indisponível. Tente novamente com a mesma chave.', ['status' => 503]);
    }
    try {
        $identity = 'editorial-' . $scope;
        // post_name can change on editorial publication. GUID is a stable local
        // identifier; the lock key already scopes replay to the original author.
        $guid = 'urn:editorial:' . $identity . ':' . $digest;
        $row = $wpdb->get_row($wpdb->prepare(
            "SELECT ID, guid, post_status FROM {$wpdb->posts} WHERE post_type = %s AND guid LIKE %s LIMIT 1",
            'post', $wpdb->esc_like('urn:editorial:' . $identity . ':') . '%'
        ));
        if ($wpdb->last_error !== '') {
            return new \WP_Error('editorial_lookup_failed', 'Não foi possível verificar a chave.', ['status' => 503]);
        }
        if ($row !== null) {
            if (!hash_equals($guid, $row->guid)) {
                return new \WP_Error('editorial_key_conflict', 'Chave já utilizada com outro conteúdo.', ['status' => 409]);
            }
            if (!current_user_can('edit_post', (int) $row->ID)) {
                return new \WP_Error('editorial_forbidden', 'Sem acesso ao registro.', ['status' => 403]);
            }
            return new \WP_REST_Response(['id' => (int) $row->ID, 'status' => $row->post_status, 'replayed' => true]);
        }
        $id = wp_insert_post(wp_slash([
            'post_author' => $author, 'post_type' => 'post', 'post_status' => 'draft',
            'post_title' => $title, 'post_content' => $content, 'guid' => $guid,
        ]), true);
        if (is_wp_error($id) || !$id) {
            return new \WP_Error('editorial_write_failed', 'Não foi possível salvar o rascunho.', ['status' => 500]);
        }
        return new \WP_REST_Response(['id' => $id, 'status' => 'draft', 'replayed' => false], 201);
    } finally {
        $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $scope));
    }
}

require_once __DIR__ . '/image-focus.php';
