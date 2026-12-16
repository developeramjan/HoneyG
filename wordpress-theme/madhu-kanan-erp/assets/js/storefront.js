(function () {
  'use strict';

  var cfg = window.mkStorefrontConfig || {};
  var packages = cfg.packages || {};
  var state = {
    packageId: 'pack1kg',
    quantity: 1,
    deliveryLocation: 'inside',
    paymentMethod: 'cod',
    mfsAmountTouched: false,
  };

  var MFS_META = {
    bkash: {
      label: 'বিকাশ (bKash)',
      color: '#E2136E',
      defaultNumber: '01700-000000',
      defaultInstruction: 'বিকাশ অ্যাপ অথবা *247# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।',
    },
    nagad: {
      label: 'নগদ (Nagad)',
      color: '#F7941D',
      defaultNumber: '01800-000000',
      defaultInstruction: 'নগদ অ্যাপ অথবা *167# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।',
    },
    rocket: {
      label: 'রকেট (Rocket)',
      color: '#8C3494',
      defaultNumber: '01700-000000-5',
      defaultInstruction: 'রকেট অ্যাপ অথবা *322# ডায়াল করে Send Money অপশন সিলেক্ট করে উপরের নাম্বারে টাকা পাঠান।',
    },
  };

  var LAST_ORDER_KEY = 'mk_wp_last_order';

  function toBn(val) {
    var d = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(val).replace(/\d/g, function (c) {
      return d[Number(c)] || c;
    });
  }

  function formatBnBDT(amount) {
    return '৳ ' + toBn(Number(amount || 0).toLocaleString('en-US'));
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function getTotals() {
    var pkg = packages[state.packageId] || packages.pack1kg || {
      id: 'pack1kg',
      summaryName: 'প্রিমিয়াম সুন্দরবন প্রাকৃতিক মধু - ১ কেজি',
      price: 1150,
      weightGrams: 1000,
      freeDelivery: true,
    };
    var subtotal = Number(pkg.price) * state.quantity;
    var totalGrams = Number(pkg.weightGrams || 1000) * state.quantity;
    var isFree = Boolean(pkg.freeDelivery) || totalGrams >= 1000;
    var inside = Number(cfg.deliveryInside || 60);
    var outside = Number(cfg.deliveryOutside || 120);
    var deliveryFee = isFree ? 0 : state.deliveryLocation === 'outside' ? outside : inside;
    return {
      pkg: pkg,
      subtotal: subtotal,
      isFree: isFree,
      deliveryFee: deliveryFee,
      total: subtotal + deliveryFee,
      inside: inside,
      outside: outside,
    };
  }

  function renderOrderSummary() {
    var t = getTotals();
    var qtyEl = document.getElementById('mk-qty-val');
    if (qtyEl) qtyEl.textContent = toBn(state.quantity);

    var pkgEl = document.getElementById('mk-sum-pkg');
    if (pkgEl) {
      pkgEl.textContent =
        t.pkg.summaryName + (state.quantity > 1 ? ' × ' + toBn(state.quantity) + ' টি' : '');
    }
    var subEl = document.getElementById('mk-sum-sub');
    if (subEl) subEl.textContent = formatBnBDT(t.subtotal);

    var delEl = document.getElementById('mk-sum-del');
    if (delEl) {
      delEl.textContent = t.deliveryFee === 0 ? 'ফ্রি ডেলিভারি (৳ ০)' : formatBnBDT(t.deliveryFee);
      delEl.style.color = t.deliveryFee === 0 ? 'var(--mk-secondary)' : 'var(--mk-on-surface)';
    }
    var totEl = document.getElementById('mk-sum-total');
    if (totEl) totEl.textContent = formatBnBDT(t.total);

    var inLbl = document.getElementById('mk-loc-inside-lbl');
    var outLbl = document.getElementById('mk-loc-outside-lbl');
    if (inLbl) inLbl.textContent = 'ঢাকার ভিতরে (' + (t.isFree ? 'ফ্রি' : toBn(t.inside) + ' ৳') + ')';
    if (outLbl) outLbl.textContent = 'ঢাকার বাইরে (' + (t.isFree ? 'ফ্রি' : toBn(t.outside) + ' ৳') + ')';

    document.querySelectorAll('[data-mk-pkg-card]').forEach(function (card) {
      var id = card.getAttribute('data-mk-pkg-card');
      card.classList.toggle('is-selected', id === state.packageId);
      var radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = id === state.packageId;
    });

    renderPaymentPanel(t.total);
  }

  function getMfsAccount(prov) {
    var accounts = cfg.mfsAccounts || {};
    var meta = MFS_META[prov] || MFS_META.bkash;
    var acc = accounts[prov] || {};
    return {
      enabled: acc.enabled !== false,
      number: acc.number || meta.defaultNumber,
      accountType: acc.accountType || 'Personal',
      instruction: acc.instruction || meta.defaultInstruction,
      label: meta.label,
      color: meta.color,
    };
  }

  function renderPaymentPanel(totalAmount) {
    var total = typeof totalAmount === 'number' ? totalAmount : getTotals().total;
    document.querySelectorAll('.mk-pay-option').forEach(function (card) {
      card.classList.toggle('is-selected', card.getAttribute('data-pay') === state.paymentMethod);
    });

    // Respect enabled flags from ERP settings
    ['bkash', 'nagad', 'rocket'].forEach(function (prov) {
      var acc = getMfsAccount(prov);
      var card = document.getElementById('mk-pay-card-' + prov);
      if (card) card.style.display = acc.enabled ? 'flex' : 'none';
      var typeSub = document.getElementById('mk-badge-type-' + prov);
      if (typeSub) {
        typeSub.textContent = acc.accountType === 'Merchant' ? 'Merchant Payment' : acc.accountType + ' • Send Money';
      }
    });

    var box = document.getElementById('mk-mfs-box');
    if (!box) return;

    if (state.paymentMethod === 'cod') {
      box.classList.remove('is-visible');
      return;
    }

    var info = getMfsAccount(state.paymentMethod);
    box.setAttribute('data-provider', state.paymentMethod);
    box.classList.add('is-visible');

    var titleEl = document.getElementById('mk-mfs-title');
    if (titleEl) {
      titleEl.textContent = info.label + ' পেমেন্ট নির্দেশনা';
      titleEl.style.color = info.color;
    }
    var typeEl = document.getElementById('mk-mfs-acct-type');
    if (typeEl) {
      var actionLabel = info.accountType === 'Merchant' ? 'Payment' : info.accountType === 'Agent' ? 'Cash Out' : 'Send Money';
      typeEl.textContent = 'অ্যাকাউন্ট ধরন: ' + info.accountType + ' (' + actionLabel + ')';
    }
    var numLbl = document.getElementById('mk-mfs-num-label');
    if (numLbl) numLbl.textContent = info.label + ' নাম্বার:';
    var numEl = document.getElementById('mk-mfs-number');
    if (numEl) {
      numEl.textContent = info.number;
      numEl.style.color = info.color;
    }
    var payEl = document.getElementById('mk-mfs-payable');
    if (payEl) payEl.textContent = formatBnBDT(total);
    var step1 = document.getElementById('mk-mfs-step1');
    if (step1) step1.textContent = info.instruction;

    var amtInput = document.getElementById('mk-mfs-amount');
    if (amtInput && !state.mfsAmountTouched) {
      amtInput.value = String(total);
    }
  }

  function initStorefront() {
    // Mobile menu toggle
    var menuToggle = document.getElementById('mk-menu-toggle');
    var drawer = document.getElementById('mk-mobile-drawer');
    if (menuToggle && drawer) {
      menuToggle.addEventListener('click', function () {
        drawer.classList.toggle('is-open');
      });
      drawer.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          drawer.classList.remove('is-open');
        });
      });
    }

    // Package picker buttons
    document.querySelectorAll('[data-mk-pick-pkg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.packageId = btn.getAttribute('data-mk-pick-pkg') || 'pack1kg';
        renderOrderSummary();
        var formSec = document.getElementById('order-form');
        if (formSec) formSec.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Package radio cards
    document.querySelectorAll('input[name="packageId"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.packageId = r.value;
        renderOrderSummary();
      });
    });

    // Delivery location
    document.querySelectorAll('input[name="deliveryLocation"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.deliveryLocation = r.value;
        renderOrderSummary();
      });
    });

    // Payment method
    document.querySelectorAll('input[name="paymentMethod"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.paymentMethod = r.value;
        renderPaymentPanel();
      });
    });

    var mfsAmtInput = document.getElementById('mk-mfs-amount');
    if (mfsAmtInput) {
      mfsAmtInput.addEventListener('input', function () {
        state.mfsAmountTouched = true;
      });
    }

    var copyMfsBtn = document.getElementById('mk-copy-mfs-btn');
    if (copyMfsBtn) {
      copyMfsBtn.addEventListener('click', function () {
        var numEl = document.getElementById('mk-mfs-number');
        var txtEl = document.getElementById('mk-copy-mfs-txt');
        var raw = (numEl ? numEl.textContent : '').replace(/[\s\-]+/g, '');
        if (!raw) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(raw).then(function () {
            if (txtEl) {
              txtEl.textContent = 'কপি হয়েছে ✓';
              setTimeout(function () { txtEl.textContent = 'নাম্বার কপি করুন'; }, 2000);
            }
          });
        }
      });
    }

    // Quantity stepper
    var minusBtn = document.getElementById('mk-qty-minus');
    var plusBtn = document.getElementById('mk-qty-plus');
    if (minusBtn) {
      minusBtn.addEventListener('click', function () {
        state.quantity = Math.max(1, state.quantity - 1);
        renderOrderSummary();
      });
    }
    if (plusBtn) {
      plusBtn.addEventListener('click', function () {
        state.quantity = Math.min(10, state.quantity + 1);
        renderOrderSummary();
      });
    }

    // FAQ accordion
    document.querySelectorAll('.mk-faq-q').forEach(function (qBtn) {
      qBtn.addEventListener('click', function () {
        var item = qBtn.closest('.mk-faq-item');
        if (item) item.classList.toggle('is-open');
      });
    });

    // Lab report modal
    var labBtn = document.getElementById('mk-open-lab-btn');
    var labModal = document.getElementById('mk-lab-modal');
    if (labBtn && labModal) {
      labBtn.addEventListener('click', function () {
        labModal.classList.add('is-open');
      });
    }

    // Policy modals
    var policies = {
      privacy: {
        title: 'গোপনীয়তা নীতি (Privacy Policy)',
        body: '<p>অর্ডার প্রক্রিয়াকরণ ও ডেলিভারি সম্পন্ন করার জন্য কেবল আপনার নাম, মোবাইল নাম্বার এবং ডেলিভারি ঠিকানা সংগ্রহ করা হয়। এই তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করা হয় না।</p>',
      },
      terms: {
        title: 'শর্তাবলী ও নিয়মাবলী',
        body: '<p>ক্যাশ অন ডেলিভারিতে পার্সেল পাওয়ার পর ডেলিভারি ম্যানের সামনে জারের সিল ও প্যাকেজিং দেখে মূল্য পরিশোধ করতে পারবেন। ঢাকার ভিতরে ২৪-৪৮ ঘণ্টা ও ঢাকার বাইরে ২-৩ কার্যদিবসে ডেলিভারি করা হয়।</p>',
      },
      refund: {
        title: 'রিটার্ন ও দ্বিগুণ মানিব্যাক গ্যারান্টি',
        body: '<p>পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে মধুর মান নিয়ে কোনো অসন্তুষ্টি থাকলে সম্পূর্ণ মূল্য ফেরত নিতে পারবেন। ভেজাল প্রমাণিত হলে দ্বিগুণ ক্ষতিপূরণ প্রদান করা হবে।</p>',
      },
    };

    var infoModal = document.getElementById('mk-info-modal');
    var infoTitle = document.getElementById('mk-info-modal-title');
    var infoBody = document.getElementById('mk-info-modal-body');

    document.querySelectorAll('[data-mk-policy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-mk-policy');
        var p = policies[key];
        if (p && infoModal && infoTitle && infoBody) {
          infoTitle.textContent = p.title;
          infoBody.innerHTML = p.body;
          infoModal.classList.add('is-open');
        }
      });
    });

    // Close modal buttons & backdrop
    document.querySelectorAll('[data-mk-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.mk-modal-backdrop.is-open').forEach(function (m) {
          m.classList.remove('is-open');
        });
      });
    });
    document.querySelectorAll('.mk-modal-backdrop').forEach(function (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) backdrop.classList.remove('is-open');
      });
    });

    // Recent order button
    var recentBtn = document.getElementById('mk-recent-order-btn');
    function updateRecentButton() {
      if (!recentBtn) return;
      try {
        var raw = localStorage.getItem(LAST_ORDER_KEY);
        if (raw) {
          recentBtn.style.display = 'inline-flex';
        }
      } catch (e) {}
    }
    updateRecentButton();

    if (recentBtn && infoModal && infoTitle && infoBody) {
      recentBtn.addEventListener('click', function () {
        try {
          var o = JSON.parse(localStorage.getItem(LAST_ORDER_KEY) || 'null');
          if (!o) return;
          infoTitle.textContent = 'আপনার শেষ অর্ডার রসিদ (#' + o.invoiceNumber + ')';
          infoBody.innerHTML =
            '<p><strong>গ্রাহক:</strong> ' + escapeHtml(o.customerName) + '</p>' +
            '<p><strong>মোবাইল:</strong> ' + escapeHtml(o.customerPhone) + '</p>' +
            '<p><strong>পণ্য:</strong> ' + escapeHtml(o.packageName) + ' (' + toBn(o.quantity) + ' টি)</p>' +
            '<p><strong>ঠিকানা:</strong> ' + escapeHtml(o.customerAddress) + '</p>' +
            '<p><strong>মোট বিল:</strong> ' + formatBnBDT(o.totalAmount) + '</p>';
          infoModal.classList.add('is-open');
        } catch (e) {}
      });
    }

    // Order form submission -> WordPress REST API
    var form = document.getElementById('mk-order-form');
    var successBox = document.getElementById('mk-order-success');
    var submitBtn = document.getElementById('mk-submit-btn');
    var submitErr = document.getElementById('mk-submit-error');
    var newOrderBtn = document.getElementById('mk-new-order-btn');

    if (newOrderBtn && form && successBox) {
      newOrderBtn.addEventListener('click', function () {
        successBox.style.display = 'none';
        form.style.display = 'block';
        state.quantity = 1;
        renderOrderSummary();
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nameInput = document.getElementById('mk-cust-name');
        var phoneInput = document.getElementById('mk-cust-phone');
        var addrInput = document.getElementById('mk-cust-address');
        var errName = document.getElementById('mk-err-name');
        var errPhone = document.getElementById('mk-err-phone');
        var errAddr = document.getElementById('mk-err-address');
        var mfsSenderInput = document.getElementById('mk-mfs-sender');
        var mfsTrxInput = document.getElementById('mk-mfs-trx');
        var mfsAmtField = document.getElementById('mk-mfs-amount');
        var errMfsSender = document.getElementById('mk-err-mfs-sender');
        var errMfsTrx = document.getElementById('mk-err-mfs-trx');

        var name = (nameInput.value || '').trim();
        var phone = (phoneInput.value || '').replace(/[\s\-]+/g, '');
        var address = (addrInput.value || '').trim();
        var isMfs = state.paymentMethod === 'bkash' || state.paymentMethod === 'nagad' || state.paymentMethod === 'rocket';
        var senderPhone = mfsSenderInput ? (mfsSenderInput.value || '').replace(/[\s\-]+/g, '') : '';
        var trxId = mfsTrxInput ? (mfsTrxInput.value || '').trim().toUpperCase() : '';
        var totals = getTotals();
        var submittedAmount = mfsAmtField ? Number(mfsAmtField.value || totals.total) : totals.total;

        errName.textContent = '';
        errPhone.textContent = '';
        errAddr.textContent = '';
        if (errMfsSender) errMfsSender.textContent = '';
        if (errMfsTrx) errMfsTrx.textContent = '';
        submitErr.style.display = 'none';

        var valid = true;
        if (name.length < 2) {
          errName.textContent = 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।';
          valid = false;
        }
        if (!/^01[3-9]\d{8}$/.test(phone)) {
          errPhone.textContent = 'সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নাম্বার দিন (017XXXXXXXX)।';
          valid = false;
        }
        if (address.length < 8) {
          errAddr.textContent = 'অনুগ্রহ করে বাসা/রোড, থানা ও জেলা সহ পূর্ণ ঠিকানা লিখুন।';
          valid = false;
        }
        if (isMfs) {
          if (!/^01[3-9]\d{8,9}$/.test(senderPhone)) {
            if (errMfsSender) errMfsSender.textContent = 'যে নাম্বার থেকে টাকা পাঠিয়েছেন সেটি সঠিকভাবে লিখুন।';
            valid = false;
          }
          if (trxId.length < 6) {
            if (errMfsTrx) errMfsTrx.textContent = 'সঠিক Transaction ID (কমপক্ষে ৬ অক্ষর) লিখুন।';
            valid = false;
          }
        }
        if (!valid) return;

        submitBtn.disabled = true;
        submitBtn.textContent = 'অর্ডার প্রসেস হচ্ছে...';

        fetch(cfg.restUrl + '/storefront-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            packageId: state.packageId,
            quantity: state.quantity,
            deliveryLocation: state.deliveryLocation,
            paymentMethod: state.paymentMethod,
            paymentSenderPhone: isMfs ? senderPhone : '',
            paymentTrxId: isMfs ? trxId : '',
            paymentSubmittedAmount: isMfs ? submittedAmount : 0,
            customerName: name,
            customerPhone: phone,
            customerAddress: address,
          }),
        })
          .then(function (res) {
            return res.json().then(function (data) {
              if (!res.ok) throw new Error(data.message || 'Order failed');
              return data;
            });
          })
          .then(function (res) {
            var payLabel = state.paymentMethod === 'cod'
              ? 'ক্যাশ অন ডেলিভারি'
              : (MFS_META[state.paymentMethod] ? MFS_META[state.paymentMethod].label : state.paymentMethod);

            var orderObj = {
              invoiceNumber: res.invoiceNumber,
              customerName: name,
              customerPhone: phone,
              customerAddress: address,
              packageName: totals.pkg.summaryName,
              quantity: state.quantity,
              totalAmount: res.totalAmount,
              paymentMethod: state.paymentMethod,
              paymentTrxId: trxId,
            };
            try {
              localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(orderObj));
            } catch (err) {}
            updateRecentButton();

            document.getElementById('mk-suc-id').textContent = 'অর্ডার আইডি: #' + res.invoiceNumber;
            document.getElementById('mk-suc-title').textContent =
              'ধন্যবাদ, ' + name + '! আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।';
            document.getElementById('mk-suc-details').innerHTML =
              '<div class="mk-summary-row"><span>প্যাকেজ:</span><strong>' + escapeHtml(totals.pkg.summaryName) + ' (' + toBn(state.quantity) + ' টি)</strong></div>' +
              '<div class="mk-summary-row"><span>মোবাইল:</span><strong class="mk-tabular">' + escapeHtml(phone) + '</strong></div>' +
              '<div class="mk-summary-row"><span>ঠিকানা:</span><strong>' + escapeHtml(address) + '</strong></div>' +
              '<div class="mk-summary-row"><span>পেমেন্ট পদ্ধতি:</span><strong>' + escapeHtml(payLabel) + '</strong></div>' +
              (isMfs
                ? '<div class="mk-summary-row"><span>Transaction ID:</span><strong class="mk-tabular" style="color:var(--mk-secondary);">' + escapeHtml(trxId) + ' (যাচাইয়ের অপেক্ষায়)</strong></div>'
                : '') +
              '<div class="mk-summary-total"><span>সর্বমোট বিল:</span><span style="color:var(--mk-primary);">' + formatBnBDT(res.totalAmount) + '</span></div>';

            var waText =
              'নতুন অর্ডার #' + res.invoiceNumber +
              '\nনাম: ' + name +
              '\nমোবাইল: ' + phone +
              '\nপণ্য: ' + totals.pkg.summaryName + ' (' + state.quantity + ' টি)' +
              '\nপেমেন্ট: ' + payLabel + (isMfs ? ' (Sender: ' + senderPhone + ', TrxID: ' + trxId + ', Paid: ৳' + submittedAmount + ')' : '') +
              '\nঠিকানা: ' + address +
              '\nমোট: ৳' + res.totalAmount;
            document.getElementById('mk-suc-wa').href =
              'https://wa.me/' + encodeURIComponent(cfg.whatsappNumber || '8801700000000') + '?text=' + encodeURIComponent(waText);

            form.style.display = 'none';
            successBox.style.display = 'block';
          })
          .catch(function (err) {
            submitErr.textContent = err.message || 'অর্ডার সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
            submitErr.style.display = 'block';
          })
          .finally(function () {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span class="material-symbols-outlined">check_circle</span><span>অর্ডার কনফার্ম করুন</span>';
          });
      });
    }

    renderOrderSummary();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStorefront);
  } else {
    initStorefront();
  }
})();
