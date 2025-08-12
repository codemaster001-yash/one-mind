
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';

// Set the worker script path for pdf.js. This is crucial for it to work in a web environment.
// The path points to the CDN link specified in index.html.
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.5.136/build/pdf.worker.min.mjs`;

// Tesseract.js is loaded from a <script> tag in index.html, making it a global variable.
// We declare it here to inform TypeScript about its existence.
declare const Tesseract: any;

const CHUNK_SIZE = 1000; // characters
const CHUNK_OVERLAP = 200; // characters

/**
 * @class FileProcessor
 * @description Handles reading files and splitting them into manageable chunks.
 */
class FileProcessor {
  /**
   * Extracts raw text from a file.
   * Supports .txt, .pdf, and image files.
   * @param {File} file - The file to process.
   * @param {(progress: string) => void} onProgress - Callback to report progress.
   * @returns {Promise<string>} A promise that resolves to the full text content of the file.
   */
  public async extractTextFromFile(file: File, onProgress: (progress: string) => void): Promise<string> {
    if (file.type === 'text/plain') {
      onProgress('Reading text file...');
      return this.readTxt(file);
    } else if (file.type === 'application/pdf') {
      return this.readPdf(file, onProgress);
    } else if (file.type.startsWith('image/')) {
      return this.readImage(file, onProgress);
    } else {
      throw new Error(`Unsupported file type: ${file.type}. Please upload a .txt, .pdf, or image file.`);
    }
  }

  private async readTxt(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        resolve(text || '');
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsText(file);
    });
  }

  private async readPdf(file: File, onProgress: (progress: string) => void): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      onProgress(`Processing PDF page ${i} of ${pdf.numPages}...`);
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n\n';
    }
    
    return fullText;
  }

  private async readImage(file: File, onProgress: (progress: string) => void): Promise<string> {
     onProgress('Setting up OCR engine...');
     const worker = await Tesseract.createWorker({
         logger: (m: any) => {
             if (m.status === 'recognizing text') {
                 const progress = (m.progress * 100).toFixed(0);
                 onProgress(`Recognizing text (${progress}%)...`);
             }
         },
     });
     onProgress('Performing OCR on image...');
     const { data: { text } } = await worker.recognize(file);
     await worker.terminate();
     onProgress('OCR complete.');
     return text;
  }
  
  /**
   * Splits a large string of text into smaller, overlapping chunks.
   * @param {string} text - The text to chunk.
   * @returns {string[]} An array of text chunks.
   */
  public chunkText(text: string): string[] {
    const chunks: string[] = [];
    if (!text) return [];
    if (text.length <= CHUNK_SIZE) {
      return [text];
    }

    let i = 0;
    while (i < text.length) {
      const end = Math.min(i + CHUNK_SIZE, text.length);
      chunks.push(text.substring(i, end));
      i += CHUNK_SIZE - CHUNK_OVERLAP;
      if (i + CHUNK_OVERLAP >= text.length) {
        i = text.length; // exit condition
      }
    }
    return chunks.filter(chunk => chunk.trim() !== ''); // Ensure no empty chunks
  }
}

export const fileProcessor = new FileProcessor();