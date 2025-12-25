// DOM Elements
const cursor = document.querySelector('.cursor');
const cursorFollower = document.querySelector('.cursor-follower');
const nav = document.querySelector('.nav');
const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const videoGrid = document.getElementById('videoGrid');
const statsGrid = document.getElementById('statsGrid');
const tourList = document.getElementById('tourList');
const videoModal = document.getElementById('videoModal');
const modalClose = document.getElementById('modalClose');
const modalIframe = document.getElementById('modalIframe');
const modalTitle = document.getElementById('modalTitle');
const modalMeta = document.getElementById('modalMeta');
const featuredIframe = document.getElementById('featuredIframe');
const featuredTitle = document.getElementById('featuredTitle');
const featuredViews = document.getElementById('featuredViews');
const featuredDuration = document.getElementById('featuredDuration');
const particles = document.getElementById('particles');
const heroVideo = document.getElementById('heroVideo');
const videoPagination = document.getElementById('videoPagination');
const playlistsGrid = document.getElementById('playlistsGrid');
const playlistViewer = document.getElementById('playlistViewer');
const playlistViewerTitle = document.getElementById('playlistViewerTitle');
const playlistVideos = document.getElementById('playlistVideos');
const playlistPagination = document.getElementById('playlistPagination');
const backToTopBtn = document.querySelector('.back-to-top');

// Data storage
let metallicaVideos = [];
let lyricVideos = [];
let playlists = [];
let currentVideoPage = 1;
let currentPlaylistPage = 1;
const videosPerPage = 6;
const playlistVideosPerPage = 8;


// HERO: only these 4 videos, random
const HERO_VIDEO_IDS = [
    "VY0YYXywJ0k",
    "4dLNm973lhE",
    "s3ll3QCJrt0",
    "XnenxQ6_xPU"
];
// Custom Cursor
let mouseX = 0, mouseY = 0;
let cursorX = 0, cursorY = 0;
let followerX = 0, followerY = 0;

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

function animateCursor() {
    cursorX += (mouseX - cursorX) * 0.15;
    cursorY += (mouseY - cursorY) * 0.15;
    followerX += (mouseX - followerX) * 0.2;
    followerY += (mouseY - followerY) * 0.2;

    if (cursor) {
        cursor.style.left = cursorX - 10 + 'px';
        cursor.style.top = cursorY - 10 + 'px';
    }
    if (cursorFollower) {
        cursorFollower.style.left = followerX - 4 + 'px';
        cursorFollower.style.top = followerY - 4 + 'px';
    }

    requestAnimationFrame(animateCursor);
}
animateCursor();

// Navigation scroll effect
window.addEventListener('scroll', () => {
    if (nav) {
        if (window.scrollY > 100) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    }
});

// Mobile menu toggle
if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
        menuToggle.setAttribute('aria-expanded', !isExpanded);
        menuToggle.classList.toggle('active');
        mobileMenu?.classList.toggle('active');
    });
}

// Close mobile menu on link click
if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            menuToggle?.classList.remove('active');
            mobileMenu.classList.remove('active');
        });
    });
}

// Create particles
function createParticles() {
    if (!particles) return;

    for (let i = 0; i < 50; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 15 + 's';
        particle.style.animationDuration = (10 + Math.random() * 10) + 's';
        particles.appendChild(particle);
    }
}
createParticles();

// Extract video ID from URL
function extractVideoId(url) {
    const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
    return match ? match[1] : null;
}

// Format numbers
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

