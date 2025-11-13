import React, { useState, useCallback, useEffect, useRef } from 'react';
import { analyzeGame, fetchGames } from './services/geminiService';
import { setApiKey as saveApiKey } from './services/apiKeyManager';
import { AnalysisResult, Game, ChampionshipGroup } from './types';
import { 
    FootballIcon, 
    LoadingSpinner, 
    ClockIcon,
    TrophyIcon,
    ChevronDownIcon,
    CogIcon
} from './components/icons';
import MarkdownRenderer from './components/MarkdownRenderer';
import AdminPanel from './components/AdminPanel';

const GameCard: React.FC<{ game: Game; onSelect: () => void; isSelected: boolean; isLoading: boolean }> = ({ game, onSelect, isSelected, isLoading }) => {
    return (
        <button
            onClick={onSelect}
            disabled={isLoading}
            className={`w-full text-left p-4 rounded-lg transition-all duration-300 transform 
                        bg-gray-800/50 hover:bg-gray-700/60 border-2
                        ${isSelected ? 'border-green-400 scale-105 shadow-lg' : 'border-gray-700 hover:border-gray-600'}
                        ${isLoading ? 'cursor-wait opacity-60' : 'cursor-pointer hover:scale-105'}
                        focus:outline-none focus:ring-2 focus:ring-green-500/50`}
            aria-label={`Analisar jogo: ${game.teams}`}
        >
             <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-100 truncate">{game.teams}</p>
                </div>
                {isLoading ? (
                    <LoadingSpinner className="w-5 h-5 text-green-400 flex-shrink-0" />
                ) : (
                    <div className="text-right text-sm text-gray-300 flex items-center gap-1.5 flex-shrink-0">
                        <ClockIcon className="w-4 h-4 text-gray-400" />
                        <span>{game.dateTime}</span>
                    </div>
                )}
            </div>
        </button>
    );
};


