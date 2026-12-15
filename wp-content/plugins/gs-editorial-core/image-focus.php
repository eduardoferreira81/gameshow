<?php
/** Editorial image crop metadata, independent of the theme and crop geometry. */
declare(strict_types=1);
namespace Gameshow\Editorial;
defined('ABSPATH') || exit;

const IMAGE_FOCUS_META = '_gs_editorial_focus';

function parse_focus_coordinate(mixed $value): ?int {
    if (!is_int($value) && !is_string($value)) return null;
    if (!preg_match('/\A(?:[0-9]|[1-9][0-9]|100)\z/', (string) $value)) return null;
    return (int) $value;
}

/** Return integer percentages only. Missing and corrupt values use the image center. */
function attachment_focal_point(int $attachment_id): array {
    $default = ['x' => 50, 'y' => 50];
    if (!wp_attachment_is_image($attachment_id)) return $default;
    $stored = get_post_meta($attachment_id, IMAGE_FOCUS_META, true);
    if (!is_array($stored)) return $default;
    $x = parse_focus_coordinate($stored['x'] ?? null);
    $y = parse_focus_coordinate($stored['y'] ?? null);
    return $x === null || $y === null ? $default : ['x' => $x, 'y' => $y];
}

add_filter('attachment_fields_to_edit', static function (array $fields, \WP_Post $post): array {
    if (!wp_attachment_is_image($post) || !current_user_can('edit_post', $post->ID)) return $fields;
    $point = attachment_focal_point($post->ID);
    foreach (['x' => 'Foco horizontal', 'y' => 'Foco vertical'] as $axis => $label) {
        $name = 'gs_focus_' . $axis;
        $fields[$name] = [
            'label' => $label,
            'input' => 'text',
            'value' => metadata_exists('post', $post->ID, IMAGE_FOCUS_META) ? (string) $point[$axis] : '',
            'helps' => $axis === 'x'
                ? '0 = esquerda, 100 = direita. Informe um inteiro de 0 a 100 nos dois campos ou deixe ambos vazios para centralizar.'
                : '0 = topo, 100 = base. O ajuste é apenas uma orientação de recorte; não altera a imagem original.',
        ];
    }
    return $fields;
}, 10, 2);

/** Called after WordPress verifies the media-edit nonce; repeat the object capability check. */
function save_attachment_focal_point(array $post, array $submitted): array {
    $id = (int) ($post['ID'] ?? 0);
    if ($id <= 0 || !wp_attachment_is_image($id) || !current_user_can('edit_post', $id)) return $post;
    if (!array_key_exists('gs_focus_x', $submitted) && !array_key_exists('gs_focus_y', $submitted)) return $post;
    $raw_x = $submitted['gs_focus_x'] ?? null;
    $raw_y = $submitted['gs_focus_y'] ?? null;
    if ($raw_x === '' && $raw_y === '') {
        delete_post_meta($id, IMAGE_FOCUS_META);
        return $post;
    }
    $x = parse_focus_coordinate($raw_x);
    $y = parse_focus_coordinate($raw_y);
    if ($x === null || $y === null) {
        $post['errors']['gs_focus_x']['errors'][] = 'Foco não alterado: informe dois inteiros de 0 a 100 ou deixe ambos vazios.';
        return $post;
    }
    update_post_meta($id, IMAGE_FOCUS_META, ['x' => $x, 'y' => $y]);
    return $post;
}
add_filter('attachment_fields_to_save', __NAMESPACE__ . '\\save_attachment_focal_point', 10, 2);
