/* search.js
   Site-wide search (videos + playlists + playlist tracks + tour DOM items)
   Needs in main.js:
     window.getMetallicaVideos = () => metallicaVideos;
     window.getPlaylists = () => playlists;
   And existing globals if you have them:
     openModal(videoId, videoObj)
     openPlaylistViewer(index)
*/

(() => {
    "use strict";

    // ---------- helpers ----------
    const $ = (sel, root = document) => root.querySelector(sel);

    const norm = (s) =>
        (s || "")
            .toString()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();

    const escapeHtml = (s) =>
        (s || "")
            .toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    const debounce = (fn, ms = 150) => {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), ms);
        };
    };

    const waitForData = async ({ tries = 120, interval = 50 } = {}) => {
        for (let i = 0; i < tries; i++) {
            const ok =
                typeof window.getMetallicaVideos === "function" &&
                typeof window.getPlaylists === "function";
            if (ok) return true;
            await new Promise((r) => setTimeout(r, interval));
        }
        return false;
    };

    // ---------- UI ----------
    function ensureSearchUI() {
        // Try to find an existing input
        let input =
            $("#siteSearch") ||
            $("#siteSearchInput") ||
            $(".site-search-input") ||
            $('[data-site-search="input"]');

        // If you don’t have one in HTML, we auto-inject a minimal one in the nav
        if (!input) {
            const nav = $(".nav") || document.body;
            const wrap = document.createElement("div");
            wrap.style.cssText = "position:relative;max-width:520px;width:100%;";
            wrap.innerHTML = `
        <input id="siteSearchInput" type="search" placeholder="Search videos, playlists, tour..."
          autocomplete="off"
          style="width:100%;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;outline:none;" />
      `;
            nav.appendChild(wrap);
            input = $("#siteSearchInput", wrap);
        }

        // Results panel
        let panel = $("#searchPanel");
        if (!panel) {
            panel = document.createElement("div");
            panel.id = "searchPanel";
            panel.setAttribute("role", "listbox");
            panel.style.cssText = `
        position: fixed;
        top: 84px;
        left: 50%;
        transform: translateX(-50%);
        width: min(980px, calc(100vw - 24px));
        max-height: min(70vh, 640px);
        overflow: auto;
        background: rgba(0,0,0,.88);
        border: 1px solid rgba(255,255,255,.12);
        border-radius: 14px;
        padding: 10px;
        z-index: 99999;
        display: none;
        backdrop-filter: blur(8px);
      `;
            document.body.appendChild(panel);
        }

        return { input, panel };
    }

    function renderEmpty(panel, q) {
        panel.innerHTML = `
      <div style="padding:14px 12px;color:rgba(255,255,255,.8);">
        No results for <b>${escapeHtml(q)}</b>
      </div>
    `;
    }

    function renderResults(panel, results, activeIndex) {
        const groups = {
            video: { title: "Videos", icon: "🎬" },
            playlist: { title: "Playlists", icon: "📁" },
            track: { title: "Playlist tracks", icon: "▶️" },
            tour: { title: "Tour", icon: "📍" }
        };

        const byType = results.reduce((acc, r) => {
            (acc[r.type] ||= []).push(r);
            return acc;
        }, {});

        const html = Object.keys(groups)
            .filter((t) => (byType[t] || []).length)
            .map((t) => {
                const g = groups[t];
                const items = byType[t]
                    .map((r) => {
                        const isActive = r._idx === activeIndex;
                        return `
              <div class="search-item"
                   data-idx="${r._idx}"
                   role="option"
                   aria-selected="${isActive ? "true" : "false"}"
                   style="
                     display:flex;gap:12px;align-items:center;
                     padding:10px 10px;border-radius:12px;
                     cursor:pointer;
                     background:${isActive ? "rgba(255,255,255,.12)" : "transparent"};
                   ">
                <div style="width:56px;height:38px;border-radius:10px;overflow:hidden;flex:0 0 auto;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;">
                  ${
                            r.thumb
                                ? `<img src="${escapeHtml(r.thumb)}" alt="" style="width:100%;height:100%;object-fit:cover;" loading="lazy">`
                                : `<span style="font-size:18px">${g.icon}</span>`
                        }
                </div>
                <div style="min-width:0;flex:1;">
                  <div style="color:#fff;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${escapeHtml(r.title)}
                  </div>
                  ${
                            r.subtitle
                                ? `<div style="color:rgba(255,255,255,.72);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                           ${escapeHtml(r.subtitle)}
                         </div>`
                                : ""
                        }
                </div>
                <div style="color:rgba(255,255,255,.55);font-size:12px;flex:0 0 auto;">${escapeHtml(g.title)}</div>
              </div>
            `;
                    })
                    .join("");

                return `
          <div style="padding:8px 6px 2px 6px;color:rgba(255,255,255,.7);font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;">
            ${g.title}
          </div>
          <div>${items}</div>
        `;
            })
            .join("");

        panel.innerHTML = html;
    }

    // ---------- search ----------
    function buildIndex() {
        const videos = (window.getMetallicaVideos?.() || []).map((v) => ({
            id: v.id,
            title: v.title || "Metallica Video",
            year: v.year || "",
            view_count: v.view_count || 0,
            duration: v.duration || 0
        }));

        const playlists = window.getPlaylists?.() || [];

        // Tour from DOM (your tourList is already rendered)
        const tourItems = Array.from(document.querySelectorAll("#tourList .tour-item")).map((el) => {
            const date = el.querySelector(".tour-date")?.textContent?.trim() || "";
            const loc = el.querySelector(".tour-location")?.textContent?.trim() || "";
            const venue = el.querySelector(".tour-venue")?.textContent?.trim() || "";
            const label = [date, loc, venue].filter(Boolean).join(" • ");
            return { date, loc, venue, label };
        });

        return { videos, playlists, tourItems };
    }

    function searchAll(q, idx) {
        const nq = norm(q);
        if (!nq) return [];

        const results = [];

        // Videos
        idx.videos.forEach((v) => {
            const hay = norm(`${v.title} ${v.id}`);
            if (hay.includes(nq)) {
                results.push({
                    type: "video",
                    title: v.title,
                    subtitle: `Video • ${v.id}`,
                    thumb: `https://img.youtube.com/vi/${v.id}/mqdefault.jpg`,
                    payload: { videoId: v.id, video: v }
                });
            }
        });

        // Playlists + Tracks
        idx.playlists.forEach((p, pIndex) => {
            const pname = p.name || "Playlist";
            const pdesc = p.description || "";
            const hay = norm(`${pname} ${pdesc}`);
            if (hay.includes(nq)) {
                const firstId = p.videos?.[0]?.id;
                results.push({
                    type: "playlist",
                    title: pname,
                    subtitle: `${(p.videos || []).length} tracks`,
                    thumb: p.thumbnail || (firstId ? `https://img.youtube.com/vi/${firstId}/mqdefault.jpg` : ""),
                    payload: { playlistIndex: pIndex }
                });
            }

            (p.videos || []).forEach((t) => {
                const tTitle = t.title || "Track";
                const th = norm(`${tTitle} ${t.id} ${pname}`);
                if (th.includes(nq)) {
                    results.push({
                        type: "track",
                        title: tTitle,
                        subtitle: `In: ${pname}`,
                        thumb: t.id ? `https://img.youtube.com/vi/${t.id}/mqdefault.jpg` : "",
                        payload: { videoId: t.id, video: t, playlistIndex: pIndex, playlistName: pname }
                    });
                }
            });
        });

        // Tour
        idx.tourItems.forEach((t) => {
            const hay = norm(`${t.date} ${t.loc} ${t.venue}`);
            if (hay.includes(nq)) {
                results.push({
                    type: "tour",
                    title: t.loc || "Tour date",
                    subtitle: [t.date, t.venue].filter(Boolean).join(" • "),
                    thumb: "",
                    payload: { label: t.label }
                });
            }
        });

        // simple ranking: exact start > includes, plus type preference
        const typeWeight = { playlist: 4, track: 3, video: 2, tour: 1 };
        results.sort((a, b) => {
            const aKey = norm(a.title);
            const bKey = norm(b.title);
            const aScore = (aKey.startsWith(nq) ? 50 : 0) + (aKey.includes(nq) ? 10 : 0) + (typeWeight[a.type] || 0);
            const bScore = (bKey.startsWith(nq) ? 50 : 0) + (bKey.includes(nq) ? 10 : 0) + (typeWeight[b.type] || 0);
            return bScore - aScore;
        });

        return results.slice(0, 40);
    }

    // ---------- actions ----------
    function runResult(r) {
        if (!r) return;

        if (r.type === "video") {
            const { videoId, video } = r.payload || {};
            if (videoId && typeof window.openModal === "function") {
                window.openModal(videoId, video);
            }
            return;
        }

        if (r.type === "playlist") {
            const { playlistIndex } = r.payload || {};
            if (Number.isInteger(playlistIndex) && typeof window.openPlaylistViewer === "function") {
                window.openPlaylistViewer(playlistIndex);
            }
            return;
        }

        if (r.type === "track") {
            const { playlistIndex, videoId, video } = r.payload || {};
            if (Number.isInteger(playlistIndex) && typeof window.openPlaylistViewer === "function") {
                window.openPlaylistViewer(playlistIndex);
            }
            // open modal after a tiny delay so UI switches first
            if (videoId && typeof window.openModal === "function") {
                setTimeout(() => window.openModal(videoId, { title: video?.title || "Track", duration: video?.duration || 0, view_count: 0 }), 150);
            }
            return;
        }

        if (r.type === "tour") {
            const section = document.getElementById("tour");
            if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
        }
    }

    // ---------- init ----------
    async function initSiteSearch() {
        const ok = await waitForData();
        const { input, panel } = ensureSearchUI();

        if (!ok) {
            console.warn("search.js: data getters not ready (window.getMetallicaVideos/getPlaylists).");
        }

        let index = buildIndex();
        let results = [];
        let activeIndex = 0;
        let open = false;

        const close = () => {
            open = false;
            panel.style.display = "none";
            panel.innerHTML = "";
        };

        const openPanel = () => {
            open = true;
            panel.style.display = "block";
        };

        const refreshIndex = () => {
            index = buildIndex();
        };

        const doSearch = debounce((q) => {
            refreshIndex();
            results = searchAll(q, index).map((r, i) => ({ ...r, _idx: i }));
            activeIndex = 0;

            if (!q.trim()) {
                close();
                return;
            }

            openPanel();
            if (!results.length) {
                renderEmpty(panel, q);
            } else {
                renderResults(panel, results, activeIndex);
            }
        }, 120);

        input.addEventListener("input", (e) => doSearch(e.target.value));

        input.addEventListener("focus", () => {
            if (input.value.trim()) {
                // show last results
                openPanel();
            }
        });

        document.addEventListener("click", (e) => {
            if (e.target === input) return;
            if (panel.contains(e.target)) return;
            close();
        });

        // click on result
        panel.addEventListener("click", (e) => {
            const item = e.target.closest(".search-item");
            if (!item) return;
            const idx = Number(item.dataset.idx);
            const r = results[idx];
            runResult(r);
            close();
        });

        // keyboard navigation
        input.addEventListener("keydown", (e) => {
            if (!open) return;

            if (e.key === "Escape") {
                e.preventDefault();
                close();
                return;
            }

            if (!results.length) return;

            if (e.key === "ArrowDown") {
                e.preventDefault();
                activeIndex = Math.min(activeIndex + 1, results.length - 1);
                renderResults(panel, results, activeIndex);
                panel.querySelector(`[data-idx="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
            }

            if (e.key === "ArrowUp") {
                e.preventDefault();
                activeIndex = Math.max(activeIndex - 1, 0);
                renderResults(panel, results, activeIndex);
                panel.querySelector(`[data-idx="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
            }

            if (e.key === "Enter") {
                e.preventDefault();
                runResult(results[activeIndex]);
                close();
            }
        });

        // Optional: allow other code to force re-index
        window.refreshSiteSearchIndex = refreshIndex;
    }

    // expose init
    window.initSiteSearch = initSiteSearch;

    document.addEventListener("DOMContentLoaded", () => {
        initSiteSearch();
    });
})();