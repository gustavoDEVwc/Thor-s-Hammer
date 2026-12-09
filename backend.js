// Camada de dados do Thor's Hammer.
// Duas implementações com a MESMA interface:
//  - Firebase (produção): Authentication + Firestore (+ Storage opcional para mídia)
//  - Demonstração (?demo=1): tudo no navegador, com contas fictícias de admin, personais e alunos.
// O restante do app só conversa com esta interface, sem saber qual está em uso.

const FB = "https://www.gstatic.com/firebasejs/10.14.1/";
const clone = (v) =>
  v === undefined ? undefined : JSON.parse(JSON.stringify(v));
export const newId = () =>
  crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 20)
    : `${Date.now()}${Math.random().toString(36).slice(2, 8)}`;

/* ============================================================
   MODO DEMONSTRAÇÃO (sem segurança: serve para testar e apresentar)
   ============================================================ */
function seedDb() {
  const t = Date.now();
  const user = (uid, name, role, trainerId = null) => [
    `users/${uid}`,
    { name, email: `${uid}@demo.local`, role, trainerId, createdAt: t },
  ];
  return Object.fromEntries([
    ["admins/demo-admin", { ok: true }],
    user("demo-admin", "Carlos (dono)", "trainer"),
    user("demo-ana", "Ana Souza", "trainer"),
    user("demo-bruno", "Bruno Lima", "trainer"),
    user("demo-gustavo", "Gustavo", "student", "demo-ana"),
    user("demo-maria", "Maria Silva", "student", "demo-ana"),
    user("demo-joao", "João Pereira", "student", "demo-bruno"),
    user("demo-paula", "Paula Costa", "student"),
    ["gym/settings", { gymName: "Academia Demo" }],
  ]);
}

function demoBackend() {
  const DB_KEY = "thors-demo-db",
    USER_KEY = "thors-demo-user";
  let db = null;
  try {
    db = JSON.parse(localStorage.getItem(DB_KEY));
  } catch {
    /* usa o seed */
  }
  db = db || seedDb();
  let uid = localStorage.getItem(USER_KEY) || null;
  const watchers = new Set(),
    authCbs = new Set();
  const direct = (path, coll) => {
    const p = path.split("/"),
      c = coll.split("/");
    return p.length === c.length + 1 && c.every((s, i) => s === p[i]);
  };
  const run = (coll, filters = []) =>
    Object.entries(db)
      .filter(
        ([k, v]) =>
          direct(k, coll) && filters.every(([f, , val]) => v[f] === val),
      )
      .map(([k, v]) => ({ id: k.split("/").pop(), ...clone(v) }));
  const flush = () => {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    [...watchers].forEach((w) => w());
  };
  const authUser = () =>
    uid
      ? { uid, email: db[`users/${uid}`]?.email || `${uid}@demo.local` }
      : null;
  const fireAuth = () => authCbs.forEach((cb) => cb(authUser()));
  const watch = (fn) => {
    watchers.add(fn);
    setTimeout(fn, 0);
    return () => watchers.delete(fn);
  };
  return {
    kind: "demo",
    onAuth(cb) {
      authCbs.add(cb);
      setTimeout(() => cb(authUser()), 0);
      return () => authCbs.delete(cb);
    },
    demoUsers: () =>
      run("users").map((u) => ({
        uid: u.id,
        name: u.name,
        role: u.role,
        admin: !!db[`admins/${u.id}`],
      })),
    signInAs(id) {
      uid = id;
      localStorage.setItem(USER_KEY, id);
      fireAuth();
    },
    async signIn(email) {
      const u = run("users").find((x) => x.email === email);
      if (!u)
        throw Object.assign(new Error("nf"), {
          code: "auth/invalid-credential",
        });
      this.signInAs(u.id);
    },
    async register(email, _pw) {
      const id = `u-${newId()}`;
      db[`users/${id}`] = {
        name: email.split("@")[0],
        email,
        role: "student",
        trainerId: null,
        createdAt: Date.now(),
      };
      flush();
      this.signInAs(id);
    },
    async signOut() {
      uid = null;
      localStorage.removeItem(USER_KEY);
      fireAuth();
    },
    async get(path) {
      return clone(db[path]) ?? null;
    },
    async set(path, data) {
      db[path] = clone(data);
      flush();
    },
    async update(path, patch) {
      if (!db[path]) throw new Error("not-found");
      db[path] = { ...db[path], ...clone(patch) };
      flush();
    },
    async remove(path) {
      delete db[path];
      flush();
    },
    async list(coll, filters = []) {
      return run(coll, filters);
    },
    watch: (coll, filters, cb) => watch(() => cb(run(coll, filters))),
    watchDoc: (path, cb) => watch(() => cb(clone(db[path]) ?? null)),
    async batch(ops) {
      ops.forEach((o) => {
        if (o.type === "delete") delete db[o.path];
        else if (o.type === "update")
          db[o.path] = { ...db[o.path], ...clone(o.data) };
        else db[o.path] = clone(o.data);
      });
      flush();
    },
    async upload(_path, file) {
      if (!file.type.startsWith("image/") || file.size > 250 * 1024)
        throw new Error("demo-upload");
      return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
    },
    canUpload: true,
    reset() {
      db = seedDb();
      flush();
    },
  };
}

