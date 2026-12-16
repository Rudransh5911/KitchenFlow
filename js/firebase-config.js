
// Import Firebase services
import { initializeApp } from
    "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";

import { getAuth } from
    "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import { getFirestore } from
    "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


// Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyDiejhvQrFu6mcDZ5dclNmT4Wo9Tiu-q7c",
    authDomain: "kitchenflow-34c42.firebaseapp.com",
    projectId: "kitchenflow-34c42",
    storageBucket: "kitchenflow-34c42.firebasestorage.app",
    messagingSenderId: "210314265028",
    appId: "1:210314265028:web:10f48df2a83b9b9cd16491"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);


// Initialize Firebase Authentication
const auth = getAuth(app);


// Initialize Cloud Firestore
const db = getFirestore(app);


// Export Firebase services
export { auth, db };
