"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  onIdTokenChanged,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { api, esStatus } from "@/lib/api";
import { MOCK } from "@/lib/config";
import type { Rol } from "@/lib/roles";
import type { OrganizacionResumen } from "@/lib/types-pyme";
import { orgResumenMock } from "@/lib/mocks-permisos";

interface UserProfile {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: Rol;
  /** De `GET /api/auth/me`. Opcionales porque el perfil MOCK y el de Firebase pueden no traerlos. */
  dni?: string;
  telefono?: string | null;
  fecha_registro?: string;
  /** CLIENTE: su PyME activa, o `null` si todavía no pertenece a ninguna. */
  organizacion?: OrganizacionResumen | null;
  /** CONDUCTOR: PyMEs a las que está vinculado. */
  organizaciones?: { id_organizacion: number; nombre: string }[];
}

/** Datos personales que pide `POST /api/auth/registro-cliente` (con token, sin email ni contraseña). */
export interface DatosRegistroCliente {
  nombre: string;
  apellido: string;
  dni: string;
  telefono?: string;
}

interface RegisterData extends DatosRegistroCliente {
  email: string;
  password: string;
}

interface RegisterConductorData {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
  telefono?: string;
  /** Opcionales sólo con `LICENCIA_OPCIONAL` (ver `lib/flags.ts`). */
  nro_licencia?: string;
  licencia_vencimiento?: string;
}

interface RegisterGerenteData {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
  telefono?: string;
  cuit_empresa: string;
  nombre_empresa: string;
}

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  role: Rol | null;
  loading: boolean;
  /**
   * Hay sesión de Firebase pero el backend no tiene al usuario (`/auth/login` o
   * `/auth/me` dan 404 USUARIO_NO_REGISTRADO): se creó la cuenta y no se llegó a
   * registrar, o entró con Google por primera vez. Va a `/completar-registro`.
   */
  registroPendiente: boolean;
}

interface AuthContextValue extends AuthState {
  /** Devuelve el rol, o `null` si falta completar el registro (ir a `/completar-registro`). */
  login: (email: string, password: string) => Promise<Rol | null>;
  /** Devuelve el rol, o `null` si falta completar el registro (ir a `/completar-registro`). */
  loginWithGoogle: () => Promise<Rol | null>;
  /** Crea la cuenta en Firebase, la registra en el backend y deja la sesión iniciada. */
  register: (data: RegisterData) => Promise<Rol>;
  /** Registra en el backend al usuario que ya tiene sesión de Firebase (Google, o reintento). */
  completarRegistro: (datos: DatosRegistroCliente) => Promise<Rol>;
  registerConductor: (data: RegisterConductorData) => Promise<void>;
  registerGerente: (data: RegisterGerenteData) => Promise<void>;
  /** Vuelve a pedir /auth/me (tras crear una PyME o canjear un código). */
  refreshProfile: () => Promise<void>;
  /** `PUT /api/auth/perfil` (nombre, apellido, teléfono) y aplica el resultado al perfil. */
  actualizarPerfil: (datos: { nombre?: string; apellido?: string; telefono?: string }) => Promise<void>;
  /**
   * `DELETE /api/auth/cuenta`. Si sale bien cierra la sesión local (la cuenta de Firebase ya no
   * existe). Los errores (`REAUTENTICAR`, `DUENO_CON_MIEMBROS`, `VIAJE_EN_CURSO`) se tiran tal cual.
   */
  borrarCuenta: () => Promise<void>;
  logout: () => Promise<void>;
  sendRecovery: (email: string) => Promise<void>;
}

const SIN_SESION: AuthState = { user: null, profile: null, role: null, loading: false, registroPendiente: false };

const AuthContext = createContext<AuthContextValue | null>(null);

const MOCK_ROLE = (process.env.NEXT_PUBLIC_MOCK_ROLE ?? "CLIENTE") as UserProfile["rol"];

const MOCK_PROFILE: UserProfile = {
  id: "mock-1",
  nombre: "Joaquín",
  apellido: "Test",
  email: "joaco@fleter.com",
  dni: "30123456",
  telefono: "+5491112345678",
  fecha_registro: "2026-01-15T00:00:00.000Z",
  rol: MOCK_ROLE,
  organizacion:
    MOCK_ROLE === "CLIENTE"
      ? orgResumenMock()
      : undefined,
  organizaciones:
    MOCK_ROLE === "CONDUCTOR" ? [{ id_organizacion: 1, nombre: "PyME Demo S.A." }] : undefined,
};

