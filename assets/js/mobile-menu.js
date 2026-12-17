(() => {
    const button = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".header .nav-links");
    if (!button || !nav)
        return;
    button.type = "button";
    if (!button.hasAttribute("aria-controls")) {
        button.setAttribute("aria-controls", nav.id || "primaryNavigation");
    }
    if (!nav.id)
        nav.id = "primaryNavigation";
    const desktopQuery = window.matchMedia("(min-width: 1101px)");
    const icon = button.querySelector("i");
    const setOpen = (open) => {
        nav.classList.toggle("open", open);
        button.setAttribute("aria-expanded", String(open));
        button.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
        nav.setAttribute("aria-hidden", String(!desktopQuery.matches && !open));
        if (icon) {
            icon.classList.toggle("fa-bars", !open);
            icon.classList.toggle("fa-xmark", open);
        }
    };
    button.addEventListener("click", () => {
        setOpen(button.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", (event) => {
        if (event.target.closest("a"))
            setOpen(false);
    });
    document.addEventListener("pointerdown", (event) => {
        if (button.getAttribute("aria-expanded") === "true" &&
            !button.contains(event.target) &&
            !nav.contains(event.target)) {
            setOpen(false);
        }
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" &&
            button.getAttribute("aria-expanded") === "true") {
            setOpen(false);
            button.focus();
        }
    });
    const syncViewport = () => {
        if (desktopQuery.matches)
            setOpen(false);
        else
            nav.setAttribute("aria-hidden", String(button.getAttribute("aria-expanded") !== "true"));
    };
    desktopQuery.addEventListener?.("change", syncViewport);
    window.addEventListener("orientationchange", syncViewport);
    setOpen(false);
})();

