import { useMemo, useState } from 'react';
import { AIGenerationService } from '../services/AIGenerationService';
import type { GeneratedRecipePreview } from '../services/AIGenerationService';
import { useAppServices } from '../../../app/providers/servicesContext';
import { QuotaDisplay } from './QuotaDisplay';
import { Button } from '../../../shared/components/Button';
import { Icon } from '../../../shared/components/Icon';
import styles from './AIGenerator.module.css';

interface AIGeneratorDialogProps {
  onClose: () => void;
  onConfirm: (preview: GeneratedRecipePreview, imageFile?: File) => void;
}

export function AIGeneratorDialog({ onClose, onConfirm }: AIGeneratorDialogProps) {
  const [prompt, setPrompt] = useState('');
  const [generateImage, setGenerateImage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [preview, setPreview] = useState<GeneratedRecipePreview | null>(null);
  const [imageFile, setImageFile] = useState<File | undefined>();
  const { functions, auth, database, files } = useAppServices();
  const aiGenerationService = useMemo(
    () => new AIGenerationService(functions.client, auth.client, database.client, files.client),
    [functions.client, auth.client, database.client, files.client],
  );

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError('');

    try {
      const recipeData = await aiGenerationService.generateRecipe(prompt);
      setPreview(recipeData);

      if (generateImage) {
        try {
          const path = await aiGenerationService.generateImage(prompt);
          setImageFile(await aiGenerationService.downloadImage(path));
        } catch (imgErr) {
          console.error('Erro ao gerar imagem:', imgErr);
          setError('A receita foi gerada, mas houve um erro ao gerar a imagem ilustrativa.');
        }
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage || 'Erro ao gerar receita. Verifique suas cotas.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (preview) {
      onConfirm(preview, imageFile);
    }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.dialog} role="dialog" aria-modal="true">
        <header className={styles.header}>
          <h2 className={styles.title}>
            <Icon name="edit" /> Criar com IA
          </h2>
          <button className={styles.closeButton} onClick={onClose} aria-label="Fechar">
            <Icon name="add" /> {/* Usando add com rotação ou outro icone se tivermos de fechar */}
          </button>
        </header>

        <div className={styles.content}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}>
                <Icon name="arrow_upward" /> {/* Placeholder spinner */}
              </div>
              <span>O chef IA está preparando a receita...</span>
            </div>
          ) : preview ? (
            <div className={styles.inputGroup}>
              <span className={styles.label}>Prévia da Receita</span>
              <div className={styles.quotaContainer}>
                <strong>{preview.name}</strong>
                <span>{preview.servings ? `${preview.servings} porções` : ''}</span>
                <p>Ingredientes: {preview.ingredients.length} itens</p>
                <p>Passos: {preview.steps.length} etapas</p>
                {imageFile && <p>📷 Imagem gerada com sucesso!</p>}
              </div>
            </div>
          ) : (
            <>
              <div className={styles.inputGroup}>
                <label className={styles.label} htmlFor="ai-prompt">
                  O que você quer cozinhar?
                </label>
                <textarea
                  id="ai-prompt"
                  className={styles.textarea}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ex: Um bolo de cenoura com cobertura de chocolate bem fofinho..."
                />
              </div>

              <div className={styles.inputGroup}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.875rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={generateImage}
                    onChange={(e) => setGenerateImage(e.target.checked)}
                  />
                  Gerar imagem ilustrativa (1K)
                </label>
              </div>

              {error && <span className={styles.errorText}>{error}</span>}

              <QuotaDisplay />
            </>
          )}
        </div>

        <footer className={styles.footer}>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          {!preview ? (
            <Button onClick={() => void handleGenerate()} disabled={loading || !prompt.trim()}>
              Gerar Receita
            </Button>
          ) : (
            <Button onClick={handleConfirm}>Revisar e Salvar</Button>
          )}
        </footer>
      </div>
    </div>
  );
}
