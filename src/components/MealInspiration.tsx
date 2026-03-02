import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Image as ImageIcon, Wand2, Loader2, Download, RefreshCw, Maximize2 } from 'lucide-react';
import { generateMealImage, editFoodImage } from '../services/gemini';

export const MealInspiration = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:3" | "3:4">("1:1");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const url = await generateMealImage(prompt, aspectRatio);
      if (url) setGeneratedImage(url);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEdit = async () => {
    if (!generatedImage || !editPrompt.trim()) return;
    setIsEditing(true);
    try {
      const url = await editFoodImage(generatedImage, editPrompt);
      if (url) setGeneratedImage(url);
      setEditPrompt('');
    } catch (error) {
      console.error(error);
    } finally {
      setIsEditing(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-amber-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Meal Inspiration</h2>
          <p className="text-slate-500 text-sm">Visualize healthy diabetic-friendly meals with AI</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Controls */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Describe your meal</label>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., A healthy Mediterranean salad with grilled salmon, chickpeas, and fresh greens..."
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-amber-500 h-32 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Aspect Ratio</label>
            <div className="grid grid-cols-5 gap-2">
              {(["1:1", "16:9", "9:16", "4:3", "3:4"] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={`py-2 rounded-xl text-[10px] font-bold border transition-all ${
                    aspectRatio === ratio 
                      ? 'bg-amber-500 text-white border-amber-500 shadow-md' 
                      : 'bg-white text-slate-500 border-slate-200 hover:border-amber-200'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full py-4 bg-amber-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-amber-600 disabled:opacity-50 transition-all shadow-lg shadow-amber-500/20"
          >
            {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
            {isGenerating ? "Visualizing..." : "Generate Inspiration"}
          </button>

          {generatedImage && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-6 border-t border-slate-100"
            >
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Edit this image</label>
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  placeholder="e.g., Add more greens, make it a dinner setting..."
                  className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 transition-all"
                />
                <button
                  onClick={handleEdit}
                  disabled={isEditing || !editPrompt.trim()}
                  className="p-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-all"
                >
                  {isEditing ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Preview */}
        <div className="relative group">
          <div className={`w-full aspect-square bg-slate-100 rounded-3xl overflow-hidden border border-slate-200 flex items-center justify-center ${aspectRatio === '16:9' ? 'aspect-video' : aspectRatio === '9:16' ? 'aspect-[9/16]' : ''}`}>
            {generatedImage ? (
              <img src={generatedImage} className="w-full h-full object-cover" alt="Generated meal" />
            ) : (
              <div className="text-center p-8">
                <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-400 text-sm">Your AI-generated meal inspiration will appear here.</p>
              </div>
            )}
            {isGenerating && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="w-10 h-10 text-amber-500 animate-spin mx-auto mb-2" />
                  <p className="text-xs font-bold text-amber-600 uppercase tracking-widest">Generating...</p>
                </div>
              </div>
            )}
          </div>
          
          {generatedImage && (
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-2 bg-white/90 backdrop-blur shadow-sm rounded-lg text-slate-700 hover:text-amber-600 transition-colors">
                <Download className="w-4 h-4" />
              </button>
              <button className="p-2 bg-white/90 backdrop-blur shadow-sm rounded-lg text-slate-700 hover:text-amber-600 transition-colors">
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
