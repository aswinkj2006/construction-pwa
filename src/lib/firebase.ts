import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAvaSSlhqkpnDfLmPsSDvLFF9-M_1jXxxs",
    authDomain: "sitesphere-92616.firebaseapp.com",
    projectId: "sitesphere-92616",
    storageBucket: "sitesphere-92616.firebasestorage.app",
    messagingSenderId: "718115341245",
    appId: "1:718115341245:web:9641fe7b42c65a1dc388d4",
    measurementId: "G-6YKVVYPBGM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
