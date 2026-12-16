<?php
/**
 * WordPress REST API for Madhu Kanan Storefront & ERP
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function mk_erp_admin_permission() {
	return current_user_can( 'manage_options' );
}

function mk_erp_derive_payment_status( $total, $paid, $has_refund = false ) {
	if ( $has_refund && $paid <= 0 ) {
		return 'Refunded';
	}
	if ( $paid <= 0 ) {
		return 'Unpaid';
	}
	if ( $paid >= $total && $total > 0 ) {
		return 'Paid';
	}
	return 'Partially Paid';
}

function mk_erp_should_deduct_stock( $status, $rule ) {
	$confirmed_stages  = array( 'Order Confirmed', 'Processing', 'Ready for Courier', 'Courier Dispatched', 'In Transit', 'Delivered' );
	$processing_stages = array( 'Processing', 'Ready for Courier', 'Courier Dispatched', 'In Transit', 'Delivered' );
	return 'Processing' === $rule
		? in_array( $status, $processing_stages, true )
		: in_array( $status, $confirmed_stages, true );
}

function mk_erp_get_settings_row() {
	global $wpdb;
	$t   = mk_erp_table( 'settings' );
	$row = $wpdb->get_row( "SELECT * FROM {$t} LIMIT 1", ARRAY_A );
	if ( ! $row ) {
		return array(
			'businessName'           => 'মধু কানন (Madhu Kanan)',
			'tagline'                => 'খাঁটি ও প্রাকৃতিক মধুর বিশ্বস্ত ঠিকানা',
			'phone'                  => '01700-000000',
			'email'                  => get_option( 'admin_email', 'support@madhukanan.com' ),
			'address'                => 'ঢাকা, বাংলাদেশ',
			'invoicePrefix'          => 'MK',
			'defaultDeliveryInside'  => 60,
			'defaultDeliveryOutside' => 120,
			'deductStockOnStatus'    => 'Order Confirmed',
			'couriers'               => mk_erp_default_couriers(),
			'mfsAccounts'            => mk_erp_default_mfs_accounts(),
		);
	}
	$mfs_decoded = ! empty( $row['mfs_accounts_json'] ) ? json_decode( $row['mfs_accounts_json'], true ) : null;
	return array(
		'businessName'           => $row['business_name'],
		'tagline'                => $row['tagline'],
		'phone'                  => $row['phone'],
		'email'                  => $row['email'],
		'address'                => $row['address'],
		'invoicePrefix'          => $row['invoice_prefix'],
		'defaultDeliveryInside'  => (float) $row['default_delivery_inside'],
		'defaultDeliveryOutside' => (float) $row['default_delivery_outside'],
		'deductStockOnStatus'    => $row['deduct_stock_on_status'],
		'couriers'               => json_decode( $row['couriers_json'], true ) ?: mk_erp_default_couriers(),
		'mfsAccounts'            => is_array( $mfs_decoded ) ? $mfs_decoded : mk_erp_default_mfs_accounts(),
	);
}

function mk_erp_adjust_stock_for_items( $items, $direction ) {
	global $wpdb;
	$t_products = mk_erp_table( 'products' );
	foreach ( $items as $item ) {
		$qty     = max( 1, (int) ( $item['quantity'] ?? 1 ) );
		$prod_id = (int) ( $item['productId'] ?? 0 );
		$sku     = sanitize_text_field( (string) ( $item['sku'] ?? '' ) );
		$prod    = null;

		if ( $prod_id > 0 ) {
			$prod = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_products} WHERE id = %d", $prod_id ), ARRAY_A );
		}
		if ( ! $prod && '' !== $sku ) {
			$prod = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_products} WHERE sku = %s LIMIT 1", $sku ), ARRAY_A );
		}
		if ( ! $prod ) {
			continue;
		}

		if ( 'deduct' === $direction ) {
			$next_stock = max( 0, (int) $prod['available_stock'] - $qty );
			$next_sold  = (int) $prod['stock_sold'] + $qty;
			$next_stat  = ( 0 === $next_stock && 'Active' === $prod['status'] ) ? 'Out of Stock' : $prod['status'];
		} else {
			$next_stock = (int) $prod['available_stock'] + $qty;
			$next_sold  = max( 0, (int) $prod['stock_sold'] - $qty );
			$next_stat  = ( $next_stock > 0 && 'Out of Stock' === $prod['status'] ) ? 'Active' : $prod['status'];
		}

		$wpdb->update(
			$t_products,
			array(
				'available_stock' => $next_stock,
				'stock_sold'      => $next_sold,
				'status'          => $next_stat,
				'updated_at'      => current_time( 'mysql' ),
			),
			array( 'id' => (int) $prod['id'] )
		);
	}
}

function mk_erp_recalculate_order_payments( $order_id ) {
	global $wpdb;
	$t_orders   = mk_erp_table( 'orders' );
	$t_payments = mk_erp_table( 'payments' );

	$order = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $order_id ), ARRAY_A );
	if ( ! $order ) {
		return;
	}

	$rows = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$t_payments} WHERE order_id = %d ORDER BY id ASC", $order_id ), ARRAY_A );
	$net_paid   = 0.0;
	$has_refund = false;
	$last_method = $order['payment_method'];

	foreach ( $rows as $r ) {
		if ( 'Refund' === $r['payment_type'] ) {
			$net_paid  -= (float) $r['amount'];
			$has_refund = true;
		} else {
			$net_paid   += (float) $r['amount'];
			$last_method = $r['payment_method'];
		}
	}

	$paid   = max( 0.0, $net_paid );
	$total  = (float) $order['total_amount'];
	$due    = max( 0.0, $total - $paid );
	$status = mk_erp_derive_payment_status( $total, $paid, $has_refund );

	$wpdb->update(
		$t_orders,
		array(
			'paid_amount'    => $paid,
			'due_amount'     => $due,
			'payment_status' => $status,
			'payment_method' => $last_method,
			'updated_at'     => current_time( 'mysql' ),
		),
		array( 'id' => $order_id )
	);
}

/**
 * Register all REST routes.
 */
