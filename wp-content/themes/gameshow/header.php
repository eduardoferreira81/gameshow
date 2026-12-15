<!doctype html>
<html <?php language_attributes(); ?> data-direction="next-level">
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="<?php echo esc_url(get_stylesheet_directory_uri() . '/design-system/theme.js'); ?>"></script>
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a href="#conteudo" class="skip">Pular para o conteúdo</a>
<header class="nl-brand-zone">
    <div class="nl-wrap nl-head-row">
        <a class="nl-wordmark" href="<?php echo esc_url(home_url('/')); ?>"><span class="nl-mark" aria-hidden="true"></span>GAME<em>SHOW</em></a>
        <?php gs_nl_navigation('Navegação editorial', 'nl-nav nl-desktop-nav'); ?>
        <div class="nl-head-controls">
            <a class="nl-search-link" href="<?php echo esc_url(home_url('/?s=')); ?>">Busca</a>
            <div class="nl-mode">
                <label class="nl-sr" for="gs-theme-select">Tema</label>
                <select id="gs-theme-select" data-theme-select>
                    <option value="auto">Sistema</option><option value="light">Claro</option><option value="dark">Escuro</option>
                </select>
            </div>
        </div>
    </div>
    <details class="nl-menu"><summary class="nl-wrap">Seções</summary><div class="nl-wrap"><?php gs_nl_navigation('Navegação editorial', 'nl-nav'); ?></div></details>
</header>
