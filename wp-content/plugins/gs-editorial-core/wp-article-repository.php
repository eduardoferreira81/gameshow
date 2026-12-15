<?php
declare(strict_types=1);
namespace Gameshow\Editorial;
defined('ABSPATH') || exit;

/** Production adapter: stock WordPress tables in the configured MySQL/MariaDB database. */
final class WordPressArticleRepository implements ArticleRepository, ArticleDraftWriter {
    public function createDraft(ArticleDraft $draft): ?int {
        $id = wp_insert_post(wp_slash([
            'post_author' => $draft->author_id,
            'post_type' => 'post',
            'post_status' => 'draft',
            'post_title' => $draft->title,
            'post_content' => $draft->content,
            'guid' => $draft->guid,
        ]), true);
        return is_int($id) && $id > 0 ? $id : null;
    }

    public function published(int $page, int $per_page): array {
        validate_article_page($page, $per_page);
        $query = new \WP_Query([
            'post_type' => 'post', 'post_status' => 'publish', 'has_password' => false,
            'ignore_sticky_posts' => true, 'orderby' => ['date' => 'DESC', 'ID' => 'DESC'],
            'paged' => $page, 'posts_per_page' => $per_page,
        ]);
        $items = [];
        foreach ($query->posts as $post) {
            $items[] = [
                'id' => (int) $post->ID,
                'slug' => $post->post_name,
                'title' => wp_strip_all_tags($post->post_title),
                'excerpt' => wp_trim_words(wp_strip_all_tags(strip_shortcodes($post->post_excerpt ?: $post->post_content)), 35),
                'url' => get_permalink($post),
                'published_at' => get_post_time(DATE_ATOM, true, $post, false),
                'modified_at' => get_post_modified_time(DATE_ATOM, true, $post, false),
            ];
        }
        $total = (int) $query->found_posts;
        if ($page > 1 && !$items) {
            $count = new \WP_Query([
                'post_type' => 'post', 'post_status' => 'publish', 'has_password' => false,
                'ignore_sticky_posts' => true, 'fields' => 'ids', 'posts_per_page' => 1,
            ]);
            $total = (int) $count->found_posts;
        }
        return ['items' => $items, 'total' => $total, 'pages' => $total === 0 ? 0 : intdiv($total + $per_page - 1, $per_page)];
    }
}
