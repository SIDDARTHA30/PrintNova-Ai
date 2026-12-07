import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Wand2, AlertCircle, Printer, Download, Eye, X, ZoomIn, ZoomOut, RotateCcw, Image as ImageIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

interface ImageItem {
  id: string;
  url: string;
  width: number;
  height: number;
  format: string;
  fileSize: number;
  fileSizeFormatted: string;
  aspectRatio: string;
  printSuitability: string;
  category: string;
}

export const AiStudioPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [prompt, setPrompt] = useState<string>('');
  const [imageCount, setImageCount] = useState<number>(1);
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [schoolMode, setSchoolMode] = useState<boolean>(false);
  const [schoolCategory, setSchoolCategory] = useState<string>('Diagrams');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedImages, setGeneratedImages] = useState<ImageItem[]>([]);
  const [promptCoach, setPromptCoach] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Preview Lightbox Modal State with Zooming
  const [previewImage, setPreviewImage] = useState<ImageItem | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Handle ESC key to close lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const samplePrompts = [
    'A highly realistic Bengal tiger walking through a lush green jungle, professional wildlife photography, sharp eyes, detailed individual fur, natural sunlight, realistic foliage, cinematic depth of field.',
    'A professional red superbike on a futuristic city road at night, realistic metallic paint, detailed mechanical components, wet road reflections, cinematic lighting.',
    'A professional human portrait in natural daylight, realistic skin texture, individual hair strands, natural eyes, realistic facial details, professional photography.',
    'A detailed educational human eye anatomy diagram, clean labels, accurate anatomy, white background, professional educational illustration.',
    'A premium architectural poster showing a modern glass skyscraper at sunset, realistic materials, detailed reflections, professional architectural photography.',
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please describe what you want to create.');
      return;
    }
    setError(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/v1/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          count: imageCount,
          aspectRatio,
          schoolMode,
          schoolCategory: schoolMode ? schoolCategory : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Unable to generate this visual. Please try again.');
      } else {
        const rawImages = data.images || [];
        const formattedImages: ImageItem[] = rawImages.map((img: any, idx: number) => ({
          id: img.id || `img_${Date.now()}_${idx}`,
          url: img.url || img.imageUrl || '',
          width: img.width || 1024,
          height: img.height || 1024,
          format: img.format || 'JPEG',
          fileSize: img.fileSize || 120000,
          fileSizeFormatted: img.fileSizeFormatted || '120 KB',
          aspectRatio: img.aspectRatio || aspectRatio,
          printSuitability: img.printSuitability || 'Suitable for Standard Print',
          category: img.category || 'GENERAL',
        })).filter((item: ImageItem) => Boolean(item.url));

        setGeneratedImages(formattedImages);
        setPromptCoach(data.promptCoach);
      }
    } catch (err) {
      console.error('Generation request error:', err);
      setError('Unable to generate this visual. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (image: ImageItem) => {
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const fileName = `printnova-ai-${timestamp}.${image.format.toLowerCase()}`;

    if (image.url.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = image.url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    fetch(image.url)
      .then((res) => res.blob())
      .then((blob) => {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      })
      .catch(() => {
        const a = document.createElement('a');
        a.href = image.url;
        a.download = fileName;
        a.target = '_blank';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
  };

  const handleUseForPrint = (image: ImageItem) => {
    try {
      sessionStorage.setItem('PRINTNOVA_SELECTED_AI_IMAGE', image.url);
      sessionStorage.setItem('PRINTNOVA_SELECTED_AI_ASPECT', image.aspectRatio);
      sessionStorage.setItem('PRINTNOVA_SELECTED_AI_WIDTH', String(image.width));
      sessionStorage.setItem('PRINTNOVA_SELECTED_AI_HEIGHT', String(image.height));
    } catch (e) {
      console.error('Session storage error:', e);
    }
    navigate('/print');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800/60">
              <Sparkles className="w-5 h-5" />
            </div>
            <span>PrintNova AI Studio</span>
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Create professional visuals, educational diagrams and print-ready designs with PrintNova AI.
          </p>
        </div>

        <Badge variant="info">PRINTNOVA AI ENGINE</Badge>
      </div>

      {/* Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: COMPOSER & CONTROLS */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-5">
            
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-2">
                <Wand2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Create your visual</span>
              </label>
              <span className="text-[10px] font-mono text-slate-400">{prompt.length}/500</span>
            </div>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what you want to create..."
              rows={4}
              className="w-full bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl p-3.5 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all resize-none"
            />

            {/* Prompt Coach Feedback Card - Evaluates User Prompt Detail */}
            {promptCoach && (
              <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-blue-900 dark:text-blue-200">Prompt Detail Score</span>
                  <span className="font-mono font-black text-blue-600 dark:text-blue-400">{promptCoach.score}/100</span>
                </div>
                <p className="text-[11px] text-blue-700 dark:text-blue-300">{promptCoach.suggestion}</p>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">* Evaluates prompt completeness, not final image pixel count.</div>
              </div>
            )}

            {/* Controls: Variations & Aspect Ratio */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">Variations</label>
                <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                  {[1, 2, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setImageCount(cnt)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                        imageCount === cnt
                          ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">Aspect Ratio</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl p-2 text-xs font-bold focus:outline-none"
                >
                  <option value="1:1">1:1 Square (1024×1024)</option>
                  <option value="4:3">4:3 Standard (1024×768)</option>
                  <option value="16:9">16:9 Landscape (1280×720)</option>
                  <option value="A4_PORTRAIT">A4 Portrait (1024×1448)</option>
                  <option value="A4_LANDSCAPE">A4 Landscape (1448×1024)</option>
                </select>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>Unable to generate this visual</span>
                </div>
                <p className="text-[11px]">{error}</p>
                <Button size="sm" variant="secondary" onClick={handleGenerate}>
                  Try again
                </Button>
              </div>
            )}

            {/* Main Generate Button */}
            <Button
              className="w-full py-3.5 font-bold text-xs"
              variant="primary"
              disabled={isGenerating}
              isLoading={isGenerating}
              icon={<Sparkles className="w-4 h-4" />}
              onClick={handleGenerate}
            >
              {isGenerating ? 'Generating your visual...' : imageCount > 1 ? '✦ Generate Images' : '✦ Generate Image'}
            </Button>

          </Card>

          {/* Sample Prompts */}
          <Card className="p-5 space-y-3">
            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Sample Ideas</h4>
            <div className="space-y-2">
              {samplePrompts.map((sp, idx) => (
                <button
                  key={idx}
                  onClick={() => setPrompt(sp)}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 transition-colors leading-relaxed"
                >
                  "{sp}"
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN: GENERATED VISUAL GALLERY */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 min-h-[520px] flex flex-col justify-between">
            
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                {generatedImages.length > 1 ? `Generated Visuals (${generatedImages.length})` : 'Generated Visual'}
              </h3>
              {generatedImages.length > 0 && (
                <Badge variant="info">
                  {generatedImages[0].width} × {generatedImages[0].height} px • {generatedImages[0].fileSizeFormatted}
                </Badge>
              )}
            </div>

            {/* Loading State */}
            {isGenerating ? (
              <div className="flex-1 flex flex-col items-center justify-center py-24 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center animate-bounce border border-blue-200 dark:border-blue-800">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="text-center space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">Generating your visual</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Analyzing prompt & rendering image...</div>
                </div>
              </div>
            ) : generatedImages.length > 0 ? (
              /* REAL GENERATED IMAGE GALLERY */
              <div className={`grid ${generatedImages.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-6 flex-1 pt-4`}>
                {generatedImages.map((imgItem, idx) => (
                  <div
                    key={imgItem.id || idx}
                    className="group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow"
                  >
                    {/* REAL IMAGE CONTAINER */}
                    <div className="relative overflow-hidden aspect-square bg-slate-950 flex items-center justify-center p-2">
                      <img
                        src={imgItem.url}
                        alt={`Generated Visual ${idx + 1}`}
                        className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-black/75 text-white border border-white/20">
                          {imgItem.width} × {imgItem.height} px • {imgItem.fileSizeFormatted}
                        </span>
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md bg-blue-950/80 text-blue-300 border border-blue-700/50">
                          {imgItem.printSuitability}
                        </span>
                      </div>
                    </div>

                    {/* ACTION BUTTONS BELOW IMAGE */}
                    <div className="p-3 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => { setPreviewImage(imgItem); setZoomLevel(1); }}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center space-x-1"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          <span>Preview</span>
                        </button>

                        <button
                          onClick={() => handleDownload(imgItem)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center space-x-1"
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          <span>Download</span>
                        </button>
                      </div>

                      <Button
                        size="sm"
                        variant="primary"
                        icon={<Printer className="w-3.5 h-3.5" />}
                        onClick={() => handleUseForPrint(imgItem)}
                      >
                        Use for Print
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* EMPTY STATE */
              <div className="flex-1 flex flex-col items-center justify-center py-24 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center border border-slate-200 dark:border-slate-700">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">Your generated visual will appear here</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                    Describe an image on the left and select <strong>✦ Generate Image</strong> to generate image visuals.
                  </div>
                </div>
              </div>
            )}

          </Card>
        </div>

      </div>

      {/* LIGHTBOX PREVIEW MODAL WITH ZOOM CONTROLS */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full p-6 space-y-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Visual Preview</h3>
                <span className="text-xs font-mono text-slate-400">
                  ({previewImage.width} × {previewImage.height} px • {previewImage.format} • {previewImage.fileSizeFormatted})
                </span>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center space-x-2">
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1 border border-slate-200 dark:border-slate-700 text-xs">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-blue-600"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-mono font-bold text-slate-700 dark:text-slate-300">{Math.round(zoomLevel * 100)}%</span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-blue-600"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setZoomLevel(1)}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white ml-1 border-l border-slate-300 dark:border-slate-700"
                    title="Reset Zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={() => setPreviewImage(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Image Container with Pan/Zoom viewport */}
            <div className="relative max-h-[600px] h-[550px] w-full mx-auto overflow-auto rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center p-4">
              <img
                src={previewImage.url}
                alt="Visual Preview"
                style={{ transform: `scale(${zoomLevel})`, transition: 'transform 0.2s ease-out' }}
                className="max-h-full max-w-full object-contain origin-center cursor-grab active:cursor-grabbing"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Category: <strong className="text-slate-700 dark:text-slate-300">{previewImage.category}</strong> • {previewImage.printSuitability}
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="secondary"
                  icon={<Download className="w-4 h-4" />}
                  onClick={() => handleDownload(previewImage)}
                >
                  Download
                </Button>
                <Button
                  variant="primary"
                  icon={<Printer className="w-4 h-4" />}
                  onClick={() => handleUseForPrint(previewImage)}
                >
                  Use for Print
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
