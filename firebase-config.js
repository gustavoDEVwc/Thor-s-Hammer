// Configure um projeto Firebase e substitua os campos abaixo pelas credenciais do app Web.
// Essas chaves identificam o projeto; a proteção dos dados é feita pelas regras do Firestore.
export const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  appId: "SEU_APP_ID"
};

export const firebaseEnabled = !Object.values(firebaseConfig).some(value => value.startsWith("SUA_") || value.startsWith("SEU_"));
