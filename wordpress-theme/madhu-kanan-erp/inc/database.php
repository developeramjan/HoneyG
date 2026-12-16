<?php
/**
 * Custom MySQL tables & seed helpers for Madhu Kanan ERP.
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function mk_erp_table( $name ) {
	global $wpdb;
	return $wpdb->prefix . 'mk_' . $name;
}

function mk_erp_default_couriers() {
	return array(
		array( 'name' => 'Steadfast', 'trackingUrlTemplate' => 'https://steadfast.com.bd/t/{trackingId}' ),
		array( 'name' => 'Pathao', 'trackingUrlTemplate' => 'https://merchant.pathao.com/tracking?consignment_id={trackingId}' ),
		array( 'name' => 'RedX', 'trackingUrlTemplate' => 'https://redx.com.bd/track-global-parcel/?trackingId={trackingId}' ),
		array( 'name' => 'Sundarban', 'trackingUrlTemplate' => 'https://tracking.sundarbancourierltd.com/?track={trackingId}' ),
		array( 'name' => 'eCourier', 'trackingUrlTemplate' => 'https://ecourier.com.bd/tracking/?tracking_no={trackingId}' ),
		array( 'name' => 'Paperfly', 'trackingUrlTemplate' => 'https://go.paperfly.com.bd/track/{trackingId}' ),
	);
}

function mk_erp_default_mfs_accounts() {
	return array(
		'bkash'  => array(
			'enabled'     => true,
			'number'      => get_theme_mod( 'mk_bkash_number', '01700-000000' ),
			'accountType' => 'Personal',
			'instruction' => 'বিকাশ অ্যাপ অথবা *247# ডায়াল করে Send Money অপশন সিলেক্ট করে নিচের নাম্বারে টাকা পাঠান।',
		),
		'nagad'  => array(
			'enabled'     => true,
			'number'      => get_theme_mod( 'mk_nagad_number', '01800-000000' ),
			'accountType' => 'Personal',
			'instruction' => 'নগদ অ্যাপ অথবা *167# ডায়াল করে Send Money অপশন সিলেক্ট করে নিচের নাম্বারে টাকা পাঠান।',
		),
		'rocket' => array(
			'enabled'     => true,
			'number'      => get_theme_mod( 'mk_rocket_number', '01700-000000-5' ),
			'accountType' => 'Personal',
			'instruction' => 'রকেট অ্যাপ অথবা *322# ডায়াল করে Send Money অপশন সিলেক্ট করে নিচের নাম্বারে টাকা পাঠান।',
		),
	);
}

/**
 * Create all 7 ERP tables using WordPress dbDelta.
 */
