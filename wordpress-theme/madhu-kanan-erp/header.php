<?php
/**
 * Theme Header Template
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$brand_name    = get_theme_mod( 'mk_brand_name', 'মধু কানন' );
$brand_tagline = get_theme_mod( 'mk_brand_tagline', 'খাঁটি ও প্রাকৃতিক মধুর বিশ্বস্ত ঠিকানা' );
$helpline      = get_theme_mod( 'mk_helpline_primary', '01700-000000' );
$whatsapp      = get_theme_mod( 'mk_whatsapp', '8801700000000' );
$erp_url       = admin_url( 'admin.php?page=madhu-kanan-erp' );
$is_admin      = current_user_can( 'manage_options' );
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<?php wp_head(); ?>
</head>
<body <?php body_class( 'mk-body' ); ?>>
<?php wp_body_open(); ?>

<div class="mk-header-wrap">
	<!-- Top Announcement Bar -->
	<aside class="mk-announce">
		<div class="mk-announce-inner">
			<span>🚚 সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা</span>
			<span class="mk-hide-sm">|</span>
			<span class="mk-hide-sm">৩ দিনের মধ্যে নিশ্চিত ডেলিভারি</span>
			<span>|</span>
			<a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $helpline ) ); ?>">
				হেল্পলাইন: <?php echo esc_html( $helpline ); ?>
			</a>
			<span>|</span>
			<a href="<?php echo esc_url( $erp_url ); ?>" style="display:inline-flex;align-items:center;gap:4px;">
				<span class="material-symbols-outlined" style="font-size:15px;"><?php echo $is_admin ? 'dashboard' : 'admin_panel_settings'; ?></span>
				<span><?php echo $is_admin ? 'ERP প্যানেল' : 'Admin Login'; ?></span>
			</a>
		</div>
	</aside>

	<!-- Main Navigation Header -->
	<header class="mk-nav-bar">
		<div class="mk-container mk-nav-inner">
			<a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="mk-brand">
				<img
					src="<?php echo esc_url( MK_ERP_URI . '/assets/images/brand_madhu_kanan_emblem.jpg' ); ?>"
					alt="<?php echo esc_attr( $brand_name ); ?>"
					class="mk-brand-logo"
				>
				<div>
					<span class="mk-brand-name"><?php echo esc_html( $brand_name ); ?></span>
					<span class="mk-brand-sub"><?php echo esc_html( $brand_tagline ); ?></span>
				</div>
			</a>

			<nav class="mk-nav-links" aria-label="প্রধান মেনু">
				<a href="<?php echo esc_url( home_url( '/#our-honey' ) ); ?>" class="mk-nav-link is-active">আমাদের মধু</a>
				<a href="<?php echo esc_url( home_url( '/#benefits' ) ); ?>" class="mk-nav-link">গুণাগুণ ও উপকারিতা</a>
				<a href="<?php echo esc_url( home_url( '/#packages' ) ); ?>" class="mk-nav-link">প্যাকেজ ও অফার</a>
				<a href="<?php echo esc_url( home_url( '/#reviews' ) ); ?>" class="mk-nav-link">গ্রাহক মতামত</a>
				<a href="<?php echo esc_url( home_url( '/#order-form' ) ); ?>" class="mk-nav-link">অর্ডার করুন</a>
			</nav>

			<div class="mk-nav-actions">
				<button type="button" id="mk-recent-order-btn" class="mk-btn mk-btn-outline mk-hide-sm" style="display:none;padding:8px 12px;font-size:13px;">
					<span class="material-symbols-outlined" style="font-size:17px;">receipt_long</span>
					<span>শেষ অর্ডার</span>
				</button>
				<a
					href="<?php echo esc_url( 'https://wa.me/' . rawurlencode( $whatsapp ) . '?text=' . rawurlencode( 'আমি সুন্দরবনের খাঁটি মধু সম্পর্কে জানতে চাই' ) ); ?>"
					target="_blank"
					rel="noopener noreferrer"
					class="mk-btn mk-btn-secondary mk-hide-sm"
				>
					<span class="material-symbols-outlined" style="font-size:17px;">call</span>
					<span>হোয়াটসঅ্যাপ</span>
				</a>
				<a href="<?php echo esc_url( home_url( '/#order-form' ) ); ?>" class="mk-btn mk-btn-primary">
					<span class="material-symbols-outlined" style="font-size:18px;">shopping_bag</span>
					<span>অর্ডার করুন</span>
				</a>
				<button type="button" id="mk-menu-toggle" class="mk-menu-toggle" aria-label="মেনু খুলুন">
					<span class="material-symbols-outlined" style="font-size:26px;">menu</span>
				</button>
			</div>
		</div>

		<div id="mk-mobile-drawer" class="mk-mobile-drawer">
			<a href="<?php echo esc_url( home_url( '/#our-honey' ) ); ?>">আমাদের মধু</a>
			<a href="<?php echo esc_url( home_url( '/#benefits' ) ); ?>">গুণাগুণ ও উপকারিতা</a>
			<a href="<?php echo esc_url( home_url( '/#packages' ) ); ?>">প্যাকেজ ও অফার</a>
			<a href="<?php echo esc_url( home_url( '/#reviews' ) ); ?>">গ্রাহক মতামত</a>
			<a href="<?php echo esc_url( home_url( '/#order-form' ) ); ?>">অর্ডার করুন</a>
			<a href="<?php echo esc_url( $erp_url ); ?>" style="border-top:1px solid #dbc2b0;margin-top:6px;padding-top:12px;">
				<span class="material-symbols-outlined" style="font-size:18px;"><?php echo $is_admin ? 'dashboard' : 'admin_panel_settings'; ?></span>
				<span><?php echo $is_admin ? 'ERP অ্যাডমিন ড্যাশবোর্ড' : 'Admin Login (ERP)'; ?></span>
			</a>
		</div>
	</header>
</div>