// Format duration
function formatDuration(seconds) {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Load JSON data
async function loadData() {
    try {
        // Load Metallica videos
        const videosResponse = await fetch('data/Metallica.json');
        if (videosResponse.ok) {
            const data = await videosResponse.json();
            metallicaVideos = (data.videos || [])
                .map(v => ({
                    ...v,
                    id: v.id || extractVideoId(v.url || ''),
                    view_count: Number(v.view_count || 0),
                    duration: Number(v.duration || 0)
                }))
                .filter(v => v.id);
        }

        // Load Lyric Videos (used for the HERO background + also exposed as a playlist)
        try {
            const lyricsResponse = await fetch('data/LyricVideoMetallica.json');
            if (lyricsResponse.ok) {
                const data = await lyricsResponse.json();

                lyricVideos = (data.embeds || []).map(embed => ({
                    src: embed.src,
                    embedSrc: embed.src
                })).filter(x => x.embedSrc);

                const lyricPlaylistVideos = (data.embeds || []).map((embed, idx) => {
                    const videoId = embed.src.split('/embed/')[1]?.split('?')[0] || '';
                    if (!videoId) return null;
                    return {
                        id: videoId,
                        title: `Lyric Video ${String(idx + 1).padStart(2, '0')}`,
                        duration: 0,
                        year: 0
                    };
                }).filter(Boolean);

                if (lyricPlaylistVideos.length > 0) {
                    const exists = playlists.find(p => p.name === 'Lyric Videos');
                    if (!exists) {
                        playlists.push({
                            name: 'Lyric Videos',
                            description: 'Metallica lyric videos (moved into Playlists).',
                            thumbnail: `https://img.youtube.com/vi/${lyricPlaylistVideos[0].id}/maxresdefault.jpg`,
                            videos: lyricPlaylistVideos,
                            source: 'LyricVideoMetallica.json'
                        });
                    }
                }
            }
        } catch (e) {
            console.warn('⚠️ Could not load lyric videos:', e);
        }

        // Load Playlists dynamically from folder
        await loadPlaylistsFromFolder();

        // Load user playlists from localStorage
        loadUserPlaylists();

        // Sort playlists by name (including lyric + user playlists)
        playlists.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        // ✅ EXPOSE DATA FOR search.js (IMPORTANT)
        window.getMetallicaVideos = () => metallicaVideos;
        window.getPlaylists = () => playlists;

        // Initialize
        init();
    } catch (error) {
        console.error('Error loading data:', error);

        // Fallback to embedded data
        initializeFallbackData();

        // ✅ EXPOSE DATA FOR search.js EVEN IN FALLBACK
        window.getMetallicaVideos = () => metallicaVideos;
        window.getPlaylists = () => playlists;

        init();
    }
}

// Load all JSON files from playlists folder
async function loadPlaylistsFromFolder() {
    try {

        // Preferred: load playlist file names from a manifest (works on static hosting)
        let files = [];
        try {
            const indexRes = await fetch('data/playlists/index.json');
            if (indexRes.ok) {
                const indexData = await indexRes.json();
                files = Array.isArray(indexData.files) ? indexData.files : [];
            }
        } catch (e) {
            // ignore and fall back
        }

        // Fallback: known playlist files (keeps project working even without index.json)
        if (files.length === 0) {
            files = ['LoadRemastered.json', '2025Tour.json', 'M72WorldTour.json'];
        }

        for (const fileName of files) {
            const filePath = fileName.startsWith('data/playlists/')
                ? fileName
                : `data/playlists/${fileName}`;

            try {
                const response = await fetch(filePath);
                if (!response.ok) continue;

                const playlist = await response.json();
                playlists.push({
                    name: playlist.name,
                    description: playlist.description,
                    thumbnail: playlist.thumbnail,
                    efaultVideoThumbnail: playlist.defaultVideoThumbnail || null,
                    videos: playlist.videos || [],
                    filePath
                });
            } catch (err) {
                console.warn(`Could not load playlist: ${filePath}`, err);
            }
        }

        playlists.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } catch (error) {
        console.error('Error loading playlists:', error);
    }
}

// Fallback data if JSON loading fails
function initializeFallbackData() {
    metallicaVideos = [
        {
            title: "Metallica: Official Video 1",
            url: "https://www.youtube.com/watch?v=NVXxXclLNyE",
            id: "NVXxXclLNyE",
            duration: 300.0,
            view_count: 100000
        },
        {
            title: "Metallica: Official Video 2",
            url: "https://www.youtube.com/watch?v=T-6Cx-VxXxI",
            id: "T-6Cx-VxXxI",
            duration: 250.0,
            view_count: 120000
        },
        {
            title: "Metallica: Official Video 3",
            url: "https://www.youtube.com/watch?v=hucsz2l8AFU",
            id: "hucsz2l8AFU",
            duration: 195.0,
            view_count: 87000
        },
        {
            title: "Metallica: Official Video 4",
            url: "https://www.youtube.com/watch?v=YBq9Kfdp6O4",
            id: "YBq9Kfdp6O4",
            duration: 310.0,
            view_count: 123000
        },
        {
            title: "Metallica: Official Video 5",
            url: "https://www.youtube.com/watch?v=Lu37zDGvp0s",
            id: "Lu37zDGvp0s",
            duration: 285.0,
            view_count: 98000
        },
        {
            title: "Metallica: Official Video 6",
            url: "https://www.youtube.com/watch?v=Ui1OBxlWvvE",
            id: "Ui1OBxlWvvE",
            duration: 355.0,
            view_count: 156000
        },
        {
            title: "Metallica: Official Video 7",
            url: "https://www.youtube.com/watch?v=edkV2e0wYxs",
            id: "edkV2e0wYxs",
            duration: 275.0,
            view_count: 112000
        },
        {
            title: "Metallica: Official Video 8",
            url: "https://www.youtube.com/watch?v=WM8bTdBs-cw",
            id: "WM8bTdBs-cw",
            duration: 320.0,
            view_count: 134000
        },
        {
            title: "Metallica: Official Video 9",
            url: "https://www.youtube.com/watch?v=8NhKK8Y-wIo",
            id: "8NhKK8Y-wIo",
            duration: 295.0,
            view_count: 89000
        },
        {
            title: "Metallica: Official Video 10",
            url: "https://www.youtube.com/watch?v=CD-E-LDc384",
            id: "CD-E-LDc384",
            duration: 340.0,
            view_count: 167000
        },
        {
            title: "Metallica: Official Video 11",
            url: "https://www.youtube.com/watch?v=DDGhKS6bSAE",
            id: "DDGhKS6bSAE",
            duration: 265.0,
            view_count: 78000
        },
        {
            title: "Metallica: Official Video 12",
            url: "https://www.youtube.com/watch?v=YwEsPizQVNc",
            id: "YwEsPizQVNc",
            duration: 225.0,
            view_count: 92000
        },
        {
            title: "Metallica: Official Video 13",
            url: "https://www.youtube.com/watch?v=tAGnKpE4NCI",
            id: "tAGnKpE4NCI",
            duration: 380.0,
            view_count: 189000
        },
        {
            title: "Metallica: Official Video 14",
            url: "https://www.youtube.com/watch?v=dHUHxTiPFUU",
            id: "dHUHxTiPFUU",
            duration: 290.0,
            view_count: 145000
        },
        {
            title: "Metallica: Official Video 15",
            url: "https://www.youtube.com/watch?v=A8MO7fkZc5o",
            id: "A8MO7fkZc5o",
            duration: 315.0,
            view_count: 176000
        },
        {
            title: "Metallica: Official Video 16",
            url: "https://www.youtube.com/watch?v=RDN4awrpPQQ",
            id: "RDN4awrpPQQ",
            duration: 245.0,
            view_count: 67000
        },
        {
            title: "Metallica: Official Video 17",
            url: "https://www.youtube.com/watch?v=G-Bn_kD6QN4",
            id: "G-Bn_kD6QN4",
            duration: 305.0,
            view_count: 128000
        },
        {
            title: "Metallica: Official Video 18",
            url: "https://www.youtube.com/watch?v=G1cjHbXdU0s",
            id: "G1cjHbXdU0s",
            duration: 270.0,
            view_count: 105000
        },
        {
            title: "Metallica: Official Video 19",
            url: "https://www.youtube.com/watch?v=qPOTEs_yTJo",
            id: "qPOTEs_yTJo",
            duration: 335.0,
            view_count: 153000
        },
        {
            title: "Metallica: Official Video 20",
            url: "https://www.youtube.com/watch?v=boanuwUMNNQ",
            id: "boanuwUMNNQ",
            duration: 280.0,
            view_count: 94000
        },
        {
            title: "Metallica: Official Video 21",
            url: "https://www.youtube.com/watch?v=Fd9ohpDDCRU",
            id: "Fd9ohpDDCRU",
            duration: 350.0,
            view_count: 172000
        },
        {
            title: "Metallica: Official Video 22",
            url: "https://www.youtube.com/watch?v=nYSDC3cHoZs",
            id: "nYSDC3cHoZs",
            duration: 255.0,
            view_count: 88000
        },
        {
            title: "Metallica: Official Video 23",
            url: "https://www.youtube.com/watch?v=3rFoGVkZ29w",
            id: "3rFoGVkZ29w",
            duration: 325.0,
            view_count: 141000
        },
        {
            title: "Metallica: Official Video 24",
            url: "https://www.youtube.com/watch?v=Sq3eLdixvCc",
            id: "Sq3eLdixvCc",
            duration: 295.0,
            view_count: 119000
        },
        {
            title: "Metallica: Official Video 25",
            url: "https://www.youtube.com/watch?v=lyodOpUxgHA",
            id: "lyodOpUxgHA",
            duration: 260.0,
            view_count: 76000
        },
        {
            title: "Metallica: Official Video 26",
            url: "https://www.youtube.com/watch?v=K6AJuRK2NE4",
            id: "K6AJuRK2NE4",
            duration: 375.0,
            view_count: 198000
        },
        {
            title: "Metallica: Official Video 27",
            url: "https://www.youtube.com/watch?v=EFqjDXy9s5A",
            id: "EFqjDXy9s5A",
            duration: 285.0,
            view_count: 133000
        },
        {
            title: "Metallica: Official Video 28",
            url: "https://www.youtube.com/watch?v=MNKg73kQLjs",
            id: "MNKg73kQLjs",
            duration: 310.0,
            view_count: 162000
        },
        {
            title: "Metallica: Official Video 29",
            url: "https://www.youtube.com/watch?v=eqPI5QKho2I",
            id: "eqPI5QKho2I",
            duration: 275.0,
            view_count: 101000
        },
        {
            title: "Metallica: Official Video 30",
            url: "https://www.youtube.com/watch?v=hx27NL_iqEM",
            id: "hx27NL_iqEM",
            duration: 345.0,
            view_count: 184000
        },
        {
            title: "Metallica: Official Video 31",
            url: "https://www.youtube.com/watch?v=uhBHL3v4d3I",
            id: "uhBHL3v4d3I",
            duration: 235.0,
            view_count: 82000
        },
        {
            title: "Metallica: Official Video 32",
            url: "https://www.youtube.com/watch?v=4tdKl-gTpZg",
            id: "4tdKl-gTpZg",
            duration: 330.0,
            view_count: 149000
        },
        {
            title: "Metallica: Official Video 33",
            url: "https://www.youtube.com/watch?v=JFAcOnhcpGA",
            id: "JFAcOnhcpGA",
            duration: 290.0,
            view_count: 115000
        },
        {
            title: "Metallica: Official Video 34",
            url: "https://www.youtube.com/watch?v=ZChXK2rdr9M",
            id: "ZChXK2rdr9M",
            duration: 365.0,
            view_count: 193000
        },
        {
            title: "Metallica: Official Video 35",
            url: "https://www.youtube.com/watch?v=tUVr2xnGIEo",
            id: "tUVr2xnGIEo",
            duration: 250.0,
            view_count: 91000
        },
        {
            title: "Metallica: Official Video 36",
            url: "https://www.youtube.com/watch?v=QlF4rhAbwyc",
            id: "QlF4rhAbwyc",
            duration: 340.0,
            view_count: 178000
        },
        {
            title: "Metallica: Official Video 37",
            url: "https://www.youtube.com/watch?v=y8OnoxKotPQ",
            id: "y8OnoxKotPQ",
            duration: 265.0,
            view_count: 83000
        },
        {
            title: "Metallica: Official Video 38",
            url: "https://www.youtube.com/watch?v=0UibQe4d6eE",
            id: "0UibQe4d6eE",
            duration: 315.0,
            view_count: 159000
        },
        {
            title: "Metallica: Official Video 39",
            url: "https://www.youtube.com/watch?v=kXYiU_JCYtU",
            id: "kXYiU_JCYtU",
            duration: 295.0,
            view_count: 108000
        },
        {
            title: "Metallica: Official Video 40",
            url: "https://www.youtube.com/watch?v=csusTKhMhn0",
            id: "csusTKhMhn0",
            duration: 285.0,
            view_count: 96000
        },
        {
            title: "Metallica: Official Video 41",
            url: "https://www.youtube.com/watch?v=qFLhGq0060w",
            id: "qFLhGq0060w",
            duration: 320.0,
            view_count: 175000
        }
    ];

    lyricVideos = [
        { src: "https://www.youtube.com/embed/VY0YYXywJ0k" },
        { src: "https://www.youtube.com/embed/4dLNm973lhE" },
        { src: "https://www.youtube.com/embed/s3ll3QCJrt0" },
        { src: "https://www.youtube.com/embed/XnenxQ6_xPU" },
        { src: "https://www.youtube.com/embed/NC755KNtOD0" },
        { src: "https://www.youtube.com/embed/1z2w5xJ80cQ" },
        { src: "https://www.youtube.com/embed/fmgkrhA_ObI" },
        { src: "https://www.youtube.com/embed/nXyDagalI3U" },
        { src: "https://www.youtube.com/embed/abuWJOwGWNo" },
        { src: "https://www.youtube.com/embed/B1WOTq4LmnA" },
        { src: "https://www.youtube.com/embed/chuCBmiONLg" },
        { src: "https://www.youtube.com/embed/HvvwrdzMwv8" },
        { src: "https://www.youtube.com/embed/TiRyJWMnk8o" }
    ];

    // Fallback playlist data
    playlists = [
        {
            name: "Load (Remastered) – Music Videos",
            description: "Playlist oficial cu videoclipuri remasterizate din albumul Load.",
            thumbnail: "https://img.youtube.com/vi/eRV9uPr4Dz4/maxresdefault.jpg",
            videos: [
                { title: "Until It Sleeps", id: "eRV9uPr4Dz4", duration: 270, year: 1996 },
                { title: "Hero of the Day", id: "CBJey2dkiAI", duration: 256, year: 1996 },
                { title: "Mama Said", id: "4FKYsUEuvIo", duration: 290, year: 1996 },
                { title: "King Nothing", id: "V5j8lz4oD4Q", duration: 341, year: 1996 }
            ]
        },
        {
            name: "2025 Tour Videos",
            description: "Playlist cu videoclipuri YouTube din tour-ul 2025.",
            thumbnail: "https://img.youtube.com/vi/_UsT_UywHE0/maxresdefault.jpg",
            videos: [
                { title: "Tour Video 1", id: "_UsT_UywHE0", duration: 240, year: 2025 },
                { title: "Tour Video 2", id: "IjiwNx8pX_4", duration: 220, year: 2025 },
                { title: "Tour Video 3", id: "MgNj2lktu-I", duration: 195, year: 2025 },
                { title: "Tour Video 4", id: "wL1AkryaLp8", duration: 310, year: 2025 },
                { title: "Tour Video 5", id: "aAYAUhfpQn4", duration: 275, year: 2025 },
                { title: "Tour Video 6", id: "J6ZDNCBZ-T8", duration: 285, year: 2025 },
                { title: "Tour Video 7", id: "Q14ugl4bgPc", duration: 255, year: 2025 },
                { title: "Tour Video 8", id: "Z-N_vXKZvBE", duration: 320, year: 2025 }
            ]
        }
    ];
}

// Update hero stats
function updateHeroStats() {
    const totalVideos = metallicaVideos.length;
    const totalViews = metallicaVideos.reduce((sum, v) => sum + (v.view_count || 0), 0);
    const totalDuration = metallicaVideos.reduce((sum, v) => sum + (v.duration || 0), 0);

    animateNumber('heroVideos', totalVideos);
    animateNumber('heroViews', totalViews);
    animateNumber('heroDuration', Math.floor(totalDuration / 60));
}

function animateNumber(elementId, target) {
    const element = document.getElementById(elementId);
    if (!element) return;

    const duration = 2000;
    const start = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - start;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(target * easeOut);

        element.textContent = formatNumber(current);

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// Set random hero video
function setRandomHeroVideo() {
    if (!heroVideo) return;

    // Pick only from the 4 fixed HERO videos
    const last = localStorage.getItem('hero_last_video');
    let videoId = HERO_VIDEO_IDS[Math.floor(Math.random() * HERO_VIDEO_IDS.length)];

    // Avoid immediate repeat (when possible)
    if (HERO_VIDEO_IDS.length > 1) {
        let guard = 0;
        while (videoId === last && guard < 10) {
            videoId = HERO_VIDEO_IDS[Math.floor(Math.random() * HERO_VIDEO_IDS.length)];
            guard++;
        }
    }

    localStorage.setItem('hero_last_video', videoId);

    const origin = encodeURIComponent(window.location.origin);
    heroVideo.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&rel=0&modestbranding=1&playsinline=1&origin=${origin}`;
}

// Render video cards with pagination
function renderVideoCards() {
    if (!videoGrid) return;

    const start = (currentVideoPage - 1) * videosPerPage;
    const end = start + videosPerPage;
    const pageVideos = metallicaVideos.slice(start, end);

    videoGrid.innerHTML = pageVideos.map((video, index) => `
        <article class="video-card reveal" data-video-id="${video.id}" data-index="${start + index}">
            <div class="video-card-thumbnail">
                <img src="https://img.youtube.com/vi/${video.id}/maxresdefault.jpg" alt="${video.title || 'Metallica Video'}" loading="lazy">
                <div class="video-card-overlay">
                    <div class="play-icon"></div>
                </div>
                <span class="video-duration">${formatDuration(video.duration)}</span>
                <button class="add-to-playlist-btn" onclick="event.stopPropagation(); openPlaylistModal('${video.id}', '${(video.title || 'Metallica Video').replace(/'/g, "\\'")}', ${video.duration || 0})" title="Add to Playlist">
                    <svg viewBox="0 0 24 24">
                        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
                    </svg>
                </button>
            </div>
            <div class="video-card-info">
                <h3 class="video-card-title">${video.title || 'Metallica Video'}</h3>
                <div class="video-card-meta">
                    <span class="video-views">${formatNumber(video.view_count)} views</span>
                    <span>Official 2025</span>
                </div>
            </div>
        </article>
    `).join('');

    renderVideoPagination();

    // Add click handlers
    document.querySelectorAll('.video-card').forEach(card => {
        card.addEventListener('click', () => {
            const videoId = card.dataset.videoId;
            const index = parseInt(card.dataset.index);
            openModal(videoId, metallicaVideos[index]);
        });
    });
}

function renderVideoPagination() {
    if (!videoPagination) return;

    const totalPages = Math.ceil(metallicaVideos.length / videosPerPage);

    let paginationHTML = `
        <button class="pagination-btn" onclick="changeVideoPage(1)" ${currentVideoPage === 1 ? 'disabled' : ''} aria-label="Go to first page">
            &laquo; First
        </button>
        <button class="pagination-btn" onclick="changeVideoPage(${currentVideoPage - 1})" ${currentVideoPage === 1 ? 'disabled' : ''} aria-label="Go to previous page">
            &lsaquo;
        </button>
    `;

    // Calculate page numbers to show
    let pageNumbers = [];
    if (totalPages <= 5) {
        pageNumbers = [...Array(totalPages).keys()].map(i => i + 1);
    } else {
        if (currentVideoPage <= 3) {
            pageNumbers = [1, 2, 3, 4, '...', totalPages];
        } else if (currentVideoPage >= totalPages - 2) {
            pageNumbers = [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        } else {
            pageNumbers = [1, '...', currentVideoPage - 1, currentVideoPage, currentVideoPage + 1, '...', totalPages];
        }
    }

    pageNumbers.forEach(page => {
        if (page === '...') {
            paginationHTML += `<span class="pagination-info">...</span>`;
        } else {
            paginationHTML += `
                <button class="pagination-btn ${page === currentVideoPage ? 'active' : ''}" onclick="changeVideoPage(${page})">
                    ${page}
                </button>
            `;
        }
    });

    paginationHTML += `
        <button class="pagination-btn" onclick="changeVideoPage(${currentVideoPage + 1})" ${currentVideoPage === totalPages ? 'disabled' : ''} aria-label="Go to next page">
            &rsaquo;
        </button>
        <button class="pagination-btn" onclick="changeVideoPage(${totalPages})" ${currentVideoPage === totalPages ? 'disabled' : ''} aria-label="Go to last page">
            Last &raquo;
        </button>
    `;

    paginationHTML += `<span class="pagination-info" aria-live="polite">Page ${currentVideoPage} of ${totalPages}</span>`;

    videoPagination.innerHTML = paginationHTML;
}

function changeVideoPage(page) {
    const totalPages = Math.ceil(metallicaVideos.length / videosPerPage);
    if (page < 1 || page > totalPages) return;

    currentVideoPage = page;
    renderVideoCards();
    renderVideoPagination();

    // Scroll to video section
    const videoSection = document.getElementById('the-pit');
    if (videoSection) {
        videoSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}


// Render statistics
function renderStatistics() {
    if (!statsGrid) return;

    const totalViews = metallicaVideos.reduce((sum, v) => sum + (v.view_count || 0), 0);
    const totalDuration = metallicaVideos.reduce((sum, v) => sum + (v.duration || 0), 0);
    const avgViews = metallicaVideos.length > 0 ? Math.floor(totalViews / metallicaVideos.length) : 0;
    const hoursMusic = Math.floor(totalDuration / 3600);

    const stats = [
        {
            icon: '<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>',
            number: formatNumber(totalViews),
            label: 'Total Views'
        },
        {
            icon: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
            number: metallicaVideos.length,
            label: 'Videos'
        },
        {
            icon: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
            number: formatNumber(avgViews),
            label: 'Average Views'
        },
        {
            icon: '<svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>',
            number: hoursMusic,
            label: 'Hours of Music'
        }
    ];

    statsGrid.innerHTML = stats.map((stat, index) => `
        <div class="stat-card reveal" style="transition-delay: ${index * 0.1}s">
            <div class="stat-icon">${stat.icon}</div>
            <div class="stat-number">${stat.number}</div>
            <div class="stat-label">${stat.label}</div>
        </div>
    `).join('');
}

// Render tour dates
function renderTourDates() {
    if (!tourList) return;

    // Real M72 World Tour dates from official Metallica website
    const tourDates = [
        { date: "May 9, 2026", city: "Athens", country: "Greece", venue: "Olympic Stadium" },
        { date: "May 13, 2026", city: "Bucharest", country: "Romania", venue: "Arena Națională" },
        { date: "May 19, 2026", city: "Chorzów", country: "Poland", venue: "Stadion Śląski" },
        { date: "May 22, 2026", city: "Frankfurt", country: "Germany", venue: "Deutsche Bank Park" },
        { date: "May 24, 2026", city: "Frankfurt", country: "Germany", venue: "Deutsche Bank Park" },
        { date: "May 27, 2026", city: "Zürich", country: "Switzerland", venue: "Stadion Letzigrund" },
        { date: "May 30, 2026", city: "Berlin", country: "Germany", venue: "Olympiastadion" },
        { date: "June 3, 2026", city: "Bologna", country: "Italy", venue: "Stadio Renato Dall'Ara" },
        { date: "June 11, 2026", city: "Budapest", country: "Hungary", venue: "Puskás Aréna" },
        { date: "June 13, 2026", city: "Budapest", country: "Hungary", venue: "Puskás Aréna" },
        { date: "June 19, 2026", city: "Dublin", country: "Ireland", venue: "Aviva Stadium" },
        { date: "June 21, 2026", city: "Dublin", country: "Ireland", venue: "Aviva Stadium" },
        { date: "June 25, 2026", city: "Glasgow", country: "Scotland", venue: "Hampden Park" },
        { date: "June 28, 2026", city: "Cardiff", country: "Wales", venue: "Principality Stadium" },
        { date: "July 3, 2026", city: "London", country: "England", venue: "London Stadium" },
        { date: "July 5, 2026", city: "London", country: "England", venue: "London Stadium" }
    ];

    const officialTourUrl = 'https://www.metallica.com/tour/';

    // Show first 8 dates in the tour section
    tourList.innerHTML = tourDates.slice(0, 8).map((tour, index) => `
        <a href="${officialTourUrl}" target="_blank" rel="noopener noreferrer" class="tour-item-link">
            <div class="tour-item reveal" style="transition-delay: ${index * 0.05}s">
                <div class="tour-date">${tour.date}</div>
                <div class="tour-location">${tour.city}, ${tour.country}</div>
                <div class="tour-venue">${tour.venue}</div>
                <div class="tour-action">
                    <span>M72 World Tour</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                </div>
            </div>
        </a>
    `).join('');
}

// Set featured video
function setFeaturedVideo() {
    if (!featuredIframe || !featuredTitle || !featuredViews || !featuredDuration) return;
    if (!Array.isArray(metallicaVideos) || metallicaVideos.length === 0) return;

    // Most viewed video
    const mostViewed = metallicaVideos.reduce((max, video) =>
            (video.view_count || 0) > (max.view_count || 0) ? video : max
        , metallicaVideos[0]);

    if (!mostViewed || !mostViewed.id) return;

    const origin = encodeURIComponent(window.location.origin);
    featuredIframe.src = `https://www.youtube-nocookie.com/embed/${mostViewed.id}?autoplay=0&rel=0&modestbranding=1&origin=${origin}`;
    featuredTitle.textContent = mostViewed.title || 'Metallica - Featured';
    featuredViews.textContent = formatNumber(mostViewed.view_count || 0);
    featuredDuration.textContent = formatDuration(mostViewed.duration || 0);
}

// Modal functions
function openModal(videoId, video) {
    if (!videoModal || !modalIframe || !modalTitle || !modalMeta) return;

    modalIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    modalTitle.textContent = video?.title || 'Metallica Video';
    modalMeta.textContent = `${formatNumber(video?.view_count || 0)} views • ${formatDuration(video?.duration)}`;
    videoModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    if (!videoModal || !modalIframe) return;

    videoModal.classList.remove('active');
    modalIframe.src = '';
    document.body.style.overflow = '';
}

if (modalClose) {
    modalClose.addEventListener('click', closeModal);
}

if (videoModal) {
    videoModal.addEventListener('click', (e) => {
        if (e.target === videoModal) closeModal();
    });
}

// Escape key to close modal
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// Scroll reveal animation
function revealOnScroll() {
    const reveals = document.querySelectorAll('.reveal');
    const windowHeight = window.innerHeight;

    reveals.forEach(element => {
        const elementTop = element.getBoundingClientRect().top;
        const revealPoint = 150;

        if (elementTop < windowHeight - revealPoint) {
            element.classList.add('active');
        }
    });
}

// Intersection Observer for lazy loading
const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const img = entry.target;
            if (img.dataset.src) {
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
            }
            imageObserver.unobserve(img);
        }
    });
}, {
    rootMargin: '50px 0px',
    threshold: 0.01
});

