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
<?php
$history = function_exists('Gameshow\Catalog\project_history') ? \Gameshow\Catalog\project_history(get_the_ID()) : [];
if ($history && get_post_status() === 'publish') :
?>
<section class="project-facts" aria-labelledby="retro-version-history">
    <h2 id="retro-version-history">Histórico de versões</h2>
    <ol>
    <?php foreach ($history as $release) : ?>
        <li>
            <h3><?php echo esc_html($release['version']); ?></h3>
            <?php if ($release['date'] !== '') : ?><time datetime="<?php echo esc_attr($release['date']); ?>"><?php echo esc_html($release['date']); ?></time><?php endif; ?>
            <?php if ($release['notes'] !== '') : ?><p><?php echo esc_html($release['notes']); ?></p><?php endif; ?>
            <p>Licença informada: <?php echo esc_html($release['license'] ?: 'Não informada'); ?>
            <?php if ($release['source'] !== '') : ?> · <a href="<?php echo esc_url($release['source'], ['https']); ?>">Consultar fonte desta versão</a><?php endif; ?></p>
        </li>
    <?php endforeach; ?>
    </ol>
</section>
<?php endif; ?>
