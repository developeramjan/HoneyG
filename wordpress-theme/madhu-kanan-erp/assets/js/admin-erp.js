(function () {
  'use strict';

  var cfg = window.mkErpAdminConfig || {};
  var ORDER_STATUSES = [
    'New Order',
    'Order Confirmed',
    'Processing',
    'Ready for Courier',
    'Courier Dispatched',
    'In Transit',
    'Delivered',
    'Cancelled',
    'Returned',
  ];
  var COURIER_STATUSES = [
    'Pending Dispatch',
    'Dispatched',
    'In Transit',
    'Delivered',
    'Delivery Failed',
    'Returned',
  ];
  var PAYMENT_METHODS = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Card', 'Other'];
  var EXPENSE_CATEGORIES = [
    'Product Purchase Cost',
    'Courier Expense',
    'Packaging Expense',
    'Advertising Expense',
    'Office Expense',
    'Other Expenses',
  ];

  var state = {
    section: 'dashboard',
    data: { products: [], customers: [], orders: [], payments: [], expenses: [], settings: {} },
    loading: true,
    search: '',
    statusFilter: 'ALL',
    paymentFilter: 'ALL',
    courierFilter: 'ALL',
    dateFrom: '',
    dateTo: '',
    page: 1,
    reportType: 'daily_sales',
    expenseCatFilter: 'ALL',
    modal: null,
  };

  function esc(v) {
    var d = document.createElement('div');
    d.textContent = v == null ? '' : String(v);
    return d.innerHTML;
  }

  function bdt(n) {
    var num = Number(n || 0);
    return '৳ ' + num.toLocaleString('en-BD', { maximumFractionDigits: 2 });
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    var m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return iso;
    return m[3] + '/' + m[2] + '/' + m[1];
  }

  function statusClass(s) {
    if (s === 'Delivered' || s === 'Paid' || s === 'Active') return 'mk-b-green';
    if (s === 'Cancelled' || s === 'Returned' || s === 'Delivery Failed' || s === 'Unpaid' || s === 'Out of Stock') return 'mk-b-red';
    if (s === 'In Transit' || s === 'Courier Dispatched' || s === 'Dispatched' || s === 'Order Confirmed') return 'mk-b-blue';
    if (s === 'Partially Paid' || s === 'Processing' || s === 'Ready for Courier' || s === 'New Order') return 'mk-b-amber';
    return 'mk-b-gray';
  }

  function buildTrackingUrl(courierName, trackingId) {
    if (!trackingId) return '';
    var list = (state.data.settings && state.data.settings.couriers) || [];
    var match = list.find(function (c) {
      return c.name && courierName && c.name.toLowerCase() === courierName.toLowerCase();
    });
    if (!match || !match.trackingUrlTemplate) return '';
    var url = match.trackingUrlTemplate.replace('{trackingId}', encodeURIComponent(trackingId));
    return /^https?:\/\//i.test(url) ? url : '';
  }

  function exportCSV(filename, headers, rows) {
    var lines = [headers.join(',')].concat(
      rows.map(function (r) {
        return r
          .map(function (cell) {
            var s = String(cell == null ? '' : cell).replace(/"/g, '""');
            return '"' + s + '"';
          })
          .join(',');
      })
    );
    var blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function toast(msg, isError) {
    var existing = document.querySelector('.mk-toast');
    if (existing) existing.remove();
    var el = document.createElement('div');
    el.className = 'mk-toast' + (isError ? ' error' : '');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 3600);
  }

  function api(path, method, body) {
    return fetch(cfg.restUrl + path, {
      method: method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-WP-Nonce': cfg.nonce || '',
      },
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data.message || 'API error');
        return data;
      });
    });
  }

  function refreshData() {
    return api('/dashboard', 'GET')
      .then(function (d) {
        state.data = d;
        state.loading = false;
        render();
      })
      .catch(function (err) {
        state.loading = false;
        toast(err.message || 'Failed to load ERP data', true);
        render();
      });
  }

  function computeMetrics(orders, payments, expenses) {
    var today = todayISO();
    var activeOrders = orders.filter(function (o) {
      return o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned';
    });

    var productSales = activeOrders.reduce(function (s, o) {
      return s + Math.max(0, Number(o.subtotal || 0) - Number(o.discount || 0));
    }, 0);
    var deliveryIncome = activeOrders.reduce(function (s, o) {
      return s + Number(o.deliveryCharge || 0);
    }, 0);
    var totalSales = productSales + deliveryIncome;
    var productCost = activeOrders.reduce(function (s, o) {
      return s + Number(o.productCostTotal || 0);
    }, 0);
    var courierCost = orders.reduce(function (s, o) {
      return s + Number(o.courierCharge || 0);
    }, 0);
    var outstandingDue = activeOrders.reduce(function (s, o) {
      return s + Number(o.dueAmount || 0);
    }, 0);

    var collectedPayments = payments.reduce(function (s, p) {
      return s + (p.paymentType === 'Refund' ? -Number(p.amount || 0) : Number(p.amount || 0));
    }, 0);
    var totalExpenses = expenses.reduce(function (s, e) {
      return s + Number(e.amount || 0);
    }, 0);

    var grossProfit = totalSales - productCost;
    var netProfit = grossProfit - courierCost - totalExpenses;

    return {
      totalOrders: orders.length,
      todaysOrders: orders.filter(function (o) { return String(o.orderDate || '').slice(0, 10) === today; }).length,
      pendingOrders: orders.filter(function (o) {
        return o.orderStatus === 'New Order' || o.orderStatus === 'Processing' || o.orderStatus === 'Ready for Courier';
      }).length,
      confirmedOrders: orders.filter(function (o) { return o.orderStatus === 'Order Confirmed'; }).length,
      cancelledOrders: orders.filter(function (o) { return o.orderStatus === 'Cancelled'; }).length,
      deliveredOrders: orders.filter(function (o) { return o.orderStatus === 'Delivered'; }).length,
      returnedOrders: orders.filter(function (o) { return o.orderStatus === 'Returned'; }).length,
      totalDeliveryOrders: orders.filter(function (o) {
        return o.courierName || o.courierStatus !== 'Pending Dispatch';
      }).length,
      productSales: productSales,
      deliveryIncome: deliveryIncome,
      totalSales: totalSales,
      collectedPayments: Math.max(0, collectedPayments),
      totalDue: outstandingDue,
      productCost: productCost,
      courierCost: courierCost,
      totalExpenses: totalExpenses,
      grossProfit: grossProfit,
      netProfit: netProfit,
    };
  }

  function renderDashboard(m) {
    var kpis = [
      { label: 'Total Orders', val: m.totalOrders, go: 'orders', filter: 'ALL' },
      { label: "Today's Orders", val: m.todaysOrders, go: 'orders', filter: 'TODAY' },
      { label: 'Pending Orders', val: m.pendingOrders, go: 'orders', filter: 'New Order' },
      { label: 'Confirmed Orders', val: m.confirmedOrders, go: 'orders', filter: 'Order Confirmed' },
      { label: 'Cancelled Orders', val: m.cancelledOrders, go: 'orders', filter: 'Cancelled' },
      { label: 'Total Sales', val: bdt(m.totalSales), go: 'finance' },
      { label: 'Collected Payments', val: bdt(m.collectedPayments), go: 'payments' },
      { label: 'Total Due', val: bdt(m.totalDue), go: 'orders', filter: 'DUE' },
      { label: 'Total Delivery', val: m.totalDeliveryOrders, go: 'courier' },
      { label: 'Delivered Orders', val: m.deliveredOrders, go: 'orders', filter: 'Delivered' },
      { label: 'Returned Orders', val: m.returnedOrders, go: 'orders', filter: 'Returned' },
      { label: 'Total Expenses', val: bdt(m.totalExpenses), go: 'expenses' },
      { label: 'Net Profit', val: bdt(m.netProfit), go: 'finance' },
    ];

    var recent = state.data.orders.slice(0, 8);
    var html = '<div class="mk-kpi-grid">';
    kpis.forEach(function (k) {
      html +=
        '<div class="mk-kpi-card" data-kpi-go="' + k.go + '" data-kpi-filter="' + (k.filter || '') + '">' +
        '<div class="mk-kpi-label">' + esc(k.label) + '</div>' +
        '<div class="mk-kpi-val">' + esc(k.val) + '</div>' +
        '</div>';
    });
    html += '</div>';

    if (state.data.orders.length === 0) {
      html +=
        '<div class="mk-panel" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">' +
        '<div><h2 style="margin:0 0 4px;">No orders yet</h2><p style="margin:0;color:var(--muted);font-size:13px;">Orders placed on your Storefront appear here automatically, or you can load sample data.</p></div>' +
        '<div style="display:flex;gap:8px;"><button class="mk-e-btn primary" data-action="new-order">+ New Order</button><button class="mk-e-btn" data-action="seed-demo">Load Sample Data</button></div>' +
        '</div>';
    }

    html += '<div class="mk-panel"><div class="mk-panel-head"><h2>Recent Orders</h2><button class="mk-e-btn sm" data-nav="orders">View All Orders</button></div>';
    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Product</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th>Action</th></tr></thead><tbody>';
    if (recent.length === 0) {
      html += '<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:20px;">No orders found yet.</td></tr>';
    } else {
      recent.forEach(function (o) {
        html +=
          '<tr>' +
          '<td><strong>' + esc(o.invoiceNumber) + '</strong></td>' +
          '<td>' + esc(fmtDate(o.orderDate)) + '</td>' +
          '<td>' + esc(o.customerName) + '<br><small style="color:var(--muted);">' + esc(o.customerPhone) + '</small></td>' +
          '<td>' + esc(o.productSummary) + '</td>' +
          '<td><strong>' + bdt(o.totalAmount) + '</strong></td>' +
          '<td>' + bdt(o.paidAmount) + '</td>' +
          '<td>' + bdt(o.dueAmount) + '</td>' +
          '<td><span class="mk-badge ' + statusClass(o.orderStatus) + '">' + esc(o.orderStatus) + '</span></td>' +
          '<td><button class="mk-e-btn sm" data-order-view="' + o.id + '">View</button></td>' +
          '</tr>';
      });
    }
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderOrders() {
    var today = todayISO();
    var list = state.data.orders.filter(function (o) {
      if (state.statusFilter === 'TODAY' && String(o.orderDate || '').slice(0, 10) !== today) return false;
      else if (state.statusFilter === 'DUE' && Number(o.dueAmount || 0) <= 0) return false;
      else if (state.statusFilter !== 'ALL' && state.statusFilter !== 'TODAY' && state.statusFilter !== 'DUE' && o.orderStatus !== state.statusFilter) return false;
      if (state.paymentFilter !== 'ALL' && o.paymentStatus !== state.paymentFilter) return false;
      if (state.courierFilter !== 'ALL' && o.courierName !== state.courierFilter) return false;
      if (state.dateFrom && String(o.orderDate || '').slice(0, 10) < state.dateFrom) return false;
      if (state.dateTo && String(o.orderDate || '').slice(0, 10) > state.dateTo) return false;
      if (state.search) {
        var q = state.search.toLowerCase();
        var hay = (o.invoiceNumber + ' ' + o.customerName + ' ' + o.customerPhone + ' ' + o.productSummary + ' ' + o.trackingId).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var pageSize = 10;
    var totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (state.page > totalPages) state.page = totalPages;
    var slice = list.slice((state.page - 1) * pageSize, state.page * pageSize);

    var html = '<div class="mk-panel"><div class="mk-panel-head"><h2>All Orders (' + list.length + ')</h2><div style="display:flex;gap:8px;"><button class="mk-e-btn" data-action="export-orders">Export CSV</button><button class="mk-e-btn primary" data-action="new-order">+ New Order</button></div></div>';
    html += '<div class="mk-filters">';
    html += '<input id="mk-f-search" placeholder="Search ID, customer, phone, tracking..." value="' + esc(state.search) + '" style="min-width:220px;">';
    html += '<select id="mk-f-status"><option value="ALL">All Statuses</option>' + ORDER_STATUSES.map(function (s) {
      return '<option value="' + esc(s) + '"' + (state.statusFilter === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('') + '</select>';
    html += '<select id="mk-f-pay"><option value="ALL">All Payment Status</option>' + ['Unpaid', 'Partially Paid', 'Paid', 'Refunded'].map(function (s) {
      return '<option value="' + esc(s) + '"' + (state.paymentFilter === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('') + '</select>';
    html += '<input type="date" id="mk-f-from" value="' + esc(state.dateFrom) + '"><input type="date" id="mk-f-to" value="' + esc(state.dateTo) + '">';
    html += '<button class="mk-e-btn sm" data-action="reset-filters">Reset</button></div>';

    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Order ID</th><th>Date</th><th>Customer</th><th>Phone</th><th>Product</th><th>Amount</th><th>Paid</th><th>Due</th><th>Payment</th><th>Status</th><th>Courier</th><th>Tracking</th><th>Actions</th></tr></thead><tbody>';
    if (slice.length === 0) {
      html += '<tr><td colspan="13" style="text-align:center;padding:24px;color:var(--muted);">No matching orders.</td></tr>';
    } else {
      slice.forEach(function (o) {
        var tUrl = buildTrackingUrl(o.courierName, o.trackingId);
        html +=
          '<tr>' +
          '<td><strong>' + esc(o.invoiceNumber) + '</strong></td>' +
          '<td>' + esc(fmtDate(o.orderDate)) + '</td>' +
          '<td>' + esc(o.customerName) + '</td>' +
          '<td>' + esc(o.customerPhone) + '</td>' +
          '<td style="max-width:180px;">' + esc(o.productSummary) + '</td>' +
          '<td><strong>' + bdt(o.totalAmount) + '</strong></td>' +
          '<td style="color:var(--secondary);">' + bdt(o.paidAmount) + '</td>' +
          '<td style="color:' + (o.dueAmount > 0 ? 'var(--danger)' : 'var(--muted)') + ';">' + bdt(o.dueAmount) + '</td>' +
          '<td><span class="mk-badge ' + statusClass(o.paymentStatus) + '">' + esc(o.paymentStatus) + '</span>' +
          (o.paymentVerificationStatus === 'Pending Verification'
            ? '<div style="margin-top:4px;font-size:11px;color:#E2136E;font-weight:700;">' + esc(o.paymentMethod) + ' TrxID: ' + esc(o.paymentTrxId) + '</div>'
            : (o.paymentTrxId ? '<div style="margin-top:2px;font-size:11px;color:var(--muted);">' + esc(o.paymentMethod) + ': ' + esc(o.paymentTrxId) + '</div>' : '')) +
          '</td>' +
          '<td><span class="mk-badge ' + statusClass(o.orderStatus) + '">' + esc(o.orderStatus) + '</span></td>' +
          '<td>' + esc(o.courierName || '—') + '</td>' +
          '<td>' + (tUrl ? '<a href="' + esc(tUrl) + '" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:underline;">' + esc(o.trackingId) + '</a>' : esc(o.trackingId || '—')) + '</td>' +
          '<td><div class="mk-actions-cell">' +
          (o.paymentVerificationStatus === 'Pending Verification'
            ? '<button class="mk-e-btn sm secondary" data-mfs-approve="' + o.id + '">Verify ' + esc(o.paymentMethod) + '</button>'
            : '') +
          '<button class="mk-e-btn sm" data-order-view="' + o.id + '">View</button>' +
          '<button class="mk-e-btn sm" data-order-edit="' + o.id + '">Edit</button>' +
          '<button class="mk-e-btn sm" data-order-status="' + o.id + '">Status</button>' +
          '<button class="mk-e-btn sm" data-order-pay="' + o.id + '">Pay</button>' +
          '<button class="mk-e-btn sm" data-order-courier="' + o.id + '">Courier</button>' +
          '<button class="mk-e-btn sm" data-order-invoice="' + o.id + '">Invoice</button>' +
          '<button class="mk-e-btn sm danger" data-order-del="' + o.id + '">Del</button>' +
          '</div></td></tr>';
      });
    }
    html += '</tbody></table></div>';
    if (totalPages > 1) {
      html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:13px;"><span>Page ' + state.page + ' of ' + totalPages + '</span><div style="display:flex;gap:6px;"><button class="mk-e-btn sm" data-page="' + Math.max(1, state.page - 1) + '">Prev</button><button class="mk-e-btn sm" data-page="' + Math.min(totalPages, state.page + 1) + '">Next</button></div></div>';
    }
    html += '</div>';
    return html;
  }

  function renderPayments(m) {
    var pendingMfs = state.data.orders.filter(function (o) {
      return o.paymentVerificationStatus === 'Pending Verification';
    });

    var html = '<div class="mk-kpi-grid">' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Total Collected</div><div class="mk-kpi-val" style="color:var(--secondary);">' + bdt(m.collectedPayments) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Outstanding Due</div><div class="mk-kpi-val" style="color:var(--danger);">' + bdt(m.totalDue) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Pending bKash/Nagad/Rocket</div><div class="mk-kpi-val" style="color:#E2136E;">' + pendingMfs.length + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Total Transactions</div><div class="mk-kpi-val">' + state.data.payments.length + '</div></div>' +
      '</div>';

    if (pendingMfs.length > 0) {
      html += '<div class="mk-panel" style="border-left:4px solid #E2136E;"><div class="mk-panel-head"><h2>Pending bKash / Nagad / Rocket Verifications (' + pendingMfs.length + ')</h2><small style="color:var(--muted);">Verify TrxID in your mobile banking app before approving</small></div>';
      html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Order</th><th>Customer</th><th>Gateway</th><th>Sender Number</th><th>Transaction ID</th><th>Submitted Amount</th><th>Order Total</th><th>Action</th></tr></thead><tbody>';
      pendingMfs.forEach(function (o) {
        html +=
          '<tr>' +
          '<td><strong>' + esc(o.invoiceNumber) + '</strong></td>' +
          '<td>' + esc(o.customerName) + '<br><small style="color:var(--muted);">' + esc(o.customerPhone) + '</small></td>' +
          '<td><span class="mk-badge mk-b-amber">' + esc(o.paymentMethod) + '</span></td>' +
          '<td><strong>' + esc(o.paymentSenderNumber || '—') + '</strong></td>' +
          '<td><code style="font-weight:700;">' + esc(o.paymentTrxId || '—') + '</code></td>' +
          '<td style="color:var(--secondary);font-weight:700;">' + bdt(o.paymentSubmittedAmount || o.totalAmount) + '</td>' +
          '<td>' + bdt(o.totalAmount) + '</td>' +
          '<td><div class="mk-actions-cell">' +
          '<button class="mk-e-btn sm secondary" data-mfs-approve="' + o.id + '">Verify &amp; Approve</button>' +
          '<button class="mk-e-btn sm danger" data-mfs-reject="' + o.id + '">Reject</button>' +
          '</div></td></tr>';
      });
      html += '</tbody></table></div></div>';
    }

    html += '<div class="mk-panel"><div class="mk-panel-head"><h2>Payment Ledger</h2><div style="display:flex;gap:8px;"><button class="mk-e-btn" data-action="export-payments">Export CSV</button><button class="mk-e-btn primary" data-order-pay="0">+ Record Payment</button></div></div>';
    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Date</th><th>Order ID</th><th>Customer</th><th>Type</th><th>Method</th><th>Amount</th><th>Transaction ID</th><th>Notes</th><th>Action</th></tr></thead><tbody>';
    if (state.data.payments.length === 0) {
      html += '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--muted);">No payments recorded yet.</td></tr>';
    } else {
      state.data.payments.forEach(function (p) {
        html +=
          '<tr>' +
          '<td>' + esc(fmtDate(p.paymentDate)) + '</td>' +
          '<td><strong>' + esc(p.invoiceNumber) + '</strong></td>' +
          '<td>' + esc(p.customerName) + '</td>' +
          '<td><span class="mk-badge ' + (p.paymentType === 'Refund' ? 'mk-b-red' : 'mk-b-green') + '">' + esc(p.paymentType) + '</span></td>' +
          '<td>' + esc(p.paymentMethod) + '</td>' +
          '<td><strong>' + (p.paymentType === 'Refund' ? '-' : '') + bdt(p.amount) + '</strong></td>' +
          '<td>' + esc(p.transactionId || '—') + '</td>' +
          '<td>' + esc(p.notes || '—') + '</td>' +
          '<td><button class="mk-e-btn sm danger" data-pay-del="' + p.id + '">Delete</button></td>' +
          '</tr>';
      });
    }
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderCourier() {
    var orders = state.data.orders;
    var sent = orders.filter(function (o) { return o.courierName || o.courierStatus !== 'Pending Dispatch'; }).length;
    var transit = orders.filter(function (o) { return o.courierStatus === 'In Transit' || o.courierStatus === 'Dispatched'; }).length;
    var delivered = orders.filter(function (o) { return o.courierStatus === 'Delivered'; }).length;
    var failed = orders.filter(function (o) { return o.courierStatus === 'Delivery Failed'; }).length;
    var returned = orders.filter(function (o) { return o.courierStatus === 'Returned'; }).length;
    var pending = orders.filter(function (o) { return o.courierStatus === 'Pending Dispatch' && o.orderStatus !== 'Cancelled'; }).length;
    var charges = orders.reduce(function (s, o) { return s + Number(o.courierCharge || 0); }, 0);

    var html = '<div class="mk-kpi-grid">' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Sent to Courier</div><div class="mk-kpi-val">' + sent + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">In Transit</div><div class="mk-kpi-val">' + transit + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Delivered</div><div class="mk-kpi-val" style="color:var(--secondary);">' + delivered + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Failed Deliveries</div><div class="mk-kpi-val" style="color:var(--danger);">' + failed + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Returned Parcels</div><div class="mk-kpi-val">' + returned + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Courier Charges</div><div class="mk-kpi-val">' + bdt(charges) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Pending Courier</div><div class="mk-kpi-val">' + pending + '</div></div>' +
      '</div>';

    html += '<div class="mk-panel"><div class="mk-panel-head"><h2>Courier &amp; Dispatch Tracking</h2></div><div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Invoice</th><th>Customer</th><th>Courier</th><th>Tracking ID</th><th>Dispatch</th><th>Delivery</th><th>Courier Cost</th><th>Cust. Delivery</th><th>Status</th><th>Action</th></tr></thead><tbody>';
    orders.forEach(function (o) {
      var url = buildTrackingUrl(o.courierName, o.trackingId);
      html +=
        '<tr>' +
        '<td><strong>' + esc(o.invoiceNumber) + '</strong></td>' +
        '<td>' + esc(o.customerName) + '<br><small>' + esc(o.customerPhone) + '</small></td>' +
        '<td>' + esc(o.courierName || 'Unassigned') + '</td>' +
        '<td>' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:underline;">' + esc(o.trackingId) + '</a>' : esc(o.trackingId || '—')) + '</td>' +
        '<td>' + esc(fmtDate(o.dispatchDate)) + '</td>' +
        '<td>' + esc(fmtDate(o.deliveryDate)) + '</td>' +
        '<td>' + bdt(o.courierCharge) + '</td>' +
        '<td>' + bdt(o.deliveryCharge) + '</td>' +
        '<td><span class="mk-badge ' + statusClass(o.courierStatus) + '">' + esc(o.courierStatus) + '</span></td>' +
        '<td><button class="mk-e-btn sm" data-order-courier="' + o.id + '">Update</button></td>' +
        '</tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderProducts() {
    var prods = state.data.products;
    var html = '<div class="mk-panel"><div class="mk-panel-head"><h2>Product Inventory (' + prods.length + ')</h2><button class="mk-e-btn primary" data-prod-edit="0">+ Add Product</button></div>';
    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Cost</th><th>Selling Price</th><th>Margin</th><th>Available</th><th>Sold</th><th>Status</th><th>Actions</th></tr></thead><tbody>';
    prods.forEach(function (p) {
      var margin = Number(p.sellingPrice || 0) - Number(p.purchaseCost || 0);
      html +=
        '<tr>' +
        '<td><strong>' + esc(p.name) + '</strong></td>' +
        '<td>' + esc(p.sku) + '</td>' +
        '<td>' + esc(p.category) + '</td>' +
        '<td>' + bdt(p.purchaseCost) + '</td>' +
        '<td><strong>' + bdt(p.sellingPrice) + '</strong></td>' +
        '<td style="color:var(--secondary);">' + bdt(margin) + '</td>' +
        '<td><strong>' + esc(p.availableStock) + '</strong></td>' +
        '<td>' + esc(p.stockSold) + '</td>' +
        '<td><span class="mk-badge ' + statusClass(p.status) + '">' + esc(p.status) + '</span></td>' +
        '<td><div class="mk-actions-cell"><button class="mk-e-btn sm" data-prod-edit="' + p.id + '">Edit</button><button class="mk-e-btn sm danger" data-prod-del="' + p.id + '">Del</button></div></td>' +
        '</tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderCustomers() {
    var custs = state.data.customers;
    var html = '<div class="mk-panel"><div class="mk-panel-head"><h2>Customer Directory (' + custs.length + ')</h2><button class="mk-e-btn primary" data-cust-edit="0">+ Add Customer</button></div>';
    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Customer</th><th>Phone</th><th>Address</th><th>Orders</th><th>Total Purchase</th><th>Total Paid</th><th>Total Due</th><th>Last Order</th><th>Actions</th></tr></thead><tbody>';
    custs.forEach(function (c) {
      var cOrders = state.data.orders.filter(function (o) {
        return o.customerId === c.id || (o.customerPhone && o.customerPhone === c.phone);
      });
      var purchase = cOrders.filter(function (o) { return o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned'; }).reduce(function (s, o) { return s + Number(o.totalAmount || 0); }, 0);
      var paid = cOrders.reduce(function (s, o) { return s + Number(o.paidAmount || 0); }, 0);
      var due = cOrders.filter(function (o) { return o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned'; }).reduce(function (s, o) { return s + Number(o.dueAmount || 0); }, 0);
      var lastDate = cOrders.length ? cOrders[0].orderDate : '';

      html +=
        '<tr>' +
        '<td><strong>' + esc(c.name) + '</strong></td>' +
        '<td>' + esc(c.phone) + '</td>' +
        '<td style="max-width:220px;">' + esc(c.address) + '</td>' +
        '<td>' + cOrders.length + '</td>' +
        '<td>' + bdt(purchase) + '</td>' +
        '<td style="color:var(--secondary);">' + bdt(paid) + '</td>' +
        '<td style="color:' + (due > 0 ? 'var(--danger)' : 'var(--muted)') + ';">' + bdt(due) + '</td>' +
        '<td>' + esc(fmtDate(lastDate)) + '</td>' +
        '<td><div class="mk-actions-cell"><button class="mk-e-btn sm" data-cust-edit="' + c.id + '">Edit</button><button class="mk-e-btn sm danger" data-cust-del="' + c.id + '">Del</button></div></td>' +
        '</tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderExpenses() {
    var list = state.data.expenses.filter(function (e) {
      return state.expenseCatFilter === 'ALL' || e.category === state.expenseCatFilter;
    });
    var total = list.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    var html = '<div class="mk-panel"><div class="mk-panel-head"><h2>Expenses (' + bdt(total) + ')</h2><div style="display:flex;gap:8px;"><button class="mk-e-btn" data-action="export-expenses">Export CSV</button><button class="mk-e-btn primary" data-exp-edit="0">+ Add Expense</button></div></div>';
    html += '<div class="mk-filters"><select id="mk-exp-cat"><option value="ALL">All Categories</option>' + EXPENSE_CATEGORIES.map(function (c) {
      return '<option value="' + esc(c) + '"' + (state.expenseCatFilter === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('') + '</select></div>';
    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Method</th><th>Amount</th><th>Notes</th><th>Actions</th></tr></thead><tbody>';
    if (list.length === 0) {
      html += '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted);">No expenses recorded yet.</td></tr>';
    } else {
      list.forEach(function (e) {
        html +=
          '<tr>' +
          '<td>' + esc(fmtDate(e.date)) + '</td>' +
          '<td><strong>' + esc(e.title) + '</strong></td>' +
          '<td>' + esc(e.category) + '</td>' +
          '<td>' + esc(e.paymentMethod) + '</td>' +
          '<td><strong>' + bdt(e.amount) + '</strong></td>' +
          '<td>' + esc(e.notes || '—') + '</td>' +
          '<td><div class="mk-actions-cell"><button class="mk-e-btn sm" data-exp-edit="' + e.id + '">Edit</button><button class="mk-e-btn sm danger" data-exp-del="' + e.id + '">Del</button></div></td>' +
          '</tr>';
      });
    }
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderFinance(m) {
    return (
      '<div class="mk-kpi-grid">' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Total Sales (Accrual)</div><div class="mk-kpi-val">' + bdt(m.totalSales) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Payments Received (Cash)</div><div class="mk-kpi-val" style="color:var(--secondary);">' + bdt(m.collectedPayments) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Outstanding Receivables</div><div class="mk-kpi-val" style="color:var(--danger);">' + bdt(m.totalDue) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Product Cost (COGS)</div><div class="mk-kpi-val">' + bdt(m.productCost) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Courier Cost</div><div class="mk-kpi-val">' + bdt(m.courierCost) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Operating Expenses</div><div class="mk-kpi-val">' + bdt(m.totalExpenses) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Gross Profit</div><div class="mk-kpi-val">' + bdt(m.grossProfit) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Net Profit</div><div class="mk-kpi-val" style="color:' + (m.netProfit >= 0 ? 'var(--secondary)' : 'var(--danger)') + ';">' + bdt(m.netProfit) + '</div></div>' +
      '</div>' +
      '<div class="mk-panel"><h2>Profit &amp; Loss Summary</h2><table class="mk-table"><tbody>' +
      '<tr><td>Product Sales (Net of Discounts)</td><td style="text-align:right;font-weight:700;">' + bdt(m.productSales) + '</td></tr>' +
      '<tr><td>Delivery Income</td><td style="text-align:right;font-weight:700;">' + bdt(m.deliveryIncome) + '</td></tr>' +
      '<tr><td><strong>Total Accrual Revenue</strong></td><td style="text-align:right;font-weight:700;">' + bdt(m.totalSales) + '</td></tr>' +
      '<tr><td>Less: Product Purchase Cost (COGS)</td><td style="text-align:right;color:var(--danger);">-' + bdt(m.productCost) + '</td></tr>' +
      '<tr><td><strong>Gross Profit</strong></td><td style="text-align:right;font-weight:700;">' + bdt(m.grossProfit) + '</td></tr>' +
      '<tr><td>Less: Courier Charges</td><td style="text-align:right;color:var(--danger);">-' + bdt(m.courierCost) + '</td></tr>' +
      '<tr><td>Less: Operating Expenses</td><td style="text-align:right;color:var(--danger);">-' + bdt(m.totalExpenses) + '</td></tr>' +
      '<tr><td><strong>Net Profit</strong></td><td style="text-align:right;font-weight:700;font-size:16px;color:' + (m.netProfit >= 0 ? 'var(--secondary)' : 'var(--danger)') + ';">' + bdt(m.netProfit) + '</td></tr>' +
      '</tbody></table><p style="font-size:12px;color:var(--muted);margin-top:12px;">Note: Sales revenue and payment ledger collections are tracked separately to guarantee zero double-counting.</p></div>'
    );
  }

  function renderReports() {
    var reports = [
      ['daily_sales', 'Daily Sales'],
      ['weekly_sales', 'Weekly Sales'],
      ['monthly_sales', 'Monthly Sales'],
      ['yearly_sales', 'Yearly Sales'],
      ['order_status', 'Order Status'],
      ['payment_collection', 'Payment Collection'],
      ['due_payments', 'Due Payments'],
      ['courier_delivery', 'Courier Delivery'],
      ['returned_orders', 'Returned Orders'],
      ['expense_report', 'Expenses'],
      ['profit_loss', 'Profit & Loss'],
      ['product_sales', 'Product Sales'],
    ];

    var orders = state.data.orders.filter(function (o) {
      var d = String(o.orderDate || '').slice(0, 10);
      if (state.dateFrom && d < state.dateFrom) return false;
      if (state.dateTo && d > state.dateTo) return false;
      return true;
    });
    var payments = state.data.payments.filter(function (p) {
      var d = String(p.paymentDate || '').slice(0, 10);
      if (state.dateFrom && d < state.dateFrom) return false;
      if (state.dateTo && d > state.dateTo) return false;
      return true;
    });
    var expenses = state.data.expenses.filter(function (e) {
      var d = String(e.date || '').slice(0, 10);
      if (state.dateFrom && d < state.dateFrom) return false;
      if (state.dateTo && d > state.dateTo) return false;
      return true;
    });
    var rm = computeMetrics(orders, payments, expenses);

    var html = '<div class="mk-panel"><div class="mk-panel-head"><h2>Reports &amp; Analytics</h2><div class="mk-filters" style="margin:0;">' +
      '<input type="date" id="mk-r-from" value="' + esc(state.dateFrom) + '">' +
      '<input type="date" id="mk-r-to" value="' + esc(state.dateTo) + '">' +
      '</div></div>';

    html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px;">';
    reports.forEach(function (r) {
      html += '<button class="mk-e-btn sm ' + (state.reportType === r[0] ? 'primary' : '') + '" data-report="' + r[0] + '">' + esc(r[1]) + '</button>';
    });
    html += '</div>';

    html += '<div class="mk-kpi-grid">' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Period Orders</div><div class="mk-kpi-val">' + rm.totalOrders + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Period Sales</div><div class="mk-kpi-val">' + bdt(rm.totalSales) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Period Collected</div><div class="mk-kpi-val" style="color:var(--secondary);">' + bdt(rm.collectedPayments) + '</div></div>' +
      '<div class="mk-kpi-card"><div class="mk-kpi-label">Period Net Profit</div><div class="mk-kpi-val">' + bdt(rm.netProfit) + '</div></div>' +
      '</div>';

    html += '<div class="mk-table-wrap"><table class="mk-table"><thead><tr><th>Metric / Record</th><th>Count / Info</th><th>Amount</th></tr></thead><tbody>';
    if (state.reportType === 'order_status') {
      ORDER_STATUSES.forEach(function (s) {
        var matched = orders.filter(function (o) { return o.orderStatus === s; });
        var sum = matched.reduce(function (a, o) { return a + Number(o.totalAmount || 0); }, 0);
        html += '<tr><td>' + esc(s) + '</td><td>' + matched.length + ' orders</td><td>' + bdt(sum) + '</td></tr>';
      });
    } else if (state.reportType === 'due_payments') {
      orders.filter(function (o) { return o.dueAmount > 0 && o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned'; }).forEach(function (o) {
        html += '<tr><td>' + esc(o.invoiceNumber) + ' — ' + esc(o.customerName) + '</td><td>' + esc(o.customerPhone) + '</td><td style="color:var(--danger);font-weight:700;">' + bdt(o.dueAmount) + '</td></tr>';
      });
    } else if (state.reportType === 'returned_orders') {
      orders.filter(function (o) { return o.orderStatus === 'Returned'; }).forEach(function (o) {
        html += '<tr><td>' + esc(o.invoiceNumber) + ' — ' + esc(o.customerName) + '</td><td>' + esc(o.courierName || 'N/A') + '</td><td>' + bdt(o.totalAmount) + '</td></tr>';
      });
    } else if (state.reportType === 'expense_report') {
      EXPENSE_CATEGORIES.forEach(function (c) {
        var matched = expenses.filter(function (e) { return e.category === c; });
        var sum = matched.reduce(function (a, e) { return a + Number(e.amount || 0); }, 0);
        html += '<tr><td>' + esc(c) + '</td><td>' + matched.length + ' entries</td><td>' + bdt(sum) + '</td></tr>';
      });
    } else if (state.reportType === 'payment_collection') {
      PAYMENT_METHODS.forEach(function (pm) {
        var matched = payments.filter(function (p) { return p.paymentMethod === pm; });
        var sum = matched.reduce(function (a, p) { return a + (p.paymentType === 'Refund' ? -Number(p.amount) : Number(p.amount)); }, 0);
        html += '<tr><td>' + esc(pm) + '</td><td>' + matched.length + ' payments</td><td>' + bdt(sum) + '</td></tr>';
      });
    } else if (state.reportType === 'product_sales') {
      var pMap = {};
      orders.filter(function (o) { return o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned'; }).forEach(function (o) {
        (o.items || []).forEach(function (it) {
          var key = it.productName || 'Item';
          if (!pMap[key]) pMap[key] = { qty: 0, rev: 0 };
          pMap[key].qty += Number(it.quantity || 1);
          pMap[key].rev += Number(it.lineTotal || 0);
        });
      });
      Object.keys(pMap).forEach(function (k) {
        html += '<tr><td>' + esc(k) + '</td><td>' + pMap[k].qty + ' units</td><td>' + bdt(pMap[k].rev) + '</td></tr>';
      });
    } else {
      html += '<tr><td>Total Sales Revenue</td><td>' + rm.totalOrders + ' orders</td><td>' + bdt(rm.totalSales) + '</td></tr>';
      html += '<tr><td>Collected Payments</td><td>' + payments.length + ' transactions</td><td>' + bdt(rm.collectedPayments) + '</td></tr>';
      html += '<tr><td>Product Cost (COGS)</td><td>Active orders</td><td>' + bdt(rm.productCost) + '</td></tr>';
      html += '<tr><td>Courier &amp; Operating Expenses</td><td>' + expenses.length + ' expenses</td><td>' + bdt(rm.courierCost + rm.totalExpenses) + '</td></tr>';
      html += '<tr><td><strong>Net Profit</strong></td><td>Period P&amp;L</td><td><strong>' + bdt(rm.netProfit) + '</strong></td></tr>';
    }
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderSettings() {
    var s = state.data.settings || {};
    var mfs = s.mfsAccounts || {};
    var bk = mfs.bkash || { enabled: true, number: '01700-000000', accountType: 'Personal', instruction: '' };
    var ng = mfs.nagad || { enabled: true, number: '01800-000000', accountType: 'Personal', instruction: '' };
    var rk = mfs.rocket || { enabled: true, number: '01700-000000-5', accountType: 'Personal', instruction: '' };

    function mfsBlock(key, title, color, acc) {
      return (
        '<div class="full" style="border:1px solid var(--border);border-left:4px solid ' + color + ';border-radius:12px;padding:14px;background:#faf7f4;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '<strong style="color:' + color + ';font-size:14px;">' + title + '</strong>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer;"><input type="checkbox" name="' + key + '_enabled"' + (acc.enabled !== false ? ' checked' : '') + ' style="width:auto;"> Enable on Checkout</label>' +
        '</div>' +
        '<div class="mk-form-grid">' +
        '<div><label>Account Number</label><input name="' + key + '_number" value="' + esc(acc.number || '') + '" placeholder="01XXXXXXXXX"></div>' +
        '<div><label>Account Type</label><select name="' + key + '_type">' +
        ['Personal', 'Merchant', 'Agent'].map(function (t) {
          return '<option value="' + t + '"' + ((acc.accountType || 'Personal') === t ? ' selected' : '') + '>' + t + '</option>';
        }).join('') +
        '</select></div>' +
        '<div class="full"><label>Checkout Instructions (Bangla/English)</label><input name="' + key + '_instruction" value="' + esc(acc.instruction || '') + '"></div>' +
        '</div></div>'
      );
    }

    return (
      '<div class="mk-panel"><div class="mk-panel-head"><h2>Business &amp; Payment Settings</h2><button class="mk-e-btn" data-action="seed-demo">Load Sample Business Data</button></div>' +
      '<form id="mk-settings-form" class="mk-form-grid">' +
      '<div><label>Business Name</label><input name="businessName" value="' + esc(s.businessName || '') + '" required></div>' +
      '<div><label>Tagline</label><input name="tagline" value="' + esc(s.tagline || '') + '"></div>' +
      '<div><label>Phone</label><input name="phone" value="' + esc(s.phone || '') + '"></div>' +
      '<div><label>Email</label><input name="email" value="' + esc(s.email || '') + '"></div>' +
      '<div class="full"><label>Address</label><input name="address" value="' + esc(s.address || '') + '"></div>' +
      '<div><label>Invoice Prefix</label><input name="invoicePrefix" value="' + esc(s.invoicePrefix || 'MK') + '"></div>' +
      '<div><label>Deduct Stock On Status</label><select name="deductStockOnStatus"><option value="Order Confirmed"' + (s.deductStockOnStatus === 'Order Confirmed' ? ' selected' : '') + '>Order Confirmed</option><option value="Processing"' + (s.deductStockOnStatus === 'Processing' ? ' selected' : '') + '>Processing</option></select></div>' +
      '<div><label>Default Inside Dhaka Delivery (BDT)</label><input type="number" name="defaultDeliveryInside" value="' + esc(s.defaultDeliveryInside || 60) + '"></div>' +
      '<div><label>Default Outside Dhaka Delivery (BDT)</label><input type="number" name="defaultDeliveryOutside" value="' + esc(s.defaultDeliveryOutside || 120) + '"></div>' +
      '<div class="full" style="margin-top:8px;"><h3 style="margin:0 0 4px;">Mobile Banking Accounts (bKash / Nagad / Rocket)</h3><small style="color:var(--muted);">These account numbers and instructions automatically appear on your Storefront Checkout form.</small></div>' +
      mfsBlock('bkash', 'bKash (বিকাশ)', '#E2136E', bk) +
      mfsBlock('nagad', 'Nagad (নগদ)', '#F7941D', ng) +
      mfsBlock('rocket', 'Rocket (রকেট)', '#8C3494', rk) +
      '<div class="full" style="margin-top:8px;"><button type="submit" class="mk-e-btn primary">Save Business &amp; Payment Settings</button></div>' +
      '</form></div>'
    );
  }

  function renderModal() {
    if (!state.modal) return '';
    var m = state.modal;
    var content = '';

    if (m.type === 'order_view') {
      var o = state.data.orders.find(function (x) { return x.id === m.id; });
      if (!o) return '';
      var hist = o.statusHistory || [];
      var mfsHtml = o.paymentTrxId
        ? '<div style="padding:12px 14px;border-radius:10px;background:#fff5f8;border:1px solid #f4c2d7;margin:10px 0;">' +
          '<strong>' + esc(o.paymentMethod) + ' Submission:</strong> Sender <code>' + esc(o.paymentSenderNumber || '—') + '</code> • TrxID <code>' + esc(o.paymentTrxId) + '</code> • Claimed ' + bdt(o.paymentSubmittedAmount || o.totalAmount) + ' • Status: <strong>' + esc(o.paymentVerificationStatus) + '</strong>' +
          (o.paymentVerificationStatus === 'Pending Verification'
            ? '<div style="margin-top:8px;display:flex;gap:8px;"><button class="mk-e-btn sm secondary" data-mfs-approve="' + o.id + '">Verify &amp; Approve Payment</button><button class="mk-e-btn sm danger" data-mfs-reject="' + o.id + '">Reject</button></div>'
            : '') +
          '</div>'
        : '';
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">Order ' + esc(o.invoiceNumber) + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<p><strong>Customer:</strong> ' + esc(o.customerName) + ' (' + esc(o.customerPhone) + ')<br><strong>Address:</strong> ' + esc(o.customerAddress) + '</p>' +
        '<p><strong>Items:</strong> ' + esc(o.productSummary) + '<br><strong>Total:</strong> ' + bdt(o.totalAmount) + ' | <strong>Paid:</strong> ' + bdt(o.paidAmount) + ' | <strong>Due:</strong> ' + bdt(o.dueAmount) + '</p>' +
        mfsHtml +
        '<p><strong>Courier:</strong> ' + esc(o.courierName || 'Unassigned') + ' • <strong>Tracking:</strong> ' + esc(o.trackingId || '—') + ' • <strong>Notes:</strong> ' + esc(o.notes || '—') + '</p>' +
        '<h3>Status Timeline</h3><ul style="padding-left:18px;">' +
        hist.map(function (h) {
          return '<li style="margin-bottom:6px;"><strong>' + esc(h.status) + '</strong> — ' + esc(h.note) + ' <small style="color:var(--muted);">(' + esc(h.changedBy) + ', ' + esc(h.changedAt) + ')</small></li>';
        }).join('') +
        '</ul>';
    } else if (m.type === 'order_form') {
      var eo = m.id ? state.data.orders.find(function (x) { return x.id === m.id; }) : null;
      var firstItem = eo && eo.items && eo.items[0] ? eo.items[0] : {};
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">' + (eo ? 'Edit Order ' + esc(eo.invoiceNumber) : 'Create New Order') + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-order-modal-form" class="mk-form-grid" data-edit-id="' + (eo ? eo.id : 0) + '">' +
        '<div><label>Customer Name *</label><input name="customerName" value="' + esc(eo ? eo.customerName : '') + '" required></div>' +
        '<div><label>Customer Phone *</label><input name="customerPhone" value="' + esc(eo ? eo.customerPhone : '') + '" required></div>' +
        '<div class="full"><label>Delivery Address *</label><input name="customerAddress" value="' + esc(eo ? eo.customerAddress : '') + '" required></div>' +
        '<div><label>Product</label><select name="productId"><option value="0">Custom / Manual</option>' +
        state.data.products.map(function (p) {
          return '<option value="' + p.id + '"' + (firstItem.productId === p.id ? ' selected' : '') + '>' + esc(p.name) + ' (' + bdt(p.sellingPrice) + ')</option>';
        }).join('') + '</select></div>' +
        '<div><label>Product Name (if custom)</label><input name="productName" value="' + esc(firstItem.productName || 'প্রিমিয়াম সুন্দরবন প্রাকৃতিক মধু - ১ কেজি') + '"></div>' +
        '<div><label>Quantity</label><input type="number" min="1" name="quantity" value="' + esc(firstItem.quantity || 1) + '" required></div>' +
        '<div><label>Unit Price (BDT)</label><input type="number" min="0" name="unitPrice" value="' + esc(firstItem.unitPrice || 1150) + '" required></div>' +
        '<div><label>Discount (BDT)</label><input type="number" min="0" name="discount" value="' + esc(eo ? eo.discount : 0) + '"></div>' +
        '<div><label>Delivery Charge (BDT)</label><input type="number" min="0" name="deliveryCharge" value="' + esc(eo ? eo.deliveryCharge : 60) + '"></div>' +
        (eo ? '' : '<div><label>Initial Paid Amount (BDT)</label><input type="number" min="0" name="initialPaidAmount" value="0"></div>') +
        '<div><label>Payment Method</label><select name="paymentMethod">' + PAYMENT_METHODS.map(function (pm) {
          return '<option value="' + esc(pm) + '"' + ((eo ? eo.paymentMethod : 'Cash') === pm ? ' selected' : '') + '>' + esc(pm) + '</option>';
        }).join('') + '</select></div>' +
        '<div><label>Order Status</label><select name="orderStatus">' + ORDER_STATUSES.map(function (st) {
          return '<option value="' + esc(st) + '"' + ((eo ? eo.orderStatus : 'New Order') === st ? ' selected' : '') + '>' + esc(st) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="full"><label>Order Notes</label><textarea name="notes" rows="2">' + esc(eo ? eo.notes : '') + '</textarea></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">' + (eo ? 'Update Order' : 'Create Order') + '</button></div>' +
        '</form>';
    } else if (m.type === 'order_status') {
      var so = state.data.orders.find(function (x) { return x.id === m.id; });
      if (!so) return '';
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">Update Status — ' + esc(so.invoiceNumber) + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-status-modal-form" class="mk-form-grid" data-id="' + so.id + '">' +
        '<div class="full"><label>New Order Status</label><select name="status">' + ORDER_STATUSES.map(function (st) {
          return '<option value="' + esc(st) + '"' + (so.orderStatus === st ? ' selected' : '') + '>' + esc(st) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="full"><label>Timeline Note</label><textarea name="note" rows="2" placeholder="Optional note for order history..."></textarea></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">Update Status</button></div></form>';
    } else if (m.type === 'order_pay') {
      var po = m.id ? state.data.orders.find(function (x) { return x.id === m.id; }) : state.data.orders[0];
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">Record Payment</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-pay-modal-form" class="mk-form-grid">' +
        '<div class="full"><label>Order</label><select name="orderId">' + state.data.orders.map(function (o) {
          return '<option value="' + o.id + '"' + (po && po.id === o.id ? ' selected' : '') + '>' + esc(o.invoiceNumber) + ' — ' + esc(o.customerName) + ' (Due: ' + bdt(o.dueAmount) + ')</option>';
        }).join('') + '</select></div>' +
        '<div><label>Amount (BDT) *</label><input type="number" step="0.01" min="1" name="amount" value="' + esc(po ? po.dueAmount || po.totalAmount : 0) + '" required></div>' +
        '<div><label>Payment Type</label><select name="paymentType"><option value="Partial">Partial</option><option value="Full">Full</option><option value="Advance">Advance</option><option value="Refund">Refund</option></select></div>' +
        '<div><label>Method</label><select name="paymentMethod">' + PAYMENT_METHODS.map(function (pm) { return '<option value="' + esc(pm) + '">' + esc(pm) + '</option>'; }).join('') + '</select></div>' +
        '<div><label>Date</label><input type="date" name="paymentDate" value="' + todayISO() + '"></div>' +
        '<div><label>Transaction ID</label><input name="transactionId" placeholder="bKash/Nagad/Bank TrxID"></div>' +
        '<div><label>Notes</label><input name="notes" placeholder="Optional note"></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">Save Payment</button></div></form>';
    } else if (m.type === 'order_courier') {
      var co = state.data.orders.find(function (x) { return x.id === m.id; });
      if (!co) return '';
      var couriers = (state.data.settings && state.data.settings.couriers) || [];
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">Courier Info — ' + esc(co.invoiceNumber) + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-courier-modal-form" class="mk-form-grid" data-id="' + co.id + '">' +
        '<div><label>Courier Company</label><input list="mk-courier-list" name="courierName" value="' + esc(co.courierName || '') + '" placeholder="Steadfast, Pathao, RedX..."><datalist id="mk-courier-list">' + couriers.map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join('') + '</datalist></div>' +
        '<div><label>Tracking Number</label><input name="trackingId" value="' + esc(co.trackingId || '') + '"></div>' +
        '<div><label>Courier Status</label><select name="courierStatus">' + COURIER_STATUSES.map(function (st) { return '<option value="' + esc(st) + '"' + (co.courierStatus === st ? ' selected' : '') + '>' + esc(st) + '</option>'; }).join('') + '</select></div>' +
        '<div><label>Courier Charge (BDT)</label><input type="number" min="0" name="courierCharge" value="' + esc(co.courierCharge || 0) + '"></div>' +
        '<div><label>Dispatch Date</label><input type="date" name="dispatchDate" value="' + esc(co.dispatchDate || todayISO()) + '"></div>' +
        '<div><label>Delivery Date</label><input type="date" name="deliveryDate" value="' + esc(co.deliveryDate || '') + '"></div>' +
        '<div class="full"><label>Delivery Notes</label><input name="deliveryNotes" value="' + esc(co.deliveryNotes || '') + '"></div>' +
        '<div class="full"><label><input type="checkbox" name="syncOrderStatus" checked style="width:auto;margin-right:6px;">Sync Order Status with Courier Status</label></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">Update Courier</button></div></form>';
    } else if (m.type === 'order_invoice') {
      var io = state.data.orders.find(function (x) { return x.id === m.id; });
      if (!io) return '';
      var bs = state.data.settings || {};
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">Invoice Preview</h2><div style="display:flex;gap:8px;"><button class="mk-e-btn primary" onclick="window.print()">Print Invoice</button><button class="mk-e-btn sm" data-close-modal>Close</button></div></div>' +
        '<div id="mk-invoice-print-area" style="border:1px solid #ddd;border-radius:12px;padding:24px;">' +
        '<div style="display:flex;justify-content:space-between;border-bottom:2px solid #8d4b00;padding-bottom:12px;margin-bottom:16px;">' +
        '<div><h2 style="margin:0;color:#8d4b00;">' + esc(bs.businessName || 'মধু কানন') + '</h2><div style="font-size:12px;">' + esc(bs.address || '') + '<br>' + esc(bs.phone || '') + '</div></div>' +
        '<div style="text-align:right;"><strong>INVOICE #' + esc(io.invoiceNumber) + '</strong><br><small>Date: ' + esc(fmtDate(io.orderDate)) + '</small><br><small>Status: ' + esc(io.paymentStatus) + '</small></div></div>' +
        '<p><strong>Bill To:</strong> ' + esc(io.customerName) + ' (' + esc(io.customerPhone) + ')<br>' + esc(io.customerAddress) + '</p>' +
        '<table class="mk-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>' +
        (io.items || []).map(function (it) {
          return '<tr><td>' + esc(it.productName) + '</td><td>' + esc(it.quantity) + '</td><td>' + bdt(it.unitPrice) + '</td><td>' + bdt(it.lineTotal) + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        '<div style="text-align:right;margin-top:14px;font-size:14px;">' +
        '<div>Subtotal: ' + bdt(io.subtotal) + '</div>' +
        '<div>Discount: -' + bdt(io.discount) + '</div>' +
        '<div>Delivery: ' + bdt(io.deliveryCharge) + '</div>' +
        '<div style="font-size:17px;font-weight:700;margin-top:6px;">Total: ' + bdt(io.totalAmount) + '</div>' +
        '<div>Paid: ' + bdt(io.paidAmount) + ' | <strong>Due: ' + bdt(io.dueAmount) + '</strong></div>' +
        '</div></div>';
    } else if (m.type === 'prod_form') {
      var ep = m.id ? state.data.products.find(function (x) { return x.id === m.id; }) : null;
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">' + (ep ? 'Edit Product' : 'Add Product') + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-prod-modal-form" class="mk-form-grid" data-id="' + (ep ? ep.id : 0) + '">' +
        '<div><label>Product Name *</label><input name="name" value="' + esc(ep ? ep.name : '') + '" required></div>' +
        '<div><label>SKU *</label><input name="sku" value="' + esc(ep ? ep.sku : '') + '" required></div>' +
        '<div><label>Purchase Cost</label><input type="number" min="0" name="purchaseCost" value="' + esc(ep ? ep.purchaseCost : 0) + '"></div>' +
        '<div><label>Selling Price</label><input type="number" min="0" name="sellingPrice" value="' + esc(ep ? ep.sellingPrice : 0) + '"></div>' +
        '<div><label>Available Stock</label><input type="number" min="0" name="availableStock" value="' + esc(ep ? ep.availableStock : 0) + '"></div>' +
        '<div><label>Category</label><input name="category" value="' + esc(ep ? ep.category : 'Sundarban Honey') + '"></div>' +
        '<div><label>Status</label><select name="status">' + ['Active', 'Out of Stock', 'Draft', 'Discontinued'].map(function (st) {
          return '<option value="' + st + '"' + ((ep ? ep.status : 'Active') === st ? ' selected' : '') + '>' + st + '</option>';
        }).join('') + '</select></div>' +
        '<div><label>Image URL</label><input name="imageUrl" value="' + esc(ep ? ep.imageUrl : '') + '"></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">Save Product</button></div></form>';
    } else if (m.type === 'cust_form') {
      var ec = m.id ? state.data.customers.find(function (x) { return x.id === m.id; }) : null;
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">' + (ec ? 'Edit Customer' : 'Add Customer') + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-cust-modal-form" class="mk-form-grid" data-id="' + (ec ? ec.id : 0) + '">' +
        '<div><label>Customer Name *</label><input name="name" value="' + esc(ec ? ec.name : '') + '" required></div>' +
        '<div><label>Phone *</label><input name="phone" value="' + esc(ec ? ec.phone : '') + '" required></div>' +
        '<div class="full"><label>Address</label><input name="address" value="' + esc(ec ? ec.address : '') + '"></div>' +
        '<div class="full"><label>Notes</label><input name="notes" value="' + esc(ec ? ec.notes : '') + '"></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">Save Customer</button></div></form>';
    } else if (m.type === 'exp_form') {
      var ee = m.id ? state.data.expenses.find(function (x) { return x.id === m.id; }) : null;
      content =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><h2 style="margin:0;">' + (ee ? 'Edit Expense' : 'Add Expense') + '</h2><button class="mk-e-btn sm" data-close-modal>Close</button></div>' +
        '<form id="mk-exp-modal-form" class="mk-form-grid" data-id="' + (ee ? ee.id : 0) + '">' +
        '<div><label>Title *</label><input name="title" value="' + esc(ee ? ee.title : '') + '" required></div>' +
        '<div><label>Category</label><select name="category">' + EXPENSE_CATEGORIES.map(function (c) {
          return '<option value="' + esc(c) + '"' + ((ee ? ee.category : '') === c ? ' selected' : '') + '>' + esc(c) + '</option>';
        }).join('') + '</select></div>' +
        '<div><label>Amount (BDT) *</label><input type="number" step="0.01" min="1" name="amount" value="' + esc(ee ? ee.amount : 0) + '" required></div>' +
        '<div><label>Date</label><input type="date" name="date" value="' + esc(ee ? ee.date : todayISO()) + '"></div>' +
        '<div><label>Payment Method</label><select name="paymentMethod">' + PAYMENT_METHODS.map(function (pm) {
          return '<option value="' + esc(pm) + '"' + ((ee ? ee.paymentMethod : 'Cash') === pm ? ' selected' : '') + '>' + esc(pm) + '</option>';
        }).join('') + '</select></div>' +
        '<div><label>Receipt URL</label><input name="receiptUrl" value="' + esc(ee ? ee.receiptUrl : '') + '"></div>' +
        '<div class="full"><label>Notes</label><textarea name="notes" rows="2">' + esc(ee ? ee.notes : '') + '</textarea></div>' +
        '<div class="full"><button type="submit" class="mk-e-btn primary">Save Expense</button></div></form>';
    }

    return '<div class="mk-erp-modal-bg" data-modal-bg><div class="mk-erp-modal">' + content + '</div></div>';
  }

  function render() {
    var root = document.getElementById('mk-erp-root');
    if (!root) return;
    if (state.loading) {
      root.innerHTML = '<div class="mk-erp-loading">Loading Order Management &amp; Finance ERP...</div>';
      return;
    }

    var m = computeMetrics(state.data.orders, state.data.payments, state.data.expenses);
    var navItems = [
      ['dashboard', 'Dashboard', 'dashboard'],
      ['orders', 'Orders', 'shopping_bag'],
      ['payments', 'Payments', 'payments'],
      ['courier', 'Courier', 'local_shipping'],
      ['products', 'Products', 'inventory_2'],
      ['customers', 'Customers', 'group'],
      ['expenses', 'Expenses', 'receipt_long'],
      ['finance', 'Finance', 'account_balance'],
      ['reports', 'Reports', 'bar_chart'],
      ['settings', 'Settings', 'settings'],
    ];

    var bodyHtml = '';
    if (state.section === 'dashboard') bodyHtml = renderDashboard(m);
    else if (state.section === 'orders') bodyHtml = renderOrders();
    else if (state.section === 'payments') bodyHtml = renderPayments(m);
    else if (state.section === 'courier') bodyHtml = renderCourier();
    else if (state.section === 'products') bodyHtml = renderProducts();
    else if (state.section === 'customers') bodyHtml = renderCustomers();
    else if (state.section === 'expenses') bodyHtml = renderExpenses();
    else if (state.section === 'finance') bodyHtml = renderFinance(m);
    else if (state.section === 'reports') bodyHtml = renderReports();
    else if (state.section === 'settings') bodyHtml = renderSettings();

    var sidebar =
      '<aside class="mk-erp-sidebar">' +
      '<div class="mk-erp-brand"><img src="' + esc(cfg.logoUrl) + '" alt="Logo"><div><strong style="display:block;color:var(--primary);font-size:15px;">' + esc((state.data.settings && state.data.settings.businessName) || 'মধু কানন') + '</strong><small style="color:var(--muted);">WordPress ERP Suite</small></div></div>' +
      '<nav class="mk-erp-nav">' +
      navItems.map(function (it) {
        var badge = it[0] === 'orders' && m.pendingOrders > 0 ? '<span class="mk-erp-badge-count">' + m.pendingOrders + '</span>' : '';
        return '<button class="' + (state.section === it[0] ? 'is-active' : '') + '" data-nav="' + it[0] + '"><span class="mk-nav-left"><span class="material-symbols-outlined" style="font-size:19px;">' + it[2] + '</span><span>' + it[1] + '</span></span>' + badge + '</button>';
      }).join('') +
      '</nav>' +
      '<div style="padding-top:12px;border-top:1px solid var(--border);margin-top:12px;">' +
      '<a href="' + esc(cfg.storefrontUrl) + '" target="_blank" rel="noopener noreferrer" class="mk-e-btn secondary" style="width:100%;justify-content:center;text-decoration:none;">View Storefront</a>' +
      '</div></aside>';

    var topbar =
      '<header class="mk-erp-topbar">' +
      '<div><h1>' + esc(navItems.find(function (x) { return x[0] === state.section; })[1]) + '</h1><small style="color:var(--muted);">Logged in as ' + esc(cfg.adminName) + '</small></div>' +
      '<div style="display:flex;gap:8px;">' +
      '<button class="mk-e-btn" data-action="refresh">Refresh</button>' +
      '<button class="mk-e-btn" data-order-pay="0">Record Payment</button>' +
      '<button class="mk-e-btn primary" data-action="new-order">+ New Order</button>' +
      '</div></header>';

    root.innerHTML = '<div class="mk-erp-shell">' + sidebar + '<div class="mk-erp-main">' + topbar + '<div class="mk-erp-content">' + bodyHtml + '</div></div></div>' + renderModal();
    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        state.section = el.getAttribute('data-nav');
        state.page = 1;
        render();
      });
    });

    document.querySelectorAll('[data-kpi-go]').forEach(function (el) {
      el.addEventListener('click', function () {
        state.section = el.getAttribute('data-kpi-go');
        var flt = el.getAttribute('data-kpi-filter');
        if (state.section === 'orders' && flt) state.statusFilter = flt;
        state.page = 1;
        render();
      });
    });

    document.querySelectorAll('[data-report]').forEach(function (el) {
      el.addEventListener('click', function () {
        state.reportType = el.getAttribute('data-report');
        render();
      });
    });

    document.querySelectorAll('[data-page]').forEach(function (el) {
      el.addEventListener('click', function () {
        state.page = Number(el.getAttribute('data-page')) || 1;
        render();
      });
    });

    var fSearch = document.getElementById('mk-f-search');
    if (fSearch) fSearch.addEventListener('input', function () { state.search = fSearch.value; state.page = 1; render(); });
    var fStatus = document.getElementById('mk-f-status');
    if (fStatus) fStatus.addEventListener('change', function () { state.statusFilter = fStatus.value; state.page = 1; render(); });
    var fPay = document.getElementById('mk-f-pay');
    if (fPay) fPay.addEventListener('change', function () { state.paymentFilter = fPay.value; state.page = 1; render(); });
    var fFrom = document.getElementById('mk-f-from') || document.getElementById('mk-r-from');
    if (fFrom) fFrom.addEventListener('change', function () { state.dateFrom = fFrom.value; state.page = 1; render(); });
    var fTo = document.getElementById('mk-f-to') || document.getElementById('mk-r-to');
    if (fTo) fTo.addEventListener('change', function () { state.dateTo = fTo.value; state.page = 1; render(); });
    var expCat = document.getElementById('mk-exp-cat');
    if (expCat) expCat.addEventListener('change', function () { state.expenseCatFilter = expCat.value; render(); });

    document.querySelectorAll('[data-action="new-order"]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_form', id: 0 }; render(); });
    });
    document.querySelectorAll('[data-action="refresh"]').forEach(function (b) {
      b.addEventListener('click', function () { refreshData(); });
    });
    document.querySelectorAll('[data-action="reset-filters"]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.search = ''; state.statusFilter = 'ALL'; state.paymentFilter = 'ALL'; state.dateFrom = ''; state.dateTo = ''; state.page = 1; render();
      });
    });
    document.querySelectorAll('[data-action="seed-demo"]').forEach(function (b) {
      b.addEventListener('click', function () {
        api('/seed-demo', 'POST').then(function () { toast('Sample business data loaded!'); refreshData(); }).catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll('[data-action="export-orders"]').forEach(function (b) {
      b.addEventListener('click', function () {
        exportCSV('orders.csv', ['Invoice', 'Date', 'Customer', 'Phone', 'Product', 'Total', 'Paid', 'Due', 'Payment Status', 'Order Status', 'Courier', 'Tracking'],
          state.data.orders.map(function (o) {
            return [o.invoiceNumber, o.orderDate, o.customerName, o.customerPhone, o.productSummary, o.totalAmount, o.paidAmount, o.dueAmount, o.paymentStatus, o.orderStatus, o.courierName, o.trackingId];
          })
        );
      });
    });
    document.querySelectorAll('[data-action="export-payments"]').forEach(function (b) {
      b.addEventListener('click', function () {
        exportCSV('payments.csv', ['Date', 'Invoice', 'Customer', 'Type', 'Method', 'Amount', 'Transaction ID', 'Notes'],
          state.data.payments.map(function (p) { return [p.paymentDate, p.invoiceNumber, p.customerName, p.paymentType, p.paymentMethod, p.amount, p.transactionId, p.notes]; })
        );
      });
    });
    document.querySelectorAll('[data-action="export-expenses"]').forEach(function (b) {
      b.addEventListener('click', function () {
        exportCSV('expenses.csv', ['Date', 'Title', 'Category', 'Method', 'Amount', 'Notes'],
          state.data.expenses.map(function (e) { return [e.date, e.title, e.category, e.paymentMethod, e.amount, e.notes]; })
        );
      });
    });

    // Order actions
    document.querySelectorAll('[data-order-view]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_view', id: Number(b.getAttribute('data-order-view')) }; render(); });
    });
    document.querySelectorAll('[data-order-edit]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_form', id: Number(b.getAttribute('data-order-edit')) }; render(); });
    });
    document.querySelectorAll('[data-order-status]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_status', id: Number(b.getAttribute('data-order-status')) }; render(); });
    });
    document.querySelectorAll('[data-order-pay]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_pay', id: Number(b.getAttribute('data-order-pay')) }; render(); });
    });
    document.querySelectorAll('[data-order-courier]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_courier', id: Number(b.getAttribute('data-order-courier')) }; render(); });
    });
    document.querySelectorAll('[data-order-invoice]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'order_invoice', id: Number(b.getAttribute('data-order-invoice')) }; render(); });
    });
    document.querySelectorAll('[data-order-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(b.getAttribute('data-order-del'));
        api('/orders/' + id, 'DELETE').then(function () { toast('Order deleted'); refreshData(); }).catch(function (e) { toast(e.message, true); });
      });
    });

    // Payment / Product / Customer / Expense actions
    document.querySelectorAll('[data-mfs-approve]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(b.getAttribute('data-mfs-approve'));
        api('/orders/' + id + '/verify-payment', 'POST', { action: 'approve' })
          .then(function () { state.modal = null; toast('Payment verified & recorded!'); refreshData(); })
          .catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll('[data-mfs-reject]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(b.getAttribute('data-mfs-reject'));
        api('/orders/' + id + '/verify-payment', 'POST', { action: 'reject' })
          .then(function () { state.modal = null; toast('Payment submission marked rejected'); refreshData(); })
          .catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll('[data-pay-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        api('/payments/' + Number(b.getAttribute('data-pay-del')), 'DELETE').then(function () { toast('Payment deleted'); refreshData(); }).catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll('[data-prod-edit]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'prod_form', id: Number(b.getAttribute('data-prod-edit')) }; render(); });
    });
    document.querySelectorAll('[data-prod-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        api('/products/' + Number(b.getAttribute('data-prod-del')), 'DELETE').then(function () { toast('Product deleted'); refreshData(); }).catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll('[data-cust-edit]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'cust_form', id: Number(b.getAttribute('data-cust-edit')) }; render(); });
    });
    document.querySelectorAll('[data-cust-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        api('/customers/' + Number(b.getAttribute('data-cust-del')), 'DELETE').then(function () { toast('Customer deleted'); refreshData(); }).catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll('[data-exp-edit]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = { type: 'exp_form', id: Number(b.getAttribute('data-exp-edit')) }; render(); });
    });
    document.querySelectorAll('[data-exp-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        api('/expenses/' + Number(b.getAttribute('data-exp-del')), 'DELETE').then(function () { toast('Expense deleted'); refreshData(); }).catch(function (e) { toast(e.message, true); });
      });
    });

    // Modal close
    document.querySelectorAll('[data-close-modal]').forEach(function (b) {
      b.addEventListener('click', function () { state.modal = null; render(); });
    });
    var bg = document.querySelector('[data-modal-bg]');
    if (bg) {
      bg.addEventListener('click', function (e) {
        if (e.target === bg) { state.modal = null; render(); }
      });
    }

    // Form Submissions
    var orderForm = document.getElementById('mk-order-modal-form');
    if (orderForm) {
      orderForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(orderForm);
        var editId = Number(orderForm.getAttribute('data-edit-id') || 0);
        var prodId = Number(fd.get('productId') || 0);
        var prod = state.data.products.find(function (p) { return p.id === prodId; });
        var payload = {
          customerName: fd.get('customerName'),
          customerPhone: fd.get('customerPhone'),
          customerAddress: fd.get('customerAddress'),
          discount: Number(fd.get('discount') || 0),
          deliveryCharge: Number(fd.get('deliveryCharge') || 0),
          initialPaidAmount: Number(fd.get('initialPaidAmount') || 0),
          paymentMethod: fd.get('paymentMethod'),
          orderStatus: fd.get('orderStatus'),
          notes: fd.get('notes'),
          items: [{
            productId: prod ? prod.id : 0,
            productName: prod ? prod.name : fd.get('productName'),
            sku: prod ? prod.sku : '',
            quantity: Number(fd.get('quantity') || 1),
            unitPrice: Number(fd.get('unitPrice') || (prod ? prod.sellingPrice : 0)),
            purchaseCost: prod ? prod.purchaseCost : Math.round(Number(fd.get('unitPrice') || 0) * 0.6),
          }],
        };
        api(editId ? '/orders/' + editId : '/orders', editId ? 'PUT' : 'POST', payload)
          .then(function () { state.modal = null; toast(editId ? 'Order updated' : 'Order created'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var statusForm = document.getElementById('mk-status-modal-form');
    if (statusForm) {
      statusForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(statusForm);
        api('/orders/' + statusForm.getAttribute('data-id') + '/status', 'POST', { status: fd.get('status'), note: fd.get('note') })
          .then(function () { state.modal = null; toast('Order status updated'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var payForm = document.getElementById('mk-pay-modal-form');
    if (payForm) {
      payForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(payForm);
        api('/payments', 'POST', {
          orderId: Number(fd.get('orderId')),
          amount: Number(fd.get('amount')),
          paymentType: fd.get('paymentType'),
          paymentMethod: fd.get('paymentMethod'),
          paymentDate: fd.get('paymentDate'),
          transactionId: fd.get('transactionId'),
          notes: fd.get('notes'),
        })
          .then(function () { state.modal = null; toast('Payment recorded'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var courierForm = document.getElementById('mk-courier-modal-form');
    if (courierForm) {
      courierForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(courierForm);
        api('/orders/' + courierForm.getAttribute('data-id') + '/courier', 'POST', {
          courierName: fd.get('courierName'),
          trackingId: fd.get('trackingId'),
          courierStatus: fd.get('courierStatus'),
          courierCharge: Number(fd.get('courierCharge') || 0),
          dispatchDate: fd.get('dispatchDate'),
          deliveryDate: fd.get('deliveryDate'),
          deliveryNotes: fd.get('deliveryNotes'),
          syncOrderStatus: Boolean(fd.get('syncOrderStatus')),
        })
          .then(function () { state.modal = null; toast('Courier updated'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var prodForm = document.getElementById('mk-prod-modal-form');
    if (prodForm) {
      prodForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(prodForm);
        var id = Number(prodForm.getAttribute('data-id') || 0);
        api(id ? '/products/' + id : '/products', id ? 'PUT' : 'POST', {
          name: fd.get('name'), sku: fd.get('sku'), purchaseCost: Number(fd.get('purchaseCost') || 0),
          sellingPrice: Number(fd.get('sellingPrice') || 0), availableStock: Number(fd.get('availableStock') || 0),
          category: fd.get('category'), status: fd.get('status'), imageUrl: fd.get('imageUrl'),
        })
          .then(function () { state.modal = null; toast('Product saved'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var custForm = document.getElementById('mk-cust-modal-form');
    if (custForm) {
      custForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(custForm);
        var id = Number(custForm.getAttribute('data-id') || 0);
        api(id ? '/customers/' + id : '/customers', id ? 'PUT' : 'POST', {
          name: fd.get('name'), phone: fd.get('phone'), address: fd.get('address'), notes: fd.get('notes'),
        })
          .then(function () { state.modal = null; toast('Customer saved'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var expForm = document.getElementById('mk-exp-modal-form');
    if (expForm) {
      expForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(expForm);
        var id = Number(expForm.getAttribute('data-id') || 0);
        api(id ? '/expenses/' + id : '/expenses', id ? 'PUT' : 'POST', {
          title: fd.get('title'), category: fd.get('category'), amount: Number(fd.get('amount') || 0),
          date: fd.get('date'), paymentMethod: fd.get('paymentMethod'), receiptUrl: fd.get('receiptUrl'), notes: fd.get('notes'),
        })
          .then(function () { state.modal = null; toast('Expense saved'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }

    var settingsForm = document.getElementById('mk-settings-form');
    if (settingsForm) {
      settingsForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(settingsForm);
        api('/settings', 'POST', {
          businessName: fd.get('businessName'), tagline: fd.get('tagline'), phone: fd.get('phone'),
          email: fd.get('email'), address: fd.get('address'), invoicePrefix: fd.get('invoicePrefix'),
          deductStockOnStatus: fd.get('deductStockOnStatus'),
          defaultDeliveryInside: Number(fd.get('defaultDeliveryInside') || 60),
          defaultDeliveryOutside: Number(fd.get('defaultDeliveryOutside') || 120),
          couriers: (state.data.settings && state.data.settings.couriers) || [],
          mfsAccounts: {
            bkash: {
              enabled: Boolean(fd.get('bkash_enabled')),
              number: fd.get('bkash_number') || '',
              accountType: fd.get('bkash_type') || 'Personal',
              instruction: fd.get('bkash_instruction') || '',
            },
            nagad: {
              enabled: Boolean(fd.get('nagad_enabled')),
              number: fd.get('nagad_number') || '',
              accountType: fd.get('nagad_type') || 'Personal',
              instruction: fd.get('nagad_instruction') || '',
            },
            rocket: {
              enabled: Boolean(fd.get('rocket_enabled')),
              number: fd.get('rocket_number') || '',
              accountType: fd.get('rocket_type') || 'Personal',
              instruction: fd.get('rocket_instruction') || '',
            },
          },
        })
          .then(function () { toast('Business & Payment settings saved'); refreshData(); })
          .catch(function (err) { toast(err.message, true); });
      });
    }
  }

  refreshData();
})();
