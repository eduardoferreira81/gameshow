<?php
if (!defined('WP_CLI') || !WP_CLI || getenv('GAMESHOW_DISPOSABLE_DB') !== 'yes') {
    throw new RuntimeException('Use somente instalação descartável.');
}
function assert_repository(bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException($message);
}

// Intentionally refuse a DB with existing posts: parity covers the whole collection.
$existing = new WP_Query(['post_type' => 'post', 'post_status' => 'any', 'posts_per_page' => 1]);
if ($existing->have_posts()) throw new RuntimeException('O teste exige banco sem matérias existentes.');
$rows = [];
$ids = [];
$wordpress = new \Gameshow\Editorial\WordPressArticleRepository();
try {
    $empty = ['items'=>[], 'total'=>0, 'pages'=>0];
    assert_repository($wordpress->published(4, 2) === $empty, 'WordPress vazio');
    assert_repository((new \Gameshow\Editorial\MemoryArticleRepository([]))->published(4, 2) === $empty, 'Memória vazia');

    foreach ([
        ['publish', false, '2024-05-01 12:00:00'],
        ['publish', false, '2024-05-02 12:00:00'],
        ['draft', false, '2024-05-03 12:00:00'],
        ['publish', true, '2024-05-04 12:00:00'],
        ['publish', false, '2024-05-02 12:00:00'],
        ['pending', false, '2024-05-05 12:00:00'],
    ] as $index => [$status, $protected, $date]) {
        $title = 'Artigo fictício ' . $index;
        $summary = 'Amostra editorial ' . $index;
        $slug = 'fixtures-editoriais-' . $index;
        $id = wp_insert_post([
            'post_type'=>'post', 'post_status'=>$status, 'post_date'=>get_date_from_gmt($date),
            'post_date_gmt'=>$date, 'post_name'=>$slug, 'post_title'=>$title,
            'post_password'=>$protected ? 'qa-only' : '', 'post_excerpt'=>$summary,
        ], true);
        assert_repository(is_int($id) && $id > 0, 'Criação de fixture falhou');
        $ids[] = $id;
        $post = get_post($id);
        $rows[] = ['status'=>$status, 'protected'=>$protected, 'article'=>[
            'id'=>$id,'slug'=>$slug,'title'=>$title,'excerpt'=>$summary,'url'=>get_permalink($id),
            'published_at'=>gmdate(DATE_ATOM, strtotime($date . ' UTC')),
            'modified_at'=>gmdate(DATE_ATOM, strtotime($post->post_modified_gmt . ' UTC')),
        ]];
    }
    $memory = new \Gameshow\Editorial\MemoryArticleRepository($rows);
    foreach ([$memory, $wordpress] as $repository) {
        foreach ([[1,2], [2,2], [12,2], [1,25]] as [$page,$size]) {
            assert_repository($repository->published($page, $size) === $memory->published($page, $size), 'Falha de paridade');
        }
        $first = $repository->published(1, 2);
        assert_repository($first['total'] === 3 && $first['pages'] === 2 && array_column($first['items'], 'id') === [$ids[4], $ids[1]], 'Falha de ordem/visibilidade');
        assert_repository($repository->published(12, 2) === ['items'=>[], 'total'=>3, 'pages'=>2], 'Totais de página inexistente');
        foreach ([[0,2], [501,2], [1,26]] as [$page,$size]) {
            try {
                $repository->published($page, $size);
            } catch (InvalidArgumentException) {
                continue;
            }
            throw new RuntimeException('Janela inválida aceita');
        }
    }

    $author = get_users(['role' => 'administrator', 'number' => 1])[0]->ID;
    $draft = new \Gameshow\Editorial\ArticleDraft(
        (int) $author, "Rascunho único d'água", '<p>Texto editorial com acentuação.</p>', 'urn:gameshow:test-draft'
    );
    $memory_id = $memory->createDraft($draft);
    assert_repository($memory_id > max($ids) && $memory->savedDraft($memory_id) === $draft, 'Memória perdeu dados do rascunho');
    assert_repository($memory->createDraft($draft) > $memory_id, 'Memória não deve simular idempotência REST');
    assert_repository((new \Gameshow\Editorial\MemoryArticleRepository())->savedDraft($memory_id) === null, 'Memória compartilhada entre instâncias');
    $draft_id = $wordpress->createDraft($draft);
    assert_repository(is_int($draft_id) && $draft_id > 0, 'Falha de escrita no WordPress');
    $ids[] = $draft_id;
    clean_post_cache($draft_id);
    $stored = get_post($draft_id);
    assert_repository(
        $stored instanceof WP_Post && $stored->post_type === 'post' && $stored->post_status === 'draft'
        && (int) $stored->post_author === $draft->author_id && $stored->post_title === $draft->title
        && $stored->post_content === $draft->content && $stored->guid === $draft->guid,
        'Persistência incorreta de campos do rascunho'
    );
    assert_repository($wordpress->published(1, 25) === $memory->published(1, 25), 'Rascunho alterou leitura pública');

    $request = new WP_REST_Request('GET', '/editorial/v1/articles');
    $request->set_query_params(['page'=>12,'per_page'=>2]);
    $result = rest_do_request($request);
    assert_repository($result->get_status() === 200 && $result->get_data() === $memory->published(12, 2), 'Contrato REST não refletiu o adaptador');
    WP_CLI::success('Paridade editorial: Memory x WordPress/MariaDB, visibilidade, data, ordem e paginação REST.');
} finally {
    foreach ($ids as $id) wp_delete_post($id, true);
}