function mk_erp_register_rest_routes() {
	$ns = 'madhu-kanan/v1';

	// Public write-only storefront order submission.
	register_rest_route(
		$ns,
		'/storefront-order',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_storefront_order',
			'permission_callback' => '__return_true',
		)
	);

	// Admin-only full dashboard data feed.
	register_rest_route(
		$ns,
		'/dashboard',
		array(
			'methods'             => 'GET',
			'callback'            => 'mk_erp_rest_get_dashboard',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);

	// Admin Orders CRUD + Status + Courier.
	register_rest_route(
		$ns,
		'/orders',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_create_order',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/orders/(?P<id>\d+)',
		array(
			array(
				'methods'             => 'PUT',
				'callback'            => 'mk_erp_rest_update_order',
				'permission_callback' => 'mk_erp_admin_permission',
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => 'mk_erp_rest_delete_order',
				'permission_callback' => 'mk_erp_admin_permission',
			),
		)
	);
	register_rest_route(
		$ns,
		'/orders/(?P<id>\d+)/status',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_update_order_status',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/orders/(?P<id>\d+)/courier',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_update_order_courier',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/orders/(?P<id>\d+)/verify-payment',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_verify_payment',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);

	// Admin Payments.
	register_rest_route(
		$ns,
		'/payments',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_create_payment',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/payments/(?P<id>\d+)',
		array(
			'methods'             => 'DELETE',
			'callback'            => 'mk_erp_rest_delete_payment',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);

	// Admin Products.
	register_rest_route(
		$ns,
		'/products',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_save_product',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/products/(?P<id>\d+)',
		array(
			array(
				'methods'             => 'PUT',
				'callback'            => 'mk_erp_rest_save_product',
				'permission_callback' => 'mk_erp_admin_permission',
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => 'mk_erp_rest_delete_product',
				'permission_callback' => 'mk_erp_admin_permission',
			),
		)
	);

	// Admin Customers.
	register_rest_route(
		$ns,
		'/customers',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_save_customer',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/customers/(?P<id>\d+)',
		array(
			array(
				'methods'             => 'PUT',
				'callback'            => 'mk_erp_rest_save_customer',
				'permission_callback' => 'mk_erp_admin_permission',
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => 'mk_erp_rest_delete_customer',
				'permission_callback' => 'mk_erp_admin_permission',
			),
		)
	);

	// Admin Expenses.
	register_rest_route(
		$ns,
		'/expenses',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_save_expense',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/expenses/(?P<id>\d+)',
		array(
			array(
				'methods'             => 'PUT',
				'callback'            => 'mk_erp_rest_save_expense',
				'permission_callback' => 'mk_erp_admin_permission',
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => 'mk_erp_rest_delete_expense',
				'permission_callback' => 'mk_erp_admin_permission',
			),
		)
	);

	// Admin Settings & Sample Data Seeder.
	register_rest_route(
		$ns,
		'/settings',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_save_settings',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
	register_rest_route(
		$ns,
		'/seed-demo',
		array(
			'methods'             => 'POST',
			'callback'            => 'mk_erp_rest_seed_demo',
			'permission_callback' => 'mk_erp_admin_permission',
		)
	);
}
add_action( 'rest_api_init', 'mk_erp_register_rest_routes' );

/**
 * Public write-only Storefront Order Endpoint.
 */
function mk_erp_rest_storefront_order( WP_REST_Request $req ) {
	global $wpdb;
	$body = $req->get_json_params();
	if ( ! is_array( $body ) ) {
		return new WP_Error( 'invalid_payload', 'Invalid request body.', array( 'status' => 400 ) );
	}

	$packages = mk_erp_get_storefront_packages();
	$pkg_id   = sanitize_key( (string) ( $body['packageId'] ?? 'pack1kg' ) );
	if ( ! isset( $packages[ $pkg_id ] ) ) {
		return new WP_Error( 'invalid_package', 'Selected package is invalid.', array( 'status' => 400 ) );
	}
	$pkg = $packages[ $pkg_id ];

	$name    = sanitize_text_field( (string) ( $body['customerName'] ?? '' ) );
	$phone   = preg_replace( '/[\s\-]+/', '', sanitize_text_field( (string) ( $body['customerPhone'] ?? '' ) ) );
	$address = sanitize_textarea_field( (string) ( $body['customerAddress'] ?? '' ) );
	$loc     = ( 'outside' === ( $body['deliveryLocation'] ?? 'inside' ) ) ? 'outside' : 'inside';
	$pay_raw = sanitize_key( (string) ( $body['paymentMethod'] ?? 'cod' ) );
	$qty     = max( 1, min( 20, (int) ( $body['quantity'] ?? 1 ) ) );

	if ( mb_strlen( $name ) < 2 ) {
		return new WP_Error( 'invalid_name', 'Customer name is required.', array( 'status' => 400 ) );
	}
	if ( ! preg_match( '/^01[3-9]\d{8}$/', $phone ) ) {
		return new WP_Error( 'invalid_phone', 'Valid 11-digit Bangladesh mobile number required.', array( 'status' => 400 ) );
	}
	if ( mb_strlen( $address ) < 8 ) {
		return new WP_Error( 'invalid_address', 'Full delivery address is required.', array( 'status' => 400 ) );
	}

	$settings     = mk_erp_get_settings_row();
	$subtotal     = (float) $pkg['price'] * $qty;
	$total_grams  = (int) $pkg['weightGrams'] * $qty;
	$is_free      = ! empty( $pkg['freeDelivery'] ) || $total_grams >= 1000;
	$delivery_fee = $is_free ? 0 : ( 'outside' === $loc ? (float) $settings['defaultDeliveryOutside'] : (float) $settings['defaultDeliveryInside'] );
	$total_amount = $subtotal + $delivery_fee;

	$pay_map        = array(
		'bkash'  => 'bKash',
		'nagad'  => 'Nagad',
		'rocket' => 'Rocket',
		'cod'    => 'Cash',
	);
	$payment_method = $pay_map[ $pay_raw ] ?? 'Cash';
	$is_mfs         = in_array( $pay_raw, array( 'bkash', 'nagad', 'rocket' ), true );
	$sender_phone   = preg_replace( '/[\s\-]+/', '', sanitize_text_field( (string) ( $body['paymentSenderPhone'] ?? '' ) ) );
	$trx_id         = strtoupper( sanitize_text_field( (string) ( $body['paymentTrxId'] ?? '' ) ) );
	$submitted_amt  = max( 0.0, (float) ( $body['paymentSubmittedAmount'] ?? 0 ) );

	if ( $is_mfs ) {
		if ( ! preg_match( '/^01[3-9]\d{8,9}$/', $sender_phone ) ) {
			return new WP_Error( 'invalid_sender_phone', 'সঠিক বিকাশ/নগদ/রকেট প্রেরক মোবাইল নাম্বার দিন।', array( 'status' => 400 ) );
		}
		if ( mb_strlen( $trx_id ) < 6 || mb_strlen( $trx_id ) > 60 ) {
			return new WP_Error( 'invalid_trx_id', 'সঠিক Transaction ID (TrxID) লিখুন।', array( 'status' => 400 ) );
		}
		if ( $submitted_amt <= 0 ) {
			$submitted_amt = $total_amount;
		}
	} else {
		$sender_phone  = '';
		$trx_id        = '';
		$submitted_amt = 0.0;
	}

	$loc_label = 'outside' === $loc ? 'ঢাকার বাইরে' : 'ঢাকার ভিতরে';
	$mfs_note  = $is_mfs
		? sprintf( ' | %s TrxID: %s | Sender: %s | Claimed: ৳%s (Pending Verification)', $payment_method, $trx_id, $sender_phone, number_format( $submitted_amt, 0 ) )
		: '';

	$t_customers = mk_erp_table( 'customers' );
	$t_orders    = mk_erp_table( 'orders' );
	$t_history   = mk_erp_table( 'order_history' );

	// Reuse customer if same phone exists, otherwise insert new customer.
	$existing_cust = $wpdb->get_row( $wpdb->prepare( "SELECT id FROM {$t_customers} WHERE phone = %s LIMIT 1", $phone ), ARRAY_A );
	if ( $existing_cust ) {
		$customer_id = (int) $existing_cust['id'];
		$wpdb->update(
			$t_customers,
			array(
				'name'       => mb_substr( $name, 0, 140 ),
				'address'    => mb_substr( $address, 0, 400 ),
				'updated_at' => current_time( 'mysql' ),
			),
			array( 'id' => $customer_id )
		);
	} else {
		$wpdb->insert(
			$t_customers,
			array(
				'name'       => mb_substr( $name, 0, 140 ),
				'phone'      => mb_substr( $phone, 0, 32 ),
				'address'    => mb_substr( $address, 0, 400 ),
				'notes'      => 'Online Storefront Customer (' . $loc_label . ')',
				'created_at' => current_time( 'mysql' ),
				'updated_at' => current_time( 'mysql' ),
			)
		);
		$customer_id = (int) $wpdb->insert_id;
	}

	$prefix  = preg_replace( '/[^A-Za-z0-9\-]/', '', (string) $settings['invoicePrefix'] ) ?: 'MK';
	$invoice = $prefix . '-' . wp_rand( 100000, 999999 );

	$items = array(
		array(
			'productId'    => 0,
			'productName'  => $pkg['summaryName'],
			'sku'          => $pkg['sku'],
			'quantity'     => $qty,
			'unitPrice'    => (float) $pkg['price'],
			'purchaseCost' => (float) $pkg['purchaseCost'],
			'lineTotal'    => $subtotal,
		),
	);

	$wpdb->insert(
		$t_orders,
		array(
			'invoice_number'              => $invoice,
			'order_date'                  => current_time( 'Y-m-d\TH:i' ),
			'customer_id'                 => $customer_id,
			'customer_name'               => mb_substr( $name, 0, 140 ),
			'customer_phone'              => mb_substr( $phone, 0, 32 ),
			'customer_address'            => mb_substr( $address, 0, 400 ),
			'items_json'                  => wp_json_encode( $items ),
			'product_summary'             => mb_substr( $pkg['summaryName'] . ' ×' . $qty, 0, 300 ),
			'total_quantity'              => $qty,
			'subtotal'                    => $subtotal,
			'discount'                    => 0,
			'delivery_charge'             => $delivery_fee,
			'total_amount'                => $total_amount,
			'product_cost_total'          => (float) $pkg['purchaseCost'] * $qty,
			'paid_amount'                 => 0,
			'due_amount'                  => $total_amount,
			'payment_status'              => 'Unpaid',
			'payment_method'              => $payment_method,
			'payment_sender_number'       => mb_substr( $sender_phone, 0, 32 ),
			'payment_trx_id'              => mb_substr( $trx_id, 0, 120 ),
			'payment_submitted_amount'    => $submitted_amt,
			'payment_verification_status' => $is_mfs ? 'Pending Verification' : 'None',
			'order_status'                => 'New Order',
			'courier_name'                => '',
			'tracking_id'                 => '',
			'courier_charge'              => 0,
			'courier_status'              => 'Pending Dispatch',
			'dispatch_date'               => '',
			'delivery_date'               => '',
			'delivery_notes'              => '',
			'notes'                       => 'Online Storefront Order (' . $loc_label . ', ' . $payment_method . ')' . $mfs_note,
			'stock_deducted'              => 0,
			'created_at'                  => current_time( 'mysql' ),
			'updated_at'                  => current_time( 'mysql' ),
		)
	);
	$order_id = (int) $wpdb->insert_id;

	$wpdb->insert(
		$t_history,
		array(
			'order_id'   => $order_id,
			'status'     => 'New Order',
			'note'       => 'Order placed via online storefront (' . $loc_label . ')' . $mfs_note,
			'changed_by' => mb_substr( $name, 0, 140 ),
			'changed_at' => current_time( 'mysql' ),
		)
	);

	return rest_ensure_response(
		array(
			'success'       => true,
			'orderId'       => $order_id,
			'invoiceNumber' => $invoice,
			'totalAmount'   => $total_amount,
			'deliveryFee'   => $delivery_fee,
			'paymentMethod' => $payment_method,
			'paymentTrxId'  => $trx_id,
		)
	);
}

/**
 * Admin: Fetch complete dashboard dataset.
 */
function mk_erp_rest_get_dashboard() {
	global $wpdb;
	$t_products  = mk_erp_table( 'products' );
	$t_customers = mk_erp_table( 'customers' );
	$t_orders    = mk_erp_table( 'orders' );
	$t_history   = mk_erp_table( 'order_history' );
	$t_payments  = mk_erp_table( 'payments' );
	$t_expenses  = mk_erp_table( 'expenses' );

	$products_raw  = $wpdb->get_results( "SELECT * FROM {$t_products} ORDER BY name ASC", ARRAY_A );
	$customers_raw = $wpdb->get_results( "SELECT * FROM {$t_customers} ORDER BY name ASC", ARRAY_A );
	$orders_raw    = $wpdb->get_results( "SELECT * FROM {$t_orders} ORDER BY order_date DESC, id DESC", ARRAY_A );
	$history_raw   = $wpdb->get_results( "SELECT * FROM {$t_history} ORDER BY id DESC", ARRAY_A );
	$payments_raw  = $wpdb->get_results( "SELECT * FROM {$t_payments} ORDER BY payment_date DESC, id DESC", ARRAY_A );
	$expenses_raw  = $wpdb->get_results( "SELECT * FROM {$t_expenses} ORDER BY expense_date DESC, id DESC", ARRAY_A );

	$history_map = array();
	foreach ( $history_raw as $h ) {
		$oid = (int) $h['order_id'];
		if ( ! isset( $history_map[ $oid ] ) ) {
			$history_map[ $oid ] = array();
		}
		$history_map[ $oid ][] = array(
			'id'        => (int) $h['id'],
			'orderId'   => $oid,
			'status'    => $h['status'],
			'note'      => $h['note'],
			'changedBy' => $h['changed_by'],
			'changedAt' => $h['changed_at'],
		);
	}

	$products = array_map(
		function ( $p ) {
			return array(
				'id'             => (int) $p['id'],
				'name'           => $p['name'],
				'sku'            => $p['sku'],
				'imageUrl'       => $p['image_url'],
				'purchaseCost'   => (float) $p['purchase_cost'],
				'sellingPrice'   => (float) $p['selling_price'],
				'availableStock' => (int) $p['available_stock'],
				'stockSold'      => (int) $p['stock_sold'],
				'category'       => $p['category'],
				'status'         => $p['status'],
			);
		},
		$products_raw
	);

	$customers = array_map(
		function ( $c ) {
			return array(
				'id'      => (int) $c['id'],
				'name'    => $c['name'],
				'phone'   => $c['phone'],
				'address' => $c['address'],
				'notes'   => $c['notes'],
			);
		},
		$customers_raw
	);

	$orders = array_map(
		function ( $o ) use ( $history_map ) {
			$oid = (int) $o['id'];
			return array(
				'id'               => $oid,
				'invoiceNumber'    => $o['invoice_number'],
				'orderDate'        => $o['order_date'],
				'customerId'       => (int) $o['customer_id'],
				'customerName'     => $o['customer_name'],
				'customerPhone'    => $o['customer_phone'],
				'customerAddress'  => $o['customer_address'],
				'items'            => json_decode( $o['items_json'], true ) ?: array(),
				'productSummary'   => $o['product_summary'],
				'totalQuantity'    => (int) $o['total_quantity'],
				'subtotal'         => (float) $o['subtotal'],
				'discount'         => (float) $o['discount'],
				'deliveryCharge'   => (float) $o['delivery_charge'],
				'totalAmount'      => (float) $o['total_amount'],
				'productCostTotal' => (float) $o['product_cost_total'],
				'paidAmount'       => (float) $o['paid_amount'],
				'dueAmount'        => (float) $o['due_amount'],
				'paymentStatus'             => $o['payment_status'],
				'paymentMethod'             => $o['payment_method'],
				'paymentSenderNumber'       => $o['payment_sender_number'] ?? '',
				'paymentTrxId'              => $o['payment_trx_id'] ?? '',
				'paymentSubmittedAmount'    => (float) ( $o['payment_submitted_amount'] ?? 0 ),
				'paymentVerificationStatus' => $o['payment_verification_status'] ?? 'None',
				'orderStatus'               => $o['order_status'],
				'courierName'      => $o['courier_name'],
				'trackingId'       => $o['tracking_id'],
				'courierCharge'    => (float) $o['courier_charge'],
				'courierStatus'    => $o['courier_status'],
				'dispatchDate'     => $o['dispatch_date'],
				'deliveryDate'     => $o['delivery_date'],
				'deliveryNotes'    => $o['delivery_notes'],
				'notes'            => $o['notes'],
				'stockDeducted'    => (bool) $o['stock_deducted'],
				'statusHistory'    => $history_map[ $oid ] ?? array(),
			);
		},
		$orders_raw
	);

	$payments = array_map(
		function ( $p ) {
			return array(
				'id'            => (int) $p['id'],
				'orderId'       => (int) $p['order_id'],
				'invoiceNumber' => $p['invoice_number'],
				'customerId'    => (int) $p['customer_id'],
				'customerName'  => $p['customer_name'],
				'amount'        => (float) $p['amount'],
				'paymentMethod' => $p['payment_method'],
				'paymentType'   => $p['payment_type'],
				'paymentDate'   => $p['payment_date'],
				'transactionId' => $p['transaction_id'],
				'notes'         => $p['notes'],
			);
		},
		$payments_raw
	);

	$expenses = array_map(
		function ( $e ) {
			return array(
				'id'            => (int) $e['id'],
				'title'         => $e['title'],
				'category'      => $e['category'],
				'amount'        => (float) $e['amount'],
				'date'          => $e['expense_date'],
				'paymentMethod' => $e['payment_method'],
				'notes'         => $e['notes'],
				'receiptUrl'    => $e['receipt_url'],
			);
		},
		$expenses_raw
	);

	return rest_ensure_response(
		array(
			'products'  => $products,
			'customers' => $customers,
			'orders'    => $orders,
			'payments'  => $payments,
			'expenses'  => $expenses,
			'settings'  => mk_erp_get_settings_row(),
		)
	);
}

/**
 * Admin: Create Order.
 */
function mk_erp_rest_create_order( WP_REST_Request $req ) {
	global $wpdb;
	$b = $req->get_json_params();
	if ( ! is_array( $b ) ) {
		return new WP_Error( 'bad_req', 'Invalid payload.', array( 'status' => 400 ) );
	}

	$t_customers = mk_erp_table( 'customers' );
	$t_orders    = mk_erp_table( 'orders' );
	$t_history   = mk_erp_table( 'order_history' );
	$t_payments  = mk_erp_table( 'payments' );
	$settings    = mk_erp_get_settings_row();
	$user        = wp_get_current_user();
	$changed_by  = $user->display_name ?: 'Admin';

	$cust_id   = (int) ( $b['customerId'] ?? 0 );
	$cust_name = sanitize_text_field( (string) ( $b['customerName'] ?? '' ) );
	$cust_phone = sanitize_text_field( (string) ( $b['customerPhone'] ?? '' ) );
	$cust_addr = sanitize_textarea_field( (string) ( $b['customerAddress'] ?? '' ) );

	if ( $cust_id <= 0 ) {
		$wpdb->insert(
			$t_customers,
			array(
				'name'       => $cust_name,
				'phone'      => $cust_phone,
				'address'    => $cust_addr,
				'notes'      => '',
				'created_at' => current_time( 'mysql' ),
				'updated_at' => current_time( 'mysql' ),
			)
		);
		$cust_id = (int) $wpdb->insert_id;
	}

	$items_in = is_array( $b['items'] ?? null ) ? array_slice( $b['items'], 0, 20 ) : array();
	$items    = array();
	$subtotal = 0.0;
	$cost_tot = 0.0;
	$tot_qty  = 0;
	$summary  = array();

	foreach ( $items_in as $it ) {
		$q   = max( 1, (int) ( $it['quantity'] ?? 1 ) );
		$up  = max( 0.0, (float) ( $it['unitPrice'] ?? 0 ) );
		$pc  = max( 0.0, (float) ( $it['purchaseCost'] ?? 0 ) );
		$lt  = $q * $up;
		$pn  = sanitize_text_field( (string) ( $it['productName'] ?? 'Product' ) );
		$items[] = array(
			'productId'    => (int) ( $it['productId'] ?? 0 ),
			'productName'  => $pn,
			'sku'          => sanitize_text_field( (string) ( $it['sku'] ?? '' ) ),
			'quantity'     => $q,
			'unitPrice'    => $up,
			'purchaseCost' => $pc,
			'lineTotal'    => $lt,
		);
		$subtotal += $lt;
		$cost_tot += $pc * $q;
		$tot_qty  += $q;
		$summary[] = $pn . ' ×' . $q;
	}

	$discount = max( 0.0, (float) ( $b['discount'] ?? 0 ) );
	$delivery = max( 0.0, (float) ( $b['deliveryCharge'] ?? 0 ) );
	$total    = max( 0.0, $subtotal - $discount + $delivery );
	$init_paid = max( 0.0, (float) ( $b['initialPaidAmount'] ?? 0 ) );
	$due      = max( 0.0, $total - $init_paid );
	$pay_stat = mk_erp_derive_payment_status( $total, $init_paid );
	$status   = sanitize_text_field( (string) ( $b['orderStatus'] ?? 'New Order' ) );
	$deduct   = mk_erp_should_deduct_stock( $status, $settings['deductStockOnStatus'] );
	$invoice  = sanitize_text_field( (string) ( $b['invoiceNumber'] ?? ( $settings['invoicePrefix'] . '-' . wp_rand( 1000, 9999 ) ) ) );

	$wpdb->insert(
		$t_orders,
		array(
			'invoice_number'   => $invoice,
			'order_date'       => sanitize_text_field( (string) ( $b['orderDate'] ?? current_time( 'Y-m-d\TH:i' ) ) ),
			'customer_id'      => $cust_id,
			'customer_name'    => $cust_name,
			'customer_phone'   => $cust_phone,
			'customer_address' => $cust_addr,
			'items_json'       => wp_json_encode( $items ),
			'product_summary'  => mb_substr( implode( ', ', $summary ), 0, 300 ),
			'total_quantity'   => max( 1, $tot_qty ),
			'subtotal'         => $subtotal,
			'discount'         => $discount,
			'delivery_charge'  => $delivery,
			'total_amount'     => $total,
			'product_cost_total'=> $cost_tot,
			'paid_amount'      => $init_paid,
			'due_amount'       => $due,
			'payment_status'   => $pay_stat,
			'payment_method'   => sanitize_text_field( (string) ( $b['paymentMethod'] ?? 'Cash' ) ),
			'order_status'     => $status,
			'courier_name'     => sanitize_text_field( (string) ( $b['courierName'] ?? '' ) ),
			'tracking_id'      => sanitize_text_field( (string) ( $b['trackingId'] ?? '' ) ),
			'courier_charge'   => max( 0.0, (float) ( $b['courierCharge'] ?? 0 ) ),
			'courier_status'   => sanitize_text_field( (string) ( $b['courierStatus'] ?? 'Pending Dispatch' ) ),
			'dispatch_date'    => sanitize_text_field( (string) ( $b['dispatchDate'] ?? '' ) ),
			'delivery_date'    => sanitize_text_field( (string) ( $b['deliveryDate'] ?? '' ) ),
			'delivery_notes'   => sanitize_textarea_field( (string) ( $b['deliveryNotes'] ?? '' ) ),
			'notes'            => sanitize_textarea_field( (string) ( $b['notes'] ?? '' ) ),
			'stock_deducted'   => $deduct ? 1 : 0,
			'created_at'       => current_time( 'mysql' ),
			'updated_at'       => current_time( 'mysql' ),
		)
	);
	$order_id = (int) $wpdb->insert_id;

	if ( $deduct ) {
		mk_erp_adjust_stock_for_items( $items, 'deduct' );
	}

	$wpdb->insert(
		$t_history,
		array(
			'order_id'   => $order_id,
			'status'     => $status,
			'note'       => 'Order created in ERP Dashboard',
			'changed_by' => $changed_by,
			'changed_at' => current_time( 'mysql' ),
		)
	);

	if ( $init_paid > 0 ) {
		$wpdb->insert(
			$t_payments,
			array(
				'order_id'       => $order_id,
				'invoice_number' => $invoice,
				'customer_id'    => $cust_id,
				'customer_name'  => $cust_name,
				'amount'         => $init_paid,
				'payment_method' => sanitize_text_field( (string) ( $b['paymentMethod'] ?? 'Cash' ) ),
				'payment_type'   => $init_paid >= $total ? 'Full' : 'Advance',
				'payment_date'   => current_time( 'Y-m-d' ),
				'transaction_id' => sanitize_text_field( (string) ( $b['paymentTransactionId'] ?? '' ) ),
				'notes'          => 'Initial payment at order creation',
				'created_at'     => current_time( 'mysql' ),
			)
		);
	}

	return rest_ensure_response( array( 'success' => true, 'id' => $order_id ) );
}

/**
 * Admin: Update Order.
 */
function mk_erp_rest_update_order( WP_REST_Request $req ) {
	global $wpdb;
	$id = (int) $req['id'];
	$b  = $req->get_json_params();
	$t_orders  = mk_erp_table( 'orders' );
	$t_history = mk_erp_table( 'order_history' );
	$existing  = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $id ), ARRAY_A );
	if ( ! $existing ) {
		return new WP_Error( 'not_found', 'Order not found.', array( 'status' => 404 ) );
	}

	$settings = mk_erp_get_settings_row();
	$items_in = is_array( $b['items'] ?? null ) ? array_slice( $b['items'], 0, 20 ) : array();
	$items    = array();
	$subtotal = 0.0;
	$cost_tot = 0.0;
	$tot_qty  = 0;
	$summary  = array();

	foreach ( $items_in as $it ) {
		$q  = max( 1, (int) ( $it['quantity'] ?? 1 ) );
		$up = max( 0.0, (float) ( $it['unitPrice'] ?? 0 ) );
		$pc = max( 0.0, (float) ( $it['purchaseCost'] ?? 0 ) );
		$lt = $q * $up;
		$pn = sanitize_text_field( (string) ( $it['productName'] ?? 'Product' ) );
		$items[] = array(
			'productId'    => (int) ( $it['productId'] ?? 0 ),
			'productName'  => $pn,
			'sku'          => sanitize_text_field( (string) ( $it['sku'] ?? '' ) ),
			'quantity'     => $q,
			'unitPrice'    => $up,
			'purchaseCost' => $pc,
			'lineTotal'    => $lt,
		);
		$subtotal += $lt;
		$cost_tot += $pc * $q;
		$tot_qty  += $q;
		$summary[] = $pn . ' ×' . $q;
	}

	$discount = max( 0.0, (float) ( $b['discount'] ?? 0 ) );
	$delivery = max( 0.0, (float) ( $b['deliveryCharge'] ?? 0 ) );
	$total    = max( 0.0, $subtotal - $discount + $delivery );
	$paid     = (float) $existing['paid_amount'];
	$due      = max( 0.0, $total - $paid );
	$pay_stat = mk_erp_derive_payment_status( $total, $paid, 'Refunded' === $existing['payment_status'] );
	$new_stat = sanitize_text_field( (string) ( $b['orderStatus'] ?? $existing['order_status'] ) );

	$stock_deducted = (bool) $existing['stock_deducted'];
	$wants_deduct   = mk_erp_should_deduct_stock( $new_stat, $settings['deductStockOnStatus'] );
	if ( ! $stock_deducted && $wants_deduct ) {
		mk_erp_adjust_stock_for_items( $items, 'deduct' );
		$stock_deducted = true;
	} elseif ( $stock_deducted && in_array( $new_stat, array( 'Cancelled', 'Returned' ), true ) ) {
		mk_erp_adjust_stock_for_items( json_decode( $existing['items_json'], true ) ?: array(), 'restore' );
		$stock_deducted = false;
	}

	$wpdb->update(
		$t_orders,
		array(
			'order_date'       => sanitize_text_field( (string) ( $b['orderDate'] ?? $existing['order_date'] ) ),
			'customer_name'    => sanitize_text_field( (string) ( $b['customerName'] ?? $existing['customer_name'] ) ),
			'customer_phone'   => sanitize_text_field( (string) ( $b['customerPhone'] ?? $existing['customer_phone'] ) ),
			'customer_address' => sanitize_textarea_field( (string) ( $b['customerAddress'] ?? $existing['customer_address'] ) ),
			'items_json'       => wp_json_encode( $items ),
			'product_summary'  => mb_substr( implode( ', ', $summary ), 0, 300 ),
			'total_quantity'   => max( 1, $tot_qty ),
			'subtotal'         => $subtotal,
			'discount'         => $discount,
			'delivery_charge'  => $delivery,
			'total_amount'     => $total,
			'product_cost_total'=> $cost_tot,
			'due_amount'       => $due,
			'payment_status'   => $pay_stat,
			'payment_method'   => sanitize_text_field( (string) ( $b['paymentMethod'] ?? $existing['payment_method'] ) ),
			'order_status'     => $new_stat,
			'courier_name'     => sanitize_text_field( (string) ( $b['courierName'] ?? '' ) ),
			'tracking_id'      => sanitize_text_field( (string) ( $b['trackingId'] ?? '' ) ),
			'courier_charge'   => max( 0.0, (float) ( $b['courierCharge'] ?? 0 ) ),
			'courier_status'   => sanitize_text_field( (string) ( $b['courierStatus'] ?? $existing['courier_status'] ) ),
			'dispatch_date'    => sanitize_text_field( (string) ( $b['dispatchDate'] ?? '' ) ),
			'delivery_date'    => sanitize_text_field( (string) ( $b['deliveryDate'] ?? '' ) ),
			'delivery_notes'   => sanitize_textarea_field( (string) ( $b['deliveryNotes'] ?? '' ) ),
			'notes'            => sanitize_textarea_field( (string) ( $b['notes'] ?? '' ) ),
			'stock_deducted'   => $stock_deducted ? 1 : 0,
			'updated_at'       => current_time( 'mysql' ),
		),
		array( 'id' => $id )
	);

	if ( $new_stat !== $existing['order_status'] ) {
		$user = wp_get_current_user();
		$wpdb->insert(
			$t_history,
			array(
				'order_id'   => $id,
				'status'     => $new_stat,
				'note'       => 'Order edited and moved to ' . $new_stat,
				'changed_by' => $user->display_name ?: 'Admin',
				'changed_at' => current_time( 'mysql' ),
			)
		);
	}

	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Delete Order (restores stock + removes payments & history).
 */
function mk_erp_rest_delete_order( WP_REST_Request $req ) {
	global $wpdb;
	$id         = (int) $req['id'];
	$t_orders   = mk_erp_table( 'orders' );
	$t_history  = mk_erp_table( 'order_history' );
	$t_payments = mk_erp_table( 'payments' );

	$existing = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $id ), ARRAY_A );
	if ( ! $existing ) {
		return new WP_Error( 'not_found', 'Order not found.', array( 'status' => 404 ) );
	}

	if ( ! empty( $existing['stock_deducted'] ) ) {
		mk_erp_adjust_stock_for_items( json_decode( $existing['items_json'], true ) ?: array(), 'restore' );
	}

	$wpdb->delete( $t_payments, array( 'order_id' => $id ) );
	$wpdb->delete( $t_history, array( 'order_id' => $id ) );
	$wpdb->delete( $t_orders, array( 'id' => $id ) );

	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Update Order Status + Timeline + Auto Stock Sync.
 */
function mk_erp_rest_update_order_status( WP_REST_Request $req ) {
	global $wpdb;
	$id       = (int) $req['id'];
	$b        = $req->get_json_params();
	$new_stat = sanitize_text_field( (string) ( $b['status'] ?? '' ) );
	$note     = sanitize_textarea_field( (string) ( $b['note'] ?? '' ) );

	$t_orders  = mk_erp_table( 'orders' );
	$t_history = mk_erp_table( 'order_history' );
	$order     = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $id ), ARRAY_A );
	if ( ! $order ) {
		return new WP_Error( 'not_found', 'Order not found.', array( 'status' => 404 ) );
	}

	$settings      = mk_erp_get_settings_row();
	$items         = json_decode( $order['items_json'], true ) ?: array();
	$stock_deduct  = (bool) $order['stock_deducted'];
	$wants_deduct  = mk_erp_should_deduct_stock( $new_stat, $settings['deductStockOnStatus'] );
	$courier_stat  = $order['courier_status'];
	$delivery_date = $order['delivery_date'];

	if ( 'Courier Dispatched' === $new_stat ) {
		$courier_stat = 'Dispatched';
	} elseif ( 'In Transit' === $new_stat ) {
		$courier_stat = 'In Transit';
	} elseif ( 'Delivered' === $new_stat ) {
		$courier_stat  = 'Delivered';
		$delivery_date = $delivery_date ?: current_time( 'Y-m-d' );
	} elseif ( 'Returned' === $new_stat ) {
		$courier_stat = 'Returned';
	}

	if ( ! $stock_deduct && $wants_deduct ) {
		mk_erp_adjust_stock_for_items( $items, 'deduct' );
		$stock_deduct = true;
	} elseif ( $stock_deduct && in_array( $new_stat, array( 'Cancelled', 'Returned' ), true ) ) {
		mk_erp_adjust_stock_for_items( $items, 'restore' );
		$stock_deduct = false;
	}

	$wpdb->update(
		$t_orders,
		array(
			'order_status'   => $new_stat,
			'stock_deducted' => $stock_deduct ? 1 : 0,
			'courier_status' => $courier_stat,
			'delivery_date'  => $delivery_date,
			'updated_at'     => current_time( 'mysql' ),
		),
		array( 'id' => $id )
	);

	$user = wp_get_current_user();
	$wpdb->insert(
		$t_history,
		array(
			'order_id'   => $id,
			'status'     => $new_stat,
			'note'       => $note ?: ( 'Status changed to ' . $new_stat ),
			'changed_by' => $user->display_name ?: 'Admin',
			'changed_at' => current_time( 'mysql' ),
		)
	);

	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Update Courier Info.
 */
