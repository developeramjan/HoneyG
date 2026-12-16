<?php
/**
 * Standard WordPress Page Template
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
?>
<main class="mk-main">
	<section class="mk-section mk-section-white">
		<div class="mk-container-narrow">
			<?php
			while ( have_posts() ) :
				the_post();
				?>
				<article <?php post_class( 'mk-card' ); ?>>
					<h1 style="margin-top:0;font-size:30px;color:var(--mk-primary);"><?php the_title(); ?></h1>
					<div><?php the_content(); ?></div>
				</article>
			<?php endwhile; ?>
		</div>
	</section>
</main>
<?php
get_footer();
