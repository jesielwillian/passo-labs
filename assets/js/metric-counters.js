(() => {
    const counters = document.querySelectorAll(".metric-counter[data-count]");
    if (!counters.length)
        return;
    const formatValue = (value, pad) => String(value).padStart(pad, "0");
    const animateCounter = (element) => {
        if (element.dataset.counted === "true")
            return;
        element.dataset.counted = "true";
        const target = Number(element.dataset.count);
        const pad = Math.max(0, Number(element.dataset.pad) || 0);
        if (!Number.isFinite(target))
            return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            element.textContent = formatValue(target, pad);
            return;
        }
        const duration = 1500;
        const startTime = performance.now();
        const tick = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(target * eased);
            element.textContent = formatValue(current, pad);
            if (progress < 1)
                requestAnimationFrame(tick);
            else
                element.textContent = formatValue(target, pad);
        };
        requestAnimationFrame(tick);
    };
    counters.forEach((counter) => {
        const pad = Math.max(0, Number(counter.dataset.pad) || 0);
        counter.textContent = formatValue(0, pad);
    });
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });
        counters.forEach((counter) => observer.observe(counter));
    }
    else {
        counters.forEach(animateCounter);
    }
})();

