import { useMemo, useState } from 'react';
import { AIGenerationService } from '../services/AIGenerationService';
import { useAppServices } from '../../../app/providers/servicesContext';
import { QuotaDisplay } from './QuotaDisplay';
import { Button } from '../../../shared/components/Button';
import { Icon } from '../../../shared/components/Icon';
import styles from './AIGenerator.module.css';

interface AIImageGeneratorDialogProps {
  initialPrompt: string;
  onClose: () => void;
  onConfirm: (file: File) => void;
}

export function AIImageGeneratorDialog({
  initialPrompt,
  onClose,
  onConfirm,
}: AIImageGeneratorDialogProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
      const path = await aiGenerationService.generateImage(prompt);
      onConfirm(await aiGenerationService.downloadImage(path));
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage || 'Erro ao gerar imagem. Verifique suas cotas.');
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} style={{ zIndex: 100 }}>
      <div className={styles.dialog} role="dialog" aria-modal="true">
        <header className={styles.header}>
          <h2 className={styles.title}>
            <Icon name="palette" /> Gerar Imagem com IA
          </h2>
          <button className={styles.closeButton} onClick={onClose} aria-label="Fechar">
            <Icon name="add" />
          </button>
        </header>

        <div className={styles.content}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}>
                <Icon name="arrow_upward" />
              </div>
              <span>Criando uma imagem apetitosa...</span>
            </div>
          ) : (
            <>
              <div className={styles.inputGroup}>
                <label className={styles.label} htmlFor="image-prompt">
                  Descreva o prato
                </label>
                <textarea
                  id="image-prompt"
                  className={styles.textarea}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ex: Um bolo de cenoura com cobertura de chocolate..."
                />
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
          <Button onClick={() => void handleGenerate()} disabled={loading || !prompt.trim()}>
            Gerar Imagem
          </Button>
        </footer>
      </div>
    </div>
  );
}
