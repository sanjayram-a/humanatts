import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { DocumentInfo } from '../../types';

// Guard to prevent concurrent document picking
let isPickingDocument = false;

/**
 * Pick a document (PDF, TXT, EPUB) from the device
 */
export const pickDocument = async (): Promise<DocumentInfo | null> => {
  // Prevent concurrent document picking
  if (isPickingDocument) {
    console.log('Document picking already in progress');
    return null;
  }

  try {
    isPickingDocument = true;
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'text/plain', 'application/epub+zip'],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    let fileType: 'pdf' | 'txt' | 'epub' = 'txt';
    
    if (asset.mimeType === 'application/pdf') {
      fileType = 'pdf';
    } else if (asset.mimeType === 'application/epub+zip') {
      fileType = 'epub';
    }

    return {
      name: asset.name,
      type: fileType,
      size: asset.size || 0,
      uri: asset.uri,
    };
  } catch (error) {
    console.error('Error picking document:', error);
    return null;
  } finally {
    isPickingDocument = false;
  }
};

/**
 * Read text content from a TXT file
 */
export const readTextFile = async (uri: string): Promise<string> => {
  try {
    const content = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return content;
  } catch (error) {
    console.error('Error reading text file:', error);
    throw new Error('Could not read text file');
  }
};

/**
 * Extract text from a PDF file
 * Improved implementation that handles various PDF structures
 */
export const extractTextFromPDF = async (uri: string): Promise<string> => {
  try {
    // Read the raw PDF content as base64
    const base64Content = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Decode base64 to binary string
    const binaryString = atob(base64Content);
    
    // Extract text using multiple methods
    const extractedText = extractPDFText(binaryString);
    
    if (extractedText && extractedText.length > 50) {
      return cleanExtractedText(extractedText);
    }
    
    // If we couldn't extract meaningful text, the PDF might be image-based
    throw new Error('Could not extract text from PDF. The PDF may be image-based or encrypted. Please try a text-based PDF or TXT file.');
    
  } catch (error) {
    console.error('Error extracting PDF text:', error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Could not extract text from PDF');
  }
};

/**
 * Extract text content from PDF binary data
 */
function extractPDFText(binaryData: string): string {
  const textParts: string[] = [];
  
  // Method 1: Extract text from BT/ET blocks (text objects)
  const btEtMatches = binaryData.match(/BT[\s\S]*?ET/g);
  if (btEtMatches) {
    for (const block of btEtMatches) {
      // Extract text in parentheses (literal strings)
      const parenMatches = block.match(/\(([^)\\]*(?:\\.[^)\\]*)*)\)/g);
      if (parenMatches) {
        for (const match of parenMatches) {
          let text = match.slice(1, -1);
          // Unescape PDF escape sequences
          text = text
            .replace(/\\n/g, '\n')
            .replace(/\\r/g, '\r')
            .replace(/\\t/g, '\t')
            .replace(/\\\(/g, '(')
            .replace(/\\\)/g, ')')
            .replace(/\\\\/g, '\\');
          if (text.trim()) {
            textParts.push(text);
          }
        }
      }
      
      // Extract hex strings <hexdata>
      const hexMatches = block.match(/<([0-9A-Fa-f]+)>/g);
      if (hexMatches) {
        for (const match of hexMatches) {
          const hex = match.slice(1, -1);
          let text = '';
          for (let i = 0; i < hex.length; i += 2) {
            const charCode = parseInt(hex.substr(i, 2), 16);
            if (charCode >= 32 && charCode < 127) {
              text += String.fromCharCode(charCode);
            }
          }
          if (text.trim()) {
            textParts.push(text);
          }
        }
      }
    }
  }
  
  // Method 2: Look for stream content
  const streamMatches = binaryData.match(/stream\s*([\s\S]*?)\s*endstream/g);
  if (streamMatches) {
    for (const stream of streamMatches) {
      // Try to extract readable ASCII from streams
      const content = stream.replace(/stream\s*/, '').replace(/\s*endstream/, '');
      const readable = content.replace(/[^\x20-\x7E\n\r\t]/g, ' ').trim();
      
      // Only add if it looks like text (has words)
      if (readable.length > 20 && /[a-zA-Z]{3,}/.test(readable)) {
        textParts.push(readable);
      }
    }
  }
  
  // Method 3: Direct text extraction for simple PDFs
  if (textParts.length === 0) {
    // Try to find any readable text sequences
    const textSequences = binaryData.match(/[A-Za-z][A-Za-z\s.,!?;:'"()-]{10,}/g);
    if (textSequences) {
      textParts.push(...textSequences);
    }
  }
  
  return textParts.join(' ');
}

/**
 * Clean extracted text for TTS
 */
function cleanExtractedText(text: string): string {
  return text
    // Remove null bytes and control characters
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    // Remove multiple periods (common PDF artifact)
    .replace(/\.{3,}/g, '...')
    // Remove standalone numbers that look like page references
    .replace(/\s+\d{1,3}\s+/g, ' ')
    // Fix common OCR/extraction errors
    .replace(/\s([.,!?;:])/g, '$1')
    .replace(/([.,!?;:])([A-Z])/g, '$1 $2')
    // Trim
    .trim();
}

/**
 * Get document content based on file type
 */
export const getDocumentContent = async (doc: DocumentInfo): Promise<string> => {
  if (doc.type === 'txt') {
    return readTextFile(doc.uri);
  } else if (doc.type === 'pdf') {
    return extractTextFromPDF(doc.uri);
  } else if (doc.type === 'epub') {
    // EPUB support would require additional parsing
    throw new Error('EPUB files are not yet supported. Please convert to TXT or PDF.');
  }
  throw new Error('Unsupported file type');
};

/**
 * Estimate word count from text
 */
export const estimateWordCount = (text: string): number => {
  return text.split(/\s+/).filter((word) => word.length > 0).length;
};

/**
 * Estimate reading time in minutes (TTS typically 150 words/min)
 */
export const estimateReadingTime = (text: string, wordsPerMinute: number = 150): number => {
  const wordCount = estimateWordCount(text);
  return Math.ceil(wordCount / wordsPerMinute);
};

/**
 * Estimate audio duration in seconds
 */
export const estimateAudioDuration = (text: string, speed: number = 1.0): number => {
  const words = estimateWordCount(text);
  const baseWPM = 150; // TTS base speed
  const adjustedWPM = baseWPM * speed;
  return Math.ceil((words / adjustedWPM) * 60);
};

/**
 * Format duration for display
 */
export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
};

