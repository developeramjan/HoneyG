<?php
/**
 * Front Page Template — Madhu Kanan Bangla Honey Storefront
 *
 * @package Madhu_Kanan_ERP
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();
$packages = mk_erp_get_storefront_packages();
?>

<main class="mk-main">
	<!-- 1. Hero Section -->
	<section id="our-honey" class="mk-hero">
		<div class="mk-container mk-hero-grid">
			<div>
				<span class="mk-eyebrow">
					<span class="material-symbols-outlined mk-icon-filled" style="font-size:16px;">verified</span>
					<span>১০০% প্রাকৃতিক ও BSTI ল্যাব পরীক্ষিত</span>
				</span>
				<h1 class="mk-hero-title">
					সুন্দরবনের গভীর জঙ্গলের <span>খাঁটি ও কাঁচা বুনো মধু</span> সরাসরি আপনার ঘরে
				</h1>
				<p class="mk-hero-desc">
					কোনো প্রকার হিটিং, প্রিজারভেটিভ বা কৃত্রিম চিনি ছাড়াই সরাসরি মৌয়ালদের সংগৃহীত কাঁচা মধু। হাতে পেয়ে যাচাই করে মূল্য পরিশোধ করার শতভাগ সুযোগ।
				</p>

				<div class="mk-hero-checks">
					<div class="mk-hero-check"><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>সরাসরি মৌয়ালদের থেকে সংগৃহীত</span></div>
					<div class="mk-hero-check"><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>সারাদেশে ক্যাশ অন ডেলিভারি</span></div>
					<div class="mk-hero-check"><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>১ কেজিতে সম্পূর্ণ ফ্রি ডেলিভারি</span></div>
					<div class="mk-hero-check"><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>দ্বিগুণ মানিব্যাক গ্যারান্টি</span></div>
				</div>

				<div class="mk-hero-cta">
					<a href="#order-form" class="mk-btn mk-btn-primary mk-btn-lg">
						<span class="material-symbols-outlined">shopping_cart_checkout</span>
						<span>এখনই অর্ডার করুন</span>
					</a>
					<button type="button" id="mk-open-lab-btn" class="mk-btn mk-btn-outline mk-btn-lg">
						<span class="material-symbols-outlined" style="color:var(--mk-secondary);">science</span>
						<span>ল্যাব টেস্ট রিপোর্ট দেখুন</span>
					</button>
				</div>

				<div class="mk-hero-stats">
					<div>
						<div class="mk-stat-val mk-tabular">১৫,০০০+</div>
						<div class="mk-stat-lbl">সন্তুষ্ট পরিবার</div>
					</div>
					<div>
						<div class="mk-stat-val mk-tabular">৪.৯/৫ ★</div>
						<div class="mk-stat-lbl">ভেরিফাইড রিভিউ</div>
					</div>
					<div>
						<div class="mk-stat-val">১০০%</div>
						<div class="mk-stat-lbl">খাঁটির নিশ্চয়তা</div>
					</div>
				</div>
			</div>

			<div class="mk-hero-media">
				<div class="mk-hero-card">
					<img
						src="<?php echo esc_url( MK_ERP_URI . '/assets/images/hero_sundarban_honey_jar.jpg' ); ?>"
						alt="সুন্দরবনের খাঁটি প্রাকৃতিক মধুর জার"
					>
					<div class="mk-hero-badge">
						<div>
							<strong style="display:block;font-size:15px;color:var(--mk-on-surface);">প্রিমিয়াম সুন্দরবন বুনো মধু (১ কেজি)</strong>
							<span style="font-size:12px;color:var(--mk-secondary);font-weight:700;">★ বেস্ট সেলার • ফ্রি হোম ডেলিভারি</span>
						</div>
						<div class="mk-tabular" style="font-size:22px;font-weight:700;color:var(--mk-primary);">৳ ১,১৫০</div>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- 2. Why Our Honey -->
	<section class="mk-section mk-section-white">
		<div class="mk-container">
			<div class="mk-section-head">
				<span class="mk-eyebrow">আমাদের বিশেষত্ব</span>
				<h2>কেন মধু কাননের মধু বাংলাদেশের সেরা?</h2>
				<p>খাঁটি মধু চেনার সবচেয়ে বড় উপায় হলো এর উৎস এবং বিশুদ্ধতার প্রমাণ।</p>
			</div>

			<div class="mk-grid-4">
				<article class="mk-card">
					<div class="mk-icon-box primary"><span class="material-symbols-outlined">nature</span></div>
					<h3>১০০% প্রাকৃতিকভাবে সংগৃহীত</h3>
					<p>সুন্দরবনের গভীর জঙ্গল থেকে ঐতিহ্যবাহী মৌয়ালদের মাধ্যমে মৌচাক কেটে সুতি কাপড়ে ছেঁকে বোতলজাত করা হয়।</p>
				</article>
				<article class="mk-card">
					<div class="mk-icon-box secondary"><span class="material-symbols-outlined">science</span></div>
					<h3>ল্যাব টেস্ট সার্টিফাইড</h3>
					<p>কোনো চিনি, গ্লুকোজ সিরাপ বা রাসায়নিক উপাদান নেই। প্রতিটি ব্যাচ ল্যাব টেস্টে উত্তীর্ণ হয়ে বিশুদ্ধ প্রমাণিত।</p>
				</article>
				<article class="mk-card">
					<div class="mk-icon-box tertiary"><span class="material-symbols-outlined">health_and_safety</span></div>
					<h3>রোগ প্রতিরোধ ক্ষমতা বৃদ্ধি</h3>
					<p>প্রাকৃতিক এনজাইম, পোলেন ও অ্যান্টিঅক্সিডেন্টে ভরপুর যা সর্দি-কাশি ও শারীরিক দুর্বলতা দূর করে।</p>
				</article>
				<article class="mk-card">
					<div class="mk-icon-box primary"><span class="material-symbols-outlined">verified</span></div>
					<h3>দ্বিগুণ মানিব্যাক গ্যারান্টি</h3>
					<p>ভেজাল বা কৃত্রিম চিনি প্রমাণিত করতে পারলে সম্পূর্ণ মূল্য ফেরতের পাশাপাশি দ্বিগুণ ক্ষতিপূরণ দেওয়া হবে।</p>
				</article>
			</div>
		</div>
	</section>

	<!-- 3. Packages Section -->
	<section id="packages" class="mk-section mk-section-low">
		<div class="mk-container">
			<div class="mk-section-head">
				<span class="mk-eyebrow">বিশেষ অফার প্যাকেজ</span>
				<h2>আপনার পছন্দের মধুর প্যাকেজ বেছে নিন</h2>
				<p>১ কেজি বা তার বেশি অর্ডারে সারাদেশে সম্পূর্ণ ফ্রি হোম ডেলিভারি।</p>
			</div>

			<div class="mk-grid-3">
				<!-- Pack 500g -->
				<article class="mk-pkg-card">
					<span style="font-size:12px;font-weight:700;color:var(--mk-on-surface-variant);">ট্রায়াল প্যাক</span>
					<h3 style="font-size:22px;margin:6px 0 4px;">স্পেশাল খলিশা ফুলের মধু</h3>
					<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0;">সুন্দরবনের প্রথম মরশুমের খলিশা ফুলের প্রাকৃতিক মধু (৫০০ গ্রাম)।</p>
					<div class="mk-pkg-price-row">
						<span class="mk-pkg-price mk-tabular">৳ ৬৫০</span>
						<span class="mk-pkg-old mk-tabular">৳ ৮০০</span>
					</div>
					<ul class="mk-pkg-list">
						<li><span class="material-symbols-outlined">check_circle</span><span>পরিমাণ: ৫০০ গ্রাম কাঁচের জার</span></li>
						<li><span class="material-symbols-outlined">check_circle</span><span>সুন্দরবনের আসল কাঁচা মধু</span></li>
						<li><span class="material-symbols-outlined">check_circle</span><span>ফুড-গ্রেড বায়ুরোধী প্যাকেজিং</span></li>
						<li><span class="material-symbols-outlined">local_shipping</span><span>ডেলিভারি চার্জ প্রযোজ্য</span></li>
					</ul>
					<button type="button" class="mk-btn mk-btn-outline" data-mk-pick-pkg="pack500" style="width:100%;">এই প্যাকেজটি নিন</button>
				</article>

				<!-- Pack 1kg -->
				<article class="mk-pkg-card is-featured">
					<div class="mk-pkg-banner">★ সবচেয়ে জনপ্রিয় • বেস্ট সেলার ★</div>
					<span style="font-size:12px;font-weight:700;color:var(--mk-secondary);">ফ্রি হোম ডেলিভারি</span>
					<h3 style="font-size:22px;margin:6px 0 4px;">প্রিমিয়াম সুন্দরবন বুনো মধু</h3>
					<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0;">নিয়মিত ব্যবহারের জন্য ১ কেজির সেরা মানের প্রিমিয়াম বুনো মধু।</p>
					<div class="mk-pkg-price-row">
						<span class="mk-pkg-price mk-tabular">৳ ১,১৫০</span>
						<span class="mk-pkg-old mk-tabular">৳ ১,৪৫০</span>
					</div>
					<ul class="mk-pkg-list">
						<li><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>পরিমাণ: ১ কেজি (১০০০ গ্রাম) জার</span></li>
						<li><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি</span></li>
						<li><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>BSTI ল্যাব টেস্ট রিপোর্ট কপি</span></li>
						<li><span class="material-symbols-outlined mk-icon-filled">check_circle</span><span>মানিব্যাক গ্যারান্টি নিরাপত্তা</span></li>
					</ul>
					<button type="button" class="mk-btn mk-btn-primary" data-mk-pick-pkg="pack1kg" style="width:100%;">অর্ডার করুন (ফ্রি ডেলিভারি)</button>
				</article>

				<!-- Pack 2kg -->
				<article class="mk-pkg-card">
					<span style="font-size:12px;font-weight:700;color:var(--mk-tertiary);">মেগা সেভার ফ্যামিলি প্যাক</span>
					<h3 style="font-size:22px;margin:6px 0 4px;">পারিবারিক স্বাস্থ্য প্যাক</h3>
					<p style="font-size:14px;color:var(--mk-on-surface-variant);margin:0;">সুন্দরবনের বুনো মধু ১ কেজি + খাঁটি সরিষা ফুল মধু ১ কেজি।</p>
					<div class="mk-pkg-price-row">
						<span class="mk-pkg-price mk-tabular">৳ ২,১৫০</span>
						<span class="mk-pkg-old mk-tabular">৳ ২,৭০০</span>
					</div>
					<ul class="mk-pkg-list">
						<li><span class="material-symbols-outlined">check_circle</span><span>মোট পরিমাণ: ২ কেজি (১+১ কেজি)</span></li>
						<li><span class="material-symbols-outlined">check_circle</span><span>উপহার: হস্তনির্মিত কাঠের চামচ</span></li>
						<li><span class="material-symbols-outlined">check_circle</span><span>সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি</span></li>
						<li><span class="material-symbols-outlined">check_circle</span><span>অগ্রিম ১ টাকাও দিতে হবে না</span></li>
					</ul>
					<button type="button" class="mk-btn mk-btn-secondary" data-mk-pick-pkg="pack2kg" style="width:100%;">উপহার সহ প্যাকটি নিন</button>
				</article>
			</div>
		</div>
	</section>

	<!-- 4. Health Benefits -->
	<section id="benefits" class="mk-section mk-section-white">
		<div class="mk-container">
			<div class="mk-section-head">
				<span class="mk-eyebrow">প্রাকৃতিক স্বাস্থ্য সুরক্ষা</span>
				<h2>প্রতিদিন ১ চামচ খাঁটি মধুর অসাধারণ উপকারিতা</h2>
			</div>
			<div class="mk-grid-4">
				<div class="mk-card">
					<div class="mk-icon-box primary"><span class="material-symbols-outlined">healing</span></div>
					<h3>ঠাণ্ডা ও কাশি নিরাময়ে</h3>
					<p>কুসুম গরম পানি বা তুলসী পাতার রসের সাথে মধু সেবনে সর্দি ও খুসখুসে কাশি দ্রুত দূর হয়।</p>
				</div>
				<div class="mk-card">
					<div class="mk-icon-box secondary"><span class="material-symbols-outlined">vital_signs</span></div>
					<h3>হজমশক্তি ও গ্যাস্ট্রিক প্রতিরোধে</h3>
					<p>প্রাকৃতিকভাবে অম্লতা নিয়ন্ত্রণ করে ও অন্ত্রের উপকারী ব্যাকটেরিয়ার বৃদ্ধি ঘটায়।</p>
				</div>
				<div class="mk-card">
					<div class="mk-icon-box tertiary"><span class="material-symbols-outlined">fitness_center</span></div>
					<h3>ওজন নিয়ন্ত্রণ ও শক্তি বৃদ্ধি</h3>
					<p>লেবু পানির সাথে সকালে মধু পান করলে মেদ ঝরাতে সহায়তা করে ও কর্মশক্তি বাড়ায়।</p>
				</div>
				<div class="mk-card">
					<div class="mk-icon-box primary"><span class="material-symbols-outlined">face</span></div>
					<h3>ত্বকের উজ্জ্বলতা ও তারুণ্য</h3>
					<p>অ্যান্টিঅক্সিডেন্ট ত্বক আর্দ্র রাখে এবং ত্বকের প্রাকৃতিক উজ্জ্বলতা ফিরিয়ে আনে।</p>
				</div>
			</div>
		</div>
	</section>

	<!-- 5. Testimonials -->
	<section id="reviews" class="mk-section mk-section-low">
		<div class="mk-container">
			<div class="mk-section-head">
				<span class="mk-eyebrow">ভেরিফাইড ক্রেতাদের মতামত</span>
				<h2>হাজারো সন্তুষ্ট গ্রাহকের ভালোবাসা</h2>
			</div>
			<div class="mk-grid-3">
				<article class="mk-card">
					<div style="color:#d97706;margin-bottom:10px;">★★★★★</div>
					<p style="font-size:15px;color:var(--mk-on-surface);margin-bottom:16px;">"মধুর ঘ্রাণেই বোঝা যায় এটা একদম খাঁটি বুনো মধু। আমার বাচ্চার কাশির জন্য প্রতিদিন খাওয়াচ্ছি, অনেক উপকার পেয়েছি।"</p>
					<strong>তানভীর আহমেদ</strong>
					<div style="font-size:12px;color:var(--mk-on-surface-variant);">উত্তরা, ঢাকা • প্রিমিয়াম ১ কেজি প্যাক</div>
				</article>
				<article class="mk-card">
					<div style="color:#d97706;margin-bottom:10px;">★★★★★</div>
					<p style="font-size:15px;color:var(--mk-on-surface);margin-bottom:16px;">"ঘরে পানি ও আগুন টেস্ট করে দেখেছি, কোনো চিনির অস্তিত্ব নেই। ক্যাশ অন ডেলিভারিতে চেক করে টাকা দিতে পেরে খুব ভালো লেগেছে।"</p>
					<strong>সুমি আক্তার</strong>
					<div style="font-size:12px;color:var(--mk-on-surface-variant);">জিইসি মোড়, চট্টগ্রাম • পারিবারিক ২ কেজি প্যাক</div>
				</article>
				<article class="mk-card">
					<div style="color:#d97706;margin-bottom:10px;">★★★★★</div>
					<p style="font-size:15px;color:var(--mk-on-surface);margin-bottom:16px;">"খলিশা ফুলের মধুর হালকা টক-মিষ্টি স্বাদটা অসাধারণ। একদম ন্যাচারাল সুবাস। সবাইকে নেওয়ার সুপারিশ রইল।"</p>
					<strong>রাশেদুল হক</strong>
					<div style="font-size:12px;color:var(--mk-on-surface-variant);">উপশহর, সিলেট • ৫০০ গ্রাম খলিশা মধু</div>
				</article>
			</div>
		</div>
	</section>

	<!-- 6. Order Form Section (Live WordPress REST API -> MySQL ERP) -->
	<section id="order-form" class="mk-section mk-section-white">
		<div class="mk-container-narrow">
			<div class="mk-section-head" style="margin-bottom:32px;">
				<span class="mk-eyebrow" style="background:var(--mk-primary);color:#fff;">সহজ অর্ডার ফর্ম</span>
				<h2>মাত্র ৩০ সেকেন্ডে অর্ডার করুন</h2>
				<p>অগ্রিম ১ টাকাও দিতে হবে না। পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধ করুন।</p>
			</div>

			<div class="mk-order-shell">
				<form id="mk-order-form" novalidate>
					<!-- Step 1 -->
					<div style="margin-bottom:24px;">
						<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
							<div class="mk-step-title" style="margin:0;">
								<span class="mk-step-num">১</span>
								<span>প্যাকেজ নির্বাচন করুন:</span>
							</div>
							<div class="mk-qty-bar">
								<span style="font-size:13px;font-weight:600;color:var(--mk-on-surface-variant);">পরিমাণ (জার):</span>
								<button type="button" id="mk-qty-minus" class="mk-qty-btn">-</button>
								<span id="mk-qty-val" class="mk-tabular" style="min-width:24px;text-align:center;font-weight:700;color:var(--mk-primary);">১</span>
								<button type="button" id="mk-qty-plus" class="mk-qty-btn">+</button>
							</div>
						</div>

						<div class="mk-pkg-radio-grid">
							<?php foreach ( $packages as $pid => $pkg ) : ?>
								<label class="mk-pkg-radio <?php echo 'pack1kg' === $pid ? 'is-selected' : ''; ?>" data-mk-pkg-card="<?php echo esc_attr( $pid ); ?>">
									<input type="radio" name="packageId" value="<?php echo esc_attr( $pid ); ?>" <?php checked( 'pack1kg', $pid ); ?>>
									<div style="font-size:14px;font-weight:700;margin-bottom:4px;"><?php echo esc_html( $pkg['shortLabel'] ); ?></div>
									<div style="font-size:14px;color:var(--mk-on-surface-variant);">মূল্য: <strong class="mk-tabular" style="color:var(--mk-primary);">৳ <?php echo esc_html( number_format( $pkg['price'] ) ); ?></strong></div>
									<div style="font-size:12px;font-weight:700;margin-top:4px;color:<?php echo ! empty( $pkg['freeDelivery'] ) ? 'var(--mk-secondary)' : 'var(--mk-outline)'; ?>;"><?php echo esc_html( $pkg['shortNote'] ); ?></div>
								</label>
							<?php endforeach; ?>
						</div>
					</div>

					<!-- Step 2 -->
					<div style="margin-bottom:24px;">
						<div class="mk-step-title">
							<span class="mk-step-num">২</span>
							<span>আপনার যোগাযোগের তথ্য দিন:</span>
						</div>

						<div class="mk-grid-2">
							<div class="mk-field">
								<label for="mk-cust-name">আপনার পুরো নাম *</label>
								<input id="mk-cust-name" type="text" class="mk-input" placeholder="উদা: মোহাম্মদ আব্দুল্লাহ" required>
								<div id="mk-err-name" class="mk-error-text"></div>
							</div>
							<div class="mk-field">
								<label for="mk-cust-phone">মোবাইল নাম্বার * (১১ ডিজিট)</label>
								<input id="mk-cust-phone" type="tel" class="mk-input mk-tabular" placeholder="উদা: 017XXXXXXXX" required>
								<div id="mk-err-phone" class="mk-error-text"></div>
							</div>
						</div>

						<div class="mk-field">
							<label for="mk-cust-address">পূর্ণ ঠিকানা * (জেলা, থানা ও এলাকার নাম সহ)</label>
							<textarea id="mk-cust-address" rows="2" class="mk-textarea" placeholder="উদা: বাড়ি নং ১২, রোড নং ৫, ব্লক ডি, মিরপুর-২, ঢাকা" required></textarea>
							<div id="mk-err-address" class="mk-error-text"></div>
						</div>

						<div class="mk-grid-2">
							<label style="display:flex;align-items:center;gap:8px;background:#fff;padding:12px 14px;border-radius:12px;cursor:pointer;">
								<input type="radio" name="deliveryLocation" value="inside" checked>
								<span id="mk-loc-inside-lbl" style="font-size:14px;font-weight:600;">ঢাকার ভিতরে (ফ্রি)</span>
							</label>
							<label style="display:flex;align-items:center;gap:8px;background:#fff;padding:12px 14px;border-radius:12px;cursor:pointer;">
								<input type="radio" name="deliveryLocation" value="outside">
								<span id="mk-loc-outside-lbl" style="font-size:14px;font-weight:600;">ঢাকার বাইরে (ফ্রি)</span>
							</label>
						</div>
					</div>

					<!-- Step 3: Payment Method (COD + bKash + Nagad + Rocket) -->
					<div style="margin-bottom:20px;">
						<div class="mk-step-title">
							<span class="mk-step-num">৩</span>
							<span>পেমেন্ট পদ্ধতি নির্বাচন করুন:</span>
						</div>
						<div style="display:grid;gap:10px;">
							<label class="mk-pay-option is-cod is-selected" data-pay="cod">
								<input type="radio" name="paymentMethod" value="cod" checked>
								<div>
									<strong style="display:block;font-size:14px;color:var(--mk-secondary);">ক্যাশ অন ডেলিভারি (Cash on Delivery)</strong>
									<span style="font-size:12px;color:var(--mk-on-surface-variant);">পণ্য ডেলিভারিম্যান থেকে বুঝে নিয়ে সম্পূর্ণ মূল্য পরিশোধ করবেন।</span>
								</div>
							</label>

							<div class="mk-pay-grid">
								<label class="mk-pay-option" data-pay="bkash" id="mk-pay-card-bkash">
									<input type="radio" name="paymentMethod" value="bkash">
									<span class="mk-pay-badge" style="background:#E2136E;">bK</span>
									<div>
										<strong style="display:block;font-size:13px;color:#E2136E;">বিকাশ (bKash)</strong>
										<span style="font-size:11px;color:var(--mk-on-surface-variant);" id="mk-badge-type-bkash">সেন্ড মানি / পেমেন্ট</span>
									</div>
								</label>

								<label class="mk-pay-option" data-pay="nagad" id="mk-pay-card-nagad">
									<input type="radio" name="paymentMethod" value="nagad">
									<span class="mk-pay-badge" style="background:#F7941D;">ন</span>
									<div>
										<strong style="display:block;font-size:13px;color:#D97706;">নগদ (Nagad)</strong>
										<span style="font-size:11px;color:var(--mk-on-surface-variant);" id="mk-badge-type-nagad">সেন্ড মানি / পেমেন্ট</span>
									</div>
								</label>

								<label class="mk-pay-option" data-pay="rocket" id="mk-pay-card-rocket">
									<input type="radio" name="paymentMethod" value="rocket">
									<span class="mk-pay-badge" style="background:#8C3494;">R</span>
									<div>
										<strong style="display:block;font-size:13px;color:#8C3494;">রকেট (Rocket)</strong>
										<span style="font-size:11px;color:var(--mk-on-surface-variant);" id="mk-badge-type-rocket">সেন্ড মানি / পেমেন্ট</span>
									</div>
								</label>
							</div>

							<!-- Interactive Mobile Banking Payment Panel -->
							<div id="mk-mfs-box" class="mk-mfs-box" data-provider="bkash">
								<div class="mk-mfs-header">
									<div>
										<strong id="mk-mfs-title" style="font-size:16px;color:#E2136E;">বিকাশ (bKash) পেমেন্ট নির্দেশনা</strong>
										<div id="mk-mfs-acct-type" style="font-size:12px;font-weight:700;color:var(--mk-on-surface-variant);margin-top:2px;">অ্যাকাউন্ট ধরন: Personal (Send Money)</div>
									</div>
									<div style="text-align:right;">
										<span style="font-size:11px;color:var(--mk-on-surface-variant);display:block;">প্রদেয় মোট পরিমাণ</span>
										<strong id="mk-mfs-payable" class="mk-tabular" style="font-size:19px;color:var(--mk-primary);">৳ ১,১৫০</strong>
									</div>
								</div>

								<div class="mk-mfs-number-bar">
									<div>
										<span id="mk-mfs-num-label" style="font-size:12px;color:var(--mk-on-surface-variant);display:block;">বিকাশ নাম্বার:</span>
										<span id="mk-mfs-number" class="mk-mfs-number">01700-000000</span>
									</div>
									<button type="button" id="mk-copy-mfs-btn" class="mk-copy-btn">
										<span class="material-symbols-outlined" style="font-size:15px;">content_copy</span>
										<span id="mk-copy-mfs-txt">নাম্বার কপি করুন</span>
									</button>
								</div>

								<ol class="mk-mfs-steps">
									<li id="mk-mfs-step1">বিকাশ অ্যাপ অথবা *247# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।</li>
									<li>টাকা পাঠানোর পর আপনার ফোনে আসা SMS থেকে <strong>Transaction ID (TrxID)</strong> সংগ্রহ করুন।</li>
									<li>নিচে আপনার <strong>প্রেরক নাম্বার</strong> ও <strong>Transaction ID</strong> লিখে অর্ডার কনফার্ম করুন।</li>
								</ol>

								<div class="mk-grid-2">
									<div class="mk-field" style="margin-bottom:10px;">
										<label for="mk-mfs-sender">যে নাম্বার থেকে টাকা পাঠিয়েছেন *</label>
										<input id="mk-mfs-sender" type="tel" class="mk-input mk-tabular" placeholder="উদা: 017XXXXXXXX">
										<div id="mk-err-mfs-sender" class="mk-error-text"></div>
									</div>
									<div class="mk-field" style="margin-bottom:10px;">
										<label for="mk-mfs-trx">Transaction ID (TrxID) *</label>
										<input id="mk-mfs-trx" type="text" class="mk-input" style="text-transform:uppercase;font-family:monospace;" placeholder="উদা: BKS9A2K7X1">
										<div id="mk-err-mfs-trx" class="mk-error-text"></div>
									</div>
								</div>

								<div class="mk-field" style="margin-bottom:0;">
									<label for="mk-mfs-amount">পরিশোধিত টাকার পরিমাণ (৳)</label>
									<input id="mk-mfs-amount" type="number" min="1" class="mk-input mk-tabular" placeholder="1150">
									<span style="font-size:11px;color:var(--mk-on-surface-variant);">সম্পূর্ণ মূল্য বা অগ্রিম আংশিক টাকা পাঠালে সঠিক পরিমাণ লিখুন। অ্যাডমিন যাচাই করে পেমেন্ট কনফার্ম করবেন।</span>
								</div>
							</div>
						</div>
					</div>

					<!-- Summary -->
					<div class="mk-summary-box">
						<div class="mk-summary-row"><span>নির্বাচিত মধু:</span><strong id="mk-sum-pkg" style="color:var(--mk-on-surface);">প্রিমিয়াম সুন্দরবন প্রাকৃতিক মধু - ১ কেজি</strong></div>
						<div class="mk-summary-row"><span>পণ্যের মূল্য:</span><strong id="mk-sum-sub" class="mk-tabular" style="color:var(--mk-on-surface);">৳ ১,১৫০</strong></div>
						<div class="mk-summary-row"><span>ডেলিভারি চার্জ:</span><strong id="mk-sum-del" class="mk-tabular" style="color:var(--mk-secondary);">ফ্রি ডেলিভারি (৳ ০)</strong></div>
						<div class="mk-summary-total">
							<span>সর্বমোট প্রদেয় মূল্য:</span>
							<span id="mk-sum-total" class="mk-tabular" style="color:var(--mk-primary);font-size:26px;">৳ ১,১৫০</span>
						</div>
					</div>

					<div id="mk-submit-error" style="display:none;background:var(--mk-error-container);color:var(--mk-on-error-container);padding:12px 14px;border-radius:12px;font-size:13px;font-weight:600;margin-bottom:14px;"></div>

					<button type="submit" id="mk-submit-btn" class="mk-btn mk-btn-primary mk-btn-lg" style="width:100%;">
						<span class="material-symbols-outlined">check_circle</span>
						<span>অর্ডার কনফার্ম করুন</span>
					</button>
				</form>

				<!-- Success State -->
				<div id="mk-order-success" style="display:none;text-align:center;padding:18px 8px;">
					<div style="width:64px;height:64px;border-radius:50%;background:rgba(0,109,48,0.14);color:var(--mk-secondary);display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
						<span class="material-symbols-outlined mk-icon-filled" style="font-size:38px;">task_alt</span>
					</div>
					<p id="mk-suc-id" style="font-size:13px;font-weight:700;color:var(--mk-secondary);margin:0 0 6px;"></p>
					<h3 id="mk-suc-title" style="font-size:24px;color:var(--mk-secondary);margin:0 0 10px;"></h3>
					<p style="font-size:15px;color:var(--mk-on-surface-variant);margin:0 0 20px;">আমাদের প্রতিনিধি কিছুক্ষণের মধ্যে আপনার মোবাইল নাম্বারে কল করে অর্ডারটি নিশ্চিত করবেন।</p>
					<div id="mk-suc-details" class="mk-summary-box" style="text-align:left;max-width:480px;margin:0 auto 20px;"></div>
					<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
						<a id="mk-suc-wa" href="#" target="_blank" rel="noopener noreferrer" class="mk-btn mk-btn-secondary">WhatsApp-এ রসিদ পাঠান</a>
						<button type="button" id="mk-new-order-btn" class="mk-btn mk-btn-outline">আরেকটি অর্ডার করুন</button>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- 7. FAQ Section -->
	<section class="mk-section mk-section-low">
		<div class="mk-container-narrow">
			<div class="mk-section-head">
				<span class="mk-eyebrow">সাধারণ জিজ্ঞাসা</span>
				<h2>অর্ডার করার আগে যা জানতে পারেন</h2>
			</div>
			<div class="mk-faq-item is-open">
				<button type="button" class="mk-faq-q"><span>মধু জমে গেলে কি সেটা ভেজাল বা চিনি মেশানো?</span><span>+</span></button>
				<div class="mk-faq-a">না, এটি সম্পূর্ণ ভ্রান্ত ধারণা। খাঁটি কাঁচা মধুর প্রাকৃতিক বৈশিষ্ট্য হলো তাপমাত্রা কমে গেলে গ্লুকোজ স্ফটিকীকরণ (Crystallization) হতে পারে, যা খাঁটি মধুরই বৈজ্ঞানিক প্রমাণ।</div>
			</div>
			<div class="mk-faq-item">
				<button type="button" class="mk-faq-q"><span>ডেলিভারি পাওয়ার পর পণ্য দেখে কি মূল্য দেওয়া যাবে?</span><span>+</span></button>
				<div class="mk-faq-a">অবশ্যই! ডেলিভারি ম্যান আপনার ঠিকানায় পৌঁছালে পার্সেল খুলে জারের সিল ও প্যাকেজিং দেখে নিশ্চিত হয়ে মূল্য পরিশোধ করতে পারবেন।</div>
			</div>
			<div class="mk-faq-item">
				<button type="button" class="mk-faq-q"><span>পণ্য পৌঁছাতে কতদিন সময় লাগে?</span><span>+</span></button>
				<div class="mk-faq-a">ঢাকার ভিতরে ২৪ থেকে ৪৮ ঘণ্টার মধ্যে এবং ঢাকার বাইরে সর্বোচ্চ ২ থেকে ৩ কার্যদিবসের মধ্যে পৌঁছে দেওয়া হয়।</div>
			</div>
		</div>
	</section>
</main>

<?php
get_footer();
