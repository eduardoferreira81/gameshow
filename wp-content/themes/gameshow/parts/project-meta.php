<?php
if (get_post_type() !== 'gs_project' || post_password_required() || !function_exists('Gameshow\Catalog\evidence_options')) {
    return;
}
$fields = \Gameshow\Catalog\fields();
$evidence = \Gameshow\Catalog\evidence_options();
?>
<aside class="project-facts" aria-label="Ficha técnica">
    <h2>Ficha do projeto</h2>
    <dl>
    <?php foreach ($fields as $key => $label) :
        $value = (string) get_post_meta(get_the_ID(), $key, true);
        if ($key === 'gs_evidence') {
            $value = $evidence[$value] ?? '';
        }
        if ('' === $value) { continue; } ?>
        <dt><?php echo esc_html($label); ?></dt>
        <dd><?php if ($key === 'gs_official_url') : ?>
            <a href="<?php echo esc_url($value, ['https']); ?>">Consultar fonte oficial</a>
        <?php else : echo esc_html($value); endif; ?></dd>
    <?php endforeach; ?>
    </dl>
    <?php $platforms = get_the_term_list(get_the_ID(), 'gs_platform', '', ', '); ?>
    <?php if ($platforms && !is_wp_error($platforms)) : ?><p>Plataformas: <?php echo wp_kses_post($platforms); ?></p><?php endif; ?>
</aside>
