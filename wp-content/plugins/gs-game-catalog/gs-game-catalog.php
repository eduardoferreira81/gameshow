<?php
/**
 * Plugin Name: Catálogo Gameshow
 * Description: Tipos de conteúdo de jogos, Retro Lab e personas.
 * Version: 0.1.0
 * Requires PHP: 8.1
 */
declare(strict_types=1);
namespace Gameshow\Catalog;
defined('ABSPATH') || exit;

add_action('init', __NAMESPACE__ . '\\register');
function register(): void {
    $types = [
        'gs_project' => ['Projetos Retro Lab', 'Projeto Retro Lab', 'retro-lab'],
        'gs_persona' => ['Personas editoriais', 'Persona editorial', 'redacao'],
        'gs_game' => ['Jogos', 'Jogo', 'jogos'],
    ];
    foreach ($types as $type => [$plural, $singular, $slug]) {
        register_post_type($type, [
            'labels' => ['name' => $plural, 'singular_name' => $singular],
            'public' => true, 'show_in_rest' => true, 'has_archive' => $slug,
            'rewrite' => ['slug' => $slug, 'with_front' => false],
            'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'custom-fields'],
        ]);
    }
    foreach ([
        'gs_platform' => ['Plataformas', 'plataformas', ['gs_project', 'gs_game', 'post']],
        'gs_project_kind' => ['Tipos de projeto', 'tipos-de-projeto', ['gs_project']],
        'gs_specialty' => ['Especialidades', 'especialidades', ['gs_persona', 'post']],
    ] as $taxonomy => [$label, $slug, $objects]) {
        register_taxonomy($taxonomy, $objects, [
            'label' => $label, 'public' => true, 'show_in_rest' => true, 'rewrite' => ['slug' => $slug, 'with_front' => false],
        ]);
    }
    foreach (fields() as $key => $label) {
        register_post_meta('gs_project', $key, [
            'type' => 'string', 'single' => true, 'show_in_rest' => true,
            'sanitize_callback' => static fn ($value) => sanitize_field($key, (string) $value),
            'auth_callback' => static fn ($allowed, $key, $post_id) => current_user_can('edit_post', $post_id),
        ]);
    }
}

function fields(): array {
    return [
        'gs_official_url' => 'Fonte oficial (URL HTTPS)',
        'gs_game_base' => 'Jogo base',
        'gs_team' => 'Criadores / equipe',
        'gs_project_version' => 'Versão',
        'gs_project_state' => 'Estado do projeto',
        'gs_license' => 'Licença declarada',
        'gs_compatibility' => 'Compatibilidade documentada',
        'gs_evidence' => 'Evidência',
    ];
}

function evidence_options(): array {
    return [
        '' => 'Sem classificação',
        'reported' => 'Declarado pelos criadores',
        'documented' => 'Conferido em fonte primária',
        'tested' => 'Testado pela redação (descrever método e versão no texto)',
    ];
}

function sanitize_field(string $key, string $value): string {
    if ($key === 'gs_official_url') {
        $url = esc_url_raw($value, ['https']);
        return wp_parse_url($url, PHP_URL_SCHEME) === 'https' && wp_parse_url($url, PHP_URL_HOST) ? $url : '';
    }
    if ($key === 'gs_evidence') {
        return array_key_exists($value, evidence_options()) ? $value : '';
    }
    return sanitize_text_field($value);
}

add_action('add_meta_boxes_gs_project', static function (): void {
    add_meta_box('gs-project-fields', 'Dados e fontes do projeto', __NAMESPACE__ . '\\field_box', 'gs_project');
});
function field_box(\WP_Post $post): void {
    wp_nonce_field('gs_save_project_meta', 'gs_project_nonce');
    foreach (fields() as $key => $label) {
        $value = get_post_meta($post->ID, $key, true);
        printf('<p><label for="%s">%s</label><br>', esc_attr($key), esc_html($label));
        if ($key === 'gs_evidence') {
            printf('<select name="%1$s" id="%1$s">', esc_attr($key));
            foreach (evidence_options() as $option => $text) {
                printf('<option value="%s"%s>%s</option>', esc_attr($option), selected($value, $option, false), esc_html($text));
            }
            echo '</select>';
        } else {
            printf('<input class="widefat" id="%1$s" name="%1$s" value="%2$s" type="%3$s">', esc_attr($key), esc_attr($value), $key === 'gs_official_url' ? 'url' : 'text');
        }
        echo '</p>';
    }
}
add_action('save_post_gs_project', static function (int $post_id): void {
    $nonce = $_POST['gs_project_nonce'] ?? null;
    if (!is_string($nonce) || !wp_verify_nonce(sanitize_text_field(wp_unslash($nonce)), 'gs_save_project_meta')
        || wp_is_post_autosave($post_id) || wp_is_post_revision($post_id) || !current_user_can('edit_post', $post_id)) {
        return;
    }
    foreach (fields() as $key => $label) {
        if (isset($_POST[$key]) && is_string($_POST[$key])) {
            update_post_meta($post_id, $key, wp_slash(sanitize_field($key, wp_unslash($_POST[$key]))));
        }
    }
});
register_activation_hook(__FILE__, static function (): void {
    register();
    flush_rewrite_rules();
});

/** Public, bounded catalog facets; never modify admin or other product queries. */
add_action('pre_get_posts', static function (\WP_Query $query): void {
    if (is_admin() || !$query->is_main_query() ||
        !$query->is_post_type_archive('gs_project') && !($query->is_search() && $query->get('post_type') === 'gs_project')) {
        return;
    }
    $filters = [];
    foreach (['plataforma'=>'gs_platform', 'tipo_projeto'=>'gs_project_kind'] as $key => $taxonomy) {
        $value = $_GET[$key] ?? '';
        if (is_string($value) && strlen($value) <= 200 && '' !== $value) {
            $slug = sanitize_title(wp_unslash($value));
            if ('' !== $slug) {
                $filters[] = ['taxonomy'=>$taxonomy, 'field'=>'slug', 'terms'=>[$slug]];
            }
        }
    }
    if ($filters) {
        $existing = $query->get('tax_query');
        $query->set('tax_query', array_merge(['relation'=>'AND'], is_array($existing) && $existing ? [$existing] : [], $filters));
    }
});

require_once __DIR__ . '/editorial-links.php';

require_once __DIR__ . '/review-facts.php';
