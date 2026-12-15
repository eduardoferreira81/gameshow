<?php
declare(strict_types=1);
defined('ABSPATH') || exit;
require_once __DIR__ . '/design-system/editorial.php';

add_action('after_setup_theme', static function (): void {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('automatic-feed-links');
    add_theme_support('html5', ['search-form','gallery','caption','style','script']);
    register_nav_menu('editorial', __('Navegação editorial', 'gameshow'));
});

add_action('wp_enqueue_scripts', static function (): void {
    $root = get_stylesheet_directory_uri() . '/design-system/';
    $version = wp_get_theme()->get('Version');
    wp_enqueue_style('gs-tokens', $root . 'tokens.css', [], $version);
    wp_enqueue_style('gs-themes', $root . 'themes.css', ['gs-tokens'], $version);
    wp_enqueue_style('gs-components', $root . 'components.css', ['gs-themes'], $version);
    wp_enqueue_style('gs-layouts', $root . 'layouts.css', ['gs-components'], $version);
});

function gs_theme_private_preview(): bool {
    return wp_get_environment_type() !== 'production' || ! get_option('blog_public');
}

add_filter('wp_robots', static function (array $robots): array {
    if (gs_theme_private_preview()) {
        unset($robots['index'], $robots['follow']);
        $robots['noindex'] = true;
        $robots['nofollow'] = true;
    }
    return $robots;
});
add_filter('wp_sitemaps_enabled', static fn (bool $enabled): bool => $enabled && !gs_theme_private_preview());
add_action('send_headers', static function (): void {
    if (gs_theme_private_preview()) {
        header('X-Robots-Tag: noindex, nofollow', true);
        nocache_headers();
    }
});
