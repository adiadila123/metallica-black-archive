/**
 * scroll.js - Netflix-like horizontal scrolling for the Playlists row (#playlistsGrid)
 *
 * Features:
 * - Mouse wheel / trackpad vertical scroll is converted to horizontal scroll while hovering the row.
 * - Smooth horizontal scroll.
 * - Auto re-initialises after the grid is shown again (e.g., "Back to playlists").
 * - Adds optional left/right arrow buttons (injected) for a Netflix feel.
 *
 * Usage:
 * 1) Include after your main JS:
 *    <script src="scroll.js" defer></script>
 *    (or <script src="js/scroll.js" defer></script> depending on your structure)
 *
 * 2) Call window.initPlaylistHorizontalScroll() after you render playlists,
 *    and also inside closePlaylistViewer() after you show the grid again.
 */

(function () {
    "use strict";

    const SELECTOR = "#playlistsGrid";

    function qs(sel) { return document.querySelector(sel); }

    function ensureRowStyles(row) {
        // Local inline styles so it works even if CSS is missing.
        row.style.overflowX = "auto";
        row.style.overflowY = "hidden";
        row.style.display = "flex";
        row.style.flexWrap = "nowrap";
        row.style.gap = row.style.gap || "16px";
        row.style.scrollBehavior = "smooth";
        row.style.webkitOverflowScrolling = "touch";
        row.style.overscrollBehaviorX = "contain";
    }

    function attachWheelToHorizontal(row) {
        if (row.__wheelToHorizontalAttached) return;
        row.__wheelToHorizontalAttached = true;

        row.addEventListener("wheel", (e) => {
            const absY = Math.abs(e.deltaY);
            const absX = Math.abs(e.deltaX);

            // Trackpads often send deltaX already - let that pass through.
            if (absY > absX) {
                e.preventDefault();
                const delta = e.deltaY + e.deltaX;
                row.scrollLeft += delta;
            }
        }, { passive: false });
    }

    function ensureArrowStyles() {
        if (document.getElementById("playlistRowArrowStyles")) return;

        const style = document.createElement("style");
        style.id = "playlistRowArrowStyles";
        style.textContent = `
      /* injected by scroll.js */
      .playlist-row-arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 44px;
        height: 44px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.25);
        background: rgba(0,0,0,0.55);
        color: #fff;
        font-size: 28px;
        line-height: 42px;
        cursor: pointer;
        z-index: 50;
        user-select: none;
        display: grid;
        place-items: center;
        backdrop-filter: blur(4px);
        opacity: 0;
        transition: opacity 180ms ease;
      }
      .playlist-row-arrow-left { left: 10px; }
      .playlist-row-arrow-right { right: 10px; }
      .playlist-row-arrow[disabled] { opacity: 0.35 !important; cursor: default; }
      /* show arrows on hover like Netflix */
      #playlistsGrid:hover ~ .playlist-row-arrow,
      #playlistsGrid:hover .playlist-row-arrow,
      #playlistsGrid-parent:hover .playlist-row-arrow { opacity: 1; }
      @media (pointer: coarse) {
        .playlist-row-arrow { opacity: 1; }
      }
    `;
        document.head.appendChild(style);
    }

    function createArrowButton(direction) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `playlist-row-arrow playlist-row-arrow-${direction}`;
        btn.setAttribute("aria-label", direction === "left" ? "Scroll left" : "Scroll right");
        btn.innerHTML = direction === "left" ? "‹" : "›";
        return btn;
    }

    function attachArrows(row) {
        // Avoid duplicates
        if (row.__arrowsAttached) return;
        row.__arrowsAttached = true;

        ensureArrowStyles();

        // Host: row's parent (recommended) or row itself.
        const host = row.parentElement || row;

        // Ensure host can position absolute children
        const computed = window.getComputedStyle(host);
        if (computed.position === "static") host.style.position = "relative";

        // Tag host for CSS selector convenience
        if (!host.id) host.id = "playlistsGrid-parent";

        const leftBtn = createArrowButton("left");
        const rightBtn = createArrowButton("right");

        function updateDisabled() {
            const maxScroll = row.scrollWidth - row.clientWidth;
            leftBtn.disabled = row.scrollLeft <= 0;
            rightBtn.disabled = row.scrollLeft >= maxScroll - 1;
        }

        function scrollByViewport(dir) {
            const amount = Math.max(240, Math.floor(row.clientWidth * 0.85));
            row.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
        }

        leftBtn.addEventListener("click", () => scrollByViewport("left"));
        rightBtn.addEventListener("click", () => scrollByViewport("right"));

        row.addEventListener("scroll", updateDisabled, { passive: true });
        window.addEventListener("resize", updateDisabled, { passive: true });

        host.appendChild(leftBtn);
        host.appendChild(rightBtn);

        requestAnimationFrame(updateDisabled);
    }

    function initPlaylistHorizontalScroll() {
        const row = qs(SELECTOR);
        if (!row) return false;

        ensureRowStyles(row);
        attachWheelToHorizontal(row);
        attachArrows(row);
        return true;
    }

    // Expose globally so main.js can call it after render & after "Back to playlists"
    window.initPlaylistHorizontalScroll = initPlaylistHorizontalScroll;

    // Auto-init on load
    document.addEventListener("DOMContentLoaded", () => {
        initPlaylistHorizontalScroll();
    });

})();