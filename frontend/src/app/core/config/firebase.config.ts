import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    apiKey: 'AIzaSyCIz8i8pwHrTVkPbECtTMot1uKArHIrVgw',
    authDomain: 'mops-60c11.firebaseapp.com',
    projectId: 'mops-60c11',
    storageBucket: 'mops-60c11.firebasestorage.app',
    messagingSenderId: '931031176633',
    appId: '1:931031176633:web:a68d3aa6df5579f2ac1268'
};

export const firebaseApp = initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);