<?php get_header(); ?>
<main id="conteudo" class="wrap">
<?php if (is_singular() && have_posts()) : while (have_posts()) : the_post(); ?>
    <article <?php post_class('entry'); ?>>
        <p class="kicker"><?php echo esc_html(get_post_type_object(get_post_type())->labels->singular_name ?? 'Editorial'); ?></p>
        <h1><?php the_title(); ?></h1>
        <?php if ('post' === get_post_type()) : ?><p class="entry-meta"><time datetime="<?php echo esc_attr(get_the_date(DATE_W3C)); ?>"><?php echo esc_html(get_the_date()); ?></time></p><?php endif; ?>
        <?php if (has_post_thumbnail() || (gs_theme_private_preview() && gs_nl_fixture_art(get_post_field('post_name')))) : ?><div class="nl-entry-art"><?php gs_nl_art(get_post(), 'orbit', true); ?></div><?php endif; ?>
        <?php $facts = gs_nl_review_facts(get_post()); if ($facts['score'] !== '') : ?>
            <p class="entry-meta"><?php echo $facts['preview'] ? 'Nota demonstrativa:' : 'Nota editorial:'; ?> <strong><?php echo esc_html($facts['score']); ?> / 10</strong><?php if ($facts['preview']) : ?> · Excelente. O jogo, a avaliação e a nota são fictícios.<?php endif; ?></p>
        <?php endif; ?>
        <?php if ($facts['platforms']) : ?><p class="entry-meta">Plataformas avaliadas: <?php echo esc_html(implode(', ', $facts['platforms'])); ?></p><?php endif; ?>
        <div class="entry-content"><?php the_content(); ?></div>
        <?php get_template_part("parts/project-meta"); ?>
        <?php get_template_part("parts/editorial-links"); ?>
    </article>
<?php endwhile; else : ?>
    <div class="section-head"><h1><?php
        if (is_search()) { echo 'Resultados da busca'; }
        elseif (is_archive()) { the_archive_title(); }
        else { echo 'Matérias'; }
    ?></h1></div>
    <form class="searchbox" action="<?php echo esc_url(home_url('/')); ?>" method="get">
        <label for="gs-search">Buscar</label>
        <input id="gs-search" name="s" type="search" value="<?php echo esc_attr(get_search_query(false)); ?>">
        <?php get_template_part("parts/project-filters"); ?>
        <button type="submit">Pesquisar</button>
    </form>
    <?php if (have_posts()) : ?><div class="grid"><?php
        while (have_posts()) { the_post(); get_template_part('parts/card'); }
    ?></div><?php the_posts_pagination(['mid_size'=>1]); else : ?><p>Nenhum resultado encontrado.</p><?php endif; ?>
<?php endif; ?>
</main>
<?php get_footer(); ?>
