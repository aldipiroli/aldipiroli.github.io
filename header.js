// Local files may have separate storage for each page.
let useThemeLinks = location.protocol === 'file:';

function updateThemeLinks(dark) {
    if (!useThemeLinks) return;
    document.querySelectorAll('#top-nav a').forEach(link => {
        const url = new URL(link.href);
        if (!url.href.startsWith(baseUrl)) return;
        url.searchParams.set('theme', dark ? 'dark' : 'light');
        link.href = url.href;
    });
}

// Restore the theme before the page is painted, including on back navigation.
function setTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('.theme-toggle')?.setAttribute('aria-pressed', dark);
}

function restoreTheme() {
    let theme;
    try {
        theme = localStorage.getItem('theme');
    } catch {
        useThemeLinks = true;
    }
    const requested = new URLSearchParams(location.search).get('theme');
    if (requested === 'dark' || requested === 'light') {
        useThemeLinks = true;
        theme = requested;
    }
    setTheme(theme === 'dark');
}
restoreTheme();
window.addEventListener('pageshow', restoreTheme);

function createThemeToggle() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('aria-label', 'Dark mode');
    button.title = 'Toggle dark mode';
    button.innerHTML = `
        <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path class="moon" d="M10 2.5a9.6 9.6 0 1 0 11.5 11.6A8.3 8.3 0 0 1 10 2.5Z"/>
            <g class="sun">
                <circle cx="12" cy="12" r="5"/>
                <path stroke="currentColor" stroke-width="2" stroke-linecap="round"
                      d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5
                         M4.6 4.6l1.75 1.75m11.3 11.3 1.75 1.75M4.6 19.4l1.75-1.75m11.3-11.3 1.75-1.75"/>
            </g>
        </svg>`;

    button.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'));
    button.addEventListener('click', () => {
        const dark = !document.documentElement.classList.contains('dark');
        setTheme(dark);
        try {
            localStorage.setItem('theme', dark ? 'dark' : 'light');
        } catch {
            useThemeLinks = true;
        }
        if (useThemeLinks) {
            const url = new URL(location.href);
            url.searchParams.set('theme', dark ? 'dark' : 'light');
            history.replaceState(history.state, '', url);
            updateThemeLinks(dark);
        }
    });
    return button;
}

// Google Analytics Configuration
const GOOGLE_ANALYTICS_ID = 'G-107HFGTW23';
function loadGoogleAnalytics(trackingId) {
    if (!trackingId || trackingId === 'G-XXXXXXXXXX') {
        console.warn('Google Analytics ID not set. Please update GOOGLE_ANALYTICS_ID in header.js');
        return;
    }

    const script1 = document.createElement('script');
    script1.async = true;
    script1.src = `https://www.googletagmanager.com/gtag/js?id=${trackingId}`;
    document.head.appendChild(script1);
    const script2 = document.createElement('script');
    script2.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${trackingId}');
    `;
    document.head.appendChild(script2);
}
loadGoogleAnalytics(GOOGLE_ANALYTICS_ID);

// Header navigation configuration
const navConfig = {
    items: [
        { text: 'about', href: 'index.html' },
        { text: 'projects', href: 'projects/index.html' },
        { text: 'research', href: 'research/index.html' },
        { text: 'patents', href: 'patents/index.html' },
        { text: 'cv', href: 'cv/cv.html' }
    ]
};

// Get the base URL from the script tag itself (assuming header.js is in the root)
// This is more robust than analyzing window.location for local files
const scriptTag = document.currentScript;
const scriptSrc = scriptTag.src;
const baseUrl = scriptSrc.substring(0, scriptSrc.lastIndexOf('/') + 1);

// Determine which nav item should be active based on relative path
function getActiveItem() {
    let currentUrl = window.location.href;
    // Strip query params and hash
    currentUrl = currentUrl.split('?')[0].split('#')[0];

    // If we can't determine relation to base URL, default to about
    if (!currentUrl.startsWith(baseUrl)) {
        return 'about';
    }

    const relativePath = currentUrl.substring(baseUrl.length);
    const segments = relativePath.split('/').filter(s => s.length > 0);

    // Handle root
    if (segments.length === 0 || (segments.length === 1 && segments[0] === 'index.html')) {
        return 'about';
    }

    // Handle specific files
    if (segments.length > 0 && segments[segments.length - 1] === 'cv.html') {
        return 'cv';
    }

    // Handle directories
    // The first segment should match the directory of the nav item
    const firstSegment = segments[0];
    for (const item of navConfig.items) {
        if (item.href.startsWith(firstSegment + '/')) {
            return item.text;
        }
    }

    return 'about';
}

// Initialize navigation when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
    const navContainer = document.getElementById('top-nav');
    if (navContainer) {
        const activeItem = getActiveItem();

        // Build navigation HTML
        navContainer.innerHTML = '';
        navConfig.items.forEach((item, index) => {
            const a = document.createElement('a');

            // Use absolute URL based on the script location for internal links
            if (item.href.startsWith('http')) {
                a.href = item.href;
            } else {
                a.href = baseUrl + item.href;
            }

            a.textContent = item.text;

            if (item.text === activeItem) {
                a.classList.add('active');
            }

            navContainer.appendChild(a);

            // Add separator (except for last item)
            if (index < navConfig.items.length - 1) {
                const separator = document.createTextNode(' / ');
                navContainer.appendChild(separator);
            }
        });
        navContainer.appendChild(createThemeToggle());
        updateThemeLinks(document.documentElement.classList.contains('dark'));
    }

    // --- Dynamic Feature Loading ---
    const mainElement = document.querySelector('main');
    if (!mainElement) return;

    // LaTeX Support (MathJax)
    if (mainElement.hasAttribute('data-latex') || document.body.hasAttribute('data-latex')) {
        window.MathJax = {
            tex: {
                inlineMath: [['$', '$'], ['\\(', '\\)']],
                displayMath: [['$$', '$$'], ['\\[', '\\]']]
            },
            svg: { fontCache: 'global' }
        };
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js';
        script.async = true;
        document.head.appendChild(script);
    }

    // Code Highlighting (Highlight.js)
    if (mainElement.hasAttribute('data-code') || document.body.hasAttribute('data-code') || document.querySelector('pre code')) {
        // Load CSS
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
        document.head.appendChild(link);

        // Load JS
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js';
        script.onload = () => {
            hljs.highlightAll();
        };
        document.head.appendChild(script);
    }
});