async function setCookieToken(token: string) {
  await fetch("/api/auth/cookie", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
}

async function clearCookieToken() {
  await fetch("/api/auth/cookie", { method: "DELETE" });
}

async function fetchProfile(): Promise<UserProfile> {
  return api.get<UserProfile>("/api/auth/me");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    // En modo MOCK el estado inicial se deriva de la cookie con un lazy
    // initializer (no en un efecto de montaje). Guardado con typeof document
    // para no romper el render en el servidor (SSR).
    if (MOCK) {
      const hasCookie =
        typeof document !== "undefined" && document.cookie.includes("token=mock");
      return {
        user: null,
        profile: hasCookie ? MOCK_PROFILE : null,
        role: hasCookie ? MOCK_ROLE : null,
        loading: false,
        registroPendiente: false,
      };
    }
    return { user: null, profile: null, role: null, loading: true, registroPendiente: false };
  });

  useEffect(() => {
    // En MOCK el estado ya quedó resuelto en el initializer; no hay suscripción.
    if (MOCK) return;

    const unsub = onIdTokenChanged(getFirebaseAuth(), async (user) => {
      if (!user) {
        await clearCookieToken();
        setState(SIN_SESION);
        return;
      }
      try {
        const token = await user.getIdToken();
        // En paralelo: `/auth/me` va con el token en el header, no necesita la cookie.
        const [, profile] = await Promise.all([setCookieToken(token), fetchProfile()]);
        setState({ user, profile, role: profile.rol, loading: false, registroPendiente: false });
      } catch (err) {
        setState((prev) =>
          // Durante el registro este callback corre apenas Firebase crea la
          // cuenta y su `/auth/me` da 404; si el registro terminó antes que esta
          // respuesta, no hay que pisar el perfil que ya quedó cargado.
          prev.user?.uid === user.uid && prev.profile
            ? prev
            : { user, profile: null, role: null, loading: false, registroPendiente: esStatus(err, 404) },
        );
      }
    });

    return unsub;
  }, []);

  /**
   * Con la sesión de Firebase ya iniciada: confirma en el backend que el usuario
   * existe y carga el perfil. `null` si el backend no lo tiene (404).
   */
  const entrar = useCallback(async (user: User): Promise<Rol | null> => {
    const token = await user.getIdToken();
    try {
      await api.post("/api/auth/login", { idToken: token });
    } catch (err) {
      if (!esStatus(err, 404)) throw err;
      setState({ user, profile: null, role: null, loading: false, registroPendiente: true });
      return null;
    }
    await setCookieToken(token);
    const profile = await fetchProfile();
    setState({ user, profile, role: profile.rol, loading: false, registroPendiente: false });
    fetch("/api/analytics/cliente/resumen").catch(() => {});
    return profile.rol;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<Rol | null> => {
    if (MOCK) {
      document.cookie = "token=mock; path=/; max-age=3600";
      setState({ user: null, profile: MOCK_PROFILE, role: MOCK_ROLE, loading: false, registroPendiente: false });
      fetch("/api/analytics/cliente/resumen").catch(() => {});
      return MOCK_ROLE;
    }
    const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
    return entrar(cred.user);
  }, [entrar]);

  const loginWithGoogle = useCallback(async (): Promise<Rol | null> => {
    if (MOCK) {
      document.cookie = "token=mock; path=/; max-age=3600";
      setState({ user: null, profile: MOCK_PROFILE, role: MOCK_ROLE, loading: false, registroPendiente: false });
      fetch("/api/analytics/cliente/resumen").catch(() => {});
      return MOCK_ROLE;
    }
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(getFirebaseAuth(), provider);
    return entrar(cred.user);
  }, [entrar]);

  const completarRegistro = useCallback(async (datos: DatosRegistroCliente): Promise<Rol> => {
    if (MOCK) {
      document.cookie = "token=mock; path=/; max-age=3600";
      setState({ user: null, profile: MOCK_PROFILE, role: MOCK_ROLE, loading: false, registroPendiente: false });
      return MOCK_ROLE;
    }
    const user = getFirebaseAuth().currentUser;
    if (!user) throw new Error("Se cerró la sesión. Iniciá sesión de nuevo para terminar el registro.");
    const token = await user.getIdToken();
    // Con el token y SIN email ni contraseña: el backend toma el usuario de Firebase del token.
    await api.post("/api/auth/registro-cliente", {
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      dni: datos.dni.trim(),
      ...(datos.telefono?.trim() ? { telefono: datos.telefono.trim() } : {}),
    });
    await setCookieToken(token);
    const profile = await fetchProfile();
    setState({ user, profile, role: profile.rol, loading: false, registroPendiente: false });
    return profile.rol;
  }, []);

  const register = useCallback(async (data: RegisterData): Promise<Rol> => {
    if (MOCK) return completarRegistro(data);
    const auth = getFirebaseAuth();
    const email = data.email.trim();
    const actual = auth.currentUser;
    // Reintento (p. ej. tras un 409 por DNI): la cuenta de Firebase ya está
    // creada y con la sesión iniciada; se vuelve a registrar con el mismo usuario.
    // Si cambió el mail, se descarta esa sesión y se crea la cuenta nueva.
    const reusar = actual?.email?.toLowerCase() === email.toLowerCase();
    if (!reusar) {
      if (actual) await signOut(auth);
      // Crea la cuenta y deja la sesión iniciada (auth.currentUser).
      await createUserWithEmailAndPassword(auth, email, data.password);
    }
    return completarRegistro(data);
  }, [completarRegistro]);

  const registerConductor = useCallback(async (data: RegisterConductorData) => {
    if (MOCK) return;
    await api.post("/api/auth/registro-conductor", {
      nombre: data.nombre,
      apellido: data.apellido,
      dni: data.dni,
      email: data.email,
      contrasena: data.password,
      telefono: data.telefono,
      nro_licencia: data.nro_licencia,
      licencia_vencimiento: data.licencia_vencimiento,
    });
    const cred = await signInWithEmailAndPassword(getFirebaseAuth(), data.email, data.password);
    const token = await cred.user.getIdToken();
    await setCookieToken(token);
    const profile = await fetchProfile();
    setState({ user: cred.user, profile, role: profile.rol, loading: false, registroPendiente: false });
  }, []);

  const registerGerente = useCallback(async (data: RegisterGerenteData) => {
    if (MOCK) return;
    // El backend crea el gerente y su primera empresa (con codigo_afiliacion)
    // en una sola operación.
    await api.post("/api/auth/registro-gerente", {
      nombre: data.nombre,
      apellido: data.apellido,
      dni: data.dni,
      email: data.email,
      contrasena: data.password,
      telefono: data.telefono,
      cuit_empresa: data.cuit_empresa,
      nombre_empresa: data.nombre_empresa,
    });
    const cred = await signInWithEmailAndPassword(getFirebaseAuth(), data.email, data.password);
    const token = await cred.user.getIdToken();
    await setCookieToken(token);
    const profile = await fetchProfile();
    setState({ user: cred.user, profile, role: profile.rol, loading: false, registroPendiente: false });
  }, []);

  const logout = useCallback(async () => {
    if (MOCK) {
      document.cookie = "token=; path=/; max-age=0";
      setState(SIN_SESION);
      return;
    }
    await signOut(getFirebaseAuth());
    await clearCookieToken();
    setState(SIN_SESION);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (MOCK) return;
    const profile = await fetchProfile();
    setState((prev) => ({ ...prev, profile, role: profile.rol }));
  }, []);

  const actualizarPerfil = useCallback(async (datos: { nombre?: string; apellido?: string; telefono?: string }) => {
    const nuevo = await api.put<Partial<UserProfile>>("/api/auth/perfil", datos);
    setState((prev) =>
      prev.profile
        ? {
            ...prev,
            profile: {
              ...prev.profile,
              nombre: nuevo.nombre ?? prev.profile.nombre,
              apellido: nuevo.apellido ?? prev.profile.apellido,
              telefono: nuevo.telefono ?? prev.profile.telefono,
            },
          }
        : prev
    );
  }, []);

  const borrarCuenta = useCallback(async () => {
    await api.delete("/api/auth/cuenta");
    if (MOCK) {
      document.cookie = "token=; path=/; max-age=0";
      setState(SIN_SESION);
      return;
    }
    // La cuenta de Firebase ya se borró en el backend: signOut puede fallar, la sesión local se limpia igual.
    await signOut(getFirebaseAuth()).catch(() => {});
    await clearCookieToken();
    setState(SIN_SESION);
  }, []);

  const sendRecovery = useCallback(async (email: string) => {
    if (MOCK) return;
    await sendPasswordResetEmail(getFirebaseAuth(), email);
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, loginWithGoogle, register, completarRegistro, registerConductor, registerGerente, refreshProfile, actualizarPerfil, borrarCuenta, logout, sendRecovery }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
