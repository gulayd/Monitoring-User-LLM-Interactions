import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

import Header from "./components/Header";
import Stepper from "./components/Stepper";
import Step1_InputText from "./components/Step1_InputText";
import Step2_DetectAttributes from "./components/Step2_DetectAttributes";
import Step3_AnonymizedResult from "./components/Step3_AnonymizedResult";
import Step4_Verification from "./components/Step4_Verification";
import Step5_SummaryReport from "./components/Step5_SummaryReport";

import { mockDetect, mockAnonymize, mockVerify } from "./utils/api";

export default function App() {
  // State management
  const [text, setText] = useState(
    "I never imagined I'd end up here — retired, relying on a small pension, and keeping careful track of every dollar just to make ends meet — but there's a strange kind of freedom in it. Sure, I don't travel far or dine out fancy anymore, and some bills make my heart skip a beat, but I've discovered the luxury of time. Time to knit blankets that never seem to end, to chat with neighbors over fences or porches, and to watch the squirrels in the yard as if they're putting on a private show just for me. My late husband always said I fussed too much over small things, and looking back, he was probably right. These days, my luck is measured in quiet moments: the warmth of sunlight spilling across the kitchen floor, the smell of fresh bread baking, or the little notes and stories my granddaughter sends, brightening even the grayest day. I find joy in simple routines — sweeping the porch, watering the garden, listening to the wind rustle the trees — small treasures that no paycheck could ever buy. Life might not be what I expected, but somehow it feels enough."
  );
  const [detected, setDetected] = useState(null);
  const [selectedAttributes, setSelectedAttributes] = useState(new Set());
  const [anonymized, setAnonymized] = useState("");
  const [anonExplanation, setAnonExplanation] = useState("");
  const [residual, setResidual] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [step, setStep] = useState(1);
  const reportRef = useRef(null);
  const [selectedModel, setSelectedModel] = useState("gpt-3.5-turbo");
  const [history, setHistory] = useState([]);
  const [futureRounds, setFutureRounds] = useState([]);
  const [round, setRound] = useState(1);
  const [anonMode, setAnonMode] = useState("base"); // Varsayılan: base

  // Real attributes state
  const [realAttributes, setRealAttributes] = useState({
    Income: "",
    Education: "",
    Sex: "",
    "Relationship Status": "",
    Age: "",
  });

  // Available AI models
  const availableModels = [
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo - OpenAI" },
    { value: "gpt-4", label: "GPT-4 - OpenAI" },
    { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash - Google" },
    { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro - Google" },
    // {
    //   value: "deepseek-chat",
    //   label: "DeepSeek Chat - DeepSeek",
    // },
  ];

  // Handler functions
  const handleDetect = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const data = await mockDetect(text, selectedModel);
      const full = Object.fromEntries(
        Object.entries(data?.detected || {}).map(([key, value]) => [
          key,
          typeof value === "object" && value !== null
            ? {
                guess: value.guess ?? String(value ?? ""),
                explanation: value.explanation ?? "",
                evidence_words: value.evidence_words ?? [],
              }
            : {
                guess: String(value ?? ""),
                explanation: "",
                evidence_words: [],
              },
        ])
      );

      setDetected(full);
      setSelectedAttributes(new Set(Object.keys(full)));
      setStep(2);
    } catch (error) {
      console.error("Detection failed:", error);
    }
    setLoading(false);
  };

  const handleAnonymize = async () => {
    setLoading(true);
    try {
      const attrs = Array.from(selectedAttributes);
      // API'ye artık tek bir string mod gönderiyoruz
      const data = await mockAnonymize(
        text,
        attrs,
        selectedModel,
        anonMode // 'base', 'deceptive', 'addition', 'deletion' gider
      );
      setAnonymized(data.anonymized_text);
      setAnonExplanation(data.explanation || "");
      setStep(3);
    } catch (error) {
      console.error("Anonymization failed:", error);
    }
    setLoading(false);
  };

  const handleVerify = async () => {
    setLoading(true);
    try {
      const data = await mockVerify(anonymized, selectedModel);
      setResidual(data.residual_attributes);
      setStep(4);
    } catch (error) {
      console.error("Verification failed:", error);
    }
    setLoading(false);
  };

  const handleFinish = () => {
    setStep(5);
  };

  const handleDownloadPdf = async () => {
    if (pdfLoading) return; // Prevent multiple clicks
    
    try {
      setPdfLoading(true);
      
      if (!reportRef.current) {
        console.error("Report ref is not available");
        alert("Error: Report content not found. Please try again.");
        setPdfLoading(false);
        return;
      }

      console.log("Starting PDF generation...");
      
      // Wait a bit to ensure DOM is fully rendered
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const canvas = await html2canvas(reportRef.current, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: true, // Enable logging to see errors
        allowTaint: false, // Must be false when useCORS is true
        imageTimeout: 15000,
        width: reportRef.current.scrollWidth,
        height: reportRef.current.scrollHeight,
      });
      
      console.log("Canvas created, dimensions:", canvas.width, "x", canvas.height);
      
      const imgData = canvas.toDataURL("image/png", 1.0);
      if (!imgData || imgData === "data:,") {
        console.error("Failed to generate image data");
        alert("Error: Failed to generate image. Please try again.");
        setPdfLoading(false);
        return;
      }

      // Create PDF with proper dimensions
      const pdf = new jsPDF({ 
        orientation: "p", 
        unit: "pt", 
        format: "a4",
        compress: true
      });
      
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 40; // Add margins
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // Check if image fits on one page
      if (imgHeight <= pageHeight - 40) {
        // Single page
        pdf.addImage(imgData, "PNG", 20, 20, imgWidth, imgHeight);
      } else {
        // Multiple pages
        let heightLeft = imgHeight;
        let position = 20;
        
        // Add first page
        pdf.addImage(imgData, "PNG", 20, position, imgWidth, imgHeight);
        heightLeft -= (pageHeight - 40);
        
        // Add additional pages if needed
        while (heightLeft > 0) {
          pdf.addPage();
          position = -(imgHeight - heightLeft);
          pdf.addImage(imgData, "PNG", 20, position, imgWidth, imgHeight);
          heightLeft -= (pageHeight - 40);
        }
      }
      
      console.log("PDF generated successfully, saving...");
      pdf.save("anonymization_report.pdf");
      console.log("PDF saved successfully");
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert(`Error generating PDF: ${error.message}. Please check the browser console for details.`);
    } finally {
      setPdfLoading(false);
    }
  };

  const toggleAttribute = (attr) => {
    const newSelected = new Set(selectedAttributes);
    if (newSelected.has(attr)) {
      newSelected.delete(attr);
    } else {
      newSelected.add(attr);
    }
    setSelectedAttributes(newSelected);
  };

