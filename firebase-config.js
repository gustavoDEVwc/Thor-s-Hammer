// Configure um projeto Firebase e substitua os campos abaixo pelas credenciais do app Web.
// Essas chaves identificam o projeto; a proteção dos dados é feita pelas regras do Firestore.
export const firebaseConfig = {
  apiKey: "AIzaSyAX_kfTeFL6_LfwmNyWOomAVo6vzFm8vVo",
  authDomain: "thor-s-hammer-adf64.firebaseapp.com",
  projectId: "thor-s-hammer-adf64",
  storageBucket: "thor-s-hammer-adf64.firebasestorage.app",
  messagingSenderId: "69357942251",
  appId: "1:69357942251:web:ad345c5a4b419d24c355ae",
};

export const firebaseEnabled = !Object.values(firebaseConfig).some(
  (value) => value.startsWith("SUA_") || value.startsWith("SEU_"),
);