function mk_erp_rest_update_order_courier( WP_REST_Request $req ) {
	global $wpdb;
	$id = (int) $req['id'];
	$b  = $req->get_json_params();

	$t_orders  = mk_erp_table( 'orders' );
	$t_history = mk_erp_table( 'order_history' );
	$order     = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $id ), ARRAY_A );
	if ( ! $order ) {
		return new WP_Error( 'not_found', 'Order not found.', array( 'status' => 404 ) );
	}

	$c_stat     = sanitize_text_field( (string) ( $b['courierStatus'] ?? $order['courier_status'] ) );
	$next_ostat = $order['order_status'];
	if ( ! empty( $b['syncOrderStatus'] ) ) {
		$map = array(
			'Dispatched' => 'Courier Dispatched',
			'In Transit' => 'In Transit',
			'Delivered'  => 'Delivered',
			'Returned'   => 'Returned',
		);
		if ( isset( $map[ $c_stat ] ) ) {
			$next_ostat = $map[ $c_stat ];
		}
	}

	$wpdb->update(
		$t_orders,
		array(
			'courier_name'   => sanitize_text_field( (string) ( $b['courierName'] ?? '' ) ),
			'tracking_id'    => sanitize_text_field( (string) ( $b['trackingId'] ?? '' ) ),
			'courier_charge' => max( 0.0, (float) ( $b['courierCharge'] ?? 0 ) ),
			'courier_status' => $c_stat,
			'dispatch_date'  => sanitize_text_field( (string) ( $b['dispatchDate'] ?? '' ) ),
			'delivery_date'  => sanitize_text_field( (string) ( $b['deliveryDate'] ?? '' ) ),
			'delivery_notes' => sanitize_textarea_field( (string) ( $b['deliveryNotes'] ?? '' ) ),
			'order_status'   => $next_ostat,
			'updated_at'     => current_time( 'mysql' ),
		),
		array( 'id' => $id )
	);

	if ( $next_ostat !== $order['order_status'] ) {
		$user = wp_get_current_user();
		$wpdb->insert(
			$t_history,
			array(
				'order_id'   => $id,
				'status'     => $next_ostat,
				'note'       => sanitize_textarea_field( (string) ( $b['deliveryNotes'] ?? '' ) ) ?: ( 'Courier updated to ' . $c_stat ),
				'changed_by' => $user->display_name ?: 'Admin',
				'changed_at' => current_time( 'mysql' ),
			)
		);
	}

	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Verify or Reject customer-submitted bKash / Nagad / Rocket payment.
 */
