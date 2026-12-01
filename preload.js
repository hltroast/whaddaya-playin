const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    updateDatabase: (mode) => ipcRenderer.invoke('update-database', mode),
    onImportProgress: (callback) => ipcRenderer.on('import-progress', (_event, text) => callback(text)),
    searchGames: (searchText) => ipcRenderer.invoke('search-games', searchText),
    recommend: (gameIds, count) => ipcRenderer.invoke('recommend', gameIds, count),
    openStore: (appId) => ipcRenderer.send('open-store', appId),
    ignoreGame: (gameId, inputIds, shownIds) => ipcRenderer.invoke('ignore-game', gameId, inputIds, shownIds),
    addToWishlist: (gameId) => ipcRenderer.invoke('wishlist-add', gameId),
    removeFromWishlist: (gameId) => ipcRenderer.invoke('wishlist-remove', gameId),
    getWishlist: () => ipcRenderer.invoke('get-wishlist')
});