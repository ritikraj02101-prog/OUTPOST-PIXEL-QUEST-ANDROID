// Online account settings.
// Firebase web config values are public client identifiers, not secrets. Firebase Admin / service-account
// private keys must NEVER be placed in any client file; they belong only on the server (Render Secret File).
// serverUrl is the deployed Render server (Colyseus + REST). Single Player never uses it and works offline.
window.OP_NET = {
  // Render URL of the Colyseus/REST server, e.g. https://outpost-server.onrender.com (no trailing slash)
  serverUrl: 'https://outpost-server-0whs.onrender.com',
  firebase: {
    apiKey: 'AIzaSyA7bJCT6i1Ju7qd0aiXS0LKpngDsIqqFug',
    authDomain: 'outpost-pixel-quest.firebaseapp.com',
    projectId: 'outpost-pixel-quest',
    storageBucket: 'outpost-pixel-quest.firebasestorage.app',
    messagingSenderId: '871263836752',
    appId: '1:871263836752:web:06e4a1be0a0382e0954f55',
    measurementId: 'G-FR4PQZK7DH'
  }
};
