<!doctype html>
<html <?php language_attributes(); ?> data-direction="legacy">
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="<?php echo esc_url(get_stylesheet_directory_uri() . '/design-system/theme.js'); ?>"></script>
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a href="#conteudo" class="skip">Pular para o conteúdo</a>
<header>
    <div class="issue"><div class="wrap">
        <span class="flag"><?php echo gs_theme_private_preview() ? 'Prévia de desenvolvimento' : 'Revista digital de videogames'; ?></span>
        <span class="serial">Brasil · Editorial</span>
    </div></div>
    <div class="mast"><div class="wrap">
        <a class="wordmark" href="<?php echo esc_url(home_url('/')); ?>"><?php bloginfo('name'); ?></a>
        <nav class="nav" aria-label="Navegação editorial">
            <?php if (has_nav_menu('editorial')) {
                wp_nav_menu(['theme_location'=>'editorial','container'=>false,'depth'=>1,'fallback_cb'=>false]);
            } else { ?>
                <ul><li><a href="<?php echo esc_url(get_post_type_archive_link('post') ?: home_url('/#ultimas')); ?>">Matérias</a></li>
                <?php if (post_type_exists('gs_project')) : ?>
                    <li><a href="<?php echo esc_url(get_post_type_archive_link('gs_project') ?: home_url('/#retro-lab')); ?>">Retro Lab</a></li>
                <?php endif; ?>
                <li><a href="<?php echo esc_url(home_url('/?s=')); ?>">Buscar</a></li></ul>
            <?php } ?>
        </nav>
        <div class="ds-mode"><label for="gs-theme-select">Tema</label>
            <select id="gs-theme-select" data-theme-select>
                <option value="auto">Sistema</option><option value="light">Claro</option><option value="dark">Escuro</option>
            </select>
        </div>
    </div></div>
</header>
