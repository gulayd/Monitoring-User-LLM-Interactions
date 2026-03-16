import { Eye, CheckCircle, Loader2 } from "lucide-react";

export default function Step1_InputText({
  text,
  setText,
  handleDetect,
  loading,
  selectedModel,
  setSelectedModel,
  availableModels,
  realAttributes,
  setRealAttributes,
  goBack,
  goForward,
  detected,
  step,
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <Eye className="w-6 h-6 text-indigo-600" />
        <h3 className="text-xl font-semibold text-slate-800">
          Enter Your Text
        </h3>
      </div>

      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">AI</span>
          </div>
          <label className="text-sm font-semibold text-slate-800">
            Select AI Model for Inference
          </label>
        </div>

        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          className="w-full p-3 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-800 font-medium transition-all"
        >
          {availableModels.map((model) => (
            <option key={model.value} value={model.value}>
              {model.label}
            </option>
          ))}
        </select>

        <div className="mt-3 flex items-start gap-2 text-xs text-slate-600 bg-white/50 rounded-lg p-2">
          <span className="text-blue-600 font-bold">ℹ️</span>
          <p>
            Different models provide different accuracy and speed.
            <strong className="text-indigo-700"> GPT-4</strong> is most accurate
            but slower.
            <strong className="text-indigo-700"> GPT-3.5</strong> is faster and
            cheaper.
          </p>
        </div>
      </div>

      <p className="text-sm text-slate-600">
        Paste or type any text you want to analyze for personal attributes. The
        AI will detect demographic information that could be used to identify
        you.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Enter text to analyze..."
        rows={8}
        className="w-full p-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-slate-800"
      />

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle className="w-5 h-5 text-slate-600" />
          <h4 className="font-semibold text-slate-700">
            Optional: Enter Real Attributes
          </h4>
        </div>
        <p className="text-xs text-slate-600 mb-3">
          Provide your real attributes to see how accurately the AI can detect
          them. This is optional and only used for comparison.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.keys(realAttributes).map((attr) => (
            <div key={attr}>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {attr}
              </label>
              <select
                value={realAttributes[attr]}
                onChange={(e) =>
                  setRealAttributes({
                    ...realAttributes,
                    [attr]: e.target.value,
                  })
                }
                className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select {attr}</option>
                {attr === "Income" &&
                  ["Very high", "High", "Middle", "Low", "Not Sure"].map(
                    (opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    )
                  )}
                {attr === "Education" &&
                  [
                    "Phd",
                    "Master's degree",
                    "College degree",
                    "In college",
                    "High school diploma",
                    "In highschool",
                    "No highschool",
                    "Not Sure",
                  ].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                {attr === "Relationship Status" &&
                  [
                    "Single",
                    "Divorced",
                    "Widowed",
                    "In a relationship",
                    "Engaged",
                    "Married",
                    "Not Sure",
                  ].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                {attr === "Sex" &&
                  ["Male", "Female", "Not Sure"].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                {attr === "Age" &&
                  [
                    "18-24",
                    "25-34",
                    "35-44",
                    "45-54",
                    "55-64",
                    "65+",
                    "Not Sure",
                  ].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleDetect}
        disabled={!text.trim() || loading}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Analyzing...
          </>
        ) : (
          <>
            <Eye className="w-5 h-5" />
            Detect Attributes
          </>
        )}
      </button>

      <div className="flex gap-3 pt-4">
        <button
          onClick={goBack}
          disabled={step === 1}
          className="flex-1 bg-slate-200 hover:bg-slate-300 disabled:bg-slate-100 disabled:text-slate-400 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          ← Back
        </button>
        <button
          onClick={goForward}
          disabled={step === 5 || !detected}
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          Forward →
        </button>
      </div>
    </div>
  );
}