const App: React.FC = () => {
    const [championships, setChampionships] = useState<ChampionshipGroup[]>([]);
    const [isFetchingGames, setIsFetchingGames] = useState<boolean>(true);
    const [fetchGamesError, setFetchGamesError] = useState<string | null>(null);
    const [openChampionship, setOpenChampionship] = useState<string | null>(null);

    const [selectedGame, setSelectedGame] = useState<{game: Game, championship: string} | null>(null);
    const [isLoadingAnalysis, setIsLoadingAnalysis] = useState<boolean>(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

    // Estado para o painel de administrador
    const [adminClickCount, setAdminClickCount] = useState(0);
    const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
    const adminClickTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const loadGames = async () => {
            setIsFetchingGames(true);
            setFetchGamesError(null);
            try {
                const schedule = await fetchGames();
                setChampionships(schedule);
                // Abrir o primeiro campeonato por padrão se existir
                if (schedule.length > 0) {
                    setOpenChampionship(schedule[0].championship);
                }
            } catch (err) {
                setFetchGamesError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido ao buscar jogos.');
            } finally {
                setIsFetchingGames(false);
            }
        };
        loadGames();
    }, []);

    const handleSelectAndAnalyzeGame = useCallback(async (game: Game, championship: string) => {
        if (isLoadingAnalysis) return;
        
        const isSameGame = selectedGame?.game.teams === game.teams && selectedGame?.game.dateTime === game.dateTime;
        if(isSameGame && analysisResult) {
            document.getElementById('analysis-result')?.scrollIntoView({ behavior: 'smooth' });
            return;
        }

        setSelectedGame({game, championship});
        setIsLoadingAnalysis(true);
        setAnalysisError(null);
        setAnalysisResult(null);

        try {
            const gameQuery = `${game.teams}`;
            const analysis = await analyzeGame(gameQuery, championship);
            setAnalysisResult(analysis);
        } catch (err) {
            setAnalysisError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
        } finally {
            setIsLoadingAnalysis(false);
            // Scroll para os resultados após a análise
            setTimeout(() => {
                document.getElementById('analysis-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }, [isLoadingAnalysis, selectedGame, analysisResult]);

    const toggleChampionship = (championshipName: string) => {
        setOpenChampionship(prev => prev === championshipName ? null : championshipName);
    };
    
    const handleAdminClick = () => {
        if (adminClickTimeout.current) {
            clearTimeout(adminClickTimeout.current);
        }

        const newCount = adminClickCount + 1;
        setAdminClickCount(newCount);

        if (newCount >= 5) {
            setIsAdminPanelOpen(true);
            setAdminClickCount(0);
        } else {
            adminClickTimeout.current = setTimeout(() => {
                setAdminClickCount(0);
            }, 1000); // Reseta a contagem se não houver clique em 1 segundo
        }
    };

    const handleSaveApiKey = (newKey: string) => {
        saveApiKey(newKey);
        // Opcional: mostrar uma mensagem de sucesso ou forçar recarga
        alert('API Key salva com sucesso! As próximas análises usarão a nova chave.');
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans p-4 sm:p-6 md:p-8">
            <div className="max-w-6xl mx-auto relative">
                <div className="absolute top-0 right-0 z-10">
                    <button 
                        onClick={handleAdminClick} 
                        className="p-2 text-gray-600 hover:text-gray-400 transition"
                        aria-label="Acessar painel de administrador (clique 5 vezes)"
                    >
                        <CogIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <header className="text-center mb-10">
                    <div className="flex items-center justify-center gap-4 mb-2">
                        <FootballIcon className="w-12 h-12 text-green-400" />
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400">
                            Analisador de Jogos com IA
                        </h1>
                    </div>
                    <p className="text-gray-400 text-lg">
                        Análises, ODDs de valor e sugestões de múltiplas para os principais jogos.
                    </p>
                </header>

                <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                    <div className="lg:pr-6">
                        <h2 className="text-2xl font-bold mb-4 text-gray-200">Jogos da Semana</h2>
                         {isFetchingGames && (
                            <div className="flex flex-col items-center justify-center p-8">
                                <LoadingSpinner className="w-8 h-8 text-green-400 mb-4" />
                                <p className="text-gray-300">Buscando os jogos...</p>
                            </div>
                        )}
                        {fetchGamesError && (
                            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center" role="alert">
                                {fetchGamesError}
                            </div>
                        )}
                        <div className="space-y-4">
                            {championships.map((group) => (
                                <div key={group.championship} className="bg-gray-800/40 border border-gray-700 rounded-xl overflow-hidden">
                                    <button onClick={() => toggleChampionship(group.championship)} className="w-full flex justify-between items-center p-4 bg-gray-800/60 hover:bg-gray-700/50 transition">
                                        <div className="flex items-center gap-3">
                                            <TrophyIcon className="w-6 h-6 text-yellow-400" />
                                            <h3 className="font-bold text-lg text-gray-200">{group.championship}</h3>
                                        </div>
                                        <ChevronDownIcon className={`w-6 h-6 text-gray-400 transition-transform ${openChampionship === group.championship ? 'rotate-180' : ''}`} />
                                    </button>
                                    {openChampionship === group.championship && (
                                        <div className="p-4 space-y-3">
                                            {group.games.map((game, index) => (
                                                <GameCard
                                                    key={`${game.teams}-${index}`}
                                                    game={game}
                                                    onSelect={() => handleSelectAndAnalyzeGame(game, group.championship)}
                                                    isSelected={selectedGame?.game.teams === game.teams && selectedGame?.game.dateTime === game.dateTime}
                                                    isLoading={isLoadingAnalysis && selectedGame?.game.teams === game.teams && selectedGame?.game.dateTime === game.dateTime}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                    
                    <div id="analysis-result" className="min-h-[500px]">
                        {!selectedGame && (
                            <div className="flex flex-col items-center justify-center text-center h-full p-6 bg-gray-800/30 rounded-xl border-2 border-dashed border-gray-700">
                                <FootballIcon className="w-16 h-16 text-gray-600 mb-4"/>
                                <h3 className="text-xl font-semibold text-gray-400">Selecione um jogo</h3>
                                <p className="text-gray-500">A análise aparecerá aqui.</p>
                             </div>
                        )}

                        {isLoadingAnalysis && (
                             <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-gray-800/30 rounded-xl border border-gray-700">
                                <LoadingSpinner className="w-10 h-10 text-green-400 mb-4" />
                                <p className="text-lg font-semibold text-gray-200">Analisando {selectedGame?.game.teams}...</p>
                                <p className="text-gray-400">Buscando dados em tempo real. Isso pode levar alguns segundos.</p>
                             </div>
                        )}

                        {analysisError && (
                            <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-red-900/30 rounded-xl border border-red-700">
                                <h3 className="text-lg font-bold text-red-300">Erro na Análise</h3>
                                <p className="text-red-400">{analysisError}</p>
                            </div>
                        )}

                        {analysisResult && (
                            <div className="space-y-6 animate-fade-in">
                                <div>
                                    <h2 className="text-2xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400">Análise: {selectedGame?.game.teams}</h2>
                                    <p className="text-gray-400">{selectedGame?.championship}</p>
                                </div>

                                <div className="bg-gray-800/50 p-5 rounded-xl border border-gray-700">
                                    <h3 className="font-semibold text-lg mb-3 text-gray-200">Melhores ODDs de Valor</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {analysisResult.bestOdds.map((odd, i) => (
                                            <div key={i} className="bg-gray-900/50 p-4 rounded-lg border border-gray-700/50">
                                                <div className="flex justify-between items-start">
                                                    <p className="font-bold text-green-400 flex-1 pr-2">{odd.market}</p>
                                                    <p className="text-lg font-bold text-gray-200 bg-gray-700/50 px-2 py-0.5 rounded">{odd.odd}</p>
                                                </div>
                                                <p className="text-sm text-gray-400 mt-2">{odd.justification}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                
                                <div className="bg-gray-800/50 p-5 rounded-xl border border-gray-700">
                                     <h3 className="font-semibold text-lg mb-3 text-gray-200">Sugestão de Múltipla</h3>
                                     <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700/50">
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <p className="font-bold text-cyan-400">{analysisResult.parlay.title}</p>
                                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                                    {analysisResult.parlay.bets.map((bet, i) => (
                                                         <span key={i} className="text-xs font-semibold bg-gray-700 text-gray-300 px-2 py-1 rounded-full">{bet.market}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-xl font-bold text-gray-200 bg-gray-700/50 px-3 py-1 rounded">{analysisResult.parlay.combinedOdd}</p>
                                        </div>
                                         <p className="text-sm text-gray-400 border-t border-gray-700 pt-3 mt-3">{analysisResult.parlay.justification}</p>
                                     </div>
                                </div>

                                <div className="bg-gray-800/50 p-5 rounded-xl border border-gray-700">
                                    <h3 className="font-semibold text-lg mb-3 text-gray-200">Análise Detalhada</h3>
                                    <div className="text-gray-300 leading-relaxed">
                                        <MarkdownRenderer content={analysisResult.analysisText} />
                                    </div>
                                </div>

                                {analysisResult.sources.length > 0 && (
                                    <div className="pt-4">
                                        <h3 className="text-base font-semibold mb-2 text-gray-400">Fontes de Dados</h3>
                                        <ul className="space-y-1">
                                            {analysisResult.sources.map((source, index) => (
                                                <li key={index}>
                                                    <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline break-all text-xs">
                                                        {source.title || source.uri}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </main>
                 <footer className="text-center mt-16 text-gray-600 text-sm">
                    <p>Potencializado por Google Gemini. As sugestões são geradas por IA e não garantem resultados.</p>
                    <p>Aposte com responsabilidade.</p>
                </footer>
            </div>
            
            <AdminPanel 
                isOpen={isAdminPanelOpen}
                onClose={() => setIsAdminPanelOpen(false)}
                onSave={handleSaveApiKey}
            />
        </div>
    );
};

export default App;