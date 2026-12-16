<?php
/**
 * Madhu Kanan Store & ERP Theme Functions
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'MK_ERP_VERSION', '1.1.0' );
define( 'MK_ERP_DIR', get_template_directory() );
define( 'MK_ERP_URI', get_template_directory_uri() );

require_once MK_ERP_DIR . '/inc/database.php';
require_once MK_ERP_DIR . '/inc/rest-api.php';
require_once MK_ERP_DIR . '/inc/admin-erp.php';

/**
 * Theme setup.
 */
function mk_erp_theme_setup() {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support(
		'html5',
		array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' )
	);
}
add_action( 'after_setup_theme', 'mk_erp_theme_setup' );

/**
 * Create custom database tables when theme activates or DB version changes.
 */
function mk_erp_maybe_install_tables() {
	if ( get_option( 'mk_erp_db_version' ) !== MK_ERP_VERSION ) {
		mk_erp_create_tables();
		update_option( 'mk_erp_db_version', MK_ERP_VERSION );
	}
}
add_action( 'after_switch_theme', 'mk_erp_create_tables' );
add_action( 'init', 'mk_erp_maybe_install_tables' );

/**
 * Enqueue storefront fonts, styles, and scripts.
 */
function mk_erp_enqueue_assets() {
	wp_enqueue_style(
		'mk-google-fonts',
		'https://fonts.googleapis.com/css2?family=Epilogue:wght@600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap',
		array(),
		null
	);

	wp_enqueue_style(
		'mk-material-symbols',
		'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200',
		array(),
		null
	);

	wp_enqueue_style(
		'mk-storefront-style',
		get_stylesheet_uri(),
		array( 'mk-google-fonts', 'mk-material-symbols' ),
		MK_ERP_VERSION
	);

	wp_enqueue_script(
		'mk-storefront-js',
		MK_ERP_URI . '/assets/js/storefront.js',
		array(),
		MK_ERP_VERSION,
		true
	);

	$erp_settings = function_exists( 'mk_erp_get_settings_row' ) ? mk_erp_get_settings_row() : array();
	$mfs_accounts = isset( $erp_settings['mfsAccounts'] ) && is_array( $erp_settings['mfsAccounts'] )
		? $erp_settings['mfsAccounts']
		: mk_erp_default_mfs_accounts();

	wp_localize_script(
		'mk-storefront-js',
		'mkStorefrontConfig',
		array(
			'restUrl'         => esc_url_raw( rest_url( 'madhu-kanan/v1' ) ),
			'nonce'           => wp_create_nonce( 'wp_rest' ),
			'whatsappNumber'  => esc_attr( get_theme_mod( 'mk_whatsapp', '8801700000000' ) ),
			'deliveryInside'  => (int) ( $erp_settings['defaultDeliveryInside'] ?? get_theme_mod( 'mk_delivery_inside', 60 ) ),
			'deliveryOutside' => (int) ( $erp_settings['defaultDeliveryOutside'] ?? get_theme_mod( 'mk_delivery_outside', 120 ) ),
			'packages'        => mk_erp_get_storefront_packages(),
			'mfsAccounts'     => $mfs_accounts,
		)
	);
}
add_action( 'wp_enqueue_scripts', 'mk_erp_enqueue_assets' );

/**
 * Storefront honey packages configuration.
 */
function mk_erp_get_storefront_packages() {
	return array(
		'pack500' => array(
			'id'            => 'pack500',
			'sku'           => 'MK-KHL-500',
			'name'          => 'স্পেশাল খলিশা ফুলের মধু',
			'shortLabel'    => '৫০০ গ্রাম খলিশা মধু',
			'summaryName'   => 'স্পেশাল খলিশা ফুলের মধু - ৫০০ গ্রাম',
			'price'         => 650,
			'originalPrice' => 800,
			'purchaseCost'  => 380,
			'weightGrams'   => 500,
			'freeDelivery'  => false,
			'shortNote'     => '+ ডেলিভারি চার্জ',
		),
		'pack1kg' => array(
			'id'            => 'pack1kg',
			'sku'           => 'MK-SBN-1000',
			'name'          => 'প্রিমিয়াম সুন্দরবন বুনো মধু',
			'shortLabel'    => '১ কেজি প্রিমিয়াম মধু',
			'summaryName'   => 'প্রিমিয়াম সুন্দরবন প্রাকৃতিক মধু - ১ কেজি',
			'price'         => 1150,
			'originalPrice' => 1450,
			'purchaseCost'  => 680,
			'weightGrams'   => 1000,
			'freeDelivery'  => true,
			'shortNote'     => '✓ ফ্রি ডেলিভারি',
		),
		'pack2kg' => array(
			'id'            => 'pack2kg',
			'sku'           => 'MK-FAM-2000',
			'name'          => 'পারিবারিক স্বাস্থ্য প্যাক',
			'shortLabel'    => '২ কেজি ফ্যামিলি প্যাক',
			'summaryName'   => 'পারিবারিক স্বাস্থ্য প্যাক - ২ কেজি',
			'price'         => 2150,
			'originalPrice' => 2700,
			'purchaseCost'  => 1240,
			'weightGrams'   => 2000,
			'freeDelivery'  => true,
			'shortNote'     => '✓ চামচ ফ্রি + ফ্রি ডেলিভারি',
		),
	);
}

/**
 * WordPress Customizer options for store branding & helpline.
 */
function mk_erp_customize_register( $wp_customize ) {
	$wp_customize->add_section(
		'mk_store_options',
		array(
			'title'    => __( 'Madhu Kanan Store Settings', 'madhu-kanan-erp' ),
			'priority' => 30,
		)
	);

	$fields = array(
		'mk_brand_name'       => array( 'Brand Name', 'মধু কানন' ),
		'mk_brand_tagline'    => array( 'Brand Tagline', 'খাঁটি ও প্রাকৃতিক মধুর বিশ্বস্ত ঠিকানা' ),
		'mk_helpline_primary' => array( 'Primary Helpline', '01700-000000' ),
		'mk_whatsapp'         => array( 'WhatsApp Number (with 880)', '8801700000000' ),
		'mk_delivery_inside'  => array( 'Inside Dhaka Delivery (BDT)', '60' ),
		'mk_delivery_outside' => array( 'Outside Dhaka Delivery (BDT)', '120' ),
		'mk_bkash_number'     => array( 'bKash Account Number', '01700-000000' ),
		'mk_nagad_number'     => array( 'Nagad Account Number', '01800-000000' ),
		'mk_rocket_number'    => array( 'Rocket Account Number', '01700-000000-5' ),
	);

	foreach ( $fields as $id => $meta ) {
		$wp_customize->add_setting(
			$id,
			array(
				'default'           => $meta[1],
				'sanitize_callback' => 'sanitize_text_field',
			)
		);
		$wp_customize->add_control(
			$id,
			array(
				'label'   => $meta[0],
				'section' => 'mk_store_options',
				'type'    => 'text',
			)
		);
	}
}
add_action( 'customize_register', 'mk_erp_customize_register' );
