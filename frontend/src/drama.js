// Nilai diambil dari .env lewat config.js
const { TMDB_API_KEY, TMDB_BASE_URL, TMDB_IMAGE_BASE_URL } = window.FLIPLAY_CONFIG;
const API_DISCOVER_URL = `${TMDB_BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&language=en-US&page=1`;
const API_SEARCH_URL = `${TMDB_BASE_URL}/search/tv?api_key=${TMDB_API_KEY}&language=en-US&page=1`;
const IMAGE_BASE_URL = TMDB_IMAGE_BASE_URL;

const dramaGrid = document.getElementById('dramaGrid');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const searchInput = document.getElementById('searchInput');
const auraButtons = document.querySelectorAll('.aura-btn');
const retryBtn = document.getElementById('retryBtn');

let currentAura = 'all';
let searchQuery = '';
let searchTimeout = null;

const auraMap = {
    'all': 18, 
    'romance': 10749,
    'fiction': 10765,
    'history': 10768
};

async function fetchDramas() {
    showLoading();
    
    try {
        let fetchUrl = '';

        if (searchQuery.trim() !== '') {
            fetchUrl = `${API_SEARCH_URL}&query=${encodeURIComponent(searchQuery)}`;
        } else {
            const genreId = auraMap[currentAura];
            const genreQuery = currentAura === 'all' ? '18' : `18,${genreId}`;
            fetchUrl = `${API_DISCOVER_URL}&with_genres=${genreQuery}`;
        }

        const response = await fetch(fetchUrl);
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        
        const data = await response.json();
        let results = data.results;

        if (searchQuery.trim() !== '' && currentAura !== 'all') {
             const targetGenre = auraMap[currentAura];
             results = results.filter(drama => {
                const genreList = drama.genre_ids || [];
                return genreList.includes(18) && genreList.includes(targetGenre);
             });
        }

        renderGrid(results);
    } catch (error) {
        showError(error.message);
    }
}

searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        fetchDramas();
    }, 500); 
});

auraButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        auraButtons.forEach(b => {
            b.classList.remove('bg-primary', 'text-white');
            b.classList.add('bg-bgsection', 'text-secondtext');
        });
        const clickedBtn = e.currentTarget;
        clickedBtn.classList.remove('bg-bgsection', 'text-secondtext');
        clickedBtn.classList.add('bg-primary', 'text-white');

        currentAura = clickedBtn.dataset.aura;
        
        fetchDramas();
    });
});

retryBtn.addEventListener('click', fetchDramas);

function renderGrid(dramas) {
    loadingState.classList.add('hidden');
    loadingState.classList.remove('flex');
    errorState.classList.add('hidden');
    errorState.classList.remove('flex');
    dramaGrid.classList.remove('hidden');

    dramaGrid.innerHTML = '';

    if (dramas.length === 0) {
        dramaGrid.innerHTML = `
            <div class="col-span-full py-16 text-center">
                <div class="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-border/10 text-secondtext">
                    <svg class="h-8 w-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <h3 class="text-xl font-bold text-white">Video Tidak Ditemukan</h3>
                <p class="mt-2 text-secondtext">Tidak ada drama yang cocok dengan pencarian atau aura saat ini.</p>
            </div>`;
        return;
    }

    dramas.forEach(drama => {
        const posterUrl = drama.poster_path 
            ? `${IMAGE_BASE_URL}${drama.poster_path}` 
            : 'https://via.placeholder.com/500x750/111827/38bdf8?text=No+Poster';
        
        const year = drama.first_air_date ? drama.first_air_date.split('-')[0] : 'N/A';
        const rating = drama.vote_average ? drama.vote_average.toFixed(1) : 'NR';

        const cardHTML = `
            <article class="group relative cursor-pointer overflow-hidden rounded-2xl border border-border/10 bg-bgsection shadow-lg transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/30">
                <div class="relative aspect-[2/3] overflow-hidden">
                    <img src="${posterUrl}" alt="${drama.name || drama.original_name}" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110">
                    <div class="absolute inset-0 bg-gradient-to-t from-bgsection via-transparent to-transparent opacity-90"></div>
                    
                    <!-- Rating Badge -->
                    <span class="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-black/60 px-2.5 py-1 text-xs font-bold text-yellow-400 backdrop-blur-md">
                        <svg class="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                        ${rating}
                    </span>
                </div>
                <div class="absolute bottom-0 w-full p-4">
                    <p class="text-xs font-semibold text-actext">${year}</p>
                    <h3 class="mt-1 line-clamp-1 text-lg font-bold text-white transition-colors group-hover:text-primary">${drama.name || drama.original_name}</h3>
                </div>
            </article>
        `;
        dramaGrid.insertAdjacentHTML('beforeend', cardHTML);
    });
}

function showLoading() {
    loadingState.classList.remove('hidden');
    loadingState.classList.add('flex');
    dramaGrid.classList.add('hidden');
    errorState.classList.add('hidden');
    errorState.classList.remove('flex');
}

function showError(msg) {
    loadingState.classList.add('hidden');
    loadingState.classList.remove('flex');
    dramaGrid.classList.add('hidden');
    errorState.classList.remove('hidden');
    errorState.classList.add('flex');
    errorMessage.textContent = 'Terjadi kesalahan saat memuat data. Pastikan API Key valid.';
}

document.addEventListener('DOMContentLoaded', fetchDramas);
const menuBtn = document.getElementById('menuBtn');
const closeBtn = document.getElementById('closeBtn');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');

function openSidebar() {
    sidebar.classList.remove('-translate-x-full');
    overlay.classList.remove('hidden');
}

function closeSidebar() {
    sidebar.classList.add('-translate-x-full');
    overlay.classList.add('hidden');
}

if (menuBtn) {
    menuBtn.addEventListener('click', openSidebar);
}

if (closeBtn) {
    closeBtn.addEventListener('click', closeSidebar);
}

if (overlay) {
    overlay.addEventListener('click', closeSidebar);
}