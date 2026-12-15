<?php
/**
 * Run only on a disposable WordPress database, using wp eval-file with
 * --skip-themes and the two Gameshow plugins activated.
 */
defined('ABSPATH') || exit;
if (!defined('WP_CLI') || !WP_CLI || getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes') {
    throw new RuntimeException('A smoke test requires an explicitly disposable WordPress CLI instance.');
}
function must(bool $ok, string $message): void {
    if (!$ok) {
        throw new RuntimeException($message);
    }
}
function request(string $method, array $params = [], ?string $key = null): \WP_REST_Response {
    $request = new \WP_REST_Request($method, '/editorial/v1/articles');
    if ($key !== null) {
        $request->set_header('Idempotency-Key', $key);
    }
    $request->set_body_params($params);
    return rest_do_request($request);
}
function ids(\WP_REST_Response $response): array {
    return array_column($response->get_data()['items'], 'id');
}
$key = wp_generate_uuid4();
$login = 'qa_' . str_replace('-', '', $key);
$id = wp_insert_user(['user_login' => $login, 'user_pass' => wp_generate_password(32), 'role' => 'contributor']);
must(is_int($id), 'Could not create disposable contributor');
$post = null;
$secret = null;
try {
    $params = ['title' => 'Demonstração descartável', 'content' => '<p>Amostra</p><script>window.untrusted=1</script>', 'status' => 'publish'];
    wp_set_current_user(0);
    $anonymous = request('POST', $params, $key);
    must(in_array($anonymous->get_status(), [401, 403], true), 'Anonymous write not denied');
    wp_set_current_user($id);
    must(request('POST', $params, 'invalid')->get_status() === 400, 'Bad key was accepted');
    $created = request('POST', $params, $key);
    must($created->get_status() === 201, 'Expected 201; got ' . $created->get_status() . ' ' . wp_json_encode($created->get_data()));
    $post = $created->get_data()['id'];
    must(get_post_status($post) === 'draft', 'API did not enforce draft');
    must(!str_contains(get_post_field('post_content', $post), '<script'), 'Script escaped sanitizer');
    must(request('POST', $params, $key)->get_data()['id'] === $post, 'Replay created another post');
    $params['title'] = 'Different';
    must(request('POST', $params, $key)->get_status() === 409, 'Conflicting replay not rejected');
    must(!in_array($post, ids(request('GET')), true), 'Draft leaked to public query');
    wp_set_current_user(0);
    // This is a distinct editor-side action, not the contributor API.
    wp_update_post(['ID' => $post, 'post_status' => 'publish']);
    must(in_array($post, ids(request('GET')), true), 'Published content not updated in public query');
    $secret = wp_insert_post(['post_type' => 'post', 'post_status' => 'publish', 'post_title' => 'Protected', 'post_password' => wp_generate_password()]);
    must(!in_array($secret, ids(request('GET')), true), 'Password-protected record leaked');
    must(post_type_exists('gs_project') && post_type_exists('gs_persona') && post_type_exists('gs_game'), 'Catalog registration missing');
    must(\Gameshow\Catalog\sanitize_field('gs_official_url', 'javascript:void(0)') === '', 'Unsafe source URL was accepted');
    must(\Gameshow\Catalog\sanitize_field('gs_evidence', 'invented') === '', 'Invalid evidence flag accepted');
    WP_CLI::success('Editorial smoke: auth, draft, XSS sanitization, replay, conflict, public visibility and catalog checks passed.');
} finally {
    if ($post) wp_delete_post($post, true);
    if ($secret) wp_delete_post($secret, true);
    require_once ABSPATH . 'wp-admin/includes/user.php';
    wp_delete_user($id);
}
