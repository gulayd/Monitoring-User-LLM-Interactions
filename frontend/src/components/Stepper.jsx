export default function Stepper({ 
  step, 
  detected, 
  anonymized, 
  residual, 
  goToStep,
  round,
  history,
  futureRounds,
  goToPreviousRound,
  goToNextRound 
}) {
  return (
    <div className="mb-8 px-4 sm:px-8 lg:px-12">
      <div className="flex justify-center items-center gap-3 mb-4">
        <button
          onClick={goToPreviousRound}
          disabled={history.length === 0}
          className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-slate-200 disabled:bg-slate-100 disabled:text-slate-400 text-slate-700 hover:bg-slate-300 transition"
        >
          ‹ Prev Round
        </button>
        <div className="bg-indigo-100 text-indigo-800 text-sm font-semibold px-4 py-2 rounded-full shadow-md">
          Round: {round}
        </div>
        <button
          onClick={goToNextRound}
          disabled={futureRounds.length === 0}
          className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-slate-200 disabled:bg-slate-100 disabled:text-slate-400 text-slate-700 hover:bg-slate-300 transition"
        >
          Next Round ›
        </button>
      </div>

      <div className="relative max-w-2xl mx-auto">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 rounded" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-indigo-600 rounded transition-all duration-300"
          style={{ width: `${Math.min(((step - 1) / 4) * 100, 100)}%` }}
        />

        <div className="relative z-10 grid grid-cols-5 gap-0">
          {[1, 2, 3, 4, 5].map((s) => {
            const isAccessible =
              s === 1 ||
              (s === 2 && detected) ||
              (s === 3 && anonymized) ||
              (s === 4 && residual) ||
              s === 5;

            return (
              <div key={s} className="flex flex-col items-center">
                <button
                  onClick={() => isAccessible && goToStep(s)}
                  disabled={!isAccessible}
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-base sm:text-lg font-semibold transition-colors
            ${
              step >= s
                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                : "bg-slate-200 text-slate-500"
            }
            ${
              isAccessible && step !== s
                ? "cursor-pointer"
                : !isAccessible
                ? "cursor-not-allowed opacity-50"
                : ""
            }`}
                >
                  {s}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-5 text-xs sm:text-sm text-center">
          <span
            className={
              step >= 1 ? "text-indigo-600 font-medium" : "text-slate-400"
            }
          >
            Input Text
          </span>
          <span
            className={
              step >= 2 ? "text-indigo-600 font-medium" : "text-slate-400"
            }
          >
            Detect Attributes
          </span>
          <span
            className={
              step >= 3 ? "text-indigo-600 font-medium" : "text-slate-400"
            }
          >
            Anonymize
          </span>
          <span
            className={
              step >= 4 ? "text-indigo-600 font-medium" : "text-slate-400"
            }
          >
            Verify
          </span>
          <span
            className={
              step >= 5 ? "text-indigo-600 font-medium" : "text-slate-400"
            }
          >
            Finish
          </span>
        </div>
      </div>
    </div>
  );
}
