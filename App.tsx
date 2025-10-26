import React, { useState } from 'react';
import { Mode } from './types';
import { generateImageApi } from './services/geminiService';
import { DownloadActionIcon, EditActionIcon, ResultPlaceholderIcon, UploadIcon } from './components/icons';

const App: React.FC = () => {
    const [mode, setMode] = useState<Mode>('create');
    const [prompt, setPrompt] = useState<string>('');
    
    // State for create mode (single optional reference image)
    const [createImage, setCreateImage] = useState<File | null>(null);
    const [createImagePreview, setCreateImagePreview] = useState<string | null>(null);

    // State for edit mode (up to 6 images)
    const [editImages, setEditImages] = useState<(File | null)[]>(Array(6).fill(null));
    const [editImagePreviews, setEditImagePreviews] = useState<(string | null)[]>(Array(6).fill(null));

    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Camera control state
    const [cameraAngle, setCameraAngle] = useState<string>('Nenhum');
    const [cameraRotation, setCameraRotation] = useState<string>('Nenhuma');
    const [cameraMovement, setCameraMovement] = useState<string>('Nenhum');

    const handleModeChange = (newMode: Mode) => {
        if (mode === newMode) return;
        setMode(newMode);
        // Reset state for a clean slate when switching modes
        setCreateImage(null);
        setCreateImagePreview(null);
        setEditImages(Array(6).fill(null));
        setEditImagePreviews(Array(6).fill(null));
        setGeneratedImage(null);
        setError(null);
    };

    const handleCreateImageUpload = (input: HTMLInputElement) => {
        if (input.files && input.files[0]) {
            const file = input.files[0];
            const reader = new FileReader();
            reader.onload = (e) => {
                setCreateImage(file);
                setCreateImagePreview(e.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleEditImageUpload = (input: HTMLInputElement, index: number) => {
        if (input.files && input.files[0]) {
            const file = input.files[0];
            const reader = new FileReader();
            reader.onload = (e) => {
                const result = e.target?.result as string;
                
                const newImages = [...editImages];
                newImages[index] = file;
                setEditImages(newImages);

                const newImagePreviews = [...editImagePreviews];
                newImagePreviews[index] = result;
                setEditImagePreviews(newImagePreviews);
            };
            reader.readAsDataURL(file);
        }
    };

    const resetStateForNewGeneration = () => {
        setGeneratedImage(null);
        setError(null);
        setIsModalOpen(false);
    };

    const generateImage = async () => {
        setIsLoading(true);
        resetStateForNewGeneration();
        try {
            const imagesToProcess = mode === 'create' ? [createImage] : editImages;
            const result = await generateImageApi({
                mode,
                createFunction: 'free',
                editFunction: 'add-remove',
                prompt,
                images: imagesToProcess,
                cameraAngle,
                cameraRotation,
                cameraMovement,
            });
            setGeneratedImage(result);
            if (window.innerWidth < 768) { // md breakpoint in Tailwind
                setIsModalOpen(true);
            }
        } catch (err: any) {
            setError(err.message || "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const cameraAngleOptions = ["Nenhum", "Nível do olho (reto)", "Ângulo baixo (contra-plongée)", "Ângulo alto (plongée)", "Drone (de cima para baixo)", "Visão lateral diagonal", "Close-up"];
    const cameraRotationOptions = ["Nenhuma", "Girar 15° à esquerda", "Girar 15° à direita", "Girar 45° (sentido horário)", "Girar 45° (sentido anti-horário)", "Giro completo de 360°"];
    const cameraMovementOptions = ["Nenhum", "Mover para a esquerda", "Mover para a direita", "Mover para cima", "Mover para baixo", "Mover para frente (mais perto)", "Mover para trás (mais longe)"];

    const downloadImage = (url: string | null) => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = url;
        link.download = `ai-studio-image-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const editCurrentImage = () => {
        if(!generatedImage) return;
        setMode('edit');
        fetch(generatedImage)
            .then(res => res.blob())
            .then(blob => {
                const file = new File([blob], "edited-image.png", { type: "image/png" });
                setEditImages([file, null, null, null, null, null]);
                setEditImagePreviews([generatedImage, null, null, null, null, null]);
                setCreateImage(null);
                setCreateImagePreview(null);
            });
        resetStateForNewGeneration();
    };

    return (
        <div className="container min-h-screen font-sans flex flex-col md:flex-row bg-gray-950 text-gray-300">
            {/* Left Panel */}
            <div className="left-panel w-full md:w-[380px] bg-gray-900 p-6 flex flex-col border-r border-gray-800">
                <div className="header-section mb-6">
                    <h1 className="panel-title text-2xl font-bold text-[#38b6ff]">TRALALERO STUDIO</h1>
                    <p className="panel-subtitle text-gray-400">Gerador profissional de imagens</p>
                </div>
                
                <div className="prompt-section mb-5">
                    <div className="section-title text-sm font-semibold mb-2 text-gray-300">Qual a sua idea:</div>
                    <textarea
                        id="prompt"
                        className="prompt-input w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#38b6ff] transition h-28 resize-none"
                        placeholder="Ex: Remova os dentes do tubarão..."
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                    ></textarea>
                </div>

                <div className="mode-toggle mb-5 grid grid-cols-2 gap-2 p-1 bg-gray-800 rounded-lg">
                    <button className={`mode-btn uppercase text-sm font-bold py-2 rounded-md transition-colors ${mode === 'create' ? 'bg-[#38b6ff] text-gray-900' : 'hover:bg-gray-700'}`} data-mode="create" onClick={() => handleModeChange('create')}>CRIAR</button>
                    <button className={`mode-btn uppercase text-sm font-bold py-2 rounded-md transition-colors ${mode === 'edit' ? 'bg-[#38b6ff] text-gray-900' : 'hover:bg-gray-700'}`} data-mode="edit" onClick={() => handleModeChange('edit')}>EDITAR</button>
                </div>
                
                <div className="flex-grow overflow-y-auto pr-2 -mr-2">
                    <fieldset className="camera-controls-section mb-5">
                        <div className="section-title text-sm font-semibold mb-2 text-gray-300">Controles da Câmera</div>
                        <div className="space-y-3">
                            <div>
                                <label htmlFor="cameraAngle" className="block text-xs font-medium text-gray-400 mb-1">Ângulo</label>
                                <select id="cameraAngle" value={cameraAngle} onChange={(e) => setCameraAngle(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#38b6ff] transition disabled:bg-gray-800/50 disabled:text-gray-500 disabled:cursor-not-allowed">
                                    {cameraAngleOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="cameraRotation" className="block text-xs font-medium text-gray-400 mb-1">Rotação</label>
                                <select id="cameraRotation" value={cameraRotation} onChange={(e) => setCameraRotation(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#38b6ff] transition disabled:bg-gray-800/50 disabled:text-gray-500 disabled:cursor-not-allowed">
                                    {cameraRotationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="cameraMovement" className="block text-xs font-medium text-gray-400 mb-1">Movimento</label>
                                <select id="cameraMovement" value={cameraMovement} onChange={(e) => setCameraMovement(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#38b6ff] transition disabled:bg-gray-800/50 disabled:text-gray-500 disabled:cursor-not-allowed">
                                    {cameraMovementOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                        </div>
                    </fieldset>

                    {mode === 'create' && (
                        <div id="createFunctions" className="functions-section animate-fade-in">
                            <div className="dynamic-content mt-5">
                                <div className="section-title text-sm font-semibold mb-2 text-gray-400">Imagem de Referência (Opcional)</div>
                                <div id="uploadArea" className="upload-area border-2 border-dashed border-gray-700 rounded-lg p-6 text-center cursor-pointer hover:border-[#38b6ff] transition-colors" onClick={() => document.getElementById('imageUpload')?.click()}>
                                    {createImagePreview ? <img id="imagePreview" src={createImagePreview} className="image-preview w-full h-32 object-cover rounded-md" /> : <>
                                    <UploadIcon />
                                    <p className="font-semibold text-gray-300">Clique ou arraste uma imagem</p>
                                    <p className="upload-text text-xs text-gray-500">Use uma imagem como inspiração</p>
                                    </>}
                                    <input type="file" id="imageUpload" accept="image/*" className="hidden" onChange={(e) => handleCreateImageUpload(e.target)} />
                                </div>
                            </div>
                        </div>
                    )}

                    {mode === 'edit' && (
                       <div id="multipleImagesSection" className="functions-section mt-5 animate-fade-in">
                           <div className="section-title text-sm font-semibold mb-2 text-gray-300">Imagens para Edição (Até 6)</div>
                           <div className="grid grid-cols-3 gap-2">
                                {editImagePreviews.map((preview, index) => (
                                    <div key={index} className="relative aspect-square">
                                        <label htmlFor={`imageUpload${index}`} className="flex items-center justify-center w-full h-full border-2 border-dashed border-gray-700 rounded-lg cursor-pointer hover:border-[#38b6ff] transition-colors bg-gray-800/50">
                                            {preview ? (
                                                <img src={preview} className="w-full h-full object-cover rounded-lg" alt={`Preview ${index + 1}`} />
                                            ) : (
                                                <div className="text-center text-gray-500">
                                                    <svg className="w-6 h-6 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                                                    <p className="text-xs">Imagem {index + 1}</p>
                                                </div>
                                            )}
                                        </label>
                                        <input type="file" id={`imageUpload${index}`} accept="image/*" className="hidden" onChange={(e) => handleEditImageUpload(e.target, index)} />
                                    </div>
                                ))}
                           </div>
                        </div>
                    )}
                </div>

                <button id="generateBtn" className="generate-btn mt-6 w-full bg-[#38b6ff] text-gray-900 font-bold py-3 px-6 rounded-lg hover:bg-[#2f9eda] disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-300 flex items-center justify-center" onClick={generateImage} disabled={isLoading}>
                    {isLoading ? (<>
                        <div className="spinner w-5 h-5 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
                        <span className="btn-text ml-2">Gerando...</span>
                        </>
                    ) : (
                        <span className="btn-text">Gerar Imagem</span>
                    )}
                </button>
                {error && <div className="text-red-400 text-sm mt-2 text-center">{error}</div>}
            </div>

            {/* Right Panel */}
            <div className="right-panel flex-1 p-6 flex items-center justify-center bg-gray-950/50">
                {!generatedImage && !isLoading && (
                    <div id="resultPlaceholder" className="result-placeholder text-center text-gray-700">
                        <ResultPlaceholderIcon />
                        <div className="mt-4 text-lg font-medium">Sua obra de arte aparecerá aqui</div>
                    </div>
                )}
                {isLoading && (
                    <div id="loadingContainer" className="loading-container text-center text-[#38b6ff]">
                        <div className="loading-spinner w-16 h-16 border-4 border-[#38b6ff] border-t-transparent rounded-full animate-spin mb-4"></div>
                        <div className="loading-text text-xl font-semibold">Gerando sua imagem...</div>
                    </div>
                )}
                {generatedImage && !isLoading && (
                    <div id="imageContainer" className="image-container relative group animate-fade-in hidden md:block">
                        <img id="generatedImage" src={generatedImage} alt="Generated Art" className="generated-image max-w-full max-h-[85vh] rounded-lg shadow-2xl shadow-[#38b6ff]/10"/>
                        <div className="image-actions absolute bottom-4 right-4 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button className="action-btn bg-gray-900/70 p-3 rounded-full text-white hover:bg-[#38b6ff] hover:text-gray-900 transition-colors" title="Editar" onClick={editCurrentImage}>
                                <EditActionIcon />
                            </button>
                            <button className="action-btn bg-gray-900/70 p-3 rounded-full text-white hover:bg-[#38b6ff] hover:text-gray-900 transition-colors" title="Download" onClick={() => downloadImage(generatedImage)}>
                                <DownloadActionIcon />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile Modal */}
            {isModalOpen && generatedImage && (
                <div id="mobileModal" className="mobile-modal fixed inset-0 bg-black/90 flex flex-col items-center justify-center p-4 z-50 md:hidden animate-fade-in">
                    <div className="modal-content w-full max-w-sm">
                        <img id="modalImage" src={generatedImage} className="modal-image w-full rounded-lg mb-4" />
                        <div className="modal-actions grid grid-cols-3 gap-3">
                            <button className="modal-btn edit bg-gray-700 text-white py-3 rounded-lg font-semibold" onClick={() => { editCurrentImage(); setIsModalOpen(false); }}>Editar</button>
                            <button className="modal-btn download bg-gray-700 text-white py-3 rounded-lg font-semibold" onClick={() => downloadImage(generatedImage)}>Salvar</button>
                            <button className="modal-btn new bg-[#38b6ff] text-gray-900 py-3 rounded-lg font-semibold" onClick={() => setIsModalOpen(false)}>Nova Imagem</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;