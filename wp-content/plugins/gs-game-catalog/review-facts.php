<?php
declare(strict_types=1);
namespace Gameshow\Catalog;
defined('ABSPATH') || exit;

const REVIEW_SCORE = '_gs_review_score_tenths';

add_action('init', static function (): void {
    register_post_meta('post', REVIEW_SCORE, [
        'type' => 'integer', 'single' => true, 'show_in_rest' => false,
        'revisions_enabled' => true,
        'auth_callback' => static fn ($allowed, $key, $post_id) => current_user_can('publish_posts') && current_user_can('edit_post', $post_id),
    ]);
}, 20);

/** Score is an explicit editorial assessment, never derived from a slug or category. */
function parse_review_score(string $value): ?int {
    if (preg_match('/\A(10)(?:[,.]0)?\z/', $value)) return 100;
    if (!preg_match('/\A([0-9])(?:[,.]([0-9]))?\z/', $value, $parts)) return null;
    return (int) $parts[1] * 10 + (int) ($parts[2] ?? 0);
}

function public_review_facts(int $id): ?array {
    if (!is_public_record(get_post($id), 'post') || !has_category('reviews', $id)) return null;
    $raw = get_post_meta($id, REVIEW_SCORE, true);
    $score = preg_match('/\A(?:[0-9]|[1-9][0-9]|100)\z/', (string) $raw)
        ? number_format_i18n((int) $raw / 10, 1) : '';
    $terms = get_the_terms($id, 'gs_platform');
    return ['score' => $score, 'platforms' => is_array($terms) ? wp_list_pluck($terms, 'name') : []];
}

add_action('add_meta_boxes_post', static function (): void {
    if (!current_user_can('publish_posts')) return;
    add_meta_box('gs-review-score', 'Nota da review', __NAMESPACE__ . '\\review_score_box', 'post');
});

function review_score_box(\WP_Post $post): void {
    wp_nonce_field('gs_save_review_' . $post->ID, 'gs_review_nonce');
    $raw = get_post_meta($post->ID, REVIEW_SCORE, true);
    $value = $raw === '' ? '' : str_replace('.', ',', number_format((int) $raw / 10, 1, '.', ''));
    printf('<label for="gs-review-score-field">Nota (0 a 10)</label><br><input id="gs-review-score-field" name="gs_review_score" type="text" inputmode="decimal" maxlength="4" value="%s">', esc_attr($value));
    echo '<p>Use até uma casa decimal ou deixe vazio para não exibir nota. A nota aparece apenas na categoria Reviews. Selecione as plataformas avaliadas na caixa Plataformas do editor.</p>';
}

function save_review_score(int $id, array $request): bool {
    $nonce = $request['gs_review_nonce'] ?? null;
    $value = $request['gs_review_score'] ?? null;
    if (get_post_type($id) !== 'post' || !is_string($nonce) || !is_string($value)
        || !current_user_can('publish_posts') || !current_user_can('edit_post', $id)
        || !wp_verify_nonce(wp_unslash($nonce), 'gs_save_review_' . $id)
        || wp_is_post_revision($id) || wp_is_post_autosave($id)) return false;

    $value = trim(wp_unslash($value));
    if ($value === '') {
        delete_post_meta($id, REVIEW_SCORE);
        return true;
    }
    $score = parse_review_score($value);
    if ($score === null) {
        add_filter('redirect_post_location', static fn ($url) => add_query_arg('gs_review_invalid', '1', $url));
        return false;
    }
    update_post_meta($id, REVIEW_SCORE, $score);
    return true;
}

add_action('save_post_post', static function (int $id): void { save_review_score($id, $_POST); });
add_action('admin_notices', static function (): void {
    $screen = get_current_screen();
    if ($screen && $screen->id === 'post' && ($_GET['gs_review_invalid'] ?? '') === '1') {
        echo '<div class="notice notice-error"><p>A nota não foi alterada. Informe um valor de 0 a 10 com até uma casa decimal.</p></div>';
    }
});