// Intersection Observer for lazy loading
function renderPlaylists() {
    if (!playlistsGrid) return;

    if (playlists.length === 0) {
        playlistsGrid.innerHTML = `
            <div class="no-playlists" style="text-align: center; padding: 60px 20px; color: var(--chrome);">
                <p style="font-size: 1.2rem;">No playlists available.</p>
                <p style="margin-top: 10px;">Add JSON files to the <code>data/playlists/</code> folder</p>
            </div>
        `;
        return;
    }

    playlistsGrid.innerHTML = playlists.map((playlist, index) => `
        <article class="playlist-card reveal" onclick="openPlaylistViewer(${index})" style="transition-delay: ${index * 0.1}s">
            <div class="playlist-thumbnail">
                <img src="${playlist.thumbnail || (playlist.videos && playlist.videos[0] && playlist.videos[0].id ? 'https://img.youtube.com/vi/' + playlist.videos[0].id + '/maxresdefault.jpg' : 'https://img.youtube.com/vi/ummGD7b2uPM/maxresdefault.jpg')}" alt="${playlist.name}" loading="lazy">
                <div class="playlist-play-icon"></div>
                <div class="playlist-overlay">
                    <div class="playlist-count">
                        <svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
                        ${playlist.videos.length} tracks
                    </div>
                </div>
            </div>
            <div class="playlist-info">
                <h3 class="playlist-name">${playlist.name}</h3>
                <p class="playlist-description">${playlist.description}</p>
            </div>
        </article>
    `).join('');
}

