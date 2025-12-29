import { useState, useEffect, useCallback } from 'react';

interface PublicSettings {
  [key: string]: string;
}

let cachedSettings: PublicSettings | null = null;
let settingsPromise: Promise<PublicSettings> | null = null;
let invalidationCallbacks: Set<() => void> = new Set();

/**
 * Invalida o cache e notifica todos os componentes
 * Chamada quando as settings são atualizadas
 */
export const invalidatePublicSettingsCache = () => {
  console.log('[usePublicSettings] Invalidating cache and notifying subscribers');
  cachedSettings = null;
  settingsPromise = null;

  // Notificar todos os componentes que estão usando o hook
  invalidationCallbacks.forEach(callback => {
    try {
      callback();
    } catch (err) {
      console.error('[usePublicSettings] Error in invalidation callback:', err);
    }
  });
};

/**
 * Hook para obter configurações públicas da biblioteca
 * Implementa caching em memória para evitar requisições duplicadas
 * Revalida automaticamente quando o cache é invalidado
 * @returns {PublicSettings} Objeto com as configurações públicas
 */
export const usePublicSettings = () => {
  const [settings, setSettings] = useState<PublicSettings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [invalidationKey, setInvalidationKey] = useState(0);

  const fetchSettings = useCallback(async () => {
    // Se já temos os settings em cache, usar imediatamente
    if (cachedSettings) {
      setSettings(cachedSettings);
      setLoading(false);
      return;
    }

    // Se já há uma requisição em progresso, aguardar o resultado
    if (settingsPromise) {
      try {
        const data = await settingsPromise;
        setSettings(data);
        setLoading(false);
      } catch (err) {
        setError(err as Error);
        setLoading(false);
      }
      return;
    }

    // Fazer a requisição
    setLoading(true);
    settingsPromise = fetch('/api/settings/public')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch public settings');
        return res.json();
      })
      .then((data) => {
        cachedSettings = data;
        setSettings(data);
        setLoading(false);
        setError(null);
        return data;
      })
      .catch((err) => {
        const error = err as Error;
        setError(error);
        setLoading(false);
        throw error;
      })
      .finally(() => {
        settingsPromise = null;
      });

    try {
      await settingsPromise;
    } catch (err) {
      // Erro já foi tratado acima
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [invalidationKey, fetchSettings]);

  useEffect(() => {
    // Registar callback para ser notificado de invalidações
    const handleInvalidation = () => {
      console.log('[usePublicSettings] Cache invalidated, refetching...');
      setInvalidationKey(prev => prev + 1);
    };

    invalidationCallbacks.add(handleInvalidation);

    return () => {
      invalidationCallbacks.delete(handleInvalidation);
    };
  }, []);

  return { settings, loading, error };
};

/**
 * Função auxiliar para obter um valor específico das settings
 * @param {string} key - Chave da configuração
 * @param {string} defaultValue - Valor padrão se não encontrado
 * @returns {string} O valor da configuração ou o valor padrão
 */
export const getPublicSettingValue = (key: string, defaultValue: string = ''): string => {
  return cachedSettings?.[key] ?? defaultValue;
};
