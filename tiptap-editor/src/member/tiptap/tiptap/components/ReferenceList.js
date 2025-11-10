// ReferenceList.js - Component to display references at the end of document
import React from 'react';
import { Box, Typography, Chip } from '@mui/material';

export const ReferenceList = ({ citations = [], onUpdateCitations }) => {
  if (!citations || citations.length === 0) {
    return null;
  }

  const formatReference = (citation) => {
    // prefer structured fields: author, title, source (journal/book), year, pages
    const author = citation.author || citation.authors || citation.creator || '';
    const title = citation.title || citation.rawTitle || '';
    const source = citation.source || citation.journal || citation['journal/book'] || '';
    const year = citation.year || citation.date || '';
    const pages = citation.pages || citation.page || '';

    // If minimal structured data is present, format accordingly
    if (author || title || source || year || pages) {
      const parts = [];
      if (author) parts.push(<strong key="author">{author}</strong>);
      if (year) parts.push(` (${year}).`);
      if (title) parts.push(` ${title}.`);
      if (source) parts.push(<em key="source"> {source}</em>);
      if (pages) parts.push(`, ${pages}.`);
      return <>{parts}</>;
    }

    // Fallback: render raw APA text if available
    if (citation.raw) {
      return <>{citation.raw}</>;
    }

    // Last fallback: JSON.stringify for debugging
    return <>{JSON.stringify(citation)}</>;
  };

  return (
    <Box sx={{ 
      mt: 4, 
      pt: 3, 
      borderTop: '2px solid #000',
      backgroundColor: 'rgba(248, 249, 250, 0.8)',
      borderRadius: 1,
      p: 3 
    }}>
      <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
        References
      </Typography>
      
      <Box component="ol" sx={{ pl: 0, listStyle: 'none' }}>
        {citations
          .sort((a, b) => parseInt(a.id || 0) - parseInt(b.id || 0))
          .map((citation) => (
            <Box 
              key={citation.id || Math.random()}
              component="li" 
              sx={{ 
                mb: 2,
                p: 2,
                bgcolor: 'white',
                border: '1px solid #e0e0e0',
                borderRadius: 1,
                '&:hover': {
                  bgcolor: 'grey.50'
                }
              }}
            >
              <Box display="flex" alignItems="flex-start">
                <Chip 
                  label={citation.id}
                  size="small"
                  color="primary"
                  sx={{ mr: 2, mt: 0.5, minWidth: 32 }}
                />
                <Typography variant="body2" sx={{ flex: 1, lineHeight: 1.6 }}>
                  {formatReference(citation)}
                </Typography>
              </Box>
            </Box>
          ))
        }
      </Box>
    </Box>
  );
};