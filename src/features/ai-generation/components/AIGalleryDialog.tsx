import { useEffect, useMemo, useState } from 'react';
import { useAppServices } from '../../../app/providers/servicesContext';
import { AIGenerationService } from '../services/AIGenerationService';
import { Button } from '../../../shared/components/Button';
import { Icon } from '../../../shared/components/Icon';
import styles from './AIGenerator.module.css'; // Reusing styles

interface AIGalleryDialogProps {
  onClose: () => void;
  onSelect: (file: File) => void;
}

export function AIGalleryDialog({ onClose, onSelect }: AIGalleryDialogProps) {
  const { auth, database, files, functions } = useAppServices();
  const [images, setImages] = useState<{ path: string; url: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selecting, setSelecting] = useState<string | null>(null);
  const aiGenerationService = useMemo(
    () => new AIGenerationService(functions.client, auth.client, database.client, files.client),
    [functions.client, auth.client, database.client, files.client],
  );

  useEffect(() => {
    async function fetchImages() {
      try {
        setImages([...(await aiGenerationService.listGeneratedImages())]);
      } catch (err) {
        console.error('Erro ao carregar galeria:', err);
        setError('Não foi possível carregar as imagens geradas.');
      } finally {
        setLoading(false);
      }
    }
    void fetchImages();
  }, [aiGenerationService]);

  async function handleSelect(path: string) {
    setSelecting(path);
    try {
      onSelect(await aiGenerationService.downloadImage(path));
    } catch (err) {
      console.error('Erro ao baixar imagem selecionada:', err);
      setError('Erro ao baixar a imagem selecionada.');
      setSelecting(null);
    }
  }

  return (
    <div className={styles.overlay} style={{ zIndex: 100 }}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        style={{ maxWidth: '800px', width: '90vw' }}
      >
        <header className={styles.header}>
          <h2 className={styles.title}>
            <Icon name="photo_library" /> Suas Imagens Geradas
          </h2>
          <button className={styles.closeButton} onClick={onClose} aria-label="Fechar">
            <Icon name="add" />
          </button>
        </header>

        <div className={styles.content} style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}>
                <Icon name="arrow_upward" />
              </div>
              <span>Carregando sua galeria...</span>
            </div>
          ) : error ? (
            <span className={styles.errorText}>{error}</span>
          ) : images.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
              Você ainda não gerou nenhuma imagem com IA.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                gap: '1rem',
              }}
            >
              {images.map((img) => (
                <button
                  key={img.path}
                  type="button"
                  onClick={() => void handleSelect(img.path)}
                  disabled={selecting !== null}
                  style={{
                    border: 'none',
                    background: 'none',
                    padding: 0,
                    cursor: selecting !== null ? 'not-allowed' : 'pointer',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    position: 'relative',
                    aspectRatio: '16/9',
                  }}
                  aria-label="Selecionar esta imagem"
                >
                  <img
                    src={img.url}
                    alt="Gerada por IA"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  {selecting === img.path && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(0,0,0,0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                      }}
                    >
                      <Icon name="download" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <footer className={styles.footer}>
          <Button variant="secondary" onClick={onClose} disabled={selecting !== null}>
            Cancelar
          </Button>
        </footer>
      </div>
    </div>
  );
}
