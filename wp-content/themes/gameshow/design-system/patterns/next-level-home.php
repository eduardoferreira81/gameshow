<?php
$demo = gs_theme_private_preview();
$exclude = get_category_by_slug('reviews');
$latest = get_posts(['post_type'=>'post','post_status'=>'publish','has_password'=>false,'numberposts'=>7,
    'category__not_in'=>$exclude ? [$exclude->term_id] : [],'ignore_sticky_posts'=>true,'orderby'=>['date'=>'DESC','ID'=>'DESC'],'suppress_filters'=>false]);
$cover = array_shift($latest);
$rail = array_slice($latest, 0, 3);
$reviews = gs_nl_reviews();
$label = $cover ? (get_the_category($cover->ID)[0]->name ?? 'Destaque') : 'Destaque';
?>
<div class="nl-hero-band"><div class="nl-wrap nl-cover-grid">
    <section class="nl-hero" aria-labelledby="nl-cover-title">
        <div class="nl-hero-art"><?php gs_nl_art($cover, 'summit', true); ?></div>
        <div class="nl-hero-inner">
            <span class="nl-label"><?php echo esc_html($label); ?></span>
            <h1 id="nl-cover-title" class="nl-heading"><?php echo esc_html($cover ? get_the_title($cover) : 'Jogos, cultura e memória'); ?></h1>
            <p><?php echo esc_html($cover ? wp_trim_words(get_the_excerpt($cover), 29) : 'As matérias aparecerão aqui quando forem publicadas.'); ?></p>
            <?php if ($cover) : ?><a class="nl-button" href="<?php echo esc_url(get_permalink($cover)); ?>">Ler matéria <span aria-hidden="true"> →</span></a><?php endif; ?>
        </div>
    </section>
    <?php if ($rail) : ?><section class="nl-feature-rail" aria-label="Mais destaques">
        <?php foreach ($rail as $story) : ?>
        <article class="nl-feature">
            <div class="nl-tile-art"><?php gs_nl_art($story, 'orbit'); ?></div>
            <div class="nl-feature-copy"><small><?php echo esc_html(get_the_category($story->ID)[0]->name ?? 'Editorial'); ?></small>
            <h3><a href="<?php echo esc_url(get_permalink($story)); ?>"><?php echo esc_html(get_the_title($story)); ?></a></h3></div>
        </article>
        <?php endforeach; ?>
    </section><?php endif; ?>
</div></div>
<div class="nl-wrap nl-home-sections">
    <?php gs_nl_advertisement($demo); ?>
    <div class="nl-split">
        <section id="ultimas" class="nl-stories" aria-labelledby="nl-news-title">
        <h2 class="nl-section-title" id="nl-news-title">Últimas notícias</h2>
        <?php if ($latest) : ?><div class="nl-news-grid">
            <?php foreach (array_slice(array_merge(array_slice($latest, 3), $latest), 0, 3) as $story) : ?>
            <article class="nl-news">
                <div class="nl-tile-art"><?php gs_nl_art($story, 'console'); ?></div>
                <div class="nl-news-copy"><small><?php echo esc_html(get_the_category($story->ID)[0]->name ?? 'Editorial'); ?></small>
                <h3><a href="<?php echo esc_url(get_permalink($story)); ?>"><?php echo esc_html(get_the_title($story)); ?></a></h3></div>
            </article>
            <?php endforeach; ?>
        </div><?php else : ?><p>Nenhuma outra matéria publicada.</p><?php endif; ?>
        </section>
        <section class="nl-reviews" aria-labelledby="nl-reviews-title">
        <h2 class="nl-section-title" id="nl-reviews-title">Reviews em destaque</h2>
        <?php if ($reviews) : ?><div class="nl-review-list">
            <?php foreach ($reviews as $review) : $facts = gs_nl_review_facts($review); $score = $facts['score']; ?>
            <article class="nl-review">
                <div class="nl-tile-art"><?php gs_nl_art($review, 'orbit'); ?></div>
                <div class="nl-feature-copy"><small><?php echo $facts['preview'] ? 'Review fictício' : ($facts['platforms'] ? esc_html(implode(', ', $facts['platforms'])) : 'Review'); ?></small>
                <h3><a href="<?php echo esc_url(get_permalink($review)); ?>"><?php echo esc_html(get_the_title($review)); ?></a></h3></div>
                <?php if ($score) : ?><div class="nl-review-score"><b><span class="nl-sr"><?php echo $facts['preview'] ? 'Nota demonstrativa' : 'Nota editorial'; ?> </span><?php echo esc_html($score); ?></b><span><?php echo $facts['preview'] ? 'Excelente' : '/ 10'; ?></span></div><?php endif; ?>
            </article>
            <?php endforeach; ?>
        </div><?php else : ?><p>Nenhum review publicado.</p><?php endif; ?>
        </section>
    </div>
    <?php if (post_type_exists('gs_project')) : ?>
    <section class="nl-retro" id="retro-lab" aria-labelledby="nl-retro-title">
        <div class="nl-tile-art"><?php gs_nl_art(null, 'lab'); ?></div>
        <div><h2 class="nl-minor-title" id="nl-retro-title"><span class="nl-mark" aria-hidden="true"></span>Retro Lab</h2>
        <p>Patches, homebrews e preservação. Projeto a projeto, com fonte e estado de verificação.</p>
        <a class="nl-button" href="<?php echo esc_url(get_post_type_archive_link('gs_project')); ?>">Explorar Retro Lab <span aria-hidden="true"> →</span></a></div>
        <ul class="nl-retro-links">
        <?php foreach (get_terms(['taxonomy'=>'gs_project_kind','hide_empty'=>true,'number'=>3]) ?: [] as $term) :
        if (!$term instanceof WP_Term) continue; ?>
            <li><a href="<?php echo esc_url(add_query_arg('tipo_projeto', $term->slug, get_post_type_archive_link('gs_project'))); ?>"><?php echo esc_html($term->name); ?></a></li>
        <?php endforeach; ?>
        </ul>
    </section>
    <?php endif; ?>
    <?php if (post_type_exists('gs_persona')) :
        $people = get_posts(['post_type'=>'gs_persona','post_status'=>'publish','has_password'=>false,'numberposts'=>4]); ?>
    <section id="personagens" aria-labelledby="nl-people-title">
        <h2 class="nl-section-title" id="nl-people-title">Personagens editoriais</h2>
        <?php if ($people) : ?><div class="nl-extra-grid"><?php foreach ($people as $person) : ?>
        <article class="ds-card"><span class="nl-avatar" aria-hidden="true"><?php echo esc_html(mb_substr(get_the_title($person),0,1)); ?></span>
        <h3><a href="<?php echo esc_url(get_permalink($person)); ?>"><?php echo esc_html(get_the_title($person)); ?></a></h3>
        <p><?php echo esc_html(get_the_excerpt($person)); ?></p></article><?php endforeach; ?></div>
        <?php else : ?><p>A redação ainda não tem personagens publicados.</p><?php endif; ?>
    </section>
    <?php endif; ?>
</div>
