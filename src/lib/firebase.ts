import { initializeApp } from 'firebase/app';

import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';

import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

import firebaseConfig from '../../firebase-applet-config.json';


const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

// Request Workspace scopes

provider.addScope('https://www.googleapis.com/auth/drive.readonly');

provider.addScope('https://www.googleapis.com/auth/spreadsheets');


// ---------------------------------------------------------------------------
// Gemini via Firebase AI Logic — the ONLY Gemini path in this app.
// ---------------------------------------------------------------------------
// Why this exists: the app used to reach Gemini through the @google/genai
// SDK, which calls generativelanguage.googleapis.com directly (ListModels
// on load, then GenerateContent) using the Firebase "Browser key (auto
// created by Firebase)" from firebase-applet-config.json. Gemini API is
// NOT in that key's allowed APIs, so every call failed 403 — 6 calls on
// 2026-11-26, 21 of 26 in the last 7 days in gen-lang-client-0079745911.
// Firebase AI Logic IS in that key's allowed APIs, so routing generation
// through it stops the 403s without touching the Browser key itself.
// Do NOT add Gemini API to the Browser key's restrictions, and do NOT
// delete/disable the Browser key — it powers Auth, Firestore and Hosting
// for the app's 4 Firebase web apps.
// Firebase AI Logic has no list-models API, so there is NO ListModels call
// anywhere in this app. The model list below is hardcoded on purpose.
// ---------------------------------------------------------------------------

export const AVAILABLE_GEMINI_MODELS = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    description: 'Fast, low-cost default. Use this unless a task needs stronger reasoning.',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    description: 'Stronger reasoning. Use only when Flash is not enough.',
  },
] as const;

export type AvailableGeminiModelId = (typeof AVAILABLE_GEMINI_MODELS)[number]['id'];

export const DEFAULT_GEMINI_MODEL_ID: AvailableGeminiModelId = 'gemini-2.5-flash';

// Firebase AI Logic client, backed by Google AI (Gemini). No API key is
// passed here — it uses the Firebase app above, whose Browser key is
// authorised for Firebase AI Logic.
const ai = getAI(app, { backend: new GoogleAIBackend() });

export const geminiModel = getGenerativeModel(ai, { model: DEFAULT_GEMINI_MODEL_ID });

export function getGeminiModel(modelId: AvailableGeminiModelId = DEFAULT_GEMINI_MODEL_ID) {
  if (!AVAILABLE_GEMINI_MODELS.some((m) => m.id === modelId)) {
    throw new Error(
      `Unknown Gemini model: ${modelId}. Use one of: ${AVAILABLE_GEMINI_MODELS.map((m) => m.id).join(', ')}`,
    );
  }
  return getGenerativeModel(ai, { model: modelId });
}

export async function generateWithGemini(
  prompt: string,
  modelId: AvailableGeminiModelId = DEFAULT_GEMINI_MODEL_ID,
): Promise<string> {
  const model = getGeminiModel(modelId);
  const result = await model.generateContent(prompt);
  return result.response.text();
}


let isSigningIn = false;

let cachedAccessToken: string | null = null;


export const initAuth = (

  onAuthSuccess?: (user: User, token: string) => void,

  onAuthFailure?: () => void

) => {

  return onAuthStateChanged(auth, async (user: User | null) => {

    if (user) {

      if (cachedAccessToken) {

        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);

      } else if (!isSigningIn) {

        cachedAccessToken = null;

        if (onAuthFailure) onAuthFailure();

      }

    } else {

      cachedAccessToken = null;

      if (onAuthFailure) onAuthFailure();

    }

  });

};


export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {

  try {

    isSigningIn = true;

    const result = await signInWithPopup(auth, provider);

    const credential = GoogleAuthProvider.credentialFromResult(result);

    if (!credential?.accessToken) {

      throw new Error('Failed to get access token from Firebase Auth');

    }


    cachedAccessToken = credential.accessToken;

    return { user: result.user, accessToken: cachedAccessToken };

  } catch (error: any) {

    console.error('Sign in error:', error);

    throw error;

  } finally {

    isSigningIn = false;

  }

};


export const getAccessToken = async (): Promise<string | null> => {

  return cachedAccessToken;

};


export const logout = async () => {

  await auth.signOut();

  cachedAccessToken = null;

};