function mk_erp_rest_verify_payment( WP_REST_Request $req ) {
	global $wpdb;
	$id     = (int) $req['id'];
	$b      = $req->get_json_params();
	$action = sanitize_key( (string) ( $b['action'] ?? 'approve' ) );
	$note   = sanitize_textarea_field( (string) ( $b['note'] ?? '' ) );

	$t_orders   = mk_erp_table( 'orders' );
	$t_payments = mk_erp_table( 'payments' );
	$t_history  = mk_erp_table( 'order_history' );

	$order = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $id ), ARRAY_A );
	if ( ! $order ) {
		return new WP_Error( 'not_found', 'Order not found.', array( 'status' => 404 ) );
	}

	$user       = wp_get_current_user();
	$changed_by = $user->display_name ?: 'Admin';
	$method     = $order['payment_method'] ?: 'bKash';
	$trx_id     = $order['payment_trx_id'] ?: '';
	$sender     = $order['payment_sender_number'] ?: '';

	if ( 'reject' === $action ) {
		$wpdb->update(
			$t_orders,
			array(
				'payment_verification_status' => 'Rejected',
				'updated_at'                  => current_time( 'mysql' ),
			),
			array( 'id' => $id )
		);
		$wpdb->insert(
			$t_history,
			array(
				'order_id'   => $id,
				'status'     => $order['order_status'],
				'note'       => sprintf( '%s payment rejected (TrxID: %s). %s', $method, $trx_id ?: 'N/A', $note ),
				'changed_by' => $changed_by,
				'changed_at' => current_time( 'mysql' ),
			)
		);
		return rest_ensure_response( array( 'success' => true, 'status' => 'Rejected' ) );
	}

	// Prevent duplicate verification if already verified.
	if ( 'Verified' === ( $order['payment_verification_status'] ?? '' ) ) {
		return new WP_Error( 'already_verified', 'Payment has already been verified for this order.', array( 'status' => 400 ) );
	}

	$verified_amt = isset( $b['amount'] ) && (float) $b['amount'] > 0
		? (float) $b['amount']
		: ( (float) ( $order['payment_submitted_amount'] ?? 0 ) > 0 ? (float) $order['payment_submitted_amount'] : (float) $order['total_amount'] );

	$wpdb->insert(
		$t_payments,
		array(
			'order_id'       => $id,
			'invoice_number' => $order['invoice_number'],
			'customer_id'    => (int) $order['customer_id'],
			'customer_name'  => $order['customer_name'],
			'amount'         => $verified_amt,
			'payment_method' => $method,
			'payment_type'   => $verified_amt >= (float) $order['total_amount'] ? 'Full' : 'Advance',
			'payment_date'   => current_time( 'Y-m-d' ),
			'transaction_id' => $trx_id,
			'notes'          => trim( sprintf( 'Verified %s payment from %s. %s', $method, $sender ?: 'customer', $note ) ),
			'created_at'     => current_time( 'mysql' ),
		)
	);

	$wpdb->update(
		$t_orders,
		array(
			'payment_verification_status' => 'Verified',
			'updated_at'                  => current_time( 'mysql' ),
		),
		array( 'id' => $id )
	);

	mk_erp_recalculate_order_payments( $id );

	$wpdb->insert(
		$t_history,
		array(
			'order_id'   => $id,
			'status'     => $order['order_status'],
			'note'       => sprintf( 'Verified %s payment ৳%s (Sender: %s, TrxID: %s)', $method, number_format( $verified_amt, 0 ), $sender ?: 'N/A', $trx_id ?: 'N/A' ),
			'changed_by' => $changed_by,
			'changed_at' => current_time( 'mysql' ),
		)
	);

	return rest_ensure_response( array( 'success' => true, 'status' => 'Verified' ) );
}

