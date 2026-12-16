<?php
/**
 * 404 Template
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
?>
<main class="mk-main">
	<section class="mk-section mk-section-white" style="text-align:center;padding:96px 20px;">
		<div class="mk-container-narrow">
			<h1 style="font-size:48px;color:var(--mk-primary);margin:0 0 12px;">৪০৪</h1>
			<p style="font-size:18px;color:var(--mk-on-surface-variant);margin:0 0 24px;">দুঃখিত, আপনি যে পেজটি খুঁজছেন তা পাওয়া যায়নি।</p>
			<a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="mk-btn mk-btn-primary">হোম পেজে ফিরে যান</a>
		</div>
	</section>
</main>
<?php
get_footer();
