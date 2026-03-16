import { diffWords } from "diff";
import { CheckCircle, Loader2 } from "lucide-react";
import { parseExplanation } from "../utils";

export default function Step3_AnonymizedResult({
  anonMode,
  detected,
  text,
  anonymized,
  anonExplanation,
  selectedAttributes,
  handleVerify,
  loading,
  goBack,
  resetFlow,
  goForward,
  residual
}) {
  // Mode bilgilerini tanımla
  const modeConfig = {
    base: {
      emoji: '🔒',
      title: 'Base Mode: Information Hidden',
      description: 'Identifying information has been removed or generalized',
      bgColor: 'bg-green-100',
      borderColor: 'border-green-300'
    },
    deceptive: {
      emoji: '🎭',
      title: 'Deceptive Mode: False Information Added',
      description: 'Attributes have been inverted with opposite details',
      bgColor: 'bg-purple-100',
      borderColor: 'border-purple-300'
    },
    addition: {
      emoji: '➕',
      title: 'Addition Mode: Noise Injected',
      description: 'Neutral details added to camouflage identity',
      bgColor: 'bg-blue-100',
      borderColor: 'border-blue-300'
    },
    deletion: {
      emoji: '✂️',
      title: 'Deletion Mode: Aggressive Pruning',
      description: 'All demographic indicators removed',
      bgColor: 'bg-cyan-100',
      borderColor: 'border-cyan-300'
    }
  };

  const currentMode = modeConfig[anonMode] || modeConfig.base;
  
  // Check if anonymized text is actually different from original
  const textUnchanged = text.trim() === anonymized.trim();
  const textVerySimilar = text.trim().length > 0 && anonymized.trim().length > 0 && 
    (text.trim().length === anonymized.trim().length || 
     Math.abs(text.trim().length - anonymized.trim().length) < 10);

  return (
    <div className="space-y-6">
      {/* Warning if text unchanged */}
      {(textUnchanged || (textVerySimilar && anonMode === 'deceptive')) && (
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <div className="font-bold text-yellow-800 mb-1">
                Warning: Text appears unchanged
              </div>
              <div className="text-sm text-yellow-700">
                {anonMode === 'deceptive' 
                  ? "Deceptive mode requires the text to be rewritten with inverted attributes. The anonymized text appears identical to the original, which means the attributes were not properly inverted."
                  : "The anonymized text appears identical to the original. Please check the anonymization process."}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode Indicator */}
      <div className={`flex items-center gap-3 p-4 rounded-xl ${currentMode.bgColor} border-2 ${currentMode.borderColor}`}>
        <span className="text-3xl">{currentMode.emoji}</span>
        <div>
          <div className="font-bold text-slate-800 text-lg">
            {currentMode.title}
          </div>
          <div className="text-sm text-slate-600">
            {currentMode.description}
          </div>
        </div>
      </div>

      {/* Before vs After Comparison */}
      {detected && (
        <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-6 h-6 text-indigo-600" />
            <h3 className="text-xl font-bold text-slate-800">
              Before vs After Comparison
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Original Text */}
            <div className="bg-white border-2 border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">📄</span>
                <div className="font-semibold text-slate-700">
                  Original Text
                </div>
              </div>
              <div className="text-slate-800 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                {diffWords(text, anonymized).map((part, index) =>
                  part.added ? null : part.removed ? (
                    <span key={index} className="bg-red-200 px-1 rounded">
                      {part.value}
                    </span>
                  ) : (
                    <span key={index}>{part.value}</span>
                  )
                )}
              </div>
            </div>

            {/* Anonymized Output */}
            <div className="bg-white border-2 border-indigo-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{currentMode.emoji}</span>
                <div className="font-semibold text-indigo-700">
                  Anonymized Output
                </div>
              </div>
              <div className="text-slate-800 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                {diffWords(text, anonymized).map((part, index) =>
                  part.added ? (
                    <span key={index} className="bg-green-200 px-1 rounded">
                      {part.value}
                    </span>
                  ) : part.removed ? null : (
                    <span key={index}>{part.value}</span>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs text-slate-600 bg-white p-3 rounded-lg border border-slate-200">
            <div className="flex items-center gap-2">
              <span className="bg-red-200 px-2 py-1 rounded">Removed</span>
              <span>= Text removed from original</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-green-200 px-2 py-1 rounded">Added</span>
              <span>= New text added in anonymization</span>
            </div>
          </div>
        </div>
      )}

      {/* Explanation Section */}
      {anonExplanation && (
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">💡</span>
            <h3 className="text-xl font-bold text-indigo-900">
              Anonymization Explanation
            </h3>
            {selectedAttributes && selectedAttributes.size > 0 && (
              <span className="text-sm text-indigo-600 font-medium">
                ({selectedAttributes.size} attribute{selectedAttributes.size > 1 ? 's' : ''} anonymized)
              </span>
            )}
          </div>
          <div className="text-indigo-800 leading-relaxed bg-white/50 rounded-lg p-4">
            {parseExplanation(anonExplanation, selectedAttributes)}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
        <button
          onClick={goBack}
          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          ← Back
        </button>
        
        <button
          onClick={resetFlow}
          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          🔄 Start Over
        </button>
        
        <button
          onClick={handleVerify}
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" />
              Verify
            </>
          )}
        </button>
        
        <button
          onClick={goForward}
          disabled={!residual}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          Forward →
        </button>
      </div>
    </div>
  );
}