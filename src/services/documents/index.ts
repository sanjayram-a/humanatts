import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { DocumentInfo } from '../../types';

/**
 * Pick a document (PDF or TXT) from the device
 */
export const pickDocument = async (): Promise<DocumentInfo | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'text/plain'],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    const fileType = asset.mimeType === 'application/pdf' ? 'pdf' : 'txt';

    return {
      name: asset.name,
      type: fileType,
      size: asset.size || 0,
      uri: asset.uri,
    };
  } catch (error) {
    console.error('Error picking document:', error);
    return null;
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
 * Note: This is a simplified implementation. For full PDF parsing,
 * you would need a native module or a more sophisticated solution.
 */
export const extractTextFromPDF = async (uri: string): Promise<string> => {
  try {
    // Read the raw PDF content
    const content = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Basic PDF text extraction (simplified)
    // For production, consider using a proper PDF parsing library
    const decodedContent = atob(content);
    
    // Look for text streams in the PDF
    const textMatches: string[] = [];
    const textStreamRegex = /BT\s*([\s\S]*?)\s*ET/g;
    let match;

    while ((match = textStreamRegex.exec(decodedContent)) !== null) {
      const textContent = match[1];
      // Extract text between parentheses (simplified)
      const textInParens = textContent.match(/\((.*?)\)/g);
      if (textInParens) {
        textMatches.push(
          ...textInParens.map((t) => t.slice(1, -1).replace(/\\/g, ''))
        );
      }
    }

    if (textMatches.length > 0) {
      return textMatches.join(' ').replace(/\s+/g, ' ').trim();
    }

    // Fallback: try to find readable ASCII text
    const asciiText = decodedContent
      .split('')
      .filter((char) => {
        const code = char.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 10 || code === 13;
      })
      .join('')
      .replace(/[^\w\s.,!?;:'"()-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (asciiText.length > 100) {
      // Only return if we got meaningful content
      return asciiText.substring(0, 10000); // Limit to prevent memory issues
    }

    throw new Error('Could not extract text from PDF. The PDF may be image-based or encrypted.');
  } catch (error) {
    console.error('Error extracting PDF text:', error);
    throw new Error('Could not extract text from PDF');
  }
};

/**
 * Get document content based on file type
 */
export const getDocumentContent = async (doc: DocumentInfo): Promise<string> => {
  if (doc.type === 'txt') {
    return readTextFile(doc.uri);
  } else if (doc.type === 'pdf') {
    return extractTextFromPDF(doc.uri);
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
 * Estimate reading time in minutes
 */
export const estimateReadingTime = (text: string, wordsPerMinute: number = 150): number => {
  const wordCount = estimateWordCount(text);
  return Math.ceil(wordCount / wordsPerMinute);
};

/**
 * Clean and normalize text for TTS
 */
export const cleanTextForTTS = (text: string): string => {
  return text
    .replace(/[\r\n]+/g, ' ') // Replace newlines with spaces
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .replace(/[""]/g, '"') // Normalize quotes
    .replace(/['']/g, "'") // Normalize apostrophes
    .replace(/—/g, '-') // Replace em-dash
    .replace(/–/g, '-') // Replace en-dash
    .replace(/…/g, '...') // Replace ellipsis
    .trim();
};
