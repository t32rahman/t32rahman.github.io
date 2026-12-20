import { initAnimations } from './animations.js';

const MOBILE_BREAKPOINT = 768;

function init() {
    // 1. Scroll / intro animations (GSAP is loaded as a classic script before this module)
    initAnimations();

    // 2. 3D background — loaded lazily so a CDN failure or missing WebGL
    //    can never take down the menu, modal, or the rest of the page.
    import('./scene3d.js')
        .then(module => module.createScene())
        .catch(err => console.warn('3D background disabled:', err));

    initMenu();
    initEmailModal();
    initProjectVideos();

    // Dynamic footer year
    const yearElement = document.getElementById('current-year');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
}

/* ----------------------------------------
   Mobile navigation
   ---------------------------------------- */
function initMenu() {
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('nav ul');
    if (!hamburger || !navLinks) return;

    const isOpen = () => navLinks.classList.contains('open');

    const setMenu = (open) => {
        hamburger.classList.toggle('active', open);
        navLinks.classList.toggle('open', open);
        hamburger.setAttribute('aria-expanded', String(open));
    };

    hamburger.addEventListener('click', () => setMenu(!isOpen()));

    // Close when a link is chosen
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenu(false));
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen()) {
            setMenu(false);
            hamburger.focus();
        }
    });

    // Close when clicking / tapping outside the drawer
    document.addEventListener('click', (e) => {
        if (isOpen() && !navLinks.contains(e.target) && !hamburger.contains(e.target)) {
            setMenu(false);
        }
    });

    // Never carry an open drawer across the desktop breakpoint
    window.addEventListener('resize', () => {
        if (window.innerWidth > MOBILE_BREAKPOINT && isOpen()) {
            setMenu(false);
        }
    });
}

/* ----------------------------------------
   Email modal
   ---------------------------------------- */
function initEmailModal() {
    const emailModal = document.getElementById('email-modal');
    const emailMeLink = document.getElementById('email-me-link');
    if (!emailModal || !emailMeLink) return;

    const closeButton = emailModal.querySelector('.modal-close');
    const copyEmailBtn = document.getElementById('copy-email');
    const emailAddress = document.getElementById('email-address');
    const copyFeedback = document.getElementById('copy-feedback');
    const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    let lastFocusedElement = null;
    let feedbackTimer = null;

    const isOpen = () => emailModal.classList.contains('active');

    const open = () => {
        lastFocusedElement = emailMeLink;
        emailModal.inert = false;
        emailModal.classList.add('active');

        // Lock scroll without the page shifting when the scrollbar disappears
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }

        const first = emailModal.querySelector(FOCUSABLE);
        if (first) first.focus();
    };

    const close = () => {
        emailModal.classList.remove('active');
        emailModal.inert = true;
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        hideFeedback();
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
        }
    };

    emailMeLink.addEventListener('click', (e) => {
        e.preventDefault();
        open();
    });

    if (closeButton) closeButton.addEventListener('click', close);

    // Close on overlay click
    emailModal.addEventListener('click', (e) => {
        if (e.target === emailModal) close();
    });

    // Keyboard: Escape closes, Tab is trapped inside the dialog
    document.addEventListener('keydown', (e) => {
        if (!isOpen()) return;

        if (e.key === 'Escape') {
            close();
            return;
        }

        if (e.key === 'Tab') {
            const focusable = emailModal.querySelectorAll(FOCUSABLE);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (!emailModal.contains(document.activeElement)) {
                first.focus();
                e.preventDefault();
            } else if (e.shiftKey && document.activeElement === first) {
                last.focus();
                e.preventDefault();
            } else if (!e.shiftKey && document.activeElement === last) {
                first.focus();
                e.preventDefault();
            }
        }
    });

    // Copy to clipboard
    function showFeedback(message) {
        if (!copyFeedback) return;
        copyFeedback.textContent = message;
        copyFeedback.classList.add('show');
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(hideFeedback, 2500);
    }

    function hideFeedback() {
        clearTimeout(feedbackTimer);
        if (!copyFeedback) return;
        copyFeedback.classList.remove('show');
        copyFeedback.textContent = '';
        if (copyEmailBtn) copyEmailBtn.classList.remove('copied');
    }

    if (copyEmailBtn && emailAddress) {
        copyEmailBtn.addEventListener('click', () => {
            const text = emailAddress.textContent.trim();
            const write = (navigator.clipboard && navigator.clipboard.writeText)
                ? navigator.clipboard.writeText(text)
                : Promise.reject(new Error('Clipboard API unavailable'));

            write.then(() => {
                copyEmailBtn.classList.add('copied');
                showFeedback('Copied!');
            }).catch(() => {
                // Fallback: select the address so the user can copy it manually
                const range = document.createRange();
                range.selectNodeContents(emailAddress);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                showFeedback('Selected — press Ctrl/Cmd+C to copy');
            });
        });
    }
}

/* ----------------------------------------
   Project demo videos — play only while on screen,
   and not at all when the user prefers reduced motion.
   ---------------------------------------- */
function initProjectVideos() {
    const videos = document.querySelectorAll('video.project-media');
    if (!videos.length || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) {
                const playing = target.play();
                if (playing && playing.catch) playing.catch(() => { /* autoplay blocked — poster stays */ });
            } else {
                target.pause();
            }
        });
    }, { rootMargin: '100px 0px' });

    videos.forEach(video => observer.observe(video));
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
