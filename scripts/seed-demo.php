<?php
// wp eval-file scripts/seed-demo.php. Only for a disposable local installation.
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local' ||
    getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes' || get_option('blog_public')) {
    throw new RuntimeException('Requer um WordPress local, não indexável e descartável.');
}
$examples = [
    ['post', 'demo-leitura-do-retro-lab', 'O que um patch muda?', 'Uma ficha útil separa a versão do patch, a edição do jogo-base e onde o resultado foi testado. Esta amostra explica o método; não descreve um patch real.', 'Preservação'],
    ['post', 'demo-fonte-primaria', 'Da fonte à matéria', 'Uma página do criador ajuda a verificar o anúncio. Não substitui a conferência da licença nem comprova compatibilidade.', 'Bastidores'],
    ['post', 'demo-comparar-versoes', 'O mesmo jogo, outra versão', 'Antes de comparar, registre plataforma, região e revisão. Esta página é um modelo, não uma análise de desempenho.', 'Análises'],
    ['post', 'demo-estado-de-compatibilidade', 'Declarado não é testado', 'Os estados de evidência dizem o que a redação realmente observou. Não preencha campos que ainda não foram verificados.', 'Guias'],
    ['gs_project', 'demo-ficha-de-patch', 'Ficha de patch · modelo', 'Projeto fictício apenas para testar a navegação do Retro Lab. Não existe jogo, download ou patch associado.', ''],
];
$examples[] = ['post', 'demo-review-limiar', 'Limiar Celeste', 'Review fictício para demonstrar a estrutura visual de uma avaliação. Limiar Celeste não é um jogo publicado.', 'Reviews'];
$examples[] = ['post', 'demo-review-vertice', 'Vértice Nove', 'Review fictício. A nota não representa gameplay, teste de desempenho ou recomendação real.', 'Reviews'];
$examples[] = ['gs_persona', 'demo-lia-vetor', 'Lia Vetor', 'Persona editorial fictícia · história dos games e preservação.', ''];
$examples[] = ['gs_persona', 'demo-caio-bit', 'Caio Bit', 'Persona editorial fictícia · hardware e jogos independentes.', ''];
foreach (array_reverse($examples) as [$type, $slug, $title, $body, $category]) {
    $existing = get_page_by_path($slug, OBJECT, $type);
    if ($existing) {
        $id = $existing->ID;
    } else {
    $id = wp_insert_post([
        'post_type'=>$type, 'post_name'=>$slug, 'post_status'=>'publish',
        'post_title'=>$title, 'post_content'=>'<p><strong>Demonstração editorial.</strong> ' . esc_html($body) . '</p>',
        'post_excerpt'=>$body,
    ], true);
        if (is_wp_error($id)) { WP_CLI::error($id->get_error_message()); }
    }
    if ($type === 'gs_project') {
        wp_set_object_terms($id, 'Saturn', 'gs_platform');
        wp_set_object_terms($id, 'Patch', 'gs_project_kind');
    }
    if ($type === 'gs_persona') { wp_set_object_terms($id, 'Preservação', 'gs_specialty'); }
    if ($category) { wp_set_post_categories($id, [(int) wp_create_category($category)]); }
}

// Link only clearly labeled demo records, never admin or production content.
$story = get_page_by_path('demo-leitura-do-retro-lab', OBJECT, 'post');
$project = get_page_by_path('demo-ficha-de-patch', OBJECT, 'gs_project');
if ($story && $project) {
    update_post_meta($story->ID, \Gameshow\Catalog\ARTICLE_PROJECT_META, $project->ID);
}