function mk_erp_create_tables() {
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';

	$charset_collate = $wpdb->get_charset_collate();

	$t_products  = mk_erp_table( 'products' );
	$t_customers = mk_erp_table( 'customers' );
	$t_orders    = mk_erp_table( 'orders' );
	$t_history   = mk_erp_table( 'order_history' );
	$t_payments  = mk_erp_table( 'payments' );
	$t_expenses  = mk_erp_table( 'expenses' );
	$t_settings  = mk_erp_table( 'settings' );

	$sql = "
	CREATE TABLE {$t_products} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		name VARCHAR(160) NOT NULL,
		sku VARCHAR(64) NOT NULL,
		image_url VARCHAR(600) NOT NULL DEFAULT '',
		purchase_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
		selling_price DECIMAL(12,2) NOT NULL DEFAULT 0,
		available_stock INT NOT NULL DEFAULT 0,
		stock_sold INT NOT NULL DEFAULT 0,
		category VARCHAR(80) NOT NULL DEFAULT 'Sundarban Honey',
		status VARCHAR(32) NOT NULL DEFAULT 'Active',
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id),
		KEY idx_sku (sku)
	) {$charset_collate};

	CREATE TABLE {$t_customers} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		name VARCHAR(140) NOT NULL,
		phone VARCHAR(32) NOT NULL,
		address TEXT NOT NULL,
		notes TEXT NOT NULL,
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id),
		KEY idx_phone (phone)
	) {$charset_collate};

	CREATE TABLE {$t_orders} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		invoice_number VARCHAR(40) NOT NULL,
		order_date VARCHAR(40) NOT NULL,
		customer_id BIGINT(20) UNSIGNED NOT NULL DEFAULT 0,
		customer_name VARCHAR(140) NOT NULL,
		customer_phone VARCHAR(32) NOT NULL,
		customer_address TEXT NOT NULL,
		items_json LONGTEXT NOT NULL,
		product_summary VARCHAR(300) NOT NULL,
		total_quantity INT NOT NULL DEFAULT 1,
		subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
		discount DECIMAL(12,2) NOT NULL DEFAULT 0,
		delivery_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
		total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
		product_cost_total DECIMAL(12,2) NOT NULL DEFAULT 0,
		paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
		due_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
		payment_status VARCHAR(32) NOT NULL DEFAULT 'Unpaid',
		payment_method VARCHAR(32) NOT NULL DEFAULT 'Cash',
		payment_sender_number VARCHAR(32) NOT NULL DEFAULT '',
		payment_trx_id VARCHAR(120) NOT NULL DEFAULT '',
		payment_submitted_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
		payment_verification_status VARCHAR(32) NOT NULL DEFAULT 'None',
		order_status VARCHAR(40) NOT NULL DEFAULT 'New Order',
		courier_name VARCHAR(80) NOT NULL DEFAULT '',
		tracking_id VARCHAR(120) NOT NULL DEFAULT '',
		courier_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
		courier_status VARCHAR(40) NOT NULL DEFAULT 'Pending Dispatch',
		dispatch_date VARCHAR(40) NOT NULL DEFAULT '',
		delivery_date VARCHAR(40) NOT NULL DEFAULT '',
		delivery_notes TEXT NOT NULL,
		notes TEXT NOT NULL,
		stock_deducted TINYINT(1) NOT NULL DEFAULT 0,
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id),
		KEY idx_invoice (invoice_number),
		KEY idx_status (order_status),
		KEY idx_customer (customer_id)
	) {$charset_collate};

	CREATE TABLE {$t_history} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		order_id BIGINT(20) UNSIGNED NOT NULL,
		status VARCHAR(40) NOT NULL,
		note TEXT NOT NULL,
		changed_by VARCHAR(140) NOT NULL,
		changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id),
		KEY idx_order_id (order_id)
	) {$charset_collate};

	CREATE TABLE {$t_payments} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		order_id BIGINT(20) UNSIGNED NOT NULL,
		invoice_number VARCHAR(40) NOT NULL,
		customer_id BIGINT(20) UNSIGNED NOT NULL DEFAULT 0,
		customer_name VARCHAR(140) NOT NULL,
		amount DECIMAL(12,2) NOT NULL DEFAULT 0,
		payment_method VARCHAR(32) NOT NULL DEFAULT 'Cash',
		payment_type VARCHAR(24) NOT NULL DEFAULT 'Partial',
		payment_date VARCHAR(40) NOT NULL,
		transaction_id VARCHAR(120) NOT NULL DEFAULT '',
		notes TEXT NOT NULL,
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id),
		KEY idx_pay_order (order_id)
	) {$charset_collate};

	CREATE TABLE {$t_expenses} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		title VARCHAR(160) NOT NULL,
		category VARCHAR(64) NOT NULL,
		amount DECIMAL(12,2) NOT NULL DEFAULT 0,
		expense_date VARCHAR(40) NOT NULL,
		payment_method VARCHAR(32) NOT NULL DEFAULT 'Cash',
		notes TEXT NOT NULL,
		receipt_url VARCHAR(600) NOT NULL DEFAULT '',
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id),
		KEY idx_exp_date (expense_date)
	) {$charset_collate};

	CREATE TABLE {$t_settings} (
		id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
		business_name VARCHAR(120) NOT NULL,
		tagline VARCHAR(200) NOT NULL,
		phone VARCHAR(40) NOT NULL,
		email VARCHAR(160) NOT NULL,
		address VARCHAR(300) NOT NULL,
		invoice_prefix VARCHAR(16) NOT NULL DEFAULT 'MK',
		default_delivery_inside DECIMAL(10,2) NOT NULL DEFAULT 60,
		default_delivery_outside DECIMAL(10,2) NOT NULL DEFAULT 120,
		deduct_stock_on_status VARCHAR(40) NOT NULL DEFAULT 'Order Confirmed',
		couriers_json LONGTEXT NOT NULL,
		mfs_accounts_json LONGTEXT NOT NULL,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (id)
	) {$charset_collate};
	";

	dbDelta( $sql );

	// Seed default settings if empty.
	$settings_count = (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$t_settings}" );
	if ( 0 === $settings_count ) {
		$wpdb->insert(
			$t_settings,
			array(
				'business_name'            => 'মধু কানন (Madhu Kanan)',
				'tagline'                  => 'খাঁটি ও প্রাকৃতিক মধুর বিশ্বস্ত ঠিকানা',
				'phone'                    => '01700-000000',
				'email'                    => get_option( 'admin_email', 'support@madhukanan.com' ),
				'address'                  => 'সুন্দরবন ও দিনাজপুর মধু সংরক্ষণাগার, মিরপুর, ঢাকা, বাংলাদেশ',
				'invoice_prefix'           => 'MK',
				'default_delivery_inside'  => 60,
				'default_delivery_outside' => 120,
				'deduct_stock_on_status'   => 'Order Confirmed',
				'couriers_json'            => wp_json_encode( mk_erp_default_couriers() ),
				'mfs_accounts_json'        => wp_json_encode( mk_erp_default_mfs_accounts() ),
				'updated_at'               => current_time( 'mysql' ),
			)
		);
	} else {
		// Backfill mfs_accounts_json on upgrades from v1.0.0.
		$existing_mfs = $wpdb->get_var( "SELECT mfs_accounts_json FROM {$t_settings} LIMIT 1" );
		if ( empty( $existing_mfs ) ) {
			$wpdb->query(
				$wpdb->prepare(
					"UPDATE {$t_settings} SET mfs_accounts_json = %s",
					wp_json_encode( mk_erp_default_mfs_accounts() )
				)
			);
		}
	}

	// Seed initial honey catalog if empty.
	$prod_count = (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$t_products}" );
	if ( 0 === $prod_count ) {
		$img_base = MK_ERP_URI . '/assets/images/';
		$defaults = array(
			array(
				'name'            => 'স্পেশাল খলিশা ফুলের মধু (৫০০ গ্রাম)',
				'sku'             => 'MK-KHL-500',
				'image_url'       => $img_base . 'hero_sundarban_honey_jar.jpg',
				'purchase_cost'   => 380,
				'selling_price'   => 650,
				'available_stock' => 45,
				'stock_sold'      => 0,
				'category'        => 'Sundarban Honey',
				'status'          => 'Active',
			),
			array(
				'name'            => 'প্রিমিয়াম সুন্দরবন বুনো মধু (১ কেজি)',
				'sku'             => 'MK-SBN-1000',
				'image_url'       => $img_base . 'hero_sundarban_honey_jar.jpg',
				'purchase_cost'   => 680,
				'selling_price'   => 1150,
				'available_stock' => 60,
				'stock_sold'      => 0,
				'category'        => 'Sundarban Honey',
				'status'          => 'Active',
			),
			array(
				'name'            => 'পারিবারিক স্বাস্থ্য প্যাক (২ কেজি কম্বো)',
				'sku'             => 'MK-FAM-2000',
				'image_url'       => $img_base . 'product_family_honey_combo.jpg',
				'purchase_cost'   => 1240,
				'selling_price'   => 2150,
				'available_stock' => 30,
				'stock_sold'      => 0,
				'category'        => 'Family Combo',
				'status'          => 'Active',
			),
			array(
				'name'            => 'খাঁটি সরিষা ফুলের কাঁচা মধু (১ কেজি)',
				'sku'             => 'MK-MST-1000',
				'image_url'       => $img_base . 'product_mustard_honey_jar.jpg',
				'purchase_cost'   => 520,
				'selling_price'   => 920,
				'available_stock' => 40,
				'stock_sold'      => 0,
				'category'        => 'Flower Honey',
				'status'          => 'Active',
			),
		);
		foreach ( $defaults as $p ) {
			$wpdb->insert( $t_products, $p );
		}
	}
}
