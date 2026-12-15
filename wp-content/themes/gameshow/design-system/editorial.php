<?php
declare(strict_types=1);
defined('ABSPATH') || exit;

/** Development art only; publishing a post never synthesizes an image or a rating. */
function gs_nl_fixture_art(string $slug): ?string {
    return match ($slug) {
        'demo-leitura-do-retro-lab' => 'summit',
        'demo-fonte-primaria' => 'orbit',
        'demo-comparar-versoes' => 'console',
        'demo-estado-de-compatibilidade', 'demo-ficha-de-patch' => 'lab',
        'demo-review-limiar' => 'orbit',
        'demo-review-vertice' => 'summit',
        default => null,
    };
}
function gs_nl_art(?WP_Post $record, string $fallback, bool $eager = false): void {
    $loading = $eager ? 'eager' : 'lazy';
    if ($record && has_post_thumbnail($record)) {
        echo get_the_post_thumbnail($record, $eager ? 'large' : 'medium_large',
            $eager ? ['loading'=>'eager','fetchpriority'=>'high'] : ['loading'=>'lazy']);
        return;
    }
    if (!gs_theme_private_preview()) return;
    $art = $record ? gs_nl_fixture_art($record->post_name) : null;
    $art ??= $fallback;
    if (!in_array($art, ['summit','lab','console','orbit'], true)) return;
    $src = get_stylesheet_directory_uri() . '/design-system/art/' . $art . '.svg';
    printf('<img src="%s" alt="" width="960" height="540" loading="%s"%s>',
        esc_url($src), esc_attr($loading), $eager ? ' fetchpriority="high"' : '');
}
function gs_nl_reviews(): array {
    $category = get_category_by_slug('reviews');
    if (!$category) return [];
    return get_posts(['category'=>$category->term_id,'post_type'=>'post','post_status'=>'publish',
        'has_password'=>false,'numberposts'=>2,'ignore_sticky_posts'=>true,'suppress_filters'=>false]);
}
function gs_nl_review_facts(WP_Post $post): array {
    $real = function_exists('Gameshow\Catalog\public_review_facts')
        ? \Gameshow\Catalog\public_review_facts($post->ID) : null;
    $preview = empty($real['score']) ? gs_nl_preview_score($post) : '';
    return ['score' => ($real['score'] ?? '') ?: $preview, 'platforms' => $real['platforms'] ?? [], 'preview' => $preview !== ''];
}
function gs_nl_preview_score(WP_Post $post): string {
    if (!gs_theme_private_preview() || $post->post_status !== 'publish' || $post->post_password !== '') return '';
    return match ($post->post_name) {
        'demo-review-limiar' => '9,5', 'demo-review-vertice' => '9,0', default => '',
    };
}

/** Display-only navigation model; custom WordPress menu remains authoritative. */
function gs_nl_navigation(string $label, string $class): void {
    echo '<nav class="' . esc_attr($class) . '" aria-label="' . esc_attr($label) . '">';
    if (has_nav_menu('editorial')) {
        wp_nav_menu(['theme_location'=>'editorial','container'=>false,'depth'=>1,'fallback_cb'=>false]);
    } else {
        $items = ['Matérias'=>home_url('/#ultimas')];
        foreach (['Reviews'=>'reviews','Análises'=>'analises','Guias'=>'guias','Lançamentos'=>'lancamentos'] as $name=>$slug) {
            $category = get_category_by_slug($slug);
            if ($category) $items[$name] = get_category_link($category->term_id);
        }
        if (post_type_exists('gs_project')) $items['Retro Lab'] = get_post_type_archive_link('gs_project');
        if (post_type_exists('gs_persona')) $items['Personagens'] = home_url('/#personagens');
        foreach ($items as $name=>$url) if ($url) printf('<a href="%s">%s</a>', esc_url($url), esc_html($name));
    }
    echo '</nav>';
}
function gs_nl_advertisement(bool $preview = false): void {
    // No ad network, embed, or tracking. The normal empty state reserves nothing.
    if (!$preview) return;
    echo '<aside class="nl-ad-slot" aria-label="Prévia de publicidade">Espaço publicitário · demonstração sem anúncios</aside>';
}
