<?php
declare(strict_types=1);
namespace Gameshow\Catalog;
defined('ABSPATH') || exit;

const ARTICLE_PROJECT_META = '_gs_article_project_id';

/** The public link contract never reveals a private, draft or protected target. */
function is_public_record(?\WP_Post $record, string $type): bool {
    return $record !== null && $record->post_type === $type &&
           $record->post_status === 'publish' && $record->post_password === '';
}

function public_project_for_article(int $article_id): ?\WP_Post {
    if (!is_public_record(get_post($article_id), 'post')) { return null; }
    $id = (int) get_post_meta($article_id, ARTICLE_PROJECT_META, true);
    if ($id <= 0) { return null; }
    $project = get_post($id);
    return is_public_record($project, 'gs_project') ? $project : null;
}

/** Return a bounded edition list, excluding articles that cease to be public. */
function public_articles_for_project(int $project_id): array {
    if (!is_public_record(get_post($project_id), 'gs_project')) { return []; }
    return get_posts([
        'post_type' => 'post', 'post_status' => 'publish', 'has_password' => false,
        'numberposts' => 6, 'meta_key' => ARTICLE_PROJECT_META, 'meta_value' => $project_id,
        'orderby' => ['date' => 'DESC', 'ID' => 'DESC'],
    ]);
}

function editorial_link_box(\WP_Post $post): void {
    wp_nonce_field('gs_link_article_project', 'gs_article_project_nonce');
    $selected = (int) get_post_meta($post->ID, ARTICLE_PROJECT_META, true);
    $projects = get_posts([
        'post_type' => 'gs_project', 'post_status' => 'publish', 'has_password' => false,
        'numberposts' => 100, 'orderby' => ['title' => 'ASC', 'ID' => 'ASC'],
    ]);
    if ($selected > 0 && !in_array($selected, wp_list_pluck($projects, 'ID'), true)) {
        $older = get_post($selected);
        if (is_public_record($older, 'gs_project')) { array_unshift($projects, $older); }
    }
    ?>
    <p><label for="gs-article-project">Projeto do Retro Lab</label></p>
    <select id="gs-article-project" name="gs_article_project">
        <option value="0">Sem projeto relacionado</option>
        <?php foreach ($projects as $project) : ?>
            <option value="<?php echo esc_attr((string) $project->ID); ?>" <?php selected($selected, $project->ID); ?>><?php
                echo esc_html($project->post_title . ' · #' . $project->ID);
            ?></option>
        <?php endforeach; ?>
    </select>
    <p>Mostra até 100 fichas publicadas. O vínculo não aparece para visitantes antes de a matéria também ser publicada.</p>
    <?php
}
add_action('add_meta_boxes_post', static function (): void {
    add_meta_box('gs-article-project', 'Retro Lab', __NAMESPACE__ . '\\editorial_link_box', 'post', 'side');
});

function persist_editorial_link(int $article_id): void {
    $nonce = $_POST['gs_article_project_nonce'] ?? null;
    $id = $_POST['gs_article_project'] ?? null;
    if (!is_string($nonce) || !wp_verify_nonce(sanitize_text_field(wp_unslash($nonce)), 'gs_link_article_project') ||
        !is_string($id) || !preg_match('/\A(?:0|[1-9][0-9]{0,17})\z/D', $id) ||
        !current_user_can('edit_post', $article_id) || wp_is_post_autosave($article_id) ||
        wp_is_post_revision($article_id) || get_post_type($article_id) !== 'post') {
        return;
    }
    if ($id === '0') {
        delete_post_meta($article_id, ARTICLE_PROJECT_META);
        return;
    }
    $project = get_post((int) $id);
    if (is_public_record($project, 'gs_project')) {
        update_post_meta($article_id, ARTICLE_PROJECT_META, (int) $id);
    }
}
add_action('save_post_post', __NAMESPACE__ . '\\persist_editorial_link');
