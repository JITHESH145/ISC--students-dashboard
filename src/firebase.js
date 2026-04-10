import { initializeApp } from "firebase/app";
import { getFirestore, doc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBb5J8y4bLpO5I1vdg7SKZj9jzClrJFRQ4",
  authDomain: "isc-pointsboard.firebaseapp.com",
  projectId: "isc-pointsboard",
  storageBucket: "isc-pointsboard.firebasestorage.app",
  messagingSenderId: "56194111304",
  appId: "1:56194111304:web:0a6e6b3be2f35c824fc57d",
  measurementId: "G-F67Q4FNQJR"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/* Firestore document references */
export const boardRef = doc(db, "boards", "main");
export const annRef   = doc(db, "boards", "announcements");

export { db };
