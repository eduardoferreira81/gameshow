<?php
if (!defined('WP_CLI') || !WP_CLI || getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes') {
    throw new RuntimeException('Use somente banco descartável.');
}
require_once ABSPATH . 'wp-admin/includes/media.php';

function require_focus(bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException($message);
}

$admin = get_users(['role'=>'administrator','number'=>1])[0]->ID;
wp_set_current_user($admin);
$image = wp_insert_attachment(['post_mime_type'=>'image/png','post_title'=>'Imagem descartável de QA','post_status'=>'inherit']);
$pdf = wp_insert_attachment(['post_mime_type'=>'application/pdf','post_title'=>'PDF descartável de QA','post_status'=>'inherit']);
require_focus($image > 0 && $pdf > 0, 'Não foi possível criar anexos fictícios');
update_post_meta($image, "_wp_attached_file", "qa/focal-fixture.png");
update_post_meta($pdf, "_wp_attached_file", "qa/focal-fixture.pdf");
$point = fn () => \Gameshow\Editorial\attachment_focal_point($image);
$edit = fn () => apply_filters('attachment_fields_to_edit', [], get_post($image));
$submit = static function (int $id, array $fields): mixed {
    $_POST = $_REQUEST = ['_wpnonce'=>wp_create_nonce('media-form'), 'attachments'=>[$id=>$fields]];
    return media_upload_form_handler();
};
try {
    require_focus($point() === ['x'=>50,'y'=>50], 'Padrão não centralizado');
    require_focus(isset($edit()['gs_focus_x'], $edit()['gs_focus_y']), 'Campos de mídia ausentes');
    $submit($image, ['gs_focus_x'=>'0','gs_focus_y'=>'100']);
    require_focus($point() === ['x'=>0,'y'=>100], 'Core não gravou os limites');
    require_focus($edit()['gs_focus_y']['value'] === '100', 'Reabertura não mostrou valor gravado');
    foreach ([['gs_focus_x'=>'101','gs_focus_y'=>'0'], ['gs_focus_x'=>['25'],'gs_focus_y'=>'0'],
        ['gs_focus_x'=>'3.5','gs_focus_y'=>'0'], ['gs_focus_x'=>'30'],
        ['gs_focus_x'=>'55','gs_focus_y'=>'-1']] as $invalid) {
        $errors = $submit($image, $invalid);
        require_focus(isset($errors[$image]['gs_focus_x']), 'Core não devolveu erro no formulário');
        require_focus($point() === ['x'=>0,'y'=>100], 'Alteração inválida sobrescreveu os dados');
    }
    $submit($pdf, ['gs_focus_x'=>'20','gs_focus_y'=>'30']);
    require_focus(!metadata_exists('post', $pdf, \Gameshow\Editorial\IMAGE_FOCUS_META), 'PDF recebeu foco');
    wp_set_current_user(0);
    $submit($image, ['gs_focus_x'=>'10','gs_focus_y'=>'20']);
    require_focus($point() === ['x'=>0,'y'=>100], 'Visitante modificou o foco');
    wp_set_current_user($admin);
    $submit($image, ['gs_focus_x'=>'','gs_focus_y'=>'']);
    require_focus($point() === ['x'=>50,'y'=>50], 'Limpar não centralizou');
    update_post_meta($image, \Gameshow\Editorial\IMAGE_FOCUS_META, ['x'=>'broken','y'=>2]);
    require_focus($point() === ['x'=>50,'y'=>50], 'Coordenada corrompida foi exposta');
    WP_CLI::success('Foco editorial validado no manipulador nativo de mídia do WordPress.');
} finally {
    wp_set_current_user($admin);
    wp_delete_attachment($image, true);
    wp_delete_attachment($pdf, true);
    $_POST = $_REQUEST = [];
}
