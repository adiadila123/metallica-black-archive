# Metallica Black Archive

A modern, responsive fan-made web experience dedicated to **Metallica** — featuring official videos, playlists, statistics, and tour information.

# Metallica Black Archive

🔗 Live Demo: **[blackflixx.netlify.app](https://blackflixx.netlify.app/)**

## Features

- 🎬 Video gallery with pagination
- ⭐ Featured video (automatically selects the most viewed)
- 🎛️ Playlist system
    - Loads playlists from JSON
    - Supports user playlists saved in `localStorage`
- 🔎 Global site search (videos, playlists, tour)
- 📱 Fully responsive design (desktop, tablet, mobile)
- 📺 Fullscreen video modal on mobile
- ⬆️ Back-to-top button (desktop & tablet only)
- 🛡️ Privacy-friendly YouTube embeds (`youtube-nocookie.com`)
- 🖱️ Custom cursor (automatically disabled on mobile)

## Project Structure

```txt
metallica-black-archive/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── main.js
│   ├── search.js
│   └── playlist-scroll.js
├── data/
│   ├── Metallica.json
│   ├── LyricVideoMetallica.json
│   └── playlists/
│       ├── index.json
│       ├── LoadRemastered.json
│       ├── 2025Tour.json
│       └── M72WorldTour.json
└── assets/
    └── images/
        └── metallica-logo.jpg