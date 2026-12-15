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
$editor = null;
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
    $post_request = static function (int $post_id, array $params): \WP_REST_Response {
        $core = new \WP_REST_Request('POST', '/wp/v2/posts/' . $post_id);
        $core->set_body_params($params);
        return rest_do_request($core);
    };
    $forbidden = $post_request($post, ['status' => 'publish']);
    must($forbidden->get_status() === 403 && get_post_status($post) === 'draft', 'Contributor published directly');
    $pending = $post_request($post, ['status' => 'pending']);
    must($pending->get_status() === 200 && get_post_status($post) === 'pending', 'Contributor cannot submit pending review');
    must(!in_array($post, ids(request('GET')), true), 'Pending review leaked to public query');

    $editor = wp_insert_user(['user_login' => 'editor_' . $login, 'user_pass' => wp_generate_password(32), 'role' => 'editor']);
    must(is_int($editor), 'Could not create disposable editor');
    wp_set_current_user($editor);
    $before = get_post_field('post_content', $post);
    $rev = _wp_put_post_revision($post);
    must(is_int($rev) && $rev > 0, 'Revision not created');
    must($post_request($post, ['content' => '<p>Revisão editorial.</p>'])->get_status() === 200, 'Editor could not revise');
    must(wp_restore_post_revision($rev) === $post && get_post_field('post_content', $post) === $before,
        'Revision did not restore original body');

    $future = gmdate('Y-m-d\TH:i:s', time() + 3600);
    $scheduled = $post_request($post, ['status' => 'future', 'date_gmt' => $future]);
    must($scheduled->get_status() === 200 && get_post_status($post) === 'future', 'Editor could not schedule');
    must(wp_next_scheduled('publish_future_post', [$post]) !== false, 'Scheduled event missing');
    do_action('publish_future_post', $post);
    must(get_post_status($post) === 'future' && !in_array($post, ids(request('GET')), true), 'Early trigger published a future record');
    // Simulate the clock passing for this one fixture while retaining status and
    // the registered core handler. This is not an external cron timing test.
    global $wpdb;
    $due = gmdate('Y-m-d H:i:s', time() - 60);
    must($wpdb->update($wpdb->posts, ['post_date_gmt' => $due, 'post_date' => get_date_from_gmt($due)], ['ID' => $post]) === 1, 'Could not advance fixture to due');
    clean_post_cache($post);
    do_action('publish_future_post', $post);
    must(get_post_status($post) === 'publish' && in_array($post, ids(request('GET')), true), 'Due event did not publish');
    wp_set_current_user(0);
    $secret = wp_insert_post(['post_type' => 'post', 'post_status' => 'publish', 'post_title' => 'Protected', 'post_password' => wp_generate_password()]);
    must(!in_array($secret, ids(request('GET')), true), 'Password-protected record leaked');
    must(post_type_exists('gs_project') && post_type_exists('gs_persona') && post_type_exists('gs_game'), 'Catalog registration missing');
    must(\Gameshow\Catalog\sanitize_field('gs_official_url', 'javascript:void(0)') === '', 'Unsafe source URL was accepted');
    must(\Gameshow\Catalog\sanitize_field('gs_evidence', 'invented') === '', 'Invalid evidence flag accepted');
    WP_CLI::success('Editorial smoke: auth, draft, XSS sanitization, replay, conflict, review permissions, revision restore, scheduled visibility and catalog checks passed.');
} finally {
    if ($post) {
        wp_clear_scheduled_hook('publish_future_post', [$post]);
        wp_delete_post($post, true);
    }
    if ($secret) wp_delete_post($secret, true);
    require_once ABSPATH . 'wp-admin/includes/user.php';
    wp_delete_user($id);
    if (is_int($editor)) wp_delete_user($editor);
}