/**
 * Admin: Record Payment / Refund.
 */
function mk_erp_rest_create_payment( WP_REST_Request $req ) {
	global $wpdb;
	$b        = $req->get_json_params();
	$order_id = (int) ( $b['orderId'] ?? 0 );
	$amount   = (float) ( $b['amount'] ?? 0 );
	if ( $order_id <= 0 || $amount <= 0 ) {
		return new WP_Error( 'invalid_payment', 'Valid order and positive amount required.', array( 'status' => 400 ) );
	}

	$t_orders   = mk_erp_table( 'orders' );
	$t_payments = mk_erp_table( 'payments' );
	$order      = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_orders} WHERE id = %d", $order_id ), ARRAY_A );
	if ( ! $order ) {
		return new WP_Error( 'not_found', 'Parent order not found.', array( 'status' => 404 ) );
	}

	$wpdb->insert(
		$t_payments,
		array(
			'order_id'       => $order_id,
			'invoice_number' => $order['invoice_number'],
			'customer_id'    => (int) $order['customer_id'],
			'customer_name'  => $order['customer_name'],
			'amount'         => $amount,
			'payment_method' => sanitize_text_field( (string) ( $b['paymentMethod'] ?? 'Cash' ) ),
			'payment_type'   => sanitize_text_field( (string) ( $b['paymentType'] ?? 'Partial' ) ),
			'payment_date'   => sanitize_text_field( (string) ( $b['paymentDate'] ?? current_time( 'Y-m-d' ) ) ),
			'transaction_id' => sanitize_text_field( (string) ( $b['transactionId'] ?? '' ) ),
			'notes'          => sanitize_textarea_field( (string) ( $b['notes'] ?? '' ) ),
			'created_at'     => current_time( 'mysql' ),
		)
	);

	mk_erp_recalculate_order_payments( $order_id );
	return rest_ensure_response( array( 'success' => true, 'id' => (int) $wpdb->insert_id ) );
}

