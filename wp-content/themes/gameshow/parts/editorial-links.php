<?php
if (!function_exists('Gameshow\Catalog\public_project_for_article')) { return; }
$id = get_the_ID();
$type = get_post_type();
$project = $type === 'post' ? \Gameshow\Catalog\public_project_for_article($id) : null;
$articles = $type === 'gs_project' ? \Gameshow\Catalog\public_articles_for_project($id) : [];
if (!$project && !$articles) { return; }
?>
<section class="project-facts" aria-labelledby="gs-related-editorial">
    <h2 id="gs-related-editorial"><?php echo $project ? 'No Retro Lab' : 'Matérias relacionadas'; ?></h2>
    <ul>
        <?php foreach ($project ? [$project] : $articles as $related) : ?>
        <li><a href="<?php echo esc_url(get_permalink($related)); ?>"><?php echo esc_html(get_the_title($related)); ?></a></li>
        <?php endforeach; ?>
    </ul>
</section>
