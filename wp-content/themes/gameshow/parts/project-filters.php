<?php
if (!(is_post_type_archive('gs_project') || get_query_var('post_type') === 'gs_project')) { return; }
?>
<input type="hidden" name="post_type" value="gs_project">
<?php foreach (['plataforma'=>['gs_platform', 'Plataforma'], 'tipo_projeto'=>['gs_project_kind', 'Tipo de projeto']] as $key => [$taxonomy, $label]) :
    $terms = get_terms(['taxonomy'=>$taxonomy, 'hide_empty'=>true, 'number'=>100]);
    if (is_wp_error($terms) || !$terms) { continue; }
    $raw = $_GET[$key] ?? '';
    $value = is_string($raw) && strlen($raw) <= 200 ? sanitize_title(wp_unslash($raw)) : ''; ?>
    <label for="gs-search-<?php echo esc_attr($key); ?>"><?php echo esc_html($label); ?></label>
    <select id="gs-search-<?php echo esc_attr($key); ?>" name="<?php echo esc_attr($key); ?>">
        <option value="">Todos</option>
        <?php foreach ($terms as $term) : ?>
            <option value="<?php echo esc_attr($term->slug); ?>" <?php selected($value, $term->slug); ?>><?php echo esc_html($term->name); ?></option>
        <?php endforeach; ?>
    </select>
<?php endforeach; ?>
