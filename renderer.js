const updateButton = document.getElementById('updateBtn');
const statusMessage = document.getElementById('status');

const searchBox = document.getElementById('searchBox');
const searchResults = document.getElementById('searchResults');
const selectedList = document.getElementById('selectedList');
const emptyMessage = document.getElementById('emptyMessage');
const recommendBtn = document.getElementById('recommendBtn');
const matchedGame = document.getElementById('matchedGame');
const resultsList = document.getElementById('resultsList');
const capsuleList = document.getElementById('capsuleList');
const countBox = document.getElementById('countBox');
const wishlistGrid = document.getElementById('wishlistGrid');

const navTabs = document.querySelectorAll('.nav-tab');
const pages = {
    home: document.getElementById('homePage'),
    wishlist: document.getElementById('wishlistPage')
};

function showPage(name) {
    for (const tab  of navTabs) tab.classList.toggle('active', tab.dataset.page === name);
    for (const [key, page] of Object.entries(pages)) page.hidden = key !== name;
    if (name === 'wishlist') loadWishlist();
}

for (const tab of navTabs) tab.addEventListener('click', () => showPage(tab.dataset.page));

const IMPORT_MODE = 'full';

window.api.onImportProgress(text => { statusMessage.textContent = text; });

let selectedGames = [];                                                                                 

const FADE_MS = 300;
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

let lastInputIds = [];
let shownGames = [];

recommendBtn.addEventListener('click', async() => {
    const count = parseInt(countBox.value, 10) || 8;
    lastInputIds = selectedGames.map(g => g.game_id);
    const response = await window.api.recommend(lastInputIds, count);
    resultsList.replaceChildren();
    capsuleList.replaceChildren();

    if (response.error) {
        matchedGame.textContent = response.error;
        return;
    }

    matchedGame.textContent = `Recommended for you:`;
    shownGames = response.results;
    for (const game of response.results) {
        resultsList.appendChild(makeListItem(game));
        capsuleList.appendChild(makeCard(game));
    }
});

function makeListItem(game) {
    const li = document.createElement('li');
    li.textContent = `${game.name} (Match Score: ${game.match_score.toFixed(1)}) `;
    const normalized = document.createElement('strong');
    normalized.textContent = `[${game.normalized}]`;
    li.appendChild(normalized);
    return li;
}

function makeCard(game, onWishlistPage = false) {
    const card = document.createElement('div');
    card.className = 'capsule-card';
    card.title = game.name;

    const frame = document.createElement('div');
    frame.className = 'capsule';
    const img = document.createElement('img');
    img.src = `capsule://steam/${game.game_id}`;
    img.alt = game.name;
    img.addEventListener('error', () => {img.src = 'assets/no-image.png'; }, { once: true });
    frame.appendChild(img);

    const tabs = document.createElement('div');
    tabs.className = 'capsule-tabs';

    const ignoreTab = document.createElement('button');
    ignoreTab.type = 'button';
    ignoreTab.className = 'capsule-tab ignore-tab';
    ignoreTab.textContent = 'Ignore';
    ignoreTab.addEventListener('click', () => {
        if (onWishlistPage) fadeAway(card, window.api.ignoreGame(game.game_id, [], []));
        else ignoreGame(game, card);
    });

    const wishlistTab = document.createElement('button');
    wishlistTab.type = 'button';
    wishlistTab.className = 'capsule-tab wishlist-tab';
    wishlistTab.textContent = 'Wishlist';

    wishlistTab.addEventListener('click', () => { 
        if (onWishlistPage) fadeAway(card, window.api.removeFromWishlist(game.game_id));
        else window.api.addToWishlist(game.game_id);
    });

    const steamTab = document.createElement('button');
    steamTab.type = 'button';
    steamTab.className = 'capsule-tab steam-tab';
    steamTab.title = 'Open on Steam';
    const logo = document.createElement('img');
    logo.src = 'assets/steam-logo.png';
    logo.alt = 'Steam';
    steamTab.appendChild(logo);
    steamTab.addEventListener('click', () => { window.api.openStore(game.game_id); });

    tabs.append(ignoreTab, wishlistTab, steamTab);
    card.append(frame, tabs);

    return card;
}

async function ignoreGame(game, card) {
    card.classList.add('fading-out');
    const index = shownGames.findIndex(g => g.game_id === game.game_id);
    const shownIds = shownGames.map(g => g.game_id);

    const [next] = await Promise.all([
        window.api.ignoreGame(game.game_id, lastInputIds, shownIds),
        wait(FADE_MS)
    ]);

    const li = resultsList.children[index];
    if (!next) {
        shownGames.splice(index, 1);
        card.remove();
        li.remove();
        return;
    }

    shownGames[index] = next;
    const newCard = makeCard(next);
    const newLi = makeListItem(next);
    newCard.classList.add('fading-in');
    newLi.classList.add('fading-in');
    card.replaceWith(newCard);
    li.replaceWith(newLi);
}

async function loadWishlist() {
    const games = await window.api.getWishlist();
    wishlistGrid.replaceChildren();
    for (const game of games) wishlistGrid.appendChild(makeCard(game, true));
}

async function fadeAway(card, work) {
    card.classList.add('fading-out');
    await Promise.all([work, wait(FADE_MS)]);
    card.remove();
}

function showSelected(){
    selectedList.replaceChildren();
    for (const game of selectedGames) {
        const li = document.createElement('li');
        li.textContent = `${game.name}`
        li.addEventListener('click', () => {
            selectedGames = selectedGames.filter(g => g.game_id !== game.game_id);
            showSelected();
        });
        selectedList.appendChild(li);
    }
    emptyMessage.hidden = selectedGames.length > 0;
    recommendBtn.disabled = selectedGames.length === 0;
}

searchBox.addEventListener('input', async () => {
    const matches = await window.api.searchGames(searchBox.value);
    searchResults.replaceChildren();
    for (const game of matches) {
        const li = document.createElement('li');
        li.textContent = game.name;
        li.addEventListener('click', () => {
            if (!selectedGames.some(g => g.game_id === game.game_id)) {
                selectedGames.push(game);
            }
            searchBox.value='';
            searchResults.replaceChildren();
            showSelected();
        });
        searchResults.appendChild(li);
    }
})

updateButton.addEventListener('click', async () => {
    updateButton.disabled = true;
    const reply = await window.api.updateDatabase(IMPORT_MODE);
    statusMessage.textContent = reply;
    updateButton.disabled = false;
});

const mascot = document.getElementById('mascot');
const chantClips = ['buyin', 'sellin', 'highPrice'].map(name => new Audio(`assets/${name}.wav`));
let lastClip = -1;
mascot.addEventListener('click', () => {
    for (const clip of chantClips) { clip.pause(); clip.currentTime = 0; }
    let pick;
    do { pick = Math.floor(Math.random() * chantClips.length); } while (pick === lastClip);
    lastClip - pick;
    chantClips[pick].play();
})