// Open Playlist Viewer
function openPlaylistViewer(index) {
    const playlist = playlists[index];
    if (!playlist || !playlistViewer || !playlistViewerTitle || !playlistVideos) return;

    playlistViewerTitle.textContent = playlist.name;
    populatePlaylistSelector(playlist.name);
    currentPlaylistPage = 1; // Reset to first page
    renderPlaylistVideos();

    // Hide grid, show viewer
    playlistsGrid.style.display = 'none';
    playlistViewer.style.display = 'block';

    // Scroll to section
    const section = document.getElementById('playlists');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// Populate the playlist selector dropdown
function populatePlaylistSelector(currentPlaylistName) {
    const selector = document.getElementById('playlistSelector');
    if (!selector) return;

    // Clear existing options except the first one
    selector.innerHTML = '<option value="">Select a playlist...</option>';

    // Add all playlists as options
    playlists.forEach((playlist, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = playlist.name;
        if (playlist.name === currentPlaylistName) {
            option.selected = true;
        }
        selector.appendChild(option);
    });
}

// Switch to a different playlist
function switchPlaylist(playlistIndex) {
    if (playlistIndex === '') return;

    const index = parseInt(playlistIndex);
    const playlist = playlists[index];
    if (!playlist) return;

    playlistViewerTitle.textContent = playlist.name;
    currentPlaylistPage = 1; // Reset to first page
    renderPlaylistVideos();
}

// Render playlist videos with pagination
function renderPlaylistVideos() {
    const playlist = playlists.find(p => p.name === playlistViewerTitle.textContent);
    if (!playlist || !playlistVideos) return;

    const start = (currentPlaylistPage - 1) * playlistVideosPerPage;
    const end = start + playlistVideosPerPage;
    const pageVideos = playlist.videos.slice(start, end);

    playlistVideos.innerHTML = pageVideos.map((video, index) => `
        <article class="playlist-video-item reveal" onclick="playPlaylistVideo('${video.id}', '${(video.title || 'Unknown Video').replace(/'/g, "\\'")}', ${video.duration || 0})">
            <div class="playlist-video-thumbnail">
                <img src="https://img.youtube.com/vi/${video.id}/maxresdefault.jpg" alt="${video.title || 'Metallica Video'}" loading="lazy">
                <div class="playlist-video-overlay">
                    <div class="playlist-play-icon"></div>
                </div>
                <span class="playlist-video-duration">${formatDuration(video.duration)}</span>
            </div>
            <div class="playlist-video-info">
                <h3 class="playlist-video-title">${video.title || 'Unknown Video'}</h3>
                <div class="playlist-video-meta">
                    <span>${video.year || 'N/A'}</span>
                    <span>${formatDuration(video.duration)}</span>
                </div>
            </div>
        </article>
    `).join('');

    renderPlaylistPagination();
}

function renderPlaylistPagination() {
    const playlist = playlists.find(p => p.name === playlistViewerTitle.textContent);
    if (!playlist || !playlistPagination) return;

    const totalPages = Math.ceil(playlist.videos.length / playlistVideosPerPage);

    let paginationHTML = `
        <button class="pagination-btn" onclick="changePlaylistPage(1)" ${currentPlaylistPage === 1 ? 'disabled' : ''} aria-label="Go to first page">
            &laquo; First
        </button>
        <button class="pagination-btn" onclick="changePlaylistPage(${currentPlaylistPage - 1})" ${currentPlaylistPage === 1 ? 'disabled' : ''} aria-label="Go to previous page">
            &lsaquo;
        </button>
    `;

    // Calculate page numbers to show
    let pageNumbers = [];
    if (totalPages <= 5) {
        pageNumbers = [...Array(totalPages).keys()].map(i => i + 1);
    } else {
        if (currentPlaylistPage <= 3) {
            pageNumbers = [1, 2, 3, 4, '...', totalPages];
        } else if (currentPlaylistPage >= totalPages - 2) {
            pageNumbers = [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        } else {
            pageNumbers = [1, '...', currentPlaylistPage - 1, currentPlaylistPage, currentPlaylistPage + 1, '...', totalPages];
        }
    }

    pageNumbers.forEach(page => {
        if (page === '...') {
            paginationHTML += `<span class="pagination-info">...</span>`;
        } else {
            paginationHTML += `
                <button class="pagination-btn ${page === currentPlaylistPage ? 'active' : ''}" onclick="changePlaylistPage(${page})">
                    ${page}
                </button>
            `;
        }
    });

    paginationHTML += `
        <button class="pagination-btn" onclick="changePlaylistPage(${currentPlaylistPage + 1})" ${currentPlaylistPage === totalPages ? 'disabled' : ''} aria-label="Go to next page">
            &rsaquo;
        </button>
        <button class="pagination-btn" onclick="changePlaylistPage(${totalPages})" ${currentPlaylistPage === totalPages ? 'disabled' : ''} aria-label="Go to last page">
            Last &raquo;
        </button>
    `;

    paginationHTML += `<span class="pagination-info" aria-live="polite">Page ${currentPlaylistPage} of ${totalPages}</span>`;

    playlistPagination.innerHTML = paginationHTML;
}

function changePlaylistPage(page) {
    const playlist = playlists.find(p => p.name === playlistViewerTitle.textContent);
    if (!playlist) return;

    const totalPages = Math.ceil(playlist.videos.length / playlistVideosPerPage);
    if (page < 1 || page > totalPages) return;

    currentPlaylistPage = page;
    renderPlaylistVideos();

    // Scroll to playlist section
    const section = document.getElementById('playlists');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// Close Playlist Viewer
function closePlaylistViewer() {
    if (!playlistsGrid || !playlistViewer) return;

    playlistsGrid.style.display = 'grid';
    playlistViewer.style.display = 'none';

    // IMPORTANT: nu 'grid' — folosește layout-ul pentru scroll orizontal
    playlistsGrid.style.display = 'flex';

    // Reset the playlist selector
    const selector = document.getElementById('playlistSelector');
    if (selector) {
        selector.selectedIndex = 0;
    }
}

// Play video from playlist
function playPlaylistVideo(videoId, title, duration) {
    openModal(videoId, {
        title: title,
        duration: duration,
        view_count: 0
    });
}

// Make functions global
window.openPlaylistViewer = openPlaylistViewer;
window.closePlaylistViewer = closePlaylistViewer;
window.playPlaylistVideo = playPlaylistVideo;

// Initialize
function init() {
    // Hide loader
    setTimeout(() => {
        const loader = document.querySelector('.loader');
        if (loader) loader.classList.add('hidden');
    }, 1500);

    // Render content
    renderVideoCards();
    renderPlaylists();
    renderStatistics();
    renderTourDates();
    setFeaturedVideo();
    updateHeroStats();
    setRandomHeroVideo();
    setupBackToTop();

    // Scroll events
    window.addEventListener('scroll', revealOnScroll);
    revealOnScroll();

    // Observe images for lazy loading
    document.querySelectorAll('.video-card-thumbnail img').forEach(img => {
        imageObserver.observe(img);
    });
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Load M72 World Tour playlist from JSON
async function loadM72WorldTourPlaylist() {
    try {
        const response = await fetch('data/playlists/M72WorldTour.json');
        if (response.ok) {
            const data = await response.json();

            // Convert to our playlist format
            const m72Playlist = {
                name: data.name,
                description: data.description,
                thumbnail: "https://img.youtube.com/vi/_UsT_UywHE0/maxresdefault.jpg",
                videos: data.videos.map(video => ({
                    title: video.title,
                    id: video.id,
                    duration: video.duration,
                    year: video.year
                })),
                source: 'M72WorldTour.json'
            };

            // Add to playlists if not already exists
            const existingPlaylist = playlists.find(p => p.name === m72Playlist.name);
            if (!existingPlaylist) {
                playlists.push(m72Playlist);
                console.log(`✅ Loaded M72 World Tour playlist with ${m72Playlist.videos.length} videos`);
            }
        }
    } catch (error) {
        console.warn('⚠️ Could not load M72 World Tour playlist:', error);
    }
}

// Open playlist selection modal
function openPlaylistModal(videoId, title, duration) {
    const modal = document.getElementById('playlistModal');
    const list = document.getElementById('playlistSelectionList');

    if (!modal || !list) return;

    // Store current video info
    window.currentVideoToAdd = { id: videoId, title, duration };

    // Generate playlist options
    let playlistHTML = '';
    playlists.forEach(playlist => {
        const isInPlaylist = playlist.videos.some(v => v.id === videoId);
        playlistHTML += `
            <div class="playlist-option" data-playlist-name="${playlist.name}">
                <input type="checkbox" id="playlist-${playlist.name.replace(/\s+/g, '-')}" ${isInPlaylist ? 'checked' : ''}>
                <div class="playlist-info">
                    <div class="playlist-name">${playlist.name}</div>
                    <div class="playlist-description">${playlist.description}</div>
                </div>
            </div>
        `;
    });

    list.innerHTML = playlistHTML;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close playlist modal
function closePlaylistModal() {
    const modal = document.getElementById('playlistModal');
    if (!modal) return;

    modal.classList.remove('active');
    document.body.style.overflow = '';
    window.currentVideoToAdd = null;
}

// Save video to selected playlists
function saveToPlaylists() {
    const video = window.currentVideoToAdd;
    if (!video) return;

    const checkboxes = document.querySelectorAll('.playlist-option input[type="checkbox"]');
    const options = document.querySelectorAll('.playlist-option');

    checkboxes.forEach((checkbox, index) => {
        const playlistName = options[index].dataset.playlistName;
        const playlist = playlists.find(p => p.name === playlistName);

        if (!playlist) return;

        const isAlreadyInPlaylist = playlist.videos.some(v => v.id === video.id);

        if (checkbox.checked && !isAlreadyInPlaylist) {
            // Add video to playlist
            playlist.videos.push({
                title: video.title,
                id: video.id,
                duration: video.duration,
                year: new Date().getFullYear()
            });
            console.log(`✅ Added "${video.title}" to ${playlistName}`);
        } else if (!checkbox.checked && isAlreadyInPlaylist) {
            // Remove video from playlist
            playlist.videos = playlist.videos.filter(v => v.id !== video.id);
            console.log(`❌ Removed "${video.title}" from ${playlistName}`);
        }
    });

    // Save to localStorage
    savePlaylistsToStorage();

    // Update playlist selector if viewer is open
    if (playlistViewer.style.display === 'block') {
        const currentPlaylistName = playlistViewerTitle.textContent;
        populatePlaylistSelector(currentPlaylistName);
    }

    // Close modal
    closePlaylistModal();

    // Show success message
    showToast(`Video saved to playlists!`);
}

// Save playlists to localStorage
function savePlaylistsToStorage() {
    try {
        const userPlaylists = playlists.filter(p => !p.source || !p.source.includes('.json'));
        localStorage.setItem('metallica_user_playlists', JSON.stringify(userPlaylists));
    } catch (error) {
        console.warn('⚠️ Could not save playlists to localStorage:', error);
    }
}

// Load user playlists from localStorage
function loadUserPlaylists() {
    try {
        const saved = localStorage.getItem('metallica_user_playlists');
        if (saved) {
            const userPlaylists = JSON.parse(saved);
            userPlaylists.forEach(playlist => {
                // Don't add if already exists
                if (!playlists.find(p => p.name === playlist.name)) {
                    playlists.push(playlist);
                }
            });

            // Update playlist selector if viewer is open
            if (playlistViewer && playlistViewer.style.display === 'block') {
                const currentPlaylistName = playlistViewerTitle.textContent;
                populatePlaylistSelector(currentPlaylistName);
            }
        }
    } catch (error) {
        console.warn('⚠️ Could not load user playlists from localStorage:', error);
    }
}

// Show toast notification
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--thrash-red);
        color: var(--void-black);
        padding: 12px 20px;
        border-radius: 6px;
        font-weight: 600;
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Setup playlist modal event listeners
function setupPlaylistModal() {
    const modal = document.getElementById('playlistModal');
    const closeBtn = document.getElementById('playlistModalClose');
    const cancelBtn = document.getElementById('cancelPlaylistBtn');
    const saveBtn = document.getElementById('savePlaylistBtn');

    if (closeBtn) {
        closeBtn.addEventListener('click', closePlaylistModal);
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', closePlaylistModal);
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', saveToPlaylists);
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closePlaylistModal();
            }
        });
    }

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
            closePlaylistModal();
        }
    });
}

// Back to Top (Tablet + Desktop only)
function setupBackToTop(){
    if (!backToTopBtn) return;

    const toggle = () => {
        // butonul devine vizibil doar pe ecrane ≥768px și după 500px scroll
        if (window.innerWidth >= 768 && window.scrollY > 500) {
            backToTopBtn.classList.add('is-visible');
        } else {
            backToTopBtn.classList.remove('is-visible');
        }
    };

    window.addEventListener('scroll', toggle, { passive: true });
    window.addEventListener('resize', toggle, { passive: true });

    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    toggle(); // rulează imediat la încărcare
}

// Make playlist functions global
window.openPlaylistModal = openPlaylistModal;
window.closePlaylistModal = closePlaylistModal;
window.saveToPlaylists = saveToPlaylists;

// Make pagination functions global
window.changeVideoPage = changeVideoPage;

// Initialize playlist modal after DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(setupPlaylistModal, 1000);
});

// Run on load
document.addEventListener('DOMContentLoaded', loadData);