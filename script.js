/* ==========================================================================
   AMAZING STYLES SALOON & SPA TRICHY — Premium Motion Choreography & Interactive Modules
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var isFinePointer = window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Mark document ready for progressive reveal CSS fallback
  if (!prefersReducedMotion) {
    document.documentElement.classList.add('js-ready');
  }

  // ========================================================================
  // TOAST UTILITY
  // ========================================================================
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('toast-banner');
    var toastText = document.getElementById('toast-text');
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-show');
    }, 2600);
  }

  // ========================================================================
  // 1. LIVE STUDIO STATUS INDICATOR (10:00 AM – 9:00 PM)
  // ========================================================================
  (function initLiveStatus() {
    var statusEl = document.getElementById('live-status-text');
    if (!statusEl) return;
    var now = new Date();
    var hour = now.getHours();
    if (hour >= 10 && hour < 21) {
      statusEl.textContent = 'Open · Until 9 PM';
    } else {
      statusEl.textContent = 'Opens 10 AM Daily';
    }
  })();

  // ========================================================================
  // 2. PAGE LOADER & HERO ENTRANCE CHOREOGRAPHY
  // ========================================================================
  var heroPlayed = false;

  function playHeroEntrance() {
    if (heroPlayed) return;
    heroPlayed = true;

    var hasGsap = typeof window.gsap !== 'undefined';
    if (prefersReducedMotion || !hasGsap) {
      document.querySelectorAll('.split-word-inner, .hero-stagger, .hero-float-card').forEach(function (el) {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      var heroFrame = document.querySelector('.hero-image-frame');
      if (heroFrame) heroFrame.style.clipPath = 'inset(0% 0% 0% 0% round 14px)';
      return;
    }

    var gsap = window.gsap;
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.fromTo(
      '#hero-headline .split-word-inner',
      { yPercent: 108, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.78, stagger: 0.07 },
      0
    )
      .fromTo(
        '.hero-stagger',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.07 },
        0.1
      )
      .fromTo(
        '.hero-image-frame',
        { clipPath: 'inset(100% 0% 0% 0% round 14px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 0.95, ease: 'power4.inOut' },
        0.04
      )
      .fromTo(
        '#hero-img',
        { scale: 1.12 },
        { scale: 1.0, duration: 1.15, ease: 'power3.out' },
        0.08
      )
      .fromTo(
        '.hero-float-card',
        { y: 18, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.65 },
        0.5
      );
  }

  function dismissLoader() {
    var loader = document.getElementById('page-loader');
    if (loader && !loader.classList.contains('is-done')) {
      loader.classList.add('is-done');
      document.body.classList.remove('is-loading');
      setTimeout(function () {
        playHeroEntrance();
      }, 60);
      setTimeout(function () {
        if (loader) {
          loader.setAttribute('aria-hidden', 'true');
          loader.style.display = 'none';
        }
      }, 620);
    } else {
      playHeroEntrance();
    }
  }

  if (prefersReducedMotion) {
    dismissLoader();
  } else {
    document.body.classList.add('is-loading');
    // Fast, crisp reveal (~950ms max) so visitors aren't kept waiting
    var loaderDismissed = false;
    var triggerDismiss = function () {
      if (loaderDismissed) return;
      loaderDismissed = true;
      dismissLoader();
    };
    window.addEventListener('load', function () {
      setTimeout(triggerDismiss, 480);
    });
    // Hard safety cap so visitors never wait long
    setTimeout(triggerDismiss, 950);
  }

  // ========================================================================
  // 3. SCROLL REVEALS, PARALLAX & NUMBER COUNTERS
  // ========================================================================
  function animateCounter(el) {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';
    var target = parseInt(el.getAttribute('data-target'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;

    if (prefersReducedMotion) {
      el.textContent = target + suffix;
      return;
    }

    var duration = 1400;
    var startTime = performance.now();

    function step(now) {
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = Math.round(eased * target);
      el.textContent = value + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target + suffix;
      }
    }

    requestAnimationFrame(step);
  }

  function initScrollAnimations() {
    var revealEls = document.querySelectorAll('[data-reveal]');
    var clipEls = document.querySelectorAll('[data-reveal-clip]');
    var counters = document.querySelectorAll('.counter');

    if (prefersReducedMotion) {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
      clipEls.forEach(function (el) { el.classList.add('is-revealed'); });
      counters.forEach(function (el) {
        el.textContent = (el.getAttribute('data-target') || '') + (el.getAttribute('data-suffix') || '');
      });
      return;
    }

    // Use IntersectionObserver for rock-solid reveals (with optional stagger)
    if ('IntersectionObserver' in window) {
      var revealObserver = new IntersectionObserver(function (entries) {
        var visibleIndex = 0;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var el = entry.target;
            var delay = Math.min(visibleIndex * 70, 320);
            visibleIndex++;
            setTimeout(function () {
              el.classList.add('is-revealed');
            }, delay);
            revealObserver.unobserve(el);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

      revealEls.forEach(function (el) { revealObserver.observe(el); });
      clipEls.forEach(function (el) { revealObserver.observe(el); });

      var counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });

      counters.forEach(function (el) { counterObserver.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
      clipEls.forEach(function (el) { el.classList.add('is-revealed'); });
      counters.forEach(animateCounter);
    }

    // GSAP ScrollTrigger Parallax for cinematic images
    if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
      var gsap = window.gsap;
      var ScrollTrigger = window.ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);

      // Subtle hero image scroll parallax
      var heroImg = document.getElementById('hero-img');
      if (heroImg) {
        gsap.to(heroImg, {
          yPercent: 9,
          ease: 'none',
          scrollTrigger: {
            trigger: '#home',
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      // Data-parallax images
      document.querySelectorAll('[data-parallax]').forEach(function (img) {
        var intensity = parseFloat(img.getAttribute('data-parallax')) || 0.08;
        var shift = intensity * 100;
        gsap.fromTo(
          img,
          { yPercent: -shift * 0.6 },
          {
            yPercent: shift * 0.6,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        );
      });

      // Scroll-driven staggered letter wave + emblem glide on oversized footer wordmark
      var footerFloat = document.getElementById('footer-float-wrap');
      if (footerFloat) {
        var footerEmblem = footerFloat.querySelector('.footer-emblem-float');
        var footerChars = footerFloat.querySelectorAll('.footer-float-char');

        if (footerEmblem) {
          gsap.fromTo(
            footerEmblem,
            { x: -34, scale: 0.72, rotation: -32, opacity: 0.25 },
            {
              x: 0,
              scale: 1,
              rotation: 0,
              opacity: 1,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: footerFloat,
                start: 'top 96%',
                end: 'center 76%',
                scrub: 0.7
              }
            }
          );
        }

        if (footerChars.length) {
          gsap.fromTo(
            footerChars,
            {
              y: function (i) { return (i % 2 === 0 ? 78 : 112); },
              rotationX: 52,
              scale: 0.84,
              opacity: 0.15
            },
            {
              y: 0,
              rotationX: 0,
              scale: 1,
              opacity: 1,
              stagger: 0.06,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: footerFloat,
                start: 'top 96%',
                end: 'center 74%',
                scrub: 0.75
              }
            }
          );
        }

        gsap.fromTo(
          footerFloat,
          { x: -24 },
          {
            x: 12,
            ease: 'none',
            scrollTrigger: {
              trigger: footerFloat,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        );
      }
    }
  }

  // ========================================================================
  // 4. HEADER SCROLL STATE, PROGRESS BAR, BACK-TO-TOP & NAV SPY
  // ========================================================================
  (function initScrollChrome() {
    var header = document.getElementById('site-header');
    var navWrapper = document.getElementById('nav-wrapper');
    var progressBar = document.getElementById('scroll-progress-bar');
    var backToTop = document.getElementById('back-to-top');
    var ringCircle = document.getElementById('progress-ring-circle');
    var navLinks = document.querySelectorAll('.nav-link[data-nav]');
    var sections = [];
    navLinks.forEach(function (link) {
      var id = link.getAttribute('data-nav');
      var sec = document.getElementById(id);
      if (sec) sections.push({ id: id, el: sec, link: link });
    });

    var ringCircumference = 2 * Math.PI * 22; // ~138.23
    var ticking = false;

    function updateChrome() {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;

      if (header) {
        header.classList.toggle('is-scrolled', scrollTop > 24);
      }
      if (navWrapper) {
        navWrapper.classList.toggle('is-scrolled', scrollTop > 24);
      }
      if (progressBar) {
        progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }
      if (backToTop) {
        backToTop.classList.toggle('is-visible', scrollTop > 420);
      }
      if (ringCircle) {
        ringCircle.style.strokeDashoffset = (ringCircumference * (1 - ratio)).toFixed(2);
      }

      // Active navigation indicator
      var activeId = 'home';
      var offset = scrollTop + 160;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].el.offsetTop <= offset) {
          activeId = sections[i].id;
        }
      }
      sections.forEach(function (s) {
        s.link.classList.toggle('is-active', s.id === activeId);
      });

      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateChrome);
      }
    }, { passive: true });

    updateChrome();

    if (backToTop) {
      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    }
  })();

  // ========================================================================
  // 5. MOBILE MENU DRAWER
  // ========================================================================
  (function initMobileMenu() {
    var menuBtn = document.getElementById('mobile-menu-btn');
    var mobileMenu = document.getElementById('mobile-menu');
    if (!menuBtn || !mobileMenu) return;
    var icon = menuBtn.querySelector('.mobile-menu-btn-icon');

    function setOpen(open) {
      mobileMenu.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (icon) icon.textContent = open ? 'close' : 'menu';
    }

    menuBtn.addEventListener('click', function () {
      setOpen(!mobileMenu.classList.contains('is-open'));
    });

    mobileMenu.querySelectorAll('.mobile-nav-link').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        setOpen(false);
      }
    });
  })();

  // ========================================================================
  // 6. MAGNETIC BUTTONS & CUSTOM CURSOR (Desktop Pointer Only)
  // ========================================================================
  (function initDesktopInteractions() {
    if (!isFinePointer || prefersReducedMotion) return;

    // Subtle Magnetic Pull
    document.querySelectorAll('.magnetic-btn').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var rect = btn.getBoundingClientRect();
        var x = e.clientX - rect.left - rect.width / 2;
        var y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = 'translate(' + (x * 0.14).toFixed(1) + 'px, ' + (y * 0.18).toFixed(1) + 'px)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });

    // Subtle 3D Mouse Tilt for Hero Salon Tools Sculpture
    var stage3D = document.getElementById('hero-3d-stage');
    var scene3D = document.getElementById('hero-3d-scene');
    if (stage3D && scene3D) {
      stage3D.addEventListener('mousemove', function (e) {
        var r = stage3D.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
        stage3D.classList.add('is-interacting');
        scene3D.style.transform = 'rotateX(' + (-ny * 18).toFixed(1) + 'deg) rotateY(' + (nx * 20).toFixed(1) + 'deg)';
      });
      stage3D.addEventListener('mouseleave', function () {
        stage3D.classList.remove('is-interacting');
        scene3D.style.transform = '';
      });
    }

    // Custom Subtle Cursor
    var dot = document.querySelector('.custom-cursor-dot');
    var ring = document.querySelector('.custom-cursor-ring');
    if (!dot || !ring) return;

    var mouseX = -100, mouseY = -100;
    var ringX = -100, ringY = -100;
    var visible = false;

    document.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.left = mouseX + 'px';
      dot.style.top = mouseY + 'px';
      if (!visible) {
        visible = true;
        document.body.classList.add('cursor-visible');
      }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      visible = false;
      document.body.classList.remove('cursor-visible');
    });

    function followRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      ring.style.left = ringX.toFixed(1) + 'px';
      ring.style.top = ringY.toFixed(1) + 'px';
      requestAnimationFrame(followRing);
    }
    requestAnimationFrame(followRing);

    document.addEventListener('mouseover', function (e) {
      var viewTarget = e.target.closest('[data-cursor="view"]');
      var interactive = e.target.closest('a, button, select, input, [role="button"]');
      if (viewTarget) {
        ring.classList.add('is-view');
        ring.classList.remove('is-hover');
      } else if (interactive) {
        ring.classList.add('is-hover');
        ring.classList.remove('is-view');
      } else {
        ring.classList.remove('is-hover', 'is-view');
      }
    });
  })();

  // ========================================================================
  // 7. SERVICES CATEGORY FILTER TABS
  // ========================================================================
  (function initServiceFilters() {
    var tabs = document.querySelectorAll('.filter-tab[data-filter]');
    var cards = document.querySelectorAll('#services-grid [data-category]');
    if (!tabs.length || !cards.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var filter = tab.getAttribute('data-filter');

        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        cards.forEach(function (card) {
          var cat = card.getAttribute('data-category');
          var show = filter === 'all' || cat === filter || cat === 'all-always';
          if (show) {
            card.classList.remove('is-filtered-out', 'is-entering');
            // Restart subtle entrance animation
            void card.offsetWidth;
            card.classList.add('is-entering', 'is-revealed');
          } else {
            card.classList.add('is-filtered-out');
          }
        });
      });
    });
  })();

  // ========================================================================
  // 8. GALLERY FULLSCREEN LIGHTBOX
  // ========================================================================
  (function initGalleryLightbox() {
    var lightbox = document.getElementById('gallery-lightbox');
    var imgEl = document.getElementById('lightbox-img');
    var captionEl = document.getElementById('lightbox-caption');
    var countEl = document.getElementById('lightbox-count');
    var closeBtn = document.getElementById('lightbox-close');
    var prevBtn = document.getElementById('lightbox-prev');
    var nextBtn = document.getElementById('lightbox-next');
    var items = document.querySelectorAll('.gallery-item[data-lightbox-idx]');
    if (!lightbox || !imgEl || !items.length) return;

    var galleryData = [
      { src: 'images/image_14.png', alt: 'Clean modern haircut and fade style', caption: 'Hair Styling' },
      { src: 'images/image_15.png', alt: 'Beard trimming and shaping', caption: 'Beard Grooming' },
      { src: 'images/image_16.png', alt: 'Salon tools, towels, and grooming bottles', caption: 'Grooming Essentials' },
      { src: 'images/image_17.png', alt: 'Precision scissor haircut', caption: 'Haircuts & Trims' }
    ];

    var currentIdx = 0;

    function render(idx) {
      currentIdx = (idx + galleryData.length) % galleryData.length;
      var item = galleryData[currentIdx];
      imgEl.style.opacity = '0.3';
      setTimeout(function () {
        imgEl.src = item.src;
        imgEl.alt = item.alt;
        if (captionEl) captionEl.textContent = item.caption;
        if (countEl) countEl.textContent = (currentIdx + 1) + ' / ' + galleryData.length;
        imgEl.style.opacity = '1';
      }, 120);
    }

    function open(idx) {
      render(idx);
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    items.forEach(function (el) {
      var idx = parseInt(el.getAttribute('data-lightbox-idx'), 10);
      el.addEventListener('click', function () { open(idx); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(idx);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (prevBtn) prevBtn.addEventListener('click', function (e) { e.stopPropagation(); render(currentIdx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function (e) { e.stopPropagation(); render(currentIdx + 1); });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) close();
    });

    window.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') render(currentIdx - 1);
      if (e.key === 'ArrowRight') render(currentIdx + 1);
    });
  })();

  // ========================================================================
  // 9. DIRECTORY RATINGS (No fabricated testimonials)
  // ========================================================================
  // Reviews are intentionally linked to real local directories (Justdial, magicpin, Facebook).

  // ========================================================================
  // 10. SERVICE INQUIRY HELPER & LIVE PREVIEW
  // ========================================================================
  function updateBookingPreview() {
    var select = document.getElementById('booking-service');
    var nameEl = document.getElementById('preview-service-name');
    if (!select || !nameEl) return;
    var opt = select.options[select.selectedIndex];
    if (!opt) return;
    nameEl.textContent = opt.value;
  }

  window.selectServiceAndBook = function (serviceName) {
    var select = document.getElementById('booking-service');
    if (select) {
      select.value = serviceName;
      updateBookingPreview();
    }
    var bookingEl = document.getElementById('booking');
    if (bookingEl) {
      bookingEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  (function initBookingForm() {
    var form = document.getElementById('booking-form');
    var preview = document.getElementById('live-booking-preview');
    var confirmation = document.getElementById('booking-confirmation');
    var summary = document.getElementById('booking-summary-text');
    var resetBtn = document.getElementById('booking-reset');
    var serviceSelect = document.getElementById('booking-service');
    var dateInput = document.getElementById('booking-date');

    if (dateInput) {
      var todayStr = new Date().toISOString().split('T')[0];
      dateInput.min = todayStr;
      if (!dateInput.value) dateInput.value = todayStr;
    }

    if (serviceSelect) {
      serviceSelect.addEventListener('change', updateBookingPreview);
      updateBookingPreview();
    }

    if (form && confirmation && summary) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('booking-name').value.trim();
        var service = serviceSelect.value;
        var branch = document.getElementById('booking-barber').value;
        var date = dateInput.value;
        var time = document.getElementById('booking-time').value;

        summary.textContent = name + ', ask for "' + service + '" (' + branch + ') for ' + date + ' — ' + time + '. Please call +91 80565 09822 directly to confirm current rates, availability, and the exact branch.';
        form.setAttribute('hidden', '');
        if (preview) preview.setAttribute('hidden', '');
        confirmation.removeAttribute('hidden');
        showToast('Inquiry checklist ready — call 80565 09822');
      });
    }

    if (resetBtn && form && confirmation) {
      resetBtn.addEventListener('click', function () {
        confirmation.setAttribute('hidden', '');
        form.removeAttribute('hidden');
        if (preview) preview.removeAttribute('hidden');
        form.reset();
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
        updateBookingPreview();
      });
    }
  })();

  // ========================================================================
  // 11. SMOOTH FAQ ACCORDION
  // ========================================================================
  (function initAccordions() {
    var items = document.querySelectorAll('.accordion-item');
    items.forEach(function (item) {
      var trigger = item.querySelector('.accordion-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', function () {
        var willOpen = !item.classList.contains('is-open');
        // Close sibling items for clean editorial rhythm
        items.forEach(function (other) {
          other.classList.remove('is-open');
          var t = other.querySelector('.accordion-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  })();

  // ========================================================================
  // 12. CLICK-TO-COPY CONTACT DETAILS
  // ========================================================================
  (function initCopyButtons() {
    document.querySelectorAll('.copy-btn[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy');
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast('Copied: ' + text);
          }).catch(function () {
            showToast('Ready to copy');
          });
        } else {
          showToast('Copied: ' + text);
        }
      });
    });
  })();

  // ========================================================================
  // INITIALIZE SCROLL ANIMATIONS AFTER DOM & DEFERRED GSAP
  // ========================================================================
  if (document.readyState === 'complete') {
    initScrollAnimations();
  } else {
    window.addEventListener('load', initScrollAnimations);
  }
})();
