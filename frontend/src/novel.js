// Nilai diambil dari .env lewat config.js
const { BIGBOOK_API_KEY: API_KEY, BIGBOOK_BASE_URL: BASE_URL } = window.FLIPLAY_CONFIG;
let allNovels = [];
let activeGenre = 'Romance';
let searchTimeout = null;

const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');
const novelGrid = document.getElementById('novelGrid');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const auraButtons = document.querySelectorAll('.aura-btn');


async function fetchNovels(genre = activeGenre) {
  showState('loading');
  
  
  const searchQuery = searchInput.value.trim() || 'Marvel';
  const url = `${BASE_URL}?api-key=${API_KEY}&query=${encodeURIComponent(searchQuery)}&genre=${encodeURIComponent(genre)}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP Error! Status: ${response.status}`);
    }

    const data = await response.json();
    
    
    let rawBooks = [];
    if (data.books && Array.isArray(data.books)) {
      rawBooks = data.books.flat();
    }

    
    allNovels = rawBooks.map(book => ({
      id: book.id,
      title: book.title || 'Untitled Book',
      image: book.image || 'https://via.placeholder.com/300x450?text=No+Cover',
      authors: book.authors && book.authors.length > 0 
        ? book.authors.map(a => a.name || a).join(', ') 
        : 'Unknown Author',
      rating: book.rating ? (book.rating.average || book.rating) : null,
      genre: genre
    }));

    renderGrid(allNovels);
  } catch (error) {
    console.error('Fetch error:', error);
    errorMessage.textContent = `Gagal memuat data (${error.message}).`;
    showState('error');
  }
}


function renderGrid(novels) {
  if (novels.length === 0) {
    showState('empty');
    return;
  }

  showState('data');
  novelGrid.innerHTML = '';

  novels.forEach(novel => {
    let badgeColor = 'bg-cyan-600';
    if (activeGenre === 'Romance') badgeColor = 'bg-pink-600';
    if (activeGenre === 'Fiction') badgeColor = 'bg-blue-600';
    if (activeGenre === 'History') badgeColor = 'bg-yellow-600';
    if (activeGenre === 'Fantasy') badgeColor = 'bg-purple-600';

    const cardHTML = `
      <article class="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lg transition-all hover:-translate-y-2 hover:border-actext/50 hover:shadow-2xl hover:shadow-actext/20">
        <div class="relative aspect-[2/3] w-full overflow-hidden bg-bgsection">
          <img src="${novel.image}" alt="${novel.title}" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy">
          <span class="absolute right-3 top-3 rounded-full ${badgeColor} px-3 py-1 text-xs font-bold tracking-wide text-white shadow-md backdrop-blur-md">
            ${novel.genre}
          </span>
        </div>
        <div class="flex flex-1 flex-col justify-between p-5">
          <div>
            <h3 class="line-clamp-2 text-lg font-bold leading-tight text-white group-hover:text-actext">${novel.title}</h3>
            <p class="mt-2 line-clamp-1 text-sm font-medium text-mutedtext">${novel.authors}</p>
          </div>
          <div class="mt-4 flex items-center justify-between border-t border-border/40 pt-3 text-xs text-secondtext">
            <span>FlipPlay Library</span>
            ${novel.rating ? `<span class="font-bold text-yellow-400">★ ${novel.rating}</span>` : ''}
          </div>
        </div>
      </article>
    `;
    novelGrid.insertAdjacentHTML('beforeend', cardHTML);
  });
}

function showState(state) {
  loadingState.classList.add('hidden');
  errorState.classList.add('hidden');
  novelGrid.classList.add('hidden');
  emptyState.classList.add('hidden');

  if (state === 'loading') {
    loadingState.classList.remove('hidden');
    loadingState.classList.add('flex');
  } else if (state === 'error') {
    errorState.classList.remove('hidden');
    errorState.classList.add('flex');
  } else if (state === 'data') {
    novelGrid.classList.remove('hidden');
    novelGrid.classList.add('grid');
  } else if (state === 'empty') {
    emptyState.classList.remove('hidden');
  }
}


searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchNovels(activeGenre);
  }, 500);
});

auraButtons.forEach(btn => {
  btn.addEventListener('click', (e) => {
    auraButtons.forEach(b => {
      b.classList.remove('bg-actext', 'text-white', 'active');
      b.classList.add('bg-bgsection', 'text-secondtext');
    });

    const target = e.currentTarget;
    target.classList.remove('bg-bgsection', 'text-secondtext');
    target.classList.add('bg-actext', 'text-white', 'active');

    activeGenre = target.getAttribute('data-genre');
    fetchNovels(activeGenre);
  });
});

retryBtn.addEventListener('click', () => fetchNovels(activeGenre));

document.addEventListener('DOMContentLoaded', () => fetchNovels('Romance'));