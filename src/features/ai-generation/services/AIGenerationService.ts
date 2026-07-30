import { httpsCallable, type Functions } from 'firebase/functions';
import { type Auth } from 'firebase/auth';
import { doc, onSnapshot, type Firestore } from 'firebase/firestore';
import { getBytes, getDownloadURL, listAll, ref, type FirebaseStorage } from 'firebase/storage';

export interface GeneratedRecipePreview {
  name: string;
  servings?: number;
  ingredients: string[];
  steps: string[];
}

export interface Quota {
  recipesUsed: number;
  recipesReserved: number;
  imagesUsed: number;
  imagesReserved: number;
}

export interface GeneratedImageReference {
  path: string;
  url: string;
}

export class AIGenerationService {
  private readonly functions: Functions;
  private readonly auth: Auth;
  private readonly db: Firestore;
  private readonly storage: FirebaseStorage;

  constructor(functions: Functions, auth: Auth, db: Firestore, storage: FirebaseStorage) {
    this.functions = functions;
    this.auth = auth;
    this.db = db;
    this.storage = storage;
  }

  async generateRecipe(prompt: string): Promise<GeneratedRecipePreview> {
    const aiGenerateRecipePreview = httpsCallable<
      { prompt: string; requestId: string },
      GeneratedRecipePreview
    >(this.functions, 'aiGenerateRecipePreview');
    const result = await aiGenerateRecipePreview({ prompt, requestId: crypto.randomUUID() });
    return result.data;
  }

  async generateImage(prompt: string): Promise<string> {
    const aiGenerateRecipeImage = httpsCallable<
      { prompt: string; requestId: string },
      { path: string }
    >(this.functions, 'aiGenerateRecipeImage');
    const result = await aiGenerateRecipeImage({ prompt, requestId: crypto.randomUUID() });
    return result.data.path;
  }

  async downloadImage(path: string): Promise<File> {
    const bytes = await getBytes(ref(this.storage, path));
    return new File([bytes], 'gerada-por-ia.jpg', { type: 'image/jpeg' });
  }

  async listGeneratedImages(): Promise<readonly GeneratedImageReference[]> {
    const user = this.auth.currentUser;
    if (!user) throw new Error('Autenticação obrigatória para consultar imagens geradas.');

    const result = await listAll(ref(this.storage, `generated/${user.uid}`));
    const images = await Promise.all(
      result.items.map(async (item) => ({
        path: item.fullPath,
        url: await getDownloadURL(item),
      })),
    );
    return images.reverse();
  }

  subscribeToQuota(callback: (quota: Quota | null) => void): () => void {
    if (!this.auth.currentUser) {
      callback(null);
      return () => {};
    }

    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
    });
    const parts = formatter.formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const period = `${year}-${month}`;

    const quotaRef = doc(this.db, 'profiles', this.auth.currentUser.uid, 'quotas', period);

    return onSnapshot(quotaRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as Quota);
      } else {
        callback({
          recipesUsed: 0,
          recipesReserved: 0,
          imagesUsed: 0,
          imagesReserved: 0,
        });
      }
    });
  }
}