/**
 * Admin: Delete Payment & Recalculate Order.
 */
function mk_erp_rest_delete_payment( WP_REST_Request $req ) {
	global $wpdb;
	$id         = (int) $req['id'];
	$t_payments = mk_erp_table( 'payments' );
	$row        = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t_payments} WHERE id = %d", $id ), ARRAY_A );
	if ( ! $row ) {
		return new WP_Error( 'not_found', 'Payment not found.', array( 'status' => 404 ) );
	}
	$wpdb->delete( $t_payments, array( 'id' => $id ) );
	mk_erp_recalculate_order_payments( (int) $row['order_id'] );
	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Save Product (Create / Update).
 */
function mk_erp_rest_save_product( WP_REST_Request $req ) {
	global $wpdb;
	$t_products = mk_erp_table( 'products' );
	$id         = (int) ( $req['id'] ?? 0 );
	$b          = $req->get_json_params();
	$data       = array(
		'name'            => sanitize_text_field( (string) ( $b['name'] ?? '' ) ),
		'sku'             => sanitize_text_field( (string) ( $b['sku'] ?? '' ) ),
		'image_url'       => esc_url_raw( (string) ( $b['imageUrl'] ?? '' ) ),
		'purchase_cost'   => max( 0.0, (float) ( $b['purchaseCost'] ?? 0 ) ),
		'selling_price'   => max( 0.0, (float) ( $b['sellingPrice'] ?? 0 ) ),
		'available_stock' => max( 0, (int) ( $b['availableStock'] ?? 0 ) ),
		'stock_sold'      => max( 0, (int) ( $b['stockSold'] ?? 0 ) ),
		'category'        => sanitize_text_field( (string) ( $b['category'] ?? 'Sundarban Honey' ) ),
		'status'          => sanitize_text_field( (string) ( $b['status'] ?? 'Active' ) ),
		'updated_at'      => current_time( 'mysql' ),
	);

	if ( $id > 0 ) {
		$wpdb->update( $t_products, $data, array( 'id' => $id ) );
	} else {
		$data['created_at'] = current_time( 'mysql' );
		$wpdb->insert( $t_products, $data );
		$id = (int) $wpdb->insert_id;
	}
	return rest_ensure_response( array( 'success' => true, 'id' => $id ) );
}

