import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
    Sparkles, ArrowRight, Search, CheckCircle, AlertCircle
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useLanguageRefetch } from '../hooks/useLanguageRefetch';
import { AppBreadcrumb } from '../components/AppBreadcrumb';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { generatePath } from '../routes';

// --- Interfaces ---
interface NovidadeContext {
    user?: any;
    announce: (message: string) => void;
}

interface NovidadeBook {
    id: number;
    titulo: string;
    autores: string;
    editora: string;
    ano: number;
    imagem: string;
    descricao: string;
    categorias: string;
    cota: string;
    disponivel: boolean;
}

/**
 * Academic Resource Card
 * Structured, information-dense but clean.
 */
const ResourceCard = React.memo(React.forwardRef(({ book, t }: { book: NovidadeBook, t: any }, ref: React.Ref<HTMLDivElement>) => {
    return (
        <motion.div
            ref={ref}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="group relative h-full flex flex-col"
        >
            <div className="flex-1 bg-white dark:bg-[#151515] rounded-lg border border-slate-200 dark:border-slate-800 hover:border-isla-primary/50 dark:hover:border-isla-primary/50 transition-colors duration-300 overflow-hidden flex flex-col shadow-sm hover:shadow-md">

                {/* Top Status Bar */}
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-isla-primary flex items-center gap-1.5">
                        <Sparkles size={12} />
                        {t('novidades.destaque') || 'Destaque'}
                    </span>
                    <span className="text-slate-400 font-mono">{book.cota}</span>
                </div>

                <div className="p-4 flex gap-4 flex-1">
                    {/* Book Cover - Academic Style (clean shadow) */}
                    <div className="w-24 min-w-[96px] h-36 relative shadow-md rounded-sm overflow-hidden bg-slate-200 dark:bg-slate-800">
                        <img 
                            src={book.imagem} 
                            alt={book.titulo} 
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                    </div>

                    {/* Metadata Column */}
                    <div className="flex-1 flex flex-col">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight mb-1 group-hover:text-isla-primary transition-colors">
                            {book.titulo}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                            {book.autores} · <span className="text-slate-400">{book.ano}</span>
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-500 line-clamp-2 mb-3 leading-relaxed">
                            {book.descricao}
                        </p>

                        <div className="mt-auto flex items-center gap-3 text-xs">
                             <div className={`flex items-center gap-1.5 ${book.disponivel ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                                <CheckCircle size={12} />
                                <span className="font-medium">{book.disponivel ? t('common.available') : t('common.borrowed')}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Action Footer */}
                <div className="px-4 py-3 bg-slate-50 dark:bg-[#1a1a1a] border-t border-slate-100 dark:border-slate-800 flex justify-between items-center group-hover:bg-isla-primary/5 dark:group-hover:bg-isla-primary/10 transition-colors">
                    <span className="text-xs font-medium text-slate-500">{book.editora}</span>

                    <Link to={generatePath.livro(book.id)} className="text-xs font-bold text-isla-primary flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 duration-300">
                        {t('novidades.viewMore') || 'View Catalog'} <ArrowRight size={12} />
                    </Link>
                </div>
            </div>
        </motion.div>
    );
}));

export const NovidadesPage: React.FC = () => {
    useOutletContext<NovidadeContext>();
    const { t } = useLanguage();
    const [novidadesData, setNovidadesData] = useState<NovidadeBook[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch novidades from API
    const fetchNovidades = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);

            // Fetch books marked as novidade
            const books = await api.get<any>('/books?is_novidade=true&limit=100');

            // Map API response to NovidadeBook interface
            const booksArray = Array.isArray(books) ? books : (books.data || []);

            // Filter only books with is_novidade = true/1
            const filteredBooksData = booksArray.filter((book: any) => book.is_novidade === true || book.is_novidade === 1);

            const transformedBooks: NovidadeBook[] = filteredBooksData.map((book: any) => {
                const imagem = Array.isArray(book.imagens)
                    ? book.imagens[0]
                    : book.imagens
                        ? JSON.parse(book.imagens)?.[0]
                        : 'https://images.unsplash.com/photo-1507842217343-583f20270319?w=400&h=600&fit=crop';

                return {
                    id: book.id,
                    titulo: book.titulo,
                    autores: book.autores || 'Desconhecido',
                    editora: book.editora || 'N/A',
                    ano: book.ano || new Date().getFullYear(),
                    imagem: imagem,
                    descricao: book.resumo || 'Sem descrição disponível',
                    categorias: book.categorias || 'Geral',
                    cota: book.codigo || `LIB.${book.id}`,
                    disponivel: book.disponibilidade_status === 'disponivel'
                };
            });

            setNovidadesData(transformedBooks);
        } catch (err) {
            console.error('Erro ao carregar novidades:', err);
            setError('Erro ao carregar novidades. Por favor, tente novamente.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Initial fetch
    useEffect(() => {
        fetchNovidades();
    }, [fetchNovidades]);

    // Refetch when language changes
    useLanguageRefetch(fetchNovidades);

    // Filter books based on search term
    const filteredBooks = useMemo(() => {
        if (!searchTerm.trim()) {
            return novidadesData;
        }

        const lowerSearchTerm = searchTerm.toLowerCase();

        return novidadesData.filter(book =>
            book.titulo.toLowerCase().includes(lowerSearchTerm) ||
            book.autores.toLowerCase().includes(lowerSearchTerm) ||
            book.descricao.toLowerCase().includes(lowerSearchTerm) ||
            book.categorias.toLowerCase().includes(lowerSearchTerm) ||
            book.cota.toLowerCase().includes(lowerSearchTerm)
        );
    }, [novidadesData, searchTerm]);

    return (
        <div className="min-h-screen bg-[#FDFDFD] dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 pb-20">
            
            {/* Header Section: Institutional & Clean */}
            <div className="bg-white dark:bg-[#111] border-b border-slate-200 dark:border-slate-800 pt-8 pb-12 mb-8">
                <div className="container mx-auto px-4 md:px-6">
                    <AppBreadcrumb currentView="novidades" />
                    
                    <div className="mt-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div className="max-w-2xl">
                            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-3 tracking-tight">
                                {t('novidades.title') || 'New Acquisitions & Highlights'}
                            </h1>
                            <p className="text-slate-600 dark:text-slate-400 text-lg leading-relaxed">
                                {t('novidades.description') || 'Explore the latest additions to the ISLA Gaia collection, curated to support your academic journey.'}
                            </p>
                        </div>
                        
                        {/* Search Bar - Essential for libraries */}
                        <div className="w-full md:w-auto relative">
                           <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-isla-primary transition-colors" size={18} />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder={t('novidades.searchPlaceholder') || 'Search catalog...'}
                                    className="pl-10 pr-4 py-2.5 w-full md:w-64 bg-slate-50 dark:bg-[#1a1a1a] border border-slate-200 dark:border-slate-800 rounded-md focus:ring-2 focus:ring-isla-primary/20 focus:border-isla-primary outline-none transition-all"
                                />
                           </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 md:px-6">

                {/* Loading State */}
                {isLoading && (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="animate-spin mb-4">
                            <Sparkles size={40} className="text-isla-primary" />
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">{t('novidades.loading') || 'A carregar novidades...'}</p>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="flex flex-col items-center justify-center py-20 px-4">
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 max-w-md">
                            <div className="flex items-center gap-3 mb-3">
                                <AlertCircle size={24} className="text-red-600 dark:text-red-400" />
                                <h3 className="text-lg font-bold text-red-900 dark:text-red-200">Erro</h3>
                            </div>
                            <p className="text-red-800 dark:text-red-300 text-sm">{error}</p>
                        </div>
                    </div>
                )}

                {/* Grid */}
                {!isLoading && !error && (
                    <>
                        {filteredBooks.length > 0 ? (
                            <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <AnimatePresence mode='popLayout'>
                                    {filteredBooks.map((book) => (
                                        <ResourceCard key={book.id} book={book} t={t} />
                                    ))}
                                </AnimatePresence>
                            </motion.div>
                        ) : novidadesData.length > 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-center bg-slate-50 dark:bg-[#111] rounded-lg border border-dashed border-slate-300 dark:border-slate-800">
                                <div className="bg-white dark:bg-[#1a1a1a] p-4 rounded-full mb-4 shadow-sm">
                                    <Search size={32} className="text-slate-300 dark:text-slate-600" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{t('novidades.empty')}</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-sm">Tente ajustar os critérios de pesquisa.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 text-center bg-slate-50 dark:bg-[#111] rounded-lg border border-dashed border-slate-300 dark:border-slate-800">
                                <div className="bg-white dark:bg-[#1a1a1a] p-4 rounded-full mb-4 shadow-sm">
                                    <Sparkles size={32} className="text-slate-300 dark:text-slate-600" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Sem Novidades</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-sm">Não há livros marcados como novidades no momento.</p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};