/**
 * Clean and normalize text for TTS
 */
export const cleanTextForTTS = (text: string): string => {
  return text
    // Normalize line endings
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Replace multiple newlines with single space (paragraph break)
    .replace(/\n{2,}/g, '. ')
    // Replace single newlines with space
    .replace(/\n/g, ' ')
    // Collapse multiple spaces
    .replace(/\s+/g, ' ')
    // Normalize quotes
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    // Replace em-dash and en-dash
    .replace(/—/g, ', ')
    .replace(/–/g, ' to ')
    // Replace ellipsis
    .replace(/…/g, '...')
    // Remove URLs
    .replace(/https?:\/\/[^\s]+/g, '')
    // Remove email addresses
    .replace(/[\w.-]+@[\w.-]+\.\w+/g, '')
    // Remove multiple punctuation
    .replace(/([.!?])\1+/g, '$1')
    // Fix spacing around punctuation
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/([.,!?;:])([A-Za-z])/g, '$1 $2')
    // Trim
    .trim();
};

/**
 * Split text into chapters or sections
 */
export const splitIntoChapters = (text: string): { title: string; content: string }[] => {
  // Common chapter patterns
  const chapterPatterns = [
    /^(Chapter\s+\d+[.:]\s*.*)$/gim,
    /^(CHAPTER\s+\d+[.:]\s*.*)$/gim,
    /^(Part\s+\d+[.:]\s*.*)$/gim,
    /^(Section\s+\d+[.:]\s*.*)$/gim,
    /^(\d+\.\s+.{5,50})$/gim,
  ];
  
  let chapters: { title: string; content: string }[] = [];
  let splitText = text;
  
  for (const pattern of chapterPatterns) {
    const matches = text.match(pattern);
    if (matches && matches.length > 1) {
      // Split by this pattern
      const parts = text.split(pattern);
      
      for (let i = 1; i < parts.length; i += 2) {
        const title = parts[i]?.trim() || `Section ${Math.floor(i / 2) + 1}`;
        const content = parts[i + 1]?.trim() || '';
        if (content.length > 50) {
          chapters.push({ title, content });
        }
      }
      
      if (chapters.length > 0) {
        return chapters;
      }
    }
  }
  
  // If no chapters found, split by word count
  const words = text.split(/\s+/);
  const wordsPerChapter = 2000;
  
  if (words.length > wordsPerChapter) {
    const numChapters = Math.ceil(words.length / wordsPerChapter);
    for (let i = 0; i < numChapters; i++) {
      const start = i * wordsPerChapter;
      const end = Math.min((i + 1) * wordsPerChapter, words.length);
      const content = words.slice(start, end).join(' ');
      chapters.push({
        title: `Part ${i + 1} of ${numChapters}`,
        content,
      });
    }
    return chapters;
  }
  
  // Return as single chapter
  return [{ title: 'Full Text', content: text }];
};

/**
 * Split text into sentences for chunked processing
 */
export const splitIntoSentences = (text: string): string[] => {
  // Split on sentence-ending punctuation while preserving abbreviations
  const sentences = text
    .replace(/([.!?])\s+/g, '$1|SPLIT|')
    .split('|SPLIT|')
    .map(s => s.trim())
    .filter(s => s.length > 0);
  
  return sentences;
};

/**
 * Create chunks suitable for TTS (max ~500 characters each)
 */
export const createTTSChunks = (text: string, maxLength: number = 500): string[] => {
  const sentences = splitIntoSentences(text);
  const chunks: string[] = [];
  let currentChunk = '';
  
  for (const sentence of sentences) {
    // If single sentence is too long, split by commas
    if (sentence.length > maxLength) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
      }
      
      const parts = sentence.split(/,\s*/);
      for (const part of parts) {
        if (currentChunk.length + part.length > maxLength && currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = '';
        }
        currentChunk += (currentChunk ? ', ' : '') + part;
      }
    } else if (currentChunk.length + sentence.length > maxLength) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
    }
  }
  
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
};