function mk_erp_rest_delete_product( WP_REST_Request $req ) {
	global $wpdb;
	$wpdb->delete( mk_erp_table( 'products' ), array( 'id' => (int) $req['id'] ) );
	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Save Customer (Create / Update).
 */
function mk_erp_rest_save_customer( WP_REST_Request $req ) {
	global $wpdb;
	$t_customers = mk_erp_table( 'customers' );
	$id          = (int) ( $req['id'] ?? 0 );
	$b           = $req->get_json_params();
	$data        = array(
		'name'       => sanitize_text_field( (string) ( $b['name'] ?? '' ) ),
		'phone'      => sanitize_text_field( (string) ( $b['phone'] ?? '' ) ),
		'address'    => sanitize_textarea_field( (string) ( $b['address'] ?? '' ) ),
		'notes'      => sanitize_textarea_field( (string) ( $b['notes'] ?? '' ) ),
		'updated_at' => current_time( 'mysql' ),
	);

	if ( $id > 0 ) {
		$wpdb->update( $t_customers, $data, array( 'id' => $id ) );
	} else {
		$data['created_at'] = current_time( 'mysql' );
		$wpdb->insert( $t_customers, $data );
		$id = (int) $wpdb->insert_id;
	}
	return rest_ensure_response( array( 'success' => true, 'id' => $id ) );
}

function mk_erp_rest_delete_customer( WP_REST_Request $req ) {
	global $wpdb;
	$wpdb->delete( mk_erp_table( 'customers' ), array( 'id' => (int) $req['id'] ) );
	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Save Expense (Create / Update).
 */
function mk_erp_rest_save_expense( WP_REST_Request $req ) {
	global $wpdb;
	$t_expenses = mk_erp_table( 'expenses' );
	$id         = (int) ( $req['id'] ?? 0 );
	$b          = $req->get_json_params();
	$data       = array(
		'title'          => sanitize_text_field( (string) ( $b['title'] ?? '' ) ),
		'category'       => sanitize_text_field( (string) ( $b['category'] ?? 'Other Expenses' ) ),
		'amount'         => max( 0.01, (float) ( $b['amount'] ?? 0 ) ),
		'expense_date'   => sanitize_text_field( (string) ( $b['date'] ?? current_time( 'Y-m-d' ) ) ),
		'payment_method' => sanitize_text_field( (string) ( $b['paymentMethod'] ?? 'Cash' ) ),
		'notes'          => sanitize_textarea_field( (string) ( $b['notes'] ?? '' ) ),
		'receipt_url'    => esc_url_raw( (string) ( $b['receiptUrl'] ?? '' ) ),
		'updated_at'     => current_time( 'mysql' ),
	);

	if ( $id > 0 ) {
		$wpdb->update( $t_expenses, $data, array( 'id' => $id ) );
	} else {
		$data['created_at'] = current_time( 'mysql' );
		$wpdb->insert( $t_expenses, $data );
		$id = (int) $wpdb->insert_id;
	}
	return rest_ensure_response( array( 'success' => true, 'id' => $id ) );
}

function mk_erp_rest_delete_expense( WP_REST_Request $req ) {
	global $wpdb;
	$wpdb->delete( mk_erp_table( 'expenses' ), array( 'id' => (int) $req['id'] ) );
	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Save Settings.
 */
function mk_erp_rest_save_settings( WP_REST_Request $req ) {
	global $wpdb;
	$t_settings = mk_erp_table( 'settings' );
	$b          = $req->get_json_params();
	$couriers   = is_array( $b['couriers'] ?? null ) ? array_slice( $b['couriers'], 0, 20 ) : mk_erp_default_couriers();

	$mfs_in   = is_array( $b['mfsAccounts'] ?? null ) ? $b['mfsAccounts'] : mk_erp_default_mfs_accounts();
	$mfs_clean = array();
	$defaults  = mk_erp_default_mfs_accounts();
	foreach ( array( 'bkash', 'nagad', 'rocket' ) as $prov ) {
		$src = is_array( $mfs_in[ $prov ] ?? null ) ? $mfs_in[ $prov ] : $defaults[ $prov ];
		$acct_type = sanitize_text_field( (string) ( $src['accountType'] ?? 'Personal' ) );
		if ( ! in_array( $acct_type, array( 'Personal', 'Merchant', 'Agent' ), true ) ) {
			$acct_type = 'Personal';
		}
		$mfs_clean[ $prov ] = array(
			'enabled'     => ! empty( $src['enabled'] ),
			'number'      => sanitize_text_field( (string) ( $src['number'] ?? $defaults[ $prov ]['number'] ) ),
			'accountType' => $acct_type,
			'instruction' => sanitize_textarea_field( (string) ( $src['instruction'] ?? $defaults[ $prov ]['instruction'] ) ),
		);
	}

	$data = array(
		'business_name'            => sanitize_text_field( (string) ( $b['businessName'] ?? 'মধু কানন (Madhu Kanan)' ) ),
		'tagline'                  => sanitize_text_field( (string) ( $b['tagline'] ?? '' ) ),
		'phone'                    => sanitize_text_field( (string) ( $b['phone'] ?? '' ) ),
		'email'                    => sanitize_email( (string) ( $b['email'] ?? '' ) ),
		'address'                  => sanitize_textarea_field( (string) ( $b['address'] ?? '' ) ),
		'invoice_prefix'           => sanitize_text_field( (string) ( $b['invoicePrefix'] ?? 'MK' ) ) ?: 'MK',
		'default_delivery_inside'  => max( 0.0, (float) ( $b['defaultDeliveryInside'] ?? 60 ) ),
		'default_delivery_outside' => max( 0.0, (float) ( $b['defaultDeliveryOutside'] ?? 120 ) ),
		'deduct_stock_on_status'   => ( 'Processing' === ( $b['deductStockOnStatus'] ?? '' ) ) ? 'Processing' : 'Order Confirmed',
		'couriers_json'            => wp_json_encode( $couriers ),
		'mfs_accounts_json'        => wp_json_encode( $mfs_clean ),
		'updated_at'               => current_time( 'mysql' ),
	);

	$existing = $wpdb->get_row( "SELECT id FROM {$t_settings} LIMIT 1", ARRAY_A );
	if ( $existing ) {
		$wpdb->update( $t_settings, $data, array( 'id' => (int) $existing['id'] ) );
	} else {
		$wpdb->insert( $t_settings, $data );
	}
	return rest_ensure_response( array( 'success' => true ) );
}

/**
 * Admin: Seed sample business data.
 */
function mk_erp_rest_seed_demo() {
	global $wpdb;
	$t_customers = mk_erp_table( 'customers' );
	$t_orders    = mk_erp_table( 'orders' );
	$t_history   = mk_erp_table( 'order_history' );
	$t_payments  = mk_erp_table( 'payments' );
	$t_expenses  = mk_erp_table( 'expenses' );

	$samples = array(
		array( 'Tanvir Ahmed', '01712345678', 'House 14, Sector 7, Uttara, Dhaka', 'প্রিমিয়াম সুন্দরবন প্রাকৃতিক মধু - ১ কেজি', 'MK-SBN-1000', 1, 1150, 680, 0, 1150, 'Paid', 'bKash', 'Delivered', 'Steadfast', 'SF-889201', 60, 'Delivered' ),
		array( 'Sumi Akter', '01819876543', 'GEC Circle, Chattogram', 'পারিবারিক স্বাস্থ্য প্যাক - ২ কেজি', 'MK-FAM-2000', 1, 2150, 1240, 0, 1000, 'Partially Paid', 'Nagad', 'In Transit', 'Pathao', 'PT-552104', 110, 'In Transit' ),
		array( 'Rashedul Haque', '01911223344', 'Uposhohor, Sylhet', 'স্পেশাল খলিশা ফুলের মধু - ৫০০ গ্রাম', 'MK-KHL-500', 2, 650, 380, 0, 0, 'Unpaid', 'Cash', 'Order Confirmed', '', '', 0, 'Pending Dispatch' ),
	);

	foreach ( $samples as $idx => $s ) {
		$wpdb->insert(
			$t_customers,
			array(
				'name'       => $s[0],
				'phone'      => $s[1],
				'address'    => $s[2],
				'notes'      => 'Sample Customer',
				'created_at' => current_time( 'mysql' ),
				'updated_at' => current_time( 'mysql' ),
			)
		);
		$cid  = (int) $wpdb->insert_id;
		$sub  = $s[5] * $s[6];
		$tot  = $sub + $s[8];
		$paid = $s[9];
		$due  = max( 0, $tot - $paid );
		$inv  = 'MK-' . ( 2001 + $idx + wp_rand( 10, 89 ) );
		$dt   = gmdate( 'Y-m-d\TH:i', time() - ( ( 3 - $idx ) * DAY_IN_SECONDS ) );

		$items = array(
			array(
				'productId'    => 0,
				'productName'  => $s[3],
				'sku'          => $s[4],
				'quantity'     => $s[5],
				'unitPrice'    => $s[6],
				'purchaseCost' => $s[7],
				'lineTotal'    => $sub,
			),
		);

		$wpdb->insert(
			$t_orders,
			array(
				'invoice_number'   => $inv,
				'order_date'       => $dt,
				'customer_id'      => $cid,
				'customer_name'    => $s[0],
				'customer_phone'   => $s[1],
				'customer_address' => $s[2],
				'items_json'       => wp_json_encode( $items ),
				'product_summary'  => $s[3] . ' ×' . $s[5],
				'total_quantity'   => $s[5],
				'subtotal'         => $sub,
				'discount'         => 0,
				'delivery_charge'  => $s[8],
				'total_amount'     => $tot,
				'product_cost_total'=> $s[7] * $s[5],
				'paid_amount'      => $paid,
				'due_amount'       => $due,
				'payment_status'   => $s[10],
				'payment_method'   => $s[11],
				'order_status'     => $s[12],
				'courier_name'     => $s[13],
				'tracking_id'      => $s[14],
				'courier_charge'   => $s[15],
				'courier_status'   => $s[16],
				'dispatch_date'    => $s[13] ? current_time( 'Y-m-d' ) : '',
				'delivery_date'    => 'Delivered' === $s[12] ? current_time( 'Y-m-d' ) : '',
				'delivery_notes'   => '',
				'notes'            => 'Sample business order',
				'stock_deducted'   => 1,
				'created_at'       => current_time( 'mysql' ),
				'updated_at'       => current_time( 'mysql' ),
			)
		);
		$oid = (int) $wpdb->insert_id;

		$wpdb->insert(
			$t_history,
			array(
				'order_id'   => $oid,
				'status'     => $s[12],
				'note'       => 'Sample status entry',
				'changed_by' => 'Admin',
				'changed_at' => current_time( 'mysql' ),
			)
		);

		if ( $paid > 0 ) {
			$wpdb->insert(
				$t_payments,
				array(
					'order_id'       => $oid,
					'invoice_number' => $inv,
					'customer_id'    => $cid,
					'customer_name'  => $s[0],
					'amount'         => $paid,
					'payment_method' => $s[11],
					'payment_type'   => $paid >= $tot ? 'Full' : 'Advance',
					'payment_date'   => current_time( 'Y-m-d' ),
					'transaction_id' => 'TXN-' . wp_rand( 10000, 99999 ),
					'notes'          => 'Sample payment entry',
					'created_at'     => current_time( 'mysql' ),
				)
			);
		}
	}

	$wpdb->insert(
		$t_expenses,
		array(
			'title'          => 'Facebook Boost & Ad Campaign',
			'category'       => 'Advertising Expense',
			'amount'         => 1200,
			'expense_date'   => current_time( 'Y-m-d' ),
			'payment_method' => 'Card',
			'notes'          => 'Weekly social media campaign',
			'receipt_url'    => '',
			'created_at'     => current_time( 'mysql' ),
			'updated_at'     => current_time( 'mysql' ),
		)
	);
	$wpdb->insert(
		$t_expenses,
		array(
			'title'          => 'Glass Jars & Bubble Wrap Packaging',
			'category'       => 'Packaging Expense',
			'amount'         => 650,
			'expense_date'   => current_time( 'Y-m-d' ),
			'payment_method' => 'Cash',
			'notes'          => '50 food-grade honey jars',
			'receipt_url'    => '',
			'created_at'     => current_time( 'mysql' ),
			'updated_at'     => current_time( 'mysql' ),
		)
	);

	return rest_ensure_response( array( 'success' => true ) );
}