/* ============================================================
   FIREBASE
   ============================================================ */
async function firebaseBackend(config) {
  const [appM, authM, fsM] = await Promise.all([
    import(`${FB}firebase-app.js`),
    import(`${FB}firebase-auth.js`),
    import(`${FB}firebase-firestore.js`),
  ]);
  const app = appM.initializeApp(config.firebaseConfig),
    auth = authM.getAuth(app),
    db = fsM.getFirestore(app);
  const ref = (p) => fsM.doc(db, ...p.split("/"));
  const query = (coll, filters = []) =>
    fsM.query(
      fsM.collection(db, ...coll.split("/")),
      ...filters.map(([f, op, v]) => fsM.where(f, op, v)),
    );
  const rows = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const canUpload = Boolean(config.firebaseConfig.storageBucket);
  return {
    kind: "firebase",
    canUpload,
    onAuth: (cb) =>
      authM.onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, email: u.email } : null),
      ),
    signIn: (email, pw) => authM.signInWithEmailAndPassword(auth, email, pw),
    register: (email, pw) =>
      authM.createUserWithEmailAndPassword(auth, email, pw),
    signOut: () => authM.signOut(auth),
    async get(path) {
      const s = await fsM.getDoc(ref(path));
      return s.exists() ? s.data() : null;
    },
    set: (path, data) => fsM.setDoc(ref(path), clone(data)),
    update: (path, patch) => fsM.updateDoc(ref(path), clone(patch)),
    remove: (path) => fsM.deleteDoc(ref(path)),
    async list(coll, filters) {
      return rows(await fsM.getDocs(query(coll, filters)));
    },
    watch: (coll, filters, cb, onErr) =>
      fsM.onSnapshot(
        query(coll, filters),
        (s) => cb(rows(s)),
        (e) => onErr?.(e),
      ),
    watchDoc: (path, cb) =>
      fsM.onSnapshot(ref(path), (s) => cb(s.exists() ? s.data() : null)),
    async batch(ops) {
      const b = fsM.writeBatch(db);
      ops.forEach((o) => {
        if (o.type === "delete") b.delete(ref(o.path));
        else if (o.type === "update") b.update(ref(o.path), clone(o.data));
        else b.set(ref(o.path), clone(o.data));
      });
      await b.commit();
    },
    async upload(path, file) {
      if (!canUpload) throw new Error("storage-off");
      const sm = await import(`${FB}firebase-storage.js`),
        r = sm.ref(sm.getStorage(app), path);
      await sm.uploadBytes(r, file);
      return sm.getDownloadURL(r);
    },
  };
}

/* ============================================================
   ESCOLHA DO BACKEND
   ============================================================ */
export async function createBackend() {
  const params = new URLSearchParams(location.search);
  if (params.get("demo") === "1") localStorage.setItem("thors-demo-on", "1");
  if (params.get("demo") === "0") localStorage.removeItem("thors-demo-on");
  if (localStorage.getItem("thors-demo-on") === "1") return demoBackend();
  try {
    const config = await import("./firebase-config.js");
    if (config.firebaseEnabled) return await firebaseBackend(config);
  } catch (err) {
    console.warn("Firebase indisponível", err);
  }
  return null; // modo local: o app funciona só neste aparelho
}
