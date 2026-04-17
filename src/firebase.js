import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// 🚨 Ye aapke screenshot se liya gaya asli config hai
const firebaseConfig = {
    apiKey: "AIzaSyAyYMGTngeJUrSKW9CbdkNoJo21sx2zGuA",
    authDomain: "auracrm-1986.firebaseapp.com",
    projectId: "auracrm-1986",
    storageBucket: "auracrm-1986.firebasestorage.app",
    messagingSenderId: "637818138783",
    appId: "1:637818138783:web:dec1ff6fff153b8faef2aa"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);