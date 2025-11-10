// src/utils/compression.js
import pako from 'pako';

export const compressContent = content => {
  const compressed = pako.gzip(content);
  return btoa(String.fromCharCode.apply(null, compressed));
};

export const decompressContent = compressedContent => {
  try {
    const compressed = Uint8Array.from(atob(compressedContent), c => c.charCodeAt(0));
    return pako.ungzip(compressed, { to: 'string' });
  } catch (error) {
    console.error('Decompression error:', error);
    return compressedContent; // Return as-is if decompression fails
  }
};
