<?php
// Run through WP-CLI only on disposable data.
if (!defined('WP_CLI') || !WP_CLI || getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes' ||
    wp_get_environment_type() !== 'local' || get_option('blog_public')) {
    throw new RuntimeException('Test requires a private disposable local WordPress.');
}
function gs_links_check($value, string $message): void {
    if (!$value) { throw new RuntimeException($message); }
}
function gs_links_record(string $type, string $status): int {
    $id = wp_insert_post(['post_type'=>$type,'post_status'=>$status,'post_title'=>'Vínculo fictício de QA'], true);
    gs_links_check(is_int($id) && $id > 0, 'Failed to create isolated test data.');
    return $id;
}
function gs_links_form(int $article, $target, $nonce): void {
    $_POST = ['gs_article_project' => $target, 'gs_article_project_nonce' => $nonce];
    \Gameshow\Catalog\persist_editorial_link($article);
}
$ids = [];
$users = [];
try {
    foreach (['editor', 'subscriber'] as $role) {
        $uid = wp_insert_user(['user_login'=>'qa_links_' . str_replace('-', '', wp_generate_uuid4()),'user_pass'=>wp_generate_password(32),'role'=>$role]);
        gs_links_check(is_int($uid), 'Failed to prepare QA user.');
        $users[] = $uid;
    }
    [$editor, $subscriber] = $users;
    wp_set_current_user($editor);
    $ids[] = $project = gs_links_record('gs_project', 'publish');
    $ids[] = $draft_project = gs_links_record('gs_project', 'draft');
    $ids[] = $article = gs_links_record('post', 'draft');
    $ids[] = $invalid = gs_links_record('page', 'publish');
    $key = \Gameshow\Catalog\ARTICLE_PROJECT_META;

    // Valid nonce without permission must not save.
    wp_set_current_user($subscriber);
    gs_links_form($article, (string) $project, wp_create_nonce('gs_link_article_project'));
    gs_links_check(get_post_meta($article, $key, true) === '', 'Subscriber changed link.');

    wp_set_current_user($editor);
    gs_links_form($article, (string) $project, 'invalid');
    gs_links_check(get_post_meta($article, $key, true) === '', 'Forged nonce changed link.');
    $nonce = wp_create_nonce('gs_link_article_project');
    foreach ([(string)$draft_project, (string)$invalid, '-1', ['7']] as $bad) {
        gs_links_form($article, $bad, $nonce);
        gs_links_check(get_post_meta($article, $key, true) === '', 'Invalid link target was accepted.');
    }
    gs_links_form($article, (string) $project, $nonce);
    gs_links_check((int)get_post_meta($article,$key,true) === $project, 'Editor failed to link valid project.');
    unset($_POST['gs_article_project_nonce'], $_POST['gs_article_project']);
    gs_links_check(\Gameshow\Catalog\public_project_for_article($article) === null, 'Draft article exposed relation.');
    gs_links_check(\Gameshow\Catalog\public_articles_for_project($project) === [], 'Draft article exposed in catalog.');
    wp_update_post(['ID'=>$article,'post_status'=>'publish']);
    gs_links_check(\Gameshow\Catalog\public_project_for_article($article)?->ID === $project, 'Public project link missing.');
    gs_links_check(wp_list_pluck(\Gameshow\Catalog\public_articles_for_project($project),'ID') === [$article], 'Reverse public link missing.');
    wp_update_post(['ID'=>$project,'post_title'=>'Ficha renomeada na QA','post_name'=>'ficha-renomeada-qa-'.$project]);
    gs_links_check(\Gameshow\Catalog\public_project_for_article($article)?->ID === $project, 'Rename broke ID relation.');
    wp_update_post(['ID'=>$article,'post_password'=>'fixture-only']);
    gs_links_check(\Gameshow\Catalog\public_articles_for_project($project) === [], 'Protected article leaked.');
    wp_update_post(['ID'=>$article,'post_password'=>'']);
    wp_update_post(['ID'=>$project,'post_status'=>'draft']);
    gs_links_check(\Gameshow\Catalog\public_project_for_article($article) === null, 'Unpublished project leaked.');
    gs_links_check(\Gameshow\Catalog\public_articles_for_project($project) === [], 'Unpublished project exposed reverse relation.');
    gs_links_form($article, '0', $nonce);
    gs_links_check(get_post_meta($article, $key, true) === '', 'Editor could not remove link.');
    WP_CLI::success('Retro Lab links: authorizations, validation, publication visibility, stable IDs and unlink passed.');
} finally {
    $_POST = [];
    foreach ($ids as $id) { wp_delete_post($id, true); }
    require_once ABSPATH . 'wp-admin/includes/user.php';
    foreach ($users as $id) { wp_delete_user($id); }
    wp_set_current_user(0);
}
