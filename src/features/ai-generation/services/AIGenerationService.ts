import { httpsCallable, type Functions } from 'firebase/functions';
import { type Auth } from 'firebase/auth';
import { doc, onSnapshot, type Firestore } from 'firebase/firestore';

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

export class AIGenerationService {
  private readonly functions: Functions;
  private readonly auth: Auth;
  private readonly db: Firestore;

  constructor(functions: Functions, auth: Auth, db: Firestore) {
    this.functions = functions;
    this.auth = auth;
    this.db = db;
  }

  async generateRecipe(prompt: string): Promise<GeneratedRecipePreview> {
    const aiGenerateRecipePreview = httpsCallable<{ prompt: string }, GeneratedRecipePreview>(
      this.functions,
      'aiGenerateRecipePreview',
    );
    const result = await aiGenerateRecipePreview({ prompt });
    return result.data;
  }

  async generateImage(prompt: string): Promise<string> {
    const aiGenerateRecipeImage = httpsCallable<{ prompt: string }, { path: string }>(
      this.functions,
      'aiGenerateRecipeImage',
    );
    const result = await aiGenerateRecipeImage({ prompt });
    return result.data.path;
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
