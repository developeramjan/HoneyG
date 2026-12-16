<?php
/**
 * WordPress Admin ERP Page Registration
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function mk_erp_register_admin_menu() {
	add_menu_page(
		__( 'Madhu Kanan ERP', 'madhu-kanan-erp' ),
		__( 'Madhu Kanan ERP', 'madhu-kanan-erp' ),
		'manage_options',
		'madhu-kanan-erp',
		'mk_erp_render_admin_page',
		'dashicons-store',
		3
	);
}
add_action( 'admin_menu', 'mk_erp_register_admin_menu' );

function mk_erp_enqueue_admin_assets( $hook ) {
	if ( 'toplevel_page_madhu-kanan-erp' !== $hook ) {
		return;
	}

	wp_enqueue_style(
		'mk-admin-fonts',
		'https://fonts.googleapis.com/css2?family=Epilogue:wght@600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap',
		array(),
		null
	);

	wp_enqueue_style(
		'mk-admin-icons',
		'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200',
		array(),
		null
	);

	wp_enqueue_style(
		'mk-admin-erp-css',
		MK_ERP_URI . '/assets/css/admin-erp.css',
		array( 'mk-admin-fonts', 'mk-admin-icons' ),
		MK_ERP_VERSION
	);

	wp_enqueue_script(
		'mk-admin-erp-js',
		MK_ERP_URI . '/assets/js/admin-erp.js',
		array(),
		MK_ERP_VERSION,
		true
	);

	$current_user = wp_get_current_user();

	wp_localize_script(
		'mk-admin-erp-js',
		'mkErpAdminConfig',
		array(
			'restUrl'       => esc_url_raw( rest_url( 'madhu-kanan/v1' ) ),
			'nonce'         => wp_create_nonce( 'wp_rest' ),
			'storefrontUrl' => esc_url_raw( home_url( '/' ) ),
			'logoUrl'       => esc_url_raw( MK_ERP_URI . '/assets/images/brand_madhu_kanan_emblem.jpg' ),
			'adminName'     => esc_html( $current_user->display_name ? $current_user->display_name : 'Admin' ),
			'adminEmail'    => esc_html( $current_user->user_email ),
		)
	);
}
add_action( 'admin_enqueue_scripts', 'mk_erp_enqueue_admin_assets' );

function mk_erp_render_admin_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You do not have permission to access Madhu Kanan ERP.', 'madhu-kanan-erp' ) );
	}
	echo '<div id="mk-erp-root" class="mk-erp-wrap"><div class="mk-erp-loading">Loading Order Management &amp; Finance ERP...</div></div>';
}
