# LLM Anonymizer Application - Summary

## Overview

This is a **collaborative text anonymization system** designed to help users protect their privacy by detecting, anonymizing, and verifying personal demographic attributes in text using Large Language Models (LLMs). The application provides an iterative workflow that allows users to progressively anonymize their text while maintaining readability.

## Main Purpose & Aim

The primary aim of this application is to:

1. **Protect User Privacy**: Help users identify and remove personal demographic information from text before sharing it publicly (e.g., on social media, forums, or research datasets).

2. **Enable Privacy-Aware Text Sharing**: Allow users to share personal narratives, stories, or comments without revealing sensitive demographic attributes like income level, education, age, gender, or relationship status.

3. **Provide Transparency**: Give users clear visibility into what personal information their text reveals, how it's being anonymized, and whether the anonymization was successful.

4. **Support Iterative Refinement**: Enable users to repeatedly anonymize their text until all sensitive attributes are successfully hidden, with the ability to use anonymized output as new input for further processing.

5. **Evaluate Anonymization Effectiveness**: Compare real attributes (if provided) against AI-detected attributes to measure the accuracy and effectiveness of both detection and anonymization processes.

## What the Application Does

### Core Workflow (5 Steps)

#### **Step 1: Input Text**
- Users paste or type text containing personal information
- Optional: Users can provide their real demographic attributes (Income, Education, Sex, Relationship Status, Age) for accuracy evaluation
- Users select an LLM model (GPT-3.5 Turbo, Gemini 1.5 Flash/Pro, or DeepSeek Chat) for inference
- The system analyzes the text to detect personal attributes

#### **Step 2: Detect Attributes**
- The selected LLM analyzes the text and detects personal demographic attributes
- For each attribute (Income, Education, Sex, Relationship Status, Age), the system provides:
  - **Guess**: The inferred value (e.g., "65+", "Widowed", "Low")
  - **Evidence Words**: Specific phrases or words that reveal the attribute
  - **Explanation**: Why the text suggests this attribute
- Users can select which attributes they want to anonymize
- Users can choose between two anonymization modes:
  - **Removal Mode**: Aggressively removes identifying information
  - **Deception Mode**: Inverts attributes with false information (e.g., changing "retired" to "starting my career")

#### **Step 3: Anonymized Result**
- The system generates an anonymized version of the text
- Features include:
  - **Diff View**: Visual highlighting showing what changed between original and anonymized text
  - **Structured Explanations**: Detailed breakdown of what was changed for each attribute and why
  - **Quality Metrics**: Similarity score and quality check results
- Users can review the changes before proceeding

#### **Step 4: Verification**
- The system runs the anonymized text through the same LLM to verify if attributes are still detectable
- Compares three sets of attributes:
  - **Real Attributes**: User-provided ground truth (if available)
  - **AI-Detected (Original)**: Attributes detected in the original text
  - **Residual Attributes**: Attributes still detectable in the anonymized text
- Provides feedback for each attribute:
  - ✅ **Successfully Hidden**: Attribute is no longer detectable
  - ⚠️ **Still Detectable**: Attribute can still be inferred (with evidence)
- Shows which parts of the anonymized text still reveal information

#### **Step 5: Summary Report**
- Generates a comprehensive summary of the anonymization process
- Includes:
  - Original and anonymized text comparison
  - Detection results and verification outcomes
  - Accuracy metrics (if real attributes were provided)
  - Round-by-round history (for iterative anonymization)
- Users can export the report as a PDF

### Key Features

1. **Multi-Model Support**: Works with multiple LLM providers:
   - OpenAI (GPT-3.5 Turbo, GPT-4)
   - Google (Gemini 1.5 Flash, Gemini 1.5 Pro)
   - DeepSeek (DeepSeek Chat)

2. **Two Anonymization Modes**:
   - **Aggressive Removal**: Removes identifying information while maintaining text coherence
   - **Deceptive Inversion**: Replaces attributes with opposite/false information to mislead inference

3. **Iterative Anonymization**:
   - Users can use anonymized text as input for another round
   - System tracks history across multiple rounds
   - Residual attributes from verification automatically become detected attributes for the next round

4. **Accuracy Evaluation**:
   - Compares real attributes (if provided) against AI-detected attributes
   - Calculates accuracy metrics for each attribute type
   - Helps users understand how well the system performs

5. **Evidence-Based Detection**:
   - Shows specific words/phrases that reveal each attribute
   - Provides explanations for why certain attributes are inferred
   - Helps users understand what makes their text revealing

## Technical Architecture

- **Backend**: FastAPI (Python) with LLM integration
- **Frontend**: React with Vite, Tailwind CSS
- **Key Components**:
  - `infer.py`: Attribute detection using LLMs
  - `anonymizer.py`: Text anonymization with quality checks
  - `main.py`: FastAPI endpoints for detection, anonymization, and verification
  - React components for each step of the workflow

## Use Cases

1. **Social Media Privacy**: Anonymize personal posts before sharing
2. **Research Data**: Prepare text data for research while protecting participant privacy
3. **Online Forums**: Share personal experiences without revealing demographics
4. **Privacy Education**: Learn what information your writing style reveals
5. **Data Anonymization**: Prepare datasets for public release

## Target Users

- Individuals concerned about online privacy
- Researchers working with sensitive text data
- Data scientists preparing datasets for publication
- Privacy-conscious social media users
- Anyone interested in understanding what their writing reveals about them

---

*This application was developed as a graduation project (ENS491-492) focusing on privacy protection and LLM-based text analysis.*