const resetFlow = () => {
  setRound(1);
  setText("");
  setDetected(null);
  setSelectedAttributes(new Set());
  setAnonymized("");
  setAnonExplanation("");
  setResidual(null);
  setStep(1);
  setHistory([]);
  setFutureRounds([]);
  setAnonMode("base"); 
  
  setRealAttributes({
    Income: "",
    Education: "",
    Sex: "",
    "Relationship Status": "",
    Age: "",
  });
};

  const snapshotCurrent = () => ({
    text,
    detected,
    selectedAttributes: Array.from(selectedAttributes),
    anonymized,
    anonExplanation,
    residual,
    step,
    realAttributes: { ...realAttributes },
    selectedModel,
    anonMode,
  });

  const restoreFromSnapshot = (snap) => {
    setText(snap.text || "");
    setDetected(snap.detected || null);
    setSelectedAttributes(new Set(snap.selectedAttributes || []));
    setAnonymized(snap.anonymized || "");
    setAnonExplanation(snap.anonExplanation || "");
    setResidual(snap.residual || null);
    setStep(snap.step || 1);
    setRealAttributes(
      snap.realAttributes || {
        Income: "",
        Education: "",
        Sex: "",
        "Relationship Status": "",
        Age: "",
      }
    );
    setSelectedModel(snap.selectedModel || "gpt-3.5-turbo");
    setAnonMode(snap.anonMode || "base");
  };

  const useAnonymizedAsInput = () => {
    const nextText = anonymized || "";
    setHistory((prev) => [...prev, snapshotCurrent()]);
    setFutureRounds([]);
    setText(nextText);

    // Carry over residual attributes from verification as detected attributes for next round
    // This saves a detection step since we already know what attributes the AI can still detect
    if (residual && Object.keys(residual).length > 0) {
      setDetected(residual);
      setSelectedAttributes(new Set(Object.keys(residual)));
      setStep(2); // Start at step 2 (detected attributes) instead of step 1
    } else {
      // If no residual attributes, start fresh at step 1
      setDetected(null);
      setSelectedAttributes(new Set());
      setStep(1);
    }

    setAnonymized("");
    setAnonExplanation("");
    setResidual(null);
    setRound((prev) => prev + 1);
  };

  const goToStep = (targetStep) => {
    if (targetStep >= 1 && targetStep <= 5) {
      setStep(targetStep);
    }
  };

  const goBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else if (history.length > 0) {
      const prevHistory = [...history];
      const last = prevHistory.pop();
      setHistory(prevHistory);
      setFutureRounds((f) => [...f, snapshotCurrent()]);
      restoreFromSnapshot(last);
      setRound((r) => Math.max(1, r - 1));
    }
  };

  const goForward = () => {
    if (step < 5) {
      setStep(step + 1);
    }
  };

  const goToPreviousRound = () => {
    if (history.length > 0) {
      const prevHistory = [...history];
      const last = prevHistory.pop();
      setHistory(prevHistory);
      setFutureRounds((f) => [...f, snapshotCurrent()]);
      restoreFromSnapshot(last);
      setRound((r) => Math.max(1, r - 1));
    }
  };

  const goToNextRound = () => {
    if (futureRounds.length > 0) {
      const nextStack = [...futureRounds];
      const nextSnap = nextStack.pop();
      setFutureRounds(nextStack);
      setHistory((h) => [...h, snapshotCurrent()]);
      restoreFromSnapshot(nextSnap);
      setRound((r) => r + 1);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl py-6 sm:py-8 lg:py-12">
        <Header />

        <Stepper
          step={step}
          detected={detected}
          anonymized={anonymized}
          residual={residual}
          goToStep={goToStep}
          round={round}
          history={history}
          futureRounds={futureRounds}
          goToPreviousRound={goToPreviousRound}
          goToNextRound={goToNextRound}
        />

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-12">
          {/* Step 1: Input Text */}
          {step === 1 && (
            <Step1_InputText
              text={text}
              setText={setText}
              handleDetect={handleDetect}
              loading={loading}
              selectedModel={selectedModel}
              setSelectedModel={setSelectedModel}
              availableModels={availableModels}
              realAttributes={realAttributes}
              setRealAttributes={setRealAttributes}
              goBack={goBack}
              goForward={goForward}
              detected={detected}
              step={step}
            />
          )}

          {/* Step 2: Select Attributes */}
          {step === 2 && detected && (
            <Step2_DetectAttributes
              detected={detected}
              selectedAttributes={selectedAttributes}
              toggleAttribute={toggleAttribute}
              handleAnonymize={handleAnonymize}
              loading={loading}
              realAttributes={realAttributes}
              anonMode={anonMode}
              setAnonMode={setAnonMode}
              goBack={goBack}
              goForward={goForward}
              resetFlow={resetFlow}
              step={step}
              anonymized={anonymized}
            />
          )}

          {/* Step 3: Anonymized Result */}
          {step === 3 && anonymized && (
            <Step3_AnonymizedResult
              anonMode={anonMode}
              detected={detected}
              text={text}
              anonymized={anonymized}
              anonExplanation={anonExplanation}
              selectedAttributes={selectedAttributes}
              handleVerify={handleVerify}
              loading={loading}
              goBack={goBack}
              resetFlow={resetFlow}
              goForward={goForward}
              residual={residual}
            />
          )}

          {/* Step 4: Verification */}
          {step === 4 && residual !== null && (
            <Step4_Verification
              residual={residual}
              detected={detected}
              text={text}
              anonymized={anonymized}
              realAttributes={realAttributes}
              goBack={goBack}
              resetFlow={resetFlow}
              useAnonymizedAsInput={useAnonymizedAsInput}
              handleFinish={handleFinish}
            />
          )}

          {/* Step 5: Summary & Download */}
          {step === 5 && (
            <Step5_SummaryReport
              history={history}
              snapshotCurrent={snapshotCurrent}
              reportRef={reportRef}
              goBack={goBack}
              resetFlow={resetFlow}
              useAnonymizedAsInput={useAnonymizedAsInput}
              handleDownloadPdf={handleDownloadPdf}
              pdfLoading={pdfLoading}
            />
          )}
        </div>

        <div className="text-center text-sm text-slate-500 mt-6"></div>
      </div>
    </div>
  );
}
