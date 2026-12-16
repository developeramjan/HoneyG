<?php
/**
 * Theme Footer Template
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$brand_name = get_theme_mod( 'mk_brand_name', 'মধু কানন' );
$helpline   = get_theme_mod( 'mk_helpline_primary', '01700-000000' );
$whatsapp   = get_theme_mod( 'mk_whatsapp', '8801700000000' );
$erp_url    = admin_url( 'admin.php?page=madhu-kanan-erp' );
$is_admin   = current_user_can( 'manage_options' );
?>
<footer class="mk-footer">
	<div class="mk-container">
		<div class="mk-grid-4">
			<div>
				<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
					<div style="width:40px;height:40px;border-radius:50%;background:var(--mk-primary-fixed);color:var(--mk-primary);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px;">ম</div>
					<span style="font-size:24px;font-weight:700;color:var(--mk-primary);"><?php echo esc_html( $brand_name ); ?></span>
				</div>
				<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0;">
					সুন্দরবন ও দিনাজপুরের ফুলবাগান থেকে বাছাইকৃত খাঁটি প্রাকৃতিক মধু সরাসরি মৌচাক থেকে সংগ্রহ করে আমরা পৌঁছে দিই আপনার দোরগোড়ায়। কোনো ভেজাল বা কৃত্রিম চিনি নেই।
				</p>
			</div>

			<div>
				<h4 style="font-size:18px;margin:0 0 12px;">বিশ্বস্ততার নিশ্চয়তা</h4>
				<div class="mk-card" style="padding:12px 14px;margin-bottom:10px;border-radius:14px;">
					<strong style="display:block;font-size:14px;color:var(--mk-secondary);">✓ ১০০% খাঁটি ও ল্যাব পরীক্ষিত</strong>
					<span style="font-size:12px;color:var(--mk-on-surface-variant);">BSTI মানদণ্ডে অনুমোদিত ও সম্পূর্ণ চিনিমুক্ত প্রাকৃতিক নির্যাস</span>
				</div>
				<div class="mk-card" style="padding:12px 14px;border-radius:14px;">
					<strong style="display:block;font-size:14px;color:var(--mk-primary);">✓ ১০০% মানিব্যাক গ্যারান্টি</strong>
					<span style="font-size:12px;color:var(--mk-on-surface-variant);">পণ্য পছন্দ না হলে অথবা ভেজাল প্রমাণিত হলে সম্পূর্ণ মূল্য ফেরত</span>
				</div>
			</div>

			<div>
				<h4 style="font-size:18px;margin:0 0 12px;">যোগাযোগ ও উৎস</h4>
				<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0 0 8px;">📍 সুন্দরবন ও দিনাজপুর সংগৃহীত প্রাকৃতিক মধু সংরক্ষণাগার, ঢাকা, বাংলাদেশ</p>
				<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0 0 8px;" class="mk-tabular">📞 <?php echo esc_html( $helpline ); ?></p>
				<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0;">🕘 প্রতিদিন সকাল ৯টা - রাত ১০টা</p>
			</div>

			<div>
				<h4 style="font-size:18px;margin:0 0 12px;">নিরাপদ পেমেন্ট পার্টনার</h4>
				<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0 0 12px;">ক্যাশ অন ডেলিভারি ছাড়াও অনলাইন বা মোবাইল ওয়ালেটে পেমেন্ট করার সুব্যবস্থা রয়েছে।</p>
				<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;font-weight:700;text-align:center;">
					<div style="background:#fff;padding:10px;border-radius:10px;color:#D12053;">বিকাশ (bKash)</div>
					<div style="background:#fff;padding:10px;border-radius:10px;color:#F7941D;">নগদ (Nagad)</div>
					<div style="background:#fff;padding:10px;border-radius:10px;color:#8C3494;">রকেট (Rocket)</div>
					<div style="background:#fff;padding:10px;border-radius:10px;color:var(--mk-secondary);">ক্যাশ অন ডেলিভারি</div>
				</div>
			</div>
		</div>

		<div class="mk-footer-bottom">
			<p style="margin:0;">© <?php echo esc_html( gmdate( 'Y' ) ); ?> <?php echo esc_html( $brand_name ); ?> (Madhu Kanan)। সর্বস্বত্ব সংরক্ষিত।</p>
			<div class="mk-footer-links">
				<button type="button" data-mk-policy="privacy">গোপনীয়তা নীতি</button>
				<button type="button" data-mk-policy="terms">শর্তাবলী ও নিয়মাবলী</button>
				<button type="button" data-mk-policy="refund">রিটার্ন ও রিফান্ড নীতি</button>
				<a href="<?php echo esc_url( $erp_url ); ?>" style="display:inline-flex;align-items:center;gap:4px;font-weight:600;">
					<span class="material-symbols-outlined" style="font-size:16px;"><?php echo $is_admin ? 'dashboard' : 'lock'; ?></span>
					<span><?php echo $is_admin ? 'ERP Dashboard' : 'Admin Login'; ?></span>
				</a>
			</div>
		</div>
	</div>
</footer>

<!-- Mobile Sticky Order Bar -->
<div class="mk-mobile-sticky">
	<a href="<?php echo esc_url( home_url( '/#order-form' ) ); ?>" class="mk-btn mk-btn-primary" style="width:100%;padding:12px;">
		<span class="material-symbols-outlined">shopping_cart_checkout</span>
		<span>এখনই অর্ডার করুন (ক্যাশ অন ডেলিভারি)</span>
	</a>
</div>

<!-- Lab Report Modal -->
<div id="mk-lab-modal" class="mk-modal-backdrop" role="dialog" aria-modal="true">
	<div class="mk-modal-dialog">
		<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
			<div>
				<span style="font-size:12px;font-weight:700;color:var(--mk-secondary);">BSTI &amp; ল্যাব সার্টিফাইড</span>
				<h3 style="margin:2px 0 0;font-size:22px;">বিশুদ্ধতা ল্যাব টেস্ট রিপোর্ট</h3>
			</div>
			<button type="button" data-mk-close-modal style="background:var(--mk-surface-high);border:none;width:36px;height:36px;border-radius:10px;cursor:pointer;">✕</button>
		</div>
		<table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px;">
			<thead>
				<tr style="background:var(--mk-surface-low);text-align:left;">
					<th style="padding:10px;">প্যারামিটার</th>
					<th style="padding:10px;">মানদণ্ড</th>
					<th style="padding:10px;">ফলাফল</th>
					<th style="padding:10px;">অবস্থা</th>
				</tr>
			</thead>
			<tbody>
				<tr style="border-bottom:1px solid #efe6e4;"><td style="padding:10px;">মোট রিডিউসিং সুগার</td><td style="padding:10px;">ন্যূনতম ৬৫.০%</td><td style="padding:10px;font-weight:700;">৭৪.৮%</td><td style="padding:10px;color:var(--mk-secondary);font-weight:700;">উত্তীর্ণ</td></tr>
				<tr style="border-bottom:1px solid #efe6e4;"><td style="padding:10px;">সুক্রোজ (কৃত্রিম চিনি)</td><td style="padding:10px;">সর্বোচ্চ ৫.০%</td><td style="padding:10px;font-weight:700;">১.৪২%</td><td style="padding:10px;color:var(--mk-secondary);font-weight:700;">উত্তীর্ণ</td></tr>
				<tr style="border-bottom:1px solid #efe6e4;"><td style="padding:10px;">আর্দ্রতা (Moisture)</td><td style="padding:10px;">সর্বোচ্চ ২০.০%</td><td style="padding:10px;font-weight:700;">১৮.৬%</td><td style="padding:10px;color:var(--mk-secondary);font-weight:700;">উত্তীর্ণ</td></tr>
				<tr style="border-bottom:1px solid #efe6e4;"><td style="padding:10px;">HMF সূচক</td><td style="padding:10px;">সর্বোচ্চ ৪০ mg/kg</td><td style="padding:10px;font-weight:700;">১২.৪ mg/kg</td><td style="padding:10px;color:var(--mk-secondary);font-weight:700;">উত্তীর্ণ</td></tr>
				<tr><td style="padding:10px;">অ্যান্টিবায়োটিক ও কৃত্রিম রং</td><td style="padding:10px;">অনুপস্থিত (ND)</td><td style="padding:10px;font-weight:700;">পাওয়া যায়নি</td><td style="padding:10px;color:var(--mk-secondary);font-weight:700;">সম্পূর্ণ মুক্ত</td></tr>
			</tbody>
		</table>
		<div style="text-align:right;">
			<a href="<?php echo esc_url( home_url( '/#order-form' ) ); ?>" data-mk-close-modal class="mk-btn mk-btn-primary">খাঁটি মধু অর্ডার করুন</a>
		</div>
	</div>
</div>

<!-- Policy / Recent Order Modal -->
<div id="mk-info-modal" class="mk-modal-backdrop" role="dialog" aria-modal="true">
	<div class="mk-modal-dialog">
		<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
			<h3 id="mk-info-modal-title" style="margin:0;font-size:21px;"></h3>
			<button type="button" data-mk-close-modal style="background:var(--mk-surface-high);border:none;width:36px;height:36px;border-radius:10px;cursor:pointer;">✕</button>
		</div>
		<div id="mk-info-modal-body" style="font-size:15px;color:var(--mk-on-surface-variant);"></div>
	</div>
</div>

<?php wp_footer(); ?>
</body>
</html>
