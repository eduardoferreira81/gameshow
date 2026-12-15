<?php get_header(); ?>
<main id="conteudo" class="wrap">
<?php
$latest = new WP_Query(['post_type'=>'post','post_status'=>'publish','has_password'=>false,'posts_per_page'=>4,'ignore_sticky_posts'=>true,'orderby'=>['date'=>'DESC','ID'=>'DESC'],'no_found_rows'=>true]);
if ($latest->have_posts()) :
    $latest->the_post();
    $category = get_the_category();
?>
    <section class="hero" aria-label="Destaque editorial">
        <div class="hero-copy">
            <span class="kicker"><?php echo esc_html($category[0]->name ?? 'Destaque'); ?> / Edição em desenvolvimento</span>
            <h1><?php the_title(); ?></h1>
            <p><?php echo esc_html(wp_trim_words(get_the_excerpt(), 34)); ?></p>
            <a class="button" href="<?php the_permalink(); ?>">Ler matéria</a>
        </div>
        <div class="hero-picture">
            <?php if (has_post_thumbnail()) { the_post_thumbnail('large', ['loading'=>'eager','fetchpriority'=>'high']); } ?>
            <span class="serial">01 / Capa</span>
        </div>
    </section>
    <section id="ultimas" aria-labelledby="ultimas-titulo">
        <div class="section-head"><h2 id="ultimas-titulo">Na revista</h2><span class="serial">Arquivo em construção</span></div>
        <div class="grid">
            <?php while ($latest->have_posts()) : $latest->the_post(); get_template_part('parts/card'); endwhile; ?>
        </div>
    </section>
    <?php wp_reset_postdata(); ?>
<?php else : ?>
    <section id="ultimas" class="hero">
        <div class="hero-copy"><span class="kicker">Radar editorial</span><h1>Jogar, investigar, lembrar.</h1><p>Ainda não há matérias publicadas nesta instalação.</p></div>
        <div class="hero-picture"><span class="serial">Prévia / 01</span></div>
    </section>
<?php endif; ?>
<?php if (post_type_exists('gs_project')) :
    $lab = new WP_Query(['post_type'=>'gs_project','post_status'=>'publish','has_password'=>false,'posts_per_page'=>3,'no_found_rows'=>true]);
?>
    <section class="retro" id="retro-lab" aria-labelledby="retro-titulo">
        <div class="section-head"><h2 id="retro-titulo">Retro Lab</h2><a href="<?php echo esc_url(get_post_type_archive_link('gs_project') ?: home_url('/')); ?>">Explorar o catálogo</a></div>
        <p>Patches, homebrews e preservação. Projeto a projeto, com fonte e estado de verificação.</p>
        <?php if ($lab->have_posts()) : ?><div class="grid">
            <?php while ($lab->have_posts()) : $lab->the_post(); get_template_part('parts/card'); endwhile; wp_reset_postdata(); ?>
        </div><?php else : ?><p>Nenhum projeto publicado.</p><?php endif; ?>
    </section>
<?php endif; ?>
</main>
<?php get_footer(); ?>
