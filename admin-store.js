/**
 * AMAZING STYLES SALON & SPA — LocalStorage Data Store (Frontend Only)
 * Zero backend / zero database / instant local persistence.
 */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'amazing_styles_admin_v1';

  function todayISO() {
    return new Date().toISOString().split('T')[0];
  }

  function daysAgoISO(days) {
    var d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
  }

  function daysAheadISO(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  function createSeedState() {
    var t = todayISO();
    return {
      settings: {
        salonName: 'Amazing Styles Salon & Spa',
        tagline: 'K.K. Nagar · Tiruchirappalli',
        address: '7, North, Udayanpatti Main Rd, Sri Sai Nagar Extension, Udayanpatti, K.K. Nagar, Tiruchirappalli, Tamil Nadu',
        phone: '+91 80565 09822',
        email: 'contact@amazingstyles.example',
        currency: '₹',
        currencyCode: 'INR',
        openingHours: 'Mon – Sun: 10:00 AM – 9:00 PM',
        invoicePrefix: 'AS',
        invoiceFooter: 'Thank you for visiting Amazing Styles Salon & Spa! Call +91 80565 09822 for appointments.',
        invoiceSeq: 5,
        adminName: 'Salon Manager',
        adminRole: 'Administrator',
        logoDataUrl: '',
        compactCards: false
      },
      services: [
        {
          id: 'srv-1',
          name: 'Classic Haircut',
          category: 'Haircut & Styling',
          description: 'Clean everyday haircut with tailored scissor finish and quick styling.',
          price: 300,
          duration: 30,
          image: 'images/image_3.png',
          active: true
        },
        {
          id: 'srv-2',
          name: 'Skin Fade',
          category: 'Haircut & Styling',
          description: 'Crisp seamless fade blended smoothly into styled top length.',
          price: 450,
          duration: 40,
          image: 'images/image_4.png',
          active: true
        },
        {
          id: 'srv-3',
          name: 'Beard Trim & Shape',
          category: 'Beard Grooming',
          description: 'Precision beard trimming, symmetrical shaping, and razor line-up.',
          price: 200,
          duration: 20,
          image: 'images/image_5.png',
          active: true
        },
        {
          id: 'srv-4',
          name: 'Blow-Dry & Curling',
          category: 'Haircut & Styling',
          description: 'Smooth volume blow-dry and styling curls for everyday or events.',
          price: 600,
          duration: 45,
          image: 'images/image_6.png',
          active: true
        },
        {
          id: 'srv-5',
          name: 'Hair Color & Highlights',
          category: 'Hair Colouring',
          description: 'Global hair coloring or natural highlights with conditioning wash.',
          price: 1500,
          duration: 90,
          image: 'images/image_7.png',
          active: true
        },
        {
          id: 'srv-6',
          name: 'Body Massage & Facial',
          category: 'Facial Treatments',
          description: 'Relaxing body massage and revitalizing facial spa session.',
          price: 1200,
          duration: 60,
          image: 'images/image_10.png',
          active: true
        },
        {
          id: 'srv-7',
          name: 'Kids Haircut',
          category: 'Kids Haircut',
          description: 'Gentle, neat haircut tailored for children.',
          price: 220,
          duration: 25,
          image: 'images/image_9.png',
          active: true
        },
        {
          id: 'srv-8',
          name: 'Bridal Makeup Package',
          category: 'Bridal Makeup',
          description: 'Complete bridal styling and makeup consultation (in-salon or home).',
          price: 6500,
          duration: 150,
          image: 'images/image_8.png',
          active: true
        }
      ],
      discounts: [
        {
          id: 'dsc-1',
          name: 'Haircut Festive Offer',
          type: 'percent',
          value: 20,
          serviceId: 'srv-1',
          startDate: daysAgoISO(5),
          expiryDate: daysAheadISO(25),
          active: true
        },
        {
          id: 'dsc-2',
          name: 'Spa Relax Deal',
          type: 'fixed',
          value: 200,
          serviceId: 'srv-6',
          startDate: daysAgoISO(3),
          expiryDate: daysAheadISO(20),
          active: true
        },
        {
          id: 'dsc-3',
          name: 'Early Season Colour Promo',
          type: 'percent',
          value: 15,
          serviceId: 'srv-5',
          startDate: daysAgoISO(45),
          expiryDate: daysAgoISO(10),
          active: false
        }
      ],
      customers: [
        {
          id: 'cus-1',
          name: 'Karthik Raj',
          phone: '98421 11204',
          email: 'karthik.raj@example.com',
          lastVisit: t
        },
        {
          id: 'cus-2',
          name: 'Surya Prakash',
          phone: '98940 55671',
          email: 'surya.p@example.com',
          lastVisit: daysAgoISO(1)
        },
        {
          id: 'cus-3',
          name: 'Priya Dharshini',
          phone: '97895 33018',
          email: 'priya.d@example.com',
          lastVisit: daysAgoISO(3)
        },
        {
          id: 'cus-4',
          name: 'Vignesh Kumar',
          phone: '94431 77822',
          email: 'vignesh.k@example.com',
          lastVisit: daysAgoISO(5)
        },
        {
          id: 'cus-5',
          name: 'Meenakshi S',
          phone: '99442 66109',
          email: 'meenakshi.s@example.com',
          lastVisit: daysAgoISO(8)
        }
      ],
      bookings: [
        {
          id: 'BK-1001',
          customerName: 'Karthik Raj',
          phone: '98421 11204',
          serviceId: 'srv-1',
          serviceName: 'Classic Haircut',
          date: t,
          time: '10:30 AM',
          price: 240,
          bookingDate: daysAgoISO(1),
          status: 'Confirmed'
        },
        {
          id: 'BK-1002',
          customerName: 'Surya Prakash',
          phone: '98940 55671',
          serviceId: 'srv-2',
          serviceName: 'Skin Fade',
          date: t,
          time: '12:00 PM',
          price: 450,
          bookingDate: t,
          status: 'Pending'
        },
        {
          id: 'BK-1003',
          customerName: 'Priya Dharshini',
          phone: '97895 33018',
          serviceId: 'srv-6',
          serviceName: 'Body Massage & Facial',
          date: t,
          time: '03:30 PM',
          price: 1000,
          bookingDate: daysAgoISO(2),
          status: 'In Progress'
        },
        {
          id: 'BK-1004',
          customerName: 'Vignesh Kumar',
          phone: '94431 77822',
          serviceId: 'srv-3',
          serviceName: 'Beard Trim & Shape',
          date: daysAgoISO(1),
          time: '05:00 PM',
          price: 200,
          bookingDate: daysAgoISO(2),
          status: 'Completed'
        },
        {
          id: 'BK-1005',
          customerName: 'Meenakshi S',
          phone: '99442 66109',
          serviceId: 'srv-5',
          serviceName: 'Hair Color & Highlights',
          date: daysAgoISO(2),
          time: '11:30 AM',
          price: 1500,
          bookingDate: daysAgoISO(4),
          status: 'Completed'
        },
        {
          id: 'BK-1006',
          customerName: 'Arun Selvam',
          phone: '96290 44120',
          serviceId: 'srv-7',
          serviceName: 'Kids Haircut',
          date: daysAgoISO(3),
          time: '04:00 PM',
          price: 220,
          bookingDate: daysAgoISO(4),
          status: 'Cancelled'
        },
        {
          id: 'BK-1007',
          customerName: 'Divya Nair',
          phone: '95001 88923',
          serviceId: 'srv-8',
          serviceName: 'Bridal Makeup Package',
          date: daysAgoISO(6),
          time: '09:00 AM',
          price: 6500,
          bookingDate: daysAgoISO(14),
          status: 'Completed'
        },
        {
          id: 'BK-1008',
          customerName: 'Karthik Raj',
          phone: '98421 11204',
          serviceId: 'srv-2',
          serviceName: 'Skin Fade',
          date: daysAgoISO(5),
          time: '06:30 PM',
          price: 450,
          bookingDate: daysAgoISO(6),
          status: 'Completed'
        }
      ],
      invoices: [
        {
          invoiceNo: 'AS-2026-0001',
          date: daysAgoISO(6),
          time: '11:45 AM',
          customerName: 'Divya Nair',
          phone: '95001 88923',
          items: [{ name: 'Bridal Makeup Package', qty: 1, price: 6500, discount: 0, total: 6500 }],
          subtotal: 6500,
          serviceDiscount: 0,
          extraDiscount: 0,
          totalDiscount: 0,
          grandTotal: 6500,
          paymentMethod: 'UPI',
          paymentStatus: 'Paid'
        },
        {
          invoiceNo: 'AS-2026-0002',
          date: daysAgoISO(5),
          time: '07:15 PM',
          customerName: 'Karthik Raj',
          phone: '98421 11204',
          items: [{ name: 'Skin Fade', qty: 1, price: 450, discount: 0, total: 450 }],
          subtotal: 450,
          serviceDiscount: 0,
          extraDiscount: 0,
          totalDiscount: 0,
          grandTotal: 450,
          paymentMethod: 'Cash',
          paymentStatus: 'Paid'
        },
        {
          invoiceNo: 'AS-2026-0003',
          date: daysAgoISO(2),
          time: '01:20 PM',
          customerName: 'Meenakshi S',
          phone: '99442 66109',
          items: [{ name: 'Hair Color & Highlights', qty: 1, price: 1500, discount: 0, total: 1500 }],
          subtotal: 1500,
          serviceDiscount: 0,
          extraDiscount: 0,
          totalDiscount: 0,
          grandTotal: 1500,
          paymentMethod: 'Card',
          paymentStatus: 'Paid'
        },
        {
          invoiceNo: 'AS-2026-0004',
          date: daysAgoISO(1),
          time: '05:35 PM',
          customerName: 'Vignesh Kumar',
          phone: '94431 77822',
          items: [{ name: 'Beard Trim & Shape', qty: 1, price: 200, discount: 0, total: 200 }],
          subtotal: 200,
          serviceDiscount: 0,
          extraDiscount: 0,
          totalDiscount: 0,
          grandTotal: 200,
          paymentMethod: 'UPI',
          paymentStatus: 'Paid'
        },
        {
          invoiceNo: 'AS-2026-0005',
          date: t,
          time: '11:05 AM',
          customerName: 'Karthik Raj',
          phone: '98421 11204',
          items: [{ name: 'Classic Haircut', qty: 1, price: 300, discount: 60, total: 240 }],
          subtotal: 300,
          serviceDiscount: 60,
          extraDiscount: 0,
          totalDiscount: 60,
          grandTotal: 240,
          paymentMethod: 'UPI',
          paymentStatus: 'Paid'
        }
      ],
      activities: [
        { id: 'act-1', text: 'Invoice AS-2026-0005 generated for Karthik Raj (₹240)', time: 'Today, 11:05 AM' },
        { id: 'act-2', text: 'Booking BK-1003 moved to In Progress for Priya Dharshini', time: 'Today, 10:20 AM' },
        { id: 'act-3', text: 'New Pending booking BK-1002 received from Surya Prakash', time: 'Today, 09:40 AM' },
        { id: 'act-4', text: 'Active discount "Haircut Festive Offer" (20% off) enabled', time: 'Yesterday' }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.services && parsed.bookings && parsed.settings) {
          return parsed;
        }
      }
    } catch (e) { /* fallback to seed */ }
    var seed = createSeedState();
    save(seed);
    return seed;
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('localStorage quota exceeded or unavailable', e);
    }
    return state;
  }

  function resetDemoData() {
    var seed = createSeedState();
    save(seed);
    return seed;
  }

  function isDiscountActiveNow(d) {
    if (!d || !d.active) return false;
    var t = todayISO();
    if (d.startDate && t < d.startDate) return false;
    if (d.expiryDate && t > d.expiryDate) return false;
    return true;
  }

  function isDiscountExpired(d) {
    if (!d) return false;
    if (!d.expiryDate) return false;
    return todayISO() > d.expiryDate;
  }

  function getServicePricing(service, discounts) {
    var orig = Math.max(0, Number(service.price) || 0);
    var bestFinal = orig;
    var appliedDiscount = null;
    (discounts || []).forEach(function (d) {
      if (!isDiscountActiveNow(d)) return;
      if (d.serviceId && d.serviceId !== 'all' && d.serviceId !== service.id) return;
      var candidate = orig;
      if (d.type === 'percent') {
        var pct = Math.min(100, Math.max(0, Number(d.value) || 0));
        candidate = Math.round(orig * (1 - pct / 100));
      } else {
        var fix = Math.max(0, Number(d.value) || 0);
        candidate = Math.max(0, Math.round(orig - fix));
      }
      if (candidate < bestFinal) {
        bestFinal = candidate;
        appliedDiscount = d;
      }
    });
    return {
      originalPrice: orig,
      discountAmount: Math.max(0, orig - bestFinal),
      finalPrice: bestFinal,
      discount: appliedDiscount
    };
  }

  function formatMoney(val, symbol) {
    var s = symbol || '₹';
    return s + (Number(val) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function pushActivity(state, text) {
    var timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    state.activities = state.activities || [];
    state.activities.unshift({
      id: 'act-' + Date.now(),
      text: text,
      time: 'Today, ' + timeStr
    });
    state.activities = state.activities.slice(0, 12);
  }

  global.SalonStore = {
    todayISO: todayISO,
    daysAgoISO: daysAgoISO,
    load: load,
    save: save,
    resetDemoData: resetDemoData,
    isDiscountActiveNow: isDiscountActiveNow,
    isDiscountExpired: isDiscountExpired,
    getServicePricing: getServicePricing,
    formatMoney: formatMoney,
    pushActivity: pushActivity
  };
})(window);
