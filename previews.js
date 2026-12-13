// Keep lightweight images in the layout until their loops come into view.
const visible = new Set();

function updatePlayback(video) {
    if (document.hidden || !visible.has(video)) {
        video.pause();
        return;
    }
    if (!video.src) video.src = video.dataset.video;
    video.play().catch(error => {
        // Scrolling away can interrupt a pending play request.
        if (error.name !== 'AbortError') video.controls = true;
    });
}

const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting) visible.add(video);
        else visible.delete(video);
        updatePlayback(video);
    }
});

document.addEventListener('visibilitychange', () => visible.forEach(updatePlayback));

for (const image of document.querySelectorAll('img[data-video]')) {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.width = Number(image.getAttribute('width'));
    video.height = Number(image.getAttribute('height'));
    video.style.cssText = image.style.cssText;
    video.dataset.video = image.dataset.video;
    if (image.alt) video.setAttribute('aria-label', image.alt);

    // Reuse native image lazy loading for posters farther down the page.
    const loadPoster = () => {
        video.poster = image.src;
        image.replaceWith(video);
        observer.observe(video);
    };
    video.addEventListener('error', () => {
        observer.unobserve(video);
        visible.delete(video);
        video.replaceWith(image);
    }, { once: true });
    if (image.complete) loadPoster();
    else {
        image.addEventListener('load', loadPoster, { once: true });
        image.addEventListener('error', loadPoster, { once: true });
    }
}
