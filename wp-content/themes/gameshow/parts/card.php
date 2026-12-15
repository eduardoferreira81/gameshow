<?php
$categories = get_post_type() === 'post' ? get_the_category() : [];
$label = $categories[0]->name ?? (get_post_type_object(get_post_type())->labels->singular_name ?? 'Editorial');
?>
<article <?php post_class('card'); ?>>
    <?php if (has_post_thumbnail()) { the_post_thumbnail('medium_large', ['loading'=>'lazy']); } ?>
    <span class="kicker"><?php echo esc_html($label); ?></span>
    <<?php echo is_front_page() ? 'h3' : 'h2'; ?>><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></<?php echo is_front_page() ? 'h3' : 'h2'; ?>>
    <p><?php echo esc_html(wp_trim_words(get_the_excerpt(), 22)); ?></p>
</article>
