/**
 * AMAZING STYLES SALON & SPA — Admin Dashboard & POS Controller (Frontend Only)
 * Uses SalonStore (localStorage) + Chart.js. Zero backend dependencies.
 */

(function () {
  'use strict';

  var Store = window.SalonStore;
  var state = Store.load();
  var currentView = 'dashboard';
  var posCart = [];
  var posPayment = 'Cash';
  var charts = {};
  var pendingServiceImageData = '';

  function $(id) { return document.getElementById(id); }
  function money(v) { return Store.formatMoney(v, state.settings.currency || '₹'); }
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function persist(msg) {
    Store.save(state);
    if (msg) showToast(msg);
  }

  // Toast
  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    var txt = $('toast-msg');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2600);
  }

  // Modals
  function openModal(id) {
    var m = $(id);
    if (m) m.removeAttribute('hidden');
  }
  function closeModal(id) {
    var m = $(id);
    if (m) m.setAttribute('hidden', '');
  }
  document.addEventListener('click', function (e) {
    var closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) closeModal(closeBtn.getAttribute('data-close-modal'));
    if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
      e.target.setAttribute('hidden', '');
    }
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not([hidden])').forEach(function (m) {
        m.setAttribute('hidden', '');
      });
    }
  });

  // Status badge helper
  function statusBadge(status) {
    var cls = 'badge-inactive';
    if (status === 'Pending') cls = 'badge-pending';
    else if (status === 'Confirmed') cls = 'badge-confirmed';
    else if (status === 'In Progress') cls = 'badge-inprogress';
    else if (status === 'Completed') cls = 'badge-completed';
    else if (status === 'Cancelled') cls = 'badge-cancelled';
    return '<span class="badge ' + cls + '">' + esc(status) + '</span>';
  }

  // ========================================================================
  // BRANDING & CHROME
  // ========================================================================
  function applyBranding() {
    var s = state.settings;
    var nameShort = (s.salonName || 'Amazing Styles').split(' ').slice(0, 2).join(' ');
    $('sidebar-brand-name').textContent = nameShort;
    $('admin-name-display').textContent = s.adminName || 'Salon Manager';
    $('admin-role-display').textContent = s.adminRole || 'Administrator';
    var initials = (s.adminName || 'SM').split(/\s+/).map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
    $('admin-avatar').textContent = initials || 'SM';

    var logoBox = $('sidebar-logo');
    if (s.logoDataUrl) {
      logoBox.innerHTML = '<img src="' + s.logoDataUrl + '" alt="Salon logo">';
    } else {
      logoBox.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>';
    }

    $('topbar-date').textContent = new Date().toLocaleDateString('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });
  }

  // Navigation & Collapsible Sidebar
  var VIEW_TITLES = {
    dashboard: 'Dashboard',
    bookings: 'Booking Management',
    history: 'Booking History',
    services: 'Service Management',
    discounts: 'Discount Management',
    pos: 'POS Billing System',
    customers: 'Customer Management',
    reports: 'Revenue & Reports',
    settings: 'Admin Settings'
  };

  function switchView(view) {
    currentView = view;
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === view);
    });
    document.querySelectorAll('.view-panel').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.id === 'view-' + view);
    });
    $('topbar-title').textContent = VIEW_TITLES[view] || 'Dashboard';

    // Close mobile drawer
    var shell = $('app-shell');
    shell.classList.remove('mobile-open');
    $('mobile-backdrop').setAttribute('hidden', '');

    renderCurrentView();
  }

  document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchView(btn.getAttribute('data-view'));
    });
  });
  document.addEventListener('click', function (e) {
    var gotoBtn = e.target.closest('[data-goto]');
    if (gotoBtn) switchView(gotoBtn.getAttribute('data-goto'));
  });

  $('sidebar-toggle').addEventListener('click', function () {
    var shell = $('app-shell');
    if (window.innerWidth <= 900) {
      var open = shell.classList.toggle('mobile-open');
      if (open) $('mobile-backdrop').removeAttribute('hidden');
      else $('mobile-backdrop').setAttribute('hidden', '');
    } else {
      shell.classList.toggle('is-collapsed');
    }
  });
  $('mobile-backdrop').addEventListener('click', function () {
    $('app-shell').classList.remove('mobile-open');
    $('mobile-backdrop').setAttribute('hidden', '');
  });

  $('logout-btn').addEventListener('click', function () {
    if (confirm('Exit Admin Dashboard and return to the public salon website?')) {
      window.location.href = 'index.html';
    }
  });

  // ========================================================================
  // 1. DASHBOARD OVERVIEW
  // ========================================================================
  function destroyChart(key) {
    if (charts[key]) {
      try { charts[key].destroy(); } catch (e) { /* noop */ }
      charts[key] = null;
    }
  }

  function renderDashboard() {
    var today = Store.todayISO();
    var monthPrefix = today.slice(0, 7);
    var bookings = state.bookings;
    var invoices = state.invoices;

    var totalBookings = bookings.length;
    var todayBookings = bookings.filter(function (b) { return b.date === today; }).length;
    var completed = bookings.filter(function (b) { return b.status === 'Completed'; }).length;
    var pending = bookings.filter(function (b) { return b.status === 'Pending'; }).length;
    var cancelled = bookings.filter(function (b) { return b.status === 'Cancelled'; }).length;
    var totalRev = invoices.reduce(function (s, i) { return s + (Number(i.grandTotal) || 0); }, 0);
    var monthRev = invoices.filter(function (i) { return (i.date || '').startsWith(monthPrefix); })
      .reduce(function (s, i) { return s + (Number(i.grandTotal) || 0); }, 0);

    var stats = [
      { label: 'Total Bookings', value: totalBookings, icon: 'calendar_month', hint: 'All time records' },
      { label: "Today's Bookings", value: todayBookings, icon: 'today', hint: today },
      { label: 'Completed', value: completed, icon: 'check_circle', hint: 'Finished sessions' },
      { label: 'Pending', value: pending, icon: 'hourglass_top', hint: 'Awaiting confirmation' },
      { label: 'Cancelled', value: cancelled, icon: 'cancel', hint: 'Cancelled bookings' },
      { label: 'Total Revenue', value: money(totalRev), icon: 'payments', hint: invoices.length + ' paid invoices' },
      { label: 'Monthly Revenue', value: money(monthRev), icon: 'trending_up', hint: 'Current month' },
      { label: 'Total Services', value: state.services.length, icon: 'content_cut', hint: state.services.filter(function (s) { return s.active; }).length + ' active' },
      { label: 'Total Customers', value: state.customers.length, icon: 'group', hint: 'Registered & walk-ins' }
    ];

    $('dashboard-stats').innerHTML = stats.map(function (st) {
      return '<div class="stat-card">' +
        '<div class="stat-top"><span class="stat-label">' + esc(st.label) + '</span>' +
        '<span class="stat-icon"><span class="material-symbols-outlined" style="font-size:20px">' + st.icon + '</span></span></div>' +
        '<div class="stat-value">' + esc(st.value) + '</div>' +
        '<div class="stat-hint">' + esc(st.hint) + '</div></div>';
    }).join('');

    // Popular services
    var popMap = {};
    bookings.forEach(function (b) {
      popMap[b.serviceName] = (popMap[b.serviceName] || 0) + 1;
    });
    invoices.forEach(function (inv) {
      (inv.items || []).forEach(function (it) {
        popMap[it.name] = (popMap[it.name] || 0) + (it.qty || 1);
      });
    });
    var popList = Object.keys(popMap).map(function (k) { return { name: k, count: popMap[k] }; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, 5);

    $('popular-services-list').innerHTML = popList.length
      ? popList.map(function (p) {
          return '<div class="list-row"><span style="font-weight:600">' + esc(p.name) + '</span>' +
            '<span class="badge badge-confirmed">' + p.count + ' orders</span></div>';
        }).join('')
      : '<div class="empty-state">No service activity yet.</div>';

    // Today's schedule
    var todayList = bookings.filter(function (b) { return b.date === today; });
    $('today-schedule-list').innerHTML = todayList.length
      ? todayList.map(function (b) {
          return '<div class="list-row"><div><div style="font-weight:600">' + esc(b.customerName) + '</div>' +
            '<div style="font-size:12px;color:var(--muted)">' + esc(b.serviceName) + ' · ' + esc(b.time) + '</div></div>' +
            statusBadge(b.status) + '</div>';
        }).join('')
      : '<div class="empty-state"><span class="material-symbols-outlined">event_available</span><div>No appointments scheduled today.</div></div>';

    // Recent activities
    $('recent-activities-list').innerHTML = (state.activities || []).slice(0, 5).map(function (a) {
      return '<div class="list-row"><div style="font-size:13.5px">' + esc(a.text) + '</div>' +
        '<span class="mono" style="color:var(--muted);white-space:nowrap">' + esc(a.time) + '</span></div>';
    }).join('') || '<div class="empty-state">No recent activity.</div>';

    // Recent bookings table
    $('recent-bookings-tbody').innerHTML = bookings.slice(0, 5).map(function (b) {
      return '<tr>' +
        '<td class="mono">' + esc(b.id) + '</td>' +
        '<td style="font-weight:600">' + esc(b.customerName) + '</td>' +
        '<td>' + esc(b.serviceName) + '</td>' +
        '<td class="mono">' + esc(b.date) + ' · ' + esc(b.time) + '</td>' +
        '<td class="mono">' + money(b.price) + '</td>' +
        '<td>' + statusBadge(b.status) + '</td></tr>';
    }).join('');

    // Charts
    renderDashboardCharts();
  }

  function renderDashboardCharts() {
    if (typeof window.Chart === 'undefined') return;
    var labels7 = [];
    var rev7 = [];
    var bk7 = [];
    for (var i = 6; i >= 0; i--) {
      var d = Store.daysAgoISO(i);
      labels7.push(d.slice(5));
      rev7.push(state.invoices.filter(function (inv) { return inv.date === d; })
        .reduce(function (s, inv) { return s + (Number(inv.grandTotal) || 0); }, 0));
      bk7.push(state.bookings.filter(function (b) { return b.date === d; }).length);
    }

    destroyChart('revenue');
    charts.revenue = new Chart($('chart-revenue'), {
      type: 'line',
      data: {
        labels: labels7,
        datasets: [{
          label: 'Revenue (' + (state.settings.currency || '₹') + ')',
          data: rev7,
          borderColor: '#8C4A5D',
          backgroundColor: 'rgba(255, 224, 231, 0.55)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.38,
          pointBackgroundColor: '#1E1E1E',
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });

    destroyChart('weekly');
    charts.weekly = new Chart($('chart-weekly'), {
      type: 'bar',
      data: {
        labels: labels7,
        datasets: [{
          label: 'Bookings',
          data: bk7,
          backgroundColor: '#D98B9F',
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });

    var statusCounts = ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map(function (st) {
      return state.bookings.filter(function (b) { return b.status === st; }).length;
    });
    destroyChart('status');
    charts.status = new Chart($('chart-status'), {
      type: 'doughnut',
      data: {
        labels: ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'],
        datasets: [{
          data: statusCounts,
          backgroundColor: ['#FCD34D', '#FFE0E7', '#93C5FD', '#86EFAC', '#FCA5A5'],
          borderColor: '#FFFFFF',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  // ========================================================================
  // 2. BOOKING MANAGEMENT
  // ========================================================================
  function populateBookingServiceFilter() {
    var sel = $('bk-service');
    var cur = sel.value;
    sel.innerHTML = '<option value="all">All Services</option>' +
      state.services.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
      }).join('');
    sel.value = cur || 'all';
  }

  function renderBookings() {
    populateBookingServiceFilter();
    var q = ($('bk-search').value || '').toLowerCase();
    var date = $('bk-date').value;
    var status = $('bk-status').value;
    var srv = $('bk-service').value;

    var list = state.bookings.filter(function (b) {
      if (q && (b.id + ' ' + b.customerName + ' ' + b.phone).toLowerCase().indexOf(q) === -1) return false;
      if (date && b.date !== date) return false;
      if (status !== 'all' && b.status !== status) return false;
      if (srv !== 'all' && b.serviceId !== srv) return false;
      return true;
    });

    $('bookings-tbody').innerHTML = list.length ? list.map(function (b) {
      return '<tr>' +
        '<td class="mono">' + esc(b.id) + '</td>' +
        '<td style="font-weight:600">' + esc(b.customerName) + '</td>' +
        '<td class="mono">' + esc(b.phone) + '</td>' +
        '<td>' + esc(b.serviceName) + '</td>' +
        '<td class="mono">' + esc(b.date) + '<br><span style="color:var(--muted)">' + esc(b.time) + '</span></td>' +
        '<td class="mono">' + money(b.price) + '</td>' +
        '<td>' +
          '<select class="select" style="padding:5px 8px;font-size:12px" data-bk-status-id="' + esc(b.id) + '">' +
            ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map(function (st) {
              return '<option value="' + st + '"' + (b.status === st ? ' selected' : '') + '>' + st + '</option>';
            }).join('') +
          '</select>' +
        '</td>' +
        '<td><div style="display:flex;gap:6px">' +
          '<button type="button" class="btn btn-outline btn-icon" title="View details" data-bk-view="' + esc(b.id) + '"><span class="material-symbols-outlined" style="font-size:17px">visibility</span></button>' +
          '<button type="button" class="btn btn-pink btn-icon" title="Send to POS Bill" data-bk-pos="' + esc(b.id) + '"><span class="material-symbols-outlined" style="font-size:17px">point_of_sale</span></button>' +
          (b.status !== 'Cancelled'
            ? '<button type="button" class="btn btn-danger btn-icon" title="Cancel booking" data-bk-cancel="' + esc(b.id) + '"><span class="material-symbols-outlined" style="font-size:17px">close</span></button>'
            : '') +
        '</div></td></tr>';
    }).join('') : '<tr><td colspan="8" class="empty-state">No bookings match your filters.</td></tr>';
  }

  ['bk-search', 'bk-date', 'bk-status', 'bk-service'].forEach(function (id) {
    $(id).addEventListener('input', renderBookings);
    $(id).addEventListener('change', renderBookings);
  });
  $('bk-clear').addEventListener('click', function () {
    $('bk-search').value = '';
    $('bk-date').value = '';
    $('bk-status').value = 'all';
    $('bk-service').value = 'all';
    renderBookings();
  });

  $('bookings-tbody').addEventListener('change', function (e) {
    var sel = e.target.closest('[data-bk-status-id]');
    if (!sel) return;
    var id = sel.getAttribute('data-bk-status-id');
    var bk = state.bookings.find(function (b) { return b.id === id; });
    if (bk) {
      bk.status = sel.value;
      Store.pushActivity(state, 'Booking ' + id + ' marked as ' + sel.value);
      persist('Booking ' + id + ' updated to ' + sel.value);
      renderBookings();
    }
  });

  $('bookings-tbody').addEventListener('click', function (e) {
    var viewBtn = e.target.closest('[data-bk-view]');
    if (viewBtn) { showBookingDetails(viewBtn.getAttribute('data-bk-view')); return; }
    var cancelBtn = e.target.closest('[data-bk-cancel]');
    if (cancelBtn) {
      var cid = cancelBtn.getAttribute('data-bk-cancel');
      if (confirm('Cancel booking ' + cid + '? Record will be kept in Booking History.')) {
        var bk = state.bookings.find(function (b) { return b.id === cid; });
        if (bk) {
          bk.status = 'Cancelled';
          Store.pushActivity(state, 'Booking ' + cid + ' cancelled');
          persist('Booking ' + cid + ' cancelled');
          renderBookings();
        }
      }
      return;
    }
    var posBtn = e.target.closest('[data-bk-pos]');
    if (posBtn) {
      var bid = posBtn.getAttribute('data-bk-pos');
      switchView('pos');
      loadBookingIntoPOS(bid);
    }
  });

  function showBookingDetails(id) {
    var b = state.bookings.find(function (x) { return x.id === id; });
    if (!b) return;
    $('modal-details-title').textContent = 'Booking ' + b.id;
    $('modal-details-body').innerHTML =
      '<div class="form-grid">' +
        '<div><span class="form-label">Customer</span><div style="font-weight:600;margin-top:4px">' + esc(b.customerName) + '</div></div>' +
        '<div><span class="form-label">Phone</span><div class="mono" style="margin-top:4px">' + esc(b.phone) + '</div></div>' +
        '<div><span class="form-label">Service</span><div style="font-weight:600;margin-top:4px">' + esc(b.serviceName) + '</div></div>' +
        '<div><span class="form-label">Price</span><div class="mono" style="margin-top:4px">' + money(b.price) + '</div></div>' +
        '<div><span class="form-label">Appointment</span><div class="mono" style="margin-top:4px">' + esc(b.date) + ' · ' + esc(b.time) + '</div></div>' +
        '<div><span class="form-label">Booked On</span><div class="mono" style="margin-top:4px">' + esc(b.bookingDate || b.date) + '</div></div>' +
        '<div><span class="form-label">Status</span><div style="margin-top:6px">' + statusBadge(b.status) + '</div></div>' +
      '</div>';
    openModal('modal-details');
  }

  $('add-booking-btn').addEventListener('click', function () {
    $('nb-service').innerHTML = state.services.filter(function (s) { return s.active; }).map(function (s) {
      var pr = Store.getServicePricing(s, state.discounts);
      return '<option value="' + esc(s.id) + '">' + esc(s.name) + ' — ' + money(pr.finalPrice) + '</option>';
    }).join('');
    $('nb-date').value = Store.todayISO();
    $('nb-time').value = '11:00 AM';
    $('nb-name').value = '';
    $('nb-phone').value = '';
    $('nb-status').value = 'Confirmed';
    openModal('modal-booking');
  });

  $('booking-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var srv = state.services.find(function (s) { return s.id === $('nb-service').value; });
    if (!srv) return;
    var pr = Store.getServicePricing(srv, state.discounts);
    var newId = 'BK-' + (1001 + state.bookings.length + Math.floor(Math.random() * 10));
    var name = $('nb-name').value.trim();
    var phone = $('nb-phone').value.trim();

    state.bookings.unshift({
      id: newId,
      customerName: name,
      phone: phone,
      serviceId: srv.id,
      serviceName: srv.name,
      date: $('nb-date').value,
      time: $('nb-time').value.trim(),
      price: pr.finalPrice,
      bookingDate: Store.todayISO(),
      status: $('nb-status').value
    });

    // Auto-add customer if not present
    var exists = state.customers.some(function (c) { return c.phone.replace(/\D/g, '') === phone.replace(/\D/g, ''); });
    if (!exists) {
      state.customers.unshift({ id: 'cus-' + Date.now(), name: name, phone: phone, email: '', lastVisit: $('nb-date').value });
    }

    Store.pushActivity(state, 'New booking ' + newId + ' created for ' + name);
    persist('Booking ' + newId + ' created');
    closeModal('modal-booking');
    renderBookings();
  });

  // ========================================================================
  // 3. BOOKING HISTORY
  // ========================================================================
  function renderHistory() {
    var q = ($('hist-search').value || '').toLowerCase();
    var date = $('hist-date').value;
    var status = $('hist-status').value;

    var list = state.bookings.filter(function (b) {
      if (q && (b.id + ' ' + b.customerName).toLowerCase().indexOf(q) === -1) return false;
      if (date && b.date !== date) return false;
      if (status !== 'all' && b.status !== status) return false;
      return true;
    });

    var completedRev = list.filter(function (b) { return b.status === 'Completed'; })
      .reduce(function (s, b) { return s + (Number(b.price) || 0); }, 0);
    var completedCount = list.filter(function (b) { return b.status === 'Completed'; }).length;
    var cancelledCount = list.filter(function (b) { return b.status === 'Cancelled'; }).length;

    $('history-summary-stats').innerHTML =
      '<div class="stat-card"><div class="stat-label">Matching Records</div><div class="stat-value">' + list.length + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">Completed</div><div class="stat-value">' + completedCount + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">Cancelled</div><div class="stat-value">' + cancelledCount + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">Completed Revenue</div><div class="stat-value">' + money(completedRev) + '</div></div>';

    $('history-tbody').innerHTML = list.length ? list.map(function (b) {
      return '<tr>' +
        '<td class="mono">' + esc(b.id) + '</td>' +
        '<td style="font-weight:600">' + esc(b.customerName) + '</td>' +
        '<td>' + esc(b.serviceName) + '</td>' +
        '<td class="mono">' + esc(b.date) + ' · ' + esc(b.time) + '</td>' +
        '<td class="mono">' + esc(b.bookingDate || b.date) + '</td>' +
        '<td class="mono">' + money(b.price) + '</td>' +
        '<td>' + statusBadge(b.status) + '</td>' +
        '<td><button type="button" class="btn btn-outline btn-sm" data-hist-view="' + esc(b.id) + '">View</button></td></tr>';
    }).join('') : '<tr><td colspan="8" class="empty-state">No booking history records found.</td></tr>';
  }

  ['hist-search', 'hist-date', 'hist-status'].forEach(function (id) {
    $(id).addEventListener('input', renderHistory);
    $(id).addEventListener('change', renderHistory);
  });
  $('hist-clear').addEventListener('click', function () {
    $('hist-search').value = '';
    $('hist-date').value = '';
    $('hist-status').value = 'all';
    renderHistory();
  });
  $('history-tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-hist-view]');
    if (btn) showBookingDetails(btn.getAttribute('data-hist-view'));
  });

  // ========================================================================
  // 4. SERVICE MANAGEMENT
  // ========================================================================
  function renderServices() {
    var cats = Array.from(new Set(state.services.map(function (s) { return s.category; })));
    var catSel = $('srv-category-filter');
    var curCat = catSel.value;
    catSel.innerHTML = '<option value="all">All Categories</option>' +
      cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
    catSel.value = curCat || 'all';

    var q = ($('srv-search').value || '').toLowerCase();
    var status = $('srv-status-filter').value;

    var list = state.services.filter(function (s) {
      if (q && (s.name + ' ' + s.category + ' ' + s.description).toLowerCase().indexOf(q) === -1) return false;
      if (catSel.value !== 'all' && s.category !== catSel.value) return false;
      if (status === 'active' && !s.active) return false;
      if (status === 'inactive' && s.active) return false;
      return true;
    });

    $('services-grid').innerHTML = list.length ? list.map(function (s) {
      var pr = Store.getServicePricing(s, state.discounts);
      var priceHtml = pr.discountAmount > 0
        ? '<span class="price-strike">' + money(pr.originalPrice) + '</span><span class="price-final">' + money(pr.finalPrice) + '</span>'
        : '<span class="price-final">' + money(pr.originalPrice) + '</span>';

      return '<article class="service-card">' +
        '<img src="' + esc(s.image || 'images/image_3.png') + '" alt="' + esc(s.name) + '" class="service-card-img">' +
        '<div class="service-card-body">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
            '<span class="badge badge-confirmed" style="font-size:10.5px">' + esc(s.category) + '</span>' +
            '<span class="badge ' + (s.active ? 'badge-completed' : 'badge-inactive') + '">' + (s.active ? 'Active' : 'Inactive') + '</span>' +
          '</div>' +
          '<h3 style="margin:4px 0 0;font-family:\'Playfair Display\',serif;font-size:19px">' + esc(s.name) + '</h3>' +
          '<p style="margin:0;font-size:13px;color:var(--muted);flex:1">' + esc(s.description) + '</p>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px">' +
            '<div>' + priceHtml + '</div>' +
            '<span class="mono" style="color:var(--muted)">' + esc(s.duration) + ' min</span>' +
          '</div>' +
        '</div>' +
        '<div class="service-card-foot">' +
          '<button type="button" class="btn btn-outline btn-sm" data-srv-toggle="' + esc(s.id) + '">' + (s.active ? 'Deactivate' : 'Activate') + '</button>' +
          '<div style="display:flex;gap:6px">' +
            '<button type="button" class="btn btn-pink btn-icon" title="Edit" data-srv-edit="' + esc(s.id) + '"><span class="material-symbols-outlined" style="font-size:17px">edit</span></button>' +
            '<button type="button" class="btn btn-danger btn-icon" title="Delete" data-srv-del="' + esc(s.id) + '"><span class="material-symbols-outlined" style="font-size:17px">delete</span></button>' +
          '</div>' +
        '</div></article>';
    }).join('') : '<div class="card empty-state" style="grid-column:1/-1">No services match your search.</div>';
  }

  ['srv-search', 'srv-category-filter', 'srv-status-filter'].forEach(function (id) {
    $(id).addEventListener('input', renderServices);
    $(id).addEventListener('change', renderServices);
  });

  $('srv-img-file').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () { pendingServiceImageData = reader.result; };
    reader.readAsDataURL(file);
  });

  $('add-service-btn').addEventListener('click', function () {
    $('modal-service-title').textContent = 'Add New Service';
    $('service-form').reset();
    $('srv-id').value = '';
    $('srv-active').checked = true;
    pendingServiceImageData = '';
    openModal('modal-service');
  });

  $('services-grid').addEventListener('click', function (e) {
    var editBtn = e.target.closest('[data-srv-edit]');
    if (editBtn) {
      var s = state.services.find(function (x) { return x.id === editBtn.getAttribute('data-srv-edit'); });
      if (!s) return;
      $('modal-service-title').textContent = 'Edit Service';
      $('srv-id').value = s.id;
      $('srv-name').value = s.name;
      $('srv-category').value = s.category;
      $('srv-price').value = s.price;
      $('srv-duration').value = s.duration;
      $('srv-desc').value = s.description;
      $('srv-img-preset').value = (s.image && s.image.startsWith('images/')) ? s.image : 'images/image_3.png';
      $('srv-active').checked = !!s.active;
      pendingServiceImageData = (s.image && s.image.startsWith('data:')) ? s.image : '';
      openModal('modal-service');
      return;
    }
    var togBtn = e.target.closest('[data-srv-toggle]');
    if (togBtn) {
      var ts = state.services.find(function (x) { return x.id === togBtn.getAttribute('data-srv-toggle'); });
      if (ts) {
        ts.active = !ts.active;
        persist(ts.name + ' marked ' + (ts.active ? 'Active' : 'Inactive'));
        renderServices();
      }
      return;
    }
    var delBtn = e.target.closest('[data-srv-del]');
    if (delBtn) {
      var did = delBtn.getAttribute('data-srv-del');
      var ds = state.services.find(function (x) { return x.id === did; });
      if (ds && confirm('Delete service "' + ds.name + '"?')) {
        state.services = state.services.filter(function (x) { return x.id !== did; });
        Store.pushActivity(state, 'Deleted service "' + ds.name + '"');
        persist('Service deleted');
        renderServices();
      }
    }
  });

  $('service-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = $('srv-id').value;
    var payload = {
      id: id || 'srv-' + Date.now(),
      name: $('srv-name').value.trim(),
      category: $('srv-category').value,
      price: Math.max(0, Number($('srv-price').value) || 0),
      duration: Math.max(5, Number($('srv-duration').value) || 30),
      description: $('srv-desc').value.trim(),
      image: pendingServiceImageData || $('srv-img-preset').value,
      active: $('srv-active').checked
    };
    if (id) {
      var idx = state.services.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) state.services[idx] = payload;
      Store.pushActivity(state, 'Updated service "' + payload.name + '"');
      persist('Service updated');
    } else {
      state.services.unshift(payload);
      Store.pushActivity(state, 'Added new service "' + payload.name + '"');
      persist('Service added');
    }
    closeModal('modal-service');
    renderServices();
  });

  // ========================================================================
  // 5. DISCOUNT MANAGEMENT
  // ========================================================================
  function discountRow(d) {
    var srv = state.services.find(function (s) { return s.id === d.serviceId; });
    var srvName = d.serviceId === 'all' ? 'All Services' : (srv ? srv.name : 'Removed Service');
    var offerLabel = d.type === 'percent' ? d.value + '% OFF' : money(d.value) + ' OFF';
    var calcHtml = '—';
    if (srv) {
      var finalP = d.type === 'percent'
        ? Math.round(srv.price * (1 - Math.min(100, d.value) / 100))
        : Math.max(0, Math.round(srv.price - d.value));
      calcHtml = '<span class="price-strike">' + money(srv.price) + '</span><span class="price-final">' + money(finalP) + '</span>';
    }
    var expired = Store.isDiscountExpired(d);
    var activeNow = Store.isDiscountActiveNow(d);
    var badge = expired
      ? '<span class="badge badge-cancelled">Expired</span>'
      : (activeNow ? '<span class="badge badge-completed">Active</span>' : '<span class="badge badge-inactive">Inactive</span>');

    return '<tr>' +
      '<td style="font-weight:600">' + esc(d.name) + '</td>' +
      '<td>' + esc(srvName) + '</td>' +
      '<td><span class="badge badge-confirmed">' + esc(offerLabel) + '</span></td>' +
      '<td>' + calcHtml + '</td>' +
      '<td class="mono">' + esc(d.startDate) + ' → ' + esc(d.expiryDate) + '</td>' +
      '<td>' + badge + '</td>' +
      '<td><div style="display:flex;gap:6px">' +
        '<button type="button" class="btn btn-outline btn-sm" data-dsc-toggle="' + esc(d.id) + '">' + (d.active ? 'Disable' : 'Enable') + '</button>' +
        '<button type="button" class="btn btn-pink btn-icon" data-dsc-edit="' + esc(d.id) + '"><span class="material-symbols-outlined" style="font-size:17px">edit</span></button>' +
        '<button type="button" class="btn btn-danger btn-icon" data-dsc-del="' + esc(d.id) + '"><span class="material-symbols-outlined" style="font-size:17px">delete</span></button>' +
      '</div></td></tr>';
  }

  function renderDiscounts() {
    var active = state.discounts.filter(function (d) { return Store.isDiscountActiveNow(d); });
    var other = state.discounts.filter(function (d) { return !Store.isDiscountActiveNow(d); });
    $('active-discounts-tbody').innerHTML = active.length
      ? active.map(discountRow).join('')
      : '<tr><td colspan="7" class="empty-state">No active discounts right now.</td></tr>';
    $('inactive-discounts-tbody').innerHTML = other.length
      ? other.map(discountRow).join('')
      : '<tr><td colspan="7" class="empty-state">No expired or inactive discounts.</td></tr>';
  }

  function populateDiscountServiceSelect() {
    $('dsc-service').innerHTML = '<option value="all">All Services</option>' +
      state.services.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + ' (' + money(s.price) + ')</option>';
      }).join('');
  }

  function updateDiscountPreview() {
    var srv = state.services.find(function (s) { return s.id === $('dsc-service').value; });
    var type = $('dsc-type').value;
    var val = Number($('dsc-value').value) || 0;
    if (!srv) {
      $('dsc-live-preview').textContent = 'Applies ' + (type === 'percent' ? val + '%' : money(val)) + ' off eligible services during the selected date range.';
      return;
    }
    var finalP = type === 'percent'
      ? Math.round(srv.price * (1 - Math.min(100, val) / 100))
      : Math.max(0, Math.round(srv.price - val));
    $('dsc-live-preview').innerHTML = '<strong>Preview:</strong> ' + esc(srv.name) + ' — <span class="price-strike">' + money(srv.price) + '</span> → <span class="price-final">' + money(finalP) + '</span>';
  }

  ['dsc-type', 'dsc-value', 'dsc-service'].forEach(function (id) {
    $(id).addEventListener('input', updateDiscountPreview);
    $(id).addEventListener('change', updateDiscountPreview);
  });

  $('add-discount-btn').addEventListener('click', function () {
    populateDiscountServiceSelect();
    $('discount-form').reset();
    $('modal-discount-title').textContent = 'Create Discount';
    $('dsc-id').value = '';
    $('dsc-start').value = Store.todayISO();
    var exp = new Date(); exp.setDate(exp.getDate() + 14);
    $('dsc-expiry').value = exp.toISOString().split('T')[0];
    $('dsc-active').checked = true;
    updateDiscountPreview();
    openModal('modal-discount');
  });

  $('view-discounts').addEventListener('click', function (e) {
    var tgl = e.target.closest('[data-dsc-toggle]');
    if (tgl) {
      var d = state.discounts.find(function (x) { return x.id === tgl.getAttribute('data-dsc-toggle'); });
      if (d) {
        d.active = !d.active;
        persist('Discount ' + (d.active ? 'activated' : 'disabled'));
        renderDiscounts();
      }
      return;
    }
    var edt = e.target.closest('[data-dsc-edit]');
    if (edt) {
      var ed = state.discounts.find(function (x) { return x.id === edt.getAttribute('data-dsc-edit'); });
      if (!ed) return;
      populateDiscountServiceSelect();
      $('modal-discount-title').textContent = 'Edit Discount';
      $('dsc-id').value = ed.id;
      $('dsc-name').value = ed.name;
      $('dsc-type').value = ed.type;
      $('dsc-value').value = ed.value;
      $('dsc-service').value = ed.serviceId;
      $('dsc-start').value = ed.startDate;
      $('dsc-expiry').value = ed.expiryDate;
      $('dsc-active').checked = !!ed.active;
      updateDiscountPreview();
      openModal('modal-discount');
      return;
    }
    var del = e.target.closest('[data-dsc-del]');
    if (del) {
      var did = del.getAttribute('data-dsc-del');
      if (confirm('Delete this discount permanently?')) {
        state.discounts = state.discounts.filter(function (x) { return x.id !== did; });
        persist('Discount deleted');
        renderDiscounts();
      }
    }
  });

  $('discount-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = $('dsc-id').value;
    var payload = {
      id: id || 'dsc-' + Date.now(),
      name: $('dsc-name').value.trim(),
      type: $('dsc-type').value,
      value: Math.max(1, Number($('dsc-value').value) || 0),
      serviceId: $('dsc-service').value,
      startDate: $('dsc-start').value,
      expiryDate: $('dsc-expiry').value,
      active: $('dsc-active').checked
    };
    if (payload.expiryDate < payload.startDate) {
      showToast('Expiry date must be after start date');
      return;
    }
    if (id) {
      var idx = state.discounts.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) state.discounts[idx] = payload;
      persist('Discount updated');
    } else {
      state.discounts.unshift(payload);
      Store.pushActivity(state, 'Created discount "' + payload.name + '"');
      persist('Discount created');
    }
    closeModal('modal-discount');
    renderDiscounts();
  });

  // ========================================================================
  // 6. POS BILLING SYSTEM
  // ========================================================================
  function nextInvoiceNo() {
    var prefix = (state.settings.invoicePrefix || 'AS').toUpperCase();
    var yr = new Date().getFullYear();
    var seq = (Number(state.settings.invoiceSeq) || 0) + 1;
    return prefix + '-' + yr + '-' + String(seq).padStart(4, '0');
  }

  function renderPOS() {
    $('pos-invoice-preview').textContent = 'Next Invoice: ' + nextInvoiceNo();

    // Populate bookings dropdown
    var bSel = $('pos-booking-select');
    bSel.innerHTML = '<option value="">— Walk-in Customer —</option>' +
      state.bookings.filter(function (b) { return b.status !== 'Cancelled'; }).map(function (b) {
        return '<option value="' + esc(b.id) + '">' + esc(b.id) + ' · ' + esc(b.customerName) + ' (' + esc(b.serviceName) + ')</option>';
      }).join('');

    // Left: Active services grid
    var q = ($('pos-search').value || '').toLowerCase();
    var activeSvcs = state.services.filter(function (s) {
      return s.active && (!q || (s.name + ' ' + s.category).toLowerCase().indexOf(q) !== -1);
    });
    $('pos-services-grid').innerHTML = activeSvcs.map(function (s) {
      var pr = Store.getServicePricing(s, state.discounts);
      return '<button type="button" class="pos-item-card" data-pos-add="' + esc(s.id) + '">' +
        '<img src="' + esc(s.image || 'images/image_3.png') + '" alt="' + esc(s.name) + '">' +
        '<div style="font-weight:600;font-size:13.5px;color:var(--ink)">' + esc(s.name) + '</div>' +
        '<div>' +
          (pr.discountAmount > 0 ? '<span class="price-strike">' + money(pr.originalPrice) + '</span>' : '') +
          '<span class="price-final">' + money(pr.finalPrice) + '</span>' +
        '</div></button>';
    }).join('');

    renderPOSCart();
    renderPOSInvoices();
  }

  function renderPOSCart() {
    var box = $('pos-cart-items');
    if (!posCart.length) {
      box.innerHTML = '<div class="empty-state" style="padding:20px">Click a service on the left to add it to the bill.</div>';
    } else {
      box.innerHTML = posCart.map(function (item) {
        var lineOrig = item.price * item.qty;
        var lineDisc = item.discount * item.qty;
        return '<div class="cart-item">' +
          '<div style="min-width:0;flex:1">' +
            '<div style="font-weight:600;font-size:13.5px">' + esc(item.name) + '</div>' +
            '<div class="mono" style="color:var(--muted)">' + money(item.price) + (item.discount > 0 ? ' (-' + money(item.discount) + ')' : '') + '</div>' +
          '</div>' +
          '<div class="qty-control">' +
            '<button type="button" data-cart-dec="' + esc(item.serviceId) + '">−</button>' +
            '<span>' + item.qty + '</span>' +
            '<button type="button" data-cart-inc="' + esc(item.serviceId) + '">+</button>' +
          '</div>' +
          '<div class="mono" style="min-width:66px;text-align:right;font-weight:600">' + money(lineOrig - lineDisc) + '</div>' +
          '<button type="button" class="btn btn-danger btn-icon" style="width:28px;height:28px" data-cart-rm="' + esc(item.serviceId) + '"><span class="material-symbols-outlined" style="font-size:15px">close</span></button>' +
        '</div>';
      }).join('');
    }

    var subtotal = posCart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var svcDiscount = posCart.reduce(function (s, i) { return s + i.discount * i.qty; }, 0);
    var extra = Math.max(0, Number($('pos-extra-discount').value) || 0);
    var grand = Math.max(0, subtotal - svcDiscount - extra);

    $('pos-subtotal').textContent = money(subtotal);
    $('pos-svc-discount').textContent = '-' + money(svcDiscount);
    $('pos-extra-discount-disp').textContent = '-' + money(extra);
    $('pos-grand-total').textContent = money(grand);
  }

  function addServiceToCart(serviceId) {
    var srv = state.services.find(function (s) { return s.id === serviceId; });
    if (!srv) return;
    var pr = Store.getServicePricing(srv, state.discounts);
    var existing = posCart.find(function (i) { return i.serviceId === srv.id; });
    if (existing) {
      existing.qty += 1;
    } else {
      posCart.push({
        serviceId: srv.id,
        name: srv.name,
        qty: 1,
        price: pr.originalPrice,
        discount: pr.discountAmount
      });
    }
    renderPOSCart();
  }

  function loadBookingIntoPOS(bookingId) {
    var b = state.bookings.find(function (x) { return x.id === bookingId; });
    if (!b) return;
    $('pos-customer-name').value = b.customerName;
    $('pos-customer-phone').value = b.phone;
    posCart = [];
    if (b.serviceId) addServiceToCart(b.serviceId);
  }

  $('pos-search').addEventListener('input', renderPOS);
  $('pos-extra-discount').addEventListener('input', renderPOSCart);
  $('pos-booking-select').addEventListener('change', function () {
    if (this.value) loadBookingIntoPOS(this.value);
  });
  $('pos-services-grid').addEventListener('click', function (e) {
    var card = e.target.closest('[data-pos-add]');
    if (card) addServiceToCart(card.getAttribute('data-pos-add'));
  });
  $('pos-cart-items').addEventListener('click', function (e) {
    var inc = e.target.closest('[data-cart-inc]');
    if (inc) {
      var ii = posCart.find(function (i) { return i.serviceId === inc.getAttribute('data-cart-inc'); });
      if (ii) ii.qty += 1;
      renderPOSCart();
      return;
    }
    var dec = e.target.closest('[data-cart-dec]');
    if (dec) {
      var id = dec.getAttribute('data-cart-dec');
      var di = posCart.find(function (i) { return i.serviceId === id; });
      if (di) {
        di.qty -= 1;
        if (di.qty <= 0) posCart = posCart.filter(function (i) { return i.serviceId !== id; });
      }
      renderPOSCart();
      return;
    }
    var rm = e.target.closest('[data-cart-rm]');
    if (rm) {
      posCart = posCart.filter(function (i) { return i.serviceId !== rm.getAttribute('data-cart-rm'); });
      renderPOSCart();
    }
  });
  $('pos-clear-cart').addEventListener('click', function () {
    posCart = [];
    $('pos-extra-discount').value = 0;
    $('pos-customer-name').value = '';
    $('pos-customer-phone').value = '';
    $('pos-booking-select').value = '';
    renderPOSCart();
  });

  document.querySelectorAll('.pay-btn[data-pay]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      posPayment = btn.getAttribute('data-pay');
      document.querySelectorAll('.pay-btn').forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
    });
  });

  $('pos-generate-btn').addEventListener('click', function () {
    if (!posCart.length) {
      showToast('Please add at least one service to the bill');
      return;
    }
    var subtotal = posCart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var svcDiscount = posCart.reduce(function (s, i) { return s + i.discount * i.qty; }, 0);
    var extraDiscount = Math.max(0, Number($('pos-extra-discount').value) || 0);
    var grandTotal = Math.max(0, subtotal - svcDiscount - extraDiscount);

    var invNo = nextInvoiceNo();
    state.settings.invoiceSeq = (Number(state.settings.invoiceSeq) || 0) + 1;

    var inv = {
      invoiceNo: invNo,
      date: Store.todayISO(),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      customerName: $('pos-customer-name').value.trim() || 'Walk-in Guest',
      phone: $('pos-customer-phone').value.trim() || '—',
      items: posCart.map(function (i) {
        return { name: i.name, qty: i.qty, price: i.price, discount: i.discount * i.qty, total: (i.price - i.discount) * i.qty };
      }),
      subtotal: subtotal,
      serviceDiscount: svcDiscount,
      extraDiscount: extraDiscount,
      totalDiscount: svcDiscount + extraDiscount,
      grandTotal: grandTotal,
      paymentMethod: posPayment,
      paymentStatus: 'Paid'
    };

    state.invoices.unshift(inv);

    // Mark linked booking completed if selected
    var linkedBkId = $('pos-booking-select').value;
    if (linkedBkId) {
      var bk = state.bookings.find(function (b) { return b.id === linkedBkId; });
      if (bk) bk.status = 'Completed';
    }

    // Update customer lastVisit
    if (inv.phone && inv.phone !== '—') {
      var match = state.customers.find(function (c) {
        return c.phone.replace(/\D/g, '') === inv.phone.replace(/\D/g, '');
      });
      if (match) match.lastVisit = inv.date;
      else state.customers.unshift({ id: 'cus-' + Date.now(), name: inv.customerName, phone: inv.phone, email: '', lastVisit: inv.date });
    }

    Store.pushActivity(state, 'Invoice ' + invNo + ' generated for ' + inv.customerName + ' (' + money(grandTotal) + ')');
    persist('Invoice ' + invNo + ' generated');

    posCart = [];
    $('pos-extra-discount').value = 0;
    $('pos-customer-name').value = '';
    $('pos-customer-phone').value = '';
    $('pos-booking-select').value = '';
    renderPOS();
    openInvoiceModal(inv);
  });

  function renderPOSInvoices() {
    $('pos-invoices-tbody').innerHTML = state.invoices.length ? state.invoices.map(function (inv) {
      return '<tr>' +
        '<td class="mono" style="font-weight:600">' + esc(inv.invoiceNo) + '</td>' +
        '<td class="mono">' + esc(inv.date) + ' · ' + esc(inv.time) + '</td>' +
        '<td>' + esc(inv.customerName) + '</td>' +
        '<td>' + (inv.items || []).map(function (i) { return esc(i.name) + ' ×' + i.qty; }).join(', ') + '</td>' +
        '<td><span class="badge badge-confirmed">' + esc(inv.paymentMethod) + '</span></td>' +
        '<td class="mono" style="font-weight:600">' + money(inv.grandTotal) + '</td>' +
        '<td><button type="button" class="btn btn-outline btn-sm" data-inv-open="' + esc(inv.invoiceNo) + '">Preview / Print</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="empty-state">No invoices generated yet.</td></tr>';
  }

  $('pos-invoices-tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-inv-open]');
    if (!btn) return;
    var inv = state.invoices.find(function (i) { return i.invoiceNo === btn.getAttribute('data-inv-open'); });
    if (inv) openInvoiceModal(inv);
  });

  function openInvoiceModal(inv) {
    var s = state.settings;
    var logoHtml = s.logoDataUrl
      ? '<img src="' + s.logoDataUrl + '" alt="Logo" style="width:44px;height:44px;border-radius:9999px;object-fit:cover">'
      : '<div style="width:44px;height:44px;border-radius:9999px;background:#1E1E1E;color:#FFF;display:flex;align-items:center;justify-content:center;font-weight:700">AS</div>';

    $('invoice-print-zone').innerHTML =
      '<div class="invoice-brand-bar">' +
        '<div style="display:flex;align-items:center;gap:12px">' + logoHtml +
          '<div><h2 style="margin:0;font-family:\'Playfair Display\',serif;font-size:22px">' + esc(s.salonName) + '</h2>' +
          '<p style="margin:2px 0 0;font-size:12px;color:#777">' + esc(s.address) + '</p>' +
          '<p style="margin:2px 0 0;font-size:12px;color:#777">' + esc(s.phone) + (s.email ? ' · ' + esc(s.email) : '') + '</p></div>' +
        '</div>' +
        '<div style="text-align:right">' +
          '<div style="font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:#8C4A5D;font-weight:700">Invoice</div>' +
          '<div class="mono" style="font-size:16px;font-weight:600;margin-top:2px">' + esc(inv.invoiceNo) + '</div>' +
          '<span class="badge badge-completed" style="margin-top:6px">' + esc(inv.paymentStatus) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="invoice-meta-grid">' +
        '<div><strong>Billed To:</strong><br>' + esc(inv.customerName) + '<br><span class="mono">' + esc(inv.phone) + '</span></div>' +
        '<div style="text-align:right"><strong>Date &amp; Time:</strong><br>' + esc(inv.date) + ' · ' + esc(inv.time) + '<br><strong>Payment:</strong> ' + esc(inv.paymentMethod) + '</div>' +
      '</div>' +
      '<table style="min-width:0;margin-bottom:20px"><thead><tr><th>Service</th><th>Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Discount</th><th style="text-align:right">Total</th></tr></thead><tbody>' +
        inv.items.map(function (it) {
          return '<tr><td>' + esc(it.name) + '</td><td class="mono">' + it.qty + '</td>' +
            '<td class="mono" style="text-align:right">' + money(it.price * it.qty) + '</td>' +
            '<td class="mono" style="text-align:right">-' + money(it.discount || 0) + '</td>' +
            '<td class="mono" style="text-align:right;font-weight:600">' + money(it.total) + '</td></tr>';
        }).join('') +
      '</tbody></table>' +
      '<div style="max-width:290px;margin-left:auto">' +
        '<div class="summary-row"><span>Subtotal</span><span class="mono">' + money(inv.subtotal) + '</span></div>' +
        '<div class="summary-row"><span>Discount</span><span class="mono">-' + money(inv.totalDiscount) + '</span></div>' +
        '<div class="summary-row summary-total"><span>Grand Total</span><span class="mono">' + money(inv.grandTotal) + '</span></div>' +
      '</div>' +
      '<p style="margin:24px 0 0;padding-top:14px;border-top:1px solid var(--border);font-size:12px;color:#777;text-align:center">' + esc(s.invoiceFooter || 'Thank you for visiting!') + '</p>';

    openModal('modal-invoice');
  }

  $('print-invoice-btn').addEventListener('click', function () {
    window.print();
  });

  // ========================================================================
  // 7. CUSTOMER MANAGEMENT
  // ========================================================================
  function getCustomerStats(c) {
    var cleanPhone = (c.phone || '').replace(/\D/g, '');
    var bkCount = state.bookings.filter(function (b) {
      return (cleanPhone && b.phone.replace(/\D/g, '') === cleanPhone) || b.customerName === c.name;
    }).length;
    var spend = state.invoices.filter(function (i) {
      return (cleanPhone && i.phone.replace(/\D/g, '') === cleanPhone) || i.customerName === c.name;
    }).reduce(function (s, i) { return s + (Number(i.grandTotal) || 0); }, 0);
    return { bookings: bkCount, spend: spend };
  }

  function renderCustomers() {
    var q = ($('cus-search').value || '').toLowerCase();
    var sort = $('cus-sort').value;
    var list = state.customers.map(function (c) {
      var st = getCustomerStats(c);
      return Object.assign({}, c, { _bookings: st.bookings, _spend: st.spend });
    }).filter(function (c) {
      return !q || (c.name + ' ' + c.phone + ' ' + (c.email || '')).toLowerCase().indexOf(q) !== -1;
    });

    if (sort === 'spend') list.sort(function (a, b) { return b._spend - a._spend; });
    else if (sort === 'bookings') list.sort(function (a, b) { return b._bookings - a._bookings; });
    else if (sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else list.sort(function (a, b) { return (b.lastVisit || '').localeCompare(a.lastVisit || ''); });

    $('customers-tbody').innerHTML = list.length ? list.map(function (c) {
      return '<tr>' +
        '<td style="font-weight:600">' + esc(c.name) + '</td>' +
        '<td class="mono">' + esc(c.phone) + '</td>' +
        '<td>' + esc(c.email || '—') + '</td>' +
        '<td class="mono">' + c._bookings + '</td>' +
        '<td class="mono" style="font-weight:600">' + money(c._spend) + '</td>' +
        '<td class="mono">' + esc(c.lastVisit || '—') + '</td>' +
        '<td><div style="display:flex;gap:6px">' +
          '<button type="button" class="btn btn-outline btn-sm" data-cus-hist="' + esc(c.id) + '">History</button>' +
          '<button type="button" class="btn btn-pink btn-icon" data-cus-edit="' + esc(c.id) + '"><span class="material-symbols-outlined" style="font-size:17px">edit</span></button>' +
          '<button type="button" class="btn btn-danger btn-icon" data-cus-del="' + esc(c.id) + '"><span class="material-symbols-outlined" style="font-size:17px">delete</span></button>' +
        '</div></td></tr>';
    }).join('') : '<tr><td colspan="7" class="empty-state">No customers found.</td></tr>';
  }

  $('cus-search').addEventListener('input', renderCustomers);
  $('cus-sort').addEventListener('change', renderCustomers);
  $('add-customer-btn').addEventListener('click', function () {
    $('modal-customer-title').textContent = 'Add Customer';
    $('customer-form').reset();
    $('cus-id').value = '';
    openModal('modal-customer');
  });

  $('customers-tbody').addEventListener('click', function (e) {
    var histBtn = e.target.closest('[data-cus-hist]');
    if (histBtn) {
      var c = state.customers.find(function (x) { return x.id === histBtn.getAttribute('data-cus-hist'); });
      if (!c) return;
      var cp = c.phone.replace(/\D/g, '');
      var bks = state.bookings.filter(function (b) { return (cp && b.phone.replace(/\D/g, '') === cp) || b.customerName === c.name; });
      $('modal-details-title').textContent = c.name + ' — Booking History';
      $('modal-details-body').innerHTML = bks.length ? bks.map(function (b) {
        return '<div class="list-row"><div><strong>' + esc(b.serviceName) + '</strong><br><span class="mono" style="color:var(--muted)">' + esc(b.id) + ' · ' + esc(b.date) + ' · ' + money(b.price) + '</span></div>' + statusBadge(b.status) + '</div>';
      }).join('') : '<div class="empty-state">No bookings found for this customer.</div>';
      openModal('modal-details');
      return;
    }
    var editBtn = e.target.closest('[data-cus-edit]');
    if (editBtn) {
      var ec = state.customers.find(function (x) { return x.id === editBtn.getAttribute('data-cus-edit'); });
      if (!ec) return;
      $('modal-customer-title').textContent = 'Edit Customer';
      $('cus-id').value = ec.id;
      $('cus-name').value = ec.name;
      $('cus-phone').value = ec.phone;
      $('cus-email').value = ec.email || '';
      openModal('modal-customer');
      return;
    }
    var delBtn = e.target.closest('[data-cus-del]');
    if (delBtn) {
      var cid = delBtn.getAttribute('data-cus-del');
      if (confirm('Delete this customer record?')) {
        state.customers = state.customers.filter(function (x) { return x.id !== cid; });
        persist('Customer removed');
        renderCustomers();
      }
    }
  });

  $('customer-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = $('cus-id').value;
    var payload = {
      id: id || 'cus-' + Date.now(),
      name: $('cus-name').value.trim(),
      phone: $('cus-phone').value.trim(),
      email: $('cus-email').value.trim(),
      lastVisit: Store.todayISO()
    };
    if (id) {
      var idx = state.customers.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) {
        payload.lastVisit = state.customers[idx].lastVisit;
        state.customers[idx] = payload;
      }
      persist('Customer updated');
    } else {
      state.customers.unshift(payload);
      persist('Customer added');
    }
    closeModal('modal-customer');
    renderCustomers();
  });

  // ========================================================================
  // 8. REVENUE & REPORTS
  // ========================================================================
  function renderReports() {
    var range = $('rep-range').value;
    var cutoff = range === 'all' ? null : Store.daysAgoISO(parseInt(range, 10) - 1);

    var invs = state.invoices.filter(function (i) { return !cutoff || i.date >= cutoff; });
    var bks = state.bookings.filter(function (b) { return !cutoff || b.date >= cutoff; });

    var today = Store.todayISO();
    var dailyRev = state.invoices.filter(function (i) { return i.date === today; }).reduce(function (s, i) { return s + i.grandTotal; }, 0);
    var weeklyRev = state.invoices.filter(function (i) { return i.date >= Store.daysAgoISO(6); }).reduce(function (s, i) { return s + i.grandTotal; }, 0);
    var monthlyRev = state.invoices.filter(function (i) { return i.date >= Store.daysAgoISO(29); }).reduce(function (s, i) { return s + i.grandTotal; }, 0);
    var totalSales = invs.reduce(function (s, i) { return s + i.grandTotal; }, 0);
    var completed = bks.filter(function (b) { return b.status === 'Completed'; }).length;
    var cancelled = bks.filter(function (b) { return b.status === 'Cancelled'; }).length;

    $('reports-stats').innerHTML = [
      { label: 'Daily Revenue', value: money(dailyRev), icon: 'today' },
      { label: 'Weekly Revenue', value: money(weeklyRev), icon: 'date_range' },
      { label: 'Monthly Revenue', value: money(monthlyRev), icon: 'calendar_month' },
      { label: 'Filtered Sales', value: money(totalSales), icon: 'payments' },
      { label: 'Completed Bookings', value: completed, icon: 'check_circle' },
      { label: 'Cancelled Bookings', value: cancelled, icon: 'cancel' }
    ].map(function (st) {
      return '<div class="stat-card"><div class="stat-top"><span class="stat-label">' + st.label + '</span>' +
        '<span class="stat-icon"><span class="material-symbols-outlined" style="font-size:20px">' + st.icon + '</span></span></div>' +
        '<div class="stat-value">' + esc(st.value) + '</div></div>';
    }).join('');

    // Service performance table
    var svcPerf = {};
    invs.forEach(function (inv) {
      (inv.items || []).forEach(function (it) {
        if (!svcPerf[it.name]) svcPerf[it.name] = { units: 0, revenue: 0 };
        svcPerf[it.name].units += it.qty || 1;
        svcPerf[it.name].revenue += Number(it.total) || 0;
      });
    });
    var ranked = Object.keys(svcPerf).map(function (name) {
      return { name: name, units: svcPerf[name].units, revenue: svcPerf[name].revenue };
    }).sort(function (a, b) { return b.revenue - a.revenue; });

    $('rep-services-tbody').innerHTML = ranked.length ? ranked.map(function (r, idx) {
      return '<tr><td class="mono">#' + (idx + 1) + '</td><td style="font-weight:600">' + esc(r.name) + '</td><td class="mono">' + r.units + '</td><td class="mono" style="font-weight:600">' + money(r.revenue) + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="empty-state">No sales data in selected period.</td></tr>';

    if (typeof window.Chart === 'undefined') return;
    var byDate = {};
    invs.forEach(function (i) { byDate[i.date] = (byDate[i.date] || 0) + i.grandTotal; });
    var dLabels = Object.keys(byDate).sort();
    destroyChart('repSales');
    charts.repSales = new Chart($('chart-rep-sales'), {
      type: 'bar',
      data: {
        labels: dLabels.length ? dLabels : ['No data'],
        datasets: [{ label: 'Revenue', data: dLabels.length ? dLabels.map(function (k) { return byDate[k]; }) : [0], backgroundColor: '#8C4A5D', borderRadius: 8 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    var payMap = { Cash: 0, UPI: 0, Card: 0 };
    invs.forEach(function (i) { payMap[i.paymentMethod] = (payMap[i.paymentMethod] || 0) + i.grandTotal; });
    destroyChart('repPayments');
    charts.repPayments = new Chart($('chart-rep-payments'), {
      type: 'doughnut',
      data: {
        labels: ['Cash', 'UPI', 'Card'],
        datasets: [{ data: [payMap.Cash, payMap.UPI, payMap.Card], backgroundColor: ['#EFECE3', '#D98B9F', '#8C4A5D'], borderColor: '#FFFFFF', borderWidth: 2 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });
  }

  $('rep-range').addEventListener('change', renderReports);

  // ========================================================================
  // 9. SETTINGS
  // ========================================================================
  function renderSettings() {
    var s = state.settings;
    $('set-name').value = s.salonName || '';
    $('set-phone').value = s.phone || '';
    $('set-address').value = s.address || '';
    $('set-email').value = s.email || '';
    $('set-hours').value = s.openingHours || '';
    $('set-prefix').value = s.invoicePrefix || 'AS';
    $('set-currency').value = s.currency || '₹';
    $('set-admin-name').value = s.adminName || '';
    $('set-admin-role').value = s.adminRole || '';
    $('set-invoice-footer').value = s.invoiceFooter || '';
  }

  $('set-logo-file').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      state.settings.logoDataUrl = reader.result;
      applyBranding();
      persist('Custom logo updated');
    };
    reader.readAsDataURL(file);
  });

  $('settings-form').addEventListener('submit', function (e) {
    e.preventDefault();
    state.settings.salonName = $('set-name').value.trim();
    state.settings.phone = $('set-phone').value.trim();
    state.settings.address = $('set-address').value.trim();
    state.settings.email = $('set-email').value.trim();
    state.settings.openingHours = $('set-hours').value.trim();
    state.settings.invoicePrefix = $('set-prefix').value.trim() || 'AS';
    state.settings.currency = $('set-currency').value.trim() || '₹';
    state.settings.adminName = $('set-admin-name').value.trim();
    state.settings.adminRole = $('set-admin-role').value.trim();
    state.settings.invoiceFooter = $('set-invoice-footer').value.trim();
    applyBranding();
    persist('Settings saved locally');
  });

  $('reset-demo-btn').addEventListener('click', function () {
    if (confirm('Reset all local data back to the initial demo dataset?')) {
      state = Store.resetDemoData();
      posCart = [];
      applyBranding();
      renderCurrentView();
      showToast('Demo data restored');
    }
  });

  function renderCurrentView() {
    if (currentView === 'dashboard') renderDashboard();
    else if (currentView === 'bookings') renderBookings();
    else if (currentView === 'history') renderHistory();
    else if (currentView === 'services') renderServices();
    else if (currentView === 'discounts') renderDiscounts();
    else if (currentView === 'pos') renderPOS();
    else if (currentView === 'customers') renderCustomers();
    else if (currentView === 'reports') renderReports();
    else if (currentView === 'settings') renderSettings();
  }

  // Boot
  applyBranding();
  renderDashboard();
})